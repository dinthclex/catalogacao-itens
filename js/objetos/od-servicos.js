/* =====================================================================================================================
 * [201ª] EMPRESA DE SERVIÇOS URBANOS + ROBÔS DE MANUTENÇÃO (prompt 5, item 4) — tipo 'empresa-servicos' (ServiceHub).
 *
 * • A empresa (galpão com docas de recarga, pátio, placa) abriga N robôs (obj.servicos.robos, 1–6). Os robôs são do runtime (não viram
 *   objetos do mapa) e saem da doca para atender CHAMADOS de uma TaskQueue da empresa:
 *     - recolher lixo: lixeira com obj.lixo ≥ 80 % (as lixeiras do mapa enchem devagar com o tempo; o robô esvazia e grava 0 %);
 *     - consertar poste: poste com vidros quebrados/retirados ou desligado (o robô troca os vidros e religa);
 *     - desentupir ralo: poço de visita da rede de esgoto urbano (200ª) marcado como entupido (poça no tampão; o robô limpa).
 *   Prioridade: poste > ralo > lixo; empata pela distância. O robô livre com bateria ≥ 35 % pega o chamado mais prioritário.
 * • NAVEGAÇÃO: grafo das CALÇADAS montado sobre o grafo viário (ODTransito): cada rua/avenida tem 2 calçadas; nas esquinas as pontas
 *   próximas se ligam (dobrar a esquina) e as pontas do outro lado da rua se ligam por uma TRAVESSIA, que só é feita com o boneco verde
 *   (carros do eixo atravessado no vermelho). Caminho por Dijkstra; o último trecho vai reto da calçada até o alvo.
 * • BATERIA: 0,12 % por metro + 2 % por serviço; terminou o serviço com < 30 % (ou fila vazia) → volta para a doca e recarrega 1,5 %/s.
 * • Os carros autônomos param para os robôs como param para pedestres (ODServicos.obstaculos()).
 * • HIBERNAÇÃO: a mais de 500 m da câmera a empresa congela (robôs parados, lixeiras não enchem).
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const OD = window.ObjDet, TAU = Math.PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const mapa = () => (window.View3D && View3D._map) || null;
  const SWD = { rua: 3, avenida: 3.5 };
  const toast = (t) => { if (window.Utils && Utils.toast) Utils.toast(t, { duration: 2200 }); };

  // ─────────────────────────── grafo das calçadas ───────────────────────────
  let GC = null;
  function grafoCalcadas() {
    const Gr = window.ODTransito && ODTransito.grafo(); if (!Gr) return null; if (GC && GC.base === Gr) return GC;
    const nos = [], arestas = [], viz = [];
    const novo = (x, z, info) => { nos.push(Object.assign({ x, z }, info)); viz.push([]); return nos.length - 1; };
    const liga = (a, b, extra) => { const L = Math.hypot(nos[a].x - nos[b].x, nos[a].z - nos[b].z), e = Object.assign({ a, b, L }, extra || {}); arestas.push(e); viz[a].push({ j: b, e }); viz[b].push({ j: a, e }); };
    Gr.segs.forEach((s) => [-1, 1].forEach((lado) => {
      const off = lado * (s.D / 2 - Math.min(SWD[s.tipo] || 3, s.D * 0.3) / 2), pA = { x: s.A.x + s.n.x * off, z: s.A.z + s.n.z * off }, pB = { x: s.B.x + s.n.x * off, z: s.B.z + s.n.z * off };
      const a = novo(pA.x, pA.z, { s, lado, ponta: 'A' }), b = novo(pB.x, pB.z, { s, lado, ponta: 'B' }); liga(a, b, { calcada: true, s, off });
    }));
    Gr.cruz.forEach((C) => {
      const pontas = nos.map((n, i) => i).filter((i) => { const f = nos[i].s.fim[nos[i].ponta]; return f && f.C === C; });
      for (let x = 0; x < pontas.length; x++) for (let y = x + 1; y < pontas.length; y++) {
        const i = pontas[x], j = pontas[y], ni = nos[i], nj = nos[j], fi = ni.s.fim[ni.ponta], fj = nj.s.fim[nj.ponta], d = Math.hypot(ni.x - nj.x, ni.z - nj.z);
        if (ni.s === nj.s) continue;
        if (d < Math.min(C.W, C.D) * 0.55) liga(i, j, { esquina: true });   /* mesma esquina: dobra sem atravessar */
        else if (fi.eixo === fj.eixo && fi.lado === -fj.lado) { const lat = (n) => ((n.x - C.c.x) * (fi.eixo === 'x' ? C.ez.x : C.ex.x) + (n.z - C.c.z) * (fi.eixo === 'x' ? C.ez.z : C.ex.z)); if (Math.sign(lat(ni)) === Math.sign(lat(nj))) liga(i, j, { travessia: { C, eixoCarros: fi.eixo === 'x' ? 'z' : 'x' } }); }
      }
    });
    (Gr.emendas || []).forEach((C) => {   /* [379ª] ruas em sequência: a calçada de cada lado continua na rua seguinte */
      const [a, b] = C.segs, P = (q) => nos.map((n, i) => i).filter((i) => nos[i].s === q.s && nos[i].ponta === q.ponta); if (!b) return;
      P(a).forEach((i) => { const L = P(b).sort((x, y) => Math.hypot(nos[x].x - nos[i].x, nos[x].z - nos[i].z) - Math.hypot(nos[y].x - nos[i].x, nos[y].z - nos[i].z)); if (L.length) liga(i, L[0], { esquina: true }); });
    });
    GC = { base: Gr, nos, arestas, viz }; return GC;
  }
  /** Ponto mais próximo numa calçada: { e (aresta), t (0–1), x, z, d }. */
  function naCalcada(Gc, x, z) { let b = null; Gc.arestas.forEach((e) => { if (!e.calcada) return; const A = Gc.nos[e.a], B = Gc.nos[e.b], dx = B.x - A.x, dz = B.z - A.z, l2 = dx * dx + dz * dz || 1, t = cl(((x - A.x) * dx + (z - A.z) * dz) / l2, 0, 1), px = A.x + dx * t, pz = A.z + dz * t, d = Math.hypot(x - px, z - pz); if (!b || d < b.d) b = { e, t, x: px, z: pz, d }; }); return b; }
  /** Caminho (lista de pernas) da posição (x0,z0) até (x1,z1) pelas calçadas. Cada perna: { pts: polilinha, travessia? }. */
  function rota(Gc, x0, z0, x1, z1) {
    const s = naCalcada(Gc, x0, z0), t = naCalcada(Gc, x1, z1); if (!s || !t) return [{ pts: [{ x: x0, z: z0 }, { x: x1, z: z1 }] }];
    const n = Gc.nos.length, S = n, Tt = n + 1, dist = new Array(n + 2).fill(Infinity), pai = new Array(n + 2).fill(-1), via = new Array(n + 2).fill(null), feito = new Array(n + 2).fill(false);
    const vizDe = (u) => { if (u === S) return [{ j: s.e.a, e: { L: s.e.L * s.t } }, { j: s.e.b, e: { L: s.e.L * (1 - s.t) } }].concat(s.e === t.e ? [{ j: Tt, e: { L: Math.abs(s.t - t.t) * s.e.L } }] : []); const out = (Gc.viz[u] || []).map((v) => ({ j: v.j, e: v.e })); if (u === t.e.a) out.push({ j: Tt, e: { L: t.e.L * t.t } }); if (u === t.e.b) out.push({ j: Tt, e: { L: t.e.L * (1 - t.t) } }); return out; };
    const pos = (u) => (u === S ? s : u === Tt ? t : Gc.nos[u]);
    dist[S] = 0;
    for (let it = 0; it < n + 2; it++) { let u = -1; for (let i = 0; i < n + 2; i++) if (!feito[i] && (u < 0 || dist[i] < dist[u])) u = i; if (u < 0 || dist[u] === Infinity || u === Tt) break; feito[u] = true; vizDe(u).forEach(({ j, e }) => { const c = dist[u] + e.L + (e.travessia ? 6 : 0); if (c < dist[j]) { dist[j] = c; pai[j] = u; via[j] = e; } }); }
    if (dist[Tt] === Infinity) return [{ pts: [{ x: x0, z: z0 }, { x: x1, z: z1 }] }];
    const seq = []; for (let u = Tt; u >= 0; u = pai[u]) { seq.unshift({ u, e: via[u] }); if (u === S) break; }
    const pernas = [{ pts: [{ x: x0, z: z0 }, { x: s.x, z: s.z }] }];
    for (let k = 1; k < seq.length; k++) { const a = pos(seq[k - 1].u), b = pos(seq[k].u), e = seq[k].e; pernas.push(Object.assign({ pts: [{ x: a.x, z: a.z }, { x: b.x, z: b.z }] }, e && e.travessia ? { travessia: e.travessia } : {})); }
    pernas.push({ pts: [{ x: t.x, z: t.z }, { x: x1, z: z1 }] });
    return pernas.filter((p) => Math.hypot(p.pts[1].x - p.pts[0].x, p.pts[1].z - p.pts[0].z) > 0.05);
  }

  // ─────────────────────────── robô (malha) ───────────────────────────
  function malhaRobo(T, K) {
    const P = new OD.Pecas(T, K), laranja = K.pintado(0xf97316), cinza = K.pintado(0x374151);
    P.caixa(0.8, 0.5, 0.62, 0, 0.45, 0, laranja, { r: 0.08 }); P.caixa(0.5, 0.45, 0.5, -0.05, 0.92, 0, K.pintado(0xe5e7eb), { r: 0.06 });
    [-1, 1].forEach((sx) => [-1, 1].forEach((sz) => P.cil(0.14, 0.14, 0.09, sx * 0.28, 0.14, sz * 0.33, K.borracha(), { rx: Math.PI / 2, seg: 14 })));
    P.caixa(0.04, 0.16, 0.36, 0.23, 1.0, 0, K.tela(0x0b1220)); P.caixa(0.36, 0.06, 0.66, 0, 0.72, 0, cinza);
    const luz = P.sub(-0.05, 1.2, 0, { parte: 'luz_robo' }, (Q) => Q.cil(0.07, 0.07, 0.12, 0, 0, 0, Q.K.emissor(0x22c55e, 1.4), { seg: 10 }));
    const braco = P.sub(0.3, 0.85, 0, { parte: 'braco_robo' }, (Q) => { Q.caixa(0.06, 0.06, 0.5, 0.0, 0, 0.25, Q.K.metal(0x9aa0a6)); Q.caixa(0.1, 0.12, 0.08, 0, 0, 0.52, Q.K.pintado(0x111827)); });
    const g = new T.Group(); P.finalizar(g); luz.traverse((m) => { if (m.isMesh) { m.material = m.material.clone(); m.material.userData = {}; } }); g.userData = { luz, braco, parte: 'robo_servico' }; return g;
  }
  const corLuz = (r, hex) => r.g.userData.luz.traverse((m) => { if (m.isMesh) { m.material.color.setHex(hex); m.material.emissive.setHex(hex); } });

  // ─────────────────────────── chamados ───────────────────────────
  const PRIOR = { ticket: 4, poste: 3, ralo: 2, lixo: 1 }, ROT = { ticket: '🎫 atender chamado', poste: '💡 consertar poste', ralo: '🕳️ desentupir ralo', lixo: '🗑️ recolher lixo' }, TXT = { ticket: 'atender chamado', poste: 'consertar poste', ralo: 'desentupir ralo', lixo: 'recolher lixo' };
  function chamados(H, m) {
    const out = [];
    (window.Desempenho && Desempenho.doTipo ? Desempenho.doTipo(m, 'lixeira', 'poste') : (m.objects || [])).forEach((o) => {
      if (o.tipo === 'lixeira' && (+o.lixo || 0) >= 80) out.push({ tipo: 'lixo', id: o.id, x: o.x, z: o.y, o });
      if (o.tipo === 'poste' && (o.vidros === 'quebrado' || o.vidros === 'sem' || o.ligado === false || o.tombado)) out.push({ tipo: 'poste', id: o.id, x: o.x, z: o.y, o });
    });
    /* [230ª] ouvinte dos erros da maquete: chamados abertos no help desk (cabo de rede acima de 100 m = atenuação por comprimento, impressora
       atolada, disjuntor desarmado, rede de proteção rompida…) viram tickets PRIORITÁRIOS — o robô vai até o objeto, conserta e o chamado fecha */
    const TE = window.TroubleshootingEngine; if (TE && TE.abertos) { try { TE.abertos(m).forEach((c) => {
      let alvo = (m.objects || []).find((x) => x.id === c.alvoId);
      if (!alvo || !Number.isFinite(+alvo.x)) return; if (Math.hypot(alvo.x - H.obj.x, alvo.y - H.obj.y) > ((H.obj.departamento && +H.obj.departamento.raio) || 500)) return;
      out.push({ tipo: 'ticket', id: 'ch' + c.id, x: +alvo.x, z: +alvo.y, ch: c });
    }); } catch (e) { /* ignora */ } }
    H.entupidos.forEach((k) => { const r = window.ODEsgotoUrbano && ODEsgotoUrbano.rt, n = r && r.rede.nos[k]; if (n) out.push({ tipo: 'ralo', id: 'pv' + k, x: n.x, z: n.z, pv: k }); });
    return out.filter((c) => !H.robos.some((r) => r.tarefa && r.tarefa.id === c.id));
  }
  function concluir(H, r) {
    const c = r.tarefa; if (!c) return; const m = mapa(); H.feitos++;
    if (c.tipo === 'lixo' && c.o) { c.o.lixo = 0; if (window.InfraTipos && InfraTipos.salvar) InfraTipos.salvar(m, { simulacao: true }); }   /* lixeira esvaziada (gravação silenciosa da simulação) */
    if (c.tipo === 'poste' && c.o && window.InfraTipos) { InfraTipos.gravar(c.o.id, 'servico', { ultimo: Date.now() }, { refazer: false }); c.o.vidros = 'inteiro'; c.o.ligado = true; InfraTipos.refazer && InfraTipos.refazer(c.o.id); InfraTipos.salvar && InfraTipos.salvar(m); }
    if (c.tipo === 'ralo') { H.entupidos.delete(c.pv); poca(H); }
    if (c.tipo === 'poste' && c.o && c.o.tombado && window.InfraTipos) { delete c.o.tombado; InfraTipos.refazer && InfraTipos.refazer(c.o.id); }
    if (c.tipo === 'ticket' && c.ch && window.TroubleshootingEngine) {   /* [230ª] conserto feito pela equipe da empresa (não é terceirizado): o help desk confere e fecha */
      const TE = TroubleshootingEngine, T = TE.TIPOS[c.ch.tipo]; try { if (T && T.corrigir) T.corrigir(m, c.ch); } catch (e) { console.warn('[Serviços] chamado', e); }
      c.ch.equipe = 'Serviços urbanos'; try { TE.verificar(); } catch (e) { /* ignora */ }
    }
    r.bateria = Math.max(0, r.bateria - 2); H.log.unshift(new Date().toLocaleTimeString('pt-BR') + ' · robô ' + r.id + ' ' + TXT[c.tipo] + (c.ch ? ' ' + c.ch.id + ' (' + c.ch.titulo + ')' : '') + ' — ok'); H.log.length = Math.min(H.log.length, 8);
    toast('🤖 Robô ' + r.id + ': ' + TXT[c.tipo] + ' — concluído');
  }
  /* poças nos tampões entupidos */
  function poca(H) {
    if (H.pocas) { H.pocas.parent && H.pocas.parent.remove(H.pocas); H.pocas.traverse((x) => x.geometry && x.geometry.dispose()); H.pocas = null; }
    const r = window.ODEsgotoUrbano && ODEsgotoUrbano.rt; if (!r || !H.entupidos.size) return; const T = H.eng.THREE, K = OD.kit(H.eng, false, 0), P = new OD.Pecas(T, K);
    H.entupidos.forEach((k) => { const n = r.rede.nos[k]; if (!n) return; P.cil(1.6, 1.6, 0.01, n.x, 0.05, n.z, K.vidro(0x5b4a2a, 0.65), { seg: 20 }); P.cil(0.2, 0.25, 0.7, n.x + 1.2, 0.35, n.z + 0.6, K.pintado(0xff6a13), { seg: 10 }); });
    const g = new T.Group(); P.finalizar(g); H.eng.scene.add(g); H.pocas = g;
  }

  // ─────────────────────────── runtime da empresa ───────────────────────────
  const _hubs = new Map();
  const cfgDe = (o) => Object.assign({ robos: 3 }, o.servicos || {});
  function depoisHub(g, c) {
    const antigo = _hubs.get(c.obj.id); if (antigo) descartar(antigo); if (c.wf) return;
    const T = c.T, K = OD.kit(c.engine, false, 0), n = cl(Math.round(+cfgDe(c.obj).robos || 3), 1, 6), a = c.obj.angulo || 0, cs = Math.cos(a), sn = Math.sin(a);
    const mundo = (lx, lz) => ({ x: c.obj.x + lx * cs - lz * sn, z: c.obj.y + lx * sn + lz * cs });
    const H = { obj: c.obj, g, eng: c.engine, robos: [], entupidos: new Set(), feitos: 0, log: [], acc: 0, porta: mundo(0, c.D / 2 + 1.5) };
    for (let i = 0; i < n; i++) { const doca = mundo(-c.W / 2 + 3 + i * 2.2, c.D / 2 - 2.5), m = malhaRobo(T, K); m.position.set(doca.x, 0, doca.z); m.rotation.y = -(a + Math.PI / 2); c.engine.scene.add(m); H.robos.push({ id: i + 1, g: m, doca, x: doca.x, z: doca.z, ang: a + Math.PI / 2, bateria: 100, estado: 'doca', tarefa: null, pernas: null, k: 0, d: 0, t: 0 }); }
    _hubs.set(c.obj.id, H);
  }
  function descartar(H) { H.robos.forEach((r) => { if (r.g.parent) r.g.parent.remove(r.g); r.g.traverse((x) => x.geometry && x.geometry.dispose()); }); if (H.pocas) { H.pocas.parent && H.pocas.parent.remove(H.pocas); } _hubs.delete(H.obj.id); }
  function partir(H, r, x, z) {
    /* [230ª] saindo da doca: a rota começa na PORTA (antes começava na doca e o robô "voltava" para ela depois de chegar à porta) */
    const Gc = grafoCalcadas(), daDoca = r.estado === 'doca', x0 = daDoca ? H.porta.x : r.x, z0 = daDoca ? H.porta.z : r.z;
    r.pernas = Gc ? rota(Gc, x0, z0, x, z) : [{ pts: [{ x: x0, z: z0 }, { x, z }] }];
    if (daDoca) r.pernas.unshift({ pts: [{ x: r.x, z: r.z }, { x: H.porta.x, z: H.porta.z }] });
    r.k = 0; r.d = 0;
  }
  function andar(H, r, dt) {
    const p = r.pernas[r.k]; if (!p) return true; const A = p.pts[0], B = p.pts[1], L = Math.hypot(B.x - A.x, B.z - A.z);
    if (p.travessia && r.d === 0) { const e = window.ODTransito ? ODTransito.estadoEixo(p.travessia.C, p.travessia.eixoCarros) : 'vermelho'; if (e !== 'vermelho') { corLuz(r, 0xfacc15); return false; } }   /* espera o boneco verde */
    const v = 1.5; r.d += v * dt; const f = Math.min(1, r.d / Math.max(L, 1e-3)); r.x = A.x + (B.x - A.x) * f; r.z = A.z + (B.z - A.z) * f; if (L > 0.01) r.ang = Math.atan2(B.z - A.z, B.x - A.x);
    r.bateria = Math.max(0, r.bateria - 0.12 * v * dt);
    if (f >= 1) { r.k++; r.d = 0; } return r.k >= r.pernas.length;
  }
  function quadroServicos(dt, view, eng) {
    if (!_hubs.size || !eng) return; dt = Math.min(dt || 0.016, 0.1); const m = mapa(); if (!m) return;
    const cp = eng.camera3 ? eng.camera3.getWorldPosition(new eng.THREE.Vector3()) : null;
    _hubs.forEach((H) => {
      let p = H.g; while (p && p.parent) p = p.parent; if (!H.g.parent || p !== eng.scene) { descartar(H); return; }
      if (cp && Math.hypot(H.obj.x - cp.x, H.obj.y - cp.z) > 500) return;   /* hibernando */
      /* [230ª] atividades desabilitadas (painel 🏢 Operação): robôs voltam para a doca e param */
      if (H.obj.departamento && H.obj.departamento.ativo === false) {
        H.robos.forEach((r) => { if (r.estado === 'indo' || r.estado === 'trabalhando') { r.tarefa = null; r.estado = 'doca_fora'; } if (r.estado === 'doca_fora') { r.estado = 'voltando'; partir(H, r, H.porta.x, H.porta.z); r.pernas.push({ pts: [{ x: H.porta.x, z: H.porta.z }, { x: r.doca.x, z: r.doca.z }] }); } if (r.estado === 'voltando') { if (andar(H, r, dt)) r.estado = 'doca'; } if (r.estado === 'doca') corLuz(r, 0x6b7280); r.g.position.set(r.x, 0, r.z); r.g.rotation.y = -r.ang; });
        return;
      }
      /* as lixeiras enchem devagar (≈ 1 % a cada 20 s) */
      H.acc += dt; if (H.acc > 20) { H.acc = 0; (m.objects || []).forEach((o) => { if (o.tipo === 'lixeira') o.lixo = Math.min(100, (+o.lixo || 0) + 1); }); }
      const fila = chamados(H, m).sort((a, b) => PRIOR[b.tipo] - PRIOR[a.tipo]);
      H.robos.forEach((r) => {
        if ((r.estado === 'doca' || r.estado === 'voltando') && r.bateria >= 35 && fila.length) {
          let melhor = -1, bd = 1e9; fila.forEach((c, i) => { const d = Math.hypot(c.x - r.x, c.z - r.z) - PRIOR[c.tipo] * 1000; if (d < bd) { bd = d; melhor = i; } });
          if (melhor >= 0) { r.tarefa = fila.splice(melhor, 1)[0]; partir(H, r, r.tarefa.x, r.tarefa.z); r.estado = 'indo'; corLuz(r, 0xf59e0b); }
        }
        if (r.estado === 'indo') { if (andar(H, r, dt)) { r.estado = 'trabalhando'; r.t = 0; } else if (r.d > 0) corLuz(r, 0xf59e0b); }
        else if (r.estado === 'trabalhando') { r.t += dt; if (window.TWEEN && !r._tw) { const b = r.g.userData.braco.rotation; b.x = -0.6; r._tw = new TWEEN.Tween(b).to({ x: 0.6 }, 260).easing(TWEEN.Easing && TWEEN.Easing.Quadratic ? TWEEN.Easing.Quadratic.InOut : (k) => k).yoyo(true).repeat(Infinity).start(); } else if (!window.TWEEN) r.g.userData.braco.rotation.x = Math.sin(r.t * 4) * 0.6; corLuz(r, Math.floor(r.t * 3) % 2 ? 0xf59e0b : 0xfde047); if (r.t > 6) { if (r._tw) { r._tw.stop(); r._tw = null; } r.g.userData.braco.rotation.x = 0; concluir(H, r); r.tarefa = null; if (r.bateria < 30 || !chamados(H, m).length) { partir(H, r, H.porta.x, H.porta.z); r.pernas.push({ pts: [{ x: H.porta.x, z: H.porta.z }, { x: r.doca.x, z: r.doca.z }] }); r.estado = 'voltando'; corLuz(r, 0x60a5fa); } else r.estado = 'doca_fora'; } }
        else if (r.estado === 'voltando') { if (andar(H, r, dt)) { r.estado = 'doca'; } }
        else if (r.estado === 'doca') { r.bateria = Math.min(100, r.bateria + 1.5 * dt); corLuz(r, r.bateria < 100 ? 0x3b82f6 : 0x22c55e); }
        if (r.estado === 'doca_fora') { r.estado = 'voltando'; partir(H, r, H.porta.x, H.porta.z); r.pernas.push({ pts: [{ x: H.porta.x, z: H.porta.z }, { x: r.doca.x, z: r.doca.z }] }); }
        r.g.position.set(r.x, 0, r.z); r.g.rotation.y = -r.ang;
      });
    });
  }
  /** Posições dos robôs fora da doca (os carros autônomos param para eles). */
  function obstaculos() { const out = []; _hubs.forEach((H) => H.robos.forEach((r) => { if (r.estado !== 'doca') out.push({ o: { x: r.x, y: r.z } }); })); return out; }
  function gerarChamados(H) {
    const m = mapa(); if (!m) return 0; let n = 0;
    (m.objects || []).filter((o) => o.tipo === 'lixeira').slice(0, 2).forEach((o) => { o.lixo = 90; n++; });
    const p = (m.objects || []).find((o) => o.tipo === 'poste' && o.vidros !== 'quebrado'); if (p && window.InfraTipos) { InfraTipos.gravar(p.id, 'servico', { quebradoEm: Date.now() }, { refazer: false }); p.vidros = 'quebrado'; InfraTipos.refazer && InfraTipos.refazer(p.id); n++; }
    const r = window.ODEsgotoUrbano && ODEsgotoUrbano.rt; if (r) { const pvs = r.rede.nos.map((x, i) => i).filter((i) => r.rede.nos[i].tipo === 'pv'); if (pvs.length) { H.entupidos.add(pvs[Math.floor(Math.random() * pvs.length)]); poca(H); n++; } }
    return n;
  }

  // ─────────────────────────── objeto 'empresa-servicos' ───────────────────────────
  function galpao(P, c) {
    const { K, W, D } = c, laranja = K.pintado(0xf97316);
    P.caixa(W, 0.1, D, 0, 0.05, 0, K.pintado(0x8a8f84));
    P.caixa(W, 6, D * 0.55, 0, 3, -D * 0.2, K.pintado(0xe5e7eb)); P.caixa(W + 0.4, 0.4, D * 0.55 + 0.4, 0, 6.2, -D * 0.2, laranja);
    for (let i = 0; i < 3; i++) P.caixa(4, 4.2, 0.06, -W / 2 + 3.5 + i * 5, 2.1, -D * 0.2 + D * 0.275 + 0.03, K.textura('srv_porta', (g, w, h) => { g.fillStyle = '#9ca3af'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 6) { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, y, w, 1.5); } }, 64, 128));
    if (!K.wf && window.ODCidade && ODCidade.placa) P.caixa(W * 0.7, 0.9, 0.06, 0, 5.2, -D * 0.2 + D * 0.275 + 0.04, ODCidade.placa(c, 'servicos', 'SERVIÇOS URBANOS', '#f97316', '#ffffff'));
    for (let i = 0; i < 6; i++) { const x = -W / 2 + 3 + i * 2.2; P.caixa(1.8, 0.02, 1.8, x, 0.11, D / 2 - 2.5, K.pintado(0x1d4ed8)); P.caixa(0.3, 1.0, 0.2, x, 0.5, D / 2 - 3.5, K.pintado(0x374151)); P.caixa(0.16, 0.1, 0.02, x, 0.85, D / 2 - 3.39, K.emissor(0x22c55e, 1)); }   /* docas de recarga */
    [-1, 1].forEach((s) => P.caixa(0.05, 1.8, D, s * W / 2, 0.9, 0, K.metal(0x6b7280, 0.6)));
  }
  function painelHub(obj) {
    const H = _hubs.get(obj.id), c = cfgDe(obj), est = { doca: 'na doca', indo: 'indo ao chamado', trabalhando: 'trabalhando', voltando: 'voltando', doca_fora: 'voltando' };
    const linhas = H ? H.robos.map((r) => '🤖 ' + r.id + ': ' + est[r.estado] + (r.tarefa ? ' (' + TXT[r.tarefa.tipo] + ')' : '') + ' · 🔋 ' + Math.round(r.bateria) + '%').join('<br>') + '<br>Chamados atendidos: ' + H.feitos + (H.log.length ? '<br>' + H.log.slice(0, 4).join('<br>') : '') : 'Abra o 3D para ver os robôs.';
    return '<div class="map-panel-section"><div class="map-panel-section-title">🤖 Robôs de manutenção</div><label class="map-panel-field"><span>Robôs</span><input id="obj-srv-n" type="number" min="1" max="6" value="' + c.robos + '"></label>'
      + '<div style="display:flex;gap:4px"><button type="button" class="btn btn-primary btn-sm" id="obj-srv-ok">Aplicar</button><button type="button" class="btn btn-sm" id="obj-srv-teste">Gerar chamados de teste</button></div><div style="font-size:11px;opacity:.8;margin-top:4px">' + linhas + '</div>'
      + '<div style="font-size:11px;opacity:.7">Chamados automáticos: lixeira ≥ 80 % cheia, poste com vidro quebrado/sem vidro ou desligado, ralo (poço de visita) entupido.</div></div>';
  }
  function wireHub(panel, obj, ctx, salvar) {
    const ok = panel.querySelector('#obj-srv-ok'); if (ok) ok.addEventListener('click', () => salvar({ servicos: Object.assign({}, obj.servicos || {}, { robos: +panel.querySelector('#obj-srv-n').value }) }));
    const t = panel.querySelector('#obj-srv-teste'); if (t) t.addEventListener('click', () => { const H = _hubs.get(obj.id); if (!H) { toast('Abra o 3D primeiro.'); return; } toast('🛠️ ' + gerarChamados(H) + ' chamado(s) criados'); });
  }
  function garantirCategoria() { const C = window.ObjCategorias; if (!C || !C.CATEGORIAS || C.CATEGORIAS.some((x) => x.id === 'cidade')) return; const i = C.CATEGORIAS.findIndex((x) => x.id === 'outros'); C.CATEGORIAS.splice(i < 0 ? C.CATEGORIAS.length : i, 0, { id: 'cidade', label: 'Objetos da cidade', cor: '#f97316', icone: '🏙️' }); }
  garantirCategoria();
  if (window.InfraTipos && InfraTipos.registrar) InfraTipos.registrar('empresa-servicos', { rotulo: 'Empresa de serviços urbanos (robôs de manutenção)', categoria: 'cidade', especial: true, perfil: { w: 16, d: 14, h: 6.4, y0: 0, color: 0xf97316 }, icone: '<rect x="3" y="8" width="18" height="12"/><path d="M3 8l9-5 9 5M8 20v-6h8v6"/>', build: () => true });
  if (window.ObjCategorias && ObjCategorias.definir) ObjCategorias.definir('empresa-servicos', 'cidade');
  OD.registrar('empresa-servicos', { rotulo: 'Empresa de serviços urbanos', padrao: 'galpao', naoApoio: true, semEmpilhar: true, painelExtra: painelHub, wireExtra: wireHub, modelos: {
    galpao: { rotulo: 'Galpão 16 × 14 m com 6 docas de recarga e pátio', w: 16, d: 14, h: 6.4, build: galpao, depois: depoisHub, colisores: (W, D) => [[0, -D * 0.2, W, D * 0.55, 6]] },
  } });
  if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro) EnvironmentTimeSystem.porQuadro.push(quadroServicos);
  window.ODServicos = { hubs: _hubs, grafoCalcadas, rota, obstaculos, gerarChamados, quadroServicos, chamados };
})();
