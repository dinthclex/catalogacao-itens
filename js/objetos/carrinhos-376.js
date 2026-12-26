/* js/objetos/carrinhos-376.js — [376ª, lote 2] FÍSICA DOS CARRINHOS AUXILIARES (window.Carrinhos376).
 *
 * Pedido (verbatim): "Sobre os objetos 'Carrinho auxiliar / bancada móvel (laboratório, inox, utilitário, ferramentas, audiovisual)' (as 5
 *   VARIAÇÕES que há), certifique-se de que é possível ter a física de colisão fazendo com que eles andem. Sendo possível empurrar/puxar o
 *   carrinho e colocar/retirar objetos das susas estantes. As rodinhas de cada um devem girar e ter o gingado de movimento ao trocar de direção."
 *
 * Causa de não andarem: a física de objetos soltos (od-fisica.js) trata cada objeto como um CÍRCULO que escorrega com atrito de chão e só conhece
 * alguns tipos (cadeira, lixeira, cone…); o carrinho não estava na lista e as rodinhas eram peças soldadas ao corpo.
 *
 * Como funciona:
 *  • Corpo rígido retangular (posição + giro) com atrito de ROLAMENTO. Andar contra ele aplica um impulso no ponto de contato (no máximo a força
 *    de uma pessoa, 380 N): empurrado pelo meio, segue reto; empurrado pela ponta, gira. O contato usa a velocidade que você QUER ter (a do
 *    passo), e você só é segurado pelo que o carrinho não conseguir andar (parede atrás dele, por exemplo).
 *  • E › "segurar o carrinho": ele fica preso às suas mãos e vai junto para a frente, para trás (puxar) e nas curvas. E de novo solta.
 *  • Rodízios: os giratórios têm o eixo da roda ATRÁS do pino (rastro de 22 a 30 mm). A roda é um pêndulo puxado pela direção do movimento: ao
 *    mudar de direção ela dá a volta, passa do ponto e volta (o gingado). ψ'' = −ωₙ²·sen(ψ − ψ*) − 2ζωₙψ', ωₙ = 0,9·v/rastro, ζ = 0,22. A rotação da
 *    roda é o caminho andado dividido pelo raio. Os rodízios fixos seguram o carrinho de lado, como num carrinho de verdade.
 *  • Paredes, portas (aberta passa), janelas e móveis: as mesmas contas de colisão do personagem, testadas em 8 pontos do contorno.
 *  • O que está nas estantes vai junto. Ao parar, a posição do carrinho e das coisas é gravada no mapa.
 *  • Desligada a física (Configurações 3D), os carrinhos ficam parados.
 *  • [377ª] O contêiner de lixo de 1000 L (4 rodízios) usa a mesma física: ver ehCarro/massaDe. Pedido: "deve ser possível ter física. Mover o
 *    contêiner puxar/empurrar, abrir/fechar, colocar/retirar objetos dele."
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const TIPO = 'carrinho-auxiliar-357', cl = (v, a, b) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2, RP = 0.32, FMAX = 380;
  const MASSA = { laboratorio: 42, inox2: 16, utilitario3: 14, ferramentas: 38, audiovisual: 24 };
  /* [377ª] quem anda sobre rodízios: o carrinho auxiliar e o contêiner de 1000 L; a massa do contêiner conta o lixo e o que foi guardado dentro */
  const ehCarro = (o) => !!o && (o.tipo === TIPO || (o.tipo === 'conteiner-lixo' && (o.modelo || 'l1000') === 'l1000'));
  const massaDe = (o) => (o.tipo === TIPO ? MASSA[o.modelo] || 25 : 62 + (+o.lixo || 0) * 1.2 + (((o.conteudo375 || {}).dentro) || []).length * 3);
  const nomeC = (o) => (o.tipo === TIPO ? 'carrinho' : 'contêiner');
  const est = new Map();      /* id → estado vivo */
  const naCarona = new Set(); /* ids das coisas em cima do carrinho que está andando (não batem nele) */
  let seg = null, camAnt = null, engAnt = null, tVarre = 0, lista = [], mapaAnt = null, nAnt = -1;
  const toast = (t, d) => { try { window.Utils && Utils.toast(t, { duration: d || 2200 }); } catch (e) { /* ignora */ } };
  const fisica = () => !window.ODFisica || ODFisica.ligada;

  /* ─────────── peça: rodízio (P = Pecas; x, z = pino; h = altura do rodízio) ─────────── */
  function rodizio(P, K, x, z, h, giratorio, i, grande) {   /* [377ª] grande = rodízio de 200 mm (contêiner) */
    const ac = K.metal(0xb9bdc0, 0.35), bor = K.borracha(0x202122), cubo = K.plastico(0xd9dbdc, 0.5), e = grande ? 1.9 : 1, r = Math.min(grande ? 0.1 : 0.05, h * (grande ? 0.45 : 0.42)), tr = giratorio ? r * 0.55 : 0;
    P.caixa(0.075 * e, 0.004, 0.065 * e, x, h - 0.002, z, ac);   /* chapa parafusada no carrinho */
    if (giratorio) P.cil(0.019 * e, 0.019 * e, 0.007, x, h - 0.0075, z, ac, { seg: 12 });   /* pista de esferas */
    const yG = giratorio ? h - 0.011 : h - 0.004;
    P.sub(x, 0, z, { parte: 'rod376:' + i + ':' + (giratorio ? 'g' : 'f') + ':' + r + ':' + tr }, (Q) => {
      Q.caixa(0.052 * e, 0.004, 0.046 * e + tr, 0, yG - 0.002, -tr / 2, ac);   /* cabeça do garfo */
      [-1, 1].forEach((s) => Q.caixa(0.0035 * e, yG - 0.004 - r + 0.012, 0.03 * e, s * 0.0242 * e, (yG - 0.004 + r - 0.012) / 2, -tr, ac));   /* 2 abas do garfo até passar do eixo */
      Q.cilDeitado(0.0055 * e, 0.06 * e, 'x', 0, r, -tr, K.cromo(), { seg: 6 });
      Q.sub(0, r, -tr, { parte: 'roda376' }, (R) => {
        R.cilDeitado(r, 0.03 * e, 'x', 0, 0, 0, bor, { seg: grande ? 26 : 18 }); R.cilDeitado(r * 0.66, 0.034 * e, 'x', 0, 0, 0, cubo, { seg: 14 });
        [-1, 1].forEach((s) => { for (let k = 0; k < 3; k++) { const a = k / 3 * TAU; R.caixa(0.0016, r * 0.42, r * 0.16, s * 0.0174 * e, Math.cos(a) * r * 0.36, Math.sin(a) * r * 0.36, bor, { rx: a }); } });   /* 3 vãos do cubo: dá para ver a roda girar */
      });
    });
  }
  const semAssar = (g) => g.traverse((x) => { x.userData.semAssar = true; });
  function acharRodas(nos) {
    const L = []; nos.forEach((n) => n.traverse((x) => {
      const p = x.userData && x.userData.parte; if (!p || String(p).indexOf('rod376:') !== 0) return; const q = String(p).split(':'); let roda = null; x.traverse((y) => { if (y.userData && y.userData.parte === 'roda376') roda = y; }); if (!roda) return;
      semAssar(x); L.push({ g: x, roda, x: x.position.x, z: x.position.z, gira: q[2] === 'g', r: +q[3], tr: +q[4] || 0.02, i: +q[1] });
    })); return L;
  }

  /* ─────────── estado ─────────── */
  const aP = (m) => (m && m.alturaPiso) || 2.8, base = (m, o) => (o.piso || 0) * aP(m) + (+o.elevacao || 0);
  const nosDe = (eng, o) => (window.Desempenho ? Desempenho.nos(eng, o).slice() : (eng._group ? eng._group.children : []).filter((n) => n.userData && n.userData.pick && n.userData.pick.ref === o));
  function estado(eng, o) {
    let S = est.get(o.id); if (S && S.o === o && S.nos.length && S.nos.every((n) => n.parent)) return S;
    const nos = nosDe(eng, o); if (!nos.length) return null;
    const ant = S, rodas = acharRodas(nos);
    S = { o, nos, rodas, vx: ant ? ant.vx : 0, vz: ant ? ant.vz : 0, w: ant ? ant.w : 0, hx: (+o.largura || 0.8) / 2, hz: (+o.profundidade || 0.5) / 2, m: massaDe(o), ativo: ant ? ant.ativo : false, itens: [], ps: ant ? ant.ps : rodas.map((q) => ({ a: q.gira ? (q.i * 2.4) % TAU : 0, v: 0, rot: 0 })) };
    marcarBase(S, eng); est.set(o.id, S); pintarRodas(S); return S;
  }
  const guardaBase = (n) => ({ n, x: n.position.x, z: n.position.z, ry: n.rotation.y });
  function marcarBase(S) { S.x0 = S.o.x; S.z0 = S.o.y; S.a0 = S.o.angulo || 0; S.base = S.nos.map(guardaBase); }
  /** O que está nas estantes (centro dentro do contorno, apoiado entre a 1ª prateleira e pouco acima do tampo). */
  function pegarItens(S, map, eng) {
    const o = S.o, b0 = base(map, o), c = Math.cos(o.angulo || 0), s = Math.sin(o.angulo || 0), H = +o.altura || 0.9; S.itens.forEach((i) => naCarona.delete(i.o.id)); S.itens = [];
    (map.objects || []).forEach((q) => {
      if (q === o || ehCarro(q) || !(window.Mapping && Mapping.mesmoAndar ? Mapping.mesmoAndar(q, o) : (q.piso || 0) === (o.piso || 0))) return; const dx = q.x - o.x, dz = q.y - o.y; if (Math.abs(dx) > 1.2 || Math.abs(dz) > 1.2) return;
      const lx = dx * c + dz * s, lz = -dx * s + dz * c, y = base(map, q) - b0; if (Math.abs(lx) > S.hx + 0.03 || Math.abs(lz) > S.hz + 0.03 || y < 0.07 || y > H + 1.2) return;
      const nos = nosDe(eng, q); S.itens.push({ o: q, lx, lz, da: (q.angulo || 0) - (o.angulo || 0), base: nos.map(guardaBase) }); naCarona.add(q.id);
    });
    S.mt = S.m + S.itens.length * 2.5;
  }
  function acordar(S, map, eng) { if (S.ativo) return; S.m = massaDe(S.o); S.ativo = true; S.t = 0; marcarBase(S); pegarItens(S, map, eng); }
  function pintarRodas(S) { S.rodas.forEach((q, i) => { const p = S.ps[i]; if (!p) return; q.g.rotation.y = q.gira ? p.a : 0; q.roda.rotation.x = p.rot; }); }
  function aplicar(S) {
    const o = S.o, a = (o.angulo || 0), da = a - S.a0, c = Math.cos(da), s = Math.sin(da), C = Math.cos(a), N = Math.sin(a);
    const move = (b) => { const rx = b.x - S.x0, rz = b.z - S.z0; b.n.position.x = o.x + rx * c - rz * s; b.n.position.z = o.y + rx * s + rz * c; b.n.rotation.y = b.ry - da; };
    S.base.forEach(move); S.itens.forEach((i) => { i.o.x = o.x + i.lx * C - i.lz * N; i.o.y = o.y + i.lx * N + i.lz * C; i.o.angulo = a + i.da; i.base.forEach(move); });
  }
  const velEm = (S, rx, rz) => ({ x: S.vx - S.w * rz, z: S.vz + S.w * rx });
  function impulso(S, jx, jz, rx, rz) { const m = S.mt || S.m, I = m * (S.hx * S.hx + S.hz * S.hz) / 3; S.vx += jx / m; S.vz += jz / m; S.w += (rx * jz - rz * jx) / I; }

  /** Rodas: giro do garfo (com o gingado) e rotação da roda, pela velocidade de cada pino. */
  function rodas(S, dt) {
    const a = S.o.angulo || 0, c = Math.cos(a), s = Math.sin(a); let vivo = 0;
    S.rodas.forEach((q, i) => {
      const p = S.ps[i]; if (!p) return; const rx = q.x * c - q.z * s, rz = q.x * s + q.z * c, v = velEm(S, rx, rz), ux = v.x * c + v.z * s, uz = -v.x * s + v.z * c, vel = Math.hypot(ux, uz);
      if (q.gira) {
        const wn = Math.min(26, 0.9 * vel / q.tr), n = Math.max(1, Math.ceil(dt * wn / 0.25)), h = dt / n, alvo = vel > 0.01 ? Math.atan2(ux, uz) : p.a;
        for (let k = 0; k < n; k++) { p.v += (-wn * wn * Math.sin(p.a - alvo) - 2 * (0.22 * wn + 1.2) * p.v - S.w * 0) * h; p.a += p.v * h; }
        if (Math.abs(p.v) > 0.05) vivo++; p.rot += (ux * Math.sin(p.a) + uz * Math.cos(p.a)) / q.r * dt;
      } else p.rot += uz / q.r * dt;
    });
    pintarRodas(S); return vivo;
  }

  /* ─────────── colisão com o cenário: as contas do personagem, com um raio pequeno, em 8 pontos do contorno ─────────── */
  function colidir(S, view, map) {
    const o = S.o, a = o.angulo || 0, pes = base(map, o); let px = colidir._p; if (!px || px._v !== view) { px = colidir._p = Object.create(view); px._v = view; }
    px._camera = { x: o.x, y: pes + 1, z: o.y }; px._paredeConfig = Object.assign({}, view._paredeConfig || {}, { paredeColisaoLateral: true }); px.PLAYER_RADIUS = 0.04; px.EYE_HEIGHT = Math.max(0.5, (+o.altura || 0.9) - 0.1); px.STEP_MAX = 0.06; px._sentado = null; px._carroControlado = null; px._gravityEnabled = true;
    const f = 0.96, pts = [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, -1], [0, 1], [-1, 0], [1, 0]];
    pts.forEach(([ax, az]) => {
      const c = Math.cos(o.angulo || a), s = Math.sin(o.angulo || a), lx = ax * S.hx * f, lz = az * S.hz * f, rx = lx * c - lz * s, rz = lx * s + lz * c; let r; try { r = view._resolveCollision.call(px, o.x + rx, o.y + rz, pes); } catch (e) { return; } if (!r) return;
      const dx = r.x - (o.x + rx), dz = r.z - (o.y + rz), d = Math.hypot(dx, dz); if (d < 1e-4 || d > 0.6) return; const nx = dx / d, nz = dz / d; o.x += dx * 0.9; o.y += dz * 0.9;
      const v = velEm(S, rx, rz), vn = v.x * nx + v.z * nz; if (vn < 0) { const m = S.mt || S.m, I = m * (S.hx * S.hx + S.hz * S.hz) / 3, rn = rx * nz - rz * nx, j = -1.15 * vn / (1 / m + rn * rn / I); impulso(S, j * nx, j * nz, rx, rz); }
      S.encosta = performance.now();
    });
  }
  const obb = (S) => ({ x: S.o.x, z: S.o.y, ang: S.o.angulo || 0, hx: S.hx, hz: S.hz, vx: S.vx, vz: S.vz, m: S.mt || S.m, y: 0, semAviso: true, o: S.o });
  function carrinhosEntreSi(S, vivos) {
    vivos.forEach((B) => {
      if (B === S || (B.o.piso || 0) !== (S.o.piso || 0) || Math.hypot(B.o.x - S.o.x, B.o.y - S.o.y) > 0.1 + Math.hypot(S.hx, S.hz) + Math.hypot(B.hx, B.hz)) return; const a = S.o.angulo || 0, c = Math.cos(a), s = Math.sin(a);
      [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]].forEach(([ax, az]) => { const lx = ax * S.hx, lz = az * S.hz, rx = lx * c - lz * s, rz = lx * s + lz * c, h = ODFisica.circRet(S.o.x + rx, S.o.y + rz, 0.01, obb(B)); if (!h) return; const v = velEm(S, rx, rz), vn = (v.x - B.vx) * h.nx + (v.z - B.vz) * h.nz; S.o.x += h.nx * h.pen * 0.5; S.o.y += h.nz * h.pen * 0.5; if (vn >= 0) return; const j = -1.1 * vn / (1 / S.mt + 1 / (B.mt || B.m)); impulso(S, h.nx * j, h.nz * j, rx, rz); B.pend = { x: -h.nx * j, z: -h.nz * j, rx: S.o.x + rx - B.o.x, rz: S.o.y + rz - B.o.y }; });
    });
  }

  /* ─────────── laço por quadro ─────────── */
  function quadro(dt, view, eng) {
    if (!eng || !view || !view._map || !view._camera) return; const map = view._map, cam = view._camera; dt = Math.min(dt || 0.016, 0.1);   /* [378ª] real até 10 quadros por segundo (o limite de 0,05 s deixava tudo em câmera lenta abaixo de 20) */
    if (engAnt !== eng) { est.clear(); naCarona.clear(); engAnt = eng; seg = null; camAnt = null; tVarre = 0; }
    tVarre -= dt; if (tVarre <= 0 || mapaAnt !== map || nAnt !== (map.objects || []).length) { tVarre = 2; mapaAnt = map; nAnt = (map.objects || []).length; lista = (map.objects || []).filter(ehCarro); }
    if (!lista.length) { camAnt = null; return; }
    if (!fisica()) { seg = null; camAnt = null; return; }
    const pes = cam.y - (view.EYE_HEIGHT || 1.65), vp = camAnt ? { x: (cam.x - camAnt.x) / dt, z: (cam.z - camAnt.z) / dt } : { x: 0, z: 0 }; if (Math.hypot(vp.x, vp.z) > 9) { vp.x = vp.z = 0; }
    const livre = !view._carroControlado && !view._sentado, vivos = [];
    lista.forEach((o) => {
      const dcam = Math.hypot(o.x - cam.x, o.y - cam.z); let S = est.get(o.id); if (dcam > 12 && !(S && S.ativo)) return; S = estado(eng, o); if (!S) return; vivos.push(S);
      if (S.pend) { acordar(S, map, eng); impulso(S, S.pend.x, S.pend.z, S.pend.rx, S.pend.rz); S.pend = null; }
      const mesmo = Math.abs(pes - base(map, o)) < 1.0;
      if (seg && seg.id === o.id) { segurar(S, view, map, eng, dt, vp); return; }
      if (!livre || !mesmo || dcam > RP + 0.2 + Math.hypot(S.hx, S.hz)) return;
      const h = window.ODFisica && ODFisica.circRet(cam.x, cam.z, RP + 0.03, obb(S)); if (!h) return;   /* normal: do carrinho para você */
      const rx = cam.x - h.nx * (RP + 0.03 - h.pen) - o.x, rz = cam.z - h.nz * (RP + 0.03 - h.pen) - o.y, v = velEm(S, rx, rz), vn = (vp.x - v.x) * -h.nx + (vp.z - v.z) * -h.nz;
      if (vn > 0.02) { acordar(S, map, eng); const m = S.mt || S.m, I = m * (S.hx * S.hx + S.hz * S.hz) / 3, rn = rx * h.nz - rz * h.nx, j = Math.min(vn / (1 / m + rn * rn / I), FMAX * dt); impulso(S, -h.nx * j, -h.nz * j, rx, rz); }
      S.sai = h;
    });
    vivos.forEach((S) => {
      if (S.ativo) {
        const o = S.o, a = o.angulo || 0, c = Math.cos(a), s = Math.sin(a), v = Math.hypot(S.vx, S.vz), dv = 0.22 * dt + v * 0.35 * dt; if (v <= dv) { S.vx = S.vz = 0; } else { S.vx -= S.vx / v * dv; S.vz -= S.vz / v * dv; }
        S.w *= Math.max(0, 1 - 1.6 * dt); if (Math.abs(S.w) < 0.01 && v < 0.02) S.w = 0; S.w = cl(S.w, -3, 3);
        const fx = S.rodas.filter((q) => !q.gira); if (fx.length && !(seg && seg.id === o.id)) { const fz = fx[0].z, rx = -fz * s, rz = fz * c, u = velEm(S, rx, rz), lat = u.x * c + u.z * s, m = S.mt || S.m, I = m * (S.hx * S.hx + S.hz * S.hz) / 3, j = -lat * (1 - Math.exp(-14 * dt)) / (1 / m + fz * fz / I); impulso(S, j * c, j * s, rx, rz); }   /* rodízios fixos: não andam de lado */
        o.x += S.vx * dt; o.y += S.vz * dt; o.angulo = a + S.w * dt; colidir(S, view, map); carrinhosEntreSi(S, vivos);
        const vivo = rodas(S, dt); aplicar(S); if (view._engine.invalidar) view._engine.invalidar();
        if (Math.hypot(S.vx, S.vz) < 0.004 && Math.abs(S.w) < 0.004 && !(seg && seg.id === o.id) && (!vivo || (S.t += dt) > 0.4)) parar(S, map, eng);
      }
      if (S.sai) { const h = window.ODFisica.circRet(cam.x, cam.z, RP, obb(S)); if (h) { cam.x += h.nx * h.pen; cam.z += h.nz * h.pen; } S.sai = null; }   /* você é segurado só pelo que ele não andou */
    });
    camAnt = { x: cam.x, z: cam.z };
  }
  /** E › segurar: o carrinho acompanha as suas mãos (mesma distância e mesmo ângulo do momento em que foi pego). */
  function frente(view) { const r = view._engine.centerRay(view._camera).dir, l = Math.hypot(r.x, r.z); return l > 0.15 ? Math.atan2(r.z, r.x) : (seg ? seg.ult : 0); }
  function segurar(S, view, map, eng, dt, vp) {
    const o = S.o, cam = view._camera, f = seg.ult = frente(view), ax = cam.x + Math.cos(f + seg.rel) * seg.dist, az = cam.z + Math.sin(f + seg.rel) * seg.dist, ex = ax - o.x, ez = az - o.y, e = Math.hypot(ex, ez); acordar(S, map, eng);
    if (e > 1.1 || view._carroControlado || view._sentado) { soltar('O ' + nomeC(o) + ' ficou preso e escapou da mão.'); return; }
    let da = (f + seg.ang) - (o.angulo || 0); da = Math.atan2(Math.sin(da), Math.cos(da)); const k = 1 - Math.exp(-14 * dt), qx = ex * 9 + vp.x * 0.9, qz = ez * 9 + vp.z * 0.9, q = Math.hypot(qx, qz), lim = q > 3.2 ? 3.2 / q : 1; S.vx += (qx * lim - S.vx) * k; S.vz += (qz * lim - S.vz) * k; S.w += (cl(da * 8, -2.6, 2.6) - S.w) * k;
  }
  function pegar(view, o) {
    const S = estado(view._engine, o); if (!S) return; const cam = view._camera; seg = { id: o.id, ult: 0 }; const f = frente(view); seg.ult = f; const ang = Math.atan2(o.y - cam.z, o.x - cam.x); seg.dist = Math.max(Math.hypot(o.x - cam.x, o.y - cam.z), Math.min(S.hx, S.hz) + RP + 0.08); seg.rel = ang - f; seg.ang = (o.angulo || 0) - f;
    toast((o.tipo === TIPO ? '🛒 Carrinho' : '🗑️ Contêiner') + ' nas mãos: ande para empurrar ou puxar. E solta.', 2600); pegar.nome = nomeC(o);
  }
  function soltar(msg) { seg = null; if (msg) toast(msg); }
  function parar(S, map, eng) {
    S.ativo = false; S.vx = S.vz = S.w = 0; const ids = [S.o].concat(S.itens.map((i) => i.o)); S.itens.forEach((i) => naCarona.delete(i.o.id)); S.itens = [];
    ids.forEach((q) => { try { if (eng.rebuildObjectIncremental) eng.rebuildObjectIncremental(q); } catch (e) { /* ignora */ } });   /* caixas de seleção, sombra e colisão no lugar novo */
    const T = window.InfraTipos; if (T && T.paraTodos) { ids.forEach((q) => T.paraTodos(q.id, (x) => { if (x === q) return; x.x = q.x; x.y = q.y; x.angulo = q.angulo; })); T.salvar(null, { simulacao: true }); } else if (window.DB && DB.saveMap) DB.saveMap(map);
  }

  /* ─────────── ganchos ─────────── */
  (function ligar(n) {
    const E = window.EnvironmentTimeSystem, I = window.Interacao; if (!E || !E.porQuadro || !I || !I.registrar || !window.ODFisica) { if (n < 120) setTimeout(() => ligar(n + 1), 500); return; }
    E.porQuadro.push(quadro);
    ODFisica.fontes.push(() => { const L = []; est.forEach((S) => { if (S.ativo && Math.hypot(S.vx, S.vz) > 0.05) L.push(Object.assign(obb(S), { y: base(mapaAnt, S.o) })); }); return L; });   /* cadeiras, lixeiras, cones… levam o empurrão do carrinho */
    I.registrar({ id: 'carrinho-pega376', prioridade: 12, alvo(m, view) { const o = m && m.obj; if (!ehCarro(o) || seg || !fisica() || m.dist > 2.4) return null; return { rotulo: 'segurar o ' + nomeC(o) + ' (empurrar ou puxar)', executar: () => pegar(view, o) }; } });
  })(0);
  const acaoSoltar = () => (seg ? { rotulo: 'soltar o ' + (pegar.nome || 'carrinho'), executar: () => soltar() } : null);
  window.Carrinhos376 = { acaoSoltar, rodizio, est, naCarona, quadro, pegar, soltar, get segurando() { return seg && seg.id; }, acharRodas };
})();
