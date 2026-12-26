/* =====================================================================================================================
 * js/core/TelecomManager.js — [233ª rodada, 12/10/2026] TELECOMUNICAÇÕES DA CIDADE (window.GlobalTelecomAndRFGridEngine + BroadcastManager).
 *
 * Pedido: "toda a sistemática do sistema de telefonia com torres de transmissão/retransmissão, estações de transmissão/recepção das emissoras de
 * TV e rádio, rádios locais da cidade, centrais telefônicas, sistemas cabeados. Toda a infraestrutura para as telecomunicações da cidade
 * (celular/telefonia/internet)." + prompt-IA (GlobalTelecomAndRFGridEngine).
 *
 * CAMADAS
 *   1. RF — ERBs (estações rádio-base, objetos 'erb'): cada uma tem raio de cobertura (coverageRadius, plano XZ), tecnologia (2G…5G), banda,
 *      operadora e potência. sinal(map, x, z): entre as ERBs LIGADAS e COM ENERGIA (rede elétrica da cidade), a de melhor sinal que cobre o ponto:
 *          d = |P − ERB|xz;  coberto ⇔ d ≤ r
 *          perda no espaço livre  FSPL(dB) = 20·log10(d_km) + 20·log10(f_MHz) + 32,44
 *          potência recebida      Pr(dBm) = Pt(dBm) + G_ant(dBi) − FSPL − perdas urbanas (≈ 20 dB)
 *          barras = 4 se Pr ≥ −75 · 3 se ≥ −85 · 2 se ≥ −95 · 1 se ≥ −105 (e sempre ≥ 1 dentro do raio)
 *      Interseção de raios: o ponto pode estar em várias células; fica com a de maior Pr (handover).
 *   2. DIFUSÃO — emissoras ('emissora-tv', 'emissora-radio' FM/AM/comunitária): frequência (MHz/kHz), raio (km) e programação gerada pelo
 *      BroadcastManager (noticiário com manchetes tiradas dos motores vivos da cidade — clima, rede elétrica, usinas, trens, teatro — e
 *      música gerada na hora). Aparelhos de rádio/TV ('radio-receptor', 'tv-receptor') listam as frequências que alcançam o lugar onde estão.
 *   3. TELEFONIA FIXA — centrais ('central-telefonica', a relé passo a passo / crossbar / digital), tomadas ('tomada-telefone'), aparelhos
 *      ('telefone', 'secretaria-eletronica', 'robo-secretaria'). Os FIOS (par trançado) ficam em map.telefonia.fios: aparelho → tomada →
 *      (dentro das paredes/eletrocalhas, lista de paredes atravessadas) → bloco da central. A linha só funciona com CONTINUIDADE: todos os fios
 *      existem, todas as paredes por onde passam ainda existem e a central tem energia. Apagou/derrubou a parede → linha MUDA.
 *   4. CHAMADAS — chamar(origem, número): discagem (os relés da central batem, um a um, como no disco decádico), toque no destino (som 3D),
 *      atendimento (você no aparelho, o robô secretária com fala sintetizada, ou a secretária eletrônica: "Atenção, o assinante está ocupado.
 *      Deixe seu recado após o sinal" + bipe), recado gravado no aparelho (LED piscando), registro de chamadas na central.
 *   5. CABEAMENTO URBANO — com central na cidade, os postes da rede elétrica levam também o cabo telefônico/óptico (feixe preto mais baixo,
 *      caixas de emenda); 2D: círculos de cobertura das ERBs/emissoras, enlaces de micro-ondas entre ERBs e os fios telefônicos.
 *   CULLING: tudo isto é matemática na CPU (dados do mapa); o 3D só desenha fios/cabos perto da câmera e os sons só tocam a < 25 m.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const mapa = () => (window.View3D && View3D._map) || (window.MapView && MapView._map) || null;
  const toast = (t, tipo) => { try { if (window.InfraUI && InfraUI.toast) InfraUI.toast(t, tipo || 'ok'); else if (window.Utils && Utils.toast) Utils.toast(t); } catch (e) { /* ignora */ } };
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < String(s).length; i++) { h ^= String(s).charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const AM = () => window.UnifiedAudioManager || window.AudioManager;

  /* categoria de som própria (telefones, rádios) — antes do áudio iniciar */
  (function catSom() { const A = AM(); if (!A || !A.CATS) return; if (!A.CATS.telecom) { A.CATS.telecom = { rotulo: '📞 Telefones, rádios e TVs', vol: 0.8 }; if (A.prefs && A.prefs.cats && A.prefs.cats.telecom == null) A.prefs.cats.telecom = 0.8; } })();
  function destinoCat(A) { if (A.ctx && !A.bus.telecom && A.mestre) { const g = A.ctx.createGain(); g.gain.value = A.prefs.cats.telecom == null ? 0.8 : A.prefs.cats.telecom; g.connect(A.mestre); A.bus.telecom = g; } }

  /* ─────────────────────────── sons sintetizados ─────────────────────────── */
  const SOM = {
    /** toque de telefone (2 rajadas de 0,4 s, 440+480 Hz moduladas — campainha eletrônica; 'antigo' = sino de 25 Hz) */
    toque(ctx, dest, antigo) {
      const t = ctx.currentTime, g = ctx.createGain(); g.gain.value = 0; g.connect(dest);
      [440, 480].forEach((f) => { const o = ctx.createOscillator(); o.type = antigo ? 'square' : 'sine'; o.frequency.value = antigo ? f * 2 : f; o.connect(g); o.start(t); o.stop(t + 1.3); });
      if (antigo) { const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 25; lg.gain.value = 0.18; lfo.connect(lg); lg.connect(g.gain); lfo.start(t); lfo.stop(t + 1.3); }
      [0, 0.6].forEach((dt) => { g.gain.setValueAtTime(0.0001, t + dt); g.gain.linearRampToValueAtTime(0.22, t + dt + 0.02); g.gain.setValueAtTime(0.22, t + dt + 0.4); g.gain.linearRampToValueAtTime(0.0001, t + dt + 0.42); });
      return 1.3;
    },
    /** clique de relé (estalo curto filtrado) */
    rele(ctx, dest, forte) { const t = ctx.currentTime, n = Math.floor(ctx.sampleRate * 0.03), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (n * 0.12)); const s = ctx.createBufferSource(); s.buffer = b; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = forte ? 1800 : 3200; f.Q.value = 3; const g = ctx.createGain(); g.gain.value = forte ? 0.9 : 0.5; s.connect(f); f.connect(g); g.connect(dest); s.start(t); return 0.05; },
    /** bipe (secretária, ocupado) */
    bipe(ctx, dest, f, dur) { const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f || 1000; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.25, t + 0.01); g.gain.setValueAtTime(0.25, t + (dur || 0.5) - 0.02); g.gain.linearRampToValueAtTime(0.0001, t + (dur || 0.5)); o.connect(g); g.connect(dest); o.start(t); o.stop(t + (dur || 0.5) + 0.02); return dur || 0.5; },
    /** chiado (rádio/TV sem sinal) — contínuo, devolve { parar } */
    chiado(ctx, dest, vol) { const n = ctx.sampleRate * 2, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2500; f.Q.value = 0.4; const g = ctx.createGain(); g.gain.value = vol == null ? 0.08 : vol; s.connect(f); f.connect(g); g.connect(dest); s.start(); return { parar() { try { s.stop(); } catch (e) { /* ignora */ } } }; },
    /** música gerada na hora (progressão I–V–vi–IV com baixo, acordes e melodia pentatônica); estilo: 'pop' | 'jazz' | 'classica' | 'sertanejo' */
    musica(ctx, dest, estilo, vol) {
      const G = ctx.createGain(); G.gain.value = vol == null ? 0.18 : vol; G.connect(dest); const rnd = (() => { let s = hash(estilo + Date.now()) % 1000 + 7; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); })();
      const raiz = { pop: 60, jazz: 57, classica: 62, sertanejo: 55, noticias: 64 }[estilo] || 60, bpm = { pop: 104, jazz: 92, classica: 76, sertanejo: 110, noticias: 120 }[estilo] || 100, beat = 60 / bpm;
      const prog = estilo === 'jazz' ? [[0, 4, 7, 11], [5, 9, 12, 16], [2, 5, 9, 12], [7, 11, 14, 17]] : [[0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12]], penta = [0, 2, 4, 7, 9, 12, 14, 16];
      const hz = (m) => 440 * Math.pow(2, (m - 69) / 12); let t0 = ctx.currentTime + 0.05, compasso = 0, vivo = true, timer = null;
      const nota = (m, t, d, tipo, v) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = tipo; o.frequency.value = hz(m); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(G); o.start(t); o.stop(t + d + 0.05); };
      const agendar = () => {
        if (!vivo) return; while (t0 < ctx.currentTime + 1.2) {
          const ac = prog[compasso % prog.length];
          for (let b = 0; b < 4; b++) { const t = t0 + b * beat; nota(raiz - 24 + ac[0], t, beat * 0.9, 'triangle', 0.35); if (b % 2 === 0 || estilo === 'pop') ac.forEach((iv) => nota(raiz - 12 + iv, t, beat * (estilo === 'classica' ? 1.8 : 0.5), estilo === 'classica' ? 'sine' : 'triangle', 0.09)); if (rnd() < 0.8) nota(raiz + penta[Math.floor(rnd() * penta.length)], t + (rnd() < 0.3 ? beat / 2 : 0), beat * 0.7, estilo === 'jazz' ? 'sine' : 'square', estilo === 'jazz' ? 0.12 : 0.05); }
          t0 += 4 * beat; compasso++;
        }
        timer = setTimeout(agendar, 400);
      };
      agendar(); return { parar() { vivo = false; clearTimeout(timer); try { G.gain.setTargetAtTime(0, ctx.currentTime, 0.05); setTimeout(() => G.disconnect(), 300); } catch (e) { /* ignora */ } } };
    },
  };
  function tocar(alvo, ger, opc) { const A = AM(); if (!A || !A.tocarEm) return null; try { A.pronto && A.pronto(); destinoCat(A); return A.tocarEm(alvo, ger, Object.assign({ cat: 'telecom' }, opc || {})); } catch (e) { return null; } }
  function falar(texto, opc) { try { const S = window.speechSynthesis; if (!S || !window.SpeechSynthesisUtterance) return false; const u = new SpeechSynthesisUtterance(texto); u.lang = 'pt-BR'; u.rate = (opc && opc.rate) || 1; u.pitch = (opc && opc.pitch) || 1; const v = S.getVoices().find((x) => /pt(-|_)BR/i.test(x.lang)); if (v) u.voice = v; if (opc && opc.fim) u.onend = opc.fim; S.speak(u); return true; } catch (e) { return false; } }

  /* ─────────────────────────── dados ─────────────────────────── */
  const ehERB = (o) => o && o.tipo === 'erb';
  const ehEmissora = (o) => o && (o.tipo === 'emissora-tv' || o.tipo === 'emissora-radio');
  const ehCentral = (o) => o && o.tipo === 'central-telefonica';
  const ehAparelhoFixo = (o) => o && /^(telefone|secretaria-eletronica|robo-secretaria)$/.test(o.tipo);
  const ehCelular = (o) => o && /^(smartphone|celular-classico)$/.test(o.tipo);
  const ehJack = (o) => o && o.tipo === 'tomada-telefone';
  function tel(map) { if (!map) return { fios: [], numeros: {}, chamadas: [] }; if (!map.telefonia) map.telefonia = { fios: [], numeros: {}, log: [] }; if (!map.telefonia.fios) map.telefonia.fios = []; if (!map.telefonia.numeros) map.telefonia.numeros = {}; if (!map.telefonia.log) map.telefonia.log = []; return map.telefonia; }
  const cfgERB = (o) => Object.assign({ raio: 1500, tec: '4G', banda: 1800, operadora: 'Vivaz', potencia: 43, ganho: 17, ligada: true }, o.telecom || {});
  const cfgEmissora = (o) => { const fm = o.tipo === 'emissora-radio' ? (window.ObjDet ? ObjDet.modeloDe(o) : 'fm') : 'tv'; const d = fm === 'am_mastro' ? { freq: 1040, unidade: 'kHz', raio: 80000, nome: 'Rádio Cidade AM' } : fm === 'comunitaria' ? { freq: 87.9, unidade: 'MHz', raio: 1500, nome: 'Rádio Comunitária do Bairro' } : fm === 'tv' ? { freq: 521, canal: 22, unidade: 'MHz', raio: 60000, nome: 'TV Metrópole' } : { freq: 98.5, unidade: 'MHz', raio: 50000, nome: 'Metrópole FM' }; return Object.assign({ estilo: fm === 'am_mastro' ? 'noticias' : fm === 'comunitaria' ? 'sertanejo' : 'pop', ligada: true }, d, o.emissora || {}); };
  const energizado = (o) => !(window.GlobalPowerGridEngine && GlobalPowerGridEngine.semEnergia && GlobalPowerGridEngine.semEnergia(o));

  const GT = {
    SOM, falar, tocar, cfgERB, cfgEmissora, ehERB, ehEmissora, ehCentral, ehAparelhoFixo, ehCelular, ehJack, chamadas: new Map(), _seq: 0,
    erbs(map) { const mm = map || mapa(); return (window.Desempenho && Desempenho.filtro && mm) ? Desempenho.filtro(mm, 'tel-erbs', ehERB) : ((mm || {}).objects || []).filter(ehERB); },   /* [242ª] lista guardada */
    emissoras(map) { const mm = map || mapa(); return (window.Desempenho && Desempenho.filtro && mm) ? Desempenho.filtro(mm, 'tel-emissoras', ehEmissora) : ((mm || {}).objects || []).filter(ehEmissora); },   /* [242ª] lista guardada */
    centrais(map) { const mm = map || mapa(); return (window.Desempenho && Desempenho.filtro && mm) ? Desempenho.filtro(mm, 'tel-centrais', ehCentral) : ((mm || {}).objects || []).filter(ehCentral); },   /* [242ª] lista guardada */
    /** Melhor sinal de celular em (x, z): { barras, dBm, nome, tec, dist, erb, motivo } (ver cabeçalho para as fórmulas). */
    sinal(map, x, z) {
      map = map || mapa(); let best = null; const l = GT.erbs(map); if (!l.length) return { barras: 0, motivo: 'não há nenhuma ERB (torre de celular) na cidade.' };
      let fora = true, semE = 0, desl = 0;
      l.forEach((o) => {
        const c = cfgERB(o), d = Math.hypot(x - o.x, z - o.y); if (d > c.raio) return; fora = false; if (c.ligada === false) { desl++; return; } if (!energizado(o)) { semE++; return; }
        const dk = Math.max(0.01, d / 1000), fspl = 20 * Math.log10(dk) + 20 * Math.log10(c.banda) + 32.44, pr = c.potencia + c.ganho - fspl - 20;
        let b = pr >= -75 ? 4 : pr >= -85 ? 3 : pr >= -95 ? 2 : 1; if (d > c.raio * 0.85) b = Math.min(b, 1); else if (d > c.raio * 0.6) b = Math.min(b, 2);
        if (!best || pr > best.dBm) best = { barras: b, dBm: Math.round(pr), nome: (o.nome || 'ERB') + ' — ' + c.operadora, operadora: c.operadora, tec: c.tec, dist: d, erb: o, raio: c.raio };
      });
      if (best) return best;
      return { barras: 0, motivo: fora ? 'fora da área de cobertura (nenhuma ERB alcança este ponto).' : semE ? 'a ERB que cobre este ponto está sem energia (apagão).' : desl ? 'a ERB que cobre este ponto está desligada.' : 'sem sinal.' };
    },
    /** Frequências recebidas em (x, z) (rádio: 'fm' | 'am' | 'tv'). */
    frequenciasEm(map, x, z, banda) {
      map = map || mapa(); return GT.emissoras(map).map((o) => ({ o, c: cfgEmissora(o) })).filter(({ o, c }) => c.ligada !== false && energizado(o) && Math.hypot(x - o.x, z - o.y) <= c.raio && (banda === 'tv' ? o.tipo === 'emissora-tv' : o.tipo === 'emissora-radio' && (banda === 'am' ? c.unidade === 'kHz' : banda === 'fm' ? c.unidade === 'MHz' : true)))
        .map(({ o, c }) => ({ id: o.id, nome: c.nome, freq: c.freq, unidade: c.unidade, canal: c.canal, estilo: c.estilo, dist: Math.hypot(x - o.x, z - o.y), raio: c.raio })).sort((a, b) => a.freq - b.freq);
    },

    /* ───────── telefonia fixa ───────── */
    numeroDe(map, id) {
      map = map || mapa(); const o = (map.objects || []).find((q) => q.id === id); if (!o) return null;
      if (ehCelular(o)) return '9' + String(hash(id) % 10000).padStart(4, '0') + '-' + String((hash(id + 'b') % 10000)).padStart(4, '0');
      const T = tel(map); if (T.numeros[id]) return T.numeros[id];
      /* [233ª] secretária eletrônica ligada em extensão a um telefone: responde pelo número desse telefone */
      if (o.tipo === 'secretaria-eletronica') { const f = T.fios.find((x) => x.tipo === 'extensao' && (x.a === id || x.b === id)); if (f) return GT.numeroDe(map, f.a === id ? f.b : f.a); }
      const r = GT.linhaOk(map, id); if (!r.centralObj) return null; const pre = (r.centralObj.central && r.centralObj.central.prefixo) || ('32' + String(hash(r.centralObj.id) % 90 + 10));
      const usados = new Set(Object.values(T.numeros)); let k = 1; while (usados.has(pre + '-' + String(k).padStart(4, '0'))) k++; T.numeros[id] = pre + '-' + String(k).padStart(4, '0'); return T.numeros[id];
    },
    /** Quem atende este número? (objeto) */
    porNumero(map, num) { map = map || mapa(); const n = String(num || '').replace(/\D/g, ''); const l = (map.objects || []).filter((o) => (ehAparelhoFixo(o) || ehCelular(o)) && String(GT.numeroDe(map, o.id) || '').replace(/\D/g, '') === n); return l.find((o) => o.tipo !== 'secretaria-eletronica') || l[0] || null; },   /* [233ª] o telefone toca; a secretária em extensão só atende depois */
    /** Fio está íntegro? (pontas existem; paredes por onde passa existem) */
    fioOk(map, f) {
      const ids = new Set((map.objects || []).map((o) => o.id)); if (!ids.has(f.a) || !ids.has(f.b)) return { ok: false, motivo: 'um aparelho/tomada da ponta do fio foi removido' };
      if (f.paredes && f.paredes.length) { const ws = new Set((map.walls || []).map((w) => w.id)); const falta = f.paredes.find((w) => !ws.has(w)); if (falta) return { ok: false, motivo: 'a parede por onde o fio passava foi apagada/destruída (fio rompido)', parede: falta }; }
      return { ok: true };
    },
    noFio(f, l) { const p = l === 'a' ? f.pa : f.pb; return p ? f[l] + '#' + p : f[l]; },
    /** Continuidade aparelho → central (BFS pelos fios) e central com energia. → { ok, motivo, central (nome), centralObj, caminho } */
    linhaOk(map, id) {
      map = map || mapa(); const T = tel(map), objs = new Map((map.objects || []).map((o) => [o.id, o])), o = objs.get(id); if (!o) return { ok: false, motivo: 'aparelho não encontrado' };
      if (!T.fios.some((f) => f.a === id || f.b === id)) return { ok: false, motivo: 'o aparelho não está ligado a nenhuma tomada telefônica (use 🔌 Ligar à central).' };
      /* [377ª] nó = objeto + borne (f.pa / f.pb): no DG cada par é um nó separado e no PABX cada porta também; sem borne, o nó é o objeto */
      const vis = new Map([[id, null]]), fila = [id]; let rompido = null, semTom = null;
      while (fila.length) {
        const n = fila.shift(), idN = n.split('#')[0], porta = n.split('#')[1] || null, no = objs.get(idN); if (no && ehCentral(no)) {
          if (porta && porta[0] === 'T') { semTom = 'o par foi ligado no tronco ' + porta + ' do PABX; telefone vai em ramal (R).'; continue; }
          const nos = []; let k = n; while (k) { nos.unshift(k); k = vis.get(k); } const cam = nos.map((q) => q.split('#')[0]).filter((q, i, L) => !i || L[i - 1] !== q);
          if (!energizado(no)) return { ok: false, motivo: 'a central ' + (no.nome || 'telefônica') + ' está sem energia (apagão).', centralObj: no, central: no.nome || 'central' };
          if (no.central && no.central.ligada === false) return { ok: false, motivo: 'a central está desligada.', centralObj: no, central: no.nome || 'central' };
          return { ok: true, central: no.nome || 'Central telefônica', centralObj: no, porta, caminho: cam, nos };
        }
        T.fios.forEach((f) => { const A = GT.noFio(f, 'a'), B = GT.noFio(f, 'b'); if (A !== n && B !== n) return; const ou = A === n ? B : A; if (vis.has(ou)) return; const r = GT.fioOk(map, f); if (!r.ok) { rompido = rompido || r.motivo; return; } vis.set(ou, n); fila.push(ou); });
      }
      return { ok: false, motivo: rompido || semTom || 'o fio não chega até uma central telefônica.', nos: [...vis.keys()] };
    },
    /** Liga o aparelho à central: tomada na parede mais próxima (cria se não houver), cordão aparelho→tomada e par trançado tomada→central
     *  passando pelas paredes (as atravessadas ficam registradas no fio). */
    ligarACentral(id) {
      const map = mapa(); if (!map) return { ok: false, motivo: 'sem mapa' }; const o = (map.objects || []).find((q) => q.id === id); if (!o) return { ok: false, motivo: 'aparelho não encontrado' };
      const cs = GT.centrais(map); if (!cs.length) { toast('Coloque uma central telefônica no mapa primeiro.', 'aviso'); return { ok: false, motivo: 'não há central telefônica no mapa' }; }
      const c = cs.slice().sort((a, b) => Math.hypot(a.x - o.x, a.y - o.y) - Math.hypot(b.x - o.x, b.y - o.y))[0], T = tel(map);
      /* [233ª] secretária eletrônica perto de um telefone com linha: entra em EXTENSÃO (cordão secretária ↔ telefone), como na vida real */
      if (o.tipo === 'secretaria-eletronica') { const tf = (map.objects || []).filter((q) => q.tipo === 'telefone' && (window.Mapping && Mapping.mesmoAndar ? Mapping.mesmoAndar(q, o) : (q.piso || 0) === (o.piso || 0)) && Math.hypot(q.x - o.x, q.y - o.y) < 4 && T.fios.some((f) => f.a === q.id || f.b === q.id)).sort((a, b) => Math.hypot(a.x - o.x, a.y - o.y) - Math.hypot(b.x - o.x, b.y - o.y))[0];
        if (tf) { T.fios = T.fios.filter((f) => !(f.a === id || f.b === id)); T.fios.push({ id: 'fio_' + (++GT._seq).toString(36) + '_' + Date.now().toString(36).slice(-4), a: id, b: tf.id, tipo: 'extensao', paredes: [] }); delete T.numeros[id]; salvar(map); const num = GT.numeroDe(map, tf.id); toast('📼 Secretária ligada em extensão ao ' + (tf.nome || 'telefone') + ' — atende o número ' + num + '.'); return { ok: true, numero: num, extensao: tf.id, central: c.id }; } }
      T.fios = T.fios.filter((f) => !(f.a === id || f.b === id));
      const jack = GT.tomadaDo(map, o);
      const fios = T.fios, pId = (n) => 'fio_' + (++GT._seq).toString(36) + '_' + Date.now().toString(36).slice(-4);
      fios.push({ id: pId(), a: id, b: jack.id, tipo: 'cordao', paredes: [] });
      if (!fios.some((f) => (f.a === jack.id && f.b === c.id) || (f.b === jack.id && f.a === c.id))) fios.push({ id: pId(), a: jack.id, b: c.id, tipo: 'par', paredes: GT.paredesEntre(map, jack, c) });
      salvar(map); const num = GT.numeroDe(map, id); toast('🔌 Linha ligada à ' + (c.nome || 'central') + ' — número ' + num + '.'); return { ok: true, numero: num, jack: jack.id, central: c.id };
    },
    paredesEntre(map, a, b) { const L = a.paredeId ? [a.paredeId] : []; (map.walls || []).forEach((w) => { if (w.id === a.paredeId) return; if (cruza(a.x, a.y, b.x, b.y, w.x1, w.y1, w.x2, w.y2)) L.push(w.id); }); return L; },
    /** tomada do aparelho: existente a ≤ 6 m, livre; senão uma nova na parede mais próxima */
    tomadaDo(map, o) {
      const T = tel(map); let jack = (map.objects || []).filter((q) => ehJack(q) && Math.hypot(q.x - o.x, q.y - o.y) < 6 && !T.fios.some((f) => (f.a === q.id || f.b === q.id) && !ehCentral((map.objects || []).find((z) => z.id === (f.a === q.id ? f.b : f.a))))).sort((a, b) => Math.hypot(a.x - o.x, a.y - o.y) - Math.hypot(b.x - o.x, b.y - o.y))[0];
      if (!jack) {
        let melhor = null; (map.walls || []).forEach((w) => { const dx = w.x2 - w.x1, dz = w.y2 - w.y1, L2 = dx * dx + dz * dz || 1, t = Math.max(0.05, Math.min(0.95, ((o.x - w.x1) * dx + (o.y - w.y1) * dz) / L2)), px = w.x1 + dx * t, pz = w.y1 + dz * t, d = Math.hypot(o.x - px, o.y - pz); if ((window.Mapping && Mapping.noAndarDe ? Mapping.noAndarDe(w, o) : (w.piso || 0) === (o.piso || 0)) && d < 8 && (!melhor || d < melhor.d)) melhor = { w, px, pz, d, dx, dz }; });
        let x = o.x + 0.4, y = o.y, ang = 0, paredeId = null;
        if (melhor) { const L = Math.hypot(melhor.dx, melhor.dz) || 1, nx = -melhor.dz / L, nz = melhor.dx / L, s = Math.sign((o.x - melhor.px) * nx + (o.y - melhor.pz) * nz) || 1; const af = (melhor.w.espessura || 0.12) / 2 + 0.0105; x = melhor.px + nx * s * af; y = melhor.pz + nz * s * af;   /* [377ª] encostada na face da parede (com parede fina a tomada ficava solta no ar) */ ang = Math.atan2(nz * s, nx * s) - Math.PI / 2; paredeId = melhor.w.id; }
        jack = Mapping.addObject(map, x, y, 'tomada-telefone', { _naoEmpilhar: true, angulo: ang, elevacao: (o.piso || 0) * 0 + 0.3, piso: o.piso || 0, paredeId, nome: 'Tomada telefônica' });
      }
      return jack;
    },

    /* ───────── chamadas ───────── */
    /** Origem pode chamar? */
    podeChamar(map, o) { if (ehCelular(o)) { const s = GT.sinal(map, o.x, o.y); return s.barras ? { ok: true, via: s.nome } : { ok: false, motivo: 'sem sinal: ' + s.motivo }; } const r = GT.linhaOk(map, o.id); return r.ok ? { ok: true, via: r.central } : { ok: false, motivo: 'linha muda: ' + r.motivo }; },
    /** chamar(origemId, número, ui?) → chamada { id, fase, … }. ui: { aoMudar(ch) } recebe as mudanças de fase. */
    chamar(origemId, numero, ui) {
      const map = mapa(); const o = (map.objects || []).find((q) => q.id === origemId); if (!o) return null;
      const ch = { id: 'ch' + (++GT._seq), de: origemId, para: null, numero: String(numero), fase: 'discando', t0: performance.now(), toques: 0, ui, log: [], recado: null };
      const pode = GT.podeChamar(map, o); if (!pode.ok) { ch.fase = 'muda'; ch.motivo = pode.motivo; GT._mudar(ch); return ch; }
      const dest = GT.porNumero(map, numero); ch.para = dest && dest.id;
      if (!dest) { ch.fase = 'inexistente'; ch.motivo = 'O número ' + numero + ' não existe.'; GT._mudar(ch); setTimeout(() => falar('O número chamado não existe. Verifique o número e tente novamente.'), 300); return ch; }
      const pd = GT.podeChamar(map, dest); GT.chamadas.set(ch.id, ch); GT._mudar(ch);
      /* discagem: na central a relé cada dígito vira pulsos (disco decádico: 10 pulsos/s) — os relés batem */
      const central = ehCelular(o) ? null : GT.linhaOk(map, o.id).centralObj, digitos = String(numero).replace(/\D/g, '').split('').map(Number);
      let pulsos = 0; digitos.forEach((d) => { pulsos += d || 10; });
      const tDisc = central ? Math.min(3.5, 0.6 + pulsos * 0.03) : 1.2;
      if (central) { let k = 0; const it = setInterval(() => { if (k++ > Math.min(40, pulsos) || ch.fase !== 'discando') { clearInterval(it); return; } GT.reles(central.id, 1); if (k % 2) tocar(central.id, (ctx, d) => SOM.rele(ctx, d, k % 6 === 0)); }, tDisc * 1000 / Math.max(6, Math.min(40, pulsos))); }
      setTimeout(() => {
        if (ch.fase !== 'discando') return;
        if (!pd.ok) { ch.fase = 'destino-mudo'; ch.motivo = 'O destino não completa a chamada: ' + pd.motivo; GT._mudar(ch); GT._fim(ch, 2500); return; }
        const ocupado = [...GT.chamadas.values()].some((x) => x !== ch && (x.para === dest.id || x.de === dest.id) && /chamando|conversando|secretaria/.test(x.fase));
        if (ocupado) { ch.fase = 'ocupado'; GT._mudar(ch); tocar(o.id, (ctx, d) => SOM.bipe(ctx, d, 425, 0.35)); setTimeout(() => GT._secretaria(ch, map, dest, true), 1500); return; }
        ch.fase = 'chamando'; GT._mudar(ch); GT._tocarDestino(ch, map, dest);
      }, tDisc * 1000);
      return ch;
    },
    _mudar(ch) { ch.log.push({ t: performance.now(), fase: ch.fase }); if (ch.ui && ch.ui.aoMudar) try { ch.ui.aoMudar(ch); } catch (e) { /* ignora */ } (GT._ouv || []).forEach((f) => { try { f(ch); } catch (e) { /* ignora */ } }); },
    on(fn) { (GT._ouv = GT._ouv || []).push(fn); },
    _fim(ch, ms) { setTimeout(() => { if (ch.fase !== 'encerrada') { ch.fase = 'encerrada'; GT._mudar(ch); } GT.chamadas.delete(ch.id); const m = mapa(); if (m) { const T = tel(m); T.log.unshift({ de: ch.de, para: ch.para, numero: ch.numero, resultado: ch.resultado || ch.log.map((x) => x.fase).join('→'), em: Date.now(), recado: ch.recado }); if (T.log.length > 60) T.log.length = 60; salvar(m, true); } }, ms || 0); },
    _tocarDestino(ch, map, dest) {
      const robo = dest.tipo === 'robo-secretaria' ? dest : GT._roboDaLinha(map, dest), sec = dest.tipo === 'secretaria-eletronica' ? dest : GT._secretariaDaLinha(map, dest);
      const toque = () => {
        if (ch.fase !== 'chamando') return; ch.toques++; GT._mudar(ch); tocar(dest.id, (ctx, d) => SOM.toque(ctx, d, dest.tipo === 'telefone' && /disco|parede/.test(window.ObjDet ? ObjDet.modeloDe(dest) : '')));
        if (robo && ch.toques >= 2) { setTimeout(() => GT._roboAtende(ch, map, robo), 1500); return; }
        if (ch.toques >= 4) { setTimeout(() => GT._secretaria(ch, map, sec || dest, false), 1500); return; }
        ch._tq = setTimeout(toque, 3000);
      };
      toque();
    },
    /** Você atende um aparelho que está tocando (E no telefone). */
    atender(destId) { const ch = [...GT.chamadas.values()].find((x) => x.para === destId && x.fase === 'chamando'); if (!ch) return null; clearTimeout(ch._tq); ch.fase = 'conversando'; ch.atendidoPor = 'você'; GT._mudar(ch); return ch; },
    desligar(chId) { const ch = GT.chamadas.get(chId); if (!ch) return; clearTimeout(ch._tq); ch.fase = 'encerrada'; GT._mudar(ch); GT._fim(ch, 0); try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) { /* ignora */ } },
    _vizinhosLinha(map, dest) { const T = tel(map), viz = new Set([dest.id]); let mud = true; let g = 0; while (mud && g++ < 12) { mud = false; T.fios.forEach((f) => { const A = GT.noFio(f, 'a'), B = GT.noFio(f, 'b'), ou = viz.has(A) ? B : viz.has(B) ? A : null; if (!ou || viz.has(ou)) return; const o = (map.objects || []).find((q) => q.id === ou.split('#')[0]); if (o && !ehCentral(o)) { viz.add(ou); mud = true; } }); } return [...new Set([...viz].map((k) => k.split('#')[0]))].map((id) => (map.objects || []).find((q) => q.id === id)).filter(Boolean); },
    _secretariaDaLinha(map, dest) { return GT._vizinhosLinha(map, dest).find((o) => o.tipo === 'secretaria-eletronica') || null; },
    _roboDaLinha(map, dest) { return GT._vizinhosLinha(map, dest).find((o) => o.tipo === 'robo-secretaria') || null; },
    /** Secretária eletrônica: mensagem + bipe + recado. Sem secretária na linha: "ninguém atende"/ocupado. */
    _secretaria(ch, map, alvo, ocupado) {
      if (!/chamando|ocupado/.test(ch.fase)) return; const sec = alvo && alvo.tipo === 'secretaria-eletronica' ? alvo : GT._secretariaDaLinha(map, alvo || {});
      if (!sec) { ch.fase = ocupado ? 'ocupado-fim' : 'nao-atende'; ch.resultado = ocupado ? 'ocupado' : 'não atendeu'; GT._mudar(ch); if (!ocupado) falar('O assinante não atende.'); GT._fim(ch, 2500); return; }
      ch.fase = 'secretaria'; ch.para = ch.para || sec.id; ch.secretaria = sec.id; GT._mudar(ch);
      const msg = (sec.secretaria && sec.secretaria.mensagem) || 'Atenção, o assinante está ocupado. Deixe seu recado após o sinal.';
      const fim = () => { tocar(sec.id, (ctx, d) => SOM.bipe(ctx, d, 1000, 0.6)); ch.gravando = true; GT._mudar(ch); };
      if (!falar(msg, { fim })) setTimeout(fim, 3500); else setTimeout(() => { if (!ch.gravando) fim(); }, 6000);
    },
    /** Recado deixado (texto digitado no aparelho de quem ligou). */
    deixarRecado(chId, texto) {
      const ch = GT.chamadas.get(chId); if (!ch) return false; const map = mapa(); const alvo = (map.objects || []).find((q) => q.id === (ch.secretaria || ch.robo)); if (!alvo) return false;
      const de = GT.numeroDe(map, ch.de) || 'desconhecido', rec = { de, texto: String(texto || '').slice(0, 300), em: Date.now(), hora: window.TimeManager && TimeManager.hora ? TimeManager.hora() : null, ouvido: false };
      const campo = alvo.tipo === 'robo-secretaria' ? 'roboSec' : 'secretaria'; const d = Object.assign({}, alvo[campo] || {}); d.recados = (d.recados || []).concat([rec]).slice(-30);
      GT._gravar(alvo.id, { [campo]: d }); ch.recado = rec.texto; ch.resultado = 'recado'; tocar(alvo.id, (ctx, dd) => SOM.bipe(ctx, dd, 1400, 0.15));
      if (alvo.tipo === 'robo-secretaria') { (GT._tarefas.get(alvo.id) || GT._tarefas.set(alvo.id, []).get(alvo.id)).push({ tipo: 'anotar', t: 4, recado: rec }); falar('Anotado. Vou passar o recado. Obrigada pela ligação!'); }
      GT.desligar(chId); return true;
    },
    /* ───────── robô secretária (fila de tarefas) ───────── */
    _tarefas: new Map(),
    _roboAtende(ch, map, robo) {
      if (ch.fase !== 'chamando') return; ch.fase = 'robo'; ch.robo = robo.id; ch.gravando = true; GT._mudar(ch);
      const emp = (robo.roboSec && robo.roboSec.empresa) || 'Empresa Modelo', h = window.TimeManager && TimeManager.hora ? TimeManager.hora() : 10, sd = h < 12 ? 'bom dia' : h < 18 ? 'boa tarde' : 'boa noite';
      (GT._tarefas.get(robo.id) || GT._tarefas.set(robo.id, []).get(robo.id)).push({ tipo: 'atender', t: 5 });
      falar(emp + ', ' + sd + '! Aqui é a assistente virtual. Em que posso ajudar? Pode deixar seu recado que eu anoto.', { pitch: 1.15 });
    },
    roboTarefaAtual(id) { const l = GT._tarefas.get(id); return l && l[0] ? l[0] : null; },
    passoRobos(dt) { GT._tarefas.forEach((l) => { if (!l.length) return; l[0].t -= dt; if (l[0].t <= 0) l.shift(); }); },

    /* ───────── animação dos relés (consultada pelo objeto da central) ───────── */
    _reles: new Map(),
    reles(centralId, n) { GT._reles.set(centralId, (GT._reles.get(centralId) || 0) + (n || 1)); },
    consumirReles(centralId) { const v = GT._reles.get(centralId) || 0; GT._reles.set(centralId, 0); return v; },
    ativasNaCentral(map, centralId) { let n = 0; GT.chamadas.forEach((ch) => { if (!/conversando|chamando|secretaria|robo|discando/.test(ch.fase)) return; const o = (map.objects || []).find((q) => q.id === ch.de); if (o && !ehCelular(o) && (GT.linhaOk(map, o.id).centralObj || {}).id === centralId) n++; }); return n; },

    _gravar(id, patch) { if (window.Interacao && Interacao.gravarObj) Interacao.gravarObj(id, patch); else { const m = mapa(), o = m && (m.objects || []).find((q) => q.id === id); if (o) Object.assign(o, patch); salvar(m); } },
  };
  function cruza(ax, ay, bx, by, cx, cy, dx, dy) { const d = (bx - ax) * (dy - cy) - (by - ay) * (dx - cx); if (Math.abs(d) < 1e-9) return false; const u = ((cx - ax) * (dy - cy) - (cy - ay) * (dx - cx)) / d, v = ((cx - ax) * (by - ay) - (cy - ay) * (bx - ax)) / d; return u > 0.001 && u < 0.999 && v >= 0 && v <= 1; }
  function salvar(map, silencioso) { clearTimeout(salvar._t); salvar._t = setTimeout(() => { try { if (window.DB && map) DB.saveMap(map); } catch (e) { /* ignora */ } if (!silencioso) { GT._sig = ''; if (window.MapView) MapView._redrawDirty = true; } }, 300); }
  GT.cruza = cruza; GT.salvar = salvar; GT.dados = tel; GT.novoFio = () => 'fio_' + (++GT._seq).toString(36) + '_' + Date.now().toString(36).slice(-4);

  /* ─────────────────────────── BroadcastManager (programação das emissoras) ─────────────────────────── */
  const BM = {
    _cache: { t: -1e9, l: [] },
    /** Manchetes da cidade, tiradas dos motores vivos (refeitas a cada 60 s). */
    manchetes(n) {
      const agora = performance.now(); if (agora - BM._cache.t < 60000 && BM._cache.l.length) return BM._cache.l.slice(0, n || 5);
      const m = mapa(), l = [], W = window.WeatherEnvironmentSystem, GPE = window.GlobalPowerGridEngine, U = window.Usinas, TM = window.TimeManager;
      if (W) { const P = W.PARAMS[W.estado] || {}; l.push({ titulo: 'Tempo: ' + (P.rotulo || 'estável') + ' na cidade — ' + (W.estado === 'RAIN' || W.estado === 'STORM' ? 'leve o guarda-chuva' : 'dia bom para sair'), tema: 'clima' }); }
      if (GPE && m && GPE.calculateGlobalGridLoad) { try { const b = GPE.calculateGlobalGridLoad(m) || {}; l.push({ titulo: GPE.apagoes && GPE.apagoes.size ? 'APAGÃO: demanda passa da geração e bairros ficam sem luz' : 'Energia: usinas geram ' + Math.round(b.geracao || 0) + ' MW para ' + Math.round(b.consumo || 0) + ' MW de consumo', tema: 'energia' }); } catch (e) { /* ignora */ } }
      if (U && m) { const us = (m.objects || []).filter(U.ehUsina); if (us.length) l.push({ titulo: us.length + ' usina(s) em operação; a maior produz ' + Math.round(Math.max(...us.map((o) => U.potenciaMW(o)))) + ' MW agora', tema: 'energia' }); }
      if (m) { const tr = (m.objects || []).filter((o) => o.tipo === 'ferrovia').length; if (tr) l.push({ titulo: 'Transporte: ' + tr + ' linha(s) de trem circulando normalmente', tema: 'transporte' }); }
      if (m) { const t = (m.objects || []).find((o) => /^(teatro|opera)-/.test(o.tipo)); if (t && window.MetropolisTheaterAndOperaEngine) { const e = MetropolisTheaterAndOperaEngine.proximo(t); if (e) l.push({ titulo: 'Cultura: "' + e.titulo + '" em ' + (t.nome || 'cartaz') + ' ' + e.quando, tema: 'cultura' }); } }
      if (m) { const pol = (m.objects || []).filter((o) => o.tipo === 'delegacia-policia').length; if (pol) l.push({ titulo: 'Segurança: robôs-patrulha fazem ronda pelos bairros', tema: 'policia' }); }
      if (m) { const erbs = GT.erbs(m).length; l.push({ titulo: erbs ? 'Telecom: ' + erbs + ' torre(s) de celular atendem a cidade' : 'Telecom: cidade ainda sem cobertura de celular', tema: 'telecom' }); }
      if (TM && TM.hora) l.push({ titulo: 'São ' + Math.floor(TM.hora()) + ' horas e ' + Math.floor((TM.hora() % 1) * 60) + ' minutos', tema: 'hora' });
      BM._cache = { t: agora, l }; return l.slice(0, n || 5);
    },
    /** Programa atual de uma emissora (texto) */
    programa(o) { const c = cfgEmissora(o), h = window.TimeManager && TimeManager.hora ? TimeManager.hora() : 12, min = (h % 1) * 60; return min < 10 ? { tipo: 'noticias', titulo: (c.nome || 'Rádio') + ' Notícias' } : { tipo: 'musica', titulo: { pop: 'Hits da Cidade', jazz: 'Noite de Jazz', classica: 'Clássicos', sertanejo: 'Moda de Viola', noticias: 'Jornal Falado' }[c.estilo] || 'Programação musical' }; },
    /** Áudio de um receptor sintonizado: música da emissora + boletim falado a cada 60 s (fala sintetizada). Devolve { parar }. */
    tocarReceptor(receptorId, est) {
      const A = AM(); if (!A || !A.createSpatialSource) return null; A.pronto && A.pronto(); destinoCat(A);
      const idSom = 'rx:' + receptorId; if (A.fontes && A.fontes.has(idSom)) A.remover(idSom);
      A.createSpatialSource(receptorId, (ctx, dest) => (est ? SOM.musica(ctx, dest, est.estilo, 0.16) : SOM.chiado(ctx, dest, 0.06)), { id: idSom, cat: 'telecom', continuo: true, distMax: 25, refDistance: 1.5 });
      let tm = null; if (est) { const bol = () => { const ms = BM.manchetes(3); falar('Você está ouvindo ' + est.nome + ', ' + est.freq + ' ' + (est.unidade === 'kHz' ? 'quilohertz' : 'megahertz') + '. ' + ms.map((x) => x.titulo).join('. ')); }; tm = setTimeout(bol, 1500); BM._timers[receptorId] = setInterval(bol, 60000); }
      return { parar() { clearTimeout(tm); clearInterval(BM._timers[receptorId]); delete BM._timers[receptorId]; try { A.remover(idSom); } catch (e) { /* ignora */ } try { speechSynthesis.cancel(); } catch (e) { /* ignora */ } } };
    },
    _timers: {},
  };

  /* ─────────────────────────── 2D e 3D (fios, cabos nos postes, cobertura) ─────────────────────────── */
  function desenhar2D(ctx, R) {
    const m = R && R.mapData; if (!m) return; const W = (x, z) => R.worldToScreen(x, z), zoom = R.view.zoom; ctx.save();
    GT.erbs(m).forEach((o) => { const c = cfgERB(o), p = W(o.x, o.y), r = c.raio * zoom; if (r < 6 || r > 20000) return; ctx.strokeStyle = c.ligada !== false && energizado(o) ? 'rgba(14,165,233,.55)' : 'rgba(148,163,184,.4)'; ctx.setLineDash([6, 5]); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = 'rgba(14,165,233,.05)'; ctx.fill(); if (zoom > 0.2) { ctx.fillStyle = '#0369a1'; ctx.font = 'bold 11px system-ui'; ctx.fillText('📶 ' + c.tec + ' ' + Math.round(c.raio) + ' m', p.x + 8, p.y - 8); } });
    const ers = GT.erbs(m); for (let i = 0; i < ers.length; i++) for (let j = i + 1; j < ers.length; j++) { const a = ers[i], b = ers[j], d = Math.hypot(a.x - b.x, a.y - b.y); if (d > 20000) continue; const A = W(a.x, a.y), B = W(b.x, b.y); ctx.strokeStyle = 'rgba(168,85,247,.45)'; ctx.setLineDash([2, 4]); ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.stroke(); ctx.setLineDash([]); }   /* enlaces de micro-ondas */
    GT.emissoras(m).forEach((o) => { const c = cfgEmissora(o), p = W(o.x, o.y), r = c.raio * zoom; if (r > 6 && r < 20000) { ctx.strokeStyle = 'rgba(234,88,12,.45)'; ctx.setLineDash([10, 6]); ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); } ctx.fillStyle = '#9a3412'; ctx.font = 'bold 11px system-ui'; ctx.fillText((o.tipo === 'emissora-tv' ? '📺 ' : '📻 ') + c.nome + ' ' + c.freq + ' ' + c.unidade, p.x + 8, p.y + 14); });
    const T = m.telefonia; if (T && T.fios && T.fios.length && zoom > 3) { const objs = new Map((m.objects || []).map((o) => [o.id, o])); T.fios.forEach((f) => { const a = objs.get(f.a), b = objs.get(f.b); if (!a || !b || a === b) return; const ok = GT.fioOk(m, f).ok, A = W(a.x, a.y), B = W(b.x, b.y); ctx.strokeStyle = ok ? (f.tipo === 'par' ? '#a16207' : '#57534e') : '#dc2626'; ctx.lineWidth = f.tipo === 'par' ? 1.6 : 1; if (!ok) ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.stroke(); ctx.setLineDash([]); }); }
    ctx.restore();
  }
  GT.desenhar2D = desenhar2D;
  let _g3 = null, _sig3 = '', _t3 = -1e9;
  function quadro3D(dt, view, eng) {
    GT.passoRobos(dt || 0.016);
    const m0 = eng && eng.mapData; if (!m0 || !eng.scene) return; const m = view._map || m0, T = eng.THREE, TL = m.telefonia, GPE = window.GlobalPowerGridEngine;
    const temCentral = GT.centrais(m).length > 0, postes = temCentral && GPE && GPE.postes ? GPE.postes : [];
    const ag = performance.now(); if (_g3 && _g3.parent === eng.scene && ag - _t3 < 350) return; _t3 = ag;
    const objs0 = TL && TL.fios.length ? new Map((m.objects || []).map((o) => [o.id, o])) : null, onde = (id) => { const o = objs0.get(id); return o ? [o.x, o.y, o.elevacao, o.piso, o.angulo].join() : '-'; };
    const sig = (TL && objs0 ? TL.fios.map((f) => f.id + (f.pa || '') + (f.pb || '') + onde(f.a) + onde(f.b)).join('|') : '0') + '|' + postes.length + '|' + (m.objects || []).length + '|' + ((m.walls || []).length);
    if (sig === _sig3 && _g3 && _g3.parent === eng.scene) return; _sig3 = sig;
    if (_g3) { if (_g3.parent) _g3.parent.remove(_g3); _g3.traverse((x) => { if (x.geometry) x.geometry.dispose(); if (x.material && !(x.material.userData && x.material.userData.compartilhado)) x.material.dispose(); }); _g3 = null; }
    const g = new T.Group(); g.name = 'telecom:fios'; const pos = [], posR = [], objs = new Map((m.objects || []).map((o) => [o.id, o])), H = m.alturaPiso || 2.8;
    const yDe = (o) => (o.piso || 0) * H + (+o.elevacao || 0) + (ehCentral(o) ? 2.0 : ehJack(o) ? 0.05 : 0.08);
    let feito = false; if (window.DG377) try { feito = DG377.cabos3D(m, T, g, GT); } catch (e) { console.warn("[DG]", e); }   /* [377ª] cabos do DG até os equipamentos */
    if (TL && !feito) TL.fios.forEach((f) => {
      if (f.pa || f.pb) return;
      const a = objs.get(f.a), b = objs.get(f.b); if (!a || !b) return; const ok = GT.fioOk(m, f).ok, L = ok ? pos : posR, ya = yDe(a), yb = yDe(b);
      if (f.tipo === 'cordao') { const mx = (a.x + b.x) / 2, mz = (a.y + b.y) / 2, my = Math.min(ya, yb) - 0.25; L.push(a.x, ya, a.y, mx, Math.max(0.02, my), mz, mx, Math.max(0.02, my), mz, b.x, yb, b.y); }
      else { const yt = Math.max(ya, yb, H - 0.25); L.push(a.x, ya, a.y, a.x, yt, a.y, a.x, yt, a.y, b.x, yt, b.y, b.x, yt, b.y, b.x, yb, b.y); }   /* sobe pela parede até a eletrocalha, corre e desce na central */
    });
    if (postes.length) postes.forEach((p) => (p.viz || []).forEach((j) => { if (j < p.i) return; const q = postes[j]; if (!q) return; pos.push(p.x, 5.6, p.z, q.x, 5.6, q.z); }));
    const linha = (arr, cor) => { if (!arr.length) return; const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(arr, 3)); const ls = new T.LineSegments(geo, new T.LineBasicMaterial({ color: cor })); ls.frustumCulled = false; ls.raycast = () => {}; g.add(ls); };
    linha(pos, 0x1c1917); linha(posR, 0xdc2626);
    if (postes.length) { const n = Math.ceil(postes.length / 4), im = new T.InstancedMesh(new T.BoxGeometry(0.35, 0.5, 0.25), new T.MeshStandardMaterial({ color: 0x27272a }), n), m4 = new T.Matrix4(); for (let k = 0; k < n; k++) { const p = postes[k * 4]; m4.makeTranslation(p.x, 5.35, p.z); im.setMatrixAt(k, m4); } im.frustumCulled = false; g.add(im); }   /* caixas de emenda */
    eng.scene.add(g); _g3 = g;
  }
  GT.quadro3D = quadro3D;
  GT.refazer3D = () => { _sig3 = ''; _t3 = -1e9; };   /* [378ª] o desenho dos cabos mudou (js/cabos-simples-378.js) */
  if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro) EnvironmentTimeSystem.porQuadro.push(quadro3D);
  (window.Desenho2DExtra = window.Desenho2DExtra || []).push((ctx, R) => desenhar2D(ctx, R));

  window.GlobalTelecomAndRFGridEngine = GT; window.TelecomManager = GT; window.BroadcastManager = BM;
})();
