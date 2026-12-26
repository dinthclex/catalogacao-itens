/* ============================================================================================================================================
 * js/objetos/controles-remotos-374.js — [374ª rodada, lote G] CONTROLES REMOTOS PAREADOS: PORTÃO E TELEVISÃO (window.Controles374)
 *
 * Pedidos (verbatim):
 *  • "Sobre os objetos controle remoto, deve ter controle remoto do objeto Projetor, do objeto portão automático e do objeto televisão."
 *  • "O controle dos portões devem ser um objeto à parte, que serve para aquele portão. É que nem a sistemática de chaves para as fechaduras e
 *    cadeados do catálogo."
 *
 * Como as chaves (js/objetos/portas-chaves.js): cada aparelho comandado (portão automático, TV) ganha um CÓDIGO único (obj.controleCod, ex.:
 * "R4K-82QX"), criado na primeira vez que é pareado; o controle guarda o código do aparelho dele (obj.controle374 = { a, b } — os botões A e B
 * do controle de portão podem comandar 2 portões, como os controles de 433 MHz de verdade). Um controle só comanda o aparelho pareado; sem
 * par, o primeiro uso "aprende" o aparelho mais perto (como apertar o botão de programação da central).
 *  • Portão: objeto 📟 "Controle remoto de portão" (tipo controle-portao, já existia como item de mão: R aciona) — agora pareado. O modelo
 *    "Controle remoto de 4 botões" do grupo do portão automático (369ª) funciona igual. Alcance: 30 m (rádio, atravessa paredes).
 *  • TV: objeto novo 📺 "Controle remoto de TV" (controle-tv374): ⏻, canais ▲▼, números, volume ±, mudo — para a TV de tubo (canais do
 *    CRTFuncional) e o aparelho de TV moderno (tv-receptor). Alcance: 8 m (infravermelho).
 *  • Projetor: o controle do projetor (controle-projetor, 350ª) já existe e já é pareado pelo campo "Projetor" do painel dele.
 * Uso: E no controle (no cenário) abre o teclado do controle numa janelinha; com o controle NA MÃO, R aperta o botão principal (A / ⏻).
 * Painéis: no controle, "Pareado com" (lista dos aparelhos do mapa) e "Parear com o mais perto"; no portão e na TV, o código e
 * "📟 Pôr um controle pareado ao lado".
 * [377ª] "todos devem ser funcionais e ter os símbolos nas teclas e na carcaça do controle": as teclas, os símbolos e a peça 3D vêm de
 *    controles-teclas-377.js (uma planta só para o 3D e para a janela); o controle de 4 botões comanda até 4 portões; a TV ganhou canal
 *    anterior (↺), informação, desligar sozinha e favoritos, e a TV moderna obedece a todas as teclas (números, canal −, volume, mudo).
 * JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.Controles374) return;
  const toast = (t, ty) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { type: ty || 'ok', duration: 2600 }); } catch (e) { /* ignora */ } };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const V3 = () => window.View3D;
  const mapas = () => { const L = []; [V3() && V3()._map, window.MapView && MapView._map].forEach((m) => { if (m && L.indexOf(m) < 0) L.push(m); }); return L; };
  const mapa = () => mapas()[0] || null;
  const ehPortao = (o) => !!o && (o.tipo === 'portao-automatico' || (o.tipo === 'portao-automatico369' && o.modelo !== 'controle'));
  const ehTV = (o) => !!o && (o.tipo === 'tv-crt' || o.tipo === 'tv-receptor');
  const ehCtlPortao = (o) => !!o && (o.tipo === 'controle-portao' || (o.tipo === 'portao-automatico369' && o.modelo === 'controle'));
  const ehCtlTV = (o) => !!o && o.tipo === 'controle-tv374';
  const ALC = { portao: 30, tv: 8 };
  const nomeDe = (o) => o.nome || (ehPortao(o) ? 'Portão automático' : o.tipo === 'tv-crt' ? 'TV de tubo' : 'Aparelho de TV');

  /* ─── códigos e gravação (todas as cópias do objeto: mapa do 3D e da planta) ─── */
  function novoCod() {
    const usados = new Set(); mapas().forEach((m) => (m.objects || []).forEach((o) => o.controleCod && usados.add(o.controleCod)));
    const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let c; do { c = 'R'; for (let i = 0; i < 6; i++) c += A[(Math.random() * A.length) | 0]; c = c.slice(0, 3) + '-' + c.slice(3); } while (usados.has(c)); return c;
  }
  function gravar(o, patch) {
    mapas().forEach((m) => { const x = (m.objects || []).find((y) => y.id === o.id); if (x) Object.assign(x, patch); }); Object.assign(o, patch);
    try { const V = V3(); if (V && V._map && V._saveMap) V._saveMap('controle374'); else if (window.MapView && MapView._saveMap) MapView._saveMap('controle374'); else if (window.DB && DB.saveMap && mapa()) DB.saveMap(mapa()); } catch (e) { /* ignora */ }
  }
  const codDe = (alvo) => { if (!alvo.controleCod) gravar(alvo, { controleCod: novoCod() }); return alvo.controleCod; };
  const porCod = (cod, filtro) => { if (!cod) return null; for (const m of mapas()) { const o = (m.objects || []).find((x) => x.controleCod === cod && filtro(x)); if (o) return o; } return null; };
  /** onde está quem aperta: o personagem no 3D (o controle está na mão dele) ou o próprio controle */
  function posEmissor(ctl) { const V = V3(), c = V && V._engine && V._camera; return c ? { x: c.x, z: c.z } : { x: (ctl && ctl.x) || 0, z: (ctl && ctl.y) || 0 }; }
  function maisPerto(filtro, pos, max) { let best = null, bd = max * max; ((mapa() && mapa().objects) || []).forEach((o) => { if (!filtro(o)) return; const d = Math.pow(o.x - pos.x, 2) + Math.pow(o.y - pos.z, 2); if (d < bd) { bd = d; best = o; } }); return best; }
  /** aparelho do botão (A/B do portão, ou o da TV); sem par, aprende o mais perto */
  function alvoDo(ctl, botao, tipo) {
    const filtro = tipo === 'tv' ? ehTV : ehPortao, c = (ctl && ctl.controle374) || {}, k = botao || 'a';
    let a = porCod(c[k], filtro); if (a) return { alvo: a };
    if (c[k]) return { erro: '📡 O aparelho pareado com o botão ' + k.toUpperCase() + ' não está mais no mapa (código ' + c[k] + ').' };
    const usados = Object.keys(c).map((q) => c[q]); a = maisPerto((x) => filtro(x) && !(x.controleCod && usados.indexOf(x.controleCod) >= 0), posEmissor(ctl), ALC[tipo]) || maisPerto(filtro, posEmissor(ctl), ALC[tipo]);   /* [377ª] cada botão aprende um aparelho diferente */ if (!a) return { erro: tipo === 'tv' ? '📺 Nenhuma TV a menos de 8 m para parear.' : '🚘 Nenhum portão automático a menos de 30 m para parear.' };
    if (ctl) { const n = Object.assign({}, c, { [k]: codDe(a) }); if (ctl.id) gravar(ctl, { controle374: n }); else ctl.controle374 = n; toast('📡 Controle pareado com ' + nomeDe(a) + ' (' + a.controleCod + ').'); }
    return { alvo: a };
  }
  const longe = (alvo, ctl, tipo) => { const p = posEmissor(ctl), d = Math.hypot(alvo.x - p.x, alvo.y - p.z); return d > ALC[tipo] ? d : 0; };

  /* ─── ações ─── */
  function portao(ctl, botao) {
    const r = alvoDo(ctl, botao, 'portao'); if (r.erro) return r.erro; const g = r.alvo, d = longe(g, ctl, 'portao');
    if (d) return '📡 Fora do alcance: o portão está a ' + d.toFixed(0) + ' m (o controle alcança 30 m).';
    if (g.trancada) return '🔒 O portão está trancado (a chave destranca).';
    const ab = Object.assign({}, g.abertos || {}), novo = !ab.portao; ab.portao = novo;
    if (window.Interacao && Interacao.gravarObj) Interacao.gravarObj(g.id, { abertos: ab }); else gravar(g, { abertos: ab });
    bip();
    return (novo ? '🚘 Abrindo ' : '🚘 Fechando ') + nomeDe(g).toLowerCase() + ' (' + g.controleCod + ').';
  }
  function tvGravar(o, patch) { if (window.InfraTipos && InfraTipos.paraTodos) { InfraTipos.paraTodos(o.id, (x) => Object.assign(x, patch)); try { InfraTipos.salvar(); } catch (e) { /* ignora */ } } else gravar(o, patch); Object.assign(o, patch); }
  /* [377ª] desligar sozinha: 15, 30, 60 min, cancelada */
  const DORMIR = new Map(), TEMPOS = [15, 30, 60];
  function dormir(o) {
    const d = DORMIR.get(o.id); if (d) clearTimeout(d.t); const i = d ? d.i + 1 : 0; if (i >= TEMPOS.length) { DORMIR.delete(o.id); return '🌙 Desligar sozinha: cancelado.'; }
    DORMIR.set(o.id, { i, t: setTimeout(() => { DORMIR.delete(o.id); const x = ((mapa() && mapa().objects) || []).find((y) => y.id === o.id); if (!x) return; if (x.tipo === 'tv-receptor') { if (x.receptor && x.receptor.ligado && window.Receptores) Receptores.alternar(x.id); } else if (x.ligado) { tvGravar(x, { ligado: false }); try { V3()._engine.rebuildObjectIncremental(x); } catch (e) { /* ignora */ } } }, TEMPOS[i] * 60000) }); return '🌙 A TV desliga em ' + TEMPOS[i] + ' min.';
  }
  /* [377ª] TV moderna: as mesmas teclas. Com emissoras no mapa, o número é a ordem da emissora; sem emissoras, os canais do app. */
  function tvModerna(o, tecla) {
    const R = window.Receptores, C = window.CRTFuncional; if (!R) return 'O aparelho de TV não respondeu.'; const on = !!(o.receptor && o.receptor.ligado); if (tecla === 'power') { R.alternar(o.id); return on ? '📺 TV desligada.' : '📺 TV ligada.'; } if (!on) return '📺 A TV está desligada (⏻ liga).';
    const L = R.lista ? R.lista(o.id) : [], tela = R.telaDe && R.telaDe(o.id), osd = (k) => { if (tela) { tela[k] = performance.now(); tela._q = -1; } }, rec = Object.assign({}, o.receptor);
    if (tecla === 'dormir') return dormir(o);
    if (tecla === 'vol+' || tecla === 'vol-' || tecla === 'mudo') { const v0 = rec.volume != null ? Math.round(rec.volume * 20) : 18, m = tecla === 'mudo' ? !o.mudo374 : false, v = tecla === 'mudo' ? (m ? 0 : (o.volAntes374 != null ? o.volAntes374 : 18)) : Math.max(0, Math.min(20, v0 + (tecla === 'vol+' ? 2 : -2))); if (m) o.volAntes374 = v0; tvGravar(o, { volume: v, mudo374: m, volAntes374: o.volAntes374, receptor: Object.assign(rec, { volume: v / 20 }) }); if (R.volume) R.volume(o.id, v / 20); osd('tVol'); return m ? '🔇 Mudo' : tecla === 'mudo' ? '🔊 Som de volta' : '🔊 Volume ' + v; }
    if (L.length) { let i = L.findIndex((x) => x.id === rec.estacao); const n0 = i; if (tecla === 'ch+') i = (i + 1) % L.length; else if (tecla === 'ch-') i = (i + L.length - 1) % L.length; else if (/^n\d$/.test(tecla)) i = +tecla[1] - 1; else if (/^f\d$/.test(tecla)) i = +tecla[1]; else if (tecla === 'ult') i = L.findIndex((x) => x.id === o.canalAntes377);
      if (tecla !== 'info') { if (!L[i]) return '📺 Não há canal nessa posição (' + L.length + ' no ar).'; if (i !== n0) { tvGravar(o, { canalAntes377: rec.estacao, receptor: Object.assign(rec, { estacao: L[i].id }) }); R.aplicar(o.id); } } osd('tOsd'); return '📺 ' + (i + 1) + ' — ' + (L[i] ? L[i].nome : 'sem canal'); }
    return canalApp(o, tecla, osd) || '';
  }
  /* canais do app (TV de tubo e TV moderna sem emissoras no mapa) */
  function canalApp(o, tecla, osd) {
    const C = window.CRTFuncional; if (!C || !C.CANAIS) return ''; const L = C.CANAIS, atual = C.canalDe(o); let n = null;
    if (tecla === 'info') n = atual; else if (tecla === 'ult') { n = L.find((c) => c.n === +o.canalAntes377); if (!n) return '📺 Ainda não houve troca de canal.'; } else if (/^f\d$/.test(tecla)) n = L[+tecla[1]];
    else if (/^n\d$/.test(tecla)) { const a = performance.now(), comeca = (q) => L.some((c) => String(c.n).indexOf(q) === 0 && String(c.n) !== q); let s = (canalApp.d && a - canalApp.t < 1800 ? canalApp.d : '') + tecla[1]; if (s.length > 1 && !comeca(s) && !L.some((c) => String(c.n) === s)) s = tecla[1]; canalApp.t = a; canalApp.d = comeca(s) ? s : ''; n = L.find((c) => String(c.n) === String(+s)); if (!n) return canalApp.d ? '📺 Canal ' + s + '– (falta um número)' : '📺 Canal ' + s + ' não sintonizado.'; }
    else if (tecla === 'ch+' || tecla === 'ch-') { const i = L.indexOf(atual); n = L[(i + (tecla === 'ch+' ? 1 : L.length - 1)) % L.length]; } if (!n) return '';
    if (n !== atual) tvGravar(o, { canalNum: n.n, canalAntes377: atual.n }); osd('tOsd'); return '📺 Canal ' + n.n + ' — ' + n.nome;
  }
  function tv(ctl, tecla) {
    const r = alvoDo(ctl, 'a', 'tv'); if (r.erro) return r.erro; const o = r.alvo, d = longe(o, ctl, 'tv');
    if (d) return '📡 Fora do alcance do infravermelho: a TV está a ' + d.toFixed(1) + ' m (até 8 m, apontando para ela).';
    const C = window.CRTFuncional, eng = V3() && V3()._engine;
    if (o.tipo === 'tv-receptor') return tvModerna(o, tecla);
    const ligada = !!o.ligado;
    if (tecla === 'power') { tvGravar(o, { ligado: !ligada }); try { eng && eng.rebuildObjectIncremental(o); } catch (e) { /* ignora */ } return ligada ? '📺 TV desligada.' : '📺 TV ligada.'; }
    if (!ligada) return '📺 A TV está desligada (⏻ liga).';
    const tela = C && C.TELAS && C.TELAS.get(o.id), osd = (k) => { if (tela) { tela[k] = performance.now(); tela.t = 0; } };
    if (tecla === 'dormir') return dormir(o);
    if (/^(ch[+-]|n\d|f\d|ult|info)$/.test(tecla)) return canalApp(o, tecla, osd);
    if (tecla === 'vol+' || tecla === 'vol-') { const v = Math.max(0, Math.min(20, (o.volume != null ? +o.volume : 12) + (tecla === 'vol+' ? 2 : -2))); tvGravar(o, { volume: v, mudo374: false }); osd('tVol'); return '🔊 Volume ' + v; }
    if (tecla === 'mudo') { const m = !o.mudo374; tvGravar(o, m ? { mudo374: true, volAntes374: o.volume != null ? +o.volume : 12, volume: 0 } : { mudo374: false, volume: o.volAntes374 != null ? o.volAntes374 : 12 }); osd('tVol'); return m ? '🔇 Mudo' : '🔊 Som de volta'; }
    return '';
  }
  function bip() { try { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; const c = bip.c || (bip.c = new A()), o = c.createOscillator(), g = c.createGain(); o.type = 'square'; o.frequency.value = 2400; g.gain.value = 0.025; o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + 0.06); } catch (e) { /* ignora */ } }

  /* ─── janela do teclado do controle ─── */
  const CSS = `.rc374{position:fixed;right:24px;top:90px;z-index:12050;display:flex;gap:10px;align-items:flex-start;font:12px system-ui,sans-serif;color:#e5e7eb}
.rc374 .corpo{width:132px;padding:14px 12px;border-radius:26px;background:linear-gradient(160deg,#30343a,#15171a);box-shadow:0 12px 30px rgba(0,0,0,.55),inset 0 1px 0 rgba(255,255,255,.08)}
.rc374 .led{width:8px;height:8px;border-radius:50%;background:#3a0a0a;margin:0 auto 10px;transition:background .08s}.rc374 .led.on{background:#ff3b30;box-shadow:0 0 8px #ff3b30}
.rc374 .lin{display:flex;gap:6px;margin:6px 0}.rc374 .grade{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:8px 0}
.rc374 button{flex:1;border:0;cursor:pointer;color:#e5e7eb;background:radial-gradient(circle at 40% 30%,#6b7280,#3f444c 70%);border-radius:10px;padding:7px 0;font:600 11px system-ui,sans-serif;box-shadow:0 2px 0 #111,inset 0 1px 0 rgba(255,255,255,.18);transition:filter .12s,transform .06s}
.rc374 button:hover{filter:brightness(1.18)}.rc374 button:active{transform:translateY(1px);box-shadow:0 1px 0 #111}
.rc374 button.pw{background:radial-gradient(circle at 40% 30%,#f87171,#b91c1c 70%)}.rc374 button.gr{padding:14px 0;font-size:15px}
.rc374 .lado{width:220px;background:var(--surface,#151a22);border:1px solid var(--border,#334155);border-radius:10px;padding:10px;box-shadow:0 10px 30px rgba(0,0,0,.5)}
.rc374 .msg{margin-top:8px;min-height:32px;color:#fde68a}.rc374 .marca{text-align:center;opacity:.6;font-size:9px;letter-spacing:2px;margin-top:8px}`;
  let jan = null;
  function fechar() { if (jan) { jan.remove(); jan = null; } }
  function abrir(ctl) {
    if (!document.getElementById('rc374-css')) { const st = document.createElement('style'); st.id = 'rc374-css'; st.textContent = CSS; document.head.appendChild(st); }
    fechar(); const tvM = ehCtlTV(ctl), B = (k, t, tit, cls) => '<button type="button" data-k="' + k + '"' + (cls ? ' class="' + cls + '"' : '') + ' title="' + esc(tit) + '">' + t + '</button>';
    try { if (document.exitPointerLock) document.exitPointerLock(); } catch (e) { /* ignora */ } const T7 = window.Teclas377, S7 = T7 && T7.plantaDe(ctl), quatro = S7 && S7.chave === 'pt4';   /* [377ª] a janela usa a mesma planta (teclas e símbolos) do controle 3D */
    const teclas = tvM
      ? '<div class="lin">' + B('power', '⏻', 'Liga / desliga a TV', 'pw') + B('mudo', '🔇', 'Mudo') + '</div><div class="grade">' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => B('n' + n, String(n), 'Canal ' + n)).join('') + '<span></span>' + B('n0', '0', 'Canal 0') + '<span></span></div>'
        + '<div class="lin">' + B('ch+', 'CH ▲', 'Próximo canal') + B('vol+', 'VOL +', 'Aumenta o volume') + '</div><div class="lin">' + B('ch-', 'CH ▼', 'Canal anterior') + B('vol-', 'VOL −', 'Diminui o volume') + '</div><div class="marca">ÓRBITA · IR</div>'
      : '<div class="lin">' + B('a', 'A', 'Botão A: abre/fecha o portão pareado ao A', 'gr') + B('b', 'B', 'Botão B: abre/fecha o portão pareado ao B', 'gr') + '</div><div class="marca">ÓRBITA · 433 MHz</div>';
    jan = document.createElement('div'); jan.className = 'rc374'; jan.setAttribute('data-janela374', 'temporaria');
    const c = (ctl && ctl.controle374) || {}, par = (k, f) => { const a = porCod(c[k], f); return a ? esc(nomeDe(a)) + ' (' + esc(a.controleCod) + ')' : (c[k] ? 'código ' + esc(c[k]) + ' (aparelho não está no mapa)' : '— (o 1º uso pareia com o mais perto)'); };
    jan.innerHTML = (S7 ? T7.corpoHtml(S7) : '<div class="corpo"><div class="led"></div>' + teclas + '</div>') + '<div class="lado"><b>' + (tvM ? '📺 Controle remoto de TV' : '📟 Controle remoto de portão') + '</b>'
      + (tvM ? '<div style="opacity:.85;margin:6px 0">TV: ' + par('a', ehTV) + '</div>' : '<div style="opacity:.85;margin:6px 0">A: ' + par('a', ehPortao) + '<br>B: ' + par('b', ehPortao) + (quatro ? '<br>C: ' + par('c', ehPortao) + '<br>D: ' + par('d', ehPortao) : '') + '</div>')
      + '<div style="font-size:11px;opacity:.7">Alcance: ' + (tvM ? '8 m (infravermelho)' : '30 m (rádio, atravessa paredes)') + '. Na mão: R aperta ' + (tvM ? '⏻' : 'o A') + ' e Shift+R abre este teclado.</div>'
      + '<div class="msg" data-msg></div><button type="button" class="btn sm" data-x style="background:#dc2626;color:#fff;margin-top:4px;flex:none;width:100%">✕ Guardar o controle</button></div>';
    document.body.appendChild(jan);
    ['pointerdown', 'mousedown', 'keydown', 'wheel'].forEach((t) => jan.addEventListener(t, (ev) => ev.stopPropagation()));
    const msg = jan.querySelector('[data-msg]'), led = jan.querySelector('.led');
    jan.addEventListener('click', (ev) => {
      const b = ev.target.closest('button'); if (!b) return; if (b.hasAttribute('data-x')) { fechar(); return; }
      const k = b.dataset.k; if (!k) return; if (T7) T7.pisca(jan); if (led) { led.classList.add('on'); setTimeout(() => led.classList.remove('on'), 140); }
      const atual = (mapas()[0] && (mapas()[0].objects || []).find((x) => x.id === ctl.id)) || ctl;
      msg.textContent = (T7 && S7 ? T7.apertar(atual, k) : tvM ? tv(atual, k) : portao(atual, k)) || '';
    });
    return jan;
  }

  /* ─── painéis ─── */
  function painelCtl(o) {
    const tvM = ehCtlTV(o), f = tvM ? ehTV : ehPortao, lista = ((mapa() && mapa().objects) || []).filter(f), c = o.controle374 || {};
    const sel = (k) => '<select data-rc374="' + k + '"><option value="">(o 1º uso pareia com o mais perto)</option>' + lista.map((a) => '<option value="' + esc(a.id) + '"' + (a.controleCod && a.controleCod === c[k] ? ' selected' : '') + '>' + esc(nomeDe(a)) + (a.controleCod ? ' — ' + esc(a.controleCod) : '') + '</option>').join('') + '</select>';
    return '<div class="map-panel-section" id="rc374"><div class="map-panel-section-title">📡 Pareamento do controle</div>'
      + (tvM ? '<label class="map-panel-field"><span>TV</span>' + sel('a') + '</label>' : (o.tipo === 'portao-automatico369' ? ['a', 'b', 'c', 'd'] : ['a', 'b']).map((k) => '<label class="map-panel-field"><span>Botão ' + k.toUpperCase() + '</span>' + sel(k) + '</label>').join(''))
      + '<button type="button" class="btn sm" data-rc374-perto>📡 Parear com o mais perto</button> <button type="button" class="btn sm" data-rc374-usar>🎛️ Usar o controle</button>'
      + '<div style="font-size:11px;opacity:.75;margin-top:4px">Como as chaves: o controle só comanda o aparelho com o código dele. No 3D: E com a mira numa tecla aperta a tecla; na carcaça, abre o teclado; na mão, R (Shift+R abre o teclado).</div></div>';
  }
  function wireCtl(pn, o) {
    const tvM = ehCtlTV(o), f = tvM ? ehTV : ehPortao;
    pn.querySelectorAll('[data-rc374]').forEach((s) => s.addEventListener('change', () => {
      const a = ((mapa() && mapa().objects) || []).find((x) => x.id === s.value), c = Object.assign({}, o.controle374 || {});
      if (a) c[s.dataset.rc374] = codDe(a); else delete c[s.dataset.rc374]; gravar(o, { controle374: c });
    }));
    const p = pn.querySelector('[data-rc374-perto]'); if (p) p.addEventListener('click', () => { const a = maisPerto(f, { x: o.x, z: o.y }, tvM ? 8 : 30); if (!a) { toast(tvM ? 'Nenhuma TV a menos de 8 m.' : 'Nenhum portão automático a menos de 30 m.', 'error'); return; } gravar(o, { controle374: Object.assign({}, o.controle374 || {}, { a: codDe(a) }) }); toast('📡 Pareado com ' + nomeDe(a) + ' (' + a.controleCod + ').'); try { if (window.MapView && MapView._openPanel) MapView._openPanel(o); } catch (e) { /* ignora */ } });
    const u = pn.querySelector('[data-rc374-usar]'); if (u) u.addEventListener('click', () => abrir(o));
  }
  function painelAparelho(o) {
    const n = ((mapa() && mapa().objects) || []).filter((c) => (ehCtlPortao(c) || ehCtlTV(c)) && o.controleCod && Object.values(c.controle374 || {}).indexOf(o.controleCod) >= 0).length;
    return '<div class="map-panel-section" id="rc374a"><div class="map-panel-section-title">📡 Controle remoto</div><div style="font-size:12px;opacity:.85">Código: ' + (o.controleCod ? '<b>' + esc(o.controleCod) + '</b>' : '(ainda sem código)') + ' · controles pareados no mapa: ' + n + '</div>'
      + '<button type="button" class="btn sm" data-rc374-por>📟 Pôr um controle pareado ao lado</button></div>';
  }
  function wireAparelho(pn, o) {
    const b = pn.querySelector('[data-rc374-por]'); if (!b) return;
    b.addEventListener('click', () => {
      const m = mapa(); if (!m || !window.Mapping) return; const cod = codDe(o), tvA = ehTV(o), a = o.angulo || 0, d = tvA ? 0.5 : 0.8;
      const x = o.x + Math.cos(a) * d, y = o.y + Math.sin(a) * d, tipo = tvA ? 'controle-tv374' : 'controle-portao';
      const novo = Mapping.addObject(m, x, y, tipo, { layerId: o.layerId, piso: o.piso || 0, elevacao: tvA ? (+o.elevacao || 0) : 0.9, controle374: { a: cod }, modelo: tvA ? 'classico' : 'c2' });
      try { const V = V3(); if (V && V._engine && V._map === m) V._engine.rebuildObjectIncremental(novo); } catch (e) { /* ignora */ }
      gravar(novo, {}); try { if (window.MapView) { MapView._redrawDirty = true; MapView.render && MapView.render(); } } catch (e) { /* ignora */ }
      toast('📟 Controle pareado com ' + nomeDe(o) + ' (' + cod + ') colocado ao lado.');
    });
  }
  /** acrescenta uma seção a painelExtra/wireExtra de um tipo já registrado (sem perder a seção dele) */
  function compor(tipo, html, wire) {
    const R = window.ObjDet && ObjDet.REG && ObjDet.REG[tipo]; if (!R || R._rc374) return !!(R && R._rc374); R._rc374 = true;
    const p0 = R.painelExtra, w0 = R.wireExtra;
    R.painelExtra = (o) => ((p0 ? (p0(o) || '') : '') + html(o));
    R.wireExtra = (pn, o, ctx, s) => { if (w0) try { w0(pn, o, ctx, s); } catch (e) { /* ignora */ } wire(pn, o); };
    return true;
  }

  /* ─── objeto novo: controle de TV ─── */
  function buildTV(P, c, s) { const T7 = window.Teclas377; if (T7) T7.noModelo(P, c, T7.plantaDe({ tipo: 'controle-tv374', modelo: s.longo ? 'longo' : 'classico' })); }   /* [377ª] carcaça, teclas em relevo e símbolos: controles-teclas-377.js */

  /* ─── ganchos: tipo novo, painéis, E (teclado) e R (na mão) ─── */
  let naMaoDe = null;
  (function instalar(n) {
    const CC = window.CatalogoCasa, OD = window.ObjDet, I = window.Interacao;
    if (!CC || !CC.reg || !OD || !I || !I.registrar) { if (n < 300) setTimeout(() => instalar(n + 1), 300); return; }
    if (!OD.REG['controle-tv374']) CC.reg('controle-tv374', { rotulo: 'Controle remoto de TV (pareado: liga, canais, números, volume, mudo)', icone: '📺', cat: 'eletronica', mao: true, nomeMao: 'o controle da TV', modelos: {
      classico: { rotulo: 'Controle remoto de TV — clássico (15 × 4,6 cm, 2 pilhas AAA)', info: 'E: abre o teclado · na mão, R liga/desliga a TV pareada (até 8 m)', w: 0.046, d: 0.15, h: 0.021, build: (P, c) => buildTV(P, c, {}) },
      longo: { rotulo: 'Controle remoto de TV — longo (20 × 4,6 cm)', w: 0.046, d: 0.2, h: 0.021, build: (P, c) => buildTV(P, c, { longo: true, cor: 0x1b1d21 }) },
    } });
    I.registrar({ id: 'controle374', prioridade: 28, alvo(m) {
      const o = m && m.obj; if (!o || !(ehCtlPortao(o) || ehCtlTV(o)) || m.dist > 2.5) return null;
      return { rotulo: 'usar o controle (teclado grande)', executar: () => abrir(o) };
    } });
    /* R com o controle na mão: botão principal (A do portão / ⏻ da TV) */
    const M = window.MaoItens;
    if (M && M.registrarTeclaR) {
      /* [377ª] R = tecla principal, Shift+R = teclado; o par aprendido com o controle na mão fica guardado nele */
      const naMao = (tipo) => (d, mao, ev) => { const ctl = (d && d.id && ((mapa() && mapa().objects) || []).find((x) => x.id === d.id)) || Object.assign({ tipo: (mao && mao.tipo) || tipo }, d || {}); if (ev && ev.shiftKey) { abrir(ctl); return null; } const r = ctl.tipo === 'controle-tv374' ? tv(ctl, 'power') : portao(ctl, 'a'); if (r) toast(r, /Fora|Nenhum|não|trancado/.test(r) ? 'error' : 'ok'); return ctl.controle374 && ctl.controle374 !== (d || {}).controle374 ? Object.assign({}, d, { controle374: ctl.controle374 }) : null; };
      ['controle-portao', 'controle-tv374', 'portao-automatico369'].forEach((t) => { const f = naMao(t); f._rc374 = true; M.registrarTeclaR(t, f); }); naMaoDe = naMao;
    }
    /* painéis: controles e aparelhos (tenta de novo até os tipos existirem) */
    let tentativas = 0; (function paineis() {
      const feitos = [compor('controle-portao', painelCtl, wireCtl), compor('controle-tv374', painelCtl, wireCtl), compor('portao-automatico', painelAparelho, wireAparelho), compor('tv-crt', painelAparelho, wireAparelho), compor('tv-receptor', painelAparelho, wireAparelho)];
      const R = OD.REG['portao-automatico369'];
      if (R && !R._rc374) { R._rc374 = true; const p0 = R.painelExtra, w0 = R.wireExtra;
        R.painelExtra = (o) => (o.modelo === 'controle' ? painelCtl(o) : (p0 ? p0(o) || '' : '') + painelAparelho(o));
        R.wireExtra = (pn, o, ctx, s) => { if (o.modelo === 'controle') { wireCtl(pn, o); return; } if (w0) try { w0(pn, o, ctx, s); } catch (e) { /* ignora */ } wireAparelho(pn, o); }; }
      if ((feitos.some((f) => !f) || !R) && ++tentativas < 60) setTimeout(paineis, 500);
    })();
  })(0);
  /* o R do controle de portão (od-rural-outros.js) é registrado depois que o MaoItens existe: garante que o nosso fique por cima */
  setTimeout(() => { try { const M = window.MaoItens; if (M && M._teclaR && M._teclaR['controle-portao'] && !M._teclaR['controle-portao']._rc374 && naMaoDe) { const f = naMaoDe('controle-portao'); f._rc374 = true; M.registrarTeclaR('controle-portao', f); } } catch (e) { /* ignora */ } }, 6000);

  window.Controles374 = { abrir, fechar, portao, tv, alvoDo, codDe, novoCod, ehPortao, ehTV };
})();
