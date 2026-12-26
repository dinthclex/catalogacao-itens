/* =====================================================================================================================
 * js/objetos/radio-som-real.js — [323ª rodada, 02/11/2026] O RÁDIO DO CENÁRIO COM ESTAÇÕES DE VERDADE, CHIADO DE SINTONIA E O SOM DE CADA
 * TECNOLOGIA (window.RadioSomReal)
 *
 * Pedido verbatim: "O rádio deve ter estações de verdade e, ao trocar de estação, deve ter o chiado de quando se gira o sintonizador (na janela
 * do modo de estudo também deve ter esse som). O efeito de som de acordo com a tecnologia de construção dos rádios antigos deve ser aplicado."
 *
 * • ESTAÇÕES DE VERDADE: as mesmas do modo estudo (diretório aberto Radio Browser — as emissoras transmitindo pela internet; perto de você
 *   se a localização foi dada no estudo, ou da UF escolhida, ou as mais ouvidas do Brasil; a lista fica guardada 24 h). Painel do rádio ›
 *   📡 Estações: "De verdade (internet)" — o padrão — ou "Do mapa" (as emissoras fictícias do cenário, como antes). Sem internet, volta
 *   sozinho às do mapa.
 * • TROCAR DE ESTAÇÃO (E no rádio): ~0,9 s de CHIADO de sintonia — ruído filtrado com o filtro "andando" (o ponteiro passando pelo dial),
 *   estalos e o assobio de batimento entre as emissoras — e a próxima estação entra.
 * • SOM DE CADA TECNOLOGIA (Web Audio, quando a emissora permite — CORS; senão toca o som direto):
 *     valvulado (anos 40–50, AM): banda estreita (~150–3 500 Hz), saturação suave das válvulas, ronco de 60 Hz da fonte e estalidos;
 *     portátil AM/FM transistorizado: ~180–6 000 Hz, alto-falante pequeno (sem graves), um pouco de chiado;
 *     rádio-relógio: alto-falante minúsculo (~300–5 000 Hz);
 *     de mesa AM/FM, 3 em 1 e boombox (FM estéreo): ~60–13 000 Hz, quase limpo.
 *   O volume cai com a distância (até ~10 m) e o som some quando o rádio é desligado.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const V3 = () => window.View3D;
  const PERFIS = {
    valvulado: { hp: 150, lp: 3500, sat: 2.6, ronco: 0.018, estalo: 0.03, chiado: 0.012 },
    portatil: { hp: 180, lp: 6000, sat: 1.4, ronco: 0, estalo: 0.006, chiado: 0.01 },
    relogio: { hp: 300, lp: 5000, sat: 1.3, ronco: 0, estalo: 0.004, chiado: 0.008 },
    padrao: { hp: 60, lp: 13000, sat: 1.0, ronco: 0, estalo: 0, chiado: 0.003 },
  };
  const esc325 = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const R = { mudo: false, lista: null, carregando: null, falhou: 0, ac: null, rt: new Map() };
  const modoReal = (o) => (o.radioFonte323 || 'real') === 'real' && !/^(cd|fita)$/.test(o.fonte314 || '');
  function ctx() { if (R.ac) return R.ac; try { R.ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { R.ac = null; } return R.ac; }
  async function lista() {
    if (R.lista) return R.lista; if (R.carregando) return R.carregando; if (Date.now() - R.falhou < 120000) return null;
    const RE = window.RadioEstudo; if (!RE || !RE.carregarReais) return null;
    R.carregando = (async () => {
      const ls = RE.lsLer(); let l = ls.cache && Date.now() - ls.cache.em < 864e5 ? ls.cache.lista : null;
      if (!l) l = await RE.carregarReais(ls.geo ? { geo: ls.geo } : { uf: ls.uf || '' });
      const d = RE.montarDial(l || []); const t = d.fm.map((x) => Object.assign({ banda: 'FM' }, x)).concat(d.am.map((x) => Object.assign({ banda: 'AM' }, x)));
      if (!t.length) throw new Error('lista vazia');
      R.lista = t; R.falhou = 0; return t;
    })().catch(() => { R.falhou = Date.now(); reaplicar(); return null; }).finally(() => { R.carregando = null; });
    return R.carregando;
  }
  /** sem internet: os rádios ligados voltam para as emissoras do mapa */
  function reaplicar() { const V = V3(), RX = window.Receptores; if (!V || !V._map || !RX) return; (V._map.objects || []).forEach((o) => { if (o.tipo === 'radio-receptor' && o.receptor && o.receptor.ligado) try { RX.aplicar(o.id); } catch (e) { /* ignora */ } }); }
  function curva(k) { const n = 1024, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i * 2 / n - 1; c[i] = Math.tanh(x * k) / Math.tanh(k); } return c; }
  function ruidoBuf(ac) { const n = ac.sampleRate * 2, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; return b; }
  /** a cadeia de som de um rádio: emissora → filtros da tecnologia → saturação → volume; + ronco, estalos, chiado e o ruído da sintonia */
  function montar(o) {
    const ac = ctx(); if (!ac) return null;
    const P = PERFIS[o.modelo] || PERFIS.padrao, e = { o, perfil: P, audio: document.createElement('audio'), fonte: null, url: null, efeitos: true, idx: o.radioReal323 || 0, varreAte: 0 };
    e.audio.preload = 'none'; e.audio.crossOrigin = 'anonymous';
    e.vol = ac.createGain(); e.vol.gain.value = 0; e.vol.connect(ac.destination);
    e.hp = ac.createBiquadFilter(); e.hp.type = 'highpass'; e.hp.frequency.value = P.hp; e.lp = ac.createBiquadFilter(); e.lp.type = 'lowpass'; e.lp.frequency.value = P.lp; e.lp.Q.value = 0.9;
    e.sat = ac.createWaveShaper(); e.sat.curve = curva(P.sat); e.sat.oversample = '2x';
    e.hp.connect(e.lp); e.lp.connect(e.sat); e.sat.connect(e.vol);
    /* ruídos de fundo: chiado + estalos (mesmo buffer), ronco de 60 Hz */
    e.nz = ac.createBufferSource(); e.nz.buffer = ruidoBuf(ac); e.nz.loop = true; e.nzF = ac.createBiquadFilter(); e.nzF.type = 'bandpass'; e.nzF.frequency.value = 2600; e.nzF.Q.value = 0.7; e.nzG = ac.createGain(); e.nzG.gain.value = P.chiado;
    e.nz.connect(e.nzF); e.nzF.connect(e.nzG); e.nzG.connect(e.vol); e.nz.start();
    e.ass = ac.createOscillator(); e.ass.type = 'sine'; e.assG = ac.createGain(); e.assG.gain.value = 0; e.ass.connect(e.assG); e.assG.connect(e.vol); e.ass.start();
    if (P.ronco) { e.ronco = ac.createOscillator(); e.ronco.frequency.value = 60; e.roncoG = ac.createGain(); e.roncoG.gain.value = P.ronco; e.ronco.connect(e.roncoG); e.roncoG.connect(e.vol); e.ronco.start(); }
    e.audio.addEventListener('error', () => { if (e.audio.crossOrigin && e.url) { e.efeitos = false; const u = e.url; e.audio.removeAttribute('crossorigin'); e.audio.crossOrigin = null; e.audio.src = u; e.audio.play().catch(() => {}); } });   /* sem CORS: toca direto, sem os filtros */
    return e;
  }
  function ligarFonte(e) { if (e.fonte || !e.efeitos) return; try { e.fonte = ctx().createMediaElementSource(e.audio); e.fonte.connect(e.hp); } catch (er) { e.efeitos = false; } }
  function tocar(e, idx) {
    const L = R.lista; if (!L || !L.length) return; e.idx = ((idx % L.length) + L.length) % L.length; const est = L[e.idx]; e.est = est;
    try { e.o.radioReal323 = e.idx; } catch (er) { /* ignora */ }
    if (e.url === est.url) return; e.url = est.url;
    try { e.audio.crossOrigin = 'anonymous'; e.efeitos = true; e.audio.src = est.url; ligarFonte(e); e.audio.play().catch(() => {}); } catch (er) { /* ignora */ }
  }
  /** chiado de sintonia (~0,9 s): o filtro do ruído "anda" como o ponteiro, estalos e o assobio de batimento */
  function varrer(e, dur) {
    const ac = ctx(); if (!ac || !e) return; const t = ac.currentTime, d = dur || 0.9; e.varreAte = performance.now() + d * 1000;
    e.nzG.gain.cancelScheduledValues(t); e.nzG.gain.setValueAtTime(e.nzG.gain.value, t); e.nzG.gain.linearRampToValueAtTime(0.35, t + 0.05); e.nzG.gain.setValueAtTime(0.35, t + d - 0.15); e.nzG.gain.linearRampToValueAtTime(e.perfil.chiado, t + d);
    e.nzF.frequency.cancelScheduledValues(t); e.nzF.frequency.setValueAtTime(900, t); e.nzF.frequency.exponentialRampToValueAtTime(5200, t + d * 0.5); e.nzF.frequency.exponentialRampToValueAtTime(1800, t + d);
    e.assG.gain.cancelScheduledValues(t); [0.12, 0.34, 0.6].forEach((k) => { e.assG.gain.setValueAtTime(0, t + d * k); e.assG.gain.linearRampToValueAtTime(0.05, t + d * k + 0.04); e.assG.gain.linearRampToValueAtTime(0, t + d * k + 0.12); });
    e.ass.frequency.cancelScheduledValues(t); e.ass.frequency.setValueAtTime(2400, t); e.ass.frequency.exponentialRampToValueAtTime(300, t + d);
  }
  function parar(e) { try { e.audio.pause(); e.audio.removeAttribute('src'); e.audio.load(); } catch (er) { /* ignora */ } try { e.vol.gain.setTargetAtTime(0, ctx().currentTime, 0.05); } catch (er) { /* ignora */ } e.url = null; }
  function destruir(e) { parar(e); try { [e.nz, e.ass, e.ronco].forEach((n) => n && n.stop()); e.vol.disconnect(); } catch (er) { /* ignora */ } }
  /* por quadro: liga/desliga, volume pela distância */
  function quadro() {
    const V = V3(); if (!V || !V._map) { R.rt.forEach(destruir); R.rt.clear(); return; }
    if (!R.rt.size && window.Desempenho && Desempenho.semTipo && Desempenho.semTipo(V._map, 'radio-receptor')) return;
    const cam = V._camera, vistos = new Set();
    (V._map.objects || []).forEach((o) => {
      if (o.tipo !== 'radio-receptor') return; const lig = !!(o.receptor && o.receptor.ligado);
      let e = R.rt.get(o.id);
      if (!lig || !modoReal(o)) { if (e) { destruir(e); R.rt.delete(o.id); } return; }
      vistos.add(o.id);
      if (!R.lista) { lista(); return; }
      if (!e) { e = montar(o); if (!e) return; R.rt.set(o.id, e); tocar(e, o.radioReal323 || 0); varrer(e, 0.6); }
      e.o = o;
      const d = cam ? Math.hypot(o.x - cam.x, o.y - cam.z) : 3, ac = ctx(); if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
      const vol = R.mudo ? 0 : Math.max(0, 1 - d / 10) * 0.9;   /* [325ª] mudo com o estudo do rádio aberto (senão tocavam os dois) */
      if (e.efeitos && e.fonte) e.vol.gain.setTargetAtTime(vol, ac.currentTime, 0.1); else { e.vol.gain.setTargetAtTime(vol * 0.5, ac.currentTime, 0.1); e.audio.volume = Math.min(1, vol); }   /* sem efeitos: só o volume do elemento (e o chiado pelo Web Audio) */
      if (!R.mudo) if (window.Acess376) Acess376.cont('rad:' + o.id, o, { rotulo: 'rádio tocando', cat: 'telecom', alcance: 10 }); 
      e.audio.muted = performance.now() < e.varreAte;   /* durante a varredura só o chiado */
    });
    R.rt.forEach((e, id) => { if (!vistos.has(id)) { destruir(e); R.rt.delete(id); } });
  }
  /* trocar de estação (E no rádio) e ligar/desligar: o Receptores do od-telecom continua cuidando das emissoras do mapa */
  function ganchos() {
    const RX = window.Receptores; if (!RX || RX._real323) return !!(RX && RX._real323); RX._real323 = true;
    const achar = (id) => { const V = V3(), m = (V && V._map) || (window.MapView && MapView._map); return m && (m.objects || []).find((q) => q.id === id); };
    const ap0 = RX.aplicar.bind(RX), px0 = RX.proxima.bind(RX);
    RX.aplicar = function (id) {
      const o = achar(id);
      if (o && o.tipo === 'radio-receptor' && modoReal(o) && R.falhou === 0) { const a = RX._rt.get(id); if (a && a.som) { try { a.som.parar(); } catch (e) { /* ignora */ } a.som = null; } RX._rt.set(id, Object.assign(a || {}, { som: null })); if (o.receptor && o.receptor.ligado) lista(); return; }
      return ap0(id);
    };
    RX.proxima = function (id) {
      const o = achar(id);
      if (o && o.tipo === 'radio-receptor' && modoReal(o) && R.lista) {
        const e = R.rt.get(id), n = (((o.radioReal323 || 0) + (RX._dir325 || 1)) % R.lista.length + R.lista.length) % R.lista.length; RX._dir325 = 1; const r = Object.assign({}, o.receptor || {}); r.ligado = true;
        try { if (window.InfraTipos && InfraTipos.paraTodos) InfraTipos.paraTodos(id, (x) => { x.receptor = r; x.radioReal323 = n; }); else Object.assign(o, { receptor: r, radioReal323: n }); if (window.InfraTipos) InfraTipos.salvar(); } catch (er) { Object.assign(o, { receptor: r, radioReal323: n }); }
        if (e) { varrer(e, 0.9); setTimeout(() => tocar(e, n), 450); }
        const est = R.lista[n]; try { Utils.toast('📻 ' + est.banda + ' ' + est.fr + ' — ' + est.n + (est.uf ? ' (' + est.uf + ')' : ''), { duration: 2200 }); } catch (er) { /* ignora */ }
        return;
      }
      return px0(id);
    };
    return true;
  }
  /** [325ª] "Deve ser possível trocar de estação de rádio pela janela de propriedades." — escolher da lista (ou ⏮/⏭), com o chiado */
  function escolher(id, n) {
    const V = V3(), m = (V && V._map) || (window.MapView && MapView._map), o = m && (m.objects || []).find((q) => q.id === id); if (!o || !R.lista) return;
    n = ((n % R.lista.length) + R.lista.length) % R.lista.length; const r = Object.assign({}, o.receptor || {}); r.ligado = true;
    try { if (window.InfraTipos && InfraTipos.paraTodos) InfraTipos.paraTodos(id, (x) => { x.receptor = r; x.radioReal323 = n; x.radioFonte323 = 'real'; }); else Object.assign(o, { receptor: r, radioReal323: n, radioFonte323: 'real' }); if (window.InfraTipos) InfraTipos.salvar(); } catch (er) { Object.assign(o, { receptor: r, radioReal323: n }); }
    const e = R.rt.get(id); if (e) { varrer(e, 0.9); setTimeout(() => tocar(e, n), 450); }
    const est = R.lista[n]; try { Utils.toast('📻 ' + est.banda + ' ' + est.fr + ' — ' + est.n, { duration: 2000 }); } catch (er) { /* ignora */ }
  }
  /* painel do rádio: de onde vêm as estações */
  function painel() {
    const d = window.ObjDet && ObjDet.REG['radio-receptor']; if (!d || d._real323) return !!(d && d._real323); d._real323 = true;
    const h0 = d.painelExtra, w0 = d.wireExtra;
    d.painelExtra = (obj) => { const e = R.rt.get(obj.id), est = e && e.est; return (h0 ? (h0(obj) || '') : '') + '<div class="map-panel-section"><div class="map-panel-section-title">📡 Estações</div><label class="map-panel-field"><span>De onde</span><select id="rr323-fonte"><option value="real"' + ((obj.radioFonte323 || 'real') === 'real' ? ' selected' : '') + '>De verdade (internet) — com chiado ao trocar</option><option value="mapa"' + (obj.radioFonte323 === 'mapa' ? ' selected' : '') + '>Do mapa (emissoras do cenário)</option></select></label>'
      + '<div style="font-size:11.5px;opacity:.8">' + (est ? 'Tocando: ' + est.banda + ' ' + est.fr + ' — ' + est.n + (e.efeitos ? '' : ' (sem filtros: a emissora não permite processar o som)') : R.falhou ? 'Sem acesso às rádios da internet agora — usando as do mapa.' : 'Ligue o rádio (E) — E de novo troca de estação.') + ' Som com o timbre da tecnologia do aparelho (' + ({ valvulado: 'válvulas, AM', portatil: 'transistor, alto-falante pequeno', relogio: 'alto-falante minúsculo' }[obj.modelo] || 'FM, quase limpo') + ').</div>'
      + '<div style="display:flex;gap:4px;align-items:center;margin-top:6px" title="Trocar de estação (com o chiado de sintonia)"><button type="button" class="btn secondary sm" id="rr325-ant" title="Estação anterior">⏮</button><select id="rr325-est" style="flex:1;min-width:0" title="Escolher a estação">' + (R.lista ? R.lista.map((x, i) => '<option value="' + i + '"' + (i === (obj.radioReal323 || 0) ? ' selected' : '') + '>' + x.banda + ' ' + String(x.fr).replace('.', ',') + ' — ' + esc325(x.n) + '</option>').join('') : '<option value="">(lista ainda não carregada)</option>') + '</select><button type="button" class="btn secondary sm" id="rr325-prox" title="Próxima estação">⏭</button></div>'
      + '<div style="font-size:11px;opacity:.7;margin-top:3px">Diretório aberto Radio Browser (radio-browser.info).</div></div>'; };
    d.wireExtra = (panel, obj, ctxP, salvar) => { if (w0) w0(panel, obj, ctxP, salvar);
      const sel = panel.querySelector('#rr325-est'), enche = () => { if (!sel || !R.lista) return; sel.innerHTML = R.lista.map((x, i) => '<option value="' + i + '"' + (i === (obj.radioReal323 || 0) ? ' selected' : '') + '>' + x.banda + ' ' + String(x.fr).replace('.', ',') + ' — ' + esc325(x.n) + '</option>').join(''); };
      if (sel) { if (!R.lista) lista().then(enche); sel.addEventListener('change', () => { if (sel.value !== '') { obj.radioReal323 = +sel.value; escolher(obj.id, +sel.value); } }); }
      const pa = (k) => { const n = (obj.radioReal323 || 0) + k; if (R.lista) obj.radioReal323 = ((n % R.lista.length) + R.lista.length) % R.lista.length; if (R.lista) { escolher(obj.id, n); if (sel) sel.value = String(((n % R.lista.length) + R.lista.length) % R.lista.length); } else lista().then(() => { enche(); escolher(obj.id, n); }); };
      const ba = panel.querySelector('#rr325-ant'), bp = panel.querySelector('#rr325-prox'); if (ba) ba.onclick = () => pa(-1); if (bp) bp.onclick = () => pa(1);
      const s = panel.querySelector('#rr323-fonte'); if (s) s.addEventListener('change', () => { salvar({ radioFonte323: s.value }); setTimeout(() => { try { window.Receptores && Receptores.aplicar(obj.id); } catch (e) { /* ignora */ } }, 50); }); };
    return true;
  }
  (function ligar() {
    const E = window.EnvironmentTimeSystem; if (E && E.porQuadro && !E._real323) { E._real323 = true; let ult = 0; E.porQuadro.push(() => { const t = performance.now(); if (t - ult < 120) return; ult = t; try { quadro(); } catch (er) { /* nunca derruba o laço */ } }); }
    const ok = !!(E && E._real323) && ganchos() && painel(); if (!ok) setTimeout(ligar, 800);
  })();
  window.RadioSomReal = { R, lista, varrer, PERFIS, modoReal, escolher };
})();
