/* =====================================================================================================================
 * [204ª] GARAGEM DOS PRÉDIOS — carros que entram pela rampa, estacionam no 1º subsolo e depois vão embora.
 *
 * VISITANTES (por torre com subsolo, até 3 ao mesmo tempo, um a cada ~20 s com a câmera a menos de 300 m):
 *   1. chegam pela faixa da rua mais próxima da rampa (grafo viário do ODTransito — sentido da mão que passa do lado do prédio) e
 *      entram por uma curva de Bézier; sem rua por perto, chegam em linha reta pela frente da rampa;
 *   2. param antes da cancela; a câmera LPR lê a placa (1,5 s) e a haste sobe (a cancela da rua e a interna do subsolo são articuladas);
 *   3. descem a rampa de 20 % (altura e arfagem pela rampa), entram pela abertura do muro e seguem pelos corredores da garagem até uma
 *      vaga livre — o caminho é calculado na planta ASCII do 1º subsolo (Dijkstra nas células livres, com custo maior junto de vagas e
 *      paredes, para andar pelo meio do corredor) e suavizado (Chaikin);
 *   4. entram de frente na vaga, ficam de 35 a 80 s, saem de ré até o corredor, voltam pelo mesmo caminho, sobem a rampa, esperam a
 *      cancela e voltam para a rua (seguem na faixa e somem 45 m depois).
 *   Andam devagar (3–4 m/s na garagem, 1,5 m/s manobrando) e param se houver outro carro (visitante ou o que você dirige) na frente.
 * O CARRO QUE VOCÊ DIRIGE também desce a rampa e anda na garagem (od-veiculos.js + ODPredio.pisoCarro/colisaoCarro), e a cancela abre
 *   quando ele chega perto.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const OD = window.ObjDet, TAU = Math.PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const CFG = { max: 3, intervalo: 20, permanencia: [35, 80], alcance: 300, hiberna: 450 };
  const MODELOS = ['hatch', 'popular', 'sedan', 'suv', 'picape', 'esportivo'], CORES = [0xe5e7eb, 0x111827, 0x9ca3af, 0x7f1d1d, 0x1e3a8a, 0xd1d5db, 0x14532d, 0xb45309];
  const RT = new Map();   /* id do prédio → { R, carros, prox, ocup:Set, n } */
  window.addEventListener('od:motor-fechado', (e) => { if (e.detail.eng._estudio3d) return; RT.forEach((G) => G.carros.forEach((c) => { try { liberarCarro(c); } catch (x) { /* ignora */ } })); RT.clear(); });   /* [379ª] os carros da cena que fechou */
  let _seq = 0;
  const rnd = () => Math.random();

  // ─────────────────────────── caminhos ───────────────────────────
  function chaikin(pts, it) { let P = pts; for (let k = 0; k < (it || 2); k++) { if (P.length < 3) return P; const Q = [P[0]]; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1]; Q.push({ x: a.x * 0.75 + b.x * 0.25, z: a.z * 0.75 + b.z * 0.25 }, { x: a.x * 0.25 + b.x * 0.75, z: a.z * 0.25 + b.z * 0.75 }); } Q.push(P[P.length - 1]); P = Q; } return P; }
  function linha(pts) { const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z)); return { pts, L, total: L[L.length - 1] }; }
  function ponto(C, d) { const { pts, L } = C; if (pts.length < 2) return { x: pts[0].x, z: pts[0].z, hx: 1, hz: 0 }; let i = 1; while (i < L.length - 1 && L[i] < d) i++; const f = cl((d - L[i - 1]) / ((L[i] - L[i - 1]) || 1), 0, 1); return { x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * f, z: pts[i - 1].z + (pts[i].z - pts[i - 1].z) * f, hx: pts[i].x - pts[i - 1].x, hz: pts[i].z - pts[i - 1].z }; }
  function bezier(a, c, b, n) { const out = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; out.push({ x: u * u * a.x + 2 * u * t * c.x + t * t * b.x, z: u * u * a.z + 2 * u * t * c.z + t * t * b.z }); } return out; }
  /** Reamostra a polilinha a cada 'passo' metros. */
  function densa(pts, passo) { const C = linha(pts), out = []; for (let d = 0; d < C.total; d += passo) { const q = ponto(C, d); out.push({ x: q.x, z: q.z }); } out.push(pts[pts.length - 1]); return out; }
  /** Desloca o caminho 'off' metros para a direita do sentido de marcha (mão de direção), com transição de 3 m nas pontas pedidas:
   *  quem entra e quem sai usam meias-pistas diferentes da rampa (4 m), do patamar e dos corredores e se cruzam sem se travar. */
  function aDireita(pts, off, ini, fim) {
    const P = densa(pts, 0.5), C = linha(P);
    return P.map((q, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], tx = b.x - a.x, tz = b.z - a.z, n = Math.hypot(tx, tz) || 1, d = C.L[i];
      const f = Math.min(ini ? d / 3 : 1, fim ? (C.total - d) / 3 : 1, 1); return { x: q.x - tz / n * off * f, z: q.z + tx / n * off * f }; });
  }
  /** Caminho pelas células livres do 1º subsolo, da célula (i0,j0) à (i1,j1); devolve pontos locais ou null. */
  function caminhoGaragem(R, a, b) {
    const { G, W, D, p } = R, L = ODPredio.plantaDe(R.obj, p, G, -1, W, D).split('\n'), nc = G.nc, nr = G.nr;
    const ch = (i, j) => (L[j] && L[j][i]) || '#', livre = (i, j) => { const c = ch(i, j); return c === '.' || c === 'K'; };
    const cel = (q) => ({ i: cl(Math.floor((q.x + W / 2) / G.cx), 0, nc - 1), j: cl(Math.floor((q.z + D / 2) / G.cz), 0, nr - 1) });
    const s = cel(a), t = cel(b); if (!livre(t.i, t.j)) return null;
    const N = nc * nr, dist = new Float64Array(N).fill(Infinity), ant = new Int32Array(N).fill(-1), feito = new Uint8Array(N), idx = (i, j) => j * nc + i;
    const pena = (i, j) => { let n = 0; for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) if ((di || dj) && !livre(i + di, j + dj)) n++; return 1 + n * 1.5; };
    dist[idx(s.i, s.j)] = 0;
    for (let it = 0; it < N; it++) {
      let u = -1, bd = Infinity; for (let k = 0; k < N; k++) if (!feito[k] && dist[k] < bd) { bd = dist[k]; u = k; } if (u < 0) break; feito[u] = 1; if (u === idx(t.i, t.j)) break;
      const ui = u % nc, uj = (u / nc) | 0;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([di, dj]) => { const vi = ui + di, vj = uj + dj; if (vi < 0 || vj < 0 || vi >= nc || vj >= nr || !livre(vi, vj)) return; const v = idx(vi, vj), nd = bd + pena(vi, vj); if (nd < dist[v]) { dist[v] = nd; ant[v] = u; } });
    }
    if (!isFinite(dist[idx(t.i, t.j)])) return null;
    const cells = []; for (let u = idx(t.i, t.j); u >= 0; u = ant[u]) cells.unshift(u);
    const pts = cells.map((u) => ({ x: -W / 2 + ((u % nc) + 0.5) * G.cx, z: -D / 2 + (((u / nc) | 0) + 0.5) * G.cz }));
    const simp = [pts[0]]; for (let i = 1; i < pts.length - 1; i++) { const A = simp[simp.length - 1], B = pts[i], C = pts[i + 1]; if (Math.abs((B.x - A.x) * (C.z - A.z) - (B.z - A.z) * (C.x - A.x)) > 1e-6) simp.push(B); } simp.push(pts[pts.length - 1]);
    return simp;
  }
  /** Faixa da rua por onde o visitante chega (local do prédio) ou null. */
  function faixaRua(R, E) {
    const T = window.ODTransito, Gr = T && T.grafo && T.grafo(); if (!Gr || !Gr.segs) return null;
    const Ew = ODPredio.paraMundo(R, E.x, E.z); let best = null, bd = 1e9;
    Gr.segs.forEach((s) => { const q = T.projetar(s, Ew.x, Ew.z); if (q.t < 14 || q.t > s.len - 14) return; const d = Math.abs(q.l) - s.D / 2; if (d < 18 && d < bd) { bd = d; best = { s, q }; } });
    if (!best) return null;
    const { s, q } = best, dir = Math.sign(q.l) || 1, off = s.faixas[s.faixas.length - 1] * dir, pf = (t) => ({ x: s.A.x + s.u.x * t + s.n.x * off, z: s.A.z + s.u.z * t + s.n.z * off });
    const tE = q.t, loc = (w) => ODPredio.paraLocal(R, w.x, w.z), cl2 = (t) => cl(t, 0, s.len);
    return {
      chegada: [pf(cl2(tE - dir * 45)), pf(cl2(tE - dir * 12))].map(loc).concat(bezier(loc(pf(cl2(tE - dir * 12))), loc(pf(tE)), E, 10).slice(1)),
      saida: bezier(E, loc(pf(tE)), loc(pf(cl2(tE + dir * 12))), 10).concat([loc(pf(cl2(tE + dir * 45)))]),
    };
  }

  // ─────────────────────────── carro visitante ───────────────────────────
  /* [379ª] "Dedique-se as otimizações e correções do projeto": cada visitante que chegava era construído do zero (pintura, faróis, rodas, bancos…:
     100 a 300 ms de uma vez, um tranco a cada poucos segundos na cidade). Agora cada modelo/cor é construído uma vez (molde) e os seguintes são
     cópias que usam a mesma geometria; com 8 moldes prontos, os próximos visitantes saem deles. Molde novo só com a câmera parada. */
  const MOLDES = new Map(), MAX_MOLDES = 8;
  const andando = (eng) => !!(eng && eng._mv378 && performance.now() - eng._mv378.t < 400);
  function moldesDe(eng) { MOLDES.forEach((M, k) => { if (M.eng !== eng) { M.car.g.traverse((x) => { if (x.geometry) x.geometry.dispose(); if (x.material && x.material.userData && x.material.userData.odCarro) x.material.dispose(); }); MOLDES.delete(k); } }); return [...MOLDES.values()]; }
  function copiar(T, x, rodas) {
    const n = x.isMesh ? new T.Mesh(x.geometry, x.material) : x.isPoints ? new T.Points(x.geometry, x.material) : x.isLine ? new T[x.isLineSegments ? 'LineSegments' : 'Line'](x.geometry, x.material) : x.isLight || x.isSprite ? x.clone(false) : new T.Group();
    n.name = x.name; n.visible = x.visible; n.renderOrder = x.renderOrder; n.castShadow = false; n.receiveShadow = x.receiveShadow; n.position.copy(x.position); n.quaternion.copy(x.quaternion); n.scale.copy(x.scale); n.userData = Object.assign({}, x.userData);
    n.userData.semAssar = true;   /* anda pelo mapa: fora da malha única do prédio (era posto nela, saía e a célula era refeita) */
    if (n.isMesh) n.raycast = () => {}; if (n.userData.parte === 'roda') rodas.push(n);
    x.children.forEach((f) => n.add(copiar(T, f, rodas))); return n;
  }
  /** Um visitante pronto para entrar na cena, ou null (nenhum molde ainda e a câmera andando: tenta de novo daqui a pouco). */
  function visitante(R) {
    const eng = R.engine, prontos = moldesDe(eng); let M = null;
    if (prontos.length < MAX_MOLDES && !(andando(eng))) {
      for (let k = 0; k < 6 && !M; k++) { const mod = MODELOS[Math.floor(rnd() * MODELOS.length)], cor = CORES[Math.floor(rnd() * CORES.length)], ch = mod + '|' + cor; if (MOLDES.has(ch)) continue; const car = montarCarro(R, mod, cor); if (car) { M = { eng, mod, car }; MOLDES.set(ch, M); } }
    }
    if (!M && prontos.length) M = prontos[Math.floor(rnd() * prontos.length)];
    if (!M) return null; const rodas = [], g = copiar(R.T, M.car.g, rodas);
    return { mod: M.mod, car: { g, rodas, L: M.car.L, rr: M.car.rr, m: M.car.m } };
  }
  function montarCarro(R, mod, cor) {
    const eng = R.engine, T = R.T, d = OD.REG.carro, m = d && d.modelos[mod]; if (!m) return null;
    const K = OD.kit(eng, false, 0), P = new OD.Pecas(T, K), id = 'gar_' + (++_seq);
    try { m.build(P, { T, K, W: m.w, H: m.h, D: m.d, obj: { tipo: 'carro', modelo: mod, id, veiculo: {} }, m, cor, wf: false, engine: eng, g: null, TAU }); } catch (e) { P.caixa(m.w, m.h * 0.6, m.d, 0, m.h * 0.3, 0, K.pintado(cor)); }
    const g = new T.Group(); P.finalizar(g); g.userData.parte = 'carro_visitante'; g.userData.semPick = true; const rodas = [];
    g.traverse((x) => { if (x.isMesh) { x.castShadow = false; x.raycast = () => {}; } if (x.userData && x.userData.parte === 'roda') rodas.push(x); });
    return { g, rodas, L: m.L || m.w, rr: 0.31, m };
  }
  function liberarCarro(c) { if (c.g.parent) c.g.parent.remove(c.g); if (c._fumo) { c._fumo.geometry.dispose(); c._fumo.material.dispose(); } }   /* [379ª] geometria e materiais são do molde; só a fumaça é do carro */
  /** Cria um visitante com todo o roteiro (pernas) até a vaga; devolve o carro ou null se não houver vaga alcançável. */
  function chegar(G) {
    const R = G.R, p = R.p, r = ODPredio.geoRampa(R), cg = ODPredio.colisDe(R, -1); if (!cg) return null;
    const vagas = cg.vagas.map((v, i) => Object.assign({ idx: i }, v)).filter((v) => !G.ocup.has(v.idx));
    if (!vagas.length) return null;
    const ent = { x: R.W / 2 - 0.75, z: r.zr };
    vagas.sort((a, b) => Math.hypot(a.x - ent.x, a.za - ent.z) - Math.hypot(b.x - ent.x, b.za - ent.z));
    const pool = vagas.slice(0, 14); let vg = null, cam = null;
    for (let k = 0; k < 6 && pool.length; k++) { const v = pool.splice(Math.floor(rnd() * pool.length), 1)[0]; const c = caminhoGaragem(R, ent, { x: v.x, z: v.za }); if (c) { vg = v; cam = c; break; } }
    if (!vg) return null;
    const vis = visitante(R); if (!vis) return null; const mod = vis.mod, car = vis.car;
    const L = car.L, zc = r.z0 + 1.6, E = { x: r.xr, z: r.z0 + 9 }, ruas = faixaRua(R, E);
    const garagem = [{ x: r.xr, z: r.z0 }, { x: r.xr, z: r.zl }, { x: r.xr, z: r.zr + 0.4 }, { x: r.xr - 2.4, z: r.zr }, { x: R.W / 2 + 0.2, z: r.zr }].concat(cam).concat([{ x: vg.x, z: vg.za }]);
    const percurso = chaikin(garagem, 2), FX = 1.0;
    const aprox = aDireita([E, { x: r.xr, z: zc + 1.1 + L / 2 }], FX, true, false), desce = aDireita([{ x: r.xr, z: zc + 1.1 + L / 2 }].concat(percurso), FX, false, true);
    const pernas = [
      { nome: 'rua', pts: (ruas ? ruas.chegada : [{ x: r.xr, z: r.z0 + 30 }, E]).concat([aprox[1]]), v: 7 },
      { nome: 'aproxima', pts: aprox.slice(1), v: 3, parada: 'cancela' },
      { nome: 'desce', pts: [aprox[aprox.length - 1]].concat(desce.slice(1)), v: 3.5 },
      { nome: 'estaciona', pts: [{ x: vg.x, z: vg.za }, { x: vg.x, z: vg.z }], v: 1.4, fim: 'parado' },
    ];
    const zs = zc - 1.1 - L / 2, volta = percurso.slice().reverse().filter((q) => !(Math.abs(q.x - r.xr) < 0.6 && q.z > zs - 0.3));   /* sobe a rampa até antes da cancela (lado de dentro) */
    const saida = [
      { nome: 're', pts: [{ x: vg.x, z: vg.z }, { x: vg.x, z: vg.za }], v: 1.2, re: true },
      { nome: 'sobe', pts: aDireita(volta.concat([{ x: r.xr, z: zs }]), FX, true, false), v: 3.5, parada: 'cancela' },
      { nome: 'sai', pts: aDireita([{ x: r.xr, z: zs }, E], FX, false, true).concat(ruas ? ruas.saida.slice(1) : [{ x: r.xr, z: r.z0 + 30 }]), v: 6, fim: 'some' },
    ];
    const c = Object.assign(car, { id: _seq, mod, vaga: vg, pernas, saida, perna: 0, C: null, s: 0, v: 0, espera: 0, ang: 0, y: 0, pitch: 0, fase: 'chegando', ate: 0 });
    G.ocup.add(vg.idx); iniciarPerna(c); const p0 = ponto(c.C, 0); c.ang = Math.atan2(p0.hz, p0.hx); colocar(G, c, p0); G.carros.push(c);   /* entra na cena quando aparece (mostrarCarros) */
    return c;
  }
  function iniciarPerna(c) { const P = c.pernas[c.perna]; const pts = P.pts.filter((q, i, a) => i === 0 || Math.hypot(q.x - a[i - 1].x, q.z - a[i - 1].z) > 0.05); c.C = linha(pts); c.s = 0; c.P = P; }
  function alturaLocal(R, x, z, subsolo) { const yr = ODPredio.rampaY(R, x, z); if (yr != null) return yr; if (subsolo && Math.abs(x) < R.W / 2 && Math.abs(z) < R.D / 2) return -R.p.peSub; return 0; }
  function colocar(G, c, q) {
    const R = G.R, sub = c.y < -0.5, cs = Math.cos(c.ang), sn = Math.sin(c.ang), h = c.L / 2;
    c.x = q.x; c.z = q.z; c.y = alturaLocal(R, q.x, q.z, sub || c.y < -0.5);
    const yf = alturaLocal(R, q.x + cs * h, q.z + sn * h, c.y < -0.5), yt = alturaLocal(R, q.x - cs * h, q.z - sn * h, c.y < -0.5); c.pitch = Math.atan2(yf - yt, 2 * h);
    c.g.position.set(q.x, c.y, q.z); c.g.rotation.set(0, -c.ang, c.pitch);
  }
  /** Há um carro (visitante ou o que você dirige) logo à frente de c, no sentido em que ele anda? */
  function bloqueado(G, c, dirx, dirz) {
    const R = G.R, perto = (x, z, y) => { const dx = x - c.x, dz = z - c.z, fr = dx * dirx + dz * dirz, lat = Math.abs(-dx * dirz + dz * dirx); return fr > 0.5 && fr < c.L / 2 + 4.5 && lat < 1.75 && Math.abs(y - c.y) < 1.6; };
    for (const o of G.carros) if (o !== c && perto(o.x, o.z, o.y)) return true;
    const V = window.View3D, eu = V && V._carroControlado; if (eu) { const l = ODPredio.paraLocal(R, eu.x, eu.y); if (perto(l.x, l.z, (eu.elevacao || 0) - R.g.position.y)) return true; }
    if (c.P && (c.P.nome === 'rua' || c.P.nome === 'sai')) { const m = V && V._map; for (const o of m ? (window.Desempenho && Desempenho.doTipo ? Desempenho.doTipo(m, 'carro') : (m.objects || [])) : []) { if (o.tipo !== 'carro' || o === eu) continue; const l = ODPredio.paraLocal(R, o.x, o.y); if (perto(l.x, l.z, 0)) return true; } }
    return false;
  }
  function atualizarCarro(G, c, dt) {
    const R = G.R;
    if (c.fase === 'parado') { c.ate -= dt; if (c.ate <= 0) { c.pernas = c.saida; c.perna = 0; c.fase = 'saindo'; iniciarPerna(c); } return; }
    const P = c.P, falta = c.C.total - c.s;
    if (c.espera > 0) { c.espera -= dt; return; }
    if (P.parada === 'cancela' && falta < 0.05) { const ab = G.cancelaRua || 0; if (ab < 0.95) { c.v = 0; c.querCancela = true; return; } }
    const q0 = ponto(c.C, Math.min(c.s + 0.3, c.C.total)), sg = P.re ? -1 : 1, hx = Math.cos(c.ang) * sg, hz = Math.sin(c.ang) * sg;
    let alvo = P.v; if (falta < 6) alvo = Math.min(alvo, Math.max(0.6, Math.sqrt(2 * 1.5 * falta)));
    if (c.fura > 0) c.fura -= dt;
    else if (bloqueado(G, c, hx, hz)) { alvo = 0; c.travado = (c.travado || 0) + dt; if (c.travado > 8) { c.fura = 3; c.travado = 0; } }   /* trava mútua longa: segue devagar */
    else c.travado = 0;
    if (c.fura > 0) alvo = Math.min(alvo, 1.2);
    c.v += cl(alvo - c.v, -4 * dt, 2 * dt); c.querCancela = P.parada === 'cancela' && falta < 7;
    const s0 = c.s, x0 = c.x, z0 = c.z, ang0 = c.ang;
    c.s = Math.min(c.C.total, c.s + c.v * dt); const q = ponto(c.C, c.s);
    const hd = Math.atan2(q0.hz, q0.hx) + (P.re ? Math.PI : 0); let da = ((hd - c.ang + Math.PI) % TAU + TAU) % TAU - Math.PI; const taxa = Math.max(0.5, c.v / 2.2); c.ang += cl(da, -taxa * dt, taxa * dt);
    colocar(G, c, q);
    /* [207ª] choque com o carro que você dirige: volta à posição anterior, para, e os dois levam dano pela velocidade relativa */
    const eu = window.View3D && View3D._carroControlado;
    if (eu && (!window.ODFisica || ODFisica.ligada) && window.ODPassagem && ODPassagem.sobrepoe) {
      const B = obbMundo(G, c), A = obbEu(eu);
      if (A && Math.abs(A.y - B.y) < 1.2 && Math.hypot(A.x - B.x, A.z - B.z) < A.hx + B.hx + 1 && ODPassagem.sobrepoe(A, B)) {
        const vr = Math.hypot(B.vx - A.vx, B.vz - A.vz); c.s = s0; c.ang = ang0; colocar(G, c, { x: x0, z: z0 }); c.v = 0; c.espera = 1.5;
        if (vr * 3.6 > 7 && (!c._tBat || performance.now() - c._tBat > 1500)) { c._tBat = performance.now(); bater(c, vr * 3.6, eu); if (window.ObjDetVeiculos) ObjDetVeiculos.danificar(eu, (vr * 3.6 - 7) * 0.9, 'Batida com carro visitante a ' + Math.round(vr * 3.6) + ' km/h'); }
        if (window.ODFisica) { const n = { x: A.x - B.x, z: A.z - B.z }, d = Math.hypot(n.x, n.z) || 1; eu.x += n.x / d * 0.05; eu.y += n.z / d * 0.05; }
        return;
      }
    }
    c.rodas.forEach((w) => { w.rotation.z -= sg * c.v * dt / c.rr; });
    if (c.s >= c.C.total - 1e-3 && !(P.parada === 'cancela' && (G.cancelaRua || 0) < 0.95)) {
      if (P.fim === 'parado') { c.fase = 'parado'; c.v = 0; const [a, b] = CFG.permanencia; c.ate = a + rnd() * (b - a); return; }
      if (P.fim === 'some') { c.fim = true; return; }
      if (c.perna < c.pernas.length - 1) { c.perna++; iniciarPerna(c); if (P.parada === 'cancela') c.espera = 0.4; }
    }
  }

  // ─────────────────────────── cancelas e laço por quadro ───────────────────────────
  function animarCancelas(G, dt) {
    const R = G.R, r = ODPredio.geoRampa(R), zc = r.z0 + 1.6, V = window.View3D, eu = V && V._carroControlado;
    let quer = G.carros.some((c) => c.querCancela || (Math.abs(c.x - r.xr) < 3 && Math.abs(c.z - zc) < c.L / 2 + 1.5 && c.y > -1));
    if (eu) { const l = ODPredio.paraLocal(R, eu.x, eu.y); if (Math.abs(l.x - r.xr) < 3.5 && Math.abs(l.z - zc) < 8) quer = true; }
    if (quer) G.lpr = (G.lpr || 0) + dt; else G.lpr = 0;
    const alvo = quer && G.lpr > 1.5 ? 1 : 0;   /* leitura da placa (LPR) antes de abrir */
    G.cancelaRua = cl((G.cancelaRua || 0) + Math.sign(alvo - (G.cancelaRua || 0)) * dt / 1.6, 0, 1); R.cancelaAb = G.cancelaRua;
    (R.cancelas || []).forEach((h) => { const u = h.userData.cancela; h.rotation[u.eixo] = u.s * G.cancelaRua * 1.45; });
    /* cancela interna do 1º subsolo (na malha do andar, quando montado) */
    const e = R.andares && (R.andares.get('-1|detalhe') || R.andares.get('-1|leve')); if (!e) return; const a = e.g.userData.andar; if (!a || !a.cancelas) return;
    a.cancelas.forEach((h) => {
      const u = h.userData.cancela, perto = G.carros.some((c) => c.y < -1 && Math.hypot(c.x - h.position.x, c.z - h.position.z) < 7) || (eu && (() => { const l = ODPredio.paraLocal(R, eu.x, eu.y); return (eu.elevacao || 0) < -1 && Math.hypot(l.x - h.position.x, l.z - h.position.z) < 7; })());
      u.ab = cl((u.ab || 0) + (perto ? 1 : -1) * dt / 1.4, 0, 1); h.rotation[u.eixo] = u.s * u.ab * 1.45;
    });
  }
  /** [379ª] o visitante segue a regra dos outros veículos (dentro da distância de desenho e do campo de visão): o corte por bloco não conhece o que entra no prédio depois
   *  de montado, e os carros de 30 prédios atrás da câmera eram desenhados */
  let Q = null;
  function mostrarCarros(G, eng) {
    const R = G.R, T = R.T, cam = eng.camera3; if (!cam || !G.carros.length) return; if (!Q) Q = { fr: new T.Frustum(), m: new T.Matrix4(), s: new T.Sphere(new T.Vector3(), 3.4), c: new T.Vector3(), q: -1 };
    const ag = performance.now(); if (Q.q !== ag) { Q.q = ag; cam.updateMatrixWorld(); cam.getWorldPosition(Q.c); Q.fr.setFromProjectionMatrix(Q.m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); Q.rd = eng._renderDistance ? +eng._renderDistance() || 150 : 150; }
    const vs = !R.subsolo || R.subsolo.visible || (R.dentro && R.loc && R.loc.y < 2), y0 = R.g.position.y;
    G.carros.forEach((c) => {
      let v = vs || !(c.y < -R.p.peSub + 0.4 && Math.abs(c.x) < R.W / 2 && Math.abs(c.z) < R.D / 2);
      if (v) { const w = ODPredio.paraMundo(R, c.x, c.z); Q.s.center.set(w.x, y0 + c.y + 0.8, w.z); v = Math.hypot(w.x - Q.c.x, w.z - Q.c.z) - 3 <= Q.rd && Q.fr.intersectsSphere(Q.s); }
      /* fora da vista ele sai da cena (são 74 malhas por carro, e a cidade tem mais de 200 visitantes); a conta do trajeto segue */
      if (v !== (c.g.parent === R.g)) { if (v) R.g.add(c.g); else R.g.remove(c.g); } if (v && !R.g.matrixWorldAutoUpdate) c.g.updateMatrixWorld(true);
    });
  }
  function quadroGaragem(dt, view, eng) {
    if (!eng || !eng._odPredios || !window.ODPredio || !ODPredio.colisDe) return;
    dt = Math.min(dt || 0.016, 0.1); const vivos = new Set();
    eng._odPredios.forEach((R) => {
      if (!R.p.subsolos || R.obj._colapsando) return; vivos.add(R.obj.id);
      let G = RT.get(R.obj.id); if (!G || G.R !== R) { if (G) G.carros.forEach(liberarCarro); G = { R, carros: [], t: 0, prox: 3, ocup: new Set() }; RT.set(R.obj.id, G); }
      if (R.dist != null && R.dist > CFG.hiberna) return;
      animarCancelas(G, dt); G.t += dt; const agora = G.t;   /* relógio da garagem (só anda enquanto a garagem está ativa) */
      if (CFG.max > 0 && G.carros.length < CFG.max && agora > G.prox && (R.dist == null || R.dist < CFG.alcance)) { G.prox = agora + CFG.intervalo * (0.6 + rnd() * 0.8); try { if (!chegar(G) && !MOLDES.size) G.prox = agora + 3; } catch (e) { G.prox = agora + 60; } }
      G.carros.forEach((c) => atualizarCarro(G, c, dt));
      /* [379ª] carro já dentro da garagem só é desenhado quando o subsolo está à mostra (como as paredes dele): na rua, 15 carros enterrados embaixo dos prédios
         eram 1.100 das 1.400 chamadas de desenho do quadro */
      mostrarCarros(G, eng);
      G.carros = G.carros.filter((c) => { if (!c.fim) return true; G.ocup.delete(c.vaga.idx); liberarCarro(c); return false; });
    });
    RT.forEach((G, id) => { if (!vivos.has(id)) { G.carros.forEach(liberarCarro); RT.delete(id); } });
  }
  if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro) EnvironmentTimeSystem.porQuadro.push(quadroGaragem);
  /** [207ª] Retângulo orientado do visitante no mundo (com velocidade e altura). */
  function obbMundo(G, c) { const R = G.R, w = ODPredio.paraMundo(R, c.x, c.z), a = c.ang + (R.g.rotation.y ? -R.g.rotation.y : 0), sg = c.P && c.P.re ? -1 : 1; return { x: w.x, z: w.z, ang: a, hx: c.L / 2, hz: (c.m && c.m.W ? c.m.W : 1.8) / 2, vx: Math.cos(a) * c.v * sg, vz: Math.sin(a) * c.v * sg, m: (c.m && c.m.massa) || 1300, y: R.g.position.y + c.y, visitante: c }; }
  function obbEu(o) { const d = OD.REG.carro, m = d && d.modelos[OD.modeloDe(o)], L = Math.max(+o.largura || 0, +o.profundidade || 0) || (m ? m.L : 4.2), W = Math.min(+o.largura || 9, +o.profundidade || 9) || (m ? m.W : 1.8), a = o.angulo || 0, v = o._velocidade || 0; return { x: o.x, z: o.y, ang: a, hx: L / 2, hz: Math.min(W, 3) / 2, vx: Math.cos(a) * v, vz: Math.sin(a) * v, y: (o.piso || 0) * 2.8 + (o.elevacao || 0) }; }
  function obbs() { const out = []; RT.forEach((G) => G.carros.forEach((c) => { if (c.x != null) out.push(obbMundo(G, c)); })); return out; }
  /** Dano no visitante (amassado/fumaça a partir de 50 %; acima de 80 % fica parado esperando o guincho por 40 s). */
  function bater(c, kmh) {
    c.dano = Math.min(100, (c.dano || 0) + Math.max(0, kmh - 7) * 1.15); c.v = 0; c.espera = Math.max(c.espera || 0, c.dano >= 80 ? 40 : 2);
    if (window.Utils && Utils.toast) Utils.toast('💥 Carro visitante atingido — ' + Math.round(c.dano) + '%', { duration: 1800 });
    if (c.dano >= 50 && !c._fumo && c.g) { const T = c.g.parent && window.View3D && View3D._engine && View3D._engine.THREE; if (T) { const geo = new T.BufferGeometry(), n = 30, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { pos[i * 3] = c.L * 0.35 + (Math.random() - 0.5) * 0.4; pos[i * 3 + 1] = 1 + Math.random() * 1.5; pos[i * 3 + 2] = (Math.random() - 0.5) * 0.6; } geo.setAttribute('position', new T.BufferAttribute(pos, 3)); c._fumo = new T.Points(geo, new T.PointsMaterial({ color: 0x9ca3af, size: 0.5, transparent: true, opacity: 0.6, depthWrite: false })); c.g.add(c._fumo); } }
  }
  window.ODGaragem = { obbs, bater, CFG, RT, chegar: (R) => { const G = RT.get(R.obj.id); return G ? chegar(G) : null; }, caminhoGaragem, faixaRua, quadroGaragem, chaikin };
})();
