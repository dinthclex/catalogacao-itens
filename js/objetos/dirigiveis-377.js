/* =====================================================================================================================
 * js/objetos/dirigiveis-377.js — [377ª rodada, lote 6, 24/12/2026] EMBARCAR, ANDAR POR DENTRO E DIRIGIR OS BALÕES E DIRIGÍVEIS
 *
 * Pedido: "Sobre o objeto 'Balão de ar quente dos irmãos Montgolfier (1783)', testei pelo 'Interagir' (na Galeria), porém não foi possível
 * dirigi-lo." · "'Dirigível a vapor de Giffard', a hélice deve girar livre. O leme deve ter mecânica de funcionamento. Deve ser possível dirigir o
 * veículo." · "'Santos-Dumont nº 6', deve ter sistemática de embarque e desembarque e poder se dirigir o veículo." · Zeppelin, blimp e semirrígido:
 * "Deve ser possível entrar na cabine, sem dirigir e observar o interior. Chegando próximo dos controles, deve surgir a opção de interação para
 * poder se dirigir o veículo."
 *
 * CAUSAS: (1) o balão só subia e descia: o módulo antigo marcava "sem motor" e ignorava W/S/A/D; além disso, o E oferecia primeiro "ligar os
 * motores", que o balão não tem; (2) não existia "estar dentro": pilotar era só uma câmera atrás da aeronave; (3) a ficha do semirrígido estava com
 * a chave errada (1997) e ele voava com os números do Santos-Dumont.
 *
 * COMO FUNCIONA
 *  • E perto da aeronave → embarcar: a porta abre, o personagem anda pela escada e entra. Longe da porta, ele vai até ela.
 *  • Dentro: anda-se livremente (WASD, setas ou o direcional da tela) pelo piso de verdade, com escadas. A posição é guardada em coordenadas da
 *    aeronave: ela pode estar voando ou virando que o passageiro vai junto. E senta nas poltronas, assume os comandos e desembarca (no chão).
 *  • Comandos: W/S motor · A/D leme · R/F sobe/desce (gás e lastro) · ↑/↓ profundor · C troca a câmera · E larga. No celular, os botões do painel.
 *    Balão: W/A/S/D remam para onde se olha, R alimenta o fogo, F abre a válvula; o vento muda com a altura (dá para escolher o rumo subindo ou
 *    descendo, como nos balões reais); V liga e desliga o vento.
 *  • Largando os comandos, a aeronave fica pairando onde está.
 *  • Peças que se mexem de verdade: hélices com inércia, biela e pistão, lemes, profundores, cabos, rodas, rodízios, volantes, manetes, pedais.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const D = window.Dirigiveis377Modelos, META = D.META, PI = Math.PI, TAU = PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v)), V3 = () => window.View3D;
  const toast = (t, d) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { duration: d || 2600 }); } catch (e) { /* ignora */ } };
  const FICHA = {
    montgolfier1783: { balao: true, vmax: 1.7, vz: 2.4 },
    giffard1852: { vmax: 2.6, a: 0.16, giro: 0.12, vz: 0.8, prof: 0 },
    sd6_1901: { vmax: 6.6, a: 0.7, giro: 0.32, vz: 1.2, prof: 0.22 },
    zeppelin1936: { vmax: 36, a: 0.9, giro: 0.06, vz: 2.5, prof: 0.16 },
    blimp: { vmax: 22, a: 1.1, giro: 0.16, vz: 2.0, prof: 0.3 },
    zeppelinNT1997: { vmax: 31, a: 1.4, giro: 0.22, vz: 2.5, vetor: true, prof: 0.26 },
  };
  /* vento por camadas de altura (só empurra o balão): [altura, velocidade m/s, rumo em graus] */
  const VENTO = [[0, 0.15, 20], [20, 0.5, 60], [45, 1.0, 130], [80, 1.8, 215], [130, 2.8, 300], [200, 3.6, 340]];
  function vento(alt) { for (let i = 1; i < VENTO.length; i++) if (alt <= VENTO[i][0]) { const a = VENTO[i - 1], b = VENTO[i], t = cl((alt - a[0]) / (b[0] - a[0]), 0, 1); return { v: a[1] + (b[1] - a[1]) * t, r: (a[2] + (b[2] - a[2]) * t) * PI / 180 }; } const u = VENTO[VENTO.length - 1]; return { v: u[1], r: u[2] * PI / 180 }; }

  /* ═════════ trocar os modelos antigos pelos novos ═════════ */
  (function trocar(n) {
    const A = window.Aeronaves360, REG = window.ObjDet && ObjDet.REG && ObjDet.REG.dirigivel; if (!A || !A.MODELOS || !REG) { if (n < 200) setTimeout(() => trocar(n + 1), 100); return; }
    Object.keys(D.b).forEach((k) => { const m = A.MODELOS.dirigivel[k], q = D.medidas[k]; if (!m) return; m.antes377 = { w: m.w, d: m.d, h: m.h }; m.b = (P, c) => D.b[k](window.Dirigiveis377Kit.leve(P, c.T), c); Object.assign(m, q); if (REG.modelos[k]) Object.assign(REG.modelos[k], q); });
  })(0);
  const modelo = (o) => (window.ObjDet && ObjDet.modeloDe(o)) || 'sd6_1901';

  /* ═════════ aeronaves presentes na cena ═════════ */
  const NAVES = new Map();
  function grupoDe(o) { const v = V3(), eng = v && v._engine; if (!eng || !eng._group) return null; let u = null; const L = eng._group.children; for (let i = 0; i < L.length; i++) { const r = L[i]; if (r.userData && r.userData.odObjId === o.id) { if (r.visible) return r; u = r; } } return u; }
  function coletar(n, r) {
    n.r = r; n.no = null; const P = n.p = { sup: [], helice: [], roda: [], rodizio: [], timao: [], timaoProf: [], manete: [], pedal: [], manche: [], vetor: [], porta: [], escada: [], solo: [], voo: [], chama: [], corda: [], interior: [], pistao: [], biela: [], desliza: [], remo: [] };
    r.traverse((x) => { const u = x.userData; if (!u) return; if (u.aero360 && !n.no) n.no = x; const d = u.d377; if (!d || !P[d.t]) return; if (!u._b377) u._b377 = [x.position.x - (d.aberta0 ? d.dx : 0), x.position.y, x.position.z, x.rotation.x, x.rotation.y, x.rotation.z]; P[d.t].push(x); });
    if (!n.no) n.no = r; n.sujo = true;
  }
  function nave(o, criar) {
    let n = NAVES.get(o.id); if (!n) { if (!criar) return null; n = { o, w: 0, leme: 0, prof: 0, th: 0, vet: 0, v: 0, vy: 0, pitch: 0, porta: 0, escada: 0, abrir: false, calor: 0.5, fogo: 0, rodou: 0, ang: 0, t: 0 }; NAVES.set(o.id, n); }
    n.o = o; if (!n.r || !n.r.parent || !n.r.visible) { const r = grupoDe(o); if (r && r !== n.r) { coletar(n, r); if (n.pose) aplicarPose(n); else { n.off = { x: r.position.x - (+o.x || 0), z: r.position.z - (+o.y || 0), y: r.position.y - (+o.elevacao || 0) }; } } else if (!r) return n.r && n.r.parent ? n : null; }
    return n;
  }
  const chaoDe = (n, x, z, y) => { try { const M = window.Mapping, map = V3()._map; if (M && M.alturaDoPiso && map) { const h = M.alturaDoPiso(map, x, z, { limite: y + 1.2, ignorarTipos: ['dirigivel', 'aviao', 'helicoptero'] }); if (Number.isFinite(h)) return h; } } catch (e) { /* ignora */ } return n.off ? n.off.y : 0; };
  function aplicarPose(n) { const p = n.pose, r = n.r; if (!p || !r) return; r.position.set(p.x, p.y, p.z); r.rotation.order = 'YXZ'; r.rotation.set(n.pitch, p.yaw, 0); r.updateMatrixWorld(true); }
  function iniciarPose(n) { const r = n.r; if (!n.off) n.off = { x: r.position.x - (+n.o.x || 0), z: r.position.z - (+n.o.y || 0), y: r.position.y - (+n.o.elevacao || 0) }; n.pose = { x: r.position.x, y: r.position.y, z: r.position.z, yaw: r.rotation.y }; n.yaw0 = r.rotation.y; n.ang0 = +n.o.angulo || 0; n.chao = chaoDe(n, n.pose.x, n.pose.z, n.pose.y); }
  const patchPose = (n) => ({ x: +(n.pose.x - n.off.x).toFixed(3), y: +(n.pose.z - n.off.z).toFixed(3), elevacao: +Math.max(0, n.pose.y - n.off.y).toFixed(3), angulo: +(n.ang0 - (n.pose.yaw - n.yaw0)).toFixed(4) });
  function gravar(o, patch) { Object.assign(o, patch); try { if (window.Interacao && Interacao.gravarObj) Interacao.gravarObj(o.id, patch); } catch (e) { /* ignora */ } }
  const altura = (n) => (n.pose ? n.pose.y - (n.chao || 0) : n.r ? n.r.position.y - chaoDe(n, n.r.position.x, n.r.position.z, n.r.position.y) : 0);

  /* ═════════ animação das peças ═════════ */
  const B = (x) => x.userData._b377;
  function animar(n, dt, view, T) {
    const o = n.o, P = n.p, emb = EMB && EMB.n === n, pil = emb && EMB.fase === 'comando', lig = o.ligado !== false, t = performance.now() / 1000; if (!P || !n.no) return; dt = Math.min(dt, 0.1);
    const alt = n.pose ? altura(n) : (n._alt != null && t - n._altT < 1 ? n._alt : (n._altT = t, n._alt = altura(n))), chao = alt < 0.06, parada = chao && !pil && Math.abs(n.v) < 0.05;
    if (!pil) { n.leme += (0 - n.leme) * Math.min(1, dt * 1.5); n.prof += (0 - n.prof) * Math.min(1, dt * 1.5); n.vet += (0 - n.vet) * Math.min(1, dt); if (!emb) n.th += (0 - n.th) * Math.min(1, dt); }
    /* hélices: aceleram e param com inércia (desligadas, ainda giram até parar) */
    const alvo = lig ? 0.22 + 0.9 * Math.abs(n.th) : 0; n.w += (alvo - n.w) * Math.min(1, dt * (alvo > n.w ? 0.9 : 0.45)); const sg = n.th < -0.02 ? -1 : 1;
    P.helice.forEach((g) => { const d = g.userData.d377, gi = g.userData.odGira, k = d.lado ? n.w * (0.25 + 1.2 * Math.abs(n.leme)) : n.w, v = d.v0 * k * (d.lado ? (n.leme < 0 ? -1 : 1) : sg); if (gi) gi.vel = v; if (!lig && n.w > 0.004) g.rotation.z += v * dt; });
    /* máquina a vapor: a manivela está no eixo da hélice; biela e pistão seguem a geometria */
    if (P.pistao.length && P.helice.length) { const f = P.helice[0].rotation.z, q = P.pistao[0].userData.d377, px = q.r * Math.cos(f), py = q.y + q.r * Math.sin(f), yc = py - Math.sqrt(q.l * q.l - px * px); P.pistao.forEach((g) => { g.position.y = yc; }); P.biela.forEach((g) => { g.position.x = px / 2; g.position.y = (py + yc) / 2; g.rotation.z = -Math.atan2(px, py - yc); }); }
    const ang = (d) => (d.l * n.leme + d.p * n.prof) * 0.48;
    if (Math.abs(n.leme - (n._l || 0)) > 0.0006 || Math.abs(n.prof - (n._p || 0)) > 0.0006 || n.sujo) {
      n._l = n.leme; n._p = n.prof; P.sup.forEach((g) => { g.rotation.y = ang(g.userData.d377); });
      P.corda.forEach((m) => { const d = m.userData.d377, a = d.a.p, s = d.b.sup, w = s ? ang(s) : 0, q = d.b.p, c = Math.cos(w), e = Math.sin(w), bx = d.b.o[0] + q[0] * c + q[2] * e, by = d.b.o[1] + q[1], bz = d.b.o[2] - q[0] * e + q[2] * c, dx = bx - a[0], dy = by - a[1], dz = bz - a[2], L = Math.hypot(dx, dy, dz) || 1e-3; m.position.set((a[0] + bx) / 2, (a[1] + by) / 2, (a[2] + bz) / 2); m.scale.set(d.r, L, d.r); m.quaternion.setFromUnitVectors(animar._y || (animar._y = new T.Vector3(0, 1, 0)), (animar._d || (animar._d = new T.Vector3())).set(dx / L, dy / L, dz / L)); });
      P.timao.forEach((g) => { g.rotation[g.userData.d377.eixo] = B(g)[g.userData.d377.eixo === 'x' ? 3 : 5] + g.userData.d377.k * n.leme; }); P.timaoProf.forEach((g) => { g.rotation[g.userData.d377.eixo] = g.userData.d377.k * n.prof; }); P.pedal.forEach((g) => { g.position.z = B(g)[2] - g.userData.d377.s * -n.leme * 0.05; }); P.manche.forEach((g) => { g.rotation.z = n.leme * 0.22; g.rotation.x = n.prof * 0.25; }); P.desliza.forEach((g) => { g.position.z = B(g)[2] + g.userData.d377.k * n.prof * 1.2; });
    }
    P.manete.forEach((g) => { g.rotation.x = 0.35 - g.userData.d377.k * (0.6 + n.th) - 0.0; }); P.vetor.forEach((g) => { g.rotation.x = g.userData.d377.popa ? Math.min(PI / 2, n.vet) : n.vet; });
    /* porta, escada e peças que só existem no chão ou só em voo */
    const quer = (n.abrir || (parada && P.escada.some((g) => g.userData.d377.esc))) ? 1 : 0, querE = parada || (n.abrir && chao) ? 1 : 0; const mudar = (k, a, v) => k + cl(a - k, -dt * v, dt * v);
    const p0 = n.porta, e0 = n.escada; n.porta = mudar(n.porta, quer, 1.3); n.escada = mudar(n.escada, querE, 1.0);
    if (n.porta !== p0 || n.sujo) P.porta.forEach((g) => { const d = g.userData.d377, b = B(g), k = n.porta; if (d.some) g.visible = k < 0.5; else if (d.eixo) g.rotation[d.eixo] = b[d.eixo === 'x' ? 3 : d.eixo === 'y' ? 4 : 5] + d.ang * k; else if (d.direto) { g.position.x = b[0] + d.dx * k; g.position.z = b[2] + d.dz * k; } else { g.position.x = b[0] + d.dx * Math.min(1, k * 4); g.position.z = b[2] + d.dz * Math.max(0, (k - 0.25) / 0.75); } });
    if (n.escada !== e0 || n.sujo) P.escada.forEach((g) => { const d = g.userData.d377, b = B(g), k = n.escada; if (d.d) { g.position.set(b[0] + d.d[0] * (1 - k), b[1] + d.d[1] * (1 - k), b[2] + d.d[2] * (1 - k)); g.scale.y = Math.max(0.01, k); g.visible = k > 0.02; } else g.rotation[d.eixo] = b[3] + d.ang * (1 - k); });
    P.solo.forEach((g) => { g.visible = parada; }); P.voo.forEach((g) => { g.visible = alt > 11.5; });
    /* balão: chama e remos */
    if (P.chama.length) { const f = lig || pil ? 0.35 + n.fogo * 0.9 : 0; P.chama.forEach((g) => { g.visible = f > 0; const k = f * (0.85 + 0.2 * Math.sin(t * 13) * Math.sin(t * 7.3)); g.scale.set(0.8 + k * 0.4, Math.max(0.05, k), 0.8 + k * 0.4); }); }
    if (P.remo.length) { const q = pil ? cl(Math.hypot(EMB.mx || 0, EMB.mz || 0), 0, 1) : 0; n.remo = (n.remo || 0) + (q - (n.remo || 0)) * Math.min(1, dt * 4); n.faseR = (n.faseR || 0) + dt * 2.6 * n.remo; P.remo.forEach((g) => { g.rotation.y = Math.sin(n.faseR) * 0.5 * n.remo; g.rotation.z = -g.userData.d377.lado * Math.cos(n.faseR) * 0.16 * n.remo; }); }
    /* rodas: giram pelo chão percorrido; o rodízio aponta para o lado do movimento; no ar a perna estica */
    if (P.roda.length) {
      const r = n.r, x = r.position.x, z = r.position.z, dx = x - (n._x == null ? x : n._x), dz = z - (n._z == null ? z : n._z), dist = Math.hypot(dx, dz); n._x = x; n._z = z; n.ext = (n.ext || 0) + ((chao ? 0 : 1) - (n.ext || 0)) * Math.min(1, dt * 5);
      if (chao && dist > 1e-5 && dist < 5) { const a = r.rotation.y, lx = dx * Math.cos(a) - dz * Math.sin(a), lz = dx * Math.sin(a) + dz * Math.cos(a), alvoR = Math.atan2(-lx, -lz); let df = alvoR - n.ang; df = Math.atan2(Math.sin(df), Math.cos(df)); n.ang += df * Math.min(1, dist * 3); n.rodou += dist * Math.cos(df); }
      P.rodizio.forEach((g) => { g.rotation.y = n.ang; g.position.y = B(g)[1] - 0.09 * n.ext; }); P.roda.forEach((g) => { g.rotation.x = -n.rodou / (g.userData.d377.r * (n.esc || 1)); });
    }
    /* interiores só são desenhados de perto */
    if (P.interior.length && (n.t += dt) > 0.25) { n.t = 0; const c = view._camera, q = (animar._q || (animar._q = new T.Vector3())).set(c.x, c.y, c.z); n.no.worldToLocal(q); P.interior.forEach((g) => { const b = g.userData.d377.caixa, d = Math.hypot(Math.max(b[0] - q.x, 0, q.x - b[1]), Math.max(b[2] - q.y, 0, q.y - b[3]), Math.max(b[4] - q.z, 0, q.z - b[5])); g.visible = d < 45; }); }
    n.sujo = false;
  }

  /* ═════════ andar por dentro ═════════ */
  /** piso em (x, z) mais perto da altura y (degrau de até 45 cm); null = não dá para ficar ali */
  function pisoEm(meta, x, z, y) {
    let m = null, md = 0.46; const f = meta.folga != null ? meta.folga : 0.14;
    for (const q of meta.zonas) {
      let yy = null, rampa = false;
      if (q.anel) { const r = Math.hypot(x, z); if (r >= q.anel[0] && r <= q.anel[1]) yy = q.y; } else { const a = q.r || q.par || q; if (x < a[0] || x > a[1] || z < a[2] || z > a[3]) continue; if (q.r) { yy = q.y0 + (q.y1 - q.y0) * (z - a[2]) / (a[3] - a[2]); rampa = true; } else yy = q.par ? q.y : a[4]; }
      if (yy == null) continue; const d = Math.abs(yy - y); if (d >= md) continue;
      if (!rampa && meta.obst.some((b) => b.ang ? Math.hypot(x, z) > b.r - f && Math.abs(Math.atan2(Math.sin(Math.atan2(x, z) - b.ang), Math.cos(Math.atan2(x, z) - b.ang))) < b.meio : (b[4] == null || Math.abs(b[4] - yy) < 0.3) && x > b[0] - f && x < b[1] + f && z > b[2] - f && z < b[3] + f)) continue;
      md = d; m = yy;
    }
    return m;
  }
  /** ponto livre mais perto (para sair de uma poltrona ou dos comandos) */
  function livrePerto(meta, p) { if (pisoEm(meta, p[0], p[2], p[1]) != null) return [p[0], pisoEm(meta, p[0], p[2], p[1]), p[2]]; for (let r = 0.1; r < 2.2; r += 0.1) for (let i = 0; i < 16; i++) { const a = i * TAU / 16, x = p[0] + Math.sin(a) * r, z = p[2] + Math.cos(a) * r, y = pisoEm(meta, x, z, p[1]); if (y != null) return [x, y, z]; } return p.slice(); }

  let EMB = null; const TEC = {}; let extCam = false;
  const escDe = (n, T) => { const s = new T.Vector3(); n.no.getWorldScale(s); return s; };
  const olhos = (view) => (view.EYE_HEIGHT || 1.6);
  const rumoLocal = (yawCam, ry) => yawCam - PI + ry, yawDe = (h, ry) => h + PI - ry;   /* rumo local 0 = proa, +90° = estibordo */

  function entrar(o, view) {
    if (!view || !view._engine) { toast('Abra o "Ver em 3D" para embarcar.'); return null; } const T = view._engine.THREE, n = nave(o, true); if (!n || !n.r) { toast('A aeronave ainda está sendo montada.'); return null; }
    if (o.estado363 === 'queimado') { toast('O envelope queimou: não há como voar. Use "Reparar" no painel.'); return null; }
    try { if (window.Assador && Assador.soltarNo354) Assador.soltarNo354(view._engine, n.r, o); } catch (e) { /* ignora */ }
    if (!n.pose) iniciarPose(n); n.r.updateMatrixWorld(true); const s = escDe(n, T); n.esc = s.y; Object.keys(TEC).forEach((k) => { delete TEC[k]; }); extCam = false;
    const meta = META[modelo(o)] || META.sd6_1901; EMB = { o, n, meta, view, eng: view._engine, p: meta.porta.slice(), olho: olhos(view), fase: 'dentro', ryAnt: n.pose.yaw, mini: s.y < 0.45, grav: view._gravityEnabled };
    view._gravityEnabled = false; if (view._vel) { view._vel.x = view._vel.y = view._vel.z = 0; } if (view._keys) Object.keys(view._keys).forEach((k) => { view._keys[k] = false; }); hudVivo = null; return EMB;
  }
  /** embarcar andando: do lugar onde a pessoa está até a porta, a escada e o interior */
  function embarcar(o, view) {
    view = view || V3(); const E = entrar(o, view); if (!E) return; const T = E.eng.THREE, c = view._camera, q = E.n.no.worldToLocal(new T.Vector3(c.x, c.y, c.z)); if (E.mini) { toast('É uma maquete: dá para pilotar por fora.'); assumir(E.meta.comandos[0]); extCam = true; return; }
    if (altura(E.n) > 1.2) { toast('A aeronave está no ar: ela precisa estar pousada para embarcar.'); encerrar(); return; }
    E.fase = 'andando'; E.n.abrir = true; const y0 = q.y - E.olho / E.n.esc, cam = E.meta.caminho; E.rota = [[q.x, y0, q.z]].concat(rodear(E, [q.x, y0, q.z], cam[0]), cam.map((p) => p.slice())); E.seg = 0; E.f = 0; E.fim = () => { E.fase = 'dentro'; E.p = cam[cam.length - 1].slice(); E.n.abrir = false; dicaEntrada(E); }; E.vel = 0; E.livreRumo = true; toast('🚪 Embarcando em ' + E.meta.nome + '…', 1800);
  }
  /** contorna a aeronave pelo lado (o caminho reto poderia passar por baixo ou por dentro dela) */
  function rodear(E, a, b) { const k = modelo(E.o); if (k === 'montgolfier1783') { const r = 5.2, a0 = Math.atan2(a[0], a[2]), a1 = Math.atan2(b[0], b[2]); let d = Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0)); if (Math.abs(d) < 0.5) return []; const n = Math.ceil(Math.abs(d) / 0.35), out = []; for (let i = 0; i < n; i++) { const g = a0 + d * i / n; out.push([Math.sin(g) * r, b[1], Math.cos(g) * r]); } return out; } if (a[0] * b[0] >= 0 || Math.abs(a[0]) < 0.4) return []; const zf = { giffard1852: -4.2, sd6_1901: -7.6, blimp: -11.6, zeppelinNT1997: -24.5, zeppelin1936: -87.5 }[k] || 0; return k === 'zeppelin1936' ? [] : [[a[0], b[1], zf], [b[0], b[1], zf]]; }
  function dicaEntrada(E) { const k = modelo(E.o); toast(k === 'montgolfier1783' ? 'Você está na galeria. Junto de uma das janelas do fogo, E assume os comandos.' : k === 'sd6_1901' || k === 'giffard1852' ? 'A bordo. E assume os comandos; E de novo larga.' : k === 'zeppelin1936' ? 'A bordo (convés B). A escada do hall sobe aos salões e camarotes; o corredor da quilha leva à cabine de comando.' : 'A bordo. Ande pela cabine; junto do posto do piloto, E assume os comandos.', 5200); }
  function desembarcar() {
    const E = EMB; if (!E) return; if (altura(E.n) > 1.2) { toast('A porta só abre com a aeronave pousada (altitude ' + altura(E.n).toFixed(1).replace('.', ',') + ' m).'); return; }
    E.fase = 'andando'; E.n.abrir = true; const c = E.meta.caminho; E.rota = [E.p.slice()].concat(c.slice().reverse().map((p) => p.slice())); E.seg = 0; E.f = 0; E.vel = 0; E.livreRumo = true; E.fim = () => { E.n.abrir = false; encerrar(true); }; gravar(E.o, { ligado: false });
  }
  function encerrar(noChao) {
    const E = EMB; if (!E) return; EMB = null; const v = E.view, c = v._camera; if (E.n.pose) gravar(E.o, patchPose(E.n)); E.n.th = 0; E.n.v = 0; E.n.vy = 0; hud(v);
    if (c && noChao) { const g = chaoDe(E.n, c.x, c.z, c.y - E.olho + 0.4); c.y = g + olhos(v); } v._gravityEnabled = E.grav !== false; if (v._vel) v._vel.x = v._vel.y = v._vel.z = 0; E.n.pose = E.n.pose && altura(E.n) > 0.06 ? E.n.pose : null;
  }
  function assumir(cmd) {
    const E = EMB; if (!E) return; cmd = cmd || E.meta.comandos[0]; if (!cmd) return; E.cmd = cmd; E.antes = E.p.slice(); E.fase = 'indo'; E.alvo = { p: cmd.p.slice(), olho: cmd.olho, h: cmd.yaw }; E.t = 0; E.de = { p: E.p.slice(), olho: E.olhoAt || E.olho, h: rumoLocal(E.view._camera.yaw, E.n.pose.yaw) }; E.depois = () => { E.fase = 'comando'; if (E.o.ligado === false || E.o.ligado == null) gravar(E.o, { ligado: true }); E.n.chao = chaoDe(E.n, E.n.pose.x, E.n.pose.z, E.n.pose.y); const F = FICHA[modelo(E.o)]; toast(F.balao ? '🎈 Balão: R alimenta o fogo (sobe) · F abre a válvula (desce) · W/A/S/D remam para onde você olha · C câmera · E larga' : '🎮 Comandos: W/S motor · A/D leme · R/F sobe/desce · ↑/↓ profundor · C câmera · E larga', 6000); };
  }
  function largar() { const E = EMB; if (!E) return; E.fase = 'dentro'; extCam = false; E.n.th = 0; if (E.mini) { gravar(E.o, { ligado: false }); encerrar(true); return; } const p = livrePerto(E.meta, E.cmd ? E.cmd.p : E.p); E.p = p; E.olhoAt = E.cmd ? E.cmd.olho : E.olho; gravar(E.o, Object.assign(patchPose(E.n), altura(E.n) < 0.06 ? { ligado: false } : {})); toast(altura(E.n) > 0.3 ? 'Comandos livres: a aeronave fica pairando.' : 'Comandos livres.', 2400); }
  function sentar(a) { const E = EMB; if (!E) return; E.antes = E.p.slice(); E.fase = 'indo'; E.alvo = { p: a.p.slice(), olho: a.olho, h: a.yaw }; E.t = 0; E.de = { p: E.p.slice(), olho: E.olhoAt || E.olho, h: rumoLocal(E.view._camera.yaw, E.n.pose.yaw) }; E.depois = () => { E.fase = 'sentado'; }; }
  function levantar() { const E = EMB; if (!E) return; E.fase = 'dentro'; E.p = livrePerto(E.meta, E.antes || E.p); }
  /** botão "Pilotar" do painel: já entra no posto de comando */
  function pilotar(o) { const v = V3(); if (EMB) { if (EMB.o === o && EMB.fase !== 'comando') assumir(EMB.meta.comandos[0]); return; } const E = entrar(o, v); if (!E) return; const c = E.meta.comandos[0]; E.p = c.p.slice(); v._camera.yaw = yawDe(c.yaw, E.n.pose.yaw); v._camera.pitch = 0; assumir(c); if (E.mini) extCam = true; }

  /* ═════════ ações da tecla E ═════════ */
  const dl = (a, b) => (Math.abs(a[1] - b[1]) > 0.9 ? 99 : Math.hypot(a[0] - b[0], a[2] - b[2]));
  function acoes(view) {
    const E = EMB; if (!E || E.view !== view) return null; if (E.fase === 'comando') return [{ rotulo: 'largar os comandos', executar: largar }]; if (E.fase === 'sentado') return [{ rotulo: 'levantar', executar: levantar }]; if (E.fase !== 'dentro') return [];
    const L = []; E.meta.comandos.forEach((c) => { const d = dl(E.p, c.p); if (d <= c.raio) L.push({ d: d - 0.6, rotulo: '🎮 ' + c.oque, executar: () => assumir(c) }); });
    let s = null, sd = 0.95; E.meta.assentos.forEach((a) => { const d = dl(E.p, a.p); if (d < sd) { sd = d; s = a; } }); if (s) L.push({ d: sd, rotulo: 'sentar', executar: () => sentar(s) });
    const dp = dl(E.p, E.meta.porta); if (dp < 1.5) L.push({ d: dp * 0.8, rotulo: altura(E.n) > 1.2 ? 'desembarcar (só com a aeronave pousada)' : '🚪 desembarcar', executar: desembarcar }); L.sort((a, b) => a.d - b.d); return L;
  }
  const rotEmb = (o) => '🎈 embarcar (' + ((META[modelo(o)] || {}).nome || 'dirigível') + ')';
  function distPorta(view, o) { const n = nave(o, true), T = view._engine.THREE; if (!n || !n.no) return 99; const c = view._camera, q = n.no.worldToLocal((distPorta._v || (distPorta._v = new T.Vector3())).set(c.x, c.y, c.z)), m = META[modelo(o)] || META.sd6_1901; return Math.min(Math.hypot(q.x - m.fora[0], q.z - m.fora[2]), Math.hypot(q.x - m.porta[0], q.z - m.porta[2])) * (n.esc || 1); }
  /** sem nada na mira: perto da porta de uma aeronave pousada também vale */
  function acaoSemMira(view) { if (EMB || !view._map) return null; for (const o of LISTA) if (o.estado363 !== 'queimado' && distPorta(view, o) < 2.6) return [{ rotulo: rotEmb(o), executar: () => embarcar(o, view) }]; return null; }

  /* ═════════ teclado e botões do painel ═════════ */
  const TECLAS = /^(Key[WASDRFCV]|Arrow(Up|Down|Left|Right)|Space|ShiftLeft|ShiftRight)$/;
  window.addEventListener('keydown', (e) => {
    if (!EMB || EMB.fase === 'saiu') return; const g = (e.target && e.target.tagName) || ''; if (/INPUT|TEXTAREA|SELECT/.test(g) || e.ctrlKey || e.altKey || e.metaKey) return; const k = e.code; if (!TECLAS.test(k)) return;
    if ((k === 'KeyC' || k === 'KeyV' || k === 'KeyR' || k === 'KeyF') && EMB.fase !== 'comando') return;
    e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation(); if (k === 'KeyC' && !e.repeat) { extCam = !extCam; return; } if (k === 'KeyV' && !e.repeat) { trocarVento(); return; } TEC[k] = true;
  }, true);
  window.addEventListener('keyup', (e) => { if (TEC[e.code]) { TEC[e.code] = false; if (EMB) e.stopPropagation(); } }, true); window.addEventListener('blur', () => { Object.keys(TEC).forEach((k) => { TEC[k] = false; }); });
  function trocarVento() { const o = EMB && EMB.o; if (!o || !FICHA[modelo(o)].balao) return; gravar(o, { semVento377: !o.semVento377 }); toast(o.semVento377 ? 'Vento desligado: o balão só vai para onde os remos o levam.' : 'Vento ligado: cada altura tem um rumo.'); }

  /* ═════════ voo ═════════ */
  function voar(E, dt) {
    const n = E.n, o = E.o, p = n.pose, F = FICHA[modelo(o)] || FICHA.sd6_1901, cmd = E.fase === 'comando', k = cmd ? TEC : {}, fur = o.estado363 === 'furado' || o.estado363 === 'fogo', J = (cmd && E.view._joystick) || {}, jx = J.active ? J.dx : 0, jy = J.active ? J.dy : 0, esc = n.esc || 1;
    if ((n.tc = (n.tc || 0) + dt) > 0.12) { n.tc = 0; n.chao = chaoDe(n, p.x, p.z, p.y); } const chao = p.y <= n.chao + 0.03; E.mx = 0; E.mz = 0;
    if (F.balao) {
      /* fogo e válvula mudam a temperatura do ar; acima de ~72 °C o empuxo passa do peso. Sem teclas, a equipe mantém a altura */
      const sob = cmd && (k.KeyR || k.Space), des = cmd && (k.KeyF || k.ShiftLeft || k.ShiftRight); n.fogo += ((sob ? 1 : 0) - n.fogo) * Math.min(1, dt * 3); if (sob) n.calor = Math.min(1, n.calor + dt * 0.22); else if (des) n.calor = Math.max(0, n.calor - dt * 0.28); else n.calor += (0.5 - n.calor) * Math.min(1, dt * 0.9);
      const alvo = (n.calor - 0.5) * 2 * F.vz - (fur ? 1.8 : 0); n.vy += (alvo - n.vy) * Math.min(1, dt * 0.9);
      const fr = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0) - jy, la = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0) + jx, y = E.view._camera.yaw, m = Math.hypot(fr, la) || 1, q = Math.max(1, m), fx = -Math.sin(y), fz = Math.cos(y); E.mx = la / q; E.mz = fr / q;
      const V = chao || o.semVento377 ? { v: 0, r: 0 } : vento(p.y - n.chao), ax = chao ? 0 : (fx * fr - fz * la) / q * F.vmax + Math.sin(V.r) * V.v, az = chao ? 0 : (fz * fr + fx * la) / q * F.vmax - Math.cos(V.r) * V.v; n.vx = (n.vx || 0) + (ax - (n.vx || 0)) * Math.min(1, dt * 0.7); n.vzz = (n.vzz || 0) + (az - (n.vzz || 0)) * Math.min(1, dt * 0.7); p.x += n.vx * dt; p.z += n.vzz * dt; n.v = Math.hypot(n.vx, n.vzz); n.vento = V; n.pitch = 0;
    } else {
      if (cmd) { if (k.KeyW || jy < -0.3) n.th = Math.min(1, n.th + dt * 0.5); if (k.KeyS || jy > 0.3) n.th = Math.max(-0.4, n.th - dt * 0.5); if (Math.abs(n.th) < 0.02 && !k.KeyW && !k.KeyS && !J.active) n.th = 0; } else n.th += (0 - n.th) * Math.min(1, dt * 0.8);
      const al = cl((k.KeyA || k.ArrowLeft ? 1 : 0) - (k.KeyD || k.ArrowRight ? 1 : 0) - jx, -1, 1); n.leme += cl(al - n.leme, -dt * 1.6, dt * 1.6); const ap = (k.ArrowDown ? 1 : 0) - (k.ArrowUp ? 1 : 0); n.prof += cl(ap - n.prof, -dt * 1.4, dt * 1.4);
      const drag = F.a * n.v * Math.abs(n.v) / (F.vmax * F.vmax); n.v += (F.a * n.th - drag - n.v * (chao ? 0.25 : 0.02) - (cmd ? 0 : n.v * 0.25)) * dt; if (!cmd && Math.abs(n.v) < 0.03) n.v = 0;
      const fluxo = Math.abs(n.v) + Math.abs(n.th) * Math.max(1.5, F.vmax * 0.35); n.giro = n.leme * F.giro * cl(fluxo / Math.max(1, F.vmax * 0.6), 0, 1.4) * (n.v < -0.2 ? -1 : 1) + (F.vetor && lig(o) ? n.leme * 0.09 : 0); p.yaw += n.giro * dt;
      const sob = (k.KeyR || k.Space ? 1 : 0) - (k.KeyF || k.ShiftLeft || k.ShiftRight ? 1 : 0); if (F.vetor) n.vet += cl((sob > 0 ? 1.45 : sob < 0 ? 2.05 : 0) - n.vet, -dt * 1.1, dt * 1.1);
      const pa = chao && n.v < F.vmax * 0.15 ? 0 : F.prof * n.prof * cl(Math.abs(n.v) / (F.vmax * 0.35), 0, 1) + (E.meta === META.sd6_1901 ? 0.06 * n.prof : 0); n.pitch += (pa - n.pitch) * Math.min(1, dt * 0.8);
      n.vy += ((sob * F.vz + n.v * Math.sin(n.pitch) * 0.9 - (fur ? 1.8 : 0)) - n.vy) * Math.min(1, dt * 1.1); p.x += -Math.sin(p.yaw) * n.v * dt * Math.cos(n.pitch); p.z += -Math.cos(p.yaw) * n.v * dt * Math.cos(n.pitch);
    }
    p.y += n.vy * dt; if (p.y <= n.chao) { if (n.vy < -3.6 && !fur && !o.semDestr363 && window.Dirigiveis363G) Dirigiveis363G.furar(o, 'Batida forte no chão'); p.y = n.chao; if (n.vy < 0) n.vy = 0; if (n.pitch > 0.02 || n.pitch < -0.02) n.pitch *= 0.9; }
    if ((n.ts = (n.ts || 0) + dt) > 0.5) { n.ts = 0; Object.assign(o, patchPose(n)); }   /* o mapa em memória acompanha (colisões, 2D, streaming); o banco só é gravado ao largar os comandos */
    void esc; aplicarPose(n);
  }
  const lig = (o) => o.ligado !== false;

  /* ═════════ quadro do embarcado: chamado por View3D._update no lugar do andar normal ═════════ */
  const suave = (t) => t * t * (3 - 2 * t);
  /* o app limita o passo a 0,05 s: num computador que desenha a 5 quadros por segundo tudo andaria quatro vezes mais devagar. Aqui o tempo é o do
     relógio (até 0,25 s por quadro), partido em passos curtos para ninguém atravessar parede */
  let relogio = 0;
  function quadroEmbarcado(view, dt) {
    const ag = performance.now(), real = Math.min(0.25, (ag - relogio) / 1000); relogio = ag; if (!(dt >= 0.049)) return passo(view, dt);
    const t = Math.max(dt, real), k = Math.max(1, Math.ceil(t / 0.05 - 0.01)); let r = false; for (let i = 0; i < k; i++) r = passo(view, t / k); return r;
  }
  function passo(view, dt) {
    const E = EMB; if (!E) return false; if (E.view !== view || E.eng !== view._engine) { EMB = null; return false; } const T = E.eng.THREE, c = view._camera, n = nave(E.o, true); if (!n || !n.r) return true; if (n !== E.n) E.n = n; if (!n.pose) iniciarPose(n);
    dt = Math.min(0.1, Math.max(0, dt || 0.016)); voar(E, dt); const ry = n.pose.yaw; c.yaw -= ry - E.ryAnt; E.ryAnt = ry; let olho = E.olho / n.esc;
    if (E.fase === 'andando') andarRota(E, dt, c, ry); else if (E.fase === 'indo') { E.t = Math.min(1, E.t + dt / 0.8); const s = suave(E.t), a = E.de, b = E.alvo; E.p = [0, 1, 2].map((i) => a.p[i] + (b.p[i] - a.p[i]) * s); olho = a.olho + (b.olho - a.olho) * s; let dh = b.h - a.h; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); c.yaw = yawDe(a.h + dh * s, ry); c.pitch *= 1 - Math.min(1, dt * 3); E.olhoAt = olho; if (E.t >= 1) { E.depois(); } }
    else if (E.fase === 'dentro') { E.olhoAt = (E.olhoAt || E.olho) + (E.olho - (E.olhoAt || E.olho)) * Math.min(1, dt * 6); olho = E.olhoAt; andar(E, dt, c, ry, view); } else olho = E.olhoAt = E.alvo ? E.alvo.olho : E.olho;
    if (view._vel) { view._vel.x = view._vel.y = view._vel.z = 0; }
    if (E.fase === 'comando' && extCam) { const q = E.no377 || (E.no377 = new T.Box3()); if (!E.raioCam) { const m = window.Aeronaves360 && Aeronaves360.MODELOS.dirigivel[modelo(E.o)]; E.raioCam = Math.max(9, (m ? Math.max(m.d * 0.72, m.h * 1.2) : 30) * n.esc); E.meioY = (m ? m.h * 0.5 : 5) * n.esc; } void q; const d = E.raioCam, cp = Math.cos(c.pitch), x = n.pose.x + Math.sin(c.yaw) * cp * d, z = n.pose.z - Math.cos(c.yaw) * cp * d; c.x = x; c.z = z; c.y = Math.max(n.chao + 1, n.pose.y + E.meioY + Math.sin(c.pitch) * d); }
    else { const w = n.no.localToWorld(new T.Vector3(E.p[0], E.p[1] + olho, E.p[2])); c.x = w.x; c.y = w.y; c.z = w.z; }
    hud(view); return true;
  }
  /** percorre o caminho de embarque/desembarque; espera a porta abrir antes de passar por ela */
  function andarRota(E, dt, c, ry) {
    const R = E.rota, chegando = E.n.porta > 0.85 && E.n.escada > 0.85, rest = R.length - 1 - E.seg, longe = E.seg === 0 && R.length > 2 ? Math.hypot(R[1][0] - R[0][0], R[1][2] - R[0][2]) : 0; if (!chegando && rest <= E.meta.caminho.length - 1 && !(E.livreRumo === 'saindo')) { E.vel = 0; E.p = R[E.seg].slice(); return; }
    E.vel += (Math.max(1.5, longe / 3.2) - E.vel) * Math.min(1, dt * 3); let d = E.vel * dt / Math.max(0.3, E.n.esc);
    while (E.seg < R.length - 1) { const a = R[E.seg], b = R[E.seg + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1e-6; if (E.f * L + d >= L) { d -= L - E.f * L; E.seg++; E.f = 0; continue; } E.f += d / L; E.p = [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * E.f); if (Math.hypot(b[0] - a[0], b[2] - a[2]) > 0.05) { const h = Math.atan2(b[0] - a[0], -(b[2] - a[2])); let dh = yawDe(h, ry) - c.yaw; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); c.yaw += dh * Math.min(1, dt * 3.2); c.pitch += (0.05 - c.pitch) * Math.min(1, dt * 2); } return; }
    E.p = R[R.length - 1].slice(); const f = E.fim; E.fim = null; if (f) f();
  }
  function andar(E, dt, c, ry, view) {
    const J = view._joystick || {}, fr = (TEC.KeyW || TEC.ArrowUp ? 1 : 0) - (TEC.KeyS || TEC.ArrowDown ? 1 : 0) - (J.active ? J.dy : 0), la = (TEC.KeyD || TEC.ArrowRight ? 1 : 0) - (TEC.KeyA || TEC.ArrowLeft ? 1 : 0) + (J.active ? J.dx : 0), m = Math.hypot(fr, la); if (m < 0.05) return;
    const h = rumoLocal(c.yaw, ry), v = (TEC.ShiftLeft || TEC.ShiftRight ? 2.7 : 1.6) / E.n.esc * dt / Math.max(1, m), dx = (Math.sin(h) * fr + Math.cos(h) * la) * v, dz = (-Math.cos(h) * fr + Math.sin(h) * la) * v, M = E.meta, p = E.p; let y = pisoEm(M, p[0] + dx, p[2] + dz, p[1]);
    if (y != null) { p[0] += dx; p[2] += dz; } else { const y1 = pisoEm(M, p[0] + dx, p[2], p[1]); if (y1 != null) { p[0] += dx; y = y1; } const y2 = pisoEm(M, p[0], p[2] + dz, p[1]); if (y2 != null) { p[2] += dz; y = y2; } } if (y != null) p[1] += (y - p[1]) * Math.min(1, dt * 14);
  }

  /* ═════════ painel de voo (com botões de segurar para o celular) ═════════ */
  let hudVivo = null; const num = (v, d) => v.toFixed(d).replace('.', ',');
  function hud(view) {
    const w = view._container || document.body; let h = w.querySelector('.dirig377'); const E = EMB; if (!E || E.fase !== 'comando') { if (h) h.remove(); hudVivo = null; return; } const F = FICHA[modelo(E.o)], n = E.n;
    if (!h || hudVivo !== h) {
      if (h) h.remove(); h = document.createElement('div'); h.className = 'dirig377'; h.style.cssText = 'position:absolute;left:58px;bottom:58px;z-index:30;padding:10px 12px;border-radius:12px;background:rgba(10,14,20,.86);color:#e5e7eb;font:12.5px/1.45 system-ui,sans-serif;width:264px;max-width:calc(100vw - 68px);box-sizing:border-box;user-select:none;-webkit-user-select:none'; const b = (k, r, t) => '<button type="button" data-k="' + k + '" title="' + t + '" style="flex:1 1 0;min-width:0;min-height:38px;border:1px solid #475569;border-radius:8px;background:#1e293b;color:#f1f5f9;font:600 12px system-ui,sans-serif;touch-action:none;cursor:pointer;padding:2px 4px">' + r + '</button>';
      h.innerHTML = '<b>' + (F.balao ? '🎈 ' : '🚢 ') + String(E.o.nome || E.meta.nome).replace(/[<>&]/g, '') + '</b><div data-i style="margin:2px 0 6px"></div><div style="display:flex;gap:4px;margin-bottom:4px">' + (F.balao ? b('KeyW', '▲ remar', 'Remar para onde você olha (W)') + b('KeyS', '▼ ré', 'Remar para trás (S)') + b('KeyA', '◀', 'Remar para a esquerda (A)') + b('KeyD', '▶', 'Remar para a direita (D)') : b('KeyW', '＋ motor', 'Mais motor (W)') + b('KeyS', '－ motor', 'Menos motor ou ré (S)') + b('KeyA', '◀ leme', 'Virar à esquerda (A)') + b('KeyD', 'leme ▶', 'Virar à direita (D)')) + '</div><div style="display:flex;gap:4px">' + b('KeyR', F.balao ? '🔥 fogo' : '⬆ subir', F.balao ? 'Alimentar o fogo (R)' : 'Soltar lastro: sobe (R)') + b('KeyF', F.balao ? '💨 válvula' : '⬇ descer', F.balao ? 'Abrir a válvula (F)' : 'Soltar gás: desce (F)') + (F.balao ? b('vento', 'vento', 'Ligar ou desligar o vento (V)') : F.prof ? b('ArrowDown', 'nariz ⤴', 'Profundor: nariz para cima (↓)') + b('ArrowUp', 'nariz ⤵', 'Profundor: nariz para baixo (↑)') : '') + b('camera', '📷', 'Câmera de fora ou de dentro (C)') + '</div>';
      h.querySelectorAll('[data-k]').forEach((q) => { const k = q.dataset.k; q.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (k === 'camera') { extCam = !extCam; return; } if (k === 'vento') { trocarVento(); return; } TEC[k] = true; q.style.background = '#2563eb'; try { q.setPointerCapture(e.pointerId); } catch (x) { /* ignora */ } }); const s = () => { if (k !== 'camera' && k !== 'vento') TEC[k] = false; q.style.background = '#1e293b'; }; ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((ev) => q.addEventListener(ev, s)); q.addEventListener('contextmenu', (e) => e.preventDefault()); }); w.appendChild(h); hudVivo = h;
    }
    const agora = performance.now(); if (agora - (h._t || 0) < 120) return; h._t = agora; const alt = altura(n), i = h.querySelector('[data-i]'), al = E.o.estado363 ? '<br><span style="color:#fca5a5">' + ({ furado: 'Balão furado: descendo', fogo: 'Pegando fogo!' })[E.o.estado363] + '</span>' : '';
    if (F.balao) { const V = n.vento || { v: 0, r: 0 }, rosa = ['N', 'NE', 'L', 'SE', 'S', 'SO', 'O', 'NO'][Math.round(((V.r / TAU % 1) + 1) % 1 * 8) % 8]; i.innerHTML = 'Altitude <b>' + num(alt, 1) + ' m</b> · ' + (n.vy > 0.05 ? 'subindo' : n.vy < -0.05 ? 'descendo' : 'parado') + ' ' + num(Math.abs(n.vy), 1) + ' m/s<br>Ar quente <b>' + Math.round(20 + n.calor * 104) + ' °C</b> · Velocidade <b>' + num(n.v * 3.6, 1) + ' km/h</b><br>Vento nesta altura: ' + (E.o.semVento377 ? 'desligado' : alt < 0.1 ? 'pousado' : num(V.v * 3.6, 1) + ' km/h para ' + rosa) + al; }
    else { const pr = Math.round(((n.pose.yaw * -180 / PI) % 360 + 360) % 360); i.innerHTML = 'Velocidade <b>' + num(Math.abs(n.v) * 3.6, 1) + ' km/h</b> · Altitude <b>' + num(alt, 1) + ' m</b><br>Motor <b>' + Math.round(n.th * 100) + '%</b> · Leme ' + Math.round(-n.leme * 100) + '% · Proa ' + pr + '°' + (F.prof ? '<br>Profundor ' + Math.round(n.prof * 100) + '%' + (F.vetor ? ' · Hélices a ' + Math.round(n.vet * 180 / PI) + '°' : '') : '') + al; }
  }

  /* ═════════ laço, tecla E e painel ═════════ */
  let LISTA = [], tl = 0, engAnt = null;
  function quadro(dt, view) {
    const eng = view && view._engine, T = eng && eng.THREE; if (!T || !view._map || !view._camera) return; if (window.Desempenho && Desempenho.semTipo && Desempenho.semTipo(view._map, 'dirigivel')) return; if (eng !== engAnt) { engAnt = eng; NAVES.clear(); if (EMB && EMB.eng !== eng) EMB = null; tl = 0; }
    const t = performance.now(); if (t - tl > 600) { tl = t; LISTA = (view._map.objects || []).filter((o) => o.tipo === 'dirigivel'); NAVES.forEach((n, id) => { if (!LISTA.some((o) => o.id === id)) NAVES.delete(id); }); }
    const c = view._camera; for (const o of LISTA) { const n = nave(o, true); if (!n || !n.r || !n.r.visible) continue; if (Math.hypot(n.r.position.x - c.x, n.r.position.z - c.z) > 600 && !(EMB && EMB.o === o)) continue; if (n.pose && !(EMB && EMB.n === n) && Math.abs((+o.x || 0) + n.off.x - n.pose.x) + Math.abs((+o.y || 0) + n.off.z - n.pose.z) > 0.05) n.pose = null; if (!n.esc) n.esc = escDe(n, T).y; animar(n, dt, view, T); }
  }
  (function instalar(k) {
    const E = window.EnvironmentTimeSystem, I = window.Interacao; if (!E || !E.porQuadro || !I || !I.registrar) { if (k < 200) setTimeout(() => instalar(k + 1), 200); return; } if (instalar.ok) return; instalar.ok = true;
    E.porQuadro.push((dt, view) => { try { quadro(dt, view || V3()); } catch (e) { if (!quadro.avisou) { quadro.avisou = true; console.warn('[377ª] dirigíveis', e); } } });
    I.registrar({ id: 'dirigivel377', prioridade: 40, alvo(m, view) { const o = m.obj; if (!o || o.tipo !== 'dirigivel' || EMB || o.estado363 === 'queimado') return null; const d = distPorta(view, o); return { rotulo: rotEmb(o) + (d > 6 ? ' — a porta fica a ' + Math.round(d) + ' m' : ''), unica377: d < 3, executar: () => embarcar(o, view) }; } });
  })(0);
  window.Dirigiveis377 = { _quadro: quadro, META, FICHA, NAVES, nave, embarcar, desembarcar, pilotar, largar, assumir, sentar, levantar, acoes, acaoSemMira, quadroEmbarcado, pisoEm, vento, altura, TEC, get emb() { return EMB; }, get externa() { return extCam; }, set externa(v) { extCam = !!v; }, emVoo: (o) => !!(EMB && EMB.o === o) };
})();
