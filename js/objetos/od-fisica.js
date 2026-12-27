/* =====================================================================================================================
 * [207ª] FÍSICA LEVE DO CENÁRIO (prompt 8, item 4) — chave global PerformanceConfigManager.flags.isPhysicsEnabled.
 *
 * LIGADA:
 *   • OBJETOS SOLTOS (cones, lixeiras, cadeiras, caixas, plantas, extintores, poltronas, bebedouros, ventiladores…) no chão viram
 *     corpos rígidos 2D (posição x/z + giro em y + tombamento): quem esbarra (você andando, o carro que você dirige, os carros que
 *     dirigem sozinhos, os visitantes da garagem) transfere impulso pela conservação do momento com perda (e = 0,3):
 *         v_obj = (1 + e) · m_outro / (m_obj + m_outro) · (v_outro · n̂)          n̂ = normal do contato
 *     e o objeto desliza com atrito de Coulomb: |v| ← max(0, |v| − μ·g·dt) (μ: plástico/borracha 0,5–0,6; metal 0,4; madeira 0,4).
 *     Objeto alto e leve (cone, lixeira, extintor, planta, cadeira) tomba se o impacto passar de ~2,5 m/s (gira 90° em 0,35 s em
 *     torno do eixo perpendicular ao impacto). Paredes do mapa refletem o movimento (e = 0,3); objetos soltos se empurram entre si.
 *     Quando param, a posição/ângulo/tombamento é gravada no mapa (gravação "da simulação", no máximo a cada 30 s).
 *   • SUSPENSÃO dos carros: mola + amortecedor na carroceria (f ≈ 1,3 Hz, ζ ≈ 0,35): ÿ = −ω²·y − 2ζω·ẏ + perturbação (degraus da
 *     rampa/passagem de nível, frenagens, batidas) → a carroceria balança e assenta.
 *   • ENTULHO: no desabamento (DestructionEngine) blocos de concreto (InstancedMesh, 1 desenho só) caem sob g = 9,81 m/s², quicam no
 *     chão (e = 0,25) e param com atrito; ficam no chão até sair do 3D.
 *   • Carros/visitantes empurram você para fora do caminho.
 * DESLIGADA: nada disso é calculado (objetos e carrocerias ficam estáticos; os carros só batem em paredes e prédios).
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const cl = (v, a, b) => Math.max(a, Math.min(b, v)), G = 9.81, TAU = Math.PI * 2;
  const PCM = () => window.PerformanceConfigManager;
  if (PCM() && PCM().PADRAO && PCM().PADRAO.isPhysicsEnabled == null) PCM().PADRAO.isPhysicsEnabled = true;
  const ligada = () => { const P = PCM(); return !P || P.flags.isPhysicsEnabled !== false; };

  /* massa (kg), raio de contato (m), atrito μ, altura (tomba?) */
  const SOLTOS = {
    cone: [4, 0.22, 0.6, true], lixeira: [6, 0.25, 0.5, true], lixeira_pedal: [3, 0.18, 0.5, true], cadeira: [7, 0.32, 0.45, true], poltrona: [25, 0.45, 0.45, false],
    'caixa-generica': [5, 0.3, 0.45, false], planta: [6, 0.25, 0.5, true], extintor: [12, 0.15, 0.4, true], 'caixa-som': [3, 0.15, 0.5, false], ventilador: [5, 0.25, 0.5, true],
    bebedouro: [15, 0.25, 0.45, true], banco_praca: [45, 0.9, 0.5, false], 'robo-limpeza': [4, 0.18, 0.4, false], estabilizador: [3, 0.12, 0.5, false], arquivo: [40, 0.35, 0.4, false],
    'caixa_inspecao': [0, 0, 0, false],
  };
  const corpos = new Map();   /* id → corpo */
  let _eng = null, _tSalvar = 0, _cam0 = null, _sujo = false;

  function nosDe(eng, obj) {
    if (window.Desempenho) return window.Desempenho.nos(eng, obj).slice();   /* [241ª] índice objeto → nós (refeito só quando a cena muda) em vez de varrer a cena por objeto */
    const out = []; (eng._group ? eng._group.children : []).forEach((n) => { let ok = n.userData && n.userData.pick && n.userData.pick.ref === obj; if (!ok && n.traverse) n.traverse((x) => { if (!ok && x.userData && x.userData.pick && x.userData.pick.ref === obj) ok = true; }); if (ok) out.push(n); });
    return out;
  }
  function corpoDe(eng, o) {
    let c = corpos.get(o.id); if (c && c.o === o && c.nos.length && c.nos.every((n) => n.parent)) return c;
    const s = SOLTOS[o.tipo]; if (!s || !s[0]) return null;
    const nos = nosDe(eng, o); if (!nos.length) return null;
    c = { o, nos, m: s[0], r: s[1] * Math.max(1, Math.min(2.5, Math.max(+o.largura || 0, +o.profundidade || 0) / (2 * s[1]) || 1)), mu: s[2], tomba: s[3], vx: 0, vz: 0, w: 0, base: nos.map((n) => ({ x: n.position.x, y: n.position.y, z: n.position.z, ry: n.rotation.y })), x0: o.x, z0: o.y, a0: o.angulo || 0, tomb: o.tombado || null, tt: o.tombado ? 1 : 0 };
    corpos.set(o.id, c); return c;
  }
  /** Aplica a posição atual do objeto (x/z/ângulo/tombamento) às malhas, relativa ao estado em que foram montadas. */
  function aplicar(c) {
    const o = c.o, dx = o.x - c.x0, dz = o.y - c.z0, da = (o.angulo || 0) - c.a0;
    c.nos.forEach((n, i) => {
      const b = c.base[i]; n.rotation.order = 'YXZ'; n.position.set(b.x + dx, b.y, b.z + dz); n.rotation.y = b.ry - da;
      if (c.tomb) { const k = c.tt, rel = c.tomb.dir - (o.angulo || 0); n.rotation.x = (Math.PI / 2) * k * Math.sin(rel); n.rotation.z = -(Math.PI / 2) * k * Math.cos(rel); n.position.y = b.y + c.r * k * 0.9; }   /* topo vai para a direção do impacto: local (cos rel, sin rel) */
    });
  }
  /** Impulso num corpo: (vx, vz) da "outra" coisa, massa dela, normal (nx, nz) do contato (aponta para o corpo). */
  function bater(c, vx, vz, m2, nx, nz) {
    const vn = vx * nx + vz * nz - (c.vx * nx + c.vz * nz); if (vn <= 0) return 0;
    const j = (1 + 0.3) * m2 / (c.m + m2) * vn, lat = (Math.random() - 0.5) * 0.6 * j;   /* desvio lateral aleatório (±30 %): o objeto é jogado para o lado, não empurrado em linha reta */
    c.vx += j * nx - lat * nz; c.vz += j * nz + lat * nx; c.w += (Math.random() - 0.5) * j * 1.5; c.ativo = true; c.ultimo = performance.now();
    if (c.tomba && !c.tomb && j > 2.5) { c.tomb = { dir: Math.atan2(nz, nx) }; c.tt = 0; c.o.tombado = c.tomb; }
    return j;
  }
  /** Retângulo orientado de um carro (mapa) com a velocidade do mundo. */
  function obbCarroMapa(o) { const d = window.ObjDet && ObjDet.REG.carro, m = d && d.modelos[ObjDet.modeloDe(o)], L = Math.max(+o.largura || 0, +o.profundidade || 0) || (m ? m.L : 4.2), W = Math.min(+o.largura || 9, +o.profundidade || 9) || (m ? m.W : 1.8), a = o.angulo || 0, v = o._velocidade || 0; return { x: o.x, z: o.y, ang: a, hx: L / 2, hz: Math.min(W, 3) / 2, vx: Math.cos(a) * v, vz: Math.sin(a) * v, m: (m && m.massa) || 1300, y: (o.elevacao || 0) }; }
  /** Todos os veículos em movimento (mapa + visitantes da garagem + quem mais se registrar em ODFisica.fontes). */
  function veiculos(map) {
    const out = [], n = (map.objects || []).length; let C = veiculos._c; if (!C || C.m !== map || C.n !== n || performance.now() - C.t > 3000) C = veiculos._c = { m: map, n, t: performance.now(), carros: (map.objects || []).filter((o) => o.tipo === 'carro') };   /* [241ª] carros do mapa: lista refeita só quando o nº de objetos muda */
    C.carros.forEach((o) => { out.push(Object.assign(obbCarroMapa(o), { o })); });
    if (window.ODGaragem && ODGaragem.obbs) ODGaragem.obbs().forEach((b) => out.push(b));
    fontes.forEach((f) => { try { (f() || []).forEach((b) => out.push(b)); } catch (e) { /* ignora */ } });
    return out;
  }
  const fontes = [];
  /** Círculo (x,z,r) × retângulo orientado: devolve a normal (para fora do retângulo) e a penetração, ou null. */
  function circRet(x, z, r, B) {
    const ca = Math.cos(B.ang), sa = Math.sin(B.ang), dx = x - B.x, dz = z - B.z, lx = dx * ca + dz * sa, lz = -dx * sa + dz * ca;
    const qx = cl(lx, -B.hx, B.hx), qz = cl(lz, -B.hz, B.hz), ex = lx - qx, ez = lz - qz, d = Math.hypot(ex, ez);
    let nlx, nlz, pen; if (d > 1e-6) { if (d >= r) return null; nlx = ex / d; nlz = ez / d; pen = r - d; } else { const px = B.hx - Math.abs(lx), pz = B.hz - Math.abs(lz); if (px < pz) { nlx = Math.sign(lx) || 1; nlz = 0; pen = px + r; } else { nlx = 0; nlz = Math.sign(lz) || 1; pen = pz + r; } }
    return { nx: nlx * ca - nlz * sa, nz: nlx * sa + nlz * ca, pen };
  }

  // ─────────────────────────── entulho do desabamento ───────────────────────────
  const entulhos = [];
  function entulho(eng, x, z, W, D, H) {
    if (!ligada() || !eng || !eng.THREE) return; const T = eng.THREE, n = Math.round(cl(W * D / 20 + H * 0.8, 60, 400));
    const geo = new T.BoxGeometry(1, 1, 1), mat = new T.MeshStandardMaterial({ color: 0x8f9396, roughness: 0.95 }), im = new T.InstancedMesh(geo, mat, n);
    im.userData.parte = 'entulho_fisica'; im.frustumCulled = false; eng.scene.add(im);
    const P = []; for (let i = 0; i < n; i++) { const s = 0.4 + Math.random() * 1.6, a = Math.random() * TAU, rr = Math.random(); P.push({ x: x + (Math.random() - 0.5) * W, y: 2 + Math.random() * Math.min(H, 120), z: z + (Math.random() - 0.5) * D, vx: Math.cos(a) * (2 + rr * 6), vy: Math.random() * 2, vz: Math.sin(a) * (2 + rr * 6), s: [s * 1.4, s * 0.7, s], rx: Math.random() * 3, ry: Math.random() * 3, w: (Math.random() - 0.5) * 6, parado: false }); }
    entulhos.push({ im, P, t: 0, T, m4: new T.Matrix4(), q: new T.Quaternion(), e: new T.Euler(), v: new T.Vector3(), sc: new T.Vector3() });
  }
  function quadroEntulho(dt) {
    for (let k = entulhos.length - 1; k >= 0; k--) {
      const E = entulhos[k]; if (!E.im.parent) { E.im.geometry.dispose(); E.im.material.dispose(); entulhos.splice(k, 1); continue; }
      if (E.dormindo) continue; E.t += dt; let mov = 0;
      E.P.forEach((p, i) => {
        if (!p.parado) {
          p.vy -= G * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rx += p.w * dt; p.ry += p.w * 0.7 * dt; const piso = p.s[1] / 2;
          if (p.y < piso) { p.y = piso; if (Math.abs(p.vy) > 1.2) { p.vy = -p.vy * 0.25; p.w *= 0.6; } else p.vy = 0; const vh = Math.hypot(p.vx, p.vz), dv = 0.6 * G * dt; if (vh <= dv) { p.vx = p.vz = 0; } else { p.vx -= p.vx / vh * dv; p.vz -= p.vz / vh * dv; } if (!p.vy && !p.vx && !p.vz) { p.parado = true; p.w = 0; } }
          mov++;
        }
        E.e.set(p.rx, p.ry, 0); E.q.setFromEuler(E.e); E.v.set(p.x, p.y, p.z); E.sc.set(p.s[0], p.s[1], p.s[2]); E.m4.compose(E.v, E.q, E.sc); E.im.setMatrixAt(i, E.m4);
      });
      E.im.instanceMatrix.needsUpdate = true; if (!mov || E.t > 30) E.dormindo = true;
    }
  }

  // ─────────────────────────── laço por quadro ───────────────────────────
  function quadroFisica(dt, view, eng) {
    if (!eng || !view || !view._map) return; dt = Math.min(dt || 0.016, 0.1);   /* [378ª] real até 10 quadros por segundo (o limite de 0,05 s deixava tudo em câmera lenta abaixo de 20) */
    if (_eng !== eng) { corpos.clear(); _eng = eng; }
    if (!ligada()) { if (corpos.size) { corpos.forEach((c) => { c.vx = c.vz = c.w = 0; }); } return; }
    quadroFisica._tr = (quadroFisica._tr || 0) - dt; if (quadroFisica._tr <= 0) { quadroFisica._tr = 2; reaplicar(eng); }
    quadroEntulho(dt);
    const map = view._map, cam = view._camera, V = veiculos(map), soltos = candidatos(map, eng, cam, V);
    /* velocidade do jogador (diferença de posição) */
    let vp = { x: 0, z: 0 }; if (cam && !view._carroControlado) { if (_cam0) { vp.x = (cam.x - _cam0.x) / dt; vp.z = (cam.z - _cam0.z) / dt; if (Math.hypot(vp.x, vp.z) > 12) vp = { x: 0, z: 0 }; } _cam0 = { x: cam.x, z: cam.z }; }
    const pes = cam ? cam.y - (view.EYE_HEIGHT || 1.65) : 0;
    soltos.forEach((o) => {
      const c = corpoDe(eng, o); if (!c) return; const base = (o.piso || 0) * ((map.alturaPiso) || 2.8) + (+o.elevacao || 0);
      if (cam && !view._carroControlado && !(view._sentado && view._sentado.o === o) && Math.abs(pes - base) < 1.0) {   /* [222ª] sentado nela: não empurra a própria cadeira */ const dx = o.x - cam.x, dz = o.y - cam.z, d = Math.hypot(dx, dz), rr = c.r + 0.32; if (d < rr && d > 1e-4) { bater(c, vp.x, vp.z, 75, dx / d, dz / d); o.x = cam.x + dx / d * rr; o.y = cam.z + dz / d * rr; c.ativo = true; } }
      V.forEach((B) => { if (Math.abs((B.y || 0) - base) > 1.2) return; const h = circRet(o.x, o.y, c.r, B); if (!h) return; bater(c, B.vx, B.vz, B.m || 1300, h.nx, h.nz); o.x += h.nx * h.pen; o.y += h.nz * h.pen; c.ativo = true; });
    });
    /* integra os corpos ativos: atrito, paredes, entre si */
    const walls = (view._analyzedWalls || map.walls || []);
    corpos.forEach((c) => {
      const o = c.o; if (!c.ativo && !(c.tomb && c.tt < 1)) return;
      if (c.tomb && c.tt < 1) c.tt = Math.min(1, c.tt + dt / 0.35);
      const v = Math.hypot(c.vx, c.vz), dv = c.mu * G * dt; if (v <= dv) { c.vx = c.vz = 0; } else { c.vx -= c.vx / v * dv; c.vz -= c.vz / v * dv; }
      c.w *= Math.max(0, 1 - 3 * dt); o.x += c.vx * dt; o.y += c.vz * dt; o.angulo = (o.angulo || 0) + c.w * dt;
      const an378 = (window.Mapping && Mapping.andarEfetivo ? Mapping.andarEfetivo(o) : o.piso || 0);   /* [378ª] no prédio de peças a parede tem o piso do andar e o objeto tem piso 0: a cadeira empurrada atravessava as paredes de cima */
      walls.forEach((w) => { if ((w.piso || 0) !== an378) return; const ex = w.x2 - w.x1, ez = w.y2 - w.y1, l2 = ex * ex + ez * ez; if (!l2) return; const t = cl(((o.x - w.x1) * ex + (o.y - w.y1) * ez) / l2, 0, 1), qx = w.x1 + ex * t, qz = w.y1 + ez * t, dx = o.x - qx, dz = o.y - qz, d = Math.hypot(dx, dz), rr = c.r + (w.espessura || 0.12) / 2; if (d < rr && d > 1e-5) { const nx = dx / d, nz = dz / d, vn = c.vx * nx + c.vz * nz; o.x = qx + nx * rr; o.y = qz + nz * rr; if (vn < 0) { c.vx -= 1.3 * vn * nx; c.vz -= 1.3 * vn * nz; } } });
      corpos.forEach((c2) => { if (c2 === c) return; const dx = c2.o.x - o.x, dz = c2.o.y - o.y, d = Math.hypot(dx, dz), rr = c.r + c2.r; if (d < rr && d > 1e-4) { const nx = dx / d, nz = dz / d, pen = (rr - d) / 2; o.x -= nx * pen; o.y -= nz * pen; c2.o.x += nx * pen; c2.o.y += nz * pen; bater(c2, c.vx, c.vz, c.m, nx, nz); } });
      aplicar(c);
      if (!c.vx && !c.vz && (!c.tomb || c.tt >= 1)) { c.ativo = false; _sujo = true; }
    });
    /* veículos em movimento empurram você para fora do caminho */
    /* [379ª] quem vai sentado dentro do veículo não é pedestre: no táxi, no ônibus e no caminhão o próprio veículo empurrava a câmera para fora e avisava "Cuidado com os carros!" a cada 4 s */
    if (cam && !view._carroControlado && !view._passageiro && !view._sentado) V.forEach((B) => { if (B.semAviso || Math.hypot(B.vx, B.vz) < 0.3 || Math.abs((B.y || 0) - pes) > 1.2) return; const h = circRet(cam.x, cam.z, 0.32, B); if (!h) return; cam.x += h.nx * (h.pen + 0.05); cam.z += h.nz * (h.pen + 0.05); if (!quadroFisica._t || performance.now() - quadroFisica._t > 4000) { quadroFisica._t = performance.now(); if (window.Utils && Utils.toast) Utils.toast('⚠️ Cuidado com os carros!', { duration: 1600 }); } });
    _tSalvar -= dt; if (_sujo && _tSalvar <= 0) { _tSalvar = 5; _sujo = false; salvar(); }
  }
  /** [241ª] Objetos soltos que podem levar empurrão AGORA: perto do jogador (30 m) ou de um veículo andando (20 m), MONTADOS na cena e no
   *  setor carregado. Antes: as 4.090 cadeiras do campus inteiro, todo quadro — cada uma procurando as malhas pela cena inteira (11 s/quadro
   *  no Chromium por software). A lista dos soltos do mapa é refeita só quando o nº de objetos muda. */
  function candidatos(map, eng, cam, V) {
    const n = (map.objects || []).length; let C = candidatos._c;
    if (!C || C.m !== map || C.n !== n || performance.now() - C.t > 3000) { C = candidatos._c = { m: map, n, t: performance.now(), lista: (map.objects || []).filter((o) => SOLTOS[o.tipo] && SOLTOS[o.tipo][0] && (+o.elevacao || 0) < 0.4) }; }
    const mov = V.filter((B) => Math.hypot(B.vx || 0, B.vz || 0) > 0.3), D2 = window.Desempenho, out = [];
    for (let i = 0; i < C.lista.length; i++) {
      const o = C.lista[i]; let perto = cam && Math.abs(o.x - cam.x) < 30 && Math.abs(o.y - cam.z) < 30;
      if (!perto) for (let j = 0; j < mov.length; j++) { if (Math.abs(o.x - mov[j].x) < 20 && Math.abs(o.y - mov[j].z) < 20) { perto = true; break; } }
      if (!perto && !corpos.has(o.id)) continue;
      if (D2 && (!D2.logicaAtiva(eng, o) || !D2.montado(eng, o))) continue;
      out.push(o);
    }
    return out;
  }
  function salvar() {
    if (!window.InfraTipos || !InfraTipos.paraTodos) return;
    corpos.forEach((c) => { const o = c.o; InfraTipos.paraTodos(o.id, (x) => { if (x === o) return; x.x = o.x; x.y = o.y; x.angulo = o.angulo; if (o.tombado) x.tombado = o.tombado; }); });
    InfraTipos.salvar(null, { simulacao: true });
  }
  /** Reaplica tombamentos gravados quando a cena 3D é montada (os objetos voltam deitados). */
  function reaplicar(eng) { if (!eng || !window.View3D || !View3D._map) return; (View3D._map.objects || []).forEach((o) => { if (!o.tombado || !SOLTOS[o.tipo]) return; const c = corpoDe(eng, o); if (c) { c.tomb = o.tombado; c.tt = 1; aplicar(c); } }); }

  // ─────────────────────────── suspensão (mola-amortecedor) ───────────────────────────
  const F_SUSP = 1.3, ZETA = 0.35, W_SUSP = TAU * F_SUSP;
  /** Integra a suspensão de um veículo: estado {y, v}; 'perturb' = impulso vertical (m/s) a somar. Devolve o deslocamento y (m). */
  function suspensao(est, dt, perturb) {
    if (!ligada()) { est.y = 0; est.v = 0; return 0; }
    if (perturb) est.v += perturb; const a = -W_SUSP * W_SUSP * est.y - 2 * ZETA * W_SUSP * est.v; est.v += a * dt; est.y += est.v * dt; est.y = cl(est.y, -0.12, 0.12); return est.y;
  }

  if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro) EnvironmentTimeSystem.porQuadro.push(quadroFisica);
  window.ODFisica = { get ligada() { return ligada(); }, ligar: (v) => PCM() && PCM().set({ isPhysicsEnabled: !!v }), SOLTOS, corpos, bater, entulho, suspensao, circRet, fontes, reaplicar, quadroFisica, _entulhos: entulhos };
})();
