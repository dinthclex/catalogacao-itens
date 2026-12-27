/* js/objetos/cancelas-380.js — [380ª rodada, 27/12/2026] Cancelas: nenhuma peça solta no ar e todas funcionando (window.Cancelas380).
 *
 * Pedido literal: "Sobre os objetos cancela, estão com peças voando, devem funcionar de verdade."
 *
 * O que estava errado (cada causa foi vista em foto antes de mexer):
 *   - as três hastes nasciam a 90 cm do chão sem nada que as segurasse;
 *   - o cubo do gabinete tinha o eixo atravessado (apontava para x, e a haste gira em z), e a haste girava por dentro do gabinete;
 *   - a cancela automática subia o braço por dentro da tampa, porque o braço ficava no plano do gabinete;
 *   - as barras da saia de grade ficavam penduradas sem a travessa de baixo, e deitavam junto com a haste ao subir;
 *   - o garfo do poste de apoio tinha a borracha solta entre os dentes; as fitas de LED mostravam vermelho e verde ao mesmo tempo.
 *
 * Como ficou (igual às cancelas de estacionamento): o eixo sai pela face da frente do gabinete, com cubo e braçadeira; a haste corre no plano
 * da frente, com contrapeso atrás do eixo, então sobe livre. Haste perto de um gabinete encaixa nele sozinha; sem gabinete por perto, vem com
 * o próprio pedestal chumbado no chão. A saia de grade é um pantógrafo: as barras ficam sempre a prumo e se recolhem contra a haste erguida.
 * Sinal luminoso: vermelho = fechada, amarelo piscando (1,5 vez por segundo) = em movimento, verde = aberta.
 *
 * Carregar DEPOIS de js/objetos/od-infra-diversos.js e js/core/GateManager.js (refaz os desenhos deles; as funções da cancela automática,
 * laço indutivo, placas e anti-esmagamento continuam no GateManager).
 */
(function () {
  'use strict';
  const OD = window.ObjDet; if (!OD || !OD.registrar) return;
  const ALT_EIXO = 0.94, ALCANCE = 1.2, SAIA = 0.45, VIVAS = new Set();
  const mapa = () => (window.View3D && View3D._map) || (window.MapView && MapView._map) || null;
  const doTipo = (t) => { const m = mapa(); if (!m) return []; return window.Desempenho && Desempenho.doTipo ? Desempenho.doTipo(m, t) : (m.objects || []).filter((o) => o.tipo === t); };
  const giro = (o) => (window.objAnguloToRotY ? objAnguloToRotY(o.angulo) : -(o.angulo || 0));
  const altEixo = (H) => Math.min(ALT_EIXO, H - 0.12);
  /** Mundo (planta) → referencial do objeto o. */
  function paraLocal(o, x, y) { const a = giro(o), c = Math.cos(a), s = Math.sin(a), dx = x - o.x, dz = y - o.y; return [dx * c - dz * s, dx * s + dz * c]; }
  function paraMundo(o, x, z) { const a = giro(o), c = Math.cos(a), s = Math.sin(a); return [o.x + x * c + z * s, o.y - x * s + z * c]; }
  const elev = (o, y0) => (typeof o.elevacao === 'number' ? o.elevacao : y0);

  /** Gabinete em que esta haste encaixa: o mais perto da ponta do eixo, no mesmo andar. */
  function gabineteDe(o, W) {
    const [px, py] = paraMundo(o, -W / 2 + 0.06, 0); let r = null, dm = ALCANCE;
    doTipo('cancela-poste').forEach((g) => { if ((g.piso || 0) !== (o.piso || 0) || OD.modeloDe(g) !== 'gabinete') return; const d = Math.hypot(g.x - px, g.y - py); if (d < dm) { dm = d; r = g; } });
    return r;
  }

  const listras = (K) => K.textura('haste_listra380', (g, w, h) => { for (let x = 0; x < w; x += 64) { g.fillStyle = (x / 64) % 2 ? '#d71f26' : '#f6f6f2'; g.fillRect(x, 0, 64, h); } }, 256, 16, { roughness: 0.4 });
  /** Perfil de alumínio de 1 a L metros (x), com listras de 25 cm: a textura é presa ao comprimento, não esticada. */
  function perfil(T, L, h, p, x0) {
    const g = new T.BoxGeometry(L, h, p), uv = g.attributes.uv, pos = g.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) + L / 2) + 0.001, pos.getY(i) > 0 ? 1 : 0);
    g.translate(x0 + L / 2, 0, 0); return g;
  }
  /** Braço completo com a origem no eixo: braçadeira, contrapeso, perfil, borracha, ponteira, refletivos, LED e saia de grade. */
  function braco(Q, K, T, L, s) {
    const preto = K.plastico(0x1c1c1c), cinza = K.pintado(0x3a3e45), h = s.h || 0.08, p = s.p || 0.045, fx = listras(K);
    if (fx.map) fx.map.wrapS = fx.map.wrapT = T.RepeatWrapping;
    Q.caixa(0.3, h + 0.035, p + 0.03, 0.09, 0, 0, cinza, { r: 0.008 });                                  /* braçadeira que abraça o perfil */
    Q.caixa(0.24, 0.13, p + 0.02, -0.18, 0, 0, K.pintado(0x23262b), { r: 0.01 });                         /* contrapeso */
    Q.add(perfil(T, L - 0.13, h, p, 0.12), fx, 0, 0, 0);
    Q.caixa(L - 0.3, 0.022, p * 0.7, 0.24 + (L - 0.3) / 2, -h / 2 - 0.009, 0, K.borracha(0x1c1c1c));      /* borracha de proteção, encostada por baixo */
    Q.caixa(0.05, h + 0.016, p + 0.016, L + 0.005, 0, 0, preto, { r: 0.008 });                              /* ponteira encaixada no perfil */
    [-1, 1].forEach((k) => { for (let x = 0.03; x <= 0.2; x += 0.12) Q.cil(0.011, 0.011, 0.01, x, 0, k * (p / 2 + 0.018), K.cromo(), { rx: Math.PI / 2, seg: 6 }); });   /* parafusos */
    if (s.led) [['vermelho', 0xef2b2b], ['verde', 0x22c55e]].forEach(([nome, cor], i) => {
      const n = Q.sub(0, 0, 0, { parte: 'led-' + nome }, (R) => { [-1, 1].forEach((k) => R.caixa(L - 0.42, 0.016, 0.006, 0.3 + (L - 0.42) / 2, h / 2 - 0.016, k * (p / 2 + 0.002), K.led(cor))); }); n.visible = i === 0;
    });
    if (s.grade) {   /* pantógrafo: travessa de baixo + barras presas nas duas, na frente do perfil */
      const z = p / 2 + 0.016, met = K.pintado(0xd9dde2), n = Math.max(3, Math.round((L - 0.7) / 0.14)), passo = (L - 0.7) / n;
      const tr = Q.sub(0, -SAIA, z, { parte: 'saia-travessa' }, (R) => R.caixa(L - 0.6, 0.026, 0.012, 0.35 + (L - 0.7) / 2, 0, 0, met)); tr.userData.saia380 = 'travessa';
      for (let i = 0; i <= n; i++) { const b = Q.sub(0.35 + i * passo, 0, z + 0.0105, { parte: 'saia-barra' }, (R) => { R.caixa(0.014, SAIA + 0.02, 0.008, 0, -SAIA / 2, 0, met); R.cil(0.009, 0.009, 0.034, 0, 0, -0.012, K.cromo(), { rx: Math.PI / 2, seg: 6 }); }); b.userData.saia380 = 'barra'; }
    }
  }
  /** Ângulo do braço (rad) → barras a prumo e travessa paralela ao braço, sempre 45 cm abaixo dele. */
  function posarSaia(pivo, a) {
    pivo.traverse((n) => { const t = n.userData.saia380; if (t === 'barra') n.rotation.z = -a; else if (t === 'travessa') n.position.set(-Math.sin(a) * SAIA, -Math.cos(a) * SAIA, n.position.z); });
  }
  /** Eixo, mancal e flange entre a face do gabinete (z = zf) e o braço (z = zb). */
  function mancal(P, K, x, y, zf, zb) {
    const k = Math.sign(zb - zf) || 1, d = Math.abs(zb - zf);
    P.cil(0.075, 0.075, 0.022, x, y, zf + k * 0.009, K.pintado(0x2b2f36), { rx: Math.PI / 2, seg: 20 });
    P.cil(0.035, 0.035, d + 0.02, x, y, (zf + zb) / 2, K.cromo(), { rx: Math.PI / 2, seg: 16 });
  }
  const PZ = 0.045;   /* espessura do perfil da haste */

  // ───────────────────────── cancela-haste ─────────────────────────
  function haste(P, c, s) {
    const { K, W, T, obj } = c, y0 = elev(obj, 0.9), g = obj.id ? gabineteDe(obj, W) : null; let px = -W / 2 + 0.06, py = 0.04, pz = 0;
    if (g) {
      const mg = OD.REG['cancela-poste'].modelos.gabinete, Hg = +g.altura || mg.h, half = Math.max(+g.largura || mg.w, +g.profundidade || mg.d) / 2, [cx, cz] = paraLocal(obj, g.x, g.y), lado = cz > 0.02 ? -1 : 1;
      px = cx; py = elev(g, 0) + altEixo(Hg) - y0; const zf = cz + lado * half; pz = zf + lado * 0.075; mancal(P, K, px, py, zf, pz);
    } else {   /* pedestal próprio, chumbado no chão, atrás da haste */
      const chao = -y0, aco = K.pintado(0x3a3e45), topo = Math.max(py + 0.09, chao + 0.12), h = topo - chao, zp = -0.13;
      P.caixa(0.11, h - 0.012, 0.11, px, chao + 0.012 + (h - 0.012) / 2, zp, K.pintado(0xe0a800), { r: 0.008 }); P.caixa(0.13, 0.014, 0.13, px, topo + 0.005, zp, aco, { r: 0.004 });
      P.caixa(0.24, 0.014, 0.24, px, chao + 0.007, zp, aco, { r: 0.004 });
      [-1, 1].forEach((a) => [-1, 1].forEach((b) => P.cil(0.011, 0.011, 0.02, px + a * 0.092, chao + 0.022, zp + b * 0.092, K.cromo(), { seg: 6 })));
      mancal(P, K, px, py, zp + 0.055, pz);
    }
    const pivo = P.sub(px, py, pz, { movel: { chave: 'haste', tipo: 'porta', eixo: 'z', angulo: 1.5, dur: 2.2, rotulos: ['levantar a cancela', 'baixar a cancela'] } }, (Q) => braco(Q, K, T, W - 0.08, { p: PZ, h: Math.min(0.09, Math.max(0.06, c.H)), led: s.led, grade: s.grade }));
    pivo.userData.gab380 = g ? g.id : null;
  }
  // ───────────────────────── cancela-poste ─────────────────────────
  const SINAIS = [['vermelho', 0xef2b2b], ['amarelo', 0xffb020], ['verde', 0x22c55e]];
  function gabinete(P, K, W, H, D, cor, o) {
    o = o || {}; const cinza = K.pintado(0x3a3e45), corpo = K.pintado(cor), ye = altEixo(H);
    P.caixa(W + 0.04, 0.03, D + 0.04, 0, 0.015, 0, cinza, { r: 0.004 }); P.caixa(W, H - 0.05, D, 0, 0.025 + (H - 0.05) / 2, 0, corpo, { r: 0.015, tinta: true }); P.caixa(W + 0.03, 0.04, D + 0.03, 0, H - 0.02, 0, cinza, { r: 0.01 });
    P.caixa(W * 0.72, H * 0.6, 0.008, 0, H * 0.4, D / 2 + 0.002, K.pintado(o.porta || 0xb52d2d), { r: 0.003 });                      /* porta de inspeção, 6 mm à frente da chapa */
    P.cil(0.012, 0.012, 0.014, W * 0.26, H * 0.42, D / 2 + 0.01, K.cromo(), { rx: Math.PI / 2, seg: 10 });
    [-1, 1].forEach((k) => P.cil(0.007, 0.007, 0.06, -W * 0.36 - 0.002, H * 0.4 + k * H * 0.2, D / 2 + 0.006, cinza, { seg: 8 }));       /* dobradiças */
    for (let i = 0; i < 5; i++) P.caixa(W * 0.5, 0.008, 0.008, 0, H * 0.2 + i * 0.03, -D / 2 - 0.001, cinza);                          /* venezianas de ventilação */
    if (o.tampaEixo) P.cil(0.06, 0.06, 0.012, 0, ye, D / 2 + 0.004, cinza, { rx: Math.PI / 2, seg: 18 });
    P.cil(0.05, 0.05, 0.018, 0, H + 0.007, 0, K.plastico(0x1c1c1c), { seg: 18 });                                                    /* base do sinal */
    return ye;
  }
  /** Lanterna do sinal: três cores no mesmo lugar, só uma visível por vez. */
  const lanterna = (P, K, y) => SINAIS.forEach(([nome, cor], i) => { const n = P.sub(0, y, 0, { parte: 'sinal-' + nome }, (R) => { R.cil(0.04, 0.043, 0.06, 0, 0.03, 0, K.led(cor), { seg: 16 }); R.esfera(0.04, 0, 0.06, 0, K.led(cor), { seg: 14, sy: 0.5 }); }); n.visible = i === 0; n.userData.sinal380 = nome; });
  function poste(P, c, s) {
    const { K, W, H, D, cor } = c;
    if (!s.apoio) { gabinete(P, K, W, H, D, cor || 0xd23a3a, { tampaEixo: true }); lanterna(P, K, H + 0.012); return; }
    /* garfo: a borracha do berço fica na altura de baixo da haste que passa por ele */
    let yb = H - 0.13; const o = c.obj;
    doTipo('cancela-haste').forEach((h) => { if ((h.piso || 0) !== (o.piso || 0)) return; const w = +h.largura || 2.2, [lx, lz] = paraLocal(h, o.x, o.y); if (Math.abs(lz) > 0.35 || Math.abs(lx - w / 2) > 0.9) return; const g = gabineteDe(h, w); yb = (g ? elev(g, 0) + altEixo(+g.altura || 1.08) : elev(h, 0.9) + 0.04) - 0.062 - elev(o, 0); });
    const corpo = K.pintado(cor || 0xd23a3a), cinza = K.pintado(0x3a3e45); yb = Math.max(0.2, yb);
    P.caixa(0.18, 0.014, 0.18, 0, 0.007, 0, cinza, { r: 0.004 }); [-1, 1].forEach((a) => [-1, 1].forEach((b) => P.cil(0.009, 0.009, 0.018, a * 0.07, 0.021, b * 0.07, K.cromo(), { seg: 6 })));
    P.cil(0.035, 0.035, yb - 0.04, 0, 0.012 + (yb - 0.04) / 2, 0, corpo, { seg: 14, tinta: true });
    P.caixa(0.07, 0.02, 0.17, 0, yb - 0.022, 0, corpo, { r: 0.003 }); [-1, 1].forEach((k) => P.caixa(0.06, 0.17, 0.012, 0, yb + 0.055, k * 0.078, corpo, { r: 0.004, rx: 0 })); P.caixa(0.064, 0.014, 0.143, 0, yb - 0.006, 0, K.borracha());
  }

  const R = OD.REG, i0 = (t, m) => (R[t] && R[t].modelos[m]) || {};
  OD.registrar('cancela-poste', { padrao: 'gabinete', modelos: {
    gabinete: Object.assign({}, i0('cancela-poste', 'gabinete'), { rotulo: 'Cancela automática — gabinete de aço 30 × 30 × 108 cm', info: 'Motor e controlador dentro, sinal luminoso em cima. A haste colocada até 1,2 m encaixa sozinha no eixo.', w: 0.3, d: 0.3, h: 1.08, build: (P, c) => poste(P, c, {}), depois: entrar }),
    apoio: Object.assign({}, i0('cancela-poste', 'apoio'), { rotulo: 'Poste de apoio da haste (garfo)', w: 0.18, d: 0.18, h: 1.03, build: (P, c) => poste(P, c, { apoio: true }) }),
  } });
  const mh = (rotulo, w, s) => ({ rotulo, w, d: 0.08, h: 0.08, y0: 0.9, info: 'Encaixa no gabinete que estiver a até 1,2 m do eixo; sem gabinete, vem com pedestal próprio', build: (P, c) => haste(P, c, s), depois: entrar });
  OD.registrar('cancela-haste', { semEmpilhar: true, padrao: 'listrada', modelos: {
    listrada: mh('Haste de alumínio 2,2 m com faixas refletivas', 2.2, {}), led: mh('Haste 3 m com LED (vermelho fechada, verde aberta)', 3.0, { led: true }), grade: mh('Haste 3 m com saia de grade pantográfica', 3.0, { grade: true }),
  } });

  // ───────────────────────── sinais e saia, quadro a quadro ─────────────────────────
  function entrar(g, ctx) { const e = { g, o: ctx.obj, tipo: ctx.obj.tipo, k: -1, est: '' }; g.traverse((n) => { const mv = n.userData.odMovel; if (mv && mv.chave === 'haste') { e.pivo = n; e.gab = n.userData.gab380; } }); VIVAS.add(e); if (e.pivo) { const mv = e.pivo.userData.odMovel; posarSaia(e.pivo, (mv.k || 0) * mv.angulo); } }
  function sinal(raiz, est, pisca) { raiz.traverse((n) => { const p = n.userData.sinal380; if (p) n.visible = p === est && (est !== 'amarelo' || pisca); else if (n.userData.parte === 'led-vermelho') n.visible = est === 'vermelho' || (est === 'amarelo' && pisca); else if (n.userData.parte === 'led-verde') n.visible = est === 'verde'; }); }
  const naCena = (n, eng) => { for (let p = n; p; p = p.parent) if (p === eng.scene) return true; return false; };
  let t0 = 0;
  function quadro(dt, view, eng) {
    if (!VIVAS.size || !eng) return; const agora = performance.now(), pisca = (agora % 667) < 400; const conf = agora - t0 > 1000; if (conf) t0 = agora;
    const porGab = new Map();
    VIVAS.forEach((e) => {
      if (conf && !naCena(e.g, eng)) { VIVAS.delete(e); return; } if (!e.pivo) return;
      const mv = e.pivo.userData.odMovel, k = mv.k || 0, est = k <= 0.002 ? 'vermelho' : k >= 0.998 ? 'verde' : 'amarelo', ch = est + (est === 'amarelo' ? pisca : '');
      if (k !== e.k) { e.k = k; const a = k * mv.angulo; posarSaia(e.pivo, a); }
      if (ch !== e.est) { e.est = ch; sinal(e.g, est, pisca); } if (e.gab) porGab.set(e.gab, [ch, est]);
    });
    VIVAS.forEach((e) => { if (e.tipo !== 'cancela-poste') return; const s = porGab.get(e.o.id) || ['vermelho', 'vermelho']; if (s[0] !== e.est) { e.est = s[0]; sinal(e.g, s[1], pisca); } });
  }
  if (window.EnvironmentTimeSystem) EnvironmentTimeSystem.porQuadro.push((dt, view, eng) => { try { quadro(dt, view, eng); } catch (e) { /* cena trocada no meio do quadro */ } });
  window.addEventListener('od:motor-fechado', () => VIVAS.clear()); document.addEventListener('od:motor-fechado', () => VIVAS.clear());

  const corAuto = (o) => (typeof o.cor === 'string' && /^#[0-9a-f]{6}$/i.test(o.cor) ? o.cor : null);
  // ───────────────────────── cancela automática (GateManager): mesma mecânica ─────────────────────────
  function construirAuto(engine, obj, baseY, wf, cw) {
    const T = engine.THREE, IT = window.InfraTipos, K = OD.kit(engine, wf, cw), g = IT.grupo(engine, obj, baseY), P = new OD.Pecas(T, K), d = Object.assign({ aberta: false, comprimento: 4 }, obj.cancela || {}), L = +d.comprimento || 4, W = 0.33, H = 1.08, D = 0.28;
    const ye = gabinete(P, K, W, H, D, corAuto(obj) || 0xf2c230, { porta: corAuto(obj) || 0xdcae22 }), zb = D / 2 + 0.075; mancal(P, K, 0, ye, D / 2, zb);
    P.caixa(0.1, 0.16, 0.006, 0, 0.72, D / 2 + 0.008, K.textura('canc_aviso380', (c, w, h) => { c.fillStyle = '#ffd400'; c.fillRect(0, 0, w, h); c.strokeStyle = '#111'; c.lineWidth = 6; c.strokeRect(5, 5, w - 10, h - 10); c.fillStyle = '#111'; c.beginPath(); c.moveTo(w / 2, 18); c.lineTo(w - 18, 88); c.lineTo(18, 88); c.closePath(); c.fill(); c.fillStyle = '#ffd400'; c.font = 'bold 44px sans-serif'; c.textAlign = 'center'; c.fillText('!', w / 2, 80); c.fillStyle = '#111'; c.font = 'bold 15px sans-serif'; c.fillText('NÃO PASSE', w / 2, 122); c.fillText('SOB A HASTE', w / 2, 144); }, 128, 160));
    if (L >= 3.5) {   /* haste longa: garfo de apoio na ponta */
      const x = L - 0.12, yb = ye - 0.066, aco = K.pintado(0x3a3e45), am = K.pintado(0xf2c230);
      P.caixa(0.18, 0.014, 0.18, x, 0.007, zb, aco, { r: 0.004 }); P.cil(0.035, 0.035, yb - 0.04, x, 0.012 + (yb - 0.04) / 2, zb, am, { seg: 14 }); P.caixa(0.07, 0.02, 0.17, x, yb - 0.022, zb, am); [-1, 1].forEach((k) => P.caixa(0.06, 0.17, 0.012, x, yb + 0.055, zb + k * 0.078, am)); P.caixa(0.064, 0.014, 0.143, x, yb - 0.006, zb, K.borracha());
    }
    P.finalizar(g);
    const pivo = new T.Group(); pivo.position.set(0, ye, zb); g.add(pivo); const Q = new OD.Pecas(T, K); braco(Q, K, T, L, { p: PZ, h: 0.09 }); Q.finalizar(pivo);
    const led = new T.Mesh(new T.SphereGeometry(0.043, 16, 10), new T.MeshLambertMaterial({ color: 0x222222, emissive: 0xff2020, emissiveIntensity: 1.6, wireframe: !!wf })); led.position.set(0, H + 0.03, 0); g.add(led);
    engine._gateRT = engine._gateRT || new Map(); const ant = engine._gateRT.get(obj.id), rt = { obj, grupo: g, pivo, led, tex: null, angulo: ant ? ant.angulo : (d.aberta ? 90 : 0), tw: null, movendo: false, ocup: { seguranca: false, presenca: false }, lacosDbg: null };
    if (ant && ant.tex) ant.tex.dispose(); pivo.rotation.z = rt.angulo * Math.PI / 180; engine._gateRT.set(obj.id, rt);
    IT.pick(engine, obj, g, 0.4, 1.12, 0.45, baseY + 0.56); return rt;
  }
  const da = window.ObjectTypes && ObjectTypes.get('cancela_auto');
  if (da) da.buildMesh3D = (engine, obj, perfil, baseY, wf, cw) => construirAuto(engine, obj, baseY, wf, cw);
  /* a cor escolhida vale só para o gabinete. O motor pintava todas as malhas, e os materiais são divididos com outros objetos: tampas, bases e garfos
     de cancelas e de outras peças da cena ficavam da mesma cor */
  if (da) da.aplicarMaterial = () => {};
  window.Cancelas380 = { gabineteDe, VIVAS, quadro };
})();
