/* =====================================================================================================================
 * js/objetos/radio-controles-365.js — [365ª rodada, lote 5] RÁDIO: VOLUME E OPÇÕES NO "E" (window.RadioControles365)
 *
 * Pedido (resumo): "os objetos Rádio devem ter controle de volume. Uma vez ligado com o 'E', não está sendo possível desligar sem ter de
 * entrar na janela de propriedades. Após ligar, o 'E' deve apresentar opções, dentre elas, 'Desligar', além de os botões para avançar a
 * estação e ir para a estação anterior."
 *
 * O que faz:
 *  • E num rádio DESLIGADO: liga (como antes). E num rádio LIGADO: abre um menu pequeno no centro da tela —
 *      ⏮ Estação anterior · Próxima estação ⏭ · 🔉 / 🔊 volume (barra) · ⏻ Desligar · ✕ Fechar.
 *    Funciona pelo mouse (o cursor é liberado enquanto o menu está aberto) ou pelo teclado: ← / → estação, ↑ / ↓ volume, D desliga,
 *    E ou Esc fecha. O menu some sozinho depois de alguns segundos sem uso.
 *  • VOLUME por rádio (obj.receptor.volume, 0–100 %, padrão 90 %): vale para as estações de verdade (internet) e as do mapa; também na
 *    janela de propriedades (barra "🔊 Volume").
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (window.RadioControles365) return;
  const V3 = () => window.View3D;
  const toast = (t) => { try { Utils.toast(t, { duration: 1800 }); } catch (e) { /* ignora */ } };
  const mapa = () => { const V = V3(); return (V && V._map) || (window.MapView && MapView._map); };
  const achar = (id) => { const m = mapa(); return m && (m.objects || []).find((q) => q.id === id); };
  const volDe = (o) => { const v = o && o.receptor && o.receptor.volume; return v == null ? 0.9 : Math.max(0, Math.min(1, +v)); };
  function gravar(o, patch) {
    try { if (window.InfraTipos && InfraTipos.paraTodos) { InfraTipos.paraTodos(o.id, (x) => Object.assign(x, patch)); if (InfraTipos.salvar) InfraTipos.salvar(); return; } } catch (e) { /* ignora */ }
    try { if (window.Interacao && Interacao.gravarObj) { Interacao.gravarObj(o.id, patch); return; } } catch (e) { /* ignora */ }
    Object.assign(o, patch);
  }
  function definirVolume(o, v) {
    v = Math.max(0, Math.min(1, v)); const r = Object.assign({}, o.receptor || {}, { volume: Math.round(v * 100) / 100 }); gravar(o, { receptor: r }); aplicarVolume(o);
    return v;
  }
  /** aplica o volume nas duas cadeias de som: rádio de verdade (RadioSomReal) e emissoras do mapa (BroadcastManager) */
  function aplicarVolume(o) {
    const v = volDe(o);
    try { const RX = window.Receptores, a = RX && RX._rt && RX._rt.get(o.id); if (a && a.som) { if (a.som.setVolume) a.som.setVolume(v); else if (a.som.gain && a.som.gain.gain) a.som.gain.gain.value = v; else if (a.som.audio) a.som.audio.volume = v; } } catch (e) { /* ignora */ }
  }
  /* o RadioSomReal calcula o volume pela distância a cada quadro: multiplicamos pelo volume do aparelho (gancho no GainNode/elemento) */
  function ganchoSomReal() {
    const R = window.RadioSomReal; if (!R || R._vol365) return; R._vol365 = true;
    const mapaRT = R.R && R.R.rt; if (!mapaRT) return;
    setInterval(() => { try { mapaRT.forEach((e, id) => { const o = achar(id); if (!o || !e) return; const v = volDe(o); if (e.vol && e.vol.gain && !e._v365) { const g = e.vol.gain, st = g.setTargetAtTime.bind(g); g.setTargetAtTime = (x, t, c) => st(x * volDe(e.o || o), t, c); e._v365 = true; } if (e.audio && !e._a365) { const desc = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'volume'); if (desc && desc.set) { Object.defineProperty(e.audio, 'volume', { configurable: true, get() { return desc.get.call(this); }, set(x) { desc.set.call(this, Math.max(0, Math.min(1, x * volDe(e.o || o)))); } }); e._a365 = true; } } void v; }); } catch (er) { /* ignora */ } }, 500);
  }

  /* emissoras do mapa (BroadcastManager): um ganho com o volume do aparelho entre o som e o destino espacial */
  function ganchoMapa() {
    const B = window.BroadcastManager; if (!B || !B.tocarReceptor || B._vol365) return !!(B && B._vol365); B._vol365 = true;
    const t0 = B.tocarReceptor.bind(B);
    B.tocarReceptor = function (receptorId, est) {
      const A = window.UnifiedAudioManager || window.AudioManager || null; let ganho = null; const o = achar(receptorId);
      const alvo = A && A.createSpatialSource ? A : null, c0 = alvo && alvo.createSpatialSource;
      if (alvo) alvo.createSpatialSource = function (id, f, opc) { return c0.call(this, id, (ctx, dest) => { ganho = ctx.createGain(); ganho.gain.value = volDe(achar(receptorId) || o); ganho.connect(dest); return f(ctx, ganho); }, opc); };
      let r; try { r = t0(receptorId, est); } finally { if (alvo) alvo.createSpatialSource = c0; }
      if (r) r.setVolume = (v) => { if (ganho) ganho.gain.value = v; };
      return r;
    };
    return true;
  }
  // ─────────────────────────── menu do E ───────────────────────────
  let MENU = null;
  function fechar() { if (!MENU) return; try { MENU.el.remove(); } catch (e) { /* ignora */ } document.removeEventListener('keydown', MENU.tecla, true); clearTimeout(MENU.t); MENU = null; }
  function abrir(o) {
    fechar(); const RX = window.Receptores; if (!RX) return;
    try { if (document.exitPointerLock) document.exitPointerLock(); } catch (e) { /* ignora */ }
    const el = document.createElement('div'); el.className = 'rc365';
    el.style.cssText = 'position:fixed;left:50%;top:58%;transform:translate(-50%,0);z-index:10600;background:rgba(15,23,42,.96);color:#e2e8f0;border:1px solid #475569;border-radius:12px;padding:10px 12px;font:13px system-ui,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.5);min-width:330px';
    const nomeEst = () => { try { const R = window.RadioSomReal, e = R && R.R && R.R.rt && R.R.rt.get(o.id); if (e && e.est) return e.est.banda + ' ' + e.est.fr + ' — ' + e.est.n; } catch (er) { /* ignora */ } return 'Estação ' + ((o.receptor && o.receptor.estacao) || ''); };
    el.innerHTML = '<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px"><b style="flex:1">📻 ' + (o.nome || 'Rádio') + '</b><button type="button" data-x title="Fechar (E ou Esc)" style="background:none;border:0;color:#cbd5e1;font-size:16px;cursor:pointer">✕</button></div>'
      + '<div data-est style="font-size:12px;opacity:.85;margin-bottom:8px"></div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px"><button type="button" class="btn secondary sm" data-ant title="Estação anterior (←)">⏮ Anterior</button><button type="button" class="btn secondary sm" data-prox title="Próxima estação (→)">Próxima ⏭</button><button type="button" class="btn danger sm" data-off title="Desligar o rádio (D)">⏻ Desligar</button></div>'
      + '<label style="display:flex;align-items:center;gap:8px" title="Volume do aparelho (↑ / ↓)"><span>🔉</span><input type="range" min="0" max="100" step="1" data-vol style="flex:1"><span>🔊</span><span data-vv style="width:38px;text-align:right"></span></label>'
      + '<div style="font-size:11px;opacity:.65;margin-top:6px">Teclado: ← → estação · ↑ ↓ volume · D desliga · E/Esc fecha</div>';
    document.body.appendChild(el);
    const q = (s) => el.querySelector(s), vol = q('[data-vol]'), vv = q('[data-vv]');
    const mostra = () => { const v = volDe(achar(o.id) || o); vol.value = String(Math.round(v * 100)); vv.textContent = Math.round(v * 100) + ' %'; q('[data-est]').textContent = '📡 ' + nomeEst(); };
    const adiar = () => { clearTimeout(MENU && MENU.t); if (MENU) MENU.t = setTimeout(fechar, 12000); };
    const est = (d) => { const RX2 = window.Receptores; if (!RX2) return; RX2._dir325 = d; RX2.proxima(o.id); setTimeout(mostra, 700); adiar(); };
    const desligar = () => { const ob = achar(o.id) || o; if (ob.receptor && ob.receptor.ligado) RX.alternar(o.id); toast('📻 Rádio desligado'); fechar(); };
    const passoVol = (d) => { const ob = achar(o.id) || o; definirVolume(ob, volDe(ob) + d); mostra(); adiar(); };
    q('[data-x]').onclick = fechar; q('[data-ant]').onclick = () => est(-1); q('[data-prox]').onclick = () => est(1); q('[data-off]').onclick = desligar;
    vol.oninput = () => { const ob = achar(o.id) || o; definirVolume(ob, +vol.value / 100); vv.textContent = vol.value + ' %'; adiar(); };
    ['pointerdown', 'mousedown', 'wheel'].forEach((t) => el.addEventListener(t, (e) => e.stopPropagation()));
    const tecla = (e) => {
      const k = e.key; if (/^(ArrowLeft|ArrowRight|ArrowUp|ArrowDown|Escape|e|E|d|D)$/.test(k)) { e.preventDefault(); e.stopPropagation(); } else return;
      if (k === 'ArrowLeft') est(-1); else if (k === 'ArrowRight') est(1); else if (k === 'ArrowUp') passoVol(0.1); else if (k === 'ArrowDown') passoVol(-0.1); else if (k === 'd' || k === 'D') desligar(); else fechar();
    };
    document.addEventListener('keydown', tecla, true);
    MENU = { el, tecla, t: null, id: o.id }; mostra(); adiar();
  }

  // ─────────────────────────── E: antes do "trocar de estação" do od-telecom ───────────────────────────
  (function registrar() {
    const I = window.Interacao; if (!I || !I.registrar) { setTimeout(registrar, 700); return; } if (I._radio365) return; I._radio365 = true;
    I.registrar({ id: 'radio365', prioridade: 27, alvo(m) {
      if (!m.obj || m.obj.tipo !== 'radio-receptor' || !(m.obj.receptor && m.obj.receptor.ligado)) return null;
      return { rotulo: 'opções do rádio (desligar, estações, volume)', executar: () => abrir(m.obj) };
    } });
  })();

  // ─────────────────────────── janela de propriedades: barra de volume ───────────────────────────
  function painel() {
    const d = window.ObjDet && ObjDet.REG && ObjDet.REG['radio-receptor']; if (!d) return false; if (d._vol365) return true; d._vol365 = true;
    const h0 = d.painelExtra, w0 = d.wireExtra;
    d.painelExtra = (obj) => (h0 ? (h0(obj) || '') : '') + '<div class="map-panel-section"><div class="map-panel-section-title">🔊 Volume</div><label style="display:flex;gap:8px;align-items:center"><span>🔉</span><input type="range" id="rc365-vol" min="0" max="100" step="1" value="' + Math.round(volDe(obj) * 100) + '" style="flex:1"><span>🔊</span><span id="rc365-vv">' + Math.round(volDe(obj) * 100) + ' %</span></label>'
      + '<div style="display:flex;gap:4px;margin-top:6px"><button type="button" class="btn secondary sm" id="rc365-onoff">' + (obj.receptor && obj.receptor.ligado ? '⏻ Desligar' : '⏻ Ligar') + '</button></div></div>';
    d.wireExtra = (panel, obj, ctx, salvar) => { if (w0) w0(panel, obj, ctx, salvar);
      const r = panel.querySelector('#rc365-vol'), t = panel.querySelector('#rc365-vv'), b = panel.querySelector('#rc365-onoff');
      if (r) r.addEventListener('input', () => { definirVolume(obj, +r.value / 100); if (t) t.textContent = r.value + ' %'; });
      if (b) b.onclick = () => { try { window.Receptores.alternar(obj.id); } catch (e) { /* ignora */ } const o2 = achar(obj.id) || obj; b.textContent = o2.receptor && o2.receptor.ligado ? '⏻ Desligar' : '⏻ Ligar'; };
    };
    return true;
  }
  (function inst() { const ok = painel(); ganchoSomReal(); const okB = ganchoMapa(); if (!ok || !okB || !(window.RadioSomReal && window.RadioSomReal._vol365)) setTimeout(inst, 1000); })();

  window.RadioControles365 = { abrir, fechar, definirVolume, volDe };
})();
