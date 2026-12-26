/* =====================================================================================================================
 * js/objetos/helicopteros-378.js — [378ª] PILOTAR OS HELICÓPTEROS (window.Helicopteros378)
 *
 * Pedido (literal): "Para objetos que deveriam ter algum funcionamento mecânico ou outro tipo, porém não tem. Tendo apenas seu modelo 3D e pouca ou
 * nenhuma funcionalidade. Implemente uma funcionalidade. Para isso, não aumente muito os polígonos."
 *
 * CAUSA: os aviões (365ª), os dirigíveis e os drones (377ª) já se pilotavam; o helicóptero só girava os rotores com "ligar os motores".
 *
 * COMO VOA (passos de até 0,05 s, tudo em m, s e rad; n = empuxo ÷ peso):
 *   • rotor: leva alguns segundos para chegar à rotação de trabalho; o empuxo cresce com o quadrado dela — antes de ~90 % não sai do chão;
 *   • coletivo (Espaço sobe, C desce): escolhe a velocidade vertical; o rotor dá o empuxo que falta, até o máximo do modelo. Perto do chão o ar preso
 *     embaixo do disco ajuda ("efeito solo", até 15 % a mais dentro de ~1 raio);
 *   • cíclico (W/S/A/D): inclina o disco e o aparelho vai para o lado da inclinação; soltou, ele inclina ao contrário até parar e paira;
 *   • pedais (← →): giram a proa; em velocidade, a inclinação lateral já faz a curva (curva coordenada);
 *   • cada modelo tem velocidade, razão de subida e teto dele — o de 1907 só dá pulos de um metro e meio, como na história.
 * Entra e sai com E (pousado). V troca a câmera entre a cabine e atrás. O disco inclina com o cíclico; o som é o batimento das pás (número de pás ×
 * rotação) e segue a rotação. Nenhum triângulo a mais. JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (window.Helicopteros378) return;
  const V3 = () => window.View3D, OD = () => window.ObjDet, AM = () => window.UnifiedAudioManager, cl = (v, a, b) => Math.max(a, Math.min(b, v)), G = 9.81;
  const toast = (m, ms) => { try { Utils.toast(m, { type: 'info', duration: ms || 2600 }); } catch (e) { /* ignora */ } };
  /** R raio do rotor · vmax, sobe (m/s) · tmax empuxo ÷ peso · ped giro (rad/s) · inc inclinação máxima (rad) · teto (m) · pas pás · hz rotações por segundo · turb turbina · olho do piloto */
  const FICHA = {
    cornu1907: { R: 3, vmax: 3, sobe: 0.5, tmax: 1.08, ped: 0.35, inc: 0.06, teto: 1.5, pas: 2, hz: 1.5, olho: [0, 1.5, -0.75] },
    vs300_1939: { R: 4.27, vmax: 28, sobe: 3, tmax: 1.2, ped: 1, inc: 0.28, pas: 3, hz: 4.3, olho: [0, 1.55, -1.45] },
    bell47_1946: { R: 5.66, vmax: 47, sobe: 4.4, tmax: 1.3, ped: 1.1, inc: 0.32, pas: 2, hz: 6.1, olho: [-0.35, 1.55, -2.55] },
    uh1_1956: { R: 7.3, vmax: 60, sobe: 8, tmax: 1.45, ped: 0.9, inc: 0.38, pas: 2, hz: 5.4, turb: true, olho: [0.55, 1.85, -6.3] },
    ch47_1962: { R: 9.14, vmax: 72, sobe: 8, tmax: 1.5, ped: 0.6, inc: 0.32, pas: 3, hz: 3.8, turb: true, olho: [0.7, 2.85, -8.9] },
    moderno_fenestron: { R: 5.1, vmax: 72, sobe: 9, tmax: 1.6, ped: 1.4, inc: 0.45, pas: 4, hz: 6.6, turb: true, olho: [0.35, 1.8, -3.4] },
  };
  const fichaDe = (o) => FICHA[(OD() && OD().modeloDe(o)) || ''] || FICHA.bell47_1946;
  const P = { o: null, r: null, k: {}, dentro: false }, PARANDO = [];
  const grupoDe = (o) => { const v = V3(), eng = v && v._engine; if (!eng || !eng._group) return null; const gs = eng._group.children.filter((r) => r.userData && r.userData.odObjId === o.id); return gs.find((r) => r.visible) || gs[gs.length - 1] || null; };
  function gravar(o, patch) { Object.assign(o, patch); try { if (window.Interacao && Interacao.gravarObj) Interacao.gravarObj(o.id, patch); } catch (e) { /* ignora */ } }
  /** chão embaixo do aparelho (relevo, laje, telhado); sem mapa, a base onde ele estava */
  function chaoEm(view, x, z, y) { try { const M = window.Mapping, map = view && view._map; if (M && M.alturaDoPiso && map) { const h = M.alturaDoPiso(map, x, z, { limite: y + 0.6, ignorarTipos: ['helicoptero', 'aviao', 'aviao-jatinho'] }); if (Number.isFinite(h)) return h; } } catch (e) { /* ignora */ } return P.yBase || 0; }

  /* ───────── som: ruído grave recortado na frequência das pás + turbina ───────── */
  function somDe(F, st) {
    return (ctx, d) => {
      const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), q = b.getChannelData(0); for (let i = 0; i < q.length; i++) q[i] = Math.random() * 2 - 1;
      const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), corte = ctx.createGain(), g = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain(), nos = [s, l]; s.buffer = b; s.loop = true; f.type = 'lowpass'; f.frequency.value = 260; f.Q.value = 1.1;
      corte.gain.value = 0.5; l.type = 'sawtooth'; l.frequency.value = 0.5; lg.gain.value = 0.5; l.connect(lg).connect(corte.gain); s.connect(f).connect(corte).connect(g).connect(d); g.gain.value = 0.0001; let t = null, tg = null;
      if (F.turb) { t = ctx.createOscillator(); tg = ctx.createGain(); t.type = 'sine'; t.frequency.value = 300; tg.gain.value = 0.0001; t.connect(tg).connect(d); nos.push(t); }
      nos.forEach((n) => n.start());
      st.som = (r) => { const h = ctx.currentTime; l.frequency.setTargetAtTime(Math.max(0.4, F.pas * F.hz * r), h, 0.15); g.gain.setTargetAtTime(0.02 + 0.5 * r * r, h, 0.2); f.frequency.setTargetAtTime(120 + 200 * r, h, 0.2); if (t) { t.frequency.setTargetAtTime(280 + 1150 * r, h, 0.3); tg.gain.setTargetAtTime(0.022 * r, h, 0.3); } };
      return { parar() { st.som = null; try { g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.1); nos.forEach((n) => n.stop(ctx.currentTime + 0.5)); } catch (e) { /* ignora */ } } };
    };
  }
  const tocar = (st, on) => { const A = AM(); if (!A || !A.createSpatialSource) return; const id = 'heli378:' + st.o.id; try { if (on) A.createSpatialSource(st.o.id, somDe(st.F, st), { id, cat: 'efeitos', continuo: true, vol: 1, refDistance: 6, distMax: 160, rotulo: 'helicóptero' }); else A.remover(id); } catch (e) { /* sem áudio */ } };
  /** rotores conforme a rotação (0 a 1) e a inclinação do disco (frente, lado) */
  function rotores(r, giro, df, dl) {
    r.traverse((x) => { const u = x.userData; if (!u || !u.odGira || !/^rotor/.test(u.parte || '')) return;
      if (!u.odGira._heli378) u.odGira = Object.assign({}, u.odGira, { _heli378: u.odGira.vel || 20 }); u.odGira.vel = u.odGira._heli378 * giro;
      if (u.parte === 'rotor') { if (x.rotation.order !== 'XZY') x.rotation.order = 'XZY'; x.rotation.x = -(df || 0) * 0.35; x.rotation.z = -(dl || 0) * 0.35; } });
  }

  /* ───────── entrar e sair ───────── */
  function pilotar(o) {
    const v = V3(); if (!v || !v._engine) { toast('Abra o "Ver em 3D" para pilotar.'); return; } if (P.o) return; const r = grupoDe(o); if (!r) return;
    try { if (window.Assador && Assador.soltarNo354) Assador.soltarNo354(v._engine, r, o); } catch (e) { /* ignora */ }
    const F = fichaDe(o), i = PARANDO.findIndex((s) => s.o === o), st = i >= 0 ? PARANDO.splice(i, 1)[0] : null, T = v._engine.THREE, tam = new T.Box3().setFromObject(r).getSize(new T.Vector3());
    let esc = 1; r.traverse((x) => { if (x.userData && x.userData.aero360) esc = x.scale.x; });
    if (esc < 0.6) { toast('É uma maquete: pilote o modelo em tamanho real (campo "Escala" nas propriedades).', 4200); if (st) PARANDO.push(st); return; }
    Object.assign(P, { o, r, F, k: {}, giro: st ? st.giro : 0, vx: 0, vy: 0, vz: 0, fr: 0, la: 0, w: 0, yaw: r.rotation.y, ry0: r.rotation.y, a0: +o.angulo || 0, x0: r.position.x, z0: r.position.z, ox: o.x, oy: o.y, y0: r.position.y, el0: +o.elevacao || 0, chao: true, n: 0, q: 0,
      camD: Math.max(8, Math.max(tam.x, tam.z) * 0.95), camH: Math.max(2, tam.y * 0.9), som: st ? st.som : null });
    r.rotation.order = 'YXZ'; P.yBase = r.position.y - P.el0; P.yChao = chaoEm(v, r.position.x, r.position.z, r.position.y); P.chao = r.position.y - P.yChao < 0.4;
    v._gravityEnabled = false; gravar(o, { ligado: true }); rotores(r, P.giro, 0, 0); if (!st) tocar(P, true);
    toast('🚁 Pilotando: Espaço sobe · C desce · W/S/A/D inclinam o disco · ← → giram a proa · V cabine · E sai (no chão)', 5600);
  }
  function sair(forcar) {
    const o = P.o, r = P.r; if (!o) return; if (!P.chao && !forcar) { toast('Pouse antes de sair (segure C).'); return; }
    if (r) { r.rotation.x = 0; r.rotation.z = 0; gravar(o, { x: +(P.ox + (r.position.x - P.x0)).toFixed(3), y: +(P.oy + (r.position.z - P.z0)).toFixed(3), elevacao: +Math.max(0, P.el0 + (r.position.y - P.y0)).toFixed(3), angulo: +(P.a0 - (r.rotation.y - P.ry0)).toFixed(4) }); }
    const v = V3(), c = v && v._camera; if (c && r) { const s = Math.sin(P.yaw), k = Math.cos(P.yaw), L = 2.6; c.x = r.position.x + k * L; c.z = r.position.z - s * L; c.y = P.yChao + 1.65; c.pitch = 0; } if (v) v._gravityEnabled = true;
    PARANDO.push({ o, F: P.F, giro: P.giro, som: P.som }); P.o = null; hud(null); toast('Você saiu do helicóptero: o rotor vai parando.');
  }
  const TECLAS = /^(Key[WASDEVC]|Arrow(Up|Down|Left|Right)|Space|ShiftLeft)$/;
  window.addEventListener('keydown', (e) => {
    if (!P.o) return; const t = (e.target && e.target.tagName) || ''; if (/INPUT|TEXTAREA|SELECT/.test(t) || !TECLAS.test(e.code) || e.ctrlKey || e.metaKey) return;
    e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation();
    if (e.code === 'KeyE' && !e.repeat) { sair(); return; } if (e.code === 'KeyV' && !e.repeat) { P.dentro = !P.dentro; return; } P.k[e.code] = true;
  }, true);
  window.addEventListener('keyup', (e) => { if (!P.o || !P.k[e.code]) return; P.k[e.code] = false; e.stopPropagation(); }, true);

  /* ───────── voo ───────── */
  function passo(dt, view) {
    const o = P.o; if (!o) return; let r = P.r; const r2 = grupoDe(o); if (!r2) { P.o = null; hud(null); return; }
    if (r2 !== r) { r2.position.copy(r.position); r2.rotation.order = 'YXZ'; r2.rotation.set(r.rotation.x, r.rotation.y, r.rotation.z); P.r = r = r2; }
    const F = P.F, k = P.k, cmd = (a, b) => (k[a] ? 1 : 0) - (k[b] ? 1 : 0), fr = cmd('KeyW', 'KeyS'), la = cmd('KeyD', 'KeyA'), gi = cmd('ArrowRight', 'ArrowLeft'), co = (k.Space || k.ArrowUp ? 1 : 0) - (k.KeyC || k.ArrowDown || k.ShiftLeft ? 1 : 0);
    P.giro += (1 - P.giro) * Math.min(1, dt / 2.2); if (P.som) P.som(P.giro);
    const s = Math.sin(P.yaw), c = Math.cos(P.yaw), vf = -P.vx * s - P.vz * c, vl = P.vx * c - P.vz * s, h = r.position.y - P.yChao;
    /* disco: comando ou, sem comando, a inclinação contrária à velocidade (é o que o piloto faz para parar) */
    const freia = (x) => cl(-x * 0.055, -F.inc * 0.75, F.inc * 0.75), af = P.chao ? fr * 0.05 : fr ? fr * F.inc : freia(vf), al = P.chao ? la * 0.05 : la ? la * F.inc : freia(vl), res = Math.min(1, dt * 2.6);
    P.fr += (af - P.fr) * res; P.la += (al - P.la) * res; P.w += (gi * F.ped * (P.chao ? 0 : 1) - P.w) * Math.min(1, dt * 3);
    /* coletivo → empuxo ÷ peso */
    const solo = 1 + 0.15 * Math.max(0, 1 - h / (F.R * 1.2)), cosI = Math.cos(P.fr) * Math.cos(P.la), teto = F.teto ? cl((F.teto - h) * 1.5, -1, 1) : 1, vv = co > 0 ? F.sobe * teto : co < 0 ? -Math.min(F.sobe, h < 4 ? 1.2 + h * 0.5 : 5) : F.teto ? Math.min(0, teto) * F.sobe : 0;
    const quer = P.chao && co <= 0 ? 0.25 : (1 + (vv - P.vy) * 1.6 / G) / cosI, n = cl(quer, 0, F.tmax * solo) * P.giro * P.giro; P.n = n;
    /* no ar: a componente inclinada do empuxo empurra; o arrasto limita à velocidade máxima do modelo */
    if (!P.chao) {
      const ar = (v) => { const a0 = G * Math.tan(F.inc); return a0 * v * Math.abs(v) / (F.vmax * F.vmax) + v * 0.05; }, afr = G * n * Math.sin(P.fr) - ar(vf), ala = G * n * Math.sin(P.la) - ar(vl) - (vf > 6 ? vl * 0.8 : 0);
      P.vx += (-s * afr + c * ala) * dt; P.vz += (-c * afr - s * ala) * dt; P.vy += (G * (n * cosI - 1) - P.vy * 0.08) * dt;
      P.yaw -= (P.w + (vf > 6 ? G * Math.tan(P.la) / Math.max(vf, 9) * 0.9 : 0)) * dt;
    } else { const at = Math.exp(-dt * 5); P.vx *= at; P.vz *= at; P.vy = 0; if (n * cosI > 1.005) { P.chao = false; P.vy = 0.1; toast('🚁 Fora do chão', 1200); } }
    r.position.x += P.vx * dt; r.position.z += P.vz * dt; let y = r.position.y + P.vy * dt;
    if (++P.q % 2 === 0) P.yChao = chaoEm(view, r.position.x, r.position.z, Math.max(y, r.position.y));
    if (!P.chao && y <= P.yChao) { const duro = P.vy < -3.2 || Math.hypot(P.vx, P.vz) > 6; y = P.yChao; P.chao = true; P.vy = 0; toast(duro ? '💥 Pouso duro!' : '🛬 Pousou', 1500); } else if (P.chao) { if (P.yChao < r.position.y - 0.5) P.chao = false; else y = P.yChao; }
    r.position.y = y; r.rotation.set(-P.fr, P.yaw, -P.la); r.updateMatrixWorld(true); rotores(r, P.giro, P.fr, P.la);
    const cam = view._camera; if (cam) {
      if (P.dentro) { const p = new view._engine.THREE.Vector3(F.olho[0], F.olho[1], F.olho[2]).applyMatrix4(r.matrixWorld); cam.x = p.x; cam.y = p.y; cam.z = p.z; cam.yaw = Math.atan2(s, -c); cam.pitch = P.fr + 0.08; }
      else { const d = P.camD; cam.x = r.position.x + s * d; cam.z = r.position.z + c * d; cam.y = r.position.y + P.camH + d * 0.14; cam.yaw = Math.atan2(s, -c); cam.pitch = 0.2; }
      if (view._keys) ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyC', 'Space', 'ShiftLeft'].forEach((q) => { view._keys[q] = false; }); view._dirty = true;
    }
    hud(view, vf, h);
  }
  /** depois de sair: o rotor gasta o embalo e só então o objeto fica "desligado" */
  function parar(dt) {
    for (let i = PARANDO.length - 1; i >= 0; i--) { const s = PARANDO[i], r = grupoDe(s.o); s.giro *= Math.exp(-dt / 3); if (s.giro > 0.03 && r) { rotores(r, s.giro, 0, 0); if (s.som) s.som(s.giro); continue; }
      PARANDO.splice(i, 1); gravar(s.o, { ligado: false }); tocar(s, false); if (r) rotores(r, 1, 0, 0); }
  }
  let ult = 0;
  function hud(view, vf, h) {
    const w = (view && view._container) || (V3() && V3()._container) || document.body; let e = w.querySelector('.heli378'); if (!P.o || !view) { if (e) e.remove(); return; }
    const t = performance.now(); if (e && t - ult < 120) return; ult = t;
    if (!e) { e = document.createElement('div'); e.className = 'heli378'; e.style.cssText = 'position:absolute;left:64px;bottom:120px;z-index:30;padding:10px 12px;border-radius:12px;background:rgba(10,14,20,.8);color:#e5e7eb;font:12px/1.45 system-ui,sans-serif;min-width:250px;pointer-events:none'; w.appendChild(e); }
    const proa = ((Math.round(-P.yaw * 57.2958) % 360) + 360) % 360, tx = '<b>🚁 ' + String(P.o.nome || 'Helicóptero').replace(/</g, '&lt;') + '</b> · ' + (P.chao ? 'no chão' : 'em voo') + '<br>Rotor: <b>' + Math.round(P.giro * 100) + '%</b> · Empuxo: <b>' + Math.round(P.n * 100) + '%</b> do peso<br>Velocidade: <b>' + Math.round(Math.abs(vf) * 3.6) + ' km/h</b> · Altura: <b>' + Math.max(0, h).toFixed(1).replace('.', ',') + ' m</b> · Vertical: ' + (P.vy >= 0 ? '+' : '−') + Math.abs(P.vy).toFixed(1).replace('.', ',') + ' m/s · Proa ' + proa + '°'
      + (P.F.teto ? '<br><span style="color:#fbbf24">Só dá pulos de ' + String(P.F.teto).replace('.', ',') + ' m, como em 1907</span>' : P.chao && P.giro < 0.9 ? '<br><span style="color:#fbbf24">Espere o rotor chegar a 90%</span>' : '') + (window.Modos378 && Modos378.cfg().ligado ? '' : '<div style="opacity:.65;font-size:10.5px;margin-top:3px">Espaço sobe · C desce · W/S/A/D inclinam · ← → giram · V ' + (P.dentro ? 'por fora' : 'cabine') + ' · E sai</div>');   /* [379ª] com a barra dos modos ligada (js/modos-378.js) os comandos já estão nela, em botões */
    if (e._t !== tx) { e._t = tx; e.innerHTML = tx; }
  }

  (function ligar(n) {
    const E = window.EnvironmentTimeSystem, I = window.Interacao, O = OD(); if (!E || !E.porQuadro || !I || !I.registrar || !O || !O.REG || !O.REG.helicoptero) { if (n < 160) setTimeout(() => ligar(n + 1), 400); return; } if (E._heli378) return; E._heli378 = true;
    E.porQuadro.push((dt, view) => { try { let q = Math.min(0.25, Math.max(0, dt || 0.016)); if (P.o) { const v = view || V3(); while (q > 0.0001 && P.o) { passo(Math.min(0.05, q), v); q -= 0.05; } } if (PARANDO.length) parar(Math.min(0.25, dt || 0.016)); } catch (e) { console.warn('[378ª] helicóptero', e); } });
    I.registrar({ id: 'heli378', prioridade: 26, alvo(m) { if (!m.obj || m.obj.tipo !== 'helicoptero' || P.o) return null; return { rotulo: '🎮 pilotar o helicóptero', executar: () => pilotar(m.obj) }; } });
    const d = O.REG.helicoptero, h0 = d.painelExtra, w0 = d.wireExtra;
    d.painelExtra = (obj) => (h0 ? (h0(obj) || '') : '') + '<div class="map-panel-section heli378p"><div class="map-panel-section-title">🎮 Pilotar</div><button type="button" class="btn btn-primary btn-sm" data-heli378>🎮 Pilotar (no 3D)</button><div style="font-size:11px;opacity:.75;margin-top:4px">Espaço sobe · C desce · W/S/A/D inclinam o disco · ← → giram a proa · V cabine · E sai no chão.</div></div>';
    d.wireExtra = (panel, obj, ctx, salvar) => { if (w0) w0(panel, obj, ctx, salvar); const b = panel.querySelector('[data-heli378]'); if (b) b.onclick = () => pilotar(obj); };
  })(0);
  window.Helicopteros378 = { FICHA, P, PARANDO, pilotar, sair, _passo: passo };
})();
