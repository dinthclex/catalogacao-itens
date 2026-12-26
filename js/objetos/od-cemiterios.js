/* =====================================================================================================================
 * js/objetos/od-cemiterios.js — [237ª rodada, 13/10/2026] CEMITÉRIOS E CERIMONIAL DE ENTERRO (window.ODCemiterios).
 *
 * Pedido: "Deve ter o cemitério da cidade com cerimonial de enterro, caixão, lápides, cruzes, muros e portões." + prompt-IA: "O Cemitério deve
 * conter muros, portões funcionais, lápides, cruzes e sepulturas. SISTEMÁTICA DE ENTERRO (TaskQueue): [...] triggerBurialCeremony(). Uma
 * equipe de robôs humanoides de serviços caminha de forma síncrona carregando a malha do caixão até a sepultura ativa. Use o Tween.js para
 * descer o caixão suavemente no eixo negativo Y para dentro do solo (subsolo), feche a cova gerando uma nova Mesh de terra e monte uma lápide
 * indexada com um ID dinâmico no local." + "Salve [...] a lista de túmulos criados no cemitério diretamente no cache de memória RAM
 * (activeState), gravando [...] em lote no IndexedDB". Pesquisa: §50.
 *
 * TIPOS (cada um um objeto à parte):
 *   cemiterio-tradicional  cemitério monumental (secular, de quadras): muro alto caiado, PORTÃO MONUMENTAL com pilares e frontão, alamedas em
 *                          cruz calçadas, quadras de JAZIGOS de mármore e granito (lápides, cruzes, anjos), MAUSOLÉUS na avenida principal,
 *                          capela-velório, ossuário, ciprestes.
 *   cemiterio-parque       cemitério-parque (jardim): gramado contínuo com PLACAS DE BRONZE rentes ao chão, árvores, lago, capela ecumênica,
 *                          muro baixo com cerca viva, portão de correr; o caixão desce num BAIXADOR mecânico (armação com cintas).
 *   cemiterio-vertical     cemitério vertical: prédio de LÓCULOS (gavetas) em galerias abertas de 4 pavimentos, elevador, jardim; o caixão é
 *                          levado à galeria e entra na gaveta, fechada por uma placa com o ID.
 *   cemiterio-paroquial    cemitério paroquial / rural (junto à capela): muro baixo de pedra, PORTÃO COBERTO com telhadinho (lychgate),
 *                          lápides verticais de pedra, cruzes de madeira e de ferro, capelinha com SINO que dobra no sepultamento.
 *   cemiterio-militar      cemitério militar: LÁPIDES BRANCAS IDÊNTICAS em fileiras perfeitas (cruzes latinas e estrelas de Davi), gramado,
 *                          mastro com a bandeira a meio mastro, cenotáfio; honras: SALVA DE TRÊS TIROS e toque de silêncio.
 * CERIMÔNIA (triggerBurialCeremony, class BurialCeremony com TaskQueue): seis robôs humanoides de serviço carregam o caixão em formação
 *   (cada um mantém o seu lugar em volta do caixão — passos síncronos) da capela/portão até a sepultura ativa; os presentes se reúnem; o
 *   celebrante diz palavras de despedida; o caixão desce com Tween.js (−Y, para o subsolo); a cova é fechada com uma Mesh de terra nova e a
 *   lápide com ID dinâmico (ex.: "Q2-07 · nº 0004") é montada no local. Túmulos criados ficam no objeto (obj.cemiterio.tumulos — activeState
 *   do PersistenceStateManager, gravado em lote no IndexedDB) e reaparecem ao reabrir.
 * PORTÕES funcionais (abrem/fecham animados; automáticos das 7 h às 18 h e durante a cerimônia; tecla E e painel), com colisão fechados.
 * JavaScript global puro (classes ES6); sem dependências novas; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet || !window.ODCivico) return;
  const OD = window.ObjDet, C = window.ODCivico, TAU = Math.PI * 2, cl = C.cl;

  const TIPOS = {
    'cemiterio-tradicional': { rot: 'Cemitério tradicional (monumental: jazigos, mausoléus, portão com frontão)', W: 70, D: 80, muroH: 3, muro: 0xf5f5f0, portao: 'monumental', pisoCor: 0x6d8b4e, info: 'Quadras numeradas de jazigos de alvenaria revestida (mármore, granito) separadas por alamedas; mausoléus de famílias na avenida principal; capela-velório e ossuário junto à entrada.' },
    'cemiterio-parque': { rot: 'Cemitério-parque (gramado, placas de bronze rentes ao chão, lago)', W: 80, D: 90, muroH: 1.2, muro: 0xd6d3d1, portao: 'correr', pisoCor: 0x5b8f3a, info: 'Sepulturas no gramado identificadas por placas de bronze niveladas com o solo (sem túmulos altos), árvores e lago; a manutenção é feita com roçadeira; capela ecumênica.' },
    'cemiterio-vertical': { rot: 'Cemitério vertical (prédio de lóculos em galerias)', W: 40, D: 46, muroH: 2.4, muro: 0xe5e7eb, portao: 'gira', pisoCor: 0x7a8f5a, info: 'Lóculos (gavetas) de concreto empilhados em galerias abertas e ventiladas; ocupa uma fração da área de um cemitério horizontal; elevador para os pavimentos.' },
    'cemiterio-paroquial': { rot: 'Cemitério paroquial (capelinha com sino, portão coberto, lápides de pedra)', W: 36, D: 40, muroH: 1.1, muro: 0x8b8378, portao: 'coberto', pisoCor: 0x5f7f3f, info: 'Pequeno, junto à capela; muro baixo de pedra e portão coberto com telhadinho (lychgate, onde o caixão aguardava o padre); lápides verticais de pedra e cruzes de madeira e ferro.' },
    'cemiterio-militar': { rot: 'Cemitério militar (lápides brancas em fileiras, cenotáfio, honras)', W: 60, D: 70, muroH: 1.6, muro: 0xe7e5e4, portao: 'gira', pisoCor: 0x4f8a3a, info: 'Lápides brancas idênticas em fileiras retas (igualdade na morte), cruz latina ou estrela de Davi conforme a fé; mastro com a bandeira a meio mastro; honras com salva de três tiros e toque de silêncio.' },
  };

  /* ═════════════════════════════ layout: sepulturas, avenidas, prédios, sepulturas ativas ═════════════════════════════ */
  function rnd(seed) { let s = seed >>> 0 || 1; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
  function LAY(tipo, W, D) {
    const t = TIPOS[tipo], L = { t, W, D, plots: [], ativas: [], predios: [], avenidas: [], arvores: [] }, r = rnd(W * 131 + D * 17 + tipo.length), hw = W / 2, hd = D / 2;
    if (tipo === 'cemiterio-tradicional') {
      L.avenidas.push({ x: 0, z: 0, w: 5, d: D - 2 }, { x: 0, z: -hd * 0.15, w: W - 2, d: 4 });
      L.predios.push({ tipo: 'capela', x: -hw + 8, z: hd - 9, w: 9, d: 10 }, { tipo: 'ossuario', x: hw - 6, z: hd - 8, w: 8, d: 4 });
      for (let i = 0; i < 6; i++) L.predios.push({ tipo: 'mausoleu', x: (i % 2 ? 1 : -1) * 6.2, z: -hd + 10 + Math.floor(i / 2) * 11, w: 4, d: 5 });
      const quadra = (x0, x1, z0, z1, q) => { let n = 0; for (let z = z0 + 1.2; z <= z1 - 1.2; z += 3.2) for (let x = x0 + 1.4; x <= x1 - 1.4; x += 2.4) { n++; L.plots.push({ x, z, ry: Math.PI, forma: ['jazigo', 'jazigo', 'cruz', 'anjo', 'jazigo', 'capelinha'][Math.floor(r() * 6)], q, n }); } };
      quadra(-hw + 2, -3.2, -hd + 2, -hd * 0.15 - 2.5, 1); quadra(3.2, hw - 2, -hd + 2, -hd * 0.15 - 2.5, 2); quadra(-hw + 14, -3.2, -hd * 0.15 + 2.5, hd - 16, 3); quadra(3.2, hw - 12, -hd * 0.15 + 2.5, hd - 14, 4);
      L.plots = L.plots.filter((p) => !L.predios.some((b) => Math.abs(p.x - b.x) < b.w / 2 + 1.4 && Math.abs(p.z - b.z) < b.d / 2 + 1.6));
      for (let k = 0; k < 4; k++) L.ativas.push({ x: -4.6 - k * 2.4, z: -hd * 0.15 + 4.2, q: 3, n: 90 + k });
      for (let z = -hd + 4; z < hd - 4; z += 7) [-3.2, 3.2].forEach((x) => L.arvores.push({ x, z, tipo: 'cipreste' }));
      L.inicio = { x: -hw + 8, z: hd - 3.5 }; L.via = [{ x: 0, z: hd - 3.5 }, { x: 0, z: -hd * 0.15 + 2.5 }];
    } else if (tipo === 'cemiterio-parque') {
      L.predios.push({ tipo: 'capela-moderna', x: hw - 10, z: hd - 10, w: 10, d: 9 }); L.lago = { x: -hw + 16, z: -hd + 18, r: 8 };
      for (let z = -hd + 6; z <= hd - 18; z += 2.2) for (let x = -hw + 6; x <= hw - 6; x += 1.6) { if (Math.hypot(x - L.lago.x, z - L.lago.z) < L.lago.r + 3) continue; if (Math.abs(x) < 2.5) continue; if (r() < 0.62) L.plots.push({ x, z, ry: 0, forma: 'placa', q: x < 0 ? 1 : 2, n: L.plots.length + 1 }); }
      for (let k = 0; k < 4; k++) L.ativas.push({ x: 5 + k * 1.6, z: hd - 22, q: 2, n: 500 + k });
      for (let i = 0; i < 26; i++) L.arvores.push({ x: -hw + 4 + r() * (W - 8), z: -hd + 4 + r() * (D - 20), tipo: 'copa' });
      L.avenidas.push({ x: 0, z: 0, w: 3.5, d: D - 2 }); L.inicio = { x: hw - 10, z: hd - 4 }; L.via = [{ x: 0, z: hd - 4 }, { x: 0, z: hd - 22 }];
    } else if (tipo === 'cemiterio-vertical') {
      L.predios.push({ tipo: 'loculos', x: 0, z: -4, w: W - 8, d: 12, andares: 4 }, { tipo: 'capela-moderna', x: -hw + 7, z: hd - 8, w: 9, d: 8 });
      for (let i = 0; i < 10; i++) L.arvores.push({ x: -hw + 4 + i * (W - 8) / 9, z: hd - 3.5 - (i % 2) * 2, tipo: 'copa' });
      /* [378ª] "partes voando": as placas e as gavetas abertas ficavam na beira da galeria, a 4 m da parede dos lóculos; agora estão nela */
      const nx = Math.floor((W - 10) / 0.9); for (let a = 0; a < 2; a++) for (let lin = 0; lin < 4; lin++) for (let i = 0; i < nx; i++) L.plots.push({ x: -((W - 10) / 2) + 0.45 + i * 0.9, z: -2.15, y: a * 3.2 + 0.35 + lin * 0.62, ry: 0, forma: 'gaveta', q: a + 1, n: lin * nx + i + 1, andar: a });
      for (let k = 0; k < 3; k++) { const i = Math.floor(nx / 2) + k * 2; L.ativas.push({ x: -((W - 10) / 2) + 0.45 + i * 0.9, z: -2.15, y: 0.35 + 0.62, gaveta: true, q: 1, n: 900 + k }); }
      L.plots = L.plots.filter((p) => !L.ativas.some((a) => Math.abs(a.x - p.x) < 0.1 && Math.abs((a.y || 0) - (p.y || 0)) < 0.1));
      L.avenidas.push({ x: 0, z: hd - 12, w: W - 6, d: 6 }); L.inicio = { x: -hw + 7, z: hd - 3 }; L.via = [{ x: 0, z: hd - 6 }, { x: 0, z: 4 }];
    } else if (tipo === 'cemiterio-paroquial') {
      L.predios.push({ tipo: 'capelinha', x: 0, z: -hd + 7, w: 6, d: 9 });
      for (let z = -hd + 14; z <= hd - 6; z += 2.6) for (let x = -hw + 3; x <= hw - 3; x += 2.2) { if (Math.abs(x) < 1.8) continue; if (r() < 0.75) L.plots.push({ x: x + (r() - 0.5) * 0.4, z: z + (r() - 0.5) * 0.3, ry: Math.PI + (r() - 0.5) * 0.12, forma: ['pedra', 'pedra', 'cruzMadeira', 'cruzFerro', 'pedra'][Math.floor(r() * 5)], q: 1, n: L.plots.length + 1, incl: (r() - 0.5) * 0.12 }); }
      for (let k = 0; k < 3; k++) L.ativas.push({ x: 3.2 + k * 2.2, z: -hd + 12.5, q: 1, n: 300 + k });
      L.plots = L.plots.filter((p) => !L.ativas.some((a) => Math.hypot(a.x - p.x, a.z - p.z) < 1.6));
      [[-hw + 3, -hd + 4], [hw - 3, -hd + 4], [-hw + 3, hd - 4], [hw - 4, 4]].forEach(([x, z]) => L.arvores.push({ x, z, tipo: 'copa' }));
      L.avenidas.push({ x: 0, z: 0, w: 2.2, d: D - 2 }); L.inicio = { x: 0, z: hd - 2 }; L.via = [{ x: 0, z: hd - 2 }, { x: 0, z: -hd + 12.5 }];
    } else {
      L.predios.push({ tipo: 'cenotafio', x: 0, z: -hd + 8, w: 3, d: 3 });
      for (let z = -hd + 16; z <= hd - 8; z += 2.4) for (let x = -hw + 4; x <= hw - 4; x += 1.5) { if (Math.abs(x) < 2.2) continue; L.plots.push({ x, z, ry: Math.PI, forma: r() < 0.88 ? 'militar' : 'davi', q: 1, n: L.plots.length + 1 }); }
      L.plots = L.plots.slice(0, L.plots.length - 6); const ult = L.plots[L.plots.length - 1]; for (let k = 1; k <= 4; k++) L.ativas.push({ x: ult.x + 1.5 * k, z: ult.z, q: 1, n: L.plots.length + k });
      L.avenidas.push({ x: 0, z: 0, w: 3, d: D - 2 }); L.mastro = { x: 4, z: -hd + 8 }; L.inicio = { x: 0, z: hd - 2 }; L.via = [{ x: 0, z: hd - 2 }, { x: 0, z: ult.z }];
    }
    return L;
  }

  /* ═════════════════════════════ formas (InstancedMesh por forma e material) ═════════════════════════════ */
  function forma(Q, K, f) {
    const gran = K.pintado(0x4b5563), marm = K.pintado(0xe7e5e4), branco = K.pintado(0xfafaf9), pedra = K.pintado(0x8b8378), mad = K.madeira(0x5b3a1f), ferro = K.metal(0x1f2937, 0.5), bronze = K.metal(0x8c6a2e, 0.35);
    if (f === 'jazigo') { Q.caixa(1.0, 0.5, 2.2, 0, 0.25, 0, gran); Q.caixa(1.04, 0.06, 2.24, 0, 0.53, 0, marm); Q.caixa(0.8, 0.9, 0.12, 0, 1.0, -1.0, marm); Q.caixa(0.5, 0.25, 0.02, 0, 1.05, -0.93, bronze); }
    else if (f === 'cruz') { Q.caixa(1.0, 0.4, 2.2, 0, 0.2, 0, gran); Q.caixa(0.14, 1.5, 0.14, 0, 1.15, -0.95, marm); Q.caixa(0.7, 0.14, 0.14, 0, 1.45, -0.95, marm); }
    else if (f === 'anjo') { Q.caixa(1.0, 0.5, 2.2, 0, 0.25, 0, marm); Q.caixa(0.5, 0.5, 0.5, 0, 0.75, -0.8, gran); Q.cil(0.12, 0.18, 0.7, 0, 1.35, -0.8, branco, { seg: 10 }); Q.esfera(0.1, 0, 1.8, -0.8, branco, { seg: 10 }); [-1, 1].forEach((s) => Q.caixa(0.04, 0.5, 0.25, s * 0.14, 1.5, -0.9, branco, { rz: s * 0.3 })); }
    else if (f === 'capelinha') { Q.caixa(1.0, 0.5, 2.2, 0, 0.25, 0, gran); Q.caixa(0.8, 1.3, 0.6, 0, 1.15, -0.8, marm); C.duasAguas(Q, marm, 0, 1.8, -0.8, 0.8, 0.6, 0.35, 'x', 0.05); Q.caixa(0.08, 0.35, 0.04, 0, 2.3, -0.8, bronze); }
    else if (f === 'placa') { Q.caixa(0.6, 0.04, 0.4, 0, 0.03, 0, bronze); Q.cil(0.04, 0.04, 0.1, 0.22, 0.08, -0.12, bronze, { seg: 8 }); }
    else if (f === 'gaveta') { Q.caixa(0.86, 0.58, 0.04, 0, 0.29, 0, marm); Q.caixa(0.3, 0.1, 0.01, 0, 0.36, 0.025, bronze); }
    else if (f === 'pedra') { Q.caixa(0.6, 0.85, 0.12, 0, 0.42, -0.9, pedra); Q.cil(0.3, 0.3, 0.12, 0, 0.85, -0.9, pedra, { seg: 12, rx: Math.PI / 2, thetaL: Math.PI }); Q.caixa(0.9, 0.12, 1.9, 0, 0.06, 0, K.pintado(0x52603a)); }
    else if (f === 'cruzMadeira') { Q.caixa(0.1, 1.2, 0.1, 0, 0.6, -0.9, mad); Q.caixa(0.55, 0.1, 0.1, 0, 0.9, -0.9, mad); Q.caixa(0.9, 0.18, 1.9, 0, 0.09, 0, K.terra()); }
    else if (f === 'cruzFerro') { Q.caixa(0.05, 1.1, 0.05, 0, 0.55, -0.9, ferro); Q.caixa(0.5, 0.05, 0.05, 0, 0.85, -0.9, ferro); Q.toro(0.12, 0.012, 0, 0.85, -0.9, ferro, { seg: 16 }); Q.caixa(0.9, 0.12, 1.9, 0, 0.06, 0, K.pintado(0x52603a)); }
    else if (f === 'militar') { Q.caixa(0.33, 0.6, 0.1, 0, 0.3, 0, branco); Q.cil(0.165, 0.165, 0.1, 0, 0.6, 0, branco, { seg: 14, rx: Math.PI / 2, thetaL: Math.PI }); Q.caixa(0.14, 0.14, 0.012, 0, 0.42, 0.056, K.pintado(0x9ca3af)); }
    else if (f === 'davi') { const T = Q.T, s = new T.Shape(); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + Math.PI / 2, rr = i % 2 ? 0.17 : 0.3; if (!i) s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); else s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } Q.extrudar(s, 0.08, 0, 0.5, -0.04, branco, {}); Q.caixa(0.1, 0.25, 0.08, 0, 0.12, 0, branco); }
  }
  function instanciar(T, K, g, f, lista) {
    if (!lista.length) return []; const Q = new OD.Pecas(T, K); forma(Q, K, f); const tmp = new T.Group(); Q.finalizar(tmp); const out = [];
    tmp.children.forEach((m) => { const im = new T.InstancedMesh(m.geometry, m.material, lista.length), M = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), s1 = new T.Vector3(1, 1, 1); lista.forEach((p, i) => { e.set(p.incl || 0, p.ry || 0, 0); q.setFromEuler(e); v.set(p.x, p.y || 0, p.z); M.compose(v, q, s1); im.setMatrixAt(i, M); }); im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); im.name = 'cemiterioGrupo:' + f; g.add(im); out.push(im); });
    return out;
  }

  /* ═════════════════════════════ exterior ═════════════════════════════ */
  const _pend = new Map();
  function exterior(P, c, tipo) {
    const K = c.K, T = P.T, L = LAY(tipo, c.W, c.D), t = L.t, hw = c.W / 2, hd = c.D / 2, muro = K.pintado(t.muro), calc = K.pintado(0xa8a29e), branco = K.pintado(0xf5f5f4), gran = K.pintado(0x4b5563), telha = K.pintado(0x8b4a2b);
    P.add(new T.PlaneGeometry(c.W, c.D), K.pintado(t.pisoCor), 0, 0.012, 0, { rx: -Math.PI / 2 });
    L.avenidas.forEach((a) => P.add(new T.PlaneGeometry(a.w, a.d), calc, a.x, 0.02, a.z, { rx: -Math.PI / 2 }));
    /* muros (com vão do portão na frente) */
    const gw = t.portao === 'monumental' ? 6 : t.portao === 'correr' ? 7 : 3.4, mh = t.muroH;
    const muroSeg = (x1, z1, x2, z2) => { const len = Math.hypot(x2 - x1, z2 - z1); if (len < 0.1) return; const ry = -Math.atan2(z2 - z1, x2 - x1); if (tipo === 'cemiterio-parque') { P.caixa(len, mh, 0.25, (x1 + x2) / 2, mh / 2, (z1 + z2) / 2, muro, { ry }); P.caixa(len, 1.0, 0.9, (x1 + x2) / 2 - Math.sin(-ry) * 0.6, mh + 0.4, (z1 + z2) / 2 + Math.cos(-ry) * 0.0, K.planta(0x2f6b2f), { ry }); return; } P.caixa(len, mh, tipo === 'cemiterio-paroquial' ? 0.5 : 0.3, (x1 + x2) / 2, mh / 2, (z1 + z2) / 2, muro, { ry }); P.caixa(len, 0.12, 0.42, (x1 + x2) / 2, mh + 0.06, (z1 + z2) / 2, tipo === 'cemiterio-paroquial' ? K.pintado(0x6b6358) : gran, { ry }); };
    muroSeg(-hw, -hd, hw, -hd); muroSeg(-hw, -hd, -hw, hd); muroSeg(hw, -hd, hw, hd); muroSeg(-hw, hd, -gw / 2, hd); muroSeg(gw / 2, hd, hw, hd);
    /* portal */
    if (t.portao === 'monumental') { [-1, 1].forEach((s) => { P.caixa(1.2, 5.2, 1.2, s * (gw / 2 + 0.6), 2.6, hd, branco); P.esfera(0.45, s * (gw / 2 + 0.6), 5.7, hd, branco, { seg: 12 }); }); P.caixa(gw + 2.4, 0.8, 1.0, 0, 5.6, hd, branco); const s = new T.Shape(); s.moveTo(-gw / 2 - 1.2, 0); s.lineTo(gw / 2 + 1.2, 0); s.lineTo(0, 1.6); s.lineTo(-gw / 2 - 1.2, 0); P.extrudar(s, 0.8, 0, 6.0, hd - 0.4, branco, {}); const pl = C.placaMat(T, [['CEMITÉRIO MUNICIPAL', 44, '#1f2937']], { w: 512, h: 72, fundo: '#f5f5f4' }); _pend.set(c.obj.id, [pl]); const pm = new T.Mesh(new T.PlaneGeometry(gw + 1.6, 0.5), pl); pm.position.set(0, 5.6, hd + 0.52); P.soltas.push(pm); P.caixa(0.12, 1.2, 0.12, 0, 7.8, hd, gran); P.caixa(0.7, 0.12, 0.12, 0, 8.1, hd, gran); }
    else if (t.portao === 'coberto') { [-1, 1].forEach((s) => [-1, 1].forEach((sz) => P.caixa(0.22, 2.4, 0.22, s * (gw / 2 + 0.1), 1.2, hd + sz * 0.9, K.madeira(0x5b3a1f)))); C.duasAguas(P, telha, 0, 2.4, hd, gw + 0.8, 2.4, 1.1, 'x', 0.3); P.caixa(gw + 0.4, 0.14, 2.0, 0, 2.38, hd, K.madeira(0x5b3a1f)); }
    else { [-1, 1].forEach((s) => P.caixa(0.6, mh + 0.9, 0.6, s * (gw / 2 + 0.3), (mh + 0.9) / 2, hd, muro)); }
    /* prédios */
    L.predios.forEach((b) => {
      if (b.tipo === 'capela' || b.tipo === 'capelinha' || b.tipo === 'capela-moderna') {
        const h = b.tipo === 'capelinha' ? 4.2 : 5; P.caixa(b.w, h, b.d, b.x, h / 2, b.z, b.tipo === 'capela-moderna' ? K.pintado(0xf3f4f6) : branco); P.caixa(1.8, 2.6, 0.1, b.x, 1.3, b.z + b.d / 2 + 0.03, K.madeira(0x5b3a1f));
        if (b.tipo === 'capela-moderna') { P.caixa(b.w + 1, 0.3, b.d + 1, b.x, h + 0.15, b.z, K.pintado(0xd4d4d8)); P.caixa(0.2, 4, 0.2, b.x + b.w / 2 - 1, h + 2, b.z + b.d / 2 - 1, K.metal(0xe5e7eb)); P.caixa(1.4, 0.2, 0.2, b.x + b.w / 2 - 1, h + 3, b.z + b.d / 2 - 1, K.metal(0xe5e7eb)); }
        else { C.duasAguas(P, telha, b.x, h, b.z, b.w, b.d, b.w * 0.3, 'z', 0.3); const s = new T.Shape(); s.moveTo(-b.w / 2, 0); s.lineTo(b.w / 2, 0); s.lineTo(0, b.w * 0.3); s.lineTo(-b.w / 2, 0); P.extrudar(s, 0.2, b.x, h, b.z + b.d / 2 - 0.1, branco, {}); const yr = h + b.w * 0.3, cap = b.tipo === 'capelinha', zg = b.z + b.d / 2 - (cap ? 0.3 : 0), yx = yr + (cap ? 1.68 : 0); P.caixa(0.12, 1.4, 0.12, b.x, yx + 0.7, zg, gran); P.caixa(0.7, 0.12, 0.12, b.x, yx + 1.0, zg, gran); if (cap) { /* [378ª] espadana aberta com o sino no vão (era um bloco maciço, com o sino escondido dentro do telhado) */ [-1, 1].forEach((s) => P.caixa(0.35, 1.85, 0.3, b.x + s * 0.525, yr + 0.575, zg, branco)); P.caixa(0.7, 0.5, 0.3, b.x, yr - 0.05, zg, branco); P.caixa(1.52, 0.2, 0.4, b.x, yr + 1.59, zg, branco); P.torno([[0, 0.4], [0.16, 0.38], [0.2, 0.15], [0.26, 0], [0.22, 0], [0.16, 0.15], [0, 0.32]], b.x, yr + 0.55, zg, K.metal(0x8c6a2e, 0.35), { seg: 12 }); P.caixa(0.76, 0.08, 0.08, b.x, yr + 0.97, zg, K.madeira(0x5b3a1f)); } }
      } else if (b.tipo === 'mausoleu') { P.caixa(b.w, 0.4, b.d, b.x, 0.2, b.z, gran); P.caixa(b.w - 0.6, 3.2, b.d - 0.8, b.x, 2.0, b.z - 0.2, K.pintado(0xe7e5e4)); [-1, 1].forEach((s) => P.cil(0.18, 0.2, 3.2, b.x + s * (b.w / 2 - 0.5), 2.0, b.z + b.d / 2 - 0.4, K.pintado(0xf5f5f4), { seg: 12 })); const s = new T.Shape(); s.moveTo(-b.w / 2, 0); s.lineTo(b.w / 2, 0); s.lineTo(0, 1.1); s.lineTo(-b.w / 2, 0); P.extrudar(s, b.d, b.x, 3.6, b.z - b.d / 2, K.pintado(0xf5f5f4), {}); P.caixa(1.0, 2.2, 0.06, b.x, 1.5, b.z + b.d / 2 - 0.58, K.metal(0x1f2937, 0.5)); }
      else if (b.tipo === 'ossuario') { P.caixa(b.w, 3, b.d, b.x, 1.5, b.z, K.pintado(0xe5e7eb)); for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) P.caixa(0.8, 0.55, 0.03, b.x - b.w / 2 + 0.6 + i * 0.97, 0.5 + j * 0.65, b.z + b.d / 2 + 0.02, K.pintado(0xd6d3d1)); }
      else if (b.tipo === 'loculos') { const hA = 3.2; for (let a = 0; a < b.andares; a++) { P.caixa(b.w, 0.25, b.d, b.x, a ? a * hA + 0.12 : -0.105, b.z, K.pintado(0xd4d4d8)); P.caixa(b.w, a < 2 ? hA - 0.25 : hA * 0.86, a < 2 ? 3.4 : 2.6, b.x, a < 2 ? a * hA + 0.25 + (hA - 0.25) / 2 : a * hA + 0.25 + hA * 0.43, a < 2 ? b.z + b.d / 2 - 4.17 - 1.7 : b.z + b.d / 2 - 3.6 - 1.3 + 2.6 / 2 - 1.3 + 1.0, K.pintado(0xcbd5e1)); P.caixa(b.w, 1.0, 0.12, b.x, (a + 1) * hA + 0.25 + 0.5, b.z + b.d / 2, K.pintado(0xe5e7eb)); } P.caixa(b.w + 0.4, 0.4, b.d + 0.4, b.x, b.andares * hA + 0.2, b.z, K.pintado(0xd4d4d8)); P.caixa(3, b.andares * hA + 1, 3, b.x + b.w / 2 + 1.6, (b.andares * hA + 1) / 2, b.z, K.pintado(0x94a3b8)); for (let a = 1; a < b.andares; a++) C.escada(P, K.pintado(0xa8a29e), null, b.x - b.w / 2 - 0.8, b.z + 2, 1.6, 6, (a - 1) * hA + 0.25, a * hA + 0.25, 'z', a % 2 ? -1 : 1, false); P.caixa(1.6, 0.25, 8, b.x - b.w / 2 - 0.8, 0.12, b.z + 2, K.pintado(0xa8a29e)); }   /* [378ª] a escada encosta nas galerias (havia 40 cm de vão) e sai do chão */
      else if (b.tipo === 'cenotafio') { P.caixa(4, 0.5, 4, b.x, 0.25, b.z, K.pintado(0xd6d3d1)); P.cil(0.4, 0.9, 6, b.x, 3.5, b.z, K.pintado(0xe7e5e4), { seg: 4, ry: Math.PI / 4 }); C.piramide(P, K.pintado(0xe7e5e4), b.x, 6.5, b.z, 0.6, 0.7); }
    });
    if (L.lago) { P.cil(L.lago.r, L.lago.r, 0.05, L.lago.x, 0.03, L.lago.z, K.vidro(0x3b82f6, 0.75), { seg: 28 }); P.toro(L.lago.r, 0.15, L.lago.x, 0.05, L.lago.z, K.pintado(0xa8a29e), { rx: Math.PI / 2, seg: 32 }); }
    L.arvores.forEach((a) => { if (a.tipo === 'cipreste') { P.cil(0.12, 0.15, 1.2, a.x, 0.6, a.z, K.madeira(0x5b3a1f), { seg: 6 }); P.cil(0.05, 0.75, 6, a.x, 4.0, a.z, K.planta(0x1f4d2b), { seg: 8 }); } else { P.cil(0.15, 0.2, 2.2, a.x, 1.1, a.z, K.madeira(0x6b4423), { seg: 6 }); P.esfera(1.8, a.x, 3.6, a.z, K.planta(0x3f7f35), { seg: 10, segV: 7 }); } });
    if (L.mastro) { P.cil(0.06, 0.08, 10, L.mastro.x, 5, L.mastro.z, K.metal(0xd1d5db), { seg: 8 }); P.add(new T.PlaneGeometry(1.8, 1.2), K.textura('escolaTex:bandeira', (g, w, h) => { g.fillStyle = '#009c3b'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffdf00'; g.beginPath(); g.moveTo(w * 0.08, h / 2); g.lineTo(w / 2, h * 0.08); g.lineTo(w * 0.92, h / 2); g.lineTo(w / 2, h * 0.92); g.fill(); g.fillStyle = '#002776'; g.beginPath(); g.arc(w / 2, h / 2, h * 0.24, 0, TAU); g.fill(); }, 256, 180, { side: T.DoubleSide }), L.mastro.x + 0.95, 5.3, L.mastro.z, {}); }   /* a meio mastro */
    /* covas abertas (sepulturas ativas) — o que já foi ocupado vira túmulo (obj.cemiterio.tumulos) */
    const tum = ((c.obj.cemiterio || {}).tumulos || []), ocup = new Set(tum.map((x) => x.slot));
    L.ativas.forEach((a, i) => { if (ocup.has(i)) return; if (a.gaveta) { P.caixa(0.86, 0.58, 0.1, a.x, a.y + 0.29, a.z - 0.02, K.pintado(0x111827)); return; } P.caixa(1.0, 0.04, 2.1, a.x, 0.005, a.z, K.pintado(0x1c140d)); P.caixa(1.1, 0.5, 0.8, a.x + 1.0, 0.25, a.z, K.terra()); });
    return L;
  }

  /* ═════════════════════════════ runtime: sepulturas instanciadas, portões, túmulos criados ═════════════════════════════ */
  const RT = new Map();
  function montarVivo(R) {
    const T = R.T, K = OD.kit(R.eng, false), L = R.L, g = new T.Group(); g.name = 'cemiterioGrupo:vivo'; R.g.add(g); R.matsVivo = R.matsVivo || [];
    const porForma = new Map(); L.plots.forEach((p) => { if (!porForma.has(p.forma)) porForma.set(p.forma, []); porForma.get(p.forma).push(p); }); R.inst = []; porForma.forEach((lista, f) => { R.inst.push(...instanciar(T, K, g, f, lista)); });
    /* portões */
    const t = L.t, hd = R.D / 2, gw = t.portao === 'monumental' ? 6 : t.portao === 'correr' ? 7 : 3.4, ferro = K.metal(0x1f2937, 0.45); R.portoes = [];
    const folha = (larg, h, x, sentido) => { const pg = new T.Group(); pg.position.set(x, 0, hd); g.add(pg); const nb = Math.max(3, Math.round(larg / 0.14)); for (let i = 0; i <= nb; i++) { const b = new T.Mesh(new (T.BoxGeometry)(0.025, h, 0.025), ferro); b.position.set(sentido * (i / nb) * larg, h / 2, 0); pg.add(b); } [0.1, h - 0.1, h * 0.5].forEach((y) => { const tr = new T.Mesh(new (T.BoxGeometry)(larg, 0.05, 0.04), ferro); tr.position.set(sentido * larg / 2, y, 0); pg.add(tr); }); if (t.portao === 'monumental') for (let i = 0; i < nb; i += 2) { const p = new T.Mesh(new (T.ConeGeometry)(0.03, 0.12, 4), K.metal(0xd4af37, 0.3)); p.position.set(sentido * (i / nb) * larg, h + 0.06, 0); pg.add(p); } return pg; };
    if (t.portao === 'correr') { const pg = folha(gw, 2.0, -gw / 2, 1); R.portoes.push({ g: pg, tipo: 'corre', larg: gw, x0: -gw / 2 }); }
    else if (t.portao === 'coberto') { const pg = new T.Group(); pg.position.set(-gw / 2, 0, hd); g.add(pg); for (let k = 0; k < 3; k++) { const m = new T.Mesh(new (T.BoxGeometry)(gw, 0.12, 0.05), K.madeira(0x7c5a3a)); m.position.set(gw / 2, 0.3 + k * 0.35, 0); pg.add(m); } R.portoes.push({ g: pg, tipo: 'gira', s: 1 }); }
    else { const h = t.portao === 'monumental' ? 3.6 : 2.0; R.portoes.push({ g: folha(gw / 2, h, -gw / 2, 1), tipo: 'gira', s: 1 }, { g: folha(gw / 2, h, gw / 2, -1), tipo: 'gira', s: -1 }); }
    R.portoes.forEach((p) => { p.k = 0; });
    R.gw = gw; R.vivo = g; montarTumulos(R);
  }
  /** túmulos criados pelas cerimônias: monte de terra + lápide com ID (ou placa da gaveta) */
  function montarTumulos(R) {
    const T = R.T, K = OD.kit(R.eng, false), L = R.L; if (R.gTum) C.descartarGrupo(R.gTum); const g = new T.Group(); g.name = 'cemiterioGrupo:tumulos'; R.vivo.add(g); R.gTum = g;
    ((R.obj.cemiterio || {}).tumulos || []).forEach((tb) => { const a = L.ativas[tb.slot]; if (!a) return; montarTumulo(R, g, K, a, tb, false); });
  }
  function montarTumulo(R, g, K, a, tb, novo) {
    const T = R.T, mt = C.placaMat(T, [[tb.id, 30, '#111827'], [tb.data || '', 20, '#374151']], { w: 256, h: 96, fundo: '#e7e5e4' }); R.matsVivo.push(mt); const out = {};
    if (a.gaveta) { const p = new T.Mesh(new T.PlaneGeometry(0.86, 0.58), mt); p.position.set(a.x, a.y + 0.29, a.z + 0.03); g.add(p); out.lapide = p; return out; }
    const terra = new T.Mesh(new (T.BoxGeometry)(0.95, 0.3, 2.0), K.terra()); terra.position.set(a.x, 0.15, a.z); g.add(terra); out.terra = terra;
    const lg = new T.Group(); lg.position.set(a.x, 0, a.z - 0.95); g.add(lg); const forma = R.tipo === 'cemiterio-militar' ? [0.33, 0.75] : R.tipo === 'cemiterio-parque' ? null : [0.6, 0.9];
    if (forma) { const base = new T.Mesh(new (T.BoxGeometry)(forma[0], forma[1], 0.1), R.tipo === 'cemiterio-militar' ? K.pintado(0xfafaf9) : K.pintado(0x9ca3af)); base.position.y = forma[1] / 2; lg.add(base); const pl = new T.Mesh(new T.PlaneGeometry(forma[0] * 0.9, forma[0] * 0.34), mt); pl.position.set(0, forma[1] * 0.62, 0.052); lg.add(pl); }
    else { const pl = new T.Mesh(new T.PlaneGeometry(0.6, 0.4), mt); pl.rotation.x = -Math.PI / 2; pl.position.set(0, 0.06, 0.95); lg.add(pl); terra.scale.y = 0.15; terra.position.y = 0.02; }
    lg.userData.tumuloId = tb.id; out.lapide = lg; return out;
  }
  function animarPortoes(R, dt) {
    const cm = R.obj.cemiterio || {}, auto = cm.portaoAuto !== false, h = C.horaOuRelogio(), aberto = R.cer ? true : auto ? (h >= 7 && h < 18) : !!cm.portaoAberto;
    R.portoes.forEach((p) => { const alvo = aberto ? 1 : 0; if (p.k !== alvo) p.k += Math.sign(alvo - p.k) * Math.min(Math.abs(alvo - p.k), dt * 0.5); if (p.tipo === 'corre') p.g.position.x = p.x0 - p.larg * p.k; else p.g.rotation.y = p.s * -1.5 * p.k; });
    const fech = R.portoes.some((p) => p.k < 0.9), sig = fech ? 1 : 0; if (sig !== R._sigP) { R._sigP = sig; if (window.Estruturas) Estruturas.extra(R.obj, 'portao', fech ? { paredes: [[-R.gw / 2, R.D / 2, R.gw / 2, R.D / 2, 0, 2.4, 0.3]] } : null); }
  }

  /* ═════════════════════════════ TaskQueue + cerimônia de sepultamento ═════════════════════════════ */
  class TaskQueue {
    constructor() { this.fila = []; this.atual = null; }
    add(nome, inicio, passo) { this.fila.push({ nome, inicio, passo, t: 0 }); return this; }
    get nome() { return this.atual ? this.atual.nome : null; }
    /** dt (s) → true quando a fila acabou */
    passo(dt) { if (!this.atual) { this.atual = this.fila.shift(); if (!this.atual) return true; this.atual.t = 0; (this.historico = this.historico || []).push(this.atual.nome); if (this.atual.inicio) this.atual.inicio(); } const a = this.atual; a.t += dt; if (!a.passo || a.passo(dt, a.t)) this.atual = null; return false; }
    get vazia() { return !this.atual && !this.fila.length; }
  }
  const TW = () => window.TWEEN;
  function tween(obj, para, ms, ease, fim) { const W = TW(); if (W && W.Tween) { new W.Tween(obj).to(para, ms).easing(ease ? ease(W.Easing) : W.Easing.Sinusoidal.InOut).onComplete(() => fim && fim()).start(); return true; } Object.assign(obj, para); if (fim) fim(); return false; }
  class BurialCeremony {
    constructor(R, slot) {
      this.R = R; this.slot = slot; this.alvo = R.L.ativas[slot]; this.q = new TaskQueue(); const T = R.T, K = OD.kit(R.eng, false), g = new T.Group(); g.name = 'cemiterioGrupo:cerimonia'; R.g.add(g); this.g = g;
      /* caixão (com alças) */
      const cx = new T.Group(), mad = K.madeira(0x4a2c17), dour = K.metal(0xd4af37, 0.3); const corpo = new T.Mesh(new (T.BoxGeometry)(0.62, 0.42, 2.0), mad); corpo.position.y = 0.21; cx.add(corpo); const tampa = new T.Mesh(new (T.BoxGeometry)(0.66, 0.08, 2.04), mad); tampa.position.y = 0.46; cx.add(tampa);
      [-1, 1].forEach((s) => [-0.6, 0, 0.6].forEach((z) => { const al = new T.Mesh(new (T.BoxGeometry)(0.04, 0.04, 0.22), dour); al.position.set(s * 0.34, 0.24, z); cx.add(al); })); const cr = new T.Mesh(new (T.BoxGeometry)(0.06, 0.012, 0.4), dour); cr.position.set(0, 0.505, -0.3); cx.add(cr); const cr2 = new T.Mesh(new (T.BoxGeometry)(0.22, 0.012, 0.06), dour); cr2.position.set(0, 0.505, -0.42); cx.add(cr2);
      g.add(cx); this.caixao = cx;
      /* robôs: 6 carregadores (serviço) + presentes + celebrante */
      this.carr = C.multidao(T, g, 6, { papel: 'artista', cor: 0x111827, vel: 0.9 }); this.pres = C.multidao(T, g, 6, { papel: 'artista', cores: [0x1f2937, 0x374151, 0x111827, 0x4b5563], vel: 0.9 }); this.cel = C.multidao(T, g, 1, { papel: 'artista', cor: R.tipo === 'cemiterio-militar' ? 0x14532d : 0xf8fafc, vel: 0.8 });
      if (R.tipo === 'cemiterio-militar') this.guarda = C.multidao(T, g, 3, { papel: 'policia', vel: 0.9 });
      this.montarFila();
    }
    /** posições dos carregadores em volta do caixão (frente = sentido do caminho): direita/esquerda × frente/meio/trás */
    offsets() { return [[-0.45, 0.75], [0.45, 0.75], [-0.45, 0], [0.45, 0], [-0.45, -0.75], [0.45, -0.75]]; }
    colocar(px, pz, dirx, dirz, y) {
      const cx = this.caixao, ang = Math.atan2(dirx, dirz); cx.position.set(px, y, pz); cx.rotation.y = ang; const c = Math.cos(ang), s = Math.sin(ang);
      this.carr.lista.forEach((r, i) => { const [ox, oz] = this.offsets()[i], wx = px + ox * c + oz * s, wz = pz - ox * s + oz * c; r.g.position.set(wx, 0, wz); r.g.rotation.y = Math.atan2(-dirz, dirx); });
    }
    montarFila() {
      const R = this.R, L = R.L, a = this.alvo, via = [L.inicio].concat(L.via).concat([{ x: a.x + (a.gaveta ? 0 : 1.6), z: a.z + (a.gaveta ? 1.6 : 0) }]); let seg = 0, d0 = 0; const vel = 0.85, tam = via.slice(1).map((p, i) => Math.hypot(p.x - via[i].x, p.z - via[i].z)), total = tam.reduce((x, y) => x + y, 0);
      const pos = (s) => { let acc = 0; for (let i = 0; i < tam.length; i++) { if (s <= acc + tam[i] || i === tam.length - 1) { const f = tam[i] ? Math.min(1, (s - acc) / tam[i]) : 1, A = via[i], B = via[i + 1]; return { x: A.x + (B.x - A.x) * f, z: A.z + (B.z - A.z) * f, dx: B.x - A.x, dz: B.z - A.z }; } acc += tam[i]; } return { x: a.x, z: a.z, dx: 0, dz: -1 }; };
      void seg; void d0;
      this.q.add('cortejo', () => { this.fase = 'cortejo'; const p = pos(0); this.colocar(p.x, p.z, p.dx, p.dz, 0.95); this.pres.lista.forEach((r, i) => { r.g.position.set(L.inicio.x - 1 + (i % 3) * 0.8, 0, L.inicio.z + 2 + Math.floor(i / 3) * 0.9); }); this.cel.lista[0].g.position.set(L.inicio.x, 0, L.inicio.z - 1.6); if (this.guarda) this.guarda.lista.forEach((r, i) => r.g.position.set(L.inicio.x + 1.5, 0, L.inicio.z + i)); C.toast('⚰️ Cortejo saindo para a sepultura ' + this.idTumulo() + '.'); },
        (dt, t) => {
          const s = Math.min(total, t * vel), p = pos(s); this.colocar(p.x, p.z, p.dx, p.dz, 0.95 + Math.sin(t * 6) * 0.01);   /* carregadores andam juntos (mesmo passo) */
          this.carr.lista.forEach((r) => { r.H.tocar('andar', 0.2); r.H.mixer.update(dt * 0.9); });
          const atras = pos(Math.max(0, s - 3)); this.pres.lista.forEach((r, i) => { if (!r.alvo || Math.random() < 0.02) this.pres.ir(r, atras.x - 0.8 + (i % 3) * 0.8, atras.z + 0.6 + Math.floor(i / 3) * 0.8); }); const frente = pos(Math.min(total, s + 2.2)); this.cel.ir(this.cel.lista[0], frente.x, frente.z); if (this.guarda) this.guarda.lista.forEach((r, i) => this.guarda.ir(r, atras.x + 1.6, atras.z + i * 0.8));
          this.pres.passo(dt); this.cel.passo(dt); if (this.guarda) this.guarda.passo(dt);
          return s >= total;
        });
      this.q.add('posicionar', () => { this.fase = 'posicionar'; this.carr.lista.forEach((r) => r.H.tocar('parado', 0.3)); const yAlvo = a.gaveta ? a.y + 0.05 : 0.35; tween(this.caixao.position, { x: a.x, z: a.z + (a.gaveta ? 0.9 : 0), y: yAlvo }, 2500, (E) => E.Quadratic.InOut, () => { this.posOk = true; }); if (a.gaveta) this.caixao.rotation.y = 0; else this.caixao.rotation.y = 0;
        const roda = (lista, raio, a0, a1) => lista.forEach((r, i) => { const f = lista.length > 1 ? i / (lista.length - 1) : 0.5, ang = a0 + (a1 - a0) * f, x = a.x + Math.cos(ang) * raio, z = a.z + Math.sin(ang) * raio * 1.4; r.alvo = null; this.carr === lista ? this.carr.ir(r, x, z, null, Math.atan2(-(a.z - z), a.x - x)) : null; });
        roda(this.carr.lista, 2.4, -0.4, 0.4); this.pres.lista.forEach((r, i) => { const ang = Math.PI * 0.6 + i * 0.25, x = a.x + Math.cos(ang) * 2.6, z = a.z + Math.sin(ang) * 2.4 + (a.gaveta ? 2.4 : 0); this.pres.ir(r, x, z, null, Math.atan2(-(a.z - z), a.x - x)); }); this.cel.ir(this.cel.lista[0], a.x, a.z - (a.gaveta ? -2.6 : 1.9), null, a.gaveta ? -Math.PI / 2 : Math.PI / 2); },
        (dt, t) => { this.carr.passo(dt); this.pres.passo(dt); this.cel.passo(dt); if (this.guarda) this.guarda.passo(dt); return (this.posOk && t > 3) || t > 12; });
      this.q.add('despedida', () => { this.fase = 'despedida'; this.fala = false; const texto = R.tipo === 'cemiterio-militar' ? 'Prestamos as honras a quem serviu. Que descanse em paz, com a gratidão de todos nós.' : 'Estamos reunidos para nos despedir com carinho. Guardamos as lembranças e a saudade. Descanse em paz.'; const est = C.falar(texto, { titulo: R.tipo === 'cemiterio-militar' ? 'Capelão' : 'Celebrante', onfim: () => { this.fala = true; } }); this.durFala = est; this.cel.lista[0].H.tocar('acenar', 0.3);
        if (R.tipo === 'cemiterio-militar') { const p = C.mundo(R, a.x, 1.5, a.z); setTimeout(() => C.tocarEm(p, (ctx, d) => C.salva(ctx, d), { cat: 'efeitos', ref: 20 }), 600); setTimeout(() => C.tocarEm(p, (ctx, d) => C.toqueSilencio(ctx, d), { cat: 'efeitos', ref: 25 }), 8500); this.durFala = Math.max(this.durFala, 22); }
        if (R.tipo === 'cemiterio-paroquial') { const b = L.predios[0], p = C.mundo(R, b.x, 6, b.z + b.d / 2); for (let k = 0; k < 6; k++) setTimeout(() => C.tocarEm(p, (ctx, d) => C.sino(ctx, C.reverb(ctx, d, 2.5, 0.5), 196, 0.7, 5) + 1, { cat: 'ambiente', ref: 25 }), k * 4500); } },
        (dt, t) => { this.pres.passo(dt); this.carr.passo(dt); this.cel.passo(dt); if (this.guarda) this.guarda.passo(dt); return t > Math.min(this.durFala + 0.8, 30) || (this.fala && t > 2); });
      this.q.add('descer', () => { this.fase = 'descer'; this.desceu = false; if (a.gaveta) tween(this.caixao.position, { z: a.z - 1.2 }, 4000, (E) => E.Sinusoidal.InOut, () => { this.desceu = true; }); else tween(this.caixao.position, { y: -1.6 }, 6000, (E) => E.Sinusoidal.InOut, () => { this.desceu = true; }); },   /* −Y: para dentro do solo */
        (dt, t) => { this.pres.passo(dt); this.carr.passo(dt); this.cel.passo(dt); return this.desceu || t > 9; });
      this.q.add('fechar', () => {
        this.fase = 'fechar'; this.fechou = false; const tb = this.registrar(), K = OD.kit(R.eng, false); const o = montarTumulo(R, R.gTum, K, a, tb, true); this.novo = o;
        if (o.terra) { const y1 = o.terra.position.y, s1 = o.terra.scale.y; o.terra.scale.y = 0.01; o.terra.position.y = -1.4; tween(o.terra.position, { y: y1 }, 3000, (E) => E.Quadratic.Out); tween(o.terra.scale, { y: s1 }, 3000, (E) => E.Quadratic.Out); }
        if (o.lapide) { o.lapide.scale.set(0.01, 0.01, 0.01); setTimeout(() => tween(o.lapide.scale, { x: 1, y: 1, z: 1 }, 1500, (E) => E.Back ? E.Back.Out : E.Quadratic.Out, () => { this.fechou = true; }), 2600); } else this.fechou = true;
        this.caixao.visible = false; C.toast('🪦 Sepultura fechada: ' + tb.id + '.', 'ok', 3500);
      }, (dt, t) => { this.pres.passo(dt); this.carr.passo(dt); this.cel.passo(dt); return this.fechou || t > 7; });
      this.q.add('saida', () => { this.fase = 'saida'; [this.carr, this.pres, this.cel, this.guarda].forEach((M) => M && M.lista.forEach((r, i) => M.ir(r, L.inicio.x + (i % 3) * 0.7, L.inicio.z + Math.floor(i / 3) * 0.7))); }, (dt, t) => { let fim = true; [this.carr, this.pres, this.cel, this.guarda].forEach((M) => { if (!M) return; M.passo(dt); if (M.lista.some((r) => r.alvo)) fim = false; }); return fim || t > 40; });
    }
    idTumulo() { const a = this.alvo, n = ((this.R.obj.cemiterio || {}).tumulos || []).length + 1; return 'Q' + a.q + '-' + String(a.n).padStart(2, '0') + ' · nº ' + String(n).padStart(4, '0'); }
    /** túmulo indexado com ID dinâmico, gravado no objeto (activeState → IndexedDB em lote) */
    registrar() {
      const R = this.R, cm = R.obj.cemiterio || {}, lista = (cm.tumulos || []).slice(); let data = ''; try { data = window.TimeManager && TimeManager.dataTexto ? TimeManager.dataTexto() + ' · ' + TimeManager.horaTexto() : new Date().toLocaleDateString('pt-BR'); } catch (e) { /* ignora */ }
      const tb = { id: this.idTumulo(), slot: this.slot, data, x: +this.alvo.x.toFixed(2), z: +this.alvo.z.toFixed(2), t: Date.now() }; lista.push(tb); gravar(R, { tumulos: lista }); this.tb = tb; return tb;
    }
    passo(dt) { const fim = this.q.passo(dt); if (fim) this.dispose(); return fim; }
    dispose() { [this.carr, this.pres, this.cel, this.guarda].forEach((M) => M && M.dispose()); if (this.g) { C.descartarGrupo(this.g); this.g = null; } C.legenda(null); if (this.R.cer === this) this.R.cer = null; }
  }
  function gravar(R, patch) { const v = Object.assign({}, R.obj.cemiterio || {}, patch); R.obj.cemiterio = v; try { if (window.Interacao && Interacao.gravarObj) Interacao.gravarObj(R.id, { cemiterio: v }); } catch (e) { /* ignora */ } }
  /** Inicia o sepultamento na próxima sepultura ativa livre. Devolve a cerimônia (ou null, com o motivo em toast). */
  function triggerBurialCeremony(id) {
    const R = RT.get(id); if (!R) { C.toast('Abra o "Ver em 3D" perto do cemitério para a cerimônia.', 'warn'); return null; } if (R.cer) { C.toast('Já há uma cerimônia em andamento.', 'warn'); return R.cer; }
    if (!R.vivo) montarVivo(R); const ocup = new Set(((R.obj.cemiterio || {}).tumulos || []).map((x) => x.slot)), slot = R.L.ativas.findIndex((a, i) => !ocup.has(i));
    if (slot < 0) { C.toast('Todas as sepulturas ativas deste cemitério já foram ocupadas.', 'warn'); return null; }
    R.cer = new BurialCeremony(R, slot); return R.cer;
  }

  /* ═════════════════════════════ quadro ═════════════════════════════ */
  function quadro(dt0, view) {
    if (!RT.size) return; const agora = performance.now(), dt = Math.min(0.25, Math.max(0, (agora - (quadro._t || agora)) / 1000)); quadro._t = agora; const cam = view && view._camera; C.vistoDeLonge(view); const h = C.horaOuRelogio();
    RT.forEach((R, id) => {
      if (!R.g.parent) { descartar(R); RT.delete(id); return; }
      const p = cam ? C.camLocal(R, cam) : null, perto = p && Math.hypot(p.x, p.z) < Math.max(R.W, R.D) + 200;
      if (perto && !R.vivo) montarVivo(R);
      if (R.vivo) { animarPortoes(R, dt); const vis = !R.casca.length || R.casca.some((m) => m.visible); if (R.vivo.visible !== vis) { R.vivo.visible = vis; if (vis) delete R.vivo.userData.vivoCorte; else R.vivo.userData.vivoCorte = true; } }   /* [378ª] corte, não estado da peça */
      /* sepultamentos programados (modo chamados): 10 h e 16 h */
      const cm = R.obj.cemiterio || {}; if (cm.programados) { const q = Math.floor(h * 60); if (R._q != null && q !== R._q && (q === 600 || q === 960) && perto && !R.cer) triggerBurialCeremony(R.id); R._q = q; }
      if (R.cer) R.cer.passo(dt);
    });
  }
  if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro) EnvironmentTimeSystem.porQuadro.push(quadro);
  function descartar(R) { if (R.cer) R.cer.dispose(); if (R.vivo) { C.descartarGrupo(R.vivo, R.matsVivo); R.vivo = null; } (R.pend || []).forEach((m) => { try { if (m.map) m.map.dispose(); m.dispose(); } catch (e) { /* ignora */ } }); if (window.Estruturas) Estruturas.extra(R.obj, 'portao', null); }

  /* ═════════════════════════════ estruturas (colisão) ═════════════════════════════ */
  function estruturas(o) {
    const t = TIPOS[o.tipo], d = OD.REG[o.tipo] && OD.REG[o.tipo].modelos.padrao, W = +o.largura || d.w, D = +o.profundidade || d.d, L = LAY(o.tipo, W, D), hw = W / 2, hd = D / 2, gw = t.portao === 'monumental' ? 6 : t.portao === 'correr' ? 7 : 3.4, mh = t.muroH + (o.tipo === 'cemiterio-parque' ? 0.9 : 0), out = { paredes: [], blocos: [], lajes: [], rampas: [] };
    out.paredes.push([-hw, -hd, hw, -hd, 0, mh, 0.3], [-hw, -hd, -hw, hd, 0, mh, 0.3], [hw, -hd, hw, hd, 0, mh, 0.3], [-hw, hd, -gw / 2, hd, 0, mh, 0.3], [gw / 2, hd, hw, hd, 0, mh, 0.3]);
    L.predios.forEach((b) => { if (b.tipo === 'loculos') { const hA = 3.2; for (let a = 1; a <= b.andares; a++) out.lajes.push({ x: b.x, z: b.z, w: b.w, d: b.d, y: a * hA + 0.25 }); out.blocos.push({ x: b.x, z: b.z - 2, w: b.w, d: b.d - 4, y0: 0, y1: b.andares * hA }); for (let a = 1; a < b.andares; a++) out.rampas.push({ x: b.x - b.w / 2 - 0.8, z: b.z + 2, w: 1.6, d: 6, y0: (a - 1) * hA + 0.25, y1: a * hA + 0.25, eixo: 'z', sobe: a % 2 ? -1 : 1 }); } else out.blocos.push({ x: b.x, z: b.z, w: b.w, d: b.d, y0: 0, y1: b.tipo === 'cenotafio' ? 7 : 5 }); });
    return out;
  }
  if (window.Estruturas) Estruturas.registrar(/^cemiterio-/, estruturas);

  /* ═════════════════════════════ registro e painel ═════════════════════════════ */
  function painel(obj) {
    const t = TIPOS[obj.tipo], cm = obj.cemiterio || {}, R = RT.get(obj.id), tum = cm.tumulos || [], L = R ? R.L : null;
    return '<div class="map-panel-section cemiterioPainel"><div class="map-panel-section-title">🪦 ' + C.esc(t.rot.split(' (')[0]) + '</div><div style="font-size:12px;line-height:1.45;margin-bottom:6px">' + C.esc(t.info) + '</div>'
      + '<div style="font-size:12px">' + (L ? L.plots.length + ' sepulturas · ' : '') + 'sepulturas ativas livres: ' + (L ? L.ativas.length - tum.length : '—') + (R && R.cer ? ' · <b>cerimônia em andamento (' + C.esc(R.cer.fase || '') + ')</b>' : '') + '</div>'
      + (tum.length ? '<div style="font-size:11px;max-height:90px;overflow:auto;margin-top:4px">' + tum.map((x) => '🪦 ' + C.esc(x.id) + (x.data ? ' — ' + C.esc(x.data) : '')).join('<br>') + '</div>' : '')
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px"><button type="button" class="btn btn-primary btn-sm" data-cer>⚰️ Iniciar cerimônia de sepultamento</button><button type="button" class="btn btn-sm" data-port>🚪 Abrir/fechar portão</button></div>'
      + '<label class="map-panel-field" style="margin-top:6px"><input type="checkbox" data-auto' + (cm.portaoAuto !== false ? ' checked' : '') + '> Portão automático (aberto das 7 h às 18 h)</label>'
      + '<label class="map-panel-field"><input type="checkbox" data-prog' + (cm.programados ? ' checked' : '') + '> Sepultamentos programados às 10 h e 16 h (modo chamados)</label></div>';
  }
  function wire(panel, obj) {
    const q = (s) => panel.querySelector('.cemiterioPainel ' + s); if (!q('[data-cer]')) return; const grav = (p) => { const v = Object.assign({}, obj.cemiterio || {}, p); obj.cemiterio = v; if (window.Interacao && Interacao.gravarObj) Interacao.gravarObj(obj.id, { cemiterio: v }); };
    q('[data-cer]').onclick = () => triggerBurialCeremony(obj.id); q('[data-port]').onclick = () => alternarPortao(obj); q('[data-auto]').onchange = (e) => grav({ portaoAuto: e.target.checked }); q('[data-prog]').onchange = (e) => grav({ programados: e.target.checked });
  }
  function alternarPortao(obj) { const cm = obj.cemiterio || {}, v = Object.assign({}, cm, { portaoAuto: false, portaoAberto: !(cm.portaoAuto === false ? cm.portaoAberto : true) }); obj.cemiterio = v; if (window.Interacao && Interacao.gravarObj) Interacao.gravarObj(obj.id, { cemiterio: v }); C.toast(v.portaoAberto ? '🚪 Portão abrindo.' : '🚪 Portão fechando.'); }
  Object.keys(TIPOS).forEach((tipo) => {
    const t = TIPOS[tipo];
    OD.registrar(tipo, { rotulo: t.rot, padrao: 'padrao', naoApoio: true, semEmpilhar: true, painelExtra: painel, wireExtra: wire,
      modelos: { padrao: { rotulo: t.rot + ' — ' + t.W + ' × ' + t.D + ' m', w: t.W, d: t.D, h: tipo === 'cemiterio-vertical' ? 14 : 6,
        build(P, c) { exterior(P, c, tipo); },
        depois(g0, c, malhas) { if (c.wf) return; const ant = RT.get(c.obj.id); if (ant) descartar(ant); RT.set(c.obj.id, { id: c.obj.id, obj: c.obj, tipo, g: g0, eng: c.engine, T: c.T, L: LAY(tipo, c.W, c.D), W: c.W, D: c.D, vivo: null, cer: null, casca: malhas || [], pend: _pend.get(c.obj.id) || [] }); _pend.delete(c.obj.id); } } } });
    C.definirCategoria(tipo);
    C.docs(tipo, { r: t.rot + '. ' + t.info, u: 'Painel: "Iniciar cerimônia de sepultamento" (ou E no cemitério): seis robôs carregam o caixão até a próxima sepultura ativa, há a despedida, o caixão desce, a cova é fechada e a lápide recebe um ID. Os túmulos criados ficam gravados no mapa. Portão automático das 7 h às 18 h ou pela tecla E.', m: 'Licenciamento ambiental de cemitérios: Resolução CONAMA 335/2003 (horizontais e verticais). Pesquisa: assets/pesquisas §50.' });
  });
  function registrarE() { const I = window.Interacao; if (!I || !I.registrar || registrarE.feito) return; registrarE.feito = true; I.registrar({ id: 'cemiterio', prioridade: 13, alvo(m) { if (!m.obj || !/^cemiterio-/.test(m.obj.tipo)) return null; const R = RT.get(m.obj.id); const perto = R && R.vivo && m.dist != null && m.dist < 6; return { rotulo: perto ? 'abrir/fechar o portão' : 'iniciar a cerimônia de sepultamento', executar: () => (perto ? alternarPortao(m.obj) : triggerBurialCeremony(m.obj.id)) }; } }); }
  registrarE(); document.addEventListener('DOMContentLoaded', registrarE); setTimeout(registrarE, 1500);
  window.ODCemiterios = { RT, TIPOS, LAY, TaskQueue, BurialCeremony, triggerBurialCeremony, estruturas, alternarPortao };
  window.triggerBurialCeremony = triggerBurialCeremony;
})();
