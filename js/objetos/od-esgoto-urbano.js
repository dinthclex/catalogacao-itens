/* =====================================================================================================================
 * [200ª] REDE DE ESGOTO URBANO + ESTAÇÃO DE TRATAMENTO (prompt 5, item 3) — tipo 'ete' (categoria "🏙️ Objetos da cidade").
 *
 * A rede é GERADA a partir do grafo viário (ODTransito.grafo: ruas, avenidas e cruzamentos) assim que existe uma ETE no mapa:
 *   • manilhas de concreto (NBR 8890) no eixo de cada rua/avenida, poços de visita (PV, Ø 1,0 m, tampão de ferro no asfalto) nas pontas,
 *     nos cruzamentos e a cada ≤ 80 m; emissário do PV mais próximo até a entrada da ETE;
 *   • SENTIDO DO FLUXO: árvore de caminhos mínimos (Dijkstra) a partir da ETE — cada PV escoa para o vizinho que o leva mais perto dela;
 *   • COTAS: declividade hidráulica contínua de 1 % no eixo −Y: cota de fundo(PV) = cota(ETE) + 0,01 · distância pela rede; a cota de
 *     chegada é escolhida para que o PV mais distante fique com 1,5 m de recobrimento (+ diâmetro);
 *   • VAZÕES: cada edificação (prédio, hospital, quartel, delegacia, posto) e cada poço "rede pública" do esgoto predial manda a sua vazão
 *     por um RAMAL até a manilha mais próxima: Q = pessoas × consumo × 0,8 (retorno C) × 1,25 (K1) × 1,5 (K2) / 86.400 (L/s); as vazões somam rede
 *     abaixo até a ETE;
 *   • DIÂMETROS: o menor DN (300, 400, 500, 600 mm; acima disso, 800/1000 com aviso) com Q ≤ 75 % da capacidade a seção plena de
 *     Manning: Q = (1/n)·A·R^(2/3)·S^(1/2), n = 0,013, S = 0,01;
 *   • 3D: tubos, PVs e ramais ficam num grupo marcado userData.subsolo — aparecem com a câmera abaixo do chão ou com o
 *     "👁️ Visualizar Subsolo" do esgoto (o resto da cena fica translúcido); os tampões dos PVs aparecem sempre no asfalto. Pontos
 *     (THREE.Points) correm dentro das manilhas no sentido do fluxo, mais rápido onde a vazão é maior.
 * ETE compacta: tratamento preliminar (grade + caixa de areia), 2 reatores UASB, filtro biológico, 2 decantadores secundários com ponte
 *   raspadora girando, leitos de secagem de lodo, casa de controle e emissário de saída.
 * HIBERNAÇÃO: o fluxo animado só roda com a câmera a até 600 m de algum PV.
 * [248ª] PRÉDIOS DO KIT 247: CONTRIB e vazaoDe() aceitam 'estacionamento-predio', 'residencial-predio', 'lavanderia' e 'lavadora-industrial' — a
 *   vazão vem do .esgoto(obj) de cada módulo (população/consumo, C, K1·K2); o ramal sai da caixa de inspeção declarada pelo prédio (saida) com o
 *   DN dele (lavanderia DN 150 + caixa de retenção de fiapos). registrarContribuinte(tipo, fn) para tipos futuros; ligacao(id) → dados do ramal.
 *   ÁGUA: ETA ('eta') + rede de distribuição pelas mesmas ruas (Hazen-Williams, pressão, ramais com hidrômetro) — window.AguaUrbana.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const OD = window.ObjDet, TAU = Math.PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const N_MANNING = 0.013, S = 0.01, DNS = [300, 400, 500, 600, 800, 1000];
  const qPlena = (dn) => { const D = dn / 1000, A = Math.PI * D * D / 4, R = D / 4; return (1 / N_MANNING) * A * Math.pow(R, 2 / 3) * Math.sqrt(S) * 1000; };   /* L/s */
  const dnPara = (q) => DNS.find((d) => qPlena(d) * 0.75 >= q) || 1000;
  const mapa = () => (window.View3D && View3D._map) || null;

  // ─────────────────────────── vazão das edificações ───────────────────────────
  function vazaoDe(o) {
    const W = +o.largura || 10, D = +o.profundidade || 10, dia = (pes, lpd) => pes * lpd * 0.8 * 1.25 * 1.5 / 86400;   /* C = 0,8; K1 = 1,25; K2 = 1,5 */
    if (o.tipo === 'predio-comercial') { if (o.estrutura && o.estrutura.estado === 'DESTROYED') return 0; const p = window.ODPredio ? ODPredio.params(o) : { andares: 20 }; return dia(W * D * p.andares * 0.72 / 7, 50); }
    if (o.tipo === 'hospital') return dia(W * D * 6 / 50, 300) + dia(W * D * 6 / 25, 50);   /* leitos + funcionários */
    if (o.tipo === 'quartel-bombeiros' || o.tipo === 'delegacia-policia') return dia(80, 120);
    if (o.tipo === 'posto-combustivel') return dia(40, 50);
    if (o.tipo === 'rede_publica') return 0.3;
    if (o.tipo === 'estacao-ferroviaria') return dia(3000, 5);
    if (PREDIOS[o.tipo] || EXTRA.has(o.tipo)) { const E = dadosPredio(o); return E ? Math.max(0, +E.vazaoRedeLs || 0) : 0; }   /* [248ª] prédios do Kit 247: dados de obj → .esgoto(obj) */
    return 0;
  }
  /* [248ª] prédios que expõem os dados de esgoto/água em <Módulo>.esgoto(obj): { populacao, consumoLpd, retorno, vazaoRedeLs (Q de projeto com
   *  K1·K2), aguaLs (média), aguaMaxHoraLs, dnRamal, saida {lx, lz} (caixa de inspeção, local), hidrometro {lx, lz}, caixaRetencao } */
  const PREDIOS = { 'estacionamento-predio': () => window.Estacionamento, 'residencial-predio': () => window.Residencial, lavanderia: () => window.Lavanderia, 'lavadora-industrial': () => window.Lavanderia, 'lava-seca-empilhada': () => window.Lavanderia };   /* [261ª] torre lava-seca */
  const EXTRA = new Map();   /* registrarContribuinte(tipo, fn(obj) → mesmos campos) */
  function dadosPredio(o) { const f = EXTRA.get(o.tipo) || (PREDIOS[o.tipo] && PREDIOS[o.tipo]() && PREDIOS[o.tipo]().esgoto); try { return f ? f(o) : null; } catch (e) { return null; } }
  const CONTRIB = new Set(['predio-comercial', 'hospital', 'quartel-bombeiros', 'delegacia-policia', 'posto-combustivel', 'rede_publica', 'estacao-ferroviaria', 'estacionamento-predio', 'residencial-predio', 'lavanderia', 'lavadora-industrial', 'lava-seca-empilhada']);
  /** ponto local (lx, lz) do objeto → mundo (mesma convenção do ramal) */
  const paraMundo = (o, lx, lz) => { const a = o.angulo || 0, c = Math.cos(a), s = Math.sin(a); return { x: o.x + lx * c - lz * s, z: o.y + lx * s + lz * c }; };
  /** grafo das ruas (nós nos cruzamentos/pontas e a cada ≤ 80 m) — compartilhado pelo esgoto e pela água */
  function grafoRuas(Gr) {
    const nos = [], arestas = [], chave = new Map();
    const no = (x, z, tipo) => { const k = Math.round(x * 2) + ',' + Math.round(z * 2); if (chave.has(k)) return chave.get(k); const i = nos.length; nos.push({ x, z, tipo, viz: [], q: 0 }); chave.set(k, i); return i; };
    const liga = (a, b) => { if (a === b) return; const L = Math.hypot(nos[a].x - nos[b].x, nos[a].z - nos[b].z); arestas.push({ a, b, L }); nos[a].viz.push({ j: b, L, e: arestas.length - 1 }); nos[b].viz.push({ j: a, L, e: arestas.length - 1 }); };
    Gr.segs.forEach((s) => {
      const pA = s.fim.A ? no(s.fim.A.C.c.x, s.fim.A.C.c.z, 'pv') : no(s.A.x, s.A.z, 'pv'), pB = s.fim.B ? no(s.fim.B.C.c.x, s.fim.B.C.c.z, 'pv') : no(s.B.x, s.B.z, 'pv');
      const a = nos[pA], b = nos[pB], L = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.ceil(L / 80)); let ant = pA;
      for (let i = 1; i < n; i++) { const k = no(a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n, 'pv'); liga(ant, k); ant = k; } liga(ant, pB);
    });
    return { nos, arestas, liga };
  }
  function dijkstra(nos, iE) { const dist = nos.map(() => Infinity), pai = nos.map(() => -1), feito = nos.map(() => false); dist[iE] = 0; for (let it = 0; it < nos.length; it++) { let u = -1; for (let i = 0; i < nos.length; i++) if (!feito[i] && (u < 0 || dist[i] < dist[u])) u = i; if (u < 0 || dist[u] === Infinity) break; feito[u] = true; nos[u].viz.forEach(({ j, L }) => { if (dist[u] + L < dist[j]) { dist[j] = dist[u] + L; pai[j] = u; } }); } return { dist, pai }; }
  /** aresta da rede mais próxima de (x, z) */
  function maisProxima(nos, arestas, x, z) { let best = null; arestas.forEach((e, k) => { const A = nos[e.a], B = nos[e.b], dx = B.x - A.x, dz = B.z - A.z, l2 = dx * dx + dz * dz || 1, t = cl(((x - A.x) * dx + (z - A.z) * dz) / l2, 0, 1), px = A.x + dx * t, pz = A.z + dz * t, d = Math.hypot(x - px, z - pz); if (!best || d < best.d) best = { d, px, pz, k, t }; }); return best; }
  /** ponto de saída na fachada voltada para a rua (pegada mais perto do ponto) */
  function fachada(o, px, pz) { const W = +o.largura || 1, D = +o.profundidade || 1, a = o.angulo || 0, c = Math.cos(a), s2 = Math.sin(a), dx = px - o.x, dz = pz - o.y, lx = cl(dx * c + dz * s2, -W / 2, W / 2), lz = cl(-dx * s2 + dz * c, -D / 2, D / 2); return paraMundo(o, lx, lz); }

  // ─────────────────────────── rede (grafo + hidráulica) ───────────────────────────
  function construirRede(m) {
    const Gr = window.ODTransito && ODTransito.grafo(); const ete = (m.objects || []).find((o) => o.tipo === 'ete'); if (!Gr || !ete || !Gr.segs.length) return null;
    const { nos, arestas, liga } = grafoRuas(Gr);
    /* entrada da ETE (lado −x local) e emissário até o PV mais próximo */
    const ang = ete.angulo || 0, We = +ete.largura || 60, ent = { x: ete.x + Math.cos(ang) * (-We / 2 + 3), z: ete.y + Math.sin(ang) * (-We / 2 + 3) };
    const iE = nos.length; nos.push({ x: ent.x, z: ent.z, tipo: 'ete', viz: [], q: 0 }); let melhor = -1, bd = 1e9; nos.forEach((n, i) => { if (i === iE) return; const d = Math.hypot(n.x - ent.x, n.z - ent.z); if (d < bd) { bd = d; melhor = i; } }); if (melhor >= 0) liga(melhor, iE);
    /* Dijkstra a partir da ETE: dist e "pai" (para onde cada PV escoa) */
    const { dist, pai } = dijkstra(nos, iE);
    /* ramais das edificações → aresta mais próxima (vazão entra no PV de jusante dessa aresta) */
    const ramais = [];
    (m.objects || []).filter((o) => CONTRIB.has(o.tipo)).forEach((o) => {
      const q = vazaoDe(o); if (q <= 0) return; const E = (PREDIOS[o.tipo] || EXTRA.has(o.tipo)) ? dadosPredio(o) : null, sai = E && E.saida ? paraMundo(o, E.saida.lx, E.saida.lz) : null;   /* [248ª] caixa de inspeção do próprio prédio */
      const best = maisProxima(nos, arestas, sai ? sai.x : o.x, sai ? sai.z : o.y);
      if (!best || best.d > 150 || (dist[arestas[best.k].a] === Infinity && dist[arestas[best.k].b] === Infinity)) return;
      const e = arestas[best.k], jus = dist[e.a] < dist[e.b] ? e.a : e.b; nos[jus].q += q;
      /* o ramal sai da fachada da edificação virada para a rua (ponto da pegada mais perto da manilha) — ou da caixa de inspeção declarada pelo prédio */
      ramais.push({ o, q, de: sai || fachada(o, best.px, best.pz), ate: { x: best.px, z: best.pz }, distAte: dist[e.a] + (dist[e.b] - dist[e.a]) * best.t, pvJusante: jus, dn: (E && E.dnRamal) || 150, retencao: !!(E && E.caixaRetencao) });
    });
    /* acumula vazões rede abaixo (dos mais distantes para a ETE) */
    const ordem = nos.map((n, i) => i).filter((i) => dist[i] < Infinity).sort((a, b) => dist[b] - dist[a]);
    ordem.forEach((i) => { if (pai[i] >= 0) nos[pai[i]].q += nos[i].q; });
    const maxD = Math.max(0, ...ordem.map((i) => dist[i])), dnMax = dnPara(nos[iE].q), zETE = -(1.5 + S * maxD + dnMax / 1000);
    nos.forEach((n, i) => { n.cota = dist[i] < Infinity ? zETE + S * dist[i] : -1.5; });
    const tubos = []; ordem.forEach((i) => { if (pai[i] < 0) return; const q = nos[i].q, dn = Math.max(300, dnPara(q)); tubos.push({ de: i, para: pai[i], q, dn, L: Math.hypot(nos[i].x - nos[pai[i]].x, nos[i].z - nos[pai[i]].z) }); });
    const desligados = nos.filter((n, i) => dist[i] === Infinity && n.tipo !== 'ete').length;
    return { nos, tubos, ramais, ete, iE, zETE, maxD, qTotal: nos[iE].q, dnChegada: dnMax, comprimento: tubos.reduce((s3, t) => s3 + t.L, 0), pvs: nos.filter((n) => n.tipo === 'pv').length, desligados, alerta: dnMax > 600 };
  }

  // ─────────────────────────── 3D da rede ───────────────────────────
  let RT = null;   /* { sig, rede, g (subsolo), tampas, fluxo, eng } */
  function assinatura(m) { const v = (m.objects || []).filter((o) => o.tipo === 'via-urbana' || o.tipo === 'ete' || CONTRIB.has(o.tipo)); return v.map((o) => [o.id, o.tipo, Math.round(o.x), Math.round(o.y), o.angulo || 0, o.largura, o.profundidade, (o.estrutura && o.estrutura.estado) || '', o.predio ? JSON.stringify([o.predio.andares]) : '', o.resid || o.estac ? JSON.stringify((o.resid || o.estac).andares) : ''].join(':')).join('|'); }
  function descartar() { if (!RT) return; [RT.g, RT.tampas].forEach((g) => { if (!g) return; if (g.parent) g.parent.remove(g); g.traverse((x) => { if (x.geometry) x.geometry.dispose(); if (x.isPoints && x.material) x.material.dispose(); }); }); RT = null; }
  function montar3D(eng, rede) {
    const T = eng.THREE, K = OD.kit(eng, false, 0), P = new OD.Pecas(T, K), Pt = new OD.Pecas(T, K), conc = K.emissor(0xd97706, 0.35), pvc = K.emissor(0xfde68a, 0.3), ferro = K.metal(0x2f3236, 0.6);   /* cores fortes: a rede é vista pelo modo subsolo, com o resto da cena translúcido */
    const yC = (n, dn) => n.cota + dn / 2000;
    rede.tubos.forEach((t) => { const a = rede.nos[t.de], b = rede.nos[t.para]; P.tubo([[a.x, yC(a, t.dn), a.z], [b.x, yC(b, t.dn), b.z]], t.dn / 2000 + 0.05, conc, { seg: 12 }); });
    rede.nos.forEach((n) => { if (n.tipo !== 'pv') return; const h = -n.cota + 0.2; P.cil(0.6, 0.6, h, n.x, n.cota - 0.2 + h / 2, n.z, conc, { seg: 16, aberto: true }); P.cil(0.62, 0.62, 0.15, n.x, n.cota - 0.27, n.z, conc, { seg: 16 }); for (let y = n.cota + 0.3; y < -0.3; y += 0.3) P.caixa(0.35, 0.025, 0.04, n.x + 0.45, y, n.z, K.metal(0x6b7280)); Pt.cil(0.33, 0.33, 0.04, n.x, 0.045, n.z, ferro, { seg: 18 }); });   /* PV com degraus e tampão */
    rede.ramais.forEach((r) => { const y1 = -0.6, d = Math.hypot(r.ate.x - r.de.x, r.ate.z - r.de.z), y2 = Math.min(y1 - 0.02 * d, -0.8); P.tubo([[r.de.x, 0, r.de.z], [r.de.x, y1, r.de.z], [r.ate.x, y2, r.ate.z]], (r.dn || 150) / 2000, pvc, { seg: 8 }); if (r.retencao) P.caixa(0.9, 0.9, 0.9, r.de.x, -0.75, r.de.z, conc);   /* [248ª] caixa de retenção (lavanderia) */ P.cil(0.36, 0.36, 0.9, r.de.x, -0.45, r.de.z, conc, { seg: 12, aberto: true }); Pt.caixa(0.6, 0.03, 0.6, r.de.x, 0.035, r.de.z, K.pintado(0x4b5563)); });   /* ramal predial DN 150 a 2 % + caixa de inspeção */
    const g = new T.Group(); P.finalizar(g); g.userData.subsolo = true; g.userData.parte = 'rede_esgoto_urbana'; g.visible = false; eng.scene.add(g);
    const tampas = new T.Group(); Pt.finalizar(tampas); tampas.userData.parte = 'tampoes_esgoto'; eng.scene.add(tampas);
    /* fluxo: pontos correndo dentro das manilhas (velocidade ~ 0,6 a 1,8 m/s conforme a vazão relativa) */
    const itens = []; rede.tubos.forEach((t, k) => { const n = Math.max(2, Math.ceil(t.L / 5)); for (let i = 0; i < n; i++) itens.push({ k, u: i / n }); });
    const pos = new Float32Array(itens.length * 3), geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    const pts = new T.Points(geo, new T.PointsMaterial({ color: 0x5b3a12, size: 0.7, sizeAttenuation: true })); pts.userData.subsolo = true; pts.frustumCulled = false; g.add(pts);
    return { g, tampas, fluxo: { pts, itens } };
  }
  function quadroEsgoto(dt, view, eng) {
    const m = mapa(); if (!eng || !m) return;
    if (!(window.Desempenho ? Desempenho.porTipo(m, 'ete').length : (m.objects || []).some((o) => o.tipo === 'ete'))) { if (RT) descartar(); return; }   /* [241ª] índice por tipo */
    const agora = performance.now();
    if (!RT || RT.eng !== eng || agora - RT.t > 2000) {
      const sig = assinatura(m);
      if (!RT || RT.sig !== sig || RT.eng !== eng || !RT.g.parent) { descartar(); const rede = construirRede(m); if (!rede) return; RT = Object.assign({ sig, rede, eng, t: agora }, montar3D(eng, rede)); }
      else RT.t = agora;
    }
    const cam = eng.camera3, cy = cam ? cam.position.y : 10, USS = window.UndergroundSewageSystem, k = USS && USS.Subsolo ? USS.Subsolo.k : 0;
    RT.g.visible = cy < -0.2 || k > 0.05 || !!RT.forcar;
    if (!RT.g.visible) return;
    const cp = cam.position; if (!RT.rede.nos.some((n) => Math.hypot(n.x - cp.x, n.z - cp.z) < 600)) return;   /* hibernando */
    const { pts, itens } = RT.fluxo, a = pts.geometry.attributes.position, R = RT.rede, qMax = Math.max(1e-3, R.qTotal);
    itens.forEach((it, i) => { const t = R.tubos[it.k], A = R.nos[t.de], B = R.nos[t.para], v = 0.6 + 1.2 * Math.sqrt(t.q / qMax); it.u = (it.u + v * Math.min(dt, 0.1) / Math.max(1, t.L)) % 1; const y0 = A.cota + 0.08, y1 = B.cota + 0.08; a.setXYZ(i, A.x + (B.x - A.x) * it.u, y0 + (y1 - y0) * it.u, A.z + (B.z - A.z) * it.u); });
    a.needsUpdate = true;
  }

  // ─────────────────────────── ETE (objeto) ───────────────────────────
  /* [378ª] "ter água dentro, esvaziando e enchendo os compartimentos" — CAUSA de não aparecer água na ETE e na ETA: canal, floculadores, decantadores,
     filtros e leitos eram blocos MACIÇOS, com a chapa da água escondida dentro do concreto (0,04 a 0,2 m abaixo do topo). Agora são tanques ocos
     (fundo + 4 paredes); a água é a da simulação (js/agua-378.js), que sobe e desce, e com a simulação desligada fica a chapa parada. */
  const simula = () => !!(window.Agua378 && Agua378.cfg().ativo !== false);
  const tanque = (P, w, h, d, x, z, ex, ez, m) => { const sa = { semArred: true }; P.caixa(w, 0.2, d, x, 0.1, z, m, sa); [-1, 1].forEach((s) => { P.caixa(ex, h - 0.2, d, x + s * (w - ex) / 2, 0.2 + (h - 0.2) / 2, z, m, sa); P.caixa(w - 2 * ex, h - 0.2, ez, x, 0.2 + (h - 0.2) / 2, z + s * (d - ez) / 2, m, sa); }); };
  function ete(P, c) {
    const { K, W, D } = c, conc = K.pintado(0xa8a9a6), agua = K.textura('ete_agua', (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2); gr.addColorStop(0, '#6b5a3a'); gr.addColorStop(1, '#4a5a3a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); for (let i = 0; i < 300; i++) { g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(Math.random() * w, Math.random() * h, 3, 1); } }, 128, 128);
    P.caixa(W, 0.1, D, 0, 0.05, 0, K.pintado(0x8a8f84));
    /* tratamento preliminar: canal com grade e caixa de areia, perto da entrada (−x) */
    const x0 = -W / 2 + 6; tanque(P, 8, 1.2, 2.2, x0, 0, 0.2, 0.3, conc); if (!simula()) P.caixa(7.6, 0.02, 1.6, x0, 1.0, 0, agua); for (let i = 0; i < 14; i++) P.caixa(0.03, 1.0, 1.6, x0 - 2 + i * 0.1, 0.9, 0, K.metal(0x6b7280));
    /* 2 reatores UASB (cilíndricos, cobertos, com coleta de biogás e queimador) */
    [-1, 1].forEach((s) => { const x = -W * 0.18, z = s * D * 0.22; P.cil(5, 5, 6, x, 3, z, conc, { seg: 28 }); P.cil(5.1, 5.1, 0.25, x, 6.1, z, K.pintado(0x6b7280), { seg: 28 }); P.cil(0.15, 0.15, 3, x + 2, 7.6, z, K.metal(0x9aa0a6), { seg: 8 }); /* [378ª] guarda-corpo em volta da tampa (eram 4 postes soltos ao lado dela) */ const am = K.pintado(0xf2c230); for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2; P.caixa(0.05, 1.1, 0.05, x + Math.cos(a) * 4.95, 6.75, z + Math.sin(a) * 4.95, am); } [0.55, 1.08].forEach((y) => P.toro(4.95, 0.025, x, 6.2 + y, z, am, { rx: Math.PI / 2, seg: 28, segT: 4 })); });
    P.cil(0.25, 0.3, 5, -W * 0.18, 2.5, 0, K.metal(0x52525b), { seg: 10 }); P.cil(0.35, 0.35, 0.5, -W * 0.18, 5.2, 0, K.emissor(0xff7a1a, 1.4), { seg: 10 });   /* queimador de biogás */
    /* filtro biológico percolador */
    P.cil(6, 6, 3.5, W * 0.08, 1.75, 0, conc, { seg: 28 }); P.cil(5.8, 5.8, 0.05, W * 0.08, 3.5, 0, K.textura('ete_brita', (g, w, h) => { g.fillStyle = '#7d7a75'; g.fillRect(0, 0, w, h); for (let i = 0; i < 1500; i++) { const v = 90 + Math.random() * 80 | 0; g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; g.fillRect(Math.random() * w, Math.random() * h, 3, 3); } }, 128, 128));
    P.sub(W * 0.08, 3.7, 0, { gira: { eixo: 'y', vel: 0.35 } }, (Q) => { [0, Math.PI / 2].forEach((a) => Q.caixa(11.2, 0.15, 0.15, 0, 0, 0, Q.K.metal(0x9aa0a6), { ry: a })); Q.cil(0.3, 0.3, 1.0, 0, 0.2, 0, Q.K.metal(0x52525b)); });   /* distribuidor rotativo, na coluna central */
    /* 2 decantadores secundários circulares com ponte raspadora girando */
    [-1, 1].forEach((s) => { const x = W * 0.3, z = s * D * 0.25, R = Math.min(7, D * 0.2); P.torno([[R - 0.2, 0.1], [R, 0.1], [R, 1.4], [R - 0.2, 1.4], [R - 0.2, 0.1]], x, 0, z, conc, { seg: 32 }); if (!simula()) P.cil(R - 0.2, R - 0.2, 0.02, x, 1.2, z, agua, { seg: 32 }); P.sub(x, 1.55, z, { gira: { eixo: 'y', vel: 0.12 } }, (Q) => { Q.caixa(R * 2, 0.3, 1.0, 0, 0, 0, Q.K.pintado(0xf2c230)); Q.cil(0.6, 0.6, 0.6, 0, 0.1, 0, Q.K.pintado(0x52525b)); }); });
    /* leitos de secagem de lodo */
    for (let i = 0; i < 4; i++) { const x = W / 2 - 4, z = -D / 2 + 4 + i * 4.2; tanque(P, 6, 0.7, 3.6, x, z, 0.2, 0.2, conc); P.caixa(5.6, 0.1, 3.2, x, 0.25, z, K.pintado(0x3b2a1e), { semArred: true }); }
    /* casa de controle / laboratório, placa e cerca */
    P.caixa(10, 3.4, 6, -W / 2 + 7, 1.7, -D / 2 + 5, K.pintado(0xe5e7eb)); P.caixa(10.6, 0.3, 6.6, -W / 2 + 7, 3.55, -D / 2 + 5, K.pintado(0x1e5aa8));
    if (!K.wf && window.ODCidade && ODCidade.placa) P.caixa(7, 0.8, 0.06, -W / 2 + 7, 2.6, -D / 2 + 8.04, ODCidade.placa(c, 'ete', 'ETE — TRATAMENTO DE ESGOTO', '#1e5aa8', '#ffffff', 512, 64));
    [-1, 1].forEach((s) => { P.caixa(W, 2.0, 0.05, 0, 1.0, s * D / 2, K.metal(0x6b7280, 0.6)); P.caixa(0.05, 2.0, D, s * W / 2, 1.0, 0, K.metal(0x6b7280, 0.6)); });
    P.tubo([[W * 0.3 + 7, 0.3, 0], [W / 2 + 6, 0.3, 0]], 0.3, K.pintado(0x9b9891), { seg: 10 });   /* emissário de saída (efluente tratado) */
  }
  function painelEte(obj) {
    const R = RT && RT.rede, n = (v, d) => (+v).toLocaleString('pt-BR', { maximumFractionDigits: d == null ? 1 : d });
    const info = R ? 'Rede: ' + n(R.comprimento, 0) + ' m de manilhas de concreto, ' + R.pvs + ' poços de visita, ' + R.ramais.length + ' ramais prediais · vazão de chegada ' + n(R.qTotal) + ' L/s (DN ' + R.dnChegada + ' mm' + (R.alerta ? ' — acima de 600 mm: divida a rede ou ponha outra ETE' : '') + ') · cota de chegada ' + n(R.zETE, 2) + ' m · declividade 1 % · trecho mais longo ' + n(R.maxD, 0) + ' m' + (R.desligados ? ' · ' + R.desligados + ' PV(s) sem ligação com a ETE' : '') + ' · população equivalente ~' + n(R.qTotal / (200 * 0.8 * 1.875 / 86400), 0) + ' hab.' : 'Abra o 3D: a rede é gerada pelas ruas, avenidas e cruzamentos do mapa.';
    return '<div class="map-panel-section"><div class="map-panel-section-title">🧪 Rede de esgoto da cidade</div><div style="font-size:11px;opacity:.8">' + info + '</div><div style="display:flex;gap:4px;margin-top:4px"><button type="button" class="btn btn-sm" id="obj-ete-ver">👁️ Ver a rede (subsolo)</button></div><div style="font-size:11px;opacity:.7;margin-top:2px">Tratamento: preliminar (grade + caixa de areia) → 2 UASB → filtro biológico → 2 decantadores → efluente; lodo nos leitos de secagem. Remoção típica de DBO de 80 a 90 %.</div></div>';
  }
  function wireEte(panel) { const b = panel.querySelector('#obj-ete-ver'); if (b) b.addEventListener('click', () => { const U = window.UndergroundSewageSystem; if (U && U.Subsolo) U.Subsolo.alternar(); else if (RT) RT.forcar = !RT.forcar; }); }

  // ─────────────────────────── [248ª] ÁGUA: ETA + REDE DE DISTRIBUIÇÃO pelas ruas ───────────────────────────
  /* Com uma ETA ('eta') no mapa, a rede de água é gerada pelo mesmo grafo viário do esgoto (tubos de PVC DEFoFo/PEAD azuis a 1,0 m de
   * profundidade, 1,6 m ao lado do eixo do coletor): adutora da saída da ETA até o nó mais próximo, árvore de caminhos mínimos a partir dela,
   * consumo de cada edificação (média e máxima horária, K1 = 1,2, K2 = 1,5) somado rede acima, DN pela velocidade (v ≤ 0,9 m/s, mínimo DN 100)
   * e pressão pela perda de carga de Hazen-Williams (C = 140) a partir de 45 mca na saída do reservatório (mínimo dinâmico 10 mca, NBR 12218).
   * Cada consumidor ganha ramal predial DN 25–50 com caixa do hidrômetro na calçada. Sem ETA no mapa: abastecimento "presumido" (como antes). */
  const HW_C = 140, DNS_A = [100, 150, 200, 250, 300, 400, 500], H_ETA = 45, OFF_A = 1.6;
  const dnAgua = (q) => DNS_A.find((d) => (q / 1000) / (Math.PI * Math.pow(d / 1000, 2) / 4) <= 0.9) || 500;
  const perdaHW = (qLs, dn, L) => { const Q = qLs / 1000, D = dn / 1000; return Q <= 0 ? 0 : 10.67 * L * Math.pow(Q, 1.852) / (Math.pow(HW_C, 1.852) * Math.pow(D, 4.87)); };
  /** consumo de água da edificação: { media, maxHora (L/s), populacao, lpd } — prédios do Kit 247 pelos próprios dados; os demais pela vazão de esgoto / C */
  function consumoAgua(o) {
    if (o.tipo === 'rede_publica') return null;
    if (PREDIOS[o.tipo] || EXTRA.has(o.tipo)) { const E = dadosPredio(o); if (!E) return null; const md = +E.aguaLs || 0; return md > 0 ? { media: md, maxHora: +E.aguaMaxHoraLs || md * 1.8, populacao: E.populacao, lpd: E.consumoLpd } : null; }
    const q = vazaoDe(o); return q > 0 ? { media: q / 0.8 / 1.875, maxHora: q / 0.8 } : null;
  }
  function construirAgua(m) {
    const Gr = window.ODTransito && ODTransito.grafo(), eta = (m.objects || []).find((o) => o.tipo === 'eta'); if (!Gr || !eta || !Gr.segs.length) return null;
    const { nos, arestas, liga } = grafoRuas(Gr); nos.forEach((n) => { n.x += OFF_A; n.z += OFF_A; });
    const sai = paraMundo(eta, (+eta.largura || 60) / 2 - 3, 0), iE = nos.length; nos.push({ x: sai.x, z: sai.z, tipo: 'eta', viz: [], q: 0 });
    let melhor = -1, bd = 1e9; nos.forEach((n, i) => { if (i === iE) return; const d = Math.hypot(n.x - sai.x, n.z - sai.z); if (d < bd) { bd = d; melhor = i; } }); if (melhor >= 0) liga(melhor, iE);
    const { dist, pai } = dijkstra(nos, iE), ligacoes = [];
    (m.objects || []).filter((o) => CONTRIB.has(o.tipo)).forEach((o) => {
      const c = consumoAgua(o); if (!c) return; const E = (PREDIOS[o.tipo] || EXTRA.has(o.tipo)) ? dadosPredio(o) : null, h = E && E.hidrometro ? paraMundo(o, E.hidrometro.lx, E.hidrometro.lz) : null;
      const best = maisProxima(nos, arestas, h ? h.x : o.x, h ? h.z : o.y); if (!best || best.d > 150) return; const e = arestas[best.k]; if (dist[e.a] === Infinity && dist[e.b] === Infinity) return;
      const no = dist[e.a] < dist[e.b] ? e.b : e.a; nos[no].q += c.maxHora;   /* entra pelo nó de jusante (mais longe da ETA) do trecho */
      const de = h || fachada(o, best.px, best.pz), L = Math.hypot(best.px - de.x, best.pz - de.z), dnR = c.maxHora > 1.2 ? 50 : c.maxHora > 0.5 ? 40 : c.maxHora > 0.2 ? 32 : 25;
      ligacoes.push({ o, c, de, ate: { x: best.px, z: best.pz }, no, dnRamal: dnR, L });
    });
    const ordem = nos.map((n, i) => i).filter((i) => dist[i] < Infinity).sort((a, b) => dist[b] - dist[a]); ordem.forEach((i) => { if (pai[i] >= 0) nos[pai[i]].q += nos[i].q; });
    const tubos = []; ordem.forEach((i) => { if (pai[i] < 0) return; const q = nos[i].q, dn = dnAgua(q), L = Math.hypot(nos[i].x - nos[pai[i]].x, nos[i].z - nos[pai[i]].z); tubos.push({ de: pai[i], para: i, q, dn, L, hf: perdaHW(q, dn, L) }); });
    const pres = nos.map(() => null); pres[iE] = H_ETA; ordem.slice().reverse().forEach((i) => { if (pai[i] < 0) return; const t = tubos.find((x) => x.para === i); pres[i] = (pres[pai[i]] != null ? pres[pai[i]] : H_ETA) - (t ? t.hf : 0); });
    ligacoes.forEach((l) => { const pR = perdaHW(l.c.maxHora, l.dnRamal, l.L + 6); l.pressao = +(Math.max(0, (pres[l.no] != null ? pres[l.no] : 0) - pR - 1.5)).toFixed(1); l.ok = l.pressao >= 10; });
    return { nos, tubos, ligacoes, eta, iE, pres, qTotal: nos[iE].q, comprimento: tubos.reduce((a, t) => a + t.L, 0), dnSaida: dnAgua(nos[iE].q) };
  }
  let RA = null;
  function assinaturaAgua(m) { return (m.objects || []).filter((o) => o.tipo === 'via-urbana' || o.tipo === 'eta' || CONTRIB.has(o.tipo)).map((o) => [o.id, o.tipo, Math.round(o.x), Math.round(o.y), o.angulo || 0, o.largura, o.profundidade, o.resid || o.estac ? JSON.stringify((o.resid || o.estac).andares) : ''].join(':')).join('|'); }
  function descartarAgua() { if (!RA) return; [RA.g, RA.tampas].forEach((g) => { if (!g) return; if (g.parent) g.parent.remove(g); g.traverse((x) => { if (x.geometry) x.geometry.dispose(); }); }); RA = null; }
  function montar3DAgua(eng, R) {
    const T = eng.THREE, K = OD.kit(eng, false, 0), P = new OD.Pecas(T, K), Pt = new OD.Pecas(T, K), azul = K.emissor(0x2563eb, 0.45), azulC = K.emissor(0x60a5fa, 0.4), y = -1.0;
    R.tubos.forEach((t) => { const a = R.nos[t.de], b = R.nos[t.para]; P.tubo([[a.x, y, a.z], [b.x, y, b.z]], t.dn / 2000 + 0.03, azul, { seg: 10 }); });
    R.nos.forEach((n) => { if (n.tipo === 'pv') P.caixa(0.35, 0.35, 0.35, n.x, y, n.z, azul); });   /* conexões (tês/cruzetas) e registros */
    R.ligacoes.forEach((l) => { P.tubo([[l.ate.x, y, l.ate.z], [l.de.x, -0.6, l.de.z], [l.de.x, 0, l.de.z]], l.dnRamal / 2000 + 0.02, azulC, { seg: 8 }); Pt.caixa(0.5, 0.04, 0.35, l.de.x, 0.03, l.de.z, K.pintado(0x1d4ed8)); P.caixa(0.45, 0.3, 0.3, l.de.x, -0.18, l.de.z, azulC); });   /* ramal + caixa do hidrômetro */
    const g = new T.Group(); P.finalizar(g); g.userData.subsolo = true; g.userData.parte = 'rede_agua_urbana'; g.visible = false; eng.scene.add(g);
    const tampas = new T.Group(); Pt.finalizar(tampas); tampas.userData.parte = 'hidrometros'; eng.scene.add(tampas);
    return { g, tampas };
  }
  function quadroAgua(dt, view, eng) {
    const m = mapa(); if (!eng || !m) return;
    if (!(window.Desempenho ? Desempenho.porTipo(m, 'eta').length : (m.objects || []).some((o) => o.tipo === 'eta'))) { if (RA) descartarAgua(); return; }
    const agora = performance.now();
    if (!RA || RA.eng !== eng || agora - RA.t > 2000) { const sig = assinaturaAgua(m); if (!RA || RA.sig !== sig || RA.eng !== eng || !RA.g.parent) { const forcar = RA && RA.forcar; descartarAgua(); const rede = construirAgua(m); if (!rede) return; RA = Object.assign({ sig, rede, eng, t: agora, forcar }, montar3DAgua(eng, rede)); } else RA.t = agora; }
    const cam = eng.camera3, cy = cam ? cam.position.y : 10, USS = window.UndergroundSewageSystem, k = USS && USS.Subsolo ? USS.Subsolo.k : 0;
    RA.g.visible = cy < -0.2 || k > 0.05 || !!RA.forcar || !!(RT && RT.forcar);
  }
  function eta(P, c) {
    const { K, W, D } = c, conc = K.pintado(0xa8a9a6), azulT = K.pintado(0x1e5aa8), agua = K.textura('eta_agua', (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#3b82b6'); gr.addColorStop(1, '#1d5f8c'); g.fillStyle = gr; g.fillRect(0, 0, w, h); for (let i = 0; i < 250; i++) { g.fillStyle = 'rgba(255,255,255,0.1)'; g.fillRect(Math.random() * w, Math.random() * h, 4, 1); } }, 128, 128), bruta = K.pintado(0x7c6a4a);
    P.caixa(W, 0.1, D, 0, 0.05, 0, K.pintado(0x8a8f84));
    /* chegada de água bruta + calha Parshall (mistura rápida do coagulante), floculadores com agitadores girando */
    tanque(P, 9, 1.05, 1.6, -W / 2 + 5.5, -D * 0.25, 0.2, 0.2, conc); if (!simula()) P.caixa(8.6, 0.02, 1.2, -W / 2 + 5.5, 0.96, -D * 0.25, bruta);
    for (let i = 0; i < 4; i++) { const x = -W / 2 + 13 + i * 4; tanque(P, 3.8, 3, 3.8, x, -D * 0.25, 0.2, 0.2, conc); if (!simula()) P.caixa(3.4, 0.02, 3.4, x, 2.9, -D * 0.25, agua);
      P.caixa(3.8, 0.1, 0.7, x, 3.05, -D * 0.25, K.metal(0x7d858d)); P.cil(0.2, 0.2, 0.5, x, 3.35, -D * 0.25, azulT, { seg: 14 });   /* passarela e motor do agitador */
      P.sub(x, 1.6, -D * 0.25, { gira: { eixo: 'y', vel: 0.6 + i * 0.15 } }, (Q) => { Q.cil(0.06, 0.06, 2.8, 0, 0, 0, Q.K.metal(0x9aa0a6), { seg: 10 }); [-0.7, 0.3].forEach((y) => { Q.caixa(2.6, 0.24, 0.05, 0, y, 0, Q.K.metal(0x9aa0a6)); Q.caixa(0.05, 0.24, 2.6, 0, y, 0, Q.K.metal(0x9aa0a6)); }); }); }
    /* 2 decantadores de placas (longos) e 6 filtros rápidos de areia e antracito */
    [-1, 1].forEach((s) => { tanque(P, 20, 3.3, 6, W * 0.08, D * 0.12 + s * 3.4, 0.3, 0.3, conc); if (!simula()) P.caixa(19.4, 0.02, 5.4, W * 0.08, 3.1, D * 0.12 + s * 3.4, agua); for (let k = 0; k < 9; k++) P.caixa(0.06, 0.3, 5.4, W * 0.08 - 9 + k * 2.2, 3.25, D * 0.12 + s * 3.4, K.pintado(0x64748b)); });
    for (let i = 0; i < 6; i++) { const x = W * 0.3 + (i % 3) * 3.4 - 3.4, z = -D * 0.25 + Math.floor(i / 3) * 3.6 - 1.8; tanque(P, 3.0, 2.7, 3.2, x, z, 0.2, 0.2, conc); P.caixa(2.6, 0.8, 2.8, x, 0.6, z, K.pintado(0xcdb98a), { semArred: true }); if (!simula()) P.caixa(2.6, 0.02, 2.8, x, 2.5, z, agua); }
    /* reservatório de água tratada (apoiado) + elevatória com 3 conjuntos motobomba + casa de química e laboratório */
    P.cil(6, 6, 7, W / 2 - 9, 3.5, D * 0.22, azulT, { seg: 32 }); P.cil(6.1, 6.1, 0.3, W / 2 - 9, 7.1, D * 0.22, K.pintado(0x94a3b8), { seg: 32 });
    P.caixa(6, 3, 4, W / 2 - 5, 1.5, -D / 2 + 4, K.pintado(0xe5e7eb)); for (let i = 0; i < 3; i++) { P.cil(0.4, 0.4, 0.9, W / 2 - 6.5 + i * 1.5, 0.55, -D / 2 + 7, K.pintado(0x2563eb), { seg: 12, rz: Math.PI / 2 }); }
    P.tubo([[W / 2 - 9, 0.6, D * 0.22 - 6], [W / 2 - 9, 0.6, -D / 2 + 7], [W / 2 - 3, 0.6, -D / 2 + 7], [W / 2 + 1, 0.6, 0]], 0.25, azulT, { seg: 10 });   /* saída: adutora de água tratada (lado +x) */
    P.caixa(10, 3.4, 6, -W / 2 + 7, 1.7, D / 2 - 5, K.pintado(0xe5e7eb)); P.caixa(10.6, 0.3, 6.6, -W / 2 + 7, 3.55, D / 2 - 5, azulT);
    if (!K.wf && window.ODCidade && ODCidade.placa) P.caixa(7, 0.8, 0.06, -W / 2 + 7, 2.6, D / 2 - 1.96, ODCidade.placa(c, 'eta', 'ETA — TRATAMENTO DE ÁGUA', '#1e5aa8', '#ffffff', 512, 64));
    [-1, 1].forEach((s) => { P.caixa(W, 2.0, 0.05, 0, 1.0, s * D / 2, K.metal(0x6b7280, 0.6)); P.caixa(0.05, 2.0, D, s * W / 2, 1.0, 0, K.metal(0x6b7280, 0.6)); });
  }
  function painelEta() {
    const R = RA && RA.rede, n = (v, d) => (+v).toLocaleString('pt-BR', { maximumFractionDigits: d == null ? 1 : d });
    const info = R ? 'Rede: ' + n(R.comprimento, 0) + ' m de tubos (DN 100–500), ' + R.ligacoes.length + ' ligações prediais · vazão máxima horária ' + n(R.qTotal) + ' L/s (saída DN ' + R.dnSaida + ') · pressão na saída ' + H_ETA + ' mca · ' + R.ligacoes.filter((l) => !l.ok).length + ' ligação(ões) abaixo de 10 mca' : 'Abra o 3D: a rede de água é gerada pelas ruas do mapa.';
    return '<div class="map-panel-section"><div class="map-panel-section-title">🚰 Rede de água da cidade</div><div style="font-size:11px;opacity:.8">' + info + '</div><div style="display:flex;gap:4px;margin-top:4px"><button type="button" class="btn btn-sm" id="obj-eta-ver">👁️ Ver a rede (subsolo)</button></div><div style="font-size:11px;opacity:.7;margin-top:2px">Tratamento convencional: calha Parshall (coagulação) → floculadores → decantadores de placas → filtros rápidos → desinfecção/flúor → reservatório → elevatória → adutora.</div></div>';
  }
  function wireEta(panel) { const b = panel.querySelector('#obj-eta-ver'); if (b) b.addEventListener('click', () => { const U = window.UndergroundSewageSystem; if (U && U.Subsolo) U.Subsolo.alternar(); else if (RA) RA.forcar = !RA.forcar; }); }
  /** ligação de esgoto de um objeto: { q, dn, retencao, pvJusante, distETE, de, ate } ou null */
  function ligacaoEsgoto(id) { const R = RT && RT.rede; if (!R) return null; const r = R.ramais.find((x) => x.o.id === id); if (!r) return null; return { q: +r.q.toFixed(3), dn: r.dn, retencao: r.retencao, pvJusante: r.pvJusante, distETE: +(r.distAte + Math.hypot(r.ate.x - r.de.x, r.ate.z - r.de.z)).toFixed(1), de: r.de, ate: r.ate }; }
  /** abastecimento de água de um objeto: com ETA → dados da ligação; sem ETA → presumido */
  function abastecimento(o) {
    if (!o) return null; const c = consumoAgua(o), R = RA && RA.rede, m = mapa(), temEta = m && (m.objects || []).some((x) => x.tipo === 'eta');
    if (!temEta) return { ok: true, presumido: true, consumo: c, via: 'rede pública presumida (sem ETA no mapa)' };
    const l = R && R.ligacoes.find((x) => x.o.id === o.id); if (!l) return { ok: false, consumo: c, via: R ? 'fora do alcance da rede (> 150 m de uma rua)' : 'rede ainda não gerada (abra o 3D)' };
    return { ok: l.ok, consumo: c, pressao: l.pressao, dnRamal: l.dnRamal, via: 'ETA → adutora → rede da rua → ramal DN ' + l.dnRamal + ' → hidrômetro', de: l.de, ate: l.ate };
  }

  // ─────────────────────────── registro ───────────────────────────
  function garantirCategoria() { const C = window.ObjCategorias; if (!C || !C.CATEGORIAS || C.CATEGORIAS.some((x) => x.id === 'cidade')) return; const i = C.CATEGORIAS.findIndex((x) => x.id === 'outros'); C.CATEGORIAS.splice(i < 0 ? C.CATEGORIAS.length : i, 0, { id: 'cidade', label: 'Objetos da cidade', cor: '#f97316', icone: '🏙️' }); }
  garantirCategoria();
  if (window.InfraTipos && InfraTipos.registrar) InfraTipos.registrar('ete', { rotulo: 'ETE — Estação de Tratamento de Esgoto', categoria: 'cidade', especial: true, perfil: { w: 70, d: 45, h: 8, y0: 0, color: 0x1e5aa8 }, icone: '<circle cx="8" cy="12" r="4"/><circle cx="17" cy="9" r="3"/><path d="M2 20h20M12 12h3"/>', build: () => true });
  if (window.ObjCategorias && ObjCategorias.definir) ObjCategorias.definir('ete', 'cidade');
  OD.registrar('ete', { rotulo: 'ETE — Estação de Tratamento de Esgoto', padrao: 'compacta', naoApoio: true, semEmpilhar: true, painelExtra: painelEte, wireExtra: wireEte, modelos: {
    compacta: { rotulo: 'ETE compacta 70 × 45 m (UASB + filtro biológico + decantadores)', info: 'Recebe a rede de esgoto gerada pelas ruas do mapa (entrada no lado −x)', w: 70, d: 45, h: 8, build: ete, colisores: (W, D) => [[0, 0, W, D, 6]] },
  } });
  /* [248ª] ETA */
  if (window.InfraTipos && InfraTipos.registrar) InfraTipos.registrar('eta', { rotulo: 'ETA — Estação de Tratamento de Água', categoria: 'cidade', especial: true, perfil: { w: 60, d: 40, h: 7, y0: 0, color: 0x2563eb }, icone: '<path d="M12 3c3 4 5 7 5 10a5 5 0 0 1-10 0c0-3 2-6 5-10z"/><path d="M3 21h18"/>', build: () => true });
  if (window.ObjCategorias && ObjCategorias.definir) ObjCategorias.definir('eta', 'cidade');
  OD.registrar('eta', { rotulo: 'ETA — Estação de Tratamento de Água', padrao: 'convencional', naoApoio: true, semEmpilhar: true, painelExtra: painelEta, wireExtra: wireEta, modelos: {
    convencional: { rotulo: 'ETA convencional 60 × 40 m (floculação, decantação, filtração, reservatório)', info: 'Alimenta a rede de água gerada pelas ruas do mapa (saída no lado +x)', w: 60, d: 40, h: 7, build: eta, colisores: (W, D) => [[0, 0, W, D, 6]] },
  } });
  (function docsEta(n) { if (window.ODCivico && ODCivico.docs) { ODCivico.docs('eta', { r: 'Estação de Tratamento de Água convencional: chegada de água bruta com calha Parshall, floculadores com agitadores, decantadores de placas, filtros rápidos, reservatório de água tratada, elevatória e casa de química. Gera a rede de distribuição de água da cidade pelas ruas.', u: 'Catálogo › Cidade › ETA. Com ela no mapa, a rede de água (tubos azuis a 1 m de profundidade) é gerada pelas ruas e cada edificação ganha ramal e hidrômetro; veja pelo "👁️ Ver a rede (subsolo)". API: AguaUrbana.abastecimento(obj), AguaUrbana.rt.', m: 'Rede: v ≤ 0,9 m/s (DN 100–500), Hazen-Williams C = 140, 45 mca na saída, pressão dinâmica mínima 10 mca (NBR 12218); consumo pelo prédio (L/hab.dia, L/vaga.dia, L/kg de roupa) com K1 = 1,2 e K2 = 1,5.', f: 'Arquivo js/objetos/od-esgoto-urbano.js (junto da rede de esgoto e da ETE): o grafo viário é o mesmo; a rede é refeita só quando muda a assinatura das ruas/consumidores (conferida a cada 2 s); 3D fundido por material num grupo de subsolo.' }); return; } if (n < 40) setTimeout(() => docsEta(n + 1), 300); })(0);
  if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro) { EnvironmentTimeSystem.porQuadro.push(quadroEsgoto); EnvironmentTimeSystem.porQuadro.push(quadroAgua); }
  window.ODEsgotoUrbano = { construirRede, qPlena, dnPara, vazaoDe, CONTRIB, get rt() { return RT; }, quadroEsgoto, ligacao: ligacaoEsgoto, dadosPredio,
    /** [248ª] registra um tipo de edificação como contribuinte: fn(obj) → { vazaoRedeLs, aguaLs, aguaMaxHoraLs, saida, hidrometro, dnRamal, caixaRetencao } */
    registrarContribuinte(tipo, fn) { if (!tipo || typeof fn !== 'function') return false; EXTRA.set(tipo, fn); CONTRIB.add(tipo); if (RT) RT.sig = ''; return true; } };
  window.AguaUrbana = { construirRede: construirAgua, consumoAgua, abastecimento, perdaHW, dnAgua, get rt() { return RA; }, quadroAgua };
})();
