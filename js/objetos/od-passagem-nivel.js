/* =====================================================================================================================
 * [205ª] PASSAGEM DE NÍVEL — cruzamento de rua/avenida (via-urbana) com a ferrovia, e choque carro × trem.
 *
 * DETECÇÃO: a cada 2 s o eixo de cada rua/avenida do grafo viário (ODTransito) é cruzado com a polilinha da via férrea (amostras a cada
 *   2 m da CatmullRom, em coordenadas do mundo). Cada interseção (ângulo ≥ ~17°) vira uma passagem de nível com: tabuleiro na altura do
 *   topo do trilho (0,585 m), rampas de 6 m dos dois lados (malha de alturas em coordenadas da rua, com saia lateral), e em cada lado,
 *   à direita de quem chega, um poste com cancela de meia pista, 2 lanternas vermelhas que piscam alternadas e a cruz de Santo André.
 * FECHAMENTO: um trem fecha a passagem quando chega a ela em menos de 22 s (distância à frente / velocidade), quando ocupa a passagem
 *   (da frente até a cauda, com folga), ou quando está parado em estação a menos de 40 m dela. Lanternas e sineta começam já; as hastes
 *   descem 3 s depois (6 s para descer) e sobem quando a cauda passa (5 s para subir).
 * CARROS AUTÔNOMOS: com as lanternas piscando, cada faixa que chega ganha um obstáculo na linha da cancela (ODTransito para como para
 *   para pedestres). Na passagem os carros sobem/descem a rampa (elevação e arfagem).
 * TREM × CARRO: um carro parado na via (a menos de ~2,8 m do eixo dos trilhos) faz o trem frear de emergência (1,3 m/s²) — pode não dar
 *   tempo. Se a frente do trem encostar no carro (retângulos orientados, teste SAT), o carro sofre dano pela velocidade do trem
 *   (≥ 25 %, até pegar fogo), é jogado para o lado e para; o trem para e espera 15 s. Batendo de lado num trem (você dirigindo), conta
 *   como batida normal do carro. A pé, encostar num trem em movimento empurra você para fora da via.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const OD = window.ObjDet, TAU = Math.PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const H_DECK = 0.585, MEIO_DECK = 2.0, RAMPA = 6, ETA = 22, PRE = 3, DESCE = 6, SOBE = 5, EMERG = 1.3, ESPERA = 15;
  let PN = [], SIG = '', tSig = 0, _grupo = null, _eng = null, tCand = 0;
  const CAND = new Map();   /* id da via → [{ o, s, d }] carros sobre os trilhos */
  const PARADO = new Map(); /* trem → segundos de parada após o choque */
  const mapa = () => (window.View3D && View3D._map) || null;

  // ─────────────────────────── geometria auxiliar ───────────────────────────
  function amostrasMundo(R) {
    if (R._pnAm && R._pnAm.L === R.C.L && R._pnAm.x === R.obj.x && R._pnAm.y === R.obj.y && R._pnAm.a === R.obj.angulo) return R._pnAm.pts;
    const n = Math.max(8, Math.ceil(R.C.L / 2)), pts = [];
    for (let i = 0; i <= n; i++) { const u = i / n, p = R.C.curva.getPointAt(Math.min(u, 1)), [x, z] = ODFerrovia.paraMundo(R.obj, p.x, p.z); pts.push({ x, z, s: u * R.C.L }); }
    R._pnAm = { L: R.C.L, x: R.obj.x, y: R.obj.y, a: R.obj.angulo, pts }; return pts;
  }
  function interseca(ax, az, bx, bz, cx, cz, dx, dz) {
    const r = { x: bx - ax, z: bz - az }, q = { x: dx - cx, z: dz - cz }, den = r.x * q.z - r.z * q.x; if (Math.abs(den) < 1e-9) return null;
    const t = ((cx - ax) * q.z - (cz - az) * q.x) / den, u = ((cx - ax) * r.z - (cz - az) * r.x) / den; return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? { t, u } : null;
  }
  /** OBBs {x,z,ang,hx,hz} se sobrepõem? (SAT 2D) */
  function sobrepoe(A, B) {
    const ax = [[Math.cos(A.ang), Math.sin(A.ang)], [-Math.sin(A.ang), Math.cos(A.ang)]], bx = [[Math.cos(B.ang), Math.sin(B.ang)], [-Math.sin(B.ang), Math.cos(B.ang)]], d = [B.x - A.x, B.z - A.z];
    for (const e of ax.concat(bx)) {
      const ra = A.hx * Math.abs(e[0] * ax[0][0] + e[1] * ax[0][1]) + A.hz * Math.abs(e[0] * ax[1][0] + e[1] * ax[1][1]);
      const rb = B.hx * Math.abs(e[0] * bx[0][0] + e[1] * bx[0][1]) + B.hz * Math.abs(e[0] * bx[1][0] + e[1] * bx[1][1]);
      if (Math.abs(d[0] * e[0] + d[1] * e[1]) > ra + rb) return false;
    }
    return true;
  }
  const dimsCarro = (o) => { const d = OD.REG.carro, m = d && d.modelos[OD.modeloDe(o)], L = Math.max(+o.largura || 0, +o.profundidade || 0) || (m ? m.L : 4.2), W = Math.min(+o.largura || 9, +o.profundidade || 9, 9) || (m ? m.W : 1.8); return { L, W: W > 3 ? (m ? m.W : 1.8) : W }; };
  const obbCarro = (o) => { const { L, W } = dimsCarro(o); return { x: o.x, z: o.y, ang: o.angulo || 0, hx: L / 2, hz: W / 2 }; };
  /** OBBs dos carros de trem (mundo). */
  function obbsTrem(R, tr, so1) {
    const out = [], a0 = R.obj.angulo || 0, L = R.tt.Lc, W = R.tt.W;
    (so1 ? tr.carros.slice(0, 1) : tr.carros).forEach((car) => { const [x, z] = ODFerrovia.paraMundo(R.obj, car.position.x, car.position.z); out.push({ x, z, ang: -car.rotation.y + a0, hx: L / 2, hz: W / 2, car }); });
    return out;
  }
  /** Distância (no sentido da marcha) da frente do trem até s; com via aberta, negativa se já passou. */
  function adiante(R, tr, s) { let d = (s - tr.s) * tr.dir; if (R.C.fechada) d = ((d % R.C.L) + R.C.L) % R.C.L; return d; }

  // ─────────────────────────── detecção e montagem ───────────────────────────
  function detectar(eng) {
    const T = window.ODTransito, Gr = T && T.grafo && T.grafo(), F = window.ODFerrovia; if (!Gr || !F || !F.vias) return;
    const sig = Gr.sig + '#' + [...F.vias.values()].map((R) => R.obj.id + ':' + R.obj.x + ':' + R.obj.y + ':' + (R.obj.angulo || 0) + ':' + R.C.L.toFixed(1)).join('|');
    if (sig === SIG && _eng === eng && _grupo && _grupo.parent) return; SIG = sig; _eng = eng; limpar();
    const lista = [];
    F.vias.forEach((R) => {
      const am = amostrasMundo(R);
      Gr.segs.forEach((sg) => {
        for (let i = 0; i < am.length - 1; i++) {
          const a = am[i], b = am[i + 1], h = interseca(sg.A.x, sg.A.z, sg.B.x, sg.B.z, a.x, a.z, b.x, b.z); if (!h) continue;
          const tx = b.x - a.x, tz = b.z - a.z, tn = Math.hypot(tx, tz) || 1, t = { x: tx / tn, z: tz / tn }, sen = Math.abs(sg.u.x * t.z - sg.u.z * t.x); if (sen < 0.3) continue;
          const C = { x: sg.A.x + (sg.B.x - sg.A.x) * h.t, z: sg.A.z + (sg.B.z - sg.A.z) * h.t };
          if (lista.some((X) => Math.hypot(X.C.x - C.x, X.C.z - C.z) < 3)) continue;
          lista.push({ R, sg, C, s: a.s + (b.s - a.s) * h.u, tr: h.t * sg.len, t, sen, aviso: false, tAviso: 0, haste: 1, lamp: 0, id: lista.length });
        }
      });
    });
    PN = lista; if (!lista.length) return;
    _grupo = new eng.THREE.Group(); _grupo.userData.parte = 'passagens_de_nivel'; eng.scene.add(_grupo);
    lista.forEach((X) => montar(eng, X));
  }
  function limpar() { if (_grupo) { if (_grupo.parent) _grupo.parent.remove(_grupo); _grupo.traverse((m) => { if (m.geometry) m.geometry.dispose(); if (m.material && m.material.userData && m.material.userData.pnProprio) m.material.dispose(); }); } _grupo = null; PN = []; }
  /** Frame local da passagem: x = sentido A→B da rua, z = n (lado da mão A→B). */
  function local(X, x, z) { const dx = x - X.C.x, dz = z - X.C.z, u = X.sg.u, n = X.sg.n; return { a: dx * u.x + dz * u.z, b: dx * n.x + dz * n.z }; }
  /** Altura do pavimento na passagem (rampa/tabuleiro) no ponto local (a, b); 0 fora. */
  function alturaLocal(X, a, b) {
    if (Math.abs(b) > X.sg.D / 2 + 0.3) return 0;
    const tl = { a: X.t.x * X.sg.u.x + X.t.z * X.sg.u.z, b: X.t.x * X.sg.n.x + X.t.z * X.sg.n.z }, dr = Math.abs(a * -tl.b + b * tl.a);   /* distância ao eixo dos trilhos */
    if (dr <= MEIO_DECK) return H_DECK; const e = (dr - MEIO_DECK) / X.sen; return e < RAMPA ? H_DECK * (1 - e / RAMPA) : 0;
  }
  function montar(eng, X) {
    const T = eng.THREE, K = OD.kit(eng, false, 0), P = new OD.Pecas(T, K), D = X.sg.D, cot = Math.sqrt(1 - X.sen * X.sen) / X.sen, Lr = (MEIO_DECK + RAMPA) / X.sen + (D / 2) * cot + 1;
    /* pavimento da passagem: malha de alturas (só as células acima do asfalto) + saias laterais */
    const pos = [], nA = Math.ceil(2 * Lr / 0.5), nB = 6, va = (i) => -Lr + 2 * Lr * i / nA, vb = (j) => -D / 2 + D * j / nB, hh = (a, b) => alturaLocal(X, a, b);
    const quad = (p1, p2, p3, p4) => pos.push(...p1, ...p2, ...p3, ...p1, ...p3, ...p4);
    for (let i = 0; i < nA; i++) for (let j = 0; j < nB; j++) {
      const a0 = va(i), a1 = va(i + 1), b0 = vb(j), b1 = vb(j + 1), h00 = hh(a0, b0), h10 = hh(a1, b0), h11 = hh(a1, b1), h01 = hh(a0, b1); if (Math.max(h00, h10, h11, h01) < 0.01) continue;
      const y = (h) => Math.max(h, 0.0) + 0.03; quad([a0, y(h00), b0], [a0, y(h01), b1], [a1, y(h11), b1], [a1, y(h10), b0]);
      if (j === 0) quad([a0, 0, b0], [a0, y(h00), b0], [a1, y(h10), b0], [a1, 0, b0]);
      if (j === nB - 1) quad([a1, 0, b1], [a1, y(h11), b1], [a0, y(h01), b1], [a0, 0, b1]);
    }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
    const piso = new T.Mesh(geo, K.pintado(0x3a3d42)); piso.receiveShadow = true;
    const g = new T.Group(); g.position.set(X.C.x, 0, X.C.z); g.rotation.y = -Math.atan2(X.sg.u.z, X.sg.u.x); g.add(piso); g.userData.parte = 'passagem_nivel';
    /* faixas: linha de retenção e "PARE" pintados antes das cancelas; tabuleiro de borracha (placas) ao longo dos trilhos */
    const ta = X.t.x * X.sg.u.x + X.t.z * X.sg.u.z, tb = X.t.x * X.sg.n.x + X.t.z * X.sg.n.z, ryT = Math.atan2(ta, tb);
    [-1, 1].forEach((s) => { P.caixa(0.075, 0.014, D / X.sen + 0.6, -tb * s * 0.8, H_DECK + 0.037, ta * s * 0.8, K.metal(0x9ca3af, 0.35), { ry: ryT }); P.caixa(0.06, 0.006, D / X.sen + 0.6, -tb * s * 0.72, H_DECK + 0.033, ta * s * 0.72, K.plastico(0x0b0b0b), { ry: ryT }); });   /* boleto dos trilhos e friso (canaleta) no tabuleiro */
    const dB = Lr + 1.2;
    X.lamps = [new T.MeshStandardMaterial({ color: 0x3b0a0a, emissive: 0xff1a1a, emissiveIntensity: 0 }), new T.MeshStandardMaterial({ color: 0x3b0a0a, emissive: 0xff1a1a, emissiveIntensity: 0 })]; X.lamps.forEach((m) => { m.userData.pnProprio = true; });
    X.hastes = []; X.dB = dB;
    [[-dB, D / 2 + 0.45, Math.PI / 2], [dB, -(D / 2 + 0.45), -Math.PI / 2]].forEach(([a, b, ry]) => {
      P.caixa(0.3, 0.02, D / 2 - 0.1, a + (a < 0 ? -1.5 : 1.5), 0.035, b < 0 ? -D / 4 : D / 4, K.pintado(0xf8fafc));   /* linha de retenção */
      const q = P.sub(a, 0, b, { ry }, (Q) => {
        Q.cil(0.07, 0.08, 3.4, 0, 1.7, 0, Q.K.pintado(0xf1f5f9), { seg: 10 }); for (let y = 0.3; y < 3.2; y += 0.6) Q.cil(0.081, 0.081, 0.3, 0, y, 0, Q.K.pintado(0x111827), { seg: 10 });
        Q.caixa(0.4, 0.5, 0.35, 0.05, 0.9, 0.12, Q.K.pintado(0x4b5563));   /* mecanismo */
        Q.caixa(0.9, 0.08, 0.06, 0, 2.2, -0.1, Q.K.pintado(0x111827));
        [-0.32, 0.32].forEach((x, k) => { Q.cil(0.14, 0.14, 0.05, x, 2.2, -0.16, Q.K.pintado(0x111827), { rx: Math.PI / 2, seg: 16 }); Q.cil(0.1, 0.1, 0.03, x, 2.2, -0.19, X.lamps[k], { rx: Math.PI / 2, seg: 16 }); Q.caixa(0.3, 0.03, 0.18, x, 2.36, -0.2, Q.K.pintado(0x111827)); });
        const cruz = Q.K.textura('pn_cruz', (gg, w, h) => { gg.fillStyle = '#dc2626'; gg.fillRect(0, 0, w, h); gg.fillStyle = '#f8fafc'; gg.fillRect(4, 4, w - 8, h - 8); }, 128, 24);
        [Math.PI / 4, -Math.PI / 4].forEach((rz) => Q.caixa(1.3, 0.22, 0.03, 0, 3.05, -0.12, cruz, { rz }));   /* cruz de Santo André */
      });
      const comp = D / 2 - 0.15, haste = new OD.Pecas(T, K), hg = haste.sub(0.25, 1.05, 0.12, {}, (Q) => { for (let k = 0; k < Math.ceil(comp / 0.5); k++) Q.caixa(Math.min(0.5, comp - k * 0.5), 0.09, 0.09, k * 0.5 + Math.min(0.5, comp - k * 0.5) / 2, 0, 0, Q.K.pintado(k % 2 ? 0xf8fafc : 0xdc2626)); Q.cil(0.05, 0.05, 0.12, comp - 0.05, -0.02, 0, X.lamps[0], { rx: Math.PI / 2, seg: 8 }); });
      const hgg = new T.Group(); haste.finalizar(hgg); q.add(hgg); hg.rotation.z = 1.45; X.hastes.push(hg);
    });
    P.finalizar(g); _grupo.add(g); X.g = g;
  }

  // ─────────────────────────── estado, carros, trens ───────────────────────────
  function fechada(X) {
    const R = X.R, folga = X.sg.D / 2 / X.sen + 3;
    return R.trens.some((tr) => {
      const d = adiante(R, tr, X.s); if (PARADO.get(tr) > 0 && d < 60) return true;
      if (tr.fase !== 'rodando') return d >= 0 && d < 40;
      const cobre = (() => { const atras = R.C.fechada ? ((((tr.s - X.s) * tr.dir) % R.C.L) + R.C.L) % R.C.L : (tr.s - X.s) * tr.dir; return atras >= -folga && atras <= R.Ltrem + folga; })();
      let dd = d; if (!R.C.fechada && d < 0 && !R.estacoes.length) dd = tr.dir > 0 ? (R.C.L - tr.s) + (R.C.L - R.Ltrem - X.s) : tr.s + (X.s - R.Ltrem);   /* via aberta sem estação: o trem volta da ponta */
      return cobre || (dd >= 0 && dd < 700 && dd / Math.max(tr.v, 0.5) < ETA);
    });
  }
  /** Carros (objetos 'carro' do mapa) sobre os trilhos de cada via — recalculado 4×/s. */
  function candidatos() {
    const m = mapa(); CAND.clear(); if (!m || !window.ODFerrovia) return; const carros = (window.Desempenho && Desempenho.doTipo ? Desempenho.doTipo(m, 'carro') : (m.objects || [])).filter((o) => o.tipo === 'carro');
    ODFerrovia.vias.forEach((R) => {
      const am = amostrasMundo(R), lst = [];
      carros.forEach((o) => { let bd = 1e9, bs = 0; for (let i = 0; i < am.length; i += 1) { const d = Math.hypot(am[i].x - o.x, am[i].z - o.y); if (d < bd) { bd = d; bs = am[i].s; } } if (bd < R.tt.W / 2 + dimsCarro(o).L / 2 + 1) lst.push({ o, s: bs, d: bd }); });
      CAND.set(R.obj.id, lst);
    });
  }
  /** Distância livre à frente do trem até um carro sobre a via (ou 0 se o trem está parado após um choque); null = livre. */
  function obstaculoTrem(R, tr) {
    if (PARADO.get(tr) > 0) return 0;
    const lst = CAND.get(R.obj.id); if (!lst || !lst.length) return null; let best = null;
    lst.forEach((c) => { const ob = obbCarro(c.o), am = amostrasMundo(R); void am; if (c.d > R.tt.W / 2 + ob.hz + 0.6 + Math.abs(Math.sin(ob.ang)) * ob.hx) return; const d = adiante(R, tr, c.s) - ob.hx - 2; if (d > -R.tt.Lc && d < 400 && (best == null || d < best)) best = d; });
    return best == null ? null : Math.max(0, best);
  }
  function choques(dt) {
    const m = mapa(); if (!m || !window.ODFerrovia) return; const agora = performance.now();
    ODFerrovia.vias.forEach((R) => {
      if (R.hibernando) return; const lst = CAND.get(R.obj.id) || [];
      R.trens.forEach((tr) => {
        const p = PARADO.get(tr); if (p > 0) { PARADO.set(tr, p - dt); tr.v = 0; }
        if (!lst.length || tr.v < 0.3) return; const [F] = obbsTrem(R, tr, true);
        lst.forEach(({ o }) => {
          if (o._pnChoque && agora - o._pnChoque < 3000) return; const ob = obbCarro(o); if (!sobrepoe(F, ob)) return;
          o._pnChoque = agora; const kmh = tr.v * 3.6, ca = Math.cos(F.ang), sa = Math.sin(F.ang), dx = ob.x - F.x, dz = ob.z - F.z, lx = dx * ca + dz * sa, lz = -dx * sa + dz * ca;
          const lado = Math.sign(lz) || 1, nlz = lado * (F.hz + ob.hx * 0.6 + 1.2), nlx = lx + 2 + tr.v * 0.4;   /* jogado para o lado e para a frente */
          o.x = F.x + nlx * ca - nlz * sa; o.y = F.z + nlx * sa + nlz * ca; o.angulo = (o.angulo || 0) + lado * 0.7; o._velocidade = 0;
          if (window.ObjDetVeiculos && ObjDetVeiculos.danificar) ObjDetVeiculos.danificar(o, cl(25 + kmh * 2.2, 25, 100), 'Atingido pelo trem a ' + Math.round(kmh) + ' km/h');
          if (window.InfraTipos && InfraTipos.paraTodos) InfraTipos.paraTodos(o.id, (x) => { x.x = o.x; x.y = o.y; x.angulo = o.angulo; });
          tr.v = Math.max(0, tr.v * 0.6); PARADO.set(tr, ESPERA); R.ultimoChoque = { carro: o.id, kmh: Math.round(kmh), t: agora };
        });
      });
    });
  }
  /** Rampa da passagem para os carros: elevação e arfagem (flag _naPN; o que o prédio põe (_noPredio) tem prioridade). */
  function alturaCarros() {
    const m = mapa(); if (!m) return;
    (window.Desempenho && Desempenho.doTipo ? Desempenho.doTipo(m, 'carro') : (m.objects || [])).forEach((o) => {
      if (o.tipo !== 'carro' || o._noPredio) return; const r = pisoPN(o.x, o.y, o.angulo || 0, dimsCarro(o).L);
      if (r) { if (Math.abs((o.elevacao || 0) - r.y) > 1e-3 || o._arfagem !== r.pitch) { o.elevacao = +r.y.toFixed(3); o._arfagem = r.pitch; } o._naPN = true; }
      else if (o._naPN) { o.elevacao = 0; o._arfagem = 0; o._naPN = false; }
    });
  }
  function alturaEm(x, z) { for (const X of PN) { const l = local(X, x, z); if (Math.abs(l.a) > X.dB || Math.abs(l.b) > X.sg.D / 2 + 0.3) continue; const h = alturaLocal(X, l.a, l.b); if (h > 0) return h + 0.03; } return null; }
  function pisoPN(x, z, ang, L) {
    const yc = alturaEm(x, z); if (yc == null) return null; const cs = Math.cos(ang), sn = Math.sin(ang), h = L / 2, yf = alturaEm(x + cs * h, z + sn * h) || 0, yt = alturaEm(x - cs * h, z - sn * h) || 0;
    return { y: yc, pitch: Math.atan2(yf - yt, L) };
  }
  /** Obstáculos para os carros autônomos: com as lanternas piscando, um ponto na linha da cancela de cada faixa que chega. */
  function obstaculos() {
    const out = [];
    PN.forEach((X) => { if (!X.aviso) return; const sg = X.sg; [1, -1].forEach((dir) => sg.faixas.forEach((off) => { const a = -dir * (X.dB + 1.0), b = dir * off; out.push({ o: { x: X.C.x + sg.u.x * a + sg.n.x * b, y: X.C.z + sg.u.z * a + sg.n.z * b }, pn: true }); })); });
    return out;
  }
  /** Você dirigindo: bater de lado num carro de trem conta como batida (od-veiculos). */
  function colisaoTrem(pose) {
    if (!window.ODFerrovia) return false; const A = { x: pose.x, z: pose.z, ang: pose.ang, hx: pose.L / 2, hz: pose.W / 2 }; let bate = false;
    ODFerrovia.vias.forEach((R) => { if (bate) return; R.trens.forEach((tr) => { if (bate) return; obbsTrem(R, tr, false).forEach((B) => { if (!bate && Math.hypot(B.x - A.x, B.z - A.z) < B.hx + A.hx + 2 && sobrepoe(A, B)) bate = true; }); }); });
    return bate;
  }
  /** A pé: trem em movimento empurra você para fora da via. */
  function empurrarPedestre(view) {
    const c = view && view._camera; if (!c || view._carroControlado || !window.ODFerrovia) return;
    /* [213ª] CORRIGIDO — "Quando o trem parte, o personagem [...]": quem está DENTRO do carro (passageiro, R.abordo / acharCarona) era
       tratado como pedestre na via e, assim que o trem passava de 0,5 m/s, era jogado 0,9 m para fora da lateral (ficava no meio da via,
       vendo o trem ir embora). Passageiro e quem está em cima do carro não são empurrados — eles vão junto (carona do od-ferrovia). */
    ODFerrovia.vias.forEach((R) => { if (R.abordo || (ODFerrovia.acharCarona && ODFerrovia.acharCarona(R, view))) return; R.trens.forEach((tr) => { if (tr.v < 0.5) return; obbsTrem(R, tr, false).forEach((B) => {
      const ca = Math.cos(B.ang), sa = Math.sin(B.ang), dx = c.x - B.x, dz = c.z - B.z, lx = dx * ca + dz * sa, lz = -dx * sa + dz * ca;
      if (Math.abs(lx) > B.hx + 0.35 || Math.abs(lz) > B.hz + 0.35 || c.y > 5) return; const nlz = (Math.sign(lz) || 1) * (B.hz + 0.9);
      c.x = B.x + lx * ca - nlz * sa; c.z = B.z + lx * sa + nlz * ca;
      if (!empurrarPedestre._t || performance.now() - empurrarPedestre._t > 4000) { empurrarPedestre._t = performance.now(); if (window.Utils && Utils.toast) Utils.toast('⚠️ Cuidado: trem passando!', { duration: 1800 }); }
    }); }); });
  }
  // sineta (Web Audio): "dim" a cada 0,55 s
  let _ac = null, _tSino = 0;
  function sino() { try { _ac = _ac || new (window.AudioContext || window.webkitAudioContext)(); if (_ac.state === 'suspended') return; const t = _ac.currentTime, o = _ac.createOscillator(), g = _ac.createGain(); o.type = 'triangle'; o.frequency.value = 1450; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35); o.connect(g); g.connect(_ac.destination); o.start(t); o.stop(t + 0.4); } catch (e) { /* sem áudio */ } }

  function quadroPassagens(dt, view, eng) {
    if (!eng || !window.ODFerrovia || !ODFerrovia.vias.size) { if (PN.length) limpar(); return; }
    dt = Math.min(dt || 0.016, 0.1); tSig -= dt; if (tSig <= 0) { tSig = 2; detectar(eng); }
    tCand -= dt; if (tCand <= 0) { tCand = 0.25; candidatos(); }
    choques(dt); empurrarPedestre(view);
    const cam = view && view._camera; let tocar = false;
    PN.forEach((X) => {
      const f = fechada(X); if (f && !X.aviso) X.tAviso = 0; X.aviso = f; X.tAviso += dt;
      const alvo = f && X.tAviso > PRE ? 0 : 1; X.haste = alvo < X.haste ? Math.max(0, X.haste - dt / DESCE) : Math.min(1, X.haste + dt / SOBE);
      if (X.haste < 1 && !f && X.tAviso < 0) X.tAviso = 0;
      (X.hastes || []).forEach((h) => { h.rotation.z = 1.45 * X.haste; });
      const pisca = f || X.haste < 0.98, on = Math.floor(performance.now() / 500) % 2;
      if (X.lamps) { X.lamps[0].emissiveIntensity = pisca && on ? 3 : 0; X.lamps[1].emissiveIntensity = pisca && !on ? 3 : 0; }
      if (pisca && cam && Math.hypot(cam.x - X.C.x, cam.z - X.C.z) < 70) { tocar = true; if (window.Acess376) Acess376.cont('pn:' + Math.round(X.C.x) + ',' + Math.round(X.C.z), { x: X.C.x, y: 3.2, z: X.C.z }, { rotulo: 'sineta da passagem de nível', cat: 'alarmes' }); }
    });
    if (tocar) { _tSino -= dt; if (_tSino <= 0) { _tSino = 0.55; sino(); } }
    alturaCarros();
  }
  function ganchoPiso() {
    const M = window.Mapping; if (!M || !M.alturaDoPiso || M._odPNPiso) return; M._odPNPiso = true; const orig = M.alturaDoPiso;
    M.alturaDoPiso = function (map, x, z, opc) { const r = orig.apply(this, arguments); if (!PN.length) return r; const y = alturaEm(x, z); if (y == null) return r; const lim = opc && opc.limite; return lim == null || y <= lim + 0.65 ? Math.max(r, y) : r; };
  }
  ganchoPiso();
  if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro) EnvironmentTimeSystem.porQuadro.push(quadroPassagens);
  window.ODPassagem = { get lista() { return PN; }, detectar, fechada, obstaculoTrem, obstaculos, colisaoTrem, pisoPN, alturaEm, sobrepoe, obbsTrem, candidatos, PARADO, quadroPassagens, _reset: () => { SIG = ''; limpar(); } };
})();
