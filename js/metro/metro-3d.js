/* =====================================================================================================================
 * js/metro/metro-3d.js — [268ª rodada, 21/10/2026] SIMULADOR DE METRÔ — no "Ver em 3D" (window.Metro3D).
 *
 *   • STREAMING: a malha inteira (dezenas de km) não é montada de uma vez — o eixo de cada corredor é dividido em trechos de 200 m e cada
 *     nível de estação é uma peça; a cada quadro entram os mais próximos da câmera (orçamento de ~8 ms) e saem os que ficaram longe
 *     (túnel/estação: 450/350 m; elevado: 1.200 m). Obras: o trecho de tuneladora só aparece até a frente de escavação (com a máquina lá).
 *   • CHÃO COM FUROS: com a malha no mapa, o chão deixa de gravar profundidade e um OCLUSOR (só profundidade) cobre tudo menos as aberturas
 *     das escadas na calçada e as trincheiras dos portais — de cima vê-se a escada descendo pelo buraco e nada do túnel atravessa o chão.
 *     ("Raio X" na empresa desliga o oclusor e mostra a malha através do chão.)
 *   • FÍSICA: os pisos andáveis (plataformas, mezaninos, escadas, leito das vias, túneis) vão para uma grade espacial; Mapping.alturaDoPiso
 *     devolve o piso do metrô embaixo dos pés (debaixo do chão o chão da rua não "puxa" para cima) e a colisão só deixa andar por onde há
 *     piso: degrau ≤ 35 cm, pular da plataforma para a via (≤ 1,7 m), cabeça no teto/escada (< 1,9 m) bloqueia, área paga só pela catraca
 *     (E = passar o cartão), entrar/sair do trem só pelas portas abertas. Em pé num carro, você é levado junto (posição e rumo).
 *   • TRENS: composições detalhadas (Metro3DPecas.carro) a até 600 m; mais longe, caixas instanciadas (só fora do túnel); portas abrem do
 *     lado da plataforma; faróis brancos na frente e lanternas vermelhas atrás; letreiros com a linha e o destino; passageiros em pé.
 *   • SINAIS de bloco nos trechos (verde/amarelo/vermelho pela ocupação real) e trip-stop; painéis de LED com a contagem regressiva;
 *     portas de plataforma e escadas rolantes animadas; multidão nas plataformas proporcional a quem espera; luzes da estação.
 *   • ANÚNCIOS (voz pt-BR + legenda): "Esta é a estação…", "Próxima estação…", baldeações e "Afastem-se das portas, por favor" com o
 *     ding-dong. HUD com a estação, próximos trens e o saldo do cartão.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const D = window.MetroDados, R = window.MetroRede, S = window.MetroSim, PC = window.Metro3DPecas; if (!D || !R || !S || !PC) return;
  const cl = (v, a, b) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2;
  const RT = { eng: null, map: null, grupo: null, geo: -1, trechos: [], niveis: [], trens: new Map(), hash: null, buracos: [], oclusor: null, longe: null, luzes: [], tSel: 0, tPain: 0, tObra: 0, carona: null, liberado: null, aviso: null, hud: null, ultimoAnuncio: 0, estAtual: null };
  const T3 = () => RT.eng && RT.eng.THREE;
  const dist2 = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
  const moeda = (M, v) => (M.empresa.moeda || 'R$') + ' ' + (+v || 0).toFixed(2).replace('.', ',');
  const toast = (t, ms) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { duration: ms || 2400 }); } catch (e) { /* ignora */ } };

  // ─────────────────────────── montagem / descarte ───────────────────────────
  function descartarGrupo(g) { if (!g) return; if (g.parent) g.parent.remove(g); g.traverse((m) => { if (m.geometry && !(m.geometry.userData && m.geometry.userData.compartilhada)) { if (!m.userData.molde) m.geometry.dispose(); } }); }
  function descartar() {
    RT.trechos.forEach((t) => { if (t.g) descartarGrupo(t.g); }); RT.niveis.forEach((n) => { if (n.g) descartarGrupo(n.g); }); RT.trens.forEach((t) => { if (t.g && t.g.parent) t.g.parent.remove(t.g); });
    if (RT.grupo && RT.grupo.parent) RT.grupo.parent.remove(RT.grupo); if (RT.oclusor) { RT.oclusor.geometry.dispose(); RT.oclusor = null; }
    (RT.passagens || []).forEach((p) => { if (p.g) descartarGrupo(p.g); }); RT.passagens = [];
    RT.trechos = []; RT.niveis = []; RT.trens = new Map(); RT.grupo = null; RT.hash = null; RT.buracos = []; RT.longe = null; RT.luzes = []; RT.geo = -1;
  }
  function construir(eng, map) {
    descartar(); if (!eng || !eng.THREE || !eng._group) return; RT.eng = eng; RT.map = map; const M = R.dados(map); if (!M || !M.linhas.length) return; const T = eng.THREE;
    RT.grupo = new T.Group(); RT.grupo.name = 'metro'; eng._group.add(RT.grupo);
    preparar(M);
  }
  /** Lista de trechos e níveis (sem malhas), grade dos pisos e oclusor — refeito quando a geometria muda. */
  function preparar(M) {
    const eng = RT.eng, T = eng.THREE, G = R.compilar(M); RT.geo = M.geo; RT.M = M; RT.G = G;
    RT.trechos.forEach((t) => { if (t.g) descartarGrupo(t.g); }); RT.niveis.forEach((n) => { if (n.g) descartarGrupo(n.g); });
    (RT.passagens || []).forEach((p) => { if (p.g) descartarGrupo(p.g); });
    RT.trechos = []; RT.niveis = []; RT.passagens = (G.passagens || []).map((PS) => ({ PS, g: null, x: PS.fr.cx, z: PS.fr.cz }));
    G.corredores.forEach((ax, cid) => {
      const temX = M.linhas.some((X) => X.expressoDe === cid);
      for (let k = 0; k < ax.L; k += 200) {
        const k1 = Math.min(ax.L, k + 200), q = R.noEixo(ax, (k + k1) / 2); let elev = false, sup = false; for (let j = k; j <= k1; j += 10) { const e = ax.EST[Math.min(ax.N - 1, j)]; if (e === 5) elev = true; if (e >= 3 && e <= 5) sup = true; }
        RT.trechos.push({ cid, ax, k0: k, k1, x: q.x, z: q.z, elev, sup, temX, g: null, assinatura: '' });
      }
    });
    G.niveis.forEach((EL) => RT.niveis.push({ EL, g: null, dyn: null, fase: null, x: EL.frame.cx, z: EL.frame.cz, elev: EL.tipo === 'elevada', multidao: null }));
    montarHash(M, G); montarOclusor(M, G);
    if (!RT.longe) { const geo = new T.BoxGeometry(1, 1, 1); geo.userData = { compartilhada: true }; RT.longe = new T.InstancedMesh(geo, new T.MeshStandardMaterial({ color: 0xc0c6cc, roughness: 0.4, metalness: 0.6 }), 1200); RT.longe.count = 0; RT.longe.frustumCulled = false; RT.longe.instanceMatrix.setUsage(T.DynamicDrawUsage); RT.grupo.add(RT.longe); marcar(RT.longe); }
    if (!RT.luzes.length) for (let i = 0; i < 6; i++) { const l = new T.PointLight(0xfff3d6, 0, 60, 1.2); l.visible = false; RT.grupo.add(l); RT.luzes.push(l); marcar(l); }
  }

  // ─────────────────────────── oclusor (chão com furos) ───────────────────────────
  function montarOclusor(M, G) {
    const eng = RT.eng, T = eng.THREE; if (RT.oclusor) { if (RT.oclusor.parent) RT.oclusor.parent.remove(RT.oclusor); RT.oclusor.geometry.dispose(); RT.oclusor = null; } RT.furos = [];
    if (M.empresa.raioX) { if (eng._floorMesh) eng._floorMesh.material.depthWrite = false; return; }
    const furos = [];
    G.niveis.forEach((EL) => { const ob = obraDeEst(M, EL.e.id); if (ob && ['tapume', 'decking', 'estrutura'].indexOf(ob) >= 0) return; EL.buracos.forEach((b) => { furos.push([[b.a0, b.u0], [b.a1, b.u0], [b.a1, b.u1], [b.a0, b.u1]].map(([a, u]) => R.paraMundo(EL.frame, a, u))); const c = R.paraMundo(EL.frame, (b.a0 + b.a1) / 2, (b.u0 + b.u1) / 2); RT.furos.push({ x: c[0], z: c[1], r: Math.hypot(b.a1 - b.a0, b.u1 - b.u0) / 2, EL }); }); });
    G.corredores.forEach((ax) => { let ini = -1; for (let k = 0; k <= ax.N; k++) { const t = k < ax.N ? ax.EST[k] : -1, trinch = t === 3 || t === 4; if (trinch && ini < 0) ini = k; if (!trinch && ini >= 0) { const esq = [], dir = []; for (let j = ini; j <= Math.min(k, ax.N - 1); j += 2) { const q = R.noEixo(ax, j), W = q.meia + 2.8; esq.push([q.x - q.nx * W, q.z - q.nz * W]); dir.push([q.x + q.nx * W, q.z + q.nz * W]); } if (esq.length > 1) furos.push(esq.concat(dir.reverse())); ini = -1; } } });
    /* furos do subsolo escavado (células abertas no nível do chão) — o oclusor do Subsolo é escondido para não tampar os do metrô */
    const sub = RT.map && RT.map.subsolo; if (sub && Array.isArray(sub.celulas)) { const t = +sub.tam || 1; sub.celulas.forEach((k) => { const p = String(k).split(','); if (p[1] !== '-1') return; const i = +p[0], kk = +p[2]; furos.push([[i * t, kk * t], [(i + 1) * t, kk * t], [(i + 1) * t, (kk + 1) * t], [i * t, (kk + 1) * t]]); RT.furos.push({ x: (i + 0.5) * t, z: (kk + 0.5) * t, r: t, EL: null }); }); if (eng._subsoloRT && eng._subsoloRT.oclusor) eng._subsoloRT.oclusor.visible = false; }
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; G.corredores.forEach((ax) => { for (let k = 0; k < ax.N; k += 50) { x0 = Math.min(x0, ax.X[k]); x1 = Math.max(x1, ax.X[k]); z0 = Math.min(z0, ax.Z[k]); z1 = Math.max(z1, ax.Z[k]); } });
    const F = 6000; const sh = new T.Shape(); sh.moveTo(x0 - F, -(z0 - F)); sh.lineTo(x1 + F, -(z0 - F)); sh.lineTo(x1 + F, -(z1 + F)); sh.lineTo(x0 - F, -(z1 + F)); sh.closePath();
    furos.forEach((pol) => { const area = pol.reduce((a, p, i) => { const q = pol[(i + 1) % pol.length]; return a + p[0] * (-q[1]) - q[0] * (-p[1]); }, 0); const pts = area > 0 ? pol.slice().reverse() : pol; const h = new T.Path(); pts.forEach((p, i) => (i ? h.lineTo(p[0], -p[1]) : h.moveTo(p[0], -p[1]))); h.closePath(); sh.holes.push(h); });
    let geo; try { geo = new T.ShapeGeometry(sh); } catch (e) { console.warn('[Metrô] oclusor:', e); return; }
    geo.rotateX(-Math.PI / 2); geo.translate(0, -0.002, 0);
    const oc = new T.Mesh(geo, new T.MeshBasicMaterial({ colorWrite: false, depthWrite: true, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 4 }));
    oc.renderOrder = -1990; oc.frustumCulled = false; oc.userData.metroOclusor = true; RT.grupo.add(oc); RT.oclusor = oc;
    if (eng._floorMesh) eng._floorMesh.material.depthWrite = false;
  }

  // ─────────────────────────── pisos andáveis (grade espacial) ───────────────────────────
  const CEL = 16;
  function montarHash(M, G) {
    const H = new Map(), regs = [];
    const add = (r) => { const cs = [[r.a0, r.u0], [r.a1, r.u0], [r.a1, r.u1], [r.a0, r.u1]].map(([a, u]) => R.paraMundo(r.fr, a, u)); let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; cs.forEach(([x, z]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); });
      r.bb = [x0, z0, x1, z1]; regs.push(r); for (let i = Math.floor(x0 / CEL); i <= Math.floor(x1 / CEL); i++) for (let j = Math.floor(z0 / CEL); j <= Math.floor(z1 / CEL); j++) { const k = i * 100003 + j; if (!H.has(k)) H.set(k, []); H.get(k).push(r); } };
    G.niveis.forEach((EL) => {
      const ob = obraDeEst(M, EL.e.id), aberta = !ob;
      EL.pisos.forEach((p) => { if (!aberta && p.rua) return; add(Object.assign({}, p, { fr: EL.frame, EL, cid: EL.cid, s0: EL.s })); });
      EL.buracos.forEach((b) => { if (aberta) add({ a0: b.a0, a1: b.a1, u0: b.u0, u1: b.u1, ya: 0, yb: 0, eixo: 'a', zona: 'buraco', buraco: true, fr: EL.frame, EL }); });
    });
    /* [269ª] passagens de baldeação (área paga) */
    (G.passagens || []).forEach((PS) => { if (obraDeEst(M, PS.e.id)) return; add({ a0: PS.a0, a1: PS.a1, u0: PS.u0, u1: PS.u1, ya: PS.ya, yb: PS.yb, eixo: 'a', zona: 'paga', fr: PS.fr, passagem: PS }); });
    /* túneis: faixas de 10 m (fora das estações) — leito da via andável */
    G.corredores.forEach((ax, cid) => { const temX = M.linhas.some((X) => X.expressoDe === cid);
      for (let k = 0; k < ax.L - 0.5; k += 10) { const k1 = Math.min(ax.L, k + 10), e0 = ax.EST[Math.min(ax.N - 1, k + 5)]; if (e0 === 9 || e0 === 8) continue; const q = R.noEixo(ax, (k + k1) / 2), q0 = R.noEixo(ax, k), q1 = R.noEixo(ax, k1);
        const W = (temX ? q.meiaX : q.meia) + 1.25, fr = { cx: q.x, cz: q.z, tx: q.tx, tz: q.tz, nx: q.nx, nz: q.nz }, L = Math.hypot(q1.x - q0.x, q1.z - q0.z) / 2 + 0.3;
        add({ a0: -L, a1: L, u0: -W, u1: W, ya: q0.y - 0.2, yb: q1.y - 0.2, eixo: 'a', zona: 'via', tunel: true, fr, cid, s0: (k + k1) / 2 }); } });
    RT.hash = H; RT.regs = regs;
  }
  /** Altura do piso r em (a, u). */
  const yReg = (r, a) => (r.ya === r.yb ? r.ya : r.ya + (r.yb - r.ya) * cl((a - r.a0) / Math.max(1e-4, r.a1 - r.a0), 0, 1));
  /** Pisos (estáticos e dos carros por perto) que cobrem (x, z): [{ y, r, a, u }] */
  function pisosEm(x, z) {
    const out = []; if (!RT.hash) return out; const L = RT.hash.get(Math.floor(x / CEL) * 100003 + Math.floor(z / CEL));
    if (L) for (let i = 0; i < L.length; i++) { const r = L[i]; if (x < r.bb[0] || x > r.bb[2] || z < r.bb[1] || z > r.bb[3]) continue; const [a, u] = R.paraLocal(r.fr, x, z); if (a < r.a0 - 1e-3 || a > r.a1 + 1e-3 || u < r.u0 - 1e-3 || u > r.u1 + 1e-3) continue; out.push({ y: yReg(r, a), r, a, u }); }
    RT.trens.forEach((V) => { if (!V.g || (!V.g.visible && !V.enterrado379)) return; const c0 = V.carros[0]; if (!c0 || Math.abs(c0.position.x - x) > V.Ltr + 30 || Math.abs(c0.position.z - z) > V.Ltr + 30) return;
      V.carros.forEach((car, i) => { const h = -car.rotation.y, c = Math.cos(h), s = Math.sin(h), dx = x - car.position.x, dz = z - car.position.z, lx = dx * c + dz * s, lz = -dx * s + dz * c; if (Math.abs(lx) > V.E.Lc / 2 - 0.08 || Math.abs(lz) > V.E.W / 2 - 0.1) return;
        out.push({ y: car.position.y + V.E.piso + lx * Math.sin(car.rotation.z), r: { zona: 'trem', trem: V, car, i }, a: lx, u: lz }); }); });
    return out;
  }
  function melhorPiso(x, z, lim) { let best = null; pisosEm(x, z).forEach((p) => { if (p.r.buraco) return; if (p.y <= lim + 0.01 && (!best || p.y > best.y)) best = p; }); return best; }
  const noBuraco = (x, z) => pisosEm(x, z).some((p) => p.r.buraco);

  // ─────────────────────────── ganchos de física ───────────────────────────
  let _ganchos = false;
  function ganchos() {
    const Mp = window.Mapping, V = window.View3D; if (_ganchos || !Mp || !Mp.alturaDoPiso || !V || !V._resolveCollision) return; _ganchos = true;
    const a0 = Mp.alturaDoPiso;
    Mp.alturaDoPiso = function (map, x, z, opc) {
      const r = a0.apply(this, arguments); if (!RT.hash || !map || map.metro !== (RT.M || {}) || !opc || opc.limite == null) return r;
      const lim = opc.limite, best = melhorPiso(x, z, lim), pe = lim - 0.35;
      if (noBuraco(x, z)) return best ? best.y : Math.min(r, pe);
      if (pe < -0.3) return best ? best.y : (r <= lim ? r : pe);   /* debaixo do chão: o chão da rua não puxa para cima */
      return best ? Math.max(r, best.y) : r;
    };
    const c0 = V._resolveCollision;
    V._resolveCollision = function (nx, nz, feetY) {
      if (!RT.hash || !this._map || this._map.metro !== RT.M || this._gravityEnabled === false) return c0.apply(this, arguments);
      const cam = this._camera, pe = feetY, step = this.STEP_MAX || 0.35;
      const atual = pisoAtual(cam.x, cam.z, pe), sub = pe < -0.3 || (atual && atual.r.zona === 'trem');
      if (!atual && !sub) {   /* na rua: só barra cair no buraco da escada pelo lado */
        const r = c0.apply(this, arguments); const alvo = pisosEm(r.x, r.z); if (alvo.some((p) => p.r.buraco)) { const ok = alvo.some((p) => !p.r.buraco && Math.abs(p.y - pe) <= step + 0.02); if (!ok) return { x: cam.x, z: cam.z }; }
        return r;
      }
      const base = sub ? { x: nx, z: nz } : c0.apply(this, arguments);
      if (pode(cam.x, cam.z, base.x, base.z, pe, step, atual)) return base;
      if (pode(cam.x, cam.z, base.x, cam.z, pe, step, atual)) return { x: base.x, z: cam.z };
      if (pode(cam.x, cam.z, cam.x, base.z, pe, step, atual)) return { x: cam.x, z: base.z };
      return { x: cam.x, z: cam.z };
    };
    const u0 = V._update;
    V._update = function (delta) { try { preQuadro(this, delta); } catch (e) { avisar('pre', e); } const r = u0.apply(this, arguments); try { posQuadro(this, delta); } catch (e) { avisar('pos', e); } return r; };
    document.addEventListener('keydown', teclaE, true);
  }
  const _av = {}; function avisar(k, e) { if (_av[k]) return; _av[k] = true; console.warn('[Metrô] ' + k + ':', e); }
  function pisoAtual(x, z, pe) { let best = null; pisosEm(x, z).forEach((p) => { if (p.r.buraco) return; const d = Math.abs(p.y - pe); if (d < 0.45 && (!best || d < Math.abs(best.y - pe))) best = p; }); return best; }
  /** Pode ir de (x0, z0) a (x1, z1) com os pés em pe? */
  function pode(x0, z0, x1, z1, pe, step, atual) {
    const alvo = pisosEm(x1, z1); let ok = null;
    for (const p of alvo) { if (p.r.buraco) continue; const dy = p.y - pe, drop = p.r.zona === 'via' || (atual && atual.r.zona === 'trem' && p.r.zona === 'via') ? 1.75 : 0.6; if (dy <= step + 0.02 && dy >= -drop) { if (!ok || p.y > ok.y) ok = p; } }
    if (!ok) return Math.abs(pe) < 0.6 && !alvo.some((p) => p.r.buraco) && !(atual && atual.r.zona === 'trem');   /* sair do metrô só no nível da rua */
    /* teto baixo (escada por cima, laje) */
    if (alvo.some((p) => !p.r.buraco && p.y > pe + step + 0.02 && p.y < pe + 1.9 && p.r.zona !== 'trem')) return false;
    if (!atual) return true;
    /* entrar/sair do carro só pela porta aberta */
    const zA = atual.r.zona, zB = ok.r.zona, tA = zA === 'trem' ? atual.r.car : null, tB = zB === 'trem' ? ok.r.car : null;
    if (tA !== tB) { const pt = tB ? ok : atual, V = pt.r.trem; if (!V || !V.tr || V.tr.portas < 0.7) return false; if (!pertoDePorta(V, pt.a)) return false; }
    /* área paga × livre: só pela linha de bloqueios */
    if ((zA === 'livre' && zB === 'paga') || (zA === 'paga' && zB === 'livre')) { const c = cruzaCatraca(x0, z0, x1, z1, zB === 'paga'); if (!c) return false; }
    return true;
  }
  function pertoDePorta(V, lx) { const E = V.E; for (let k = 0; k < E.portas; k++) { const d = E.Lc * (-0.5 + (k + 0.5) / E.portas) * 0.9; if (Math.abs(lx - d) < E.lp / 2 - 0.1) return true; } return false; }
  /** Cruzamento da linha de bloqueios: devolve a passagem usada (ou null). Entrar exige catraca liberada (E) ou o portão; sair é livre pelas passagens. */
  function cruzaCatraca(x0, z0, x1, z1, entrando) {
    for (const N of RT.niveis) { if (!N.EL.catracas.length || dist2(x1, z1, N.x, N.z) > 260) continue; const fr = N.EL.frame, [a0, u0] = R.paraLocal(fr, x0, z0), [a1, u1] = R.paraLocal(fr, x1, z1);
      for (const c of N.EL.catracas) { if ((a0 - c.a) * (a1 - c.a) > 0 && Math.abs(a0 - c.a) > 0.25 && Math.abs(a1 - c.a) > 0.25) continue; if (Math.min(a0, a1) > c.a + 0.6 || Math.max(a0, a1) < c.a - 0.6) continue;
        const ln = c.lanes.find((l) => u1 >= l.u0 && u1 <= l.u1); if (!ln) continue;
        if (!entrando) { girar(N, c, ln); return ln; }
        if (ln.tipo === 'portao') { if (RT.liberado && RT.liberado.ate > performance.now()) return ln; aviso('Portão de emergência: só saída (ou após passar o cartão).'); return null; }
        if (RT.liberado && RT.liberado.ate > performance.now() && RT.liberado.c === c && RT.liberado.ln === ln) { RT.liberado.usado = true; girar(N, c, ln); return ln; }
        aviso('🚇 Aperte E para passar o cartão (' + moeda(RT.M, RT.M.empresa.tarifa.base) + ').'); return null; } }
    return null;
  }
  function girar(N, c, ln) { if (!N.dyn) return; const d = N.dyn.catracas.find((q) => Math.abs(q.a - c.a) < 0.01 && Math.abs(q.u0 - ln.u0) < 0.01); if (d) d.t = 1; }

  // ─────────────────────────── tecla E: cartão, recarga ───────────────────────────
  function teclaE(ev) {
    if (ev.code !== 'KeyE' || ev.repeat || !RT.hash) return; const V = window.View3D; if (!V || !V._camera || !V._engine || !V._map || V._map.metro !== RT.M) return; if (ev.target && /input|textarea|select/i.test(ev.target.tagName)) return;
    const cam = V._camera, M = RT.M, J = M.jogador, x = cam.x, z = cam.z, pe = cam.y - (V.EYE_HEIGHT || 1.65);
    for (const N of RT.niveis) {
      if (dist2(x, z, N.x, N.z) > 260) continue; const [a, u] = R.paraLocal(N.EL.frame, x, z);
      for (const mq of N.EL.maquinas) if (Math.hypot(a - mq.a, u - mq.u) < 1.6 && Math.abs(pe - mq.y) < 1.2) { J.saldo = +(J.saldo || 0) + 20; R.alterou(RT.map, false); aviso('💳 Recarga de ' + moeda(M, 20) + ' — saldo ' + moeda(M, J.saldo)); ev.preventDefault(); ev.stopImmediatePropagation(); return; }
      for (const c of N.EL.catracas) {
        if (Math.abs(pe - c.y) > 1.0 || Math.abs(a - c.a) > 1.4) continue; const ln = c.lanes.find((l) => u >= l.u0 - 0.35 && u <= l.u1 + 0.35 && l.tipo !== 'portao'); if (!ln) continue;
        const lado = Math.sign(a - c.a) * c.sinal; if (lado > 0) { aviso('Você já está na área paga — a saída é livre.'); ev.preventDefault(); ev.stopImmediatePropagation(); return; }
        if (RT.liberado && RT.liberado.ate > performance.now() && !RT.liberado.usado) { aviso('Catraca já liberada — pode passar.'); ev.preventDefault(); ev.stopImmediatePropagation(); return; }
        const T0 = M.empresa.tarifa, teto = +T0.teto || 0, preco = teto && J.gasto >= teto ? 0 : +T0.base || 0;
        if (J.saldo < preco) { aviso('💳 Saldo insuficiente (' + moeda(M, J.saldo) + '). Recarregue na máquina "RECARGA" (E).'); ev.preventDefault(); ev.stopImmediatePropagation(); return; }
        J.saldo = +(J.saldo - preco).toFixed(2); J.gasto = +((J.gasto || 0) + preco).toFixed(2); J.viagens = (J.viagens || 0) + 1; J.entrada = N.EL.e.id; R.alterou(RT.map, false);
        S.S.stats.receita += preco; RT.liberado = { ate: performance.now() + 7000, c, ln, N };
        aviso((preco ? '✅ Passagem paga: ' + moeda(M, preco) : '✅ Teto semanal atingido: viagem sem custo') + ' — saldo ' + moeda(M, J.saldo) + '. Passe pela catraca.'); bip(880, 0.12);
        ev.preventDefault(); ev.stopImmediatePropagation(); return;
      }
    }
  }

  // ─────────────────────────── quadro ───────────────────────────
  function preQuadro(V, dt) {
    const eng = V._engine, map = V._map; if (!eng || !map) return;
    /* a cópia do mapa do 3D pode ter sido lida do banco antes de a malha ser gravada: usa a do 2D (mesmo mapa) */
    if (!map.metro && window.MapView && MapView._map && MapView._map !== map && MapView._map.id === map.id && MapView._map.metro) map.metro = MapView._map.metro;
    const M = map.metro && R.dados(map);
    if (!M || !M.linhas.length) { if (RT.grupo) descartar(); return; }
    if (!RT.grupo || RT.eng !== eng || !RT.grupo.parent) construir(eng, map); if (!RT.grupo) return;
    if (RT.geo !== M.geo) preparar(M);
    S.passo(dt, '3d');
    obstaculoJogador(V);
    atualizarTrens(V, dt);
    /* carona: o carro andou → leva você junto */
    const cr = RT.carona; if (cr && cr.ult && Math.hypot(V._camera.x - cr.ult.x, V._camera.z - cr.ult.z) > 2.5) RT.carona = null;   /* teleporte: solta o carro */
    if (RT.carona && cr.car && cr.car.parent) { cr.car.updateMatrixWorld(true); const w = cr.car.localToWorld(cr.l.clone()); const cam = V._camera; cam.x = w.x; cam.z = w.z; cam.yaw -= cr.car.rotation.y - cr.rot; if (V._gravityEnabled !== false) { cam.y = w.y + (V.EYE_HEIGHT || 1.65); if (V._vel) V._vel.y = 0; } }
  }
  function posQuadro(V, dt) {
    if (!RT.grupo || !RT.M) return; const cam = V._camera, pe = cam.y - (V.EYE_HEIGHT || 1.65), T = T3();
    /* carona: guarda a posição no referencial do carro em que você está */
    const at = pisoAtual(cam.x, cam.z, pe); RT.pisoAt = at;
    if (at && at.r.zona === 'trem') { const car = at.r.car; car.updateMatrixWorld(true); const l = car.worldToLocal(new T.Vector3(cam.x, pe, cam.z)); RT.carona = { car, l, rot: car.rotation.y, V: at.r.trem, ult: { x: cam.x, z: cam.z } }; } else RT.carona = null;
    /* escada rolante leva você */
    if (at && at.r.escada === 'rolante' && V._gravityEnabled !== false) {
      const r = at.r, w = r.u1 - r.u0, nR = r.nRol || 1, wF = Math.max(0.9, w - nR * 1.3), du = at.u - r.u0 - wF - 0.15;
      if (du > 0) { const k = Math.min(nR - 1, Math.floor(du / 1.3)), sobe = k % 2 ? 1 : -1, dirA = (r.yb > r.ya ? 1 : -1) * sobe, v = 0.5 * dt * dirA; cam.x += r.fr.tx * v; cam.z += r.fr.tz * v; }
    }
    streaming(V, dt); esconderEnterrado(V); animar(V, dt); hud(V); ambiente(V);
  }
  /** [379ª] "Dedique-se as otimizações e correções do projeto" — MEDIDO na cidade com metrô: da rua, 200 a 350 desenhos por quadro eram de túneis, estações e trens debaixo do chão, que o
   *  recorte do chão cobre por inteiro. Com a câmera na rua, só fica à mostra o que dá para ver: trincheiras e elevados, sempre; a estação (e o trem parado nela), quando há uma abertura de
   *  escada perto o bastante para se enxergar lá embaixo — quanto mais alta a câmera, mais longe. Descendo, ou com o "Raio X", aparece tudo, como sempre. */
  function esconderEnterrado(V) {
    const cam = V._camera, lim = 30 + 4 * Math.max(0, cam.y), per = new Set(); let abre = !RT.oclusor || !!RT.M.empresa.raioX || cam.y < 0.3;
    if (!abre) (RT.furos || []).forEach((f) => { if (dist2(cam.x, cam.z, f.x, f.z) < lim + f.r) { if (f.EL) per.add(f.EL); else abre = true; } });   /* buraco escavado no chão: dá para ver qualquer coisa por ele */
    const por = (g, v) => { if (g && g.visible !== v) g.visible = v; };
    RT.trechos.forEach((t) => por(t.g, abre || t.sup)); RT.niveis.forEach((N) => por(N.g, abre || N.elev || per.has(N.EL))); (RT.passagens || []).forEach((Pp) => por(Pp.g, abre || per.size > 0));
    RT.trens.forEach((Vt) => {
      if (!Vt.g || (!Vt.g.visible && !Vt.enterrado379)) return; let v = abre || Vt.carros.some((c) => c.position.y > -4); if (!v && per.size) { const c0 = Vt.carros[0].position; per.forEach((EL) => { if (dist2(c0.x, c0.z, EL.frame.cx, EL.frame.cz) < EL.Lp / 2 + Vt.Ltr + 20) v = true; }); }
      Vt.enterrado379 = !v; por(Vt.g, v);
    });
  }
  /** Debaixo da terra, dentro do metrô: fundo e neblina escuros (sem céu azul nas pontas dos túneis); volta ao subir. */
  /* [269ª] SÓ O INTERIOR: debaixo da terra, dentro do metrô, a câmera passa a desenhar só a camada do metrô (estações, túneis, trens,
   *  passagens, sanitários) — a cidade inteira (prédios, ruas, árvores, céu, chão) sai do quadro e das sombras. Volta ao subir. */
  const CAMADA = 7;
  function marcar(o) { if (o) o.traverse((x) => x.layers.enable(CAMADA)); }
  /* [270ª] "todos os recursos de chunks, setores e demais controles foram desenvolvidos para melhorar a fluidez": as malhas mescladas de
   *  cada trecho de túnel (200 m) e de cada estação (caixa inteira por material) são cortadas em BLOCOS de 30 m (ChunkCulling, os mesmos
   *  "chunks" dos teatros) — dentro do túnel o que fica atrás da câmera ou além da curva sai do desenho pelo frustum. */
  function blocos(g) { try { if (g && window.ChunkCulling) ChunkCulling.particionar(g, { cel: 30, minTri: 2500, minTriBloco: 400 }); } catch (e) { /* segue sem blocos */ } }
  function interior(V) {
    const eng = RT.eng, cam3 = eng && eng.camera3, cam = V._camera; if (!cam3) return; const at = RT.pisoAt;
    const quer = RT.M && RT.M.empresa.soInterior !== false && V._gravityEnabled !== false && cam.y < -1.6 && !!at && !(at.r.rua && at.y > -3.6);
    let st = RT.int; if (!st || st.eng !== eng) st = RT.int = { eng, ativo: false, mask: 1 };
    if (quer && !st.ativo) { st.ativo = true; st.mask = cam3.layers.mask; eng.scene.traverse((x) => { if (x.isLight) x.layers.enable(CAMADA); }); cam3.layers.set(CAMADA); if (RT.longe) RT.longe.visible = false; }
    else if (!quer && st.ativo) { st.ativo = false; cam3.layers.mask = st.mask || 1; if (RT.longe) RT.longe.visible = true; }
    else if (st.ativo && cam3.layers.mask !== (1 << CAMADA)) cam3.layers.set(CAMADA);
    RT.soInterior = st.ativo;
  }
  function ambiente(V) {
    try { interior(V); } catch (e) { avisar('interior', e); }
    const eng = RT.eng, sc = eng && eng.scene, T = T3(); if (!sc || !T) return; const cam = V._camera, dentro = cam.y < -1.2 && !!(RT.pisoAt || pisosEm(cam.x, cam.z).length);
    let st = RT.amb; if (!st || st.eng !== eng) st = RT.amb = { eng, ativo: false };
    if (dentro) {
      if (!st.ativo) { st.ativo = true; st.fog = sc.fog; st.bg = sc.background; st.minha = new T.Fog(0x0e0f12, 45, 320); }
      if (sc.fog !== st.minha && !(V._modoTerra && V._modoTerra.ativo)) sc.fog = st.minha; sc.background = st.bgCor || (st.bgCor = new T.Color(0x07080a));
      const fx = eng._envFX; if (fx && fx.ceu) fx.ceu.visible = false; if (eng._sunMesh) eng._sunMesh.visible = false; if (eng._moonMesh) eng._moonMesh.visible = false;
    } else if (st.ativo) {
      st.ativo = false; if (sc.fog === st.minha) sc.fog = st.fog || null; if (sc.background === st.bgCor) sc.background = st.bg || null;
      const fx = eng._envFX; if (fx && fx.ceu) fx.ceu.visible = true; try { eng._updateSky && eng._updateSky(); } catch (e) { /* ignora */ }
    }
  }

  /** Pessoa na via: o trem que vem freia antes; se não der, você é levado de volta à plataforma. */
  function obstaculoJogador(V) {
    S.S.trens.forEach((tr) => { tr.obstaculo = null; }); const at = RT.pisoAt; if (!at || at.r.zona !== 'via' || V._gravityEnabled === false) return;
    const cam = V._camera, ax = RT.G.corredores.get(at.r.cid); if (!ax) return; const sP = at.r.s0 + at.a;
    /* [269ª] pela via física: varre o caminho à frente de cada trem (inclusive o de outra linha que usa esta via) */
    const viaP = at.r.cid;
    S.S.trens.forEach((tr) => {
      const LG = tr.LG, fr = tr.s + tr.dir * LG.Ltr / 2;
      for (let k = -LG.Ltr; k <= 600; k += 8) { const sL = fr + tr.dir * k; if (!LG.fechada && (sL < 0 || sL > LG.ax.L)) continue; const p = S.fis(LG, sL); if (p.via !== viaP || Math.abs(p.s - sP) > 5) continue;
        const { q, u } = S.offsetEm(tr, sL), x = q.x + q.nx * u, z = q.z + q.nz * u; if (Math.hypot(x - cam.x, z - cam.z) > LG.E.W / 2 + 0.5) continue;
        if (k < 0) { if (tr.v > 0.5) atropelado(V); } else tr.obstaculo = Math.max(0, k - 10); break; }
    });
    void cam;
  }
  function atropelado(V) { const cam = V._camera; let best = null; RT.niveis.forEach((N) => { N.EL.pisos.forEach((p) => { if (p.plat == null) return; const [x, z] = R.paraMundo(N.EL.frame, (p.a0 + p.a1) / 2, (p.u0 + p.u1) / 2), d = dist2(x, z, cam.x, cam.z); if (!best || d < best.d) best = { d, x, z, y: p.ya }; }); }); if (!best) return; cam.x = best.x; cam.z = best.z; cam.y = best.y + (V.EYE_HEIGHT || 1.65); aviso('⚠️ Trem! Você foi levado de volta à plataforma. Nunca fique na via.', 4000); }

  /* [269ª] Linha que compartilha a via pode passar pela estação no sentido contrário ao do dono: sd = ±1 converte o "lado" da linha
   *  (direita do sentido do eixo dela) para o u do nível. */
  const paradaNo = (LG, EL) => LG.para.find((q) => q.EL === EL) || null;
  function sdNo(LG, EL) { const st = paradaNo(LG, EL); if (!st || !st.d) return 1; return Math.sign(st.d[0] * EL.frame.tx + st.d[1] * EL.frame.tz) || 1; }
  const ladoNoNivel = (tr, EL) => S.lado(tr) * sdNo(tr.LG, EL);

  // ─────────────────────────── trens (malhas) ───────────────────────────
  function atualizarTrens(V, dt) {
    const T = T3(), cam = V._camera, vivos = new Set(); let nLonge = 0; const mtx = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(0, 0, 0, 'YZX'), sc = new T.Vector3(), pv = new T.Vector3();
    S.S.trens.forEach((tr) => {
      const LG = tr.LG, E = LG.E, nV = LG.vagoes, Lc = E.Lc, dc = dist2(cam.x, cam.z, R.noEixo(LG.ax, tr.s).x, R.noEixo(LG.ax, tr.s).z);
      let Vt = RT.trens.get(tr.id); const perto = dc < 600 + LG.Ltr / 2;
      const poses = []; for (let i = 0; i < nV; i++) { const sc0 = tr.s + (LG.Ltr / 2 - Lc / 2 - i * (Lc + 0.9)), sf = sc0 + 0.35 * Lc, st = sc0 - 0.35 * Lc, a = S.offsetEm(tr, sf), b = S.offsetEm(tr, st);
        const xf = a.q.x + a.q.nx * a.u, zf = a.q.z + a.q.nz * a.u, xt = b.q.x + b.q.nx * b.u, zt = b.q.z + b.q.nz * b.u; poses.push({ x: (xf + xt) / 2, z: (zf + zt) / 2, y: (a.q.y + b.q.y) / 2, ry: Math.atan2(-(zf - zt), xf - xt), rz: Math.atan2(a.q.y - b.q.y, Math.hypot(xf - xt, zf - zt)) }); }
      if (perto) {
        if (!Vt) { Vt = montarTrem(tr); RT.trens.set(tr.id, Vt); }
        vivos.add(tr.id); Vt.g.visible = true; Vt.tr = tr;
        Vt.carros.forEach((car, i) => { const p = poses[i]; car.rotation.order = 'YZX'; car.position.set(p.x, p.y, p.z); car.rotation.set(0, p.ry, p.rz); });
        /* portas: só do lado da plataforma */
        if (tr.fase !== 'rodando' && tr.est && tr._ladosEst !== tr.est) { tr._ladosEst = tr.est; tr._lados = ladosPortas(tr); }
        const k = tr.fase === 'rodando' ? 0 : tr.portas;
        Vt.carros.forEach((car) => car.userData.portas.forEach((pt) => { pt.g.position.x = (tr._lados && tr._lados.indexOf(pt.lado) >= 0 ? k : 0) * pt.sentido * pt.curso; }));
        if (Vt.dir !== tr.dir) { Vt.dir = tr.dir; luzesTrem(Vt); }
        if (Vt.tCarga === undefined || Vt.tCarga <= 0) { Vt.tCarga = 1.5; passageirosTrem(Vt); } else Vt.tCarga -= dt;
      } else {
        if (Vt) { RT.trens.delete(tr.id); if (Vt.g.parent) Vt.g.parent.remove(Vt.g); }
        if (dc < 1800 && poses[0].y > -2.5 && RT.longe && !RT.soInterior) poses.forEach((p) => { if (nLonge >= 1200) return; e.set(0, p.ry, p.rz); q.setFromEuler(e); sc.set(Lc, E.H - 0.4, E.W); pv.set(p.x, p.y + 0.4 + (E.H - 0.4) / 2, p.z); mtx.compose(pv, q, sc); RT.longe.setMatrixAt(nLonge++, mtx); });
      }
    });
    RT.trens.forEach((Vt, id) => { if (!vivos.has(id)) { if (Vt.g.parent) Vt.g.parent.remove(Vt.g); RT.trens.delete(id); } });
    if (RT.longe) { RT.longe.count = nLonge; RT.longe.instanceMatrix.needsUpdate = true; }
  }
  function montarTrem(tr) {
    const T = T3(), LG = tr.LG, E = LG.E, g = new T.Group(), carros = [], un = E.unidade || LG.vagoes;
    for (let i = 0; i < LG.vagoes; i++) { const cab = i % un === 0 ? 1 : (i % un === un - 1 || i === LG.vagoes - 1 ? -1 : 0); const molde = PC.carro(RT.eng, E, LG.L, i === 0 ? 1 : i === LG.vagoes - 1 ? -1 : cab); const c = molde.clone(); c.userData = Object.assign({}, molde.userData, { portas: [] });
      /* os grupos das portas do clone */
      const gs = c.children.filter((ch) => ch.isGroup); molde.userData.portas.forEach((pt, k) => { c.userData.portas.push(Object.assign({}, pt, { g: gs[k] })); });
      c.userData.lantern = c.children.filter((ch, j) => molde.children[j] && molde.userData.lantern.indexOf(molde.children[j]) >= 0);
      c.userData.sinais = c.children.filter((ch, j) => molde.children[j] && molde.userData.sinais.indexOf(molde.children[j]) >= 0);
      g.add(c); carros.push(c); }
    RT.grupo.add(g); marcar(g); const Vt = { g, carros, E, tr, Ltr: LG.Ltr, dir: 0 }; luzesTrem(Vt); return Vt;
  }
  /** Faróis brancos na frente, lanternas vermelhas atrás; letreiros com a linha e o destino. */
  function luzesTrem(Vt) {
    const T = T3(), tr = Vt.tr, LG = tr.LG, branco = PC.emis(T, '#fff7d6', 2.2), verm = PC.emis(T, '#ff2a2a', 2.0), ult = Vt.carros.length - 1;
    Vt.carros.forEach((car, i) => (car.userData.lantern || []).forEach((m) => { const frente = (i === 0 && tr.dir > 0) || (i === ult && tr.dir < 0), tras = (i === 0 && tr.dir < 0) || (i === ult && tr.dir > 0); m.material = frente ? branco : tras ? verm : PC.std(T, 'lantOff', 0x222222, 0.5); }));
    const term = tr.dir > 0 ? LG.para[LG.para.length - 1] : LG.para[0], nome = (R.est(RT.M, term.id) || {}).nome || '', txt = LG.L.sigla + ' ' + (LG.fechada ? (tr.dir > 0 ? 'CIRCULAR ⟳' : 'CIRCULAR ⟲') : nome.toUpperCase());
    const md = PC.matDestino(T, txt); Vt.carros.forEach((car) => (car.userData.sinais || []).forEach((m) => { m.material = md; }));
  }
  /** Lados (±1 no z do carro) em que há plataforma junto ao trem na parada. */
  function ladosPortas(tr) {
    const EL = tr.est.EL, N = EL && RT.niveis.find((n) => n.EL === EL); if (!N) return [1, -1];
    const sd = sdNo(tr.LG, EL), u = S.offsetEm(tr, tr.s).u * sd, out = []; N.EL.S.plats.forEach((p) => { if (p.u0 > u && p.u0 - u < tr.LG.E.W / 2 + 0.7) out.push(sd); if (p.u1 < u && u - p.u1 < tr.LG.E.W / 2 + 0.7) out.push(-sd); });
    return out.length ? out : [1];
  }
  function passageirosTrem(Vt) {
    const T = T3(), tr = Vt.tr, por = cl(Math.round(tr.carga / Math.max(1, Vt.carros.length) * 26 / Math.max(1, Vt.E.cap)), 0, 26);
    Vt.carros.forEach((car, i) => {
      let im = car.userData.gente; if (!im) { im = new T.InstancedMesh(PC.pessoaGeo(T), PC.std(T, 'genteTrem', 0xffffff, 0.8), 26); im.geometry.userData = { compartilhada: true }; const c = new T.Color(); for (let k = 0; k < 26; k++) { c.setHSL(((k * 0.137 + i * 0.07) % 1), 0.45, 0.42); im.setColorAt(k, c); } im.count = 0; im.frustumCulled = false; car.add(im); car.userData.gente = im; marcar(im); }
      if (im.count === por) return; const m4 = new T.Matrix4(), E = Vt.E; let n = 0; for (let k = 0; k < por; k++) { const x = (((k * 0.618) % 1) - 0.5) * (E.Lc - 3), z = ((((k * 0.381) % 1) - 0.5) * (E.W - 1.2)); m4.makeRotationY(k * 1.7); m4.setPosition(x, E.piso, z); im.setMatrixAt(n++, m4); }
      im.count = n; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
    });
  }

  // ─────────────────────────── streaming de trechos e estações ───────────────────────────
  function obraDeEst(M, id) { const o = M.obras.find((x) => !x.concluida && x.alvo === 'estacao' && x.ref === id); if (!o) return null; const a = S.obraAtual(o); return a.fase ? a.fase.vis : 'pronto'; }
  function ateObraTrecho(M, tch) {
    /* fração já escavada de um trecho em obra (tuneladora/NATM): até onde desenhar */
    const ax = tch.ax, os = M.obras.filter((o) => !o.concluida && o.alvo === 'trecho' && o.ref.indexOf(tch.cid + ':') === 0); if (!os.length) return null;
    let ate = null; os.forEach((o) => { const [a, b] = o.ref.split(':')[1].split('>'), sa = ax.est.find((s) => s.id === a), sb = ax.est.find((s) => s.id === b); if (!sa || !sb) return; const ini = Math.min(sa.s, sb.s) + 20, fim = Math.max(sa.s, sb.s) - 20; if (tch.k1 < ini || tch.k0 > fim) return;
      const at = S.obraAtual(o), F = at.F, iEsc = F.findIndex((f) => /escav|calota|fogo|terra|fundac/.test(f.id)); let frac = 0; if (iEsc < 0 || o.i > iEsc) frac = 1; else if (o.i === iEsc) frac = cl(o.prog / Math.max(0.01, F[iEsc].dias), 0, 1);
      const lim = ini + (fim - ini) * frac; ate = ate == null ? lim : Math.min(ate, lim); tch.frente = { s: lim, o, vis: at.fase && at.fase.vis }; });
    return ate == null ? null : Math.max(tch.k0, ate);
  }
  function streaming(V, dt) {
    const cam = V._camera, M = RT.M, t0 = performance.now(), sob = cam.y < -1;
    RT.tObra -= dt; const refazObra = RT.tObra <= 0; if (refazObra) RT.tObra = 3;
    /* trechos */
    const cand = [];
    RT.trechos.forEach((t) => { const d = dist2(cam.x, cam.z, t.x, t.z) - 100, lim = t.elev ? 1300 : (sob ? 520 : 380);
      if (t.g && d > lim + 150) { descartarGrupo(t.g); t.g = null; t.assinatura = ''; return; }
      if (d < lim) { let ass = ''; if (refazObra || !t.g) { const ate = ateObraTrecho(M, t); ass = ate == null ? 'ok' : 'o' + Math.round(ate); if (t.g && ass !== t.assinatura) { descartarGrupo(t.g); t.g = null; } t.assinaturaNova = ass; } if (!t.g) cand.push({ t, d }); } });
    cand.sort((a, b) => a.d - b.d);
    for (const { t } of cand) { if (performance.now() - t0 > 7 && t !== cand[0].t) break; const ate = ateObraTrecho(M, t); try { t.g = PC.trecho(RT.eng, t.ax, t.k0, t.k1, { M, expressos: t.temX, ateObra: ate }); sinais(t); if (t.frente && ate != null && ate < t.k1) maquinaObra(t); RT.grupo.add(t.g); blocos(t.g); marcar(t.g); t.assinatura = ate == null ? 'ok' : 'o' + Math.round(ate); } catch (e) { avisar('trecho', e); t.g = new (T3().Group)(); RT.grupo.add(t.g); } }
    /* níveis de estação */
    const candN = [];
    RT.niveis.forEach((N) => { const d = dist2(cam.x, cam.z, N.x, N.z) - N.EL.Lp / 2, lim = N.elev ? 900 : 340; const fase = obraDeEst(M, N.EL.e.id);
      if (N.g && (d > lim + 120 || (refazObra && fase !== N.fase))) { descartarGrupo(N.g); N.g = null; N.dyn = null; N.multidao = null; if (refazObra && fase !== N.fase) { montarHash(M, RT.G); montarOclusor(M, RT.G); } }
      if (!N.g && d < lim) candN.push({ N, d, fase }); });
    candN.sort((a, b) => a.d - b.d);
    for (const { N, fase } of candN) { if (performance.now() - t0 > 9 && N !== candN[0].N) break; try { const r = PC.nivel(RT.eng, N.EL, { fase }); N.g = r.g; N.dyn = r.dyn; N.fase = fase; RT.grupo.add(N.g); blocos(N.g); multidao(N); marcar(N.g); } catch (e) { avisar('nivel', e); N.g = new (T3().Group)(); RT.grupo.add(N.g); } }
    /* [269ª] passagens de baldeação */
    (RT.passagens || []).forEach((Pp) => { const d = dist2(cam.x, cam.z, Pp.x, Pp.z) - Pp.PS.L / 2; if (Pp.g && d > 460) { descartarGrupo(Pp.g); Pp.g = null; } else if (!Pp.g && d < 340 && !obraDeEst(M, Pp.PS.e.id)) { try { Pp.g = PC.passagem(RT.eng, Pp.PS); RT.grupo.add(Pp.g); marcar(Pp.g); } catch (e) { avisar('passagem', e); Pp.g = new (T3().Group)(); } } });
  }
  /** Tuneladora (ou frente NATM) na frente de escavação do trecho em obra. */
  function maquinaObra(t) {
    const T = T3(), fr = t.frente; if (!fr || fr.s < t.k0 || fr.s > t.k1) return; const q = R.noEixo(t.ax, fr.s), ry = Math.atan2(-q.tz, q.tx);
    if (fr.vis === 'tbm' && window.Tuneladora && Tuneladora.montar) { const K = window.ObjDet.kit(RT.eng, false, 0), P = new window.ObjDet.Pecas(T, K); Tuneladora.montar(P, K, { D: Math.min(9.4, (q.meia + t.ax.E.W / 2 + 1.1) * 2), xFrente: 0, Lg: 40, yPiso: 0, girar: true, aneis: true }); const g = new T.Group(); P.finalizar(g); g.position.set(q.x, q.y + 2.0 - Math.min(9.4, (q.meia + t.ax.E.W / 2 + 1.1) * 2) / 2 + 0.0, q.z); g.rotation.y = ry; t.g.add(g); }
    else { const g = new T.Group(), m = PC.std(T, 'frenteNatm', 0x6b5b4a, 0.95); const b = new T.Mesh(new T.BoxGeometry(0.6, 6, (q.meia + 3) * 2), m); b.position.set(0, 2.6, 0); g.add(b); g.position.set(q.x, q.y, q.z); g.rotation.y = ry; t.g.add(g); }
  }
  /** Sinais de bloco (3 focos) a cada 300 m de cada via, com trip-stop; as cores vêm da ocupação (animar). */
  function sinais(t) {
    const T = T3(), M = RT.M, ax = t.ax, LG0 = [...RT.G.linhas.values()].find((LG) => LG.C.id === t.cid); if (!LG0) return; if (S.sinalDe(M, LG0) !== 'bloco') return;
    const Lb = D.SINALIZACAO.bloco.bloco, mao = LG0.mao, lados = [-1, 1].concat(t.temX ? [-2, 2] : []), lista = [];
    for (let b = Math.ceil(t.k0 / Lb); b * Lb < t.k1; b++) { const s = b * Lb, e9 = ax.EST[Math.min(ax.N - 1, Math.round(s))]; if (e9 === 9 || e9 === 8) continue; lados.forEach((ld) => { const dir = Math.sign(ld) * mao, q = R.noEixo(ax, s), u = Math.sign(ld) * (Math.abs(ld) > 1 ? q.meiaX : q.meia) + dir * (ax.E.W / 2 + 0.45); lista.push({ s, ld, dir, x: q.x + q.nx * u, z: q.z + q.nz * u, y: q.y, ry: Math.atan2(-q.tz, q.tx) + (dir > 0 ? Math.PI : 0) }); }); }
    if (!lista.length) return;
    const caixa = new T.InstancedMesh(new T.BoxGeometry(0.28, 0.85, 0.22), PC.std(T, 'sinalCx', 0x111111, 0.6), lista.length), luz = new T.InstancedMesh(new T.SphereGeometry(0.075, 8, 6), new T.MeshBasicMaterial({ color: 0xffffff }), lista.length * 3), trip = new T.InstancedMesh(new T.BoxGeometry(0.5, 0.08, 0.06), PC.std(T, 'trip', 0xf2c230, 0.5), lista.length);
    const m4 = new T.Matrix4(), qq = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), one = new T.Vector3(1, 1, 1), off = new T.Color(0x1a1a1a);
    lista.forEach((sg, i) => { e.set(0, sg.ry, 0); qq.setFromEuler(e); v.set(sg.x, sg.y + 2.6, sg.z); m4.compose(v, qq, one); caixa.setMatrixAt(i, m4); for (let k = 0; k < 3; k++) { const fx = Math.cos(sg.ry) * 0.12, fz = -Math.sin(sg.ry) * 0.12; v.set(sg.x + fx, sg.y + 2.88 - k * 0.27, sg.z + fz); m4.compose(v, qq, one); luz.setMatrixAt(i * 3 + k, m4); luz.setColorAt(i * 3 + k, off); } v.set(sg.x, sg.y + 0.1, sg.z); m4.compose(v, qq, one); trip.setMatrixAt(i, m4); });
    [caixa, luz, trip].forEach((m) => { m.frustumCulled = false; t.g.add(m); }); t.sinais = { lista, luz };
  }

  // ─────────────────────────── animação: sinais, PSD, rolantes, catracas, painéis, multidão, luzes ───────────────────────────
  function animar(V, dt) {
    const T = T3(), cam = V._camera, M = RT.M;
    RT.tSel -= dt; if (RT.tSel <= 0) { RT.tSel = 0.3; const occ = S.ocupados(M), Lb = D.SINALIZACAO.bloco.bloco, cs = { v: new T.Color(0x22e36a), a: new T.Color(0xffc21a), r: new T.Color(0xff2a2a), o: new T.Color(0x1a1a1a) };
      RT.trechos.forEach((t) => { if (!t.g || !t.sinais) return; const { lista, luz } = t.sinais; lista.forEach((sg, i) => { const b = Math.round(sg.s / Lb), p1 = sg.dir > 0 ? b : b - 1, p2 = p1 + sg.dir, k = t.cid + '|' + sg.ld + '|'; const asp = occ.get(k + p1) ? 'r' : occ.get(k + p2) ? 'a' : 'v'; ['v', 'a', 'r'].forEach((c, j) => luz.setColorAt(i * 3 + j, asp === c ? cs[c] : cs.o)); }); if (luz.instanceColor) luz.instanceColor.needsUpdate = true; }); }
    const perto = RT.niveis.filter((N) => N.g && N.dyn && dist2(cam.x, cam.z, N.x, N.z) < 250);
    perto.forEach((N) => {
      N.dyn.rolantes.forEach((r) => { if (r.m.map) r.m.map.offset.x += dt * 0.5 * r.sobe / 0.4; });
      N.dyn.catracas.forEach((c) => { if (c.t > 0) { c.t = Math.max(0, c.t - dt * 1.5); if (c.portao) c.g.rotation.y = -c.sinal * Math.sin((1 - c.t) * Math.PI) * 1.4; else c.g.rotation.x = (1 - c.t) * TAU / 3; } });
      N.dyn.psd.forEach((p) => { let k = 0; S.S.trens.forEach((tr) => { if (tr.est && tr.est.EL === N.EL && tr.fase !== 'rodando' && ladoNoNivel(tr, N.EL) === p.lado) k = Math.max(k, tr.portas); }); if (Math.abs(k - p.k) > 0.005) { p.k = k; p.grupos.forEach((g, i) => { g.position.x = (i ? 1 : -1) * p.curso * k; }); } });
    });
    RT.tPain -= dt; if (RT.tPain <= 0) { RT.tPain = 1; perto.forEach((N) => { paineis(N); multidao(N); }); luzesEstacao(cam); }
  }
  function paineis(N) {
    const EL = N.EL, prox = S.proximos(EL.e.id, 12).filter((p) => !!paradaNo(p.tr.LG, EL)), M = RT.M;
    N.dyn.paineis.forEach((pn) => {
      const p = EL.S.plats[pn.plat]; const lados = EL.S.vias.filter((v) => (v.u > p.u1 && v.u - p.u1 < 3) || (v.u < p.u0 && p.u0 - v.u < 3)).map((v) => v.lado);
      const lista = prox.filter((x) => lados.indexOf(S.lado(x.tr) * (x.dir / x.tr.dir) * sdNo(x.tr.LG, EL)) >= 0).slice(0, 3), g = pn.cv.getContext('2d'); g.fillStyle = '#050505'; g.fillRect(0, 0, 512, 128);
      g.font = 'bold 30px "Courier New", monospace'; g.textBaseline = 'middle';
      if (!lista.length) { g.fillStyle = '#f59e0b'; g.fillText('SEM PREVISÃO', 16, 64); }
      lista.forEach((x, i) => { const L = x.tr.LG.L, y = 22 + i * 42; g.fillStyle = L.cor; g.beginPath(); g.arc(30, y, 16, 0, TAU); g.fill(); g.fillStyle = D.textoSobre(L.cor); g.font = 'bold 22px Helvetica'; g.textAlign = 'center'; g.fillText(L.sigla, 30, y + 1); g.textAlign = 'left';
        const term = x.tr.LG.fechada ? 'CIRCULAR' : ((R.est(M, (x.dir > 0 ? x.tr.LG.para[x.tr.LG.para.length - 1] : x.tr.LG.para[0]).id) || {}).nome || '').toUpperCase().slice(0, 16);
        g.font = 'bold 26px "Courier New", monospace'; g.fillStyle = '#ff9d2e'; g.fillText(term, 56, y + 1); g.fillText(x.naPlat ? 'AGORA' : Math.max(1, Math.round(x.t / 60)) + ' min', 400, y + 1); });
      pn.tex.needsUpdate = true;
    });
  }
  /** Multidão instanciada nas plataformas (quantidade ∝ quem espera). */
  function multidao(N) {
    const T = T3(), EL = N.EL; if (!N.g) return; let im = N.multidao;
    if (!im) { im = new T.InstancedMesh(PC.pessoaGeo(T), PC.std(T, 'genteEst', 0xffffff, 0.8), 160); im.geometry.userData = { compartilhada: true }; const c = new T.Color(); for (let k = 0; k < 160; k++) { c.setHSL((k * 0.137) % 1, 0.35 + (k % 3) * 0.12, 0.3 + (k % 5) * 0.06); im.setColorAt(k, c); } im.count = 0; im.frustumCulled = false; N.g.add(im); N.multidao = im; marcar(im); }
    const m4 = new T.Matrix4(); let n = 0;
    EL.S.plats.forEach((p, ip) => {
      const lados = EL.S.vias.filter((v) => (v.u > p.u1 && v.u - p.u1 < 3) || (v.u < p.u0 && p.u0 - v.u < 3));
      let esp = 0; RT.G.linhas.forEach((LG, lid) => { if (!paradaNo(LG, EL)) return; const sd = sdNo(LG, EL); lados.forEach((v) => { const dir = Math.sign(v.lado) * LG.mao * sd; if ((Math.abs(v.lado) > 1) !== LG.expresso) return; esp += S.esperando(EL.e.id, lid, dir); }); });
      const qt = cl(Math.round(Math.sqrt(esp) * 3), 0, 160 / EL.S.plats.length | 0);
      for (let k = 0; k < qt && n < 160; k++) { const fa = ((k * 0.618 + ip * 0.3) % 1), fu = ((k * 0.381 + 0.2) % 1), a = p.a0 + 4 + fa * (p.a1 - p.a0 - 8), u = p.u0 + 0.9 + fu * Math.max(0.2, p.u1 - p.u0 - 1.8);
        if (EL.escadas.some((r) => a > r.a0 - 0.5 && a < r.a1 + 0.5 && u > r.u0 - 0.5 && u < r.u1 + 0.5)) continue;
        m4.makeRotationY((lados[0] && lados[0].u > u ? -Math.PI / 2 : Math.PI / 2) + (k % 7 - 3) * 0.2); const [x, z] = [a, u]; m4.setPosition(x, EL.yP, z); im.setMatrixAt(n++, m4); }
    });
    /* o grupo do nível está no mundo (peças em coordenadas locais do nível → o InstancedMesh também) */
    im.count = n; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
  }
  function luzesEstacao(cam) {
    const ns = RT.niveis.filter((N) => N.g && cam.y < 1 && dist2(cam.x, cam.z, N.x, N.z) < 200).sort((a, b) => dist2(cam.x, cam.z, a.x, a.z) - dist2(cam.x, cam.z, b.x, b.z)).slice(0, 2);
    let i = 0; ns.forEach((N) => { const EL = N.EL, [la] = R.paraLocal(EL.frame, cam.x, cam.z); [-30, 0, 30].forEach((d) => { const l = RT.luzes[i++]; if (!l) return; const a = cl(la + d, -EL.Lp / 2, EL.Lp / 2), [x, z] = R.paraMundo(EL.frame, a, 0); l.position.set(x, EL.yP + 3.0, z); l.intensity = 1.6; l.distance = 55; l.visible = true; }); });
    for (; i < RT.luzes.length; i++) { RT.luzes[i].visible = false; }
  }

  // ─────────────────────────── grupos dos níveis: posição/rotação no mundo ───────────────────────────
  /* As peças do nível são montadas no referencial (a, y, u); o grupo é posto no centro da estação e girado para a direção da via. */
  const _nivelOrig = PC.nivel;
  PC.nivel = function (eng, EL, ctx) { const r = _nivelOrig(eng, EL, ctx); const fr = EL.frame; r.g.position.set(fr.cx, 0, fr.cz); r.g.rotation.y = Math.atan2(-fr.tz, fr.tx); return r; };

  // ─────────────────────────── anúncios e HUD ───────────────────────────
  let _leg = null, _legAte = 0;
  function legenda(txt, ms) { if (!_leg) { _leg = document.createElement('div'); _leg.className = 'metro-legenda'; _leg.style.cssText = 'position:fixed;left:50%;bottom:150px;transform:translateX(-50%);z-index:9001;background:rgba(10,10,10,.88);color:#fef3c7;font:14px system-ui,Arial;padding:7px 14px;border-radius:8px;pointer-events:none;max-width:78vw;text-align:center;border-left:4px solid #f59e0b'; document.body.appendChild(_leg); } _leg.textContent = txt; _leg.style.display = 'block'; _legAte = performance.now() + (ms || 6500); }
  function aviso(txt, ms) { legenda(txt, ms || 3500); }
  let _ac = null; function ctxAudio() { try { const A = window.AudioFX; _ac = (A && A._ctx) || _ac || new (window.AudioContext || window.webkitAudioContext)(); if (_ac.state === 'suspended') _ac.resume(); return _ac; } catch (e) { return null; } }
  function bip(f, d) { const c = ctxAudio(); if (!c) return; const o = c.createOscillator(), g = c.createGain(), t = c.currentTime; o.frequency.value = f; g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + d + 0.05); }
  /** "Ding-dong" (duas notas descendentes) antes do aviso de portas. */
  function dingDong() { const c = ctxAudio(); if (!c) return; [[659.3, 0], [523.3, 0.45]].forEach(([f, dl]) => { const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + dl; o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1); o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 1.2); }); }
  function falar(txt) { legenda('📢 ' + txt); try { if (window.speechSynthesis && window.SpeechSynthesisUtterance) { const u = new SpeechSynthesisUtterance(txt); u.lang = 'pt-BR'; u.rate = 0.98; const vz = speechSynthesis.getVoices().find((v) => /pt[-_]BR/i.test(v.lang)); if (vz) u.voice = vz; speechSynthesis.cancel(); speechSynthesis.speak(u); } } catch (e) { /* sem voz */ } }
  function baldeacoes(eid, lidAtual) { const M = RT.M; return M.linhas.filter((L) => L.id !== lidAtual && (L.estacoes || []).indexOf(eid) >= 0).map((L) => L.sigla); }
  S.ouvir((tipo, tr) => {
    if (!RT.hash || !tr || !tr.LG) return; const V = window.View3D; if (!V || !V._camera) return; const cam = V._camera, abordo = RT.carona && RT.carona.V && RT.carona.V.tr === tr;
    const naPlat = tr.est && RT.niveis.some((N) => N.EL.e.id === tr.est.id && dist2(cam.x, cam.z, N.x, N.z) < N.EL.Lp / 2 + 20 && Math.abs(cam.y - N.EL.yP - 1.65) < 3);
    if (!abordo && !(naPlat && tipo === 'fechando')) return; const M = RT.M, nm = (id) => (R.est(M, id) || {}).nome || '';
    if (tipo === 'chegou' && abordo) { const b = baldeacoes(tr.est.id, tr.lid); falar('Esta é a estação ' + nm(tr.est.id) + '.' + (b.length ? ' Baldeação para as linhas ' + b.join(', ') + '.' : '')); }
    else if (tipo === 'fechando') { dingDong(); setTimeout(() => falar('Afastem-se das portas, por favor.'), 900); }
    else if (tipo === 'partiu' && abordo) { const p = tr.LG.para[tr.prox]; if (p) setTimeout(() => { const term = tr.LG.fechada ? 'Circular' : nm((tr.dir > 0 ? tr.LG.para[tr.LG.para.length - 1] : tr.LG.para[0]).id); falar('Este é o trem da linha ' + tr.LG.L.sigla + ', sentido ' + term + '. Próxima estação: ' + nm(p.id) + '.'); }, 1500); }
  });
  function hud(V) {
    if (_leg && _legAte && performance.now() > _legAte) { _leg.style.display = 'none'; _legAte = 0; }
    const cam = V._camera, M = RT.M; if (!RT.hud) { RT.hud = document.createElement('div'); RT.hud.className = 'metro-hud'; RT.hud.style.cssText = 'position:fixed;right:12px;top:118px;z-index:8999;background:rgba(10,12,16,.82);color:#e5e7eb;font:12px system-ui,Arial;padding:8px 10px;border-radius:8px;min-width:200px;max-width:280px;pointer-events:none;display:none'; document.body.appendChild(RT.hud); }
    if (!V._container || !V._container.isConnected) { RT.hud.style.display = 'none'; return; }
    const at = RT.pisoAt; let html = '';
    const bola = (L) => '<span style="display:inline-block;min-width:18px;height:18px;line-height:18px;border-radius:9px;background:' + L.cor + ';color:' + D.textoSobre(L.cor) + ';text-align:center;font-weight:700;margin-right:3px">' + L.sigla + '</span>';
    if (at && at.r.zona === 'trem') { const tr = at.r.trem.tr, LG = tr.LG, p = LG.para[tr.prox]; html = bola(LG.L) + '<b>' + LG.L.nome + '</b><br>' + (tr.fase === 'rodando' ? Math.round(tr.v * 3.6) + ' km/h · próxima: <b>' + ((p && R.est(M, p.id) || {}).nome || '—') + '</b>' : 'Parado em <b>' + ((tr.est && R.est(M, tr.est.id) || {}).nome || '') + '</b> — portas ' + (tr.fase === 'embarque' ? 'abertas' : tr.fase)) + '<br><span style="opacity:.7">' + tr.num + ' · ' + Math.round(tr.carga) + '/' + LG.cap + ' passageiros · sinal ' + (tr.aspecto || '—') + '</span>'; }
    else if (at && at.r.EL) { const EL = at.r.EL, prox = S.proximos(EL.e.id, 4); html = '<b>🚇 ' + EL.e.nome + '</b> <span style="opacity:.6">(' + D.TIPOS_ESTACAO[EL.tipo].curto + ', ' + EL.nivel + ')</span><br>' + M.linhas.filter((L) => (L.estacoes || []).indexOf(EL.e.id) >= 0).map(bola).join('') + '<br>' + prox.map((x) => bola(x.tr.LG.L) + (x.naPlat ? 'na plataforma' : Math.max(1, Math.round(x.t / 60)) + ' min') + (x.dir > 0 ? ' ↗' : ' ↙')).join('<br>') + '<br><span style="opacity:.75">' + (at.r.zona === 'livre' ? 'Área livre — E na catraca para pagar' : at.r.zona === 'paga' ? 'Área paga' : at.r.zona === 'via' ? '⚠️ Na via!' : '') + '</span>'; }
    else if (at && at.r.tunel) html = '⚠️ <b>No túnel</b> — cuidado com os trens';
    if (html) html += '<div style="margin-top:4px;opacity:.85">💳 ' + moeda(M, M.jogador.saldo) + '</div>';
    RT.hud.style.display = html ? 'block' : 'none'; if (html && RT.hud.innerHTML !== html) RT.hud.innerHTML = html;
  }

  // ─────────────────────────── ganchos no motor ───────────────────────────
  const E3 = window.Engine3D;
  if (E3 && E3.prototype && !E3.prototype._metroHook) {
    E3.prototype._metroHook = true; const s0 = E3.prototype.setScene;
    /* só o motor do "Ver em 3D" monta o metrô (miniaturas/prévias usam outros motores) */
    E3.prototype.setScene = function (mapData) { const r = s0.apply(this, arguments); try { const V = window.View3D; if (V && V._engine && V._engine !== this) return r; if (mapData && mapData.metro && mapData.metro.linhas && mapData.metro.linhas.length) construir(this, mapData); else if (RT.eng === this) descartar(); } catch (e) { console.warn('[Metrô] 3D:', e); } return r; };
  }
  if (!window.View3D || !window.Mapping) document.addEventListener('DOMContentLoaded', ganchos); else ganchos();
  document.addEventListener('metro:alterou', (e) => { if (RT.M && e.detail && e.detail.geo === false && RT.grupo) { /* obras/estado: o streaming refaz sozinho */ } });

  /** Teleporta a câmera para a plataforma de uma estação (usado pelo mapa da malha e pelos testes). */
  function irPara(eid, opc) {
    const V = window.View3D; if (!V || !V._camera || !RT.G) return false; const ns = RT.G.porEst.get(eid); if (!ns || !ns.length) return false; const EL = ns[(opc && opc.nivel) || 0];
    const p = EL.S.plats[0], a = (opc && opc.a != null) ? opc.a : -EL.Lp / 4, u = (p.u0 + p.u1) / 2, [x, z] = R.paraMundo(EL.frame, a, u);
    const cam = V._camera; cam.x = x; cam.z = z; cam.y = EL.yP + (V.EYE_HEIGHT || 1.65); cam.yaw = Math.atan2(-EL.frame.tx, EL.frame.tz) + (opc && opc.yaw || 0); if (V._vel) V._vel.y = 0; V._grounded = true; return true;
  }
  window.Metro3D = { marcar, CAMADA, RT, construir, descartar, preparar, pisosEm, melhorPiso, irPara, aviso, falar };
})();
