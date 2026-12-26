/* =====================================================================================================================
 * js/objetos/dirigiveis-363g.js — [363ª rodada, lote G, 13/12/2026] PILOTAR OS DIRIGÍVEIS E DESTRUIÇÃO (furar o balão, pegar fogo)
 *
 * Pedido verbatim: "Sobre o objeto 'Dirigível', [...] A hélice atrás deve ser funcional e girar de verdade, deve haver um mecanismo funcional
 * para mover a hélice para gerar fluxo de vento e fazer o veículo virar para os lados no modelo 'Santos-Dumont'. Deve ser possível aproveitar
 * a mecânica das rodas implementada para o objeto Carro (no catálogo de objetos). [...] Todos eles deve ser possível dirigir, ter mecanismos
 * funcionais (cabos, motor/motores, mecanismos funcionais). Devem estar expostos a destruição, ou seja, furar o balão, pegar fogo etc. Sobre
 * a destruição deve ser possível desligar isso."
 *
 * Por que faltava: os dirigíveis (aeronaves-360.js) eram só modelos — a hélice girava com "ligado", mas nada movia a aeronave e não havia
 * estado de dano. (A geometria — cabos, cesto, leme atrás da hélice, gôndolas longe do casco — foi corrigida no próprio aeronaves-360.js.)
 *
 * O que este módulo faz:
 *  • PILOTAR (E na aeronave ou "🎮 Pilotar" no painel), para todos os modelos de dirigível:
 *      W/S acelerador (a hélice gira na velocidade do motor) · A/D leme · R/F (ou Espaço/Shift) sobe/desce (lastro e gás) · E sai.
 *      Como no carro (mesma ideia de massa, inércia e arrasto): força do motor − arrasto ∝ v², velocidade máxima da ficha de cada modelo.
 *      VIRAR: o leme só vira a aeronave se houver ar passando por ele — o vento da hélice (cresce com o acelerador) somado à velocidade
 *      de avanço. Parado com o motor em marcha lenta, o leme quase não faz efeito; acelerando, o fluxo da hélice faz o nariz girar.
 *      No semirrígido moderno, as hélices vetoráveis também giram a aeronave parada. O balão de ar quente (Montgolfier) só sobe/desce e
 *      vai com o vento (não tem motor).
 *      Câmera atrás e acima da aeronave; o leme do Santos-Dumont nº 6 e do Giffard aparece virando.
 *  • DESTRUIÇÃO (painel; desligável no próprio objeto e pela chave global "destruição" do desempenho):
 *      🎯 furar o balão → o gás escapa, ele perde sustentação e desce; 🔥 pegar fogo → chamas por ~20 s e o envelope queima (sobra o
 *      esqueleto, que cai); batida forte no chão (> 4 m/s) também fura; 🔧 reparar volta ao normal.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const cl = (v, a, b) => Math.max(a, Math.min(b, v)), V3 = () => window.View3D;
  const toast = (t, d) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { duration: d || 2200 }); } catch (e) { /* ignora */ } };
  /* ficha de voo por modelo: velocidade máxima (m/s), aceleração do motor (m/s²), giro máximo (rad/s), sobe/desce (m/s) */
  const FICHA = {
    montgolfier1783: { vmax: 0, a: 0, giro: 0, vz: 1.0, semMotor: true },
    giffard1852: { vmax: 2.6, a: 0.12, giro: 0.12, vz: 0.8 },
    sd6_1901: { vmax: 6.6, a: 0.7, giro: 0.32, vz: 1.2 },
    zeppelin1936: { vmax: 36, a: 0.9, giro: 0.06, vz: 2.5 },
    blimp: { vmax: 22, a: 1.1, giro: 0.16, vz: 2.0 },
    zeppelinNT1997: { vmax: 31, a: 1.4, giro: 0.22, vz: 2.5, vetor: true },
  };
  const PIL = { o: null, r: null, v: 0, vy: 0, th: 0, leme: 0, yaw: 0, t0: 0, ultimaGrav: 0, teclas: {}, camDist: 0 };
  const destrOn = (o) => !(o && o.semDestr363) && !(window.PerformanceConfigManager && PerformanceConfigManager.flags && PerformanceConfigManager.flags.isDestructionEnabled === false);
  const grupoDe = (o) => { const v = V3(), eng = v && v._engine; if (!eng || !eng._group) return null; const gs = eng._group.children.filter((r) => r.userData && r.userData.odObjId === o.id); return gs.find((r) => r.visible) || gs[gs.length - 1] || null; };   /* depois de refazer, o grupo antigo pode ficar oculto por um instante */
  const ficha = (o) => FICHA[(window.ObjDet && ObjDet.modeloDe(o)) || ''] || FICHA.sd6_1901;
  const alturaPiso = () => ((V3() && V3()._map && V3()._map.alturaPiso) || 2.8);
  function gravar(o, patch) { Object.assign(o, patch); try { if (window.Interacao && Interacao.gravarObj) Interacao.gravarObj(o.id, patch); } catch (e) { /* ignora */ } }
  function refazer(o) { try { const v = V3(); if (v && v._engine && v._engine.rebuildObjectIncremental) v._engine.rebuildObjectIncremental(o); } catch (e) { /* ignora */ } }

  /* ═════════ estados de destruição ═════════ */
  function furar(o, motivo) { if (!destrOn(o)) { toast('Destruição desligada neste dirigível.'); return; } if (o.estado363 === 'queimado') return; gravar(o, { estado363: 'furado' }); refazer(o); toast('🎯 ' + (motivo || 'Balão furado') + ' — o gás escapa e ele desce.', 2600); }
  function incendiar(o) { if (!destrOn(o)) { toast('Destruição desligada neste dirigível.'); return; } if (o.estado363 === 'queimado') return; gravar(o, { estado363: 'fogo', fogoDesde363: Date.now() }); refazer(o); toast('🔥 O envelope pegou fogo!', 2600); }
  function reparar(o) { gravar(o, { estado363: '', fogoDesde363: null }); refazer(o); toast('🔧 Dirigível reparado.'); }

  /* chamas: cones emissivos sobre o envelope (presos ao grupo da aeronave), piscando; criados só enquanto há fogo */
  const FOGOS = new Map();
  function chamas(o, r, T) {
    let f = FOGOS.get(o.id); if (f && f.r === r && r.visible) return f; if (f) { f.g.parent && f.g.parent.remove(f.g); }
    /* altura e comprimento do modelo (a caixa do mundo ainda pode estar desatualizada logo após refazer a aeronave) */
    const md = (window.ObjDet && ObjDet.REG.dirigivel && ObjDet.REG.dirigivel.modelos[ObjDet.modeloDe(o)]) || { h: 13, d: 33 }, H = +o.altura || md.h, comp = +o.profundidade || md.d, topo = { y: H * 0.97 };
    const g = new T.Group(), mats = [new T.MeshBasicMaterial({ color: 0xffa02a, transparent: true, opacity: 0.85 }), new T.MeshBasicMaterial({ color: 0xff4a10, transparent: true, opacity: 0.75 })];
    for (let i = 0; i < 14; i++) { const h = comp * (0.05 + Math.random() * 0.06), m = new T.Mesh(new T.ConeGeometry(h * 0.35, h, 7), mats[i % 2]); m.position.set((Math.random() - 0.5) * comp * 0.12, topo.y + h / 2 - comp * 0.02, (i / 13 - 0.5) * comp * 0.7); m.userData.f = Math.random() * 6; g.add(m); }
    const luz = new T.PointLight(0xff7a20, 4, comp * 1.2, 2); luz.position.set(0, topo.y, 0); g.add(luz);
    /* as chamas ficam na CENA (não dentro do grupo do objeto, que o motor oculta/troca conforme a distância) e copiam a pose dele a cada quadro */
    const cena = (V3() && V3()._engine && V3()._engine.scene) || r.parent; cena.add(g); f = { r, g, luz }; FOGOS.set(o.id, f); return f;
  }

  /* ═════════ pilotar ═════════ */
  function pilotar(o) {
    const v = V3(); if (!v || !v._engine) { toast('Abra o "Ver em 3D" para pilotar.'); return; } const r = grupoDe(o); if (!r) return;
    if (o.estado363 === 'queimado') { toast('O envelope queimou: não há como voar.'); return; }
    if (window.Dirigiveis377) { Dirigiveis377.pilotar(o); return; }   /* [377ª] embarque, interior e voo novos: js/objetos/dirigiveis-377.js (o que segue vale só se ele faltar) */
    PIL.o = o; PIL.r = r; PIL.v = 0; PIL.vy = 0; PIL.th = 0; PIL.leme = 0; PIL.t0 = performance.now(); PIL.teclas = {};
    PIL.x0 = r.position.x; PIL.z0 = r.position.z; PIL.y0 = r.position.y; PIL.ox = o.x; PIL.oy = o.y; PIL.el0 = +o.elevacao || 0; PIL.yaw = r.rotation.y; PIL.ry0 = r.rotation.y; PIL.a0 = +o.angulo || 0;
    const box = new v._engine.THREE.Box3().setFromObject(r); PIL.camDist = Math.max(8, (box.max.z - box.min.z + box.max.x - box.min.x) * 0.55); PIL.alturaCam = (box.max.y - box.min.y) * 0.6;
    v._gravityEnabled = false; gravar(o, { ligado: true });
    toast('🎮 Pilotando: W/S acelerador · A/D leme · R/F sobe/desce · E sai', 4200);
  }
  function sair() {
    const o = PIL.o, r = PIL.r; if (!o) return; PIL.o = null;
    if (r) gravar(o, { x: +(PIL.ox + (r.position.x - PIL.x0)).toFixed(3), y: +(PIL.oy + (r.position.z - PIL.z0)).toFixed(3), elevacao: +Math.max(0, PIL.el0 + (r.position.y - PIL.y0)).toFixed(3), angulo: +(PIL.a0 - (r.rotation.y - PIL.ry0)).toFixed(4), ligado: false });
    const v = V3(); if (v) v._gravityEnabled = true; toast('Você saiu do dirigível.');
  }
  window.addEventListener('keydown', (e) => {
    if (!PIL.o) return; const t = (e.target && e.target.tagName) || ''; if (/INPUT|TEXTAREA|SELECT/.test(t)) return;
    const k = e.code; if (!/^(Key[WASDRFEQ]|Arrow(Up|Down|Left|Right)|Space|ShiftLeft|ShiftRight)$/.test(k)) return;
    e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation();
    if (k === 'KeyE' && !e.repeat) { sair(); return; } PIL.teclas[k] = true;
  }, true);
  window.addEventListener('keyup', (e) => { if (!PIL.o) return; if (PIL.teclas[e.code]) { PIL.teclas[e.code] = false; e.stopPropagation(); } }, true);

  function quadro(dt, view) {
    dt = Math.min(0.1, Math.max(0, dt || 0.016)); const T = view && view._engine && view._engine.THREE; if (!T || (!FOGOS.size && window.Desempenho && Desempenho.semTipo && Desempenho.semTipo(view._map, 'dirigivel'))) return;
    /* fogo de qualquer dirigível do mapa (não só o pilotado) */
    const objs = (view._map && view._map.objects) || [];
    FOGOS.forEach((f, id) => { const o = objs.find((x) => x.id === id); if (!o || o.estado363 !== 'fogo' || f.r !== grupoDe(o)) { f.g.parent && f.g.parent.remove(f.g); FOGOS.delete(id); } });
    objs.forEach((o) => { if (o.tipo !== 'dirigivel' || o.estado363 !== 'fogo') return; const r = grupoDe(o); if (!r) return; const f = chamas(o, r, T), t = performance.now() / 1000;
      f.g.children.forEach((m) => { if (!m.isMesh) return; const k = 0.75 + 0.35 * Math.sin(t * 9 + m.userData.f) * Math.sin(t * 5.3 + m.userData.f * 2); m.scale.set(k, k * (0.9 + 0.4 * Math.sin(t * 11 + m.userData.f)), k); });
      r.updateWorldMatrix(true, false); r.matrixWorld.decompose(f.g.position, f.g.quaternion, f.g.scale); f.luz.intensity = 3 + Math.random() * 2;
      if (Date.now() - (o.fogoDesde363 || Date.now()) > 20000) { gravar(o, { estado363: 'queimado' }); refazer(o); toast('O envelope queimou por inteiro.'); }
      if (o !== PIL.o && !(window.Dirigiveis377 && Dirigiveis377.emVoo(o)) && (+o.elevacao || 0) > 0) { /* sem piloto: cai devagar */ r.position.y = Math.max(r.position.y - dt * 1.5, r.position.y - (+o.elevacao || 0)); }
    });
    const o = PIL.o, r = PIL.r; if (!o) return; if (!r || r !== grupoDe(o)) { const r2 = grupoDe(o); if (!r2) { PIL.o = null; return; } if (r) { r2.position.copy(r.position); r2.rotation.y = r.rotation.y; } PIL.r = r2; return; }   /* refeito (ligar, furar…): continua de onde estava */
    const F = ficha(o), k = PIL.teclas, fur = o.estado363 === 'furado' || o.estado363 === 'fogo', vel = Math.abs(PIL.v);
    /* acelerador e leme com inércia de comando */
    if (!F.semMotor) { if (k.KeyW || k.ArrowUp) PIL.th = Math.min(1, PIL.th + dt * 0.5); if (k.KeyS || k.ArrowDown) PIL.th = Math.max(-0.4, PIL.th - dt * 0.5); }
    const alvoLeme = (k.KeyA || k.ArrowLeft ? 1 : 0) - (k.KeyD || k.ArrowRight ? 1 : 0); PIL.leme += (alvoLeme * 0.55 - PIL.leme) * Math.min(1, dt * 3);
    /* motor: força − arrasto quadrático (vmax quando se igualam) */
    const aMot = F.a * PIL.th, drag = F.vmax > 0 ? F.a * (PIL.v * Math.abs(PIL.v)) / (F.vmax * F.vmax) : 0; PIL.v += (aMot - drag - PIL.v * 0.02) * dt;
    /* leme: o fluxo de ar sobre ele = avanço + vento da hélice (proporcional ao acelerador) */
    const fluxo = vel + Math.abs(PIL.th) * Math.max(1.5, F.vmax * 0.35), giro = PIL.leme * F.giro * cl(fluxo / Math.max(1, F.vmax * 0.6), 0, 1.4) + (F.vetor ? alvoLeme * 0.08 : 0);
    PIL.yaw += giro * dt; r.rotation.y = PIL.yaw;
    /* sobe/desce; furado perde sustentação */
    const sob = (k.KeyR || k.Space ? 1 : 0) - (k.KeyF || k.ShiftLeft || k.ShiftRight ? 1 : 0); PIL.vy += ((sob * F.vz - (fur ? 1.6 : 0)) - PIL.vy) * Math.min(1, dt * 1.2);
    const fw = new T.Vector3(0, 0, -1).applyAxisAngle(new T.Vector3(0, 1, 0), PIL.yaw);
    r.position.x += fw.x * PIL.v * dt; r.position.z += fw.z * PIL.v * dt;
    const yMin = PIL.y0 - PIL.el0; let y = r.position.y + PIL.vy * dt;
    if (y <= yMin) { if (PIL.vy < -4 && !fur && destrOn(o)) furar(o, 'Batida forte no chão'); y = yMin; PIL.vy = 0; PIL.v *= 0.9; }
    r.position.y = y; r.updateMatrixWorld(true);
    /* hélices: giram na rotação do motor; leme visível */
    r.traverse((x) => { if (x.userData && x.userData.parte === 'leme363') x.rotation.y = PIL.leme; if (x.userData && x.userData.odGira) x.userData.odGira.vel = Math.sign(x.userData.odGira.vel || 1) * (Math.abs(x.userData.odGira._v0 || (x.userData.odGira._v0 = Math.abs(x.userData.odGira.vel || 14)))) * (0.15 + Math.abs(PIL.th) * 1.1); });
    /* câmera atrás e acima */
    const c = view._camera; if (c && !PIL.semCam) { const d = PIL.camDist; c.x = r.position.x - fw.x * d; c.z = r.position.z - fw.z * d; c.y = r.position.y + PIL.alturaCam + d * 0.25; c.yaw = Math.atan2(-fw.x, fw.z); c.pitch = 0.22; if (view._keys) ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space'].forEach((q) => { view._keys[q] = false; }); }
    /* HUD simples */
    hud(view, o, F, giro);
  }
  function hud(view, o, F, giro) {
    const w = view._container || document.body; let h = w.querySelector('.dirig363'); if (!PIL.o) { if (h) h.remove(); return; }
    if (!h) { h = document.createElement('div'); h.className = 'dirig363'; h.style.cssText = 'position:absolute;left:14px;bottom:58px;z-index:30;padding:10px 12px;border-radius:12px;background:rgba(10,14,20,.8);color:#e5e7eb;font:12px/1.4 system-ui,sans-serif;min-width:230px'; w.appendChild(h); }
    const alt = Math.max(0, PIL.el0 + (PIL.r.position.y - PIL.y0));
    h.innerHTML = '<b>🎈 ' + (o.nome || 'Dirigível') + '</b><br>Velocidade: <b>' + (Math.abs(PIL.v) * 3.6).toFixed(1) + ' km/h</b> · Altitude: <b>' + alt.toFixed(1) + ' m</b><br>Acelerador: ' + Math.round(PIL.th * 100) + '% · Leme: ' + Math.round(PIL.leme / 0.55 * 100) + '% · Giro: ' + (giro * 57.3).toFixed(1) + '°/s'
      + (o.estado363 ? '<br><span style="color:#f87171">Estado: ' + ({ furado: 'balão furado (descendo)', fogo: 'pegando fogo!', queimado: 'queimado' })[o.estado363] + '</span>' : '')
      + '<div style="opacity:.65;font-size:10.5px;margin-top:3px">W/S acelerador · A/D leme · R/F sobe/desce · E sai' + (F.semMotor ? ' (balão sem motor: só sobe e desce)' : '') + '</div>';
  }
  setInterval(() => { if (!PIL.o) { const v = V3(), h = v && v._container && v._container.querySelector('.dirig363'); if (h) h.remove(); } }, 1500);

  /* ═════════ painel, E e laço ═════════ */
  (function instalar(n) {
    const OD = window.ObjDet, d = OD && OD.REG && OD.REG.dirigivel, E = window.EnvironmentTimeSystem;
    if (!d || !E || !E.porQuadro) { if (n < 60) setTimeout(() => instalar(n + 1), 500); return; }
    if (d._g363) return; d._g363 = true; E.porQuadro.push((dt, view) => { try { quadro(dt, view || V3()); } catch (e) { console.warn('[363ª G] dirigível', e); } });
    const h0 = d.painelExtra, w0 = d.wireExtra;
    d.painelExtra = (obj) => (h0 ? (h0(obj) || '') : '') + '<div class="map-panel-section dg363"><div class="map-panel-section-title">🎮 Pilotar e destruição</div>'
      + '<button type="button" class="btn btn-primary btn-sm" data-pil>🎮 Pilotar (no 3D)</button>'
      + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center;margin-top:6px"><input type="checkbox" data-destr' + (obj.semDestr363 ? '' : ' checked') + ' style="width:auto"> <span>💥 Pode ser destruído (furar, pegar fogo, bater)</span></label>'
      + '<div style="display:flex;gap:4px;flex-wrap:wrap"><button type="button" class="btn btn-sm" data-furar>🎯 Furar o balão</button><button type="button" class="btn btn-sm" data-fogo>🔥 Pôr fogo</button><button type="button" class="btn btn-sm" data-rep>🔧 Reparar</button></div>'
      + (obj.estado363 ? '<div style="font-size:11px;color:#f87171;margin-top:4px">Estado: ' + obj.estado363 + '</div>' : '') + '</div>';
    d.wireExtra = (panel, obj, ctx, salvar) => { if (w0) w0(panel, obj, ctx, salvar); const q = (s) => panel.querySelector('.dg363 ' + s); if (!q('[data-pil]')) return;
      q('[data-pil]').onclick = () => pilotar(obj); q('[data-destr]').onchange = (e) => salvar({ semDestr363: !e.target.checked });
      q('[data-furar]').onclick = () => furar(obj); q('[data-fogo]').onclick = () => incendiar(obj); q('[data-rep]').onclick = () => reparar(obj); };
    const I = window.Interacao; if (I && I.registrar) I.registrar({ id: 'dirigivel363', prioridade: 15, alvo(m) { if (!m.obj || m.obj.tipo !== 'dirigivel' || PIL.o || window.Dirigiveis377) return null; return { rotulo: '🎮 pilotar o dirigível', executar: () => pilotar(m.obj) }; } });
  })(0);
  window.Dirigiveis363G = { FICHA, PIL, FOGOS, pilotar, sair, furar, incendiar, reparar };
})();
