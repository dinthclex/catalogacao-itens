/* =====================================================================================================================
 * js/objecttypes/porta-mola.js — [229ª rodada, 11/10/2026] BRAÇO DE MOLA AÉREA E CALÇO DE PORTA (window.PortaMola).
 *
 * Pedido: "implemente a bandeira, também, e o 'braço de mola aérea', ambos opcionais. O 'braço de mola aérea' deve ser opcional para as
 * demais portas também. Deve funcionar de verdade, fazendo a porta voltar, se não for calçada." e "O desenho das portas no 2D deve
 * corresponder ao 3D."
 *   • el.molaAerea = true  → mola aérea de braço articulado (montagem padrão, do lado para onde a folha abre): corpo de alumínio no alto da
 *     folha perto da dobradiça, braço principal no pinhão, antebraço até a sapata presa no marco. O braço é recalculado a cada quadro
 *     (dois elos: interseção de dois círculos) e acompanha a folha em qualquer ângulo — no 3D e no símbolo 2D.
 *   • Funciona de verdade: a folha aberta (duplo clique, script, robô, painel) fica parada ~2 s (tempo de passar) e a mola a fecha sozinha,
 *     na velocidade da mola (el.molaTempo, padrão 5 s para 90°). Sem o 3D aberto, o mesmo acontece no mapa 2D.
 *   • el.calcada = true (+ el.anguloCalco) → calço de borracha no chão sob a ponta da folha: a mola não fecha. No 3D, E na porta com mola
 *     calça/descalça; fechar a porta calçada (duplo clique) chuta o calço para fora.
 * Vale para todas as portas de giro (padrão, madeira, metal, amarelas, portas medidas, divisória de giro); portas de correr e vão livre não.
 * Ganchos: Engine3D.prototype._buildDoorOrWindowMesh (monta) e _updateDoorAnimations (anima e fecha), MetalDoors.desenho2D (símbolo 2D),
 * Interacao (E). JavaScript global, sem dependências.
 * ===================================================================================================================== */
(function () {
  'use strict';
  /* medidas (m): corpo 25 × 6 × 4,5 cm; pinhão a 27 cm da dobradiça; braço 25 cm + antebraço 23 cm; sapata a 30 cm da dobradiça no marco */
  const D = { a0: 0.06, corpoL: 0.25, corpoA: 0.06, corpoP: 0.045, pinhao: 0.27, L1: 0.25, L2: 0.23, sapX: 0.30, sapZ: 0.02, sapDy: 0.03 };
  const ESPERA_S = 2.0, TEMPO_PADRAO = 5;

  const anguloDe = (el) => ((el.anguloAbertura != null && el.anguloAbertura !== '') ? Math.max(0, Math.min(135, +el.anguloAbertura)) : (el.aberta ? 90 : 0));
  /** Porta de giro? (correr e vão livre não recebem mola) */
  function suporta(el) {
    const PR = window.PortasReais, m = PR && PR.MODELOS && PR.MODELOS[el && el.tipo];
    return !!el && !(m && (m.divisoria === 'correr' || m.divisoria === 'vao'));
  }
  /** Grava nas cópias do mapa (2D, 3D, motor) — usa a função das portas de metal (que serve a qualquer porta) quando existe. */
  function gravar(id, patch) {
    if (window.MetalDoors && MetalDoors.gravarPorta) { MetalDoors.gravarPorta(id, patch); return; }
    const V = window.View3D, vistos = new Set();
    [V && V._map, V && V._engine && V._engine.mapData, window.MapView && MapView._map].filter(Boolean).forEach((m) => (m.portas || []).forEach((d) => { if (d.id === id && !vistos.has(d)) { vistos.add(d); Object.assign(d, patch); } }));
  }
  const avisar = (msg) => { try { if (window.Utils && Utils.toast) Utils.toast(msg, { duration: 2200 }); } catch (e) { /* ignora */ } };

  /** Geometria local da mola (sistema da dobradiça: X = direção da ponta livre com a porta fechada, Z = lado para onde a folha abre). */
  function geoLocal(phiDeg, e, prof) {
    const f = phiDeg * Math.PI / 180, ux = Math.cos(f), uz = Math.sin(f), nx = -Math.sin(f), nz = Math.cos(f), zc = e / 2 + D.corpoP / 2;
    const corpo = { x: ux * (D.a0 + D.corpoL / 2) + nx * zc, z: uz * (D.a0 + D.corpoL / 2) + nz * zc, ux, uz };
    const P = { x: ux * D.pinhao + nx * zc, z: uz * D.pinhao + nz * zc }, Q = { x: D.sapX, z: prof / 2 + D.sapZ };
    const dx = Q.x - P.x, dz = Q.z - P.z, d = Math.hypot(dx, dz) || 1e-6;
    let K;
    if (d >= D.L1 + D.L2) K = { x: P.x + dx * D.L1 / (D.L1 + D.L2), z: P.z + dz * D.L1 / (D.L1 + D.L2) };
    else {
      const a = (D.L1 * D.L1 - D.L2 * D.L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, D.L1 * D.L1 - a * a)), mx = P.x + a * dx / d, mz = P.z + a * dz / d;
      const k1 = { x: mx - h * dz / d, z: mz + h * dx / d }, k2 = { x: mx + h * dz / d, z: mz - h * dx / d };
      K = k1.z >= k2.z ? k1 : k2;   /* cotovelo para fora da parede */
    }
    return { corpo, P, K, Q };
  }
  /** Calço: sob a ponta livre da folha no ângulo em que foi calçada; comprido ao longo da normal da folha. */
  function calcoLocal(phiDeg, w) { const f = phiDeg * Math.PI / 180; return { x: Math.cos(f) * (w - 0.1), z: Math.sin(f) * (w - 0.1), nx: -Math.sin(f), nz: Math.cos(f) }; }

  // ─────────────────────────── 3D ───────────────────────────
  function moldura(engine, el, rt) {
    const I = rt.pivotInfo, ang = I.pos.angulo || 0, ax = Math.cos(ang), az = Math.sin(ang), px = -Math.sin(ang), pz = Math.cos(ang);
    const hs = el.abertura === 'esquerda' ? -1 : 1, sw = I.sw != null ? I.sw : (el.sentidoAbertura === 'tras' ? -1 : 1);
    const hx = I.pos.x + ax * hs * (I.largura / 2), hz = I.pos.y + az * hs * (I.largura / 2);
    const ex = { x: -hs * ax, z: -hs * az }, ez = { x: px * sw, z: pz * sw };
    return { mundo: (X, Z) => ({ x: hx + ex.x * X + ez.x * Z, z: hz + ex.z * X + ez.z * Z }), dir: (X, Z) => ({ x: ex.x * X + ez.x * Z, z: ex.z * X + ez.z * Z }), topo: I.baseY + I.altura, base: I.baseY, w: I.largura };
  }
  function espessuras(engine, el) {
    const PR = window.PortasReais, m = PR && PR.MODELOS[el.tipo], MD = window.MetalDoors, mm = MD && MD.MODELOS && MD.MODELOS[el.tipo];
    const mapa = engine.mapData || {}, parede = el.parentWallId ? (mapa.walls || []).find((w) => w.id === el.parentWallId) : null;
    return { e: (m && (m.esp || 0.035)) || (mm && mm.esp) || 0.04, prof: Math.max(0.035, Math.min(0.3, (parede && parede.espessura) || 0.12)) };
  }
  function montar(engine, el, rt) {
    const T = engine.THREE, wf = engine.mode === 'wireframe', cw = 0x78c8ff;
    const mat = (cor, o) => wf ? new T.MeshBasicMaterial({ color: cw, wireframe: true }) : new T.MeshStandardMaterial(Object.assign({ color: cor, roughness: 0.4, metalness: 0.7 }, o || {}));
    const alu = mat(0xb8bdc3), escuro = mat(0x2a2c30, { roughness: 0.6, metalness: 0.3 });
    const pk = rt.leafMesh && rt.leafMesh.userData && rt.leafMesh.userData.pick;
    const marca = (m, parte) => { m.userData.parte = parte; if (pk) { m.userData.pick = pk; engine._pickMeshes && engine._pickMeshes.push(m); } return m; };
    const S = { e: 0, prof: 0 }; Object.assign(S, espessuras(engine, el));
    const corpo = new T.Group();
    corpo.add(new T.Mesh(new T.BoxGeometry(D.corpoL, D.corpoA, D.corpoP), alu));
    [-1, 1].forEach((s) => { const c = new T.Mesh(new T.BoxGeometry(0.008, D.corpoA * 0.96, D.corpoP * 0.96), escuro); c.position.x = s * (D.corpoL / 2 + 0.004); corpo.add(c); });   /* tampas */
    const pin = new T.Mesh(new T.CylinderGeometry(0.009, 0.009, 0.014, 12), escuro);
    const elo = () => { const m = new T.Mesh(new T.BoxGeometry(1, 0.008, 0.016), escuro); return m; };
    const b1 = elo(), b2 = elo(), cot = new T.Mesh(new T.CylinderGeometry(0.007, 0.007, 0.016, 10), alu), sap = new T.Mesh(new T.BoxGeometry(0.07, 0.03, 0.014), alu);
    const g = new T.Group(); g.userData.molaPorta = true;
    [corpo, pin, b1, b2, cot, sap].forEach((m) => { m.traverse((n) => { if (n.isMesh) marca(n, 'molaPorta'); }); g.add(m); });
    engine._group.add(g);
    rt.molaPorta = { g, corpo, pin, b1, b2, cot, sap, e: S.e, prof: S.prof, T };
  }
  function montarCalco(engine, el, rt) {
    const T = engine.THREE, pk = rt.leafMesh && rt.leafMesh.userData && rt.leafMesh.userData.pick;
    const tri = new T.Shape(); tri.moveTo(-0.07, 0); tri.lineTo(0.07, 0); tri.lineTo(0.07, 0.03); tri.lineTo(-0.07, 0.004); tri.lineTo(-0.07, 0);   /* cunha 14 × 3 cm */
    const geo = new T.ExtrudeGeometry(tri, { depth: 0.045, bevelEnabled: false }); geo.translate(0, 0, -0.0225);
    const m = new T.Mesh(geo, engine.mode === 'wireframe' ? new T.MeshBasicMaterial({ color: 0x78c8ff, wireframe: true }) : new T.MeshLambertMaterial({ color: 0x9a5b2e }));
    m.userData.parte = 'calcoPorta'; if (pk) { m.userData.pick = pk; engine._pickMeshes && engine._pickMeshes.push(m); }
    engine._group.add(m); rt.calcoPorta = m; return m;
  }
  const _q = {};
  function segmento(T, mesh, a, b) {
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, L = Math.max(1e-4, Math.hypot(dx, dy, dz));
    mesh.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); mesh.scale.set(L, 1, 1);
    if (!_q.v) { _q.v = new T.Vector3(); _q.x = new T.Vector3(1, 0, 0); }
    _q.v.set(dx / L, dy / L, dz / L); mesh.quaternion.setFromUnitVectors(_q.x, _q.v);
  }
  function posar(engine, el, rt) {
    const M = rt.molaPorta, F = moldura(engine, el, rt), phi = Number.isFinite(rt.anguloAtualAnim) ? rt.anguloAtualAnim : anguloDe(el);
    if (M) {
      const G = geoLocal(phi, M.e, M.prof), T = M.T, w = (p) => F.mundo(p.x, p.z), top = F.topo;
      const c = w(G.corpo), u = F.dir(G.corpo.ux, G.corpo.uz);
      M.corpo.position.set(c.x, top - 0.012 - D.corpoA / 2, c.z); M.corpo.rotation.set(0, Math.atan2(-u.z, u.x), 0);
      const P = w(G.P), K = w(G.K), Q = w(G.Q), yP = top - 0.004, yQ = top + D.sapDy;
      M.pin.position.set(P.x, yP, P.z); M.cot.position.set(K.x, (yP + yQ) / 2 + 0.004, K.z);
      segmento(T, M.b1, { x: P.x, y: yP + 0.006, z: P.z }, { x: K.x, y: (yP + yQ) / 2 + 0.006, z: K.z });
      segmento(T, M.b2, { x: K.x, y: (yP + yQ) / 2 + 0.002, z: K.z }, { x: Q.x, y: yQ, z: Q.z });
      const ex = F.dir(1, 0); M.sap.position.set(Q.x, yQ, Q.z); M.sap.rotation.set(0, Math.atan2(-ex.z, ex.x), 0);
    }
    if (el.calcada) {
      const m = rt.calcoPorta || montarCalco(engine, el, rt), C = calcoLocal(Number.isFinite(+el.anguloCalco) ? +el.anguloCalco : phi, F.w), p = F.mundo(C.x, C.z), n = F.dir(C.nx, C.nz);
      m.visible = true; m.position.set(p.x, F.base - 0.003, p.z); m.rotation.set(0, Math.atan2(-n.z, n.x), 0);
    } else if (rt.calcoPorta) rt.calcoPorta.visible = false;
  }
  /** Por quadro: pose da mola/calço e o fechamento automático. */
  function quadro(engine, dt) {
    const portas = engine.mapData && engine.mapData.portas; if (!portas || !engine._doorRuntime) return;
    const agora = performance.now() / 1000;
    for (const el of portas) {
      const rt = engine._doorRuntime.get(el.id); if (!rt || !rt.leafMesh || !rt.pivotInfo || rt.slide) continue;
      if (!el.molaAerea && !el.calcada && !rt.calcoPorta) continue;
      const alvo = anguloDe(el), cur = Number.isFinite(rt.anguloAtualAnim) ? rt.anguloAtualAnim : alvo;
      /* fechar a porta calçada (duplo clique) chuta o calço */
      if (el.calcada && rt._alvoAnt != null && rt._alvoAnt > 1 && alvo < 1 && (+el.anguloCalco || 0) > 5) { gravar(el.id, { calcada: false }); avisar('🧱 Calço chutado para fora — a porta fechou.'); }
      rt._alvoAnt = alvo;
      if (el.molaAerea && suporta(el)) {
        if (el.calcada || alvo <= 0.5 || rt._molaFechando) rt._molaT0 = 0;
        else if (Math.abs(cur - alvo) < 1) { if (!rt._molaT0) rt._molaT0 = agora; if (agora - rt._molaT0 >= ESPERA_S) fechar(el, rt, alvo); }
        else rt._molaT0 = 0;
      }
      if (rt._molaFechando && (cur <= 0.05 || alvo > 0.5)) {   /* chegou fechada, ou alguém abriu de novo no meio */
        rt._molaFechando = false; delete el._velocidadeGrausPorSeg;
      }
      if (rt.molaPorta || el.calcada || rt.calcoPorta) posar(engine, el, rt);
    }
  }
  function fechar(el, rt, alvo) {
    const tempo = Math.max(1, Math.min(30, +el.molaTempo || TEMPO_PADRAO));
    el._velocidadeGrausPorSeg = Math.max(4, alvo / tempo);   /* lido por Engine3D._updateDoorAnimations (velocidade só desta vez) */
    rt._molaFechando = true; rt._molaT0 = 0;
    gravar(el.id, { anguloAbertura: 0, aberta: false });
  }

  const E = window.Engine3D;
  if (E && E.prototype && !E.prototype._portaMola) {
    E.prototype._portaMola = true;
    const b0 = E.prototype._buildDoorOrWindowMesh;
    E.prototype._buildDoorOrWindowMesh = function (el, kind, mapData) {
      const r = b0.apply(this, arguments);
      if (kind === 'porta' && el && (el.molaAerea || el.calcada) && suporta(el) && this._doorRuntime) {
        const rt = this._doorRuntime.get(el.id);
        if (rt && rt.leafMesh && rt.pivotInfo && !rt.slide) { try { if (el.molaAerea) montar(this, el, rt); posar(this, el, rt); } catch (e) { console.warn('[Mola aérea]', e); } }
      }
      return r;
    };
    const a0 = E.prototype._updateDoorAnimations;
    E.prototype._updateDoorAnimations = function (dt) { const r = a0 ? a0.call(this, dt) : undefined; try { quadro(this, dt); } catch (e) { /* nunca derruba o laço */ } return r; };
  }

  // ─────────────────────────── E no 3D: calçar / descalçar ───────────────────────────
  function instalarInteracao() {
    const I = window.Interacao; if (!I || !I.registrar) return false; if (I._calco) return true; I._calco = true;
    I.registrar({ id: 'calco', prioridade: 6, alvo(m, view) {
      const pk = m && m.malha && m.malha.userData && m.malha.userData.pick; if (!pk || pk.type !== 'porta' || !pk.ref) return null;
      const eng = view && view._engine, el = (eng && eng.mapData && (eng.mapData.portas || []).find((d) => d.id === pk.ref.id)) || pk.ref, rt = eng && eng._doorRuntime && eng._doorRuntime.get(el.id);
      const noCalco = m.malha.userData.parte === 'calcoPorta';
      if (!rt || !rt.leafMesh || rt.slide || !suporta(el) || (!el.molaAerea && !noCalco && !el.calcada)) return null;
      return { rotulo: el.calcada ? 'tirar o calço da porta' : 'calçar a porta (a mola não fecha)', executar: () => {
        if (el.calcada) { gravar(el.id, { calcada: false }); avisar(el.molaAerea ? '🧱 Calço retirado — a mola vai fechar a porta.' : '🧱 Calço retirado.'); return; }
        const cur = Number.isFinite(rt.anguloAtualAnim) ? rt.anguloAtualAnim : anguloDe(el);
        if (cur < 10) { avisar('Abra a porta antes de calçar (duplo clique na folha).'); return; }
        const a = Math.round(cur); delete el._velocidadeGrausPorSeg; rt._molaFechando = false;
        gravar(el.id, { calcada: true, anguloCalco: a, anguloAbertura: a, aberta: true }); avisar('🧱 Porta calçada a ' + a + '° — a mola não fecha.');
      } };
    } });
    return true;
  }
  if (!instalarInteracao()) { const iv = setInterval(() => { if (instalarInteracao()) clearInterval(iv); }, 500); }

  // ─────────────────────────── 2D: símbolo e fechamento sem o 3D ───────────────────────────
  /** Folha principal em coordenadas da porta (m): { hx, w, hs, e, ang }. */
  function folhaPrincipal(door) {
    const W = door.largura || 0.8, hs = door.abertura === 'esquerda' ? -1 : 1, ang = anguloDe(door), PR = window.PortasReais, MD = window.MetalDoors;
    if (PR && PR.eh && PR.eh(door) && PR.folhasGeo) { const f = PR.folhasGeo(door)[0]; if (f) return Object.assign({}, f); }
    if (MD && MD.ehMetal && MD.ehMetal(door) && MD.MODELOS && MD.MODELOS[door.tipo]) {
      const m = MD.MODELOS[door.tipo], sx = W / m.W, b = m.batente || 0, soma = m.folhas.reduce((a, f) => a + f.w, 0), kF = Math.min(1, (m.W - 2 * b) / soma);
      return { hx: hs * (m.W / 2 - b) * sx, w: m.folhas[0].w * kF * sx, hs, e: m.esp || 0.04, ang };
    }
    return { hx: hs * W / 2, w: W, hs, e: 0.04, ang };
  }
  function profParede(door) {
    const M = window.MapView && MapView._map, w = M && door.parentWallId ? (M.walls || []).find((x) => x.id === door.parentWallId) : null;
    return Math.max(0.035, Math.min(0.3, (w && w.espessura) || 0.12));
  }
  /** Símbolo padrão (igual ao de mapview.js _drawDoorShape) — usado quando a porta ganha mola/calço e nenhum outro desenho tratou dela. */
  function simboloPadrao(ctx, door, L, cor) {
    const sw = door.sentidoAbertura === 'tras' ? -1 : 1; if (sw < 0) ctx.scale(1, -1);
    const hingeX = door.abertura === 'esquerda' ? -L / 2 : L / 2, fechado = door.abertura === 'esquerda' ? 0 : Math.PI, aberto = Math.PI / 2;
    ctx.strokeStyle = cor; ctx.lineWidth = 1.5; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.arc(hingeX, 0, L, Math.min(fechado, aberto), Math.max(fechado, aberto), false); ctx.stroke(); ctx.setLineDash([]);
    const a = fechado + (aberto - fechado) * anguloDe(door) / 90; ctx.beginPath(); ctx.moveTo(hingeX, 0); ctx.lineTo(hingeX + L * Math.cos(a), L * Math.sin(a)); ctx.stroke();
    if (sw < 0) ctx.scale(1, -1);
  }
  /** Mola (corpo + braço) e calço por cima do símbolo, na mesma geometria do 3D. ctx: coordenadas da porta (px), sem o espelho do lado. */
  function sobreposicao(ctx, door, L) {
    const W = door.largura || 0.8, k = L / W, sw = door.sentidoAbertura === 'tras' ? -1 : 1, f = folhaPrincipal(door), hs = f.hs;
    if (sw < 0) ctx.scale(1, -1);
    const px = (X, Z) => [(f.hx - hs * X) * k, Z * k];   /* local da dobradiça → coordenadas da porta (x ao longo do vão, y = lado que abre) */
    if (door.molaAerea) {
      const G = geoLocal(f.ang, f.e, profParede(door)), c = G.corpo, nx = -c.uz, nz = c.ux;
      const cs = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => px(c.x + c.ux * a * D.corpoL / 2 + nx * b * D.corpoP / 2, c.z + c.uz * a * D.corpoL / 2 + nz * b * D.corpoP / 2));
      ctx.fillStyle = '#b8bdc3'; ctx.strokeStyle = '#2a2c30'; ctx.lineWidth = 1;
      ctx.beginPath(); cs.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); ctx.fill(); ctx.stroke();
      const P = px(G.P.x, G.P.z), K = px(G.K.x, G.K.z), Q = px(G.Q.x, G.Q.z);
      ctx.lineWidth = Math.max(1.2, 0.012 * k); ctx.beginPath(); ctx.moveTo(P[0], P[1]); ctx.lineTo(K[0], K[1]); ctx.lineTo(Q[0], Q[1]); ctx.stroke();
      ctx.fillStyle = '#2a2c30'; [P, K, Q].forEach((p) => { ctx.beginPath(); ctx.arc(p[0], p[1], Math.max(1.5, 0.01 * k), 0, Math.PI * 2); ctx.fill(); });
    }
    if (door.calcada) {
      const C = calcoLocal(Number.isFinite(+door.anguloCalco) ? +door.anguloCalco : f.ang, f.w), a = px(C.x - C.nx * 0.07, C.z - C.nz * 0.07), b = px(C.x + C.nx * 0.07, C.z + C.nz * 0.07);
      const t = Math.max(3, 0.045 * k) / 2, dx = b[0] - a[0], dy = b[1] - a[1], Ld = Math.hypot(dx, dy) || 1, ox = -dy / Ld * t, oy = dx / Ld * t;
      ctx.fillStyle = '#9a5b2e'; ctx.strokeStyle = '#4a2a12'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0] + ox, b[1] + oy); ctx.lineTo(b[0] - ox, b[1] - oy); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    if (sw < 0) ctx.scale(1, -1);
  }
  function gancho2D() {
    const MD = window.MetalDoors; if (!MD || MD._mola) return !!MD; MD._mola = true;
    const d0 = MD.desenho2D;
    MD.desenho2D = function (ctx, door, larguraPx, cor) {
      const r = d0.call(this, ctx, door, larguraPx, cor);
      if (!(door && (door.molaAerea || door.calcada) && suporta(door))) return r;
      try { if (!r) simboloPadrao(ctx, door, larguraPx, cor); sobreposicao(ctx, door, larguraPx); } catch (e) { /* ignora */ }
      return true;
    };
    return true;
  }
  /* por último (depois de portas-reais.js, que se registra no DOMContentLoaded): assim a mola/calço aparece sobre qualquer desenho de porta */
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(gancho2D, 0)); else setTimeout(gancho2D, 0);

  /* Sem o "Ver em 3D" aberto, a mola também fecha a porta no mapa 2D (mesma espera e mesma velocidade). */
  const est2D = new Map();
  /* [374ª A] offsetParent obrigava o navegador a refazer o layout a cada 0,25 s (~50 ms a cada 2 s com a CPU lenta e uma janela aberta); a classe
     fora3d362 do <body> (App362, sem medir nada na tela) diz o mesmo. */
  function em3D() { const V = window.View3D; if (!(V && V._engine && V._engine.scene && V._container && V._container.isConnected)) return false; const b = document.body; if (b && window.App362) return !b.classList.contains('fora3d362'); return V._container.offsetParent !== null; }
  let tAnt = performance.now();
  setInterval(() => {
    const agora = performance.now(), dt = Math.min(0.5, (agora - tAnt) / 1000); tAnt = agora;
    const MV = window.MapView; if (!MV || !MV._map || em3D()) { est2D.clear(); return; }
    let mudou = false, salvar = false;
    (MV._map.portas || []).forEach((d) => {
      if (!d.molaAerea || d.calcada || !suporta(d)) { est2D.delete(d.id); return; }
      const ang = anguloDe(d); if (ang <= 0.5) { est2D.delete(d.id); return; }
      let s = est2D.get(d.id); if (!s) { est2D.set(d.id, { t0: agora, ang }); return; }
      if (!s.fechando) { if (Math.abs(ang - s.ang) > 0.5) { s.t0 = agora; s.ang = ang; } if ((agora - s.t0) / 1000 >= ESPERA_S) { s.fechando = true; s.vel = Math.max(4, ang / Math.max(1, Math.min(30, +d.molaTempo || TEMPO_PADRAO))); } return; }
      s.ang = Math.max(0, ang - s.vel * dt); d.anguloAbertura = Math.round(s.ang * 10) / 10; mudou = true;
      if (s.ang <= 0) { d.anguloAbertura = 0; d.aberta = false; est2D.delete(d.id); salvar = true; const cb = MV._doorPanelEl && MV._doorPanelEl.isConnected && MV._doorPanelEl.dataset.entityId === String(d.id) && MV._doorPanelEl.querySelector('#porta-aberta'); if (cb) cb.checked = false; }
    });
    if (mudou) MV._redrawDirty = true;
    if (salvar) { try { MV._saveMap && MV._saveMap(); } catch (e) { /* ignora */ } }
  }, 100);

  // ─────────────────────────── painel da porta (2D e 3D) ───────────────────────────
  function painelHtml(d) {
    if (!suporta(d)) return '';
    const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    return `<div class="map-panel-field porta-molaPorta" style="display:flex; flex-direction:column; gap:2px; align-items:stretch">
      <span title="Mola aérea de braço articulado no alto da folha: a porta aberta volta sozinha (cerca de 2 s depois de parar), a não ser que esteja calçada">Mola aérea</span>
      <label title="Corpo da mola no alto da folha, perto da dobradiça, e braço articulado até o marco (do lado para onde a folha abre)"><input type="checkbox" id="porta-molaPorta" ${d.molaAerea ? 'checked' : ''}> 🦾 Braço de mola aérea (fecha sozinha)</label>
      ${d.molaAerea ? `<label class="map-panel-field" style="margin-top:2px" title="Tempo que a mola leva para fechar a porta toda aberta (90°)"><span>Tempo para fechar (s)</span><input type="number" step="0.5" min="1" max="30" id="porta-mola-tempo" value="${esc(+d.molaTempo || TEMPO_PADRAO)}"></label>` : ''}
      <label title="Calço de borracha no chão, sob a ponta da folha: segura a porta onde está (a mola não fecha). No 3D: E na porta com mola; fechar a porta calçada chuta o calço"><input type="checkbox" id="porta-calcoPorta" ${d.calcada ? 'checked' : ''}> 🧱 Calçada (calço no chão — não volta)</label>
    </div>`;
  }
  function ligarPainel(panel, d, salvar, refrescar) {
    const grav = (patch) => { salvar(patch); try { gravar(d.id, patch); } catch (e) { /* ignora */ } };
    panel.querySelector('#porta-molaPorta')?.addEventListener('change', (e) => { grav({ molaAerea: e.target.checked }); if (refrescar) refrescar(); });
    panel.querySelector('#porta-mola-tempo')?.addEventListener('input', (e) => { const v = parseFloat(e.target.value); if (Number.isFinite(v)) grav({ molaTempo: Math.max(1, Math.min(30, v)) }); });
    panel.querySelector('#porta-calcoPorta')?.addEventListener('change', (e) => {
      if (e.target.checked) { const atual = (window.MapView && MapView._map && (MapView._map.portas || []).find((x) => x.id === d.id)) || d; grav({ calcada: true, anguloCalco: Math.round(anguloDe(atual)) }); }
      else grav({ calcada: false });
    });
  }

  window.PortaMola = { D, geoLocal, calcoLocal, suporta, folhaPrincipal, painelHtml, ligarPainel, quadro, anguloDe };
})();
