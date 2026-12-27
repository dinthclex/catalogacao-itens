/* js/core/UndergroundSewageSystem.js — [176ª rodada, 06/10/2026] ESGOTO SUBTERRÂNEO (window.UndergroundSewageSystem).
 *
 * Pedido ("prompt-IA esgoto.txt"): redes enterradas com declividade real, materiais de mercado e tratamento.
 *   • Catálogo:
 *       - PVC esgoto série normal/reforçada DN 40/50/75/100 (NBR 5688);
 *       - manilhas de concreto DN 300/400/600 (NBR 8890);
 *       - caixa de inspeção 60 × 60, caixa de gordura;
 *       - fossa séptica (NBR 7229), filtro anaeróbio (NBR 13969), biodigestor;
 *       - poço de visita da rede pública.
 *   • Desenho no 3D (painel 🚽 Esgoto): o raio do mouse/mira cai num PLANO enterrado entre −0,60 e −1,50 m.
 *   • applyHydraulicSlope(): gravidade obrigatória.
 *       - DN < 100: 2 %; DN ≥ 100 ou concreto: 1 % (NBR 8160).
 *       - Subir = "Erro: Declividade Inválida para Fluxo por Gravidade".
 *   • Conexões automáticas:
 *       - curvas 45°/90° nas quebras; junção simples/dupla ou tê onde um ramal chega;
 *       - caixa de inspeção em ângulo fechado (> 90°), em mudança de direção de manilha e a cada 15 m de trecho reto.
 *   • Clash: caixas envolventes 3D (fase larga) + distância segmento–segmento (fase fina) contra água fria/quente e eletrodutos.
 *       - O trecho em conflito fica vermelho translúcido, com alerta.
 *   • ASCII: blocos de SUBSOLO (nome com "subsolo"/"esgoto" ou Y negativo).
 *       - Linhas de box-drawing = tubos de PVC; "tc" no meio da linha = tubo de concreto.
 *       - Peças da legenda: f = fossa, fa = filtro, bd = biodigestor, ci = caixa de inspeção, cg = caixa de gordura, rp = rede pública.
 *       - O sentido do fluxo e as cotas saem do grafo (das pontas até o tratamento).
 *   • Grafo hidráulico: peças do banheiro (BathroomSanitarySystem.grafo().pontosDeEsgoto()) → rede → fossa / rede pública.
 *   • Persistência: as COTAS DE FUNDO (invert levels) de cada vértice ficam em obj.esgoto.pontos[i][1] (IndexedDB via DB.saveMap).
 *   • "👁️ Visualizar Subsolo": Tween (window.TWEEN) leva pisos/paredes/móveis a opacidade 0,2 e deixa a rede enterrada opaca.
 *
 * Dados: obj.tipo 'esgoto_tubo' → obj.esgoto = { material:'pvc'|'pvc_reforcado'|'concreto', dn, pontos:[[dx, y, dz]…] (relativos a obj.x/obj.y,
 *   y = cota de fundo em m, negativa = abaixo do piso do andar), conexoes:[{i, tipo}], derivacoes:[{x,y,z,tipo}] };
 *   caixas e tanques: obj.esgoto = { fundo (cota de fundo), profundidade }.
 */
(function () {
  'use strict';
  const IT = () => window.InfraTipos, BSS = () => window.BathroomSanitarySystem;
  const ERRO_DECLIVE = 'Erro: Declividade Inválida para Fluxo por Gravidade';

  // ═════════════════════════════ CATÁLOGO ═════════════════════════════
  const MATERIAIS = {
    pvc: { rotulo: 'PVC esgoto — série normal (NBR 5688)', dns: [40, 50, 75, 100, 150], cor: 0xf0eee6, parede: 0.002 },
    pvc_reforcado: { rotulo: 'PVC esgoto — série reforçada (enterrado sob carga)', dns: [40, 50, 75, 100, 150], cor: 0xe6dfcc, parede: 0.003 },
    concreto: { rotulo: 'Tubo de concreto — manilha ponta e bolsa (NBR 8890)', dns: [300, 400, 600], cor: 0x9b9891, parede: 0.05 },
  };
  /** Diâmetro EXTERNO (m) — PVC: DN ≈ externo (100 → 101,6 mm); concreto: DN interno + 2 paredes. */
  const diamExt = (dn, mat) => mat === 'concreto' ? dn / 1000 + 2 * MATERIAIS.concreto.parede : dn / 1000 * 1.016;
  /** Declividade mínima de gravidade (NBR 8160): 2 % abaixo de DN 100; 1 % em DN ≥ 100 e manilhas de concreto. */
  const declividade = (dn, mat) => (mat === 'concreto' || dn >= 100) ? 0.01 : 0.02;
  const EQ = {
    caixa_inspecao: { rotulo: 'Caixa de inspeção de esgoto (60 × 60 cm, concreto, tampa nivelada)', w: 0.72, d: 0.72, h: 0.9, cor: 0x9fa0a0, raio: 0.36 },
    caixa_gordura: { rotulo: 'Caixa de gordura (Ø 50 cm, tampa nivelada)', w: 0.56, d: 0.56, h: 0.75, cor: 0xa9aaa6, raio: 0.28 },
    fossa_septica: { rotulo: 'Fossa séptica (NBR 7229, Ø 1,50 × 1,80 m, anéis de concreto)', w: 1.6, d: 1.6, h: 2.0, cor: 0x8e8d88, raio: 0.8 },
    filtro_anaerobio: { rotulo: 'Filtro anaeróbio (NBR 13969, Ø 1,50 m, leito de brita)', w: 1.6, d: 1.6, h: 2.0, cor: 0x8a8f96, raio: 0.8 },
    biodigestor: { rotulo: 'Biodigestor de polietileno (≈1.300 L, fundo cônico)', w: 1.2, d: 1.2, h: 2.0, cor: 0x2f5f9e, raio: 0.6 },
    rede_publica: { rotulo: 'Poço de visita da rede pública de esgoto (Ø 1,00 m)', w: 1.1, d: 1.1, h: 1.8, cor: 0x7d7b76, raio: 0.55 },
  };
  const ehEq = (t) => !!EQ[t];
  const ehRede = (t) => t === 'esgoto_tubo' || ehEq(t);
  const TERMINAL = { rede_publica: 4, filtro_anaerobio: 3, biodigestor: 3, fossa_septica: 2 };

  function dadosTubo(o) { const e = Object.assign({ material: 'pvc', dn: 100, pontos: [[0, -0.6, 0]], conexoes: [], derivacoes: [] }, o.esgoto || {}); if (!MATERIAIS[e.material]) e.material = 'pvc'; return e; }
  const alturaPiso = (map) => (map && map.alturaPiso) || 2.8;
  /** Pontos do tubo em coordenadas do mundo do andar (x, y = cota relativa ao piso do andar, z). */
  const pontosMundo = (o) => dadosTubo(o).pontos.map((p) => ({ x: o.x + p[0], y: p[1], z: o.y + p[2] }));

  // ═════════════════════════════ DECLIVIDADE (gravidade) ═════════════════════════════
  /** applyHydraulicSlope(pontos, { dn, material, yInicio }) → { ok, ys, declividade, erro, trecho }.
   *  pontos = [{x, z, y?}]. Física: escoamento livre por gravidade exige que a cota de fundo DESÇA continuamente no sentido do fluxo;
   *  a perda mínima por metro horizontal é a declividade da NBR 8160 (Δy = −i · √(Δx² + Δz²)). Um y informado mais FUNDO que o mínimo é
   *  aceito (degrau/queda); um y mais ALTO que o ponto anterior é contra a gravidade → erro e nada é gravado. */
  function applyHydraulicSlope(pontos, opc) {
    opc = opc || {}; const i = declividade(opc.dn || 100, opc.material || 'pvc'), ys = [];
    if (!pontos || !pontos.length) return { ok: false, ys, declividade: i, erro: 'Sem pontos.' };
    ys.push(opc.yInicio != null ? opc.yInicio : (pontos[0].y != null ? pontos[0].y : -0.6));
    for (let k = 1; k < pontos.length; k++) {
      const d = Math.hypot(pontos[k].x - pontos[k - 1].x, pontos[k].z - pontos[k - 1].z), auto = ys[k - 1] - i * d, dado = pontos[k].y;
      if (dado != null && opc.respeitarY !== false) {
        if (dado > ys[k - 1] + 1e-6) return { ok: false, ys, declividade: i, erro: ERRO_DECLIVE, trecho: k };
        ys.push(Math.min(auto, dado));
      } else ys.push(auto);
    }
    return { ok: true, ys: ys.map((y) => Math.round(y * 10000) / 10000), declividade: i };
  }
  /** Confere um tubo gravado (cotas de fundo): devolve o 1º trecho que sobe ou que tem declividade abaixo da mínima. */
  function conferirTubo(o) {
    const e = dadosTubo(o), P = e.pontos, i = declividade(e.dn, e.material), out = [];
    for (let k = 1; k < P.length; k++) {
      const d = Math.hypot(P[k][0] - P[k - 1][0], P[k][2] - P[k - 1][2]), dy = P[k - 1][1] - P[k][1];
      if (dy < -1e-6) out.push({ k, tipo: 'sobe', msg: ERRO_DECLIVE + ' (trecho ' + k + ')' });
      else if (d > 0.05 && dy / d < i - 0.0005) out.push({ k, tipo: 'fraca', msg: 'Trecho ' + k + ': declividade ' + (dy / d * 100).toFixed(2).replace('.', ',') + ' % (mínimo ' + i * 100 + ' %)' });
    }
    return out;
  }

  // ═════════════════════════════ CONEXÕES AUTOMÁTICAS ═════════════════════════════
  /* Em cada quebra da polilinha: deflexão ≤ 5° = luva; ≤ 50° = curva 45°; ≤ 95° = curva 90° longa; mais fechado = CAIXA DE INSPEÇÃO
   * (a NBR 8160 não aceita mudança de direção > 90° sem inspeção). Manilha de concreto não curva: qualquer deflexão > 10° vira caixa.
   * Trecho reto > 15 m (pedido do usuário; a NBR permite até 25 m) ganha caixa(s) intermediária(s). */
  function dividirTrechosLongos(pts, max) {
    const out = [pts[0]];
    for (let k = 1; k < pts.length; k++) {
      const a = out[out.length - 1], b = pts[k], d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / max - 1e-9);
      for (let j = 1; j < n; j++) out.push({ x: a.x + (b.x - a.x) * j / n, z: a.z + (b.z - a.z) * j / n, caixa: true });
      out.push(b);
    }
    return out;
  }
  function classificarVertices(P, material) {
    const con = [];
    for (let k = 1; k < P.length - 1; k++) {
      const ax = P[k][0] - P[k - 1][0], az = P[k][2] - P[k - 1][2], bx = P[k + 1][0] - P[k][0], bz = P[k + 1][2] - P[k][2];
      const la = Math.hypot(ax, az), lb = Math.hypot(bx, bz); if (la < 1e-6 || lb < 1e-6) { con.push({ i: k, tipo: 'queda' }); continue; }
      const def = Math.acos(Math.max(-1, Math.min(1, (ax * bx + az * bz) / (la * lb)))) * 180 / Math.PI;
      let tipo = def <= 5 ? 'luva' : def <= 50 ? 'curva45' : def <= 95 ? 'curva90' : 'caixa';
      if (material === 'concreto' && def > 10) tipo = 'caixa';
      con.push({ i: k, tipo, deflexao: Math.round(def) });
    }
    return con;
  }

  /** [179ª] Conexão em cada vértice em 3D (inclusive a descida vertical do ramal): { tipo, T (recorte da tangente), deflexao }.
   *  PVC: DN ≥ 75 na horizontal → CURVA LONGA (raio ≈ 2·DN, a NBR 8160 recomenda raio longo nos subcoletores); ramais DN 40/50 e descidas
   *  verticais → JOELHO (raio curto ≈ 0,6·DN). 45° ou 90° conforme a deflexão; > 95° ou quebra de manilha → caixa de inspeção (sem peça). */
  function verticesConexao(P, e) {
    const out = []; const D = diamExt(e.dn, e.material);
    for (let k = 1; k < P.length - 1; k++) {
      const a = [P[k].x - P[k - 1].x, P[k].y - P[k - 1].y, P[k].z - P[k - 1].z], b = [P[k + 1].x - P[k].x, P[k + 1].y - P[k].y, P[k + 1].z - P[k].z];
      const la = Math.hypot(...a), lb = Math.hypot(...b); if (la < 1e-6 || lb < 1e-6) continue;
      const th = Math.acos(Math.max(-1, Math.min(1, (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (la * lb)))), deg = th * 180 / Math.PI; if (deg <= 5) continue;
      const vertical = Math.abs(a[1] / la) > 0.5 || Math.abs(b[1] / lb) > 0.5;
      if (e.material === 'concreto' ? deg > 10 : deg > 95) { out[k] = { tipo: 'caixa', T: 0, deflexao: Math.round(deg) }; continue; }
      const longa = !vertical && e.dn >= 75, a45 = deg <= 50, tipo = (longa ? 'curva' : 'joelho') + (a45 ? '45' : '90') + (longa ? 'longa' : '');
      const R = longa ? 2 * D : 0.6 * D, T2 = Math.min(R * Math.tan(th / 2), 0.45 * Math.min(la, lb));
      out[k] = { tipo, T: T2, deflexao: Math.round(deg) };
    }
    return out;
  }
  const NOME_PECA = { joelho45: 'Joelho 45°', joelho90: 'Joelho 90°', curva45longa: 'Curva 45° longa', curva90longa: 'Curva 90° longa', juncao: 'Junção simples 45°', juncao_dupla: 'Junção dupla 45°', te: 'Tê sanitário' };
  /** [179ª] Lista de peças (orçamento/compra) de um trecho: barras, conexões, anéis de borracha. */
  function listaPecas(o, map) {
    const e = dadosTubo(o), P = pontosMundo(o), L = comprimento(o), conc = e.material === 'concreto', itens = {}, add = (k, n) => { itens[k] = (itens[k] || 0) + (n || 1); };
    const barra = conc ? 1 : 6, nb = Math.max(1, Math.ceil(L / barra - 0.02)); add((conc ? 'Tubo de concreto ponta e bolsa DN ' + e.dn + ' (1 m)' : 'Tubo PVC esgoto ' + (e.material === 'pvc_reforcado' ? 'reforçado' : 'série normal') + ' DN ' + e.dn + ' (barra 6 m)'), nb);
    let juntas = nb - 1;
    verticesConexao(P, e).forEach((v) => { if (!v || v.tipo === 'caixa') return; add(NOME_PECA[v.tipo] + ' DN ' + e.dn); juntas += 2; });
    (e.derivacoes || []).forEach((d) => { const dnR = Math.min(...(d.ramais || [{ dn: e.dn }]).map((x) => x.dn || e.dn)); add((NOME_PECA[d.tipo] || 'Junção simples 45°') + ' ' + e.dn + (dnR < e.dn ? ' × ' + dnR : ' × ' + e.dn)); juntas += 2 + (d.ramais ? d.ramais.length : 1); });
    if (e.de && e.de.peca) juntas += 1;
    if (!conc) add('Anel de borracha (junta elástica) DN ' + e.dn, Math.max(0, juntas)); else add('Anel de borracha para manilha DN ' + e.dn, Math.max(0, nb - 1));
    return itens;
  }

  // ═════════════════════════════ CONFLITOS (clash detection) ═════════════════════════════
  /** Menor distância entre os segmentos 3D p1–q1 e p2–q2 (algoritmo clássico de Ericson, "Real-Time Collision Detection" 5.1.9). */
  function distSegSeg(p1, q1, p2, q2) {
    const d1 = [q1[0] - p1[0], q1[1] - p1[1], q1[2] - p1[2]], d2 = [q2[0] - p2[0], q2[1] - p2[1], q2[2] - p2[2]], r = [p1[0] - p2[0], p1[1] - p2[1], p1[2] - p2[2]];
    const dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2], a = dot(d1, d1), e = dot(d2, d2), f = dot(d2, r);
    let s, t; const EPS = 1e-9;
    if (a <= EPS && e <= EPS) { s = t = 0; }
    else if (a <= EPS) { s = 0; t = Math.max(0, Math.min(1, f / e)); }
    else { const c = dot(d1, r); if (e <= EPS) { t = 0; s = Math.max(0, Math.min(1, -c / a)); } else { const b = dot(d1, d2), den = a * e - b * b; s = den !== 0 ? Math.max(0, Math.min(1, (b * f - c * e) / den)) : 0; t = (b * s + f) / e; if (t < 0) { t = 0; s = Math.max(0, Math.min(1, -c / a)); } else if (t > 1) { t = 1; s = Math.max(0, Math.min(1, (b - c) / a)); } } }
    const c1 = [p1[0] + d1[0] * s, p1[1] + d1[1] * s, p1[2] + d1[2] * s], c2 = [p2[0] + d2[0] * t, p2[1] + d2[1] * t, p2[2] + d2[2] * t];
    return Math.hypot(c1[0] - c2[0], c1[1] - c2[1], c1[2] - c2[2]);
  }
  /** Tubulações de água (fria/quente) e eletrodutos do projeto (149ª) como segmentos com raio, no referencial do andar. */
  function redesAlheias(map, piso) {
    const CT = window.CableTraySystem, CAT = window.CTCatalog, H = alturaPiso(map), out = [];
    if (!CT || !CT.pontosMundo) return out;
    (map.objects || []).forEach((o) => {
      if (!/^ct-(ed|af|aq)-rota$/.test(o.tipo || '') || (o.piso || 0) !== piso) return;
      let r = 0.0125; try { r = CAT.resolver(CT.cfgDe(o)).W / 2; } catch (e) { /* raio padrão */ }
      const P = CT.pontosMundo(o), rot = /-ed-/.test(o.tipo) ? 'eletroduto (cabos)' : /-aq-/.test(o.tipo) ? 'água quente' : 'água fria';
      for (let k = 0; k < P.length - 1; k++) out.push({ id: o.id, rot, r, a: [P[k].x, P[k].y, P[k].z], b: [P[k + 1].x, P[k + 1].y, P[k + 1].z] });
    });
    return out;
  }
  /** Conflitos de um tubo de esgoto: [{ k (trecho), com: rótulo, id, dist }]. AABB primeiro, distância exata depois. */
  function clashes(map, o) {
    const P = pontosMundo(o), e = dadosTubo(o), r = diamExt(e.dn, e.material) / 2, alheias = redesAlheias(map, o.piso || 0), out = [];
    for (let k = 0; k < P.length - 1; k++) {
      const a = [P[k].x, P[k].y, P[k].z], b = [P[k + 1].x, P[k + 1].y, P[k + 1].z];
      const min = [0, 1, 2].map((i) => Math.min(a[i], b[i]) - r), max = [0, 1, 2].map((i) => Math.max(a[i], b[i]) + r);
      alheias.forEach((s) => {
        const smin = [0, 1, 2].map((i) => Math.min(s.a[i], s.b[i]) - s.r), smax = [0, 1, 2].map((i) => Math.max(s.a[i], s.b[i]) + s.r);
        if ([0, 1, 2].some((i) => smin[i] > max[i] || smax[i] < min[i])) return;   /* caixas envolventes não se tocam */
        const d = distSegSeg(a, b, s.a, s.b); if (d < r + s.r) out.push({ k, com: s.rot, id: s.id, dist: d });
      });
    }
    return out;
  }

  // ═════════════════════════════ MALHAS ═════════════════════════════
  const _avisados = {};
  /* [378ª] num prédio inteiro, cada tubo em conflito abria o seu aviso: oito seguidos ao entrar no 3D da torre do projeto, um por cima do outro. Os que aparecem
     juntos (0,9 s) viram um aviso só, com a quantidade e com o que eles cruzam. */
  let _filaConf = null;
  function avisarConflito(nome, com) {
    if (_filaConf) { _filaConf.n++; com.forEach((c) => _filaConf.com.add(c)); return; } const f = _filaConf = { n: 1, nome, com: new Set(com) };
    setTimeout(() => { _filaConf = null; if (!window.InfraUI) return; const x = [...f.com].join(', '); InfraUI.toast(f.n === 1 ? '⚠️ Conflito de engenharia: esgoto "' + f.nome + '" cruza ' + x + ' (trecho em vermelho).' : '⚠️ Conflito de engenharia: ' + f.n + ' tubos de esgoto cruzam ' + x + ' (trechos em vermelho). A lista está no painel do esgoto.', 'error', f.n === 1 ? 4500 : 6500); }, 900);
  }
  function cilindroEntre(T, a, b, r, mat, seg) {
    const v = new T.Vector3(b.x - a.x, b.y - a.y, b.z - a.z), L = v.length(); if (L < 1e-5) return null;
    const m = new T.Mesh(new T.CylinderGeometry(r, r, L, seg || 14, 1, false), mat);
    m.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize()); return m;
  }
  /** [378ª] vala de infiltração: camada de brita debaixo do tubo (0,50 m de largura, 0,30 m de altura) e duas fileiras de furos de 10 mm a cada 15 cm, numa malha só */
  function valaInfiltra(T, g, P, r, e, matW) {
    const pos = [], brita = matW || new T.MeshStandardMaterial({ color: 0x8d8a83, roughness: 1 }), furo = matW || new T.MeshBasicMaterial({ color: 0x2a2623, side: T.DoubleSide });
    for (let k = 0; k < P.length - 1; k++) {
      const a = P[k], b = P[k + 1], dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz); if (L < 0.4) continue; const ux = dx / L, uz = dz / L, inc = (b.y - a.y) / L;
      const m = new T.Mesh(new T.BoxGeometry(L, 0.3, 0.5), brita); m.position.set((a.x + b.x) / 2, (a.y + b.y) / 2 - 0.15, (a.z + b.z) / 2); m.rotation.order = 'YXZ'; m.rotation.y = -Math.atan2(uz, ux); m.rotation.z = Math.atan(inc); m.userData.parte = 'brita'; g.add(m);
      for (let s = 0.15; s < L - 0.1; s += 0.15) [-1, 1].forEach((l) => { const t = 0.75, R = r * 1.006, n = [-uz * l * Math.cos(t), Math.sin(t), ux * l * Math.cos(t)], c = [a.x + ux * s + n[0] * R, a.y + inc * s + n[1] * R, a.z + uz * s + n[2] * R], h = 0.005, v = [n[1] * uz - n[2] * 0, n[2] * ux - n[0] * uz, 0 - n[1] * ux]; const q = (i, j) => pos.push(c[0] + ux * h * i + v[0] * h * j, c[1] + v[1] * h * j, c[2] + uz * h * i + v[2] * h * j); q(-1, -1); q(1, -1); q(1, 1); q(-1, -1); q(1, 1); q(-1, 1); });
    }
    if (!pos.length) return; const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); G.computeVertexNormals(); const f = new T.Mesh(G, furo); f.userData.parte = 'furos'; g.add(f);
  }
  function construirTubo(engine, obj, baseY, wf, cw) {
    const T = engine.THREE, e = dadosTubo(obj), g = new T.Group(), map = engine.mapData;
    g.position.set(obj.x, baseY - (+obj.elevacao || 0), obj.y); g.userData.subsolo = true; g.userData.infraTipo = obj.tipo; engine._group.add(g);
    const r = diamExt(e.dn, e.material) / 2, cor = MATERIAIS[e.material].cor, P = e.pontos.map((p) => ({ x: p[0], y: p[1] + r, z: p[2] }));   /* y gravado = cota de FUNDO (geratriz inferior interna ≈ externa) → eixo = fundo + raio */
    const mat = wf ? new T.MeshBasicMaterial({ color: cw, wireframe: true }) : new T.MeshStandardMaterial({ color: cor, roughness: e.material === 'concreto' ? 0.95 : 0.55, metalness: 0 });
    const matErro = wf ? mat : new T.MeshStandardMaterial({ color: 0xef4444, roughness: 0.5, transparent: true, opacity: 0.55, depthWrite: false });
    const cl = map ? clashes(map, obj) : [], erroK = new Set(cl.map((c) => c.k)); obj._clash = cl;
    const ruins = conferirTubo(obj); obj._declive = ruins;
    // [179ª] CONEXÕES DE VERDADE (pedido: "as tubulações de esgoto devem ter conexões"). Vértices → joelho/curva com as duas bolsas;
    // o tubo é recortado pelo comprimento da tangente T = R·tan(θ/2) de cada curva (o tubo entra na bolsa, não atravessa a peça).
    const VE = verticesConexao(P, e), vec = (a, b) => { const v = { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z }, L = Math.hypot(v.x, v.y, v.z) || 1; return { x: v.x / L, y: v.y / L, z: v.z / L, L }; };
    const mais = (p, u, t) => ({ x: p.x + u.x * t, y: p.y + u.y * t, z: p.z + u.z * t });
    const matAnel = wf ? mat : new T.MeshStandardMaterial({ color: 0x18191b, roughness: 0.8 });
    const bolsa = (ponto, u, sentido, rr, parte) => {   /* bolsa = luva de encaixe (ponta e bolsa) + anel de borracha da junta elástica na boca */
      const comp = Math.max(0.035, rr * 1.5), fim = mais(ponto, u, sentido * comp), b = cilindroEntre(T, ponto, fim, rr * 1.17, mat, 16); if (b) { b.userData.parte = parte || 'bolsa'; g.add(b); }
      if (!wf) { const an = cilindroEntre(T, mais(fim, u, -sentido * 0.004), fim, rr * 1.03, matAnel, 16); if (an) { an.userData.parte = 'anel'; g.add(an); } }
    };
    for (let k = 0; k < P.length - 1; k++) {
      const u = vec(P[k], P[k + 1]), t0 = VE[k] ? VE[k].T : 0, t1 = VE[k + 1] ? VE[k + 1].T : 0, a = mais(P[k], u, t0), b = mais(P[k + 1], u, -t1);
      const m = cilindroEntre(T, a, b, r, erroK.has(k) ? matErro : mat, e.dn >= 300 ? 20 : 14); if (!m) continue; m.userData.parte = erroK.has(k) ? 'conflito' : 'tubo'; m.userData.trecho = k; m.castShadow = false; g.add(m);
      // emendas das barras (PVC de 6 m; manilha de 1 m): bolsa da barra seguinte com o anel de borracha
      const L = Math.max(0, u.L - t0 - t1), passo = e.material === 'concreto' ? 1 : 6;
      for (let s2 = passo; s2 < L - 0.05; s2 += passo) bolsa(mais(a, u, s2), u, -1, r, 'emenda');
    }
    VE.forEach((v, k) => {
      if (!v || v.tipo === 'caixa') return;
      const u1 = vec(P[k - 1], P[k]), u2 = vec(P[k], P[k + 1]), a = mais(P[k], u1, -v.T), b = mais(P[k], u2, v.T);
      const curva = new T.QuadraticBezierCurve3(new T.Vector3(a.x, a.y, a.z), new T.Vector3(P[k].x, P[k].y, P[k].z), new T.Vector3(b.x, b.y, b.z));
      const corpo = new T.Mesh(new T.TubeGeometry(curva, 12, r * 1.06, 14, false), mat); corpo.userData.parte = v.tipo; corpo.userData.conexao = { tipo: v.tipo, dn: e.dn }; g.add(corpo);
      bolsa(a, u1, -1, r, v.tipo); bolsa(b, u2, 1, r, v.tipo);
    });
    // junções e tês onde outros ramais chegam neste coletor: corpo reto com bolsas + derivação na direção de quem chega (com redução se o DN for menor)
    (e.derivacoes || []).forEach((d) => {
      const c = { x: d.x - obj.x, y: d.y + r, z: d.z - obj.y }; let kk = 0, best = Infinity;
      for (let k = 0; k < P.length - 1; k++) { const dd = distSegSeg([c.x, c.y, c.z], [c.x, c.y, c.z], [P[k].x, P[k].y, P[k].z], [P[k + 1].x, P[k + 1].y, P[k + 1].z]); if (dd < best) { best = dd; kk = k; } }
      if (P.length < 2) return; const um = vec(P[kk], P[kk + 1]), meio = e.dn / 1000 * 1.25, a = mais(c, um, -meio), b = mais(c, um, meio);
      const corpo = cilindroEntre(T, a, b, r * 1.08, mat, 16); if (corpo) { corpo.userData.parte = d.tipo || 'juncao'; corpo.userData.conexao = { tipo: d.tipo || 'juncao', dn: e.dn }; g.add(corpo); }
      bolsa(a, um, -1, r, d.tipo); bolsa(b, um, 1, r, d.tipo);
      (d.ramais || [{ x: d.x - um.x * 0.5 + um.z * 0.5, z: d.z - um.z * 0.5 - um.x * 0.5, dn: e.dn }]).forEach((rm) => {
        const ub = vec({ x: c.x, y: 0, z: c.z }, { x: rm.x - obj.x, y: 0, z: rm.z - obj.y }), rb = Math.min(r, diamExt(rm.dn || e.dn, 'pvc') / 2), comp = e.dn / 1000 * 1.1 + rb, fim = mais(c, ub, comp);
        const st = cilindroEntre(T, c, fim, rb * 1.08, mat, 14); if (st) { st.userData.parte = (d.tipo || 'juncao') + '-derivacao'; g.add(st); } bolsa(fim, ub, 1, rb, d.tipo);
      });
    });
    if (e.infiltra) valaInfiltra(T, g, P, r, e, wf ? mat : null);
    if (!wf && cl.length) { const k = obj.id + cl.length; if (!_avisados[k]) { _avisados[k] = true; avisarConflito(obj.nome || obj.id, cl.map((c) => c.com)); } }
    if (!wf && ruins.some((x) => x.tipo === 'sobe')) { const k = obj.id + 'sobe'; if (!_avisados[k]) { _avisados[k] = true; if (window.InfraUI) InfraUI.toast('⛔ ' + ERRO_DECLIVE + ' — "' + (obj.nome || obj.id) + '".', 'error', 4500); } }
    // pick: caixa envolvente
    const xs = P.map((p) => p.x), ys = P.map((p) => p.y), zs = P.map((p) => p.z), c = { x: obj.x + (Math.min(...xs) + Math.max(...xs)) / 2, y: g.position.y + (Math.min(...ys) + Math.max(...ys)) / 2, z: obj.y + (Math.min(...zs) + Math.max(...zs)) / 2 };
    const half = { x: (Math.max(...xs) - Math.min(...xs)) / 2 + r, y: (Math.max(...ys) - Math.min(...ys)) / 2 + r, z: (Math.max(...zs) - Math.min(...zs)) / 2 + r };
    const pk = { id: obj.id, type: 'object', pos: c, center: c, radius: Math.max(half.x, half.z, 0.2), ref: obj, obb: { half, rotY: 0, shape: 'box', segments: 14 } };
    engine.pickables.push(pk); g.traverse((m) => { if (m.isMesh) { m.userData.pick = pk; engine._pickMeshes.push(m); } });
    return g;
  }
  function construirEq(engine, obj, baseY, wf, cw) {
    const I = IT(), T = engine.THREE, c = EQ[obj.tipo], g = I.grupo(engine, obj, baseY - (+obj.elevacao || 0)); g.userData.subsolo = true;
    const std = (cor, r, ex) => wf ? new T.MeshBasicMaterial({ color: cw, wireframe: true }) : new T.MeshStandardMaterial(Object.assign({ color: cor, roughness: r == null ? 0.9 : r, metalness: 0 }, ex || {}));
    const add = (geo, mat, x, y, z, parte) => { const m = new T.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); if (parte) m.userData.parte = parte; g.add(m); return m; };
    const e = obj.esgoto || {}, fundo = e.fundo != null ? e.fundo : -0.8;
    const conc = std(c.cor), tampa = std(0x7a7c7e, 0.8), ferro = std(0x2c2e31, 0.6, { metalness: 0.4 });
    if (obj.tipo === 'caixa_inspecao' || obj.tipo === 'caixa_gordura') {
      const prof = Math.max(0.4, -fundo + 0.1), redonda = obj.tipo === 'caixa_gordura';
      if (redonda) { const p = add(new T.CylinderGeometry(0.28, 0.28, prof, 24, 1, true), conc, 0, -prof / 2, 0, 'parede'); p.material.side = T.DoubleSide; add(new T.CircleGeometry(0.28, 24), conc, 0, -prof, 0).rotation.x = -Math.PI / 2; add(new T.CylinderGeometry(0.29, 0.29, 0.04, 24), tampa, 0, -0.01, 0, 'tampa'); }
      else {
        const W = 0.6, t = 0.06; [[0, -(W + t) / 2, W + 2 * t, t], [0, (W + t) / 2, W + 2 * t, t], [-(W + t) / 2, 0, t, W], [(W + t) / 2, 0, t, W]].forEach(([x, z, w, d]) => add(new T.BoxGeometry(w, prof, d), conc, x, -prof / 2, z, 'parede'));
        add(new T.BoxGeometry(W, 0.05, W), conc, 0, -prof - 0.025, 0); add(new T.BoxGeometry(W + 2 * t, 0.05, W + 2 * t), tampa, 0, -0.02, 0, 'tampa');
        [-0.2, 0.2].forEach((x) => add(new T.TorusGeometry(0.03, 0.006, 6, 12), ferro, x, 0.006, 0, 'tampa').rotation.x = Math.PI / 2);   /* [378ª] as alças vão junto com a tampa quando ela abre */
      }
    } else {
      const R = obj.tipo === 'biodigestor' ? 0.57 : obj.tipo === 'rede_publica' ? 0.5 : 0.75, Hc = obj.tipo === 'biodigestor' ? 1.5 : obj.tipo === 'rede_publica' ? 1.6 : 1.8, topo = -0.05;
      const corpo = add(new T.CylinderGeometry(R, R, Hc, 28, 1, true), obj.tipo === 'biodigestor' ? std(c.cor, 0.5) : conc, 0, topo - Hc / 2, 0, 'corpo'); corpo.material.side = T.DoubleSide;
      if (obj.tipo !== 'biodigestor') for (let a = 1; a < Hc / 0.5; a++) add(new T.TorusGeometry(R + 0.005, 0.012, 6, 28), std(0x6d6c68), 0, topo - a * 0.5, 0).rotation.x = Math.PI / 2;   /* juntas dos anéis de concreto */
      if (obj.tipo === 'biodigestor') { add(new T.ConeGeometry(R, 0.45, 28, 1, true), std(c.cor, 0.5), 0, topo - Hc - 0.225, 0).rotation.x = Math.PI; add(new T.CylinderGeometry(0.22, 0.22, 0.25, 20), std(c.cor, 0.5), 0, topo + 0.08, 0); add(new T.CylinderGeometry(0.24, 0.24, 0.04, 20), std(0x1d3557, 0.5), 0, topo + 0.21, 0, 'tampa'); }
      else {
        add(new T.CircleGeometry(R, 28), conc, 0, topo - Hc, 0).rotation.x = -Math.PI / 2;
        add(new T.CylinderGeometry(R + 0.05, R + 0.05, 0.1, 28), conc, 0, topo, 0, 'laje');
        add(new T.CylinderGeometry(0.31, 0.31, 0.03, 24), obj.tipo === 'rede_publica' ? ferro : tampa, 0, topo + 0.065, 0, 'tampa');
        if (obj.tipo === 'filtro_anaerobio') add(new T.CylinderGeometry(R - 0.02, R - 0.02, 0.6, 28), std(0x6f6f6a, 1), 0, topo - Hc + 0.65, 0, 'brita');   /* leito filtrante */
        if (obj.tipo === 'fossa_septica' && !(window.Agua378 && Agua378.cfg().ativo !== false)) add(new T.CircleGeometry(R - 0.01, 28), std(0x5d4a2e, 0.3), 0, fundo - 0.05, 0).rotation.x = -Math.PI / 2;   /* lâmina líquida na cota de saída */
      }
    }
    // pick + registro
    I.pick(engine, obj, g, c.w, c.h, c.d, baseY - c.h / 2 + 0.1);
    return g;
  }

  // ═════════════════════════════ GRAFO HIDRÁULICO ═════════════════════════════
  /** Sentido do fluxo = ordem dos pontos de cada tubo (montante → jusante). Liga: peça → início de tubo (≤ 0,9 m), fim de tubo → equipamento
   *  (dentro do raio + 0,3 m) ou → outro tubo (ponto/segmento ≤ 0,35 m), saída de equipamento → início de tubo. Percorre cada peça até um
   *  terminal (rede pública ou tratamento). */
  function grafo(map) {
    map = map || IT().mapaAtivo(); const tubos = (map.objects || []).filter((o) => o.tipo === 'esgoto_tubo'), eqs = (map.objects || []).filter((o) => ehEq(o.tipo));
    const pecas = BSS() ? BSS().grafo(map).pontosDeEsgoto().filter((p) => p.tipo !== 'ralo_sifonado' || true) : [];
    const ini = (t) => pontosMundo(t)[0], fim = (t) => { const P = pontosMundo(t); return P[P.length - 1]; };
    const distSeg = (p, a, b) => { const dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz; const t = L2 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / L2)) : 0; return Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t); };
    const jusante = (t) => {   /* o que recebe o fim do tubo t */
      const f = fim(t), eq = eqs.filter((q) => (q.piso || 0) === (t.piso || 0) && f.y <= (+q.elevacao || 0) + 0.5 /* [340ª] um tubo que termina lá em cima (sob a laje de um andar) não entra numa caixa enterrada só por estar por cima dela na planta */ && Math.hypot(q.x - f.x, q.y - f.z) <= EQ[q.tipo].raio + 0.3).sort((a, b) => (Math.hypot(a.x - f.x, a.y - f.z) - EQ[a.tipo].raio) - (Math.hypot(b.x - f.x, b.y - f.z) - EQ[b.tipo].raio))[0]; if (eq) return { eq };   /* o mais perto da borda */
      /* [340ª] "resolva para que haja ligação em todos os andares": com tubos em várias alturas na mesma planta (um banheiro em cima do outro), o tubo que recebe é o que passa mais perto NA ALTURA do fim deste (antes: o primeiro achado na planta). Um fim que chega no meio de um trecho vertical (tubo de queda) liga nele. */
      let melhor340 = null;
      for (const u of tubos) { if (u === t || (u.piso || 0) !== (t.piso || 0)) continue; const P = pontosMundo(u); const ult = P[P.length - 1]; if (Math.hypot(f.x - ult.x, f.z - ult.z) < 0.05 && Math.abs(f.y - ult.y) < 0.5) continue;   /* outro ramal chegando no MESMO nó: não é jusante */
        for (let k = 0; k < P.length - 1; k++) { const dPl = distSeg(f, P[k], P[k + 1]); if (dPl > 0.35) continue;
          const a = P[k], b = P[k + 1], dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz, tt = L2 > 1e-9 ? Math.max(0, Math.min(1, ((f.x - a.x) * dx + (f.z - a.z) * dz) / L2)) : null;
          const dy = tt == null ? (f.y > Math.max(a.y, b.y) ? f.y - Math.max(a.y, b.y) : f.y < Math.min(a.y, b.y) ? Math.min(a.y, b.y) - f.y + 1000 : 0) : (() => { const ys = a.y + (b.y - a.y) * tt; return ys <= f.y + 0.3 ? Math.abs(f.y - ys) : (ys - f.y) + 1000; })();   /* receber de baixo para cima custa caro (gravidade) */
          const custo = dy + dPl;   /* perto na altura E na planta: o coletor em que o ramal encosta ganha do ramal vizinho que termina ali perto */
          if (!melhor340 || custo < melhor340.dy) melhor340 = { u, dy: custo };
        } }
      if (melhor340) return { tubo: melhor340.u };
      return null;
    };
    const saidas = (q) => tubos.filter((t) => (t.piso || 0) === (q.piso || 0) && Math.hypot(ini(t).x - q.x, ini(t).z - q.y) <= EQ[q.tipo].raio + 0.3);
    const percorrer = (t) => { const cam = [t.id], vistos = new Set([t.id]); let atual = t, comp = 0;
      for (let n = 0; n < 200; n++) {
        const P = pontosMundo(atual); for (let k = 1; k < P.length; k++) comp += Math.hypot(P[k].x - P[k - 1].x, P[k].z - P[k - 1].z);
        const j = jusante(atual); if (!j && dadosTubo(atual).infiltra) return { ok: true, caminho: cam, terminal: 'infiltra', comprimento: comp };   /* [378ª] vala de infiltração: a água volta para o solo pelos furos do tubo */ if (!j) return { ok: false, caminho: cam, motivo: 'tubo "' + (atual.nome || atual.id) + '" termina solto', comprimento: comp };
        if (j.tubo) { if (vistos.has(j.tubo.id)) return { ok: false, caminho: cam, motivo: 'laço na rede' }; vistos.add(j.tubo.id); cam.push(j.tubo.id); atual = j.tubo; continue; }
        cam.push(j.eq.id); if (j.eq.tipo === 'rede_publica') return { ok: true, caminho: cam, terminal: j.eq.tipo, comprimento: comp };
        const s = saidas(j.eq).filter((x) => !vistos.has(x.id)); if (!s.length) return { ok: TERMINAL[j.eq.tipo] >= 2, caminho: cam, terminal: j.eq.tipo, comprimento: comp, motivo: TERMINAL[j.eq.tipo] >= 2 ? null : 'caixa sem saída' };
        vistos.add(s[0].id); cam.push(s[0].id); atual = s[0];
      }
      return { ok: false, caminho: cam, motivo: 'rede longa demais' };
    };
    const resultado = pecas.map((p) => {
      /* [340ª] o ramal da peça: primeiro o tubo que diz ser dela (de.peca); senão o início mais perto, contando também a altura (peças de andares diferentes na mesma planta) */
      const base340 = +p.base || 0, t = tubos.filter((x) => (x.piso || 0) === p.piso).map((x) => { const i0 = ini(x), dono = x.esgoto && x.esgoto.de && x.esgoto.de.peca === p.id; return { x, d: Math.hypot(i0.x - p.x, i0.z - p.z), dv: dono ? -1 : Math.abs(i0.y - (p.parede ? p.y : base340)) }; }).filter((c) => c.d <= 0.9).sort((a, b) => (a.dv < 0 ? -1 : 0) - (b.dv < 0 ? -1 : 0) || (Math.abs(a.dv - b.dv) > 1 ? a.dv - b.dv : a.d - b.d))[0];
      if (!t || t.d > 0.9) return Object.assign({}, p, { ok: false, motivo: 'sem ramal de esgoto' });
      const r = percorrer(t.x), dnRamal = dadosTubo(t.x).dn;
      return Object.assign({}, p, r, { ramal: t.x.id, dnRamal, dnOk: dnRamal >= p.dn, motivo: r.motivo || (dnRamal < p.dn ? 'ramal DN ' + dnRamal + ' menor que o da peça (DN ' + p.dn + ')' : null) });
    });
    return { pecas: resultado, tubos: tubos.length, equipamentos: eqs.map((q) => q.tipo) };
  }

  // ═════════════════════════════ CRIAÇÃO DE TUBOS (ferramenta 3D, ASCII e API) ═════════════════════════════
  /** Grava os pontos do mundo no objeto: centro = caixa envolvente (o 2D desenha em torno do centro), largura/profundidade = a caixa. */
  function gravarPontos(o, mundo) {
    const xs = mundo.map((p) => p.x), zs = mundo.map((p) => p.z), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2;
    o.x = +cx.toFixed(4); o.y = +cz.toFixed(4); o.angulo = 0; o.elevacao = 0; o.semY0 = true;
    o.largura = Math.max(0.15, +(Math.max(...xs) - Math.min(...xs)).toFixed(3)); o.profundidade = Math.max(0.15, +(Math.max(...zs) - Math.min(...zs)).toFixed(3));
    o.esgoto = Object.assign({}, o.esgoto || {}, { pontos: mundo.map((p) => [+(p.x - o.x).toFixed(4), +p.y.toFixed(4), +(p.z - o.y).toFixed(4)]) });
    o.esgoto.conexoes = classificarVertices(o.esgoto.pontos, o.esgoto.material);
  }
  /** criarTubo(map, pontos [{x, z, y?}] (mundo do andar), { dn, material, piso, yInicio, nome, avisos }) → { ok, obj, caixas, erro }.
   *  Aplica a declividade, divide trechos > 15 m e põe caixas de inspeção nas quebras fechadas, liga o fim num coletor (junção/tê). */
  function criarTubo(map, pontos, opc) {
    opc = opc || {}; const dn = +opc.dn || 100, material = MATERIAIS[opc.material] ? opc.material : 'pvc', piso = opc.piso || 0;
    if (!pontos || pontos.length < 2) return { ok: false, erro: 'Pelo menos 2 pontos.' };
    let pts = dividirTrechosLongos(pontos.map((p) => ({ x: p.x, z: p.z, y: p.y })), 15);
    const S = applyHydraulicSlope(pts, { dn, material, yInicio: opc.yInicio });
    if (!S.ok) { if (window.InfraUI && !opc.silencioso) InfraUI.toast('⛔ ' + S.erro, 'error', 4000); return { ok: false, erro: S.erro, trecho: S.trecho }; }
    const mundo = pts.map((p, k) => ({ x: p.x, z: p.z, y: S.ys[k] }));
    const o = Mapping.addObject(map, mundo[0].x, mundo[0].z, 'esgoto_tubo', { piso, elevacao: 0, angulo: 0 });
    o.esgoto = { material, dn, conexoes: [], derivacoes: [] }; if (opc.nome) o.nome = opc.nome;
    gravarPontos(o, mundo);
    // caixas de inspeção: quebras fechadas (> 90°), quebra de manilha e divisões de trecho longo
    const caixas = [];
    o.esgoto.conexoes.forEach((c) => { if (c.tipo === 'caixa' || pts[c.i].caixa) caixas.push(c.i); });
    pts.forEach((p, k) => { if (p.caixa && caixas.indexOf(k) < 0) caixas.push(k); });
    caixas.forEach((k) => { if ((map.objects || []).some((q) => q.tipo === 'caixa_inspecao' && Math.hypot(q.x - mundo[k].x, q.y - mundo[k].z) < 0.3)) return; const cx = Mapping.addObject(map, mundo[k].x, mundo[k].z, 'caixa_inspecao', { piso, elevacao: 0, angulo: 0 }); cx.esgoto = { fundo: +(mundo[k].y - 0.02).toFixed(3), auto: true }; });
    // chegada num coletor existente (o fim cai sobre outro tubo): junção simples, dupla ou tê
    const f = mundo[mundo.length - 1], a = mundo[mundo.length - 2];
    (map.objects || []).filter((u) => u !== o && u.tipo === 'esgoto_tubo' && (u.piso || 0) === piso).some((u) => {
      const P = pontosMundo(u);
      for (let k = 0; k < P.length - 1; k++) {
        const dx = P[k + 1].x - P[k].x, dz = P[k + 1].z - P[k].z, L2 = dx * dx + dz * dz; if (!L2) continue;
        const t = Math.max(0, Math.min(1, ((f.x - P[k].x) * dx + (f.z - P[k].z) * dz) / L2)), px = P[k].x + dx * t, pz = P[k].z + dz * t;
        if (Math.hypot(f.x - px, f.z - pz) > 0.35) continue;
        const yColetor = P[k].y + (P[k + 1].y - P[k].y) * t, bx = f.x - a.x, bz = f.z - a.z, ang = Math.acos(Math.abs((bx * dx + bz * dz) / (Math.hypot(bx, bz) * Math.sqrt(L2) || 1))) * 180 / Math.PI;
        const e = u.esgoto = u.esgoto || {}; e.derivacoes = e.derivacoes || [];
        const vizinha = e.derivacoes.find((d) => Math.hypot(d.x - px, d.z - pz) < 0.25);
        const tipo = vizinha ? 'juncao_dupla' : ang > 60 ? 'te' : 'juncao'; if (vizinha) vizinha.tipo = 'juncao_dupla';
        e.derivacoes.push({ x: +px.toFixed(3), y: +yColetor.toFixed(3), z: +pz.toFixed(3), tipo, de: o.id, ramais: [{ x: +a.x.toFixed(3), z: +a.z.toFixed(3), dn }] });
        if (vizinha && vizinha.ramais) { e.derivacoes[e.derivacoes.length - 1].ramais = vizinha.ramais.concat(e.derivacoes[e.derivacoes.length - 1].ramais); e.derivacoes.splice(e.derivacoes.indexOf(vizinha), 1); }   /* junção dupla = uma peça só com os 2 ramais */
        o.esgoto.para = { tubo: u.id, tipo };
        if (f.y < yColetor - 0.005 && opc.avisos !== false && window.InfraUI && !opc.silencioso) InfraUI.toast('⚠️ O ramal chega ' + Math.round((yColetor - f.y) * 100) + ' cm abaixo da cota do coletor — aprofunde o coletor ou comece o ramal mais alto.', 'error', 4500);
        return true;
      }
      return false;
    });
    return { ok: true, obj: o, caixas: caixas.length };
  }

  /** Altera o mapa aberto no 3D (View3D._map), copia os objetos novos para as outras cópias abertas (2D), grava no IndexedDB e refaz a cena. */
  function emMapa3D(fn) {
    const V = window.View3D, map = (V && V._map) || IT().mapaAtivo(); if (!map) return false;
    const antes = new Set((map.objects || []).map((o) => o.id)); let ok = false; try { ok = fn(map) !== false; } catch (e) { console.warn('[Esgoto]', e); }
    if (!ok) return false;
    const novos = (map.objects || []).filter((o) => !antes.has(o.id));
    IT().mapas().forEach((m) => { if (m !== map && m.id === map.id) { m.objects = m.objects || []; novos.forEach((o) => { if (!m.objects.some((x) => x.id === o.id)) m.objects.push(o); }); (map.objects || []).forEach((o) => { const c = m.objects.find((x) => x.id === o.id); if (c && c !== o && o.esgoto) c.esgoto = o.esgoto; }); } });
    try { DB.saveMap(map); } catch (e) { /* ignora */ }
    try { if (V && V._rebuildScene) V._rebuildScene(); } catch (e) { console.warn('[Esgoto] cena', e); }
    return true;
  }

  // ═════════════════════════════ FERRAMENTA DE DESENHO NO 3D (plano enterrado) ═════════════════════════════
  const Desenho = {
    ativo: false, pts: [], prof: -0.6, dn: 100, material: 'pvc', colocar: null, linha: null, cursor: null,
    _plano() { const eng = window.View3D && View3D._engine, map = eng && eng.mapData, H = alturaPiso(map), cam = View3D._camera || {}; this.piso = Math.max(0, Math.floor(((cam.y || 1.6) - 0.3) / H)); return { eng, H, yMundo: this.piso * H + (this.colocar ? 0 : this.prof) }; },
    /** Raio (mouse livre: posição do clique; mira travada: centro da tela) contra o plano horizontal enterrado Y = piso·H + profundidade. */
    _hit(ev) {
      const { eng, yMundo } = this._plano(); if (!eng || !eng.camera3) return null; const T = eng.THREE, cv = eng.canvas || document.getElementById('v3d-canvas'), rc = new T.Raycaster();
      let nx = 0, ny = 0; if (ev && !document.pointerLockElement && cv) { const b = ((window.View3D && View3D._caixaImagem3D329 && View3D._caixaImagem3D329()) || cv.getBoundingClientRect());   /* [380ª] */ nx = ((ev.clientX - b.left) / b.width) * 2 - 1; ny = -((ev.clientY - b.top) / b.height) * 2 + 1; }
      rc.setFromCamera(new T.Vector2(nx, ny), eng.camera3); const p = new T.Vector3(); if (!rc.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), -yMundo), p)) return null;
      let x = Math.round(p.x / 0.05) * 0.05, z = Math.round(p.z / 0.05) * 0.05;
      const map = eng.mapData, piso = this.piso;   /* encaixe: saída das peças, equipamentos e vértices de tubos */
      const alvos = []; if (BSS()) BSS().grafo(map).pontosDeEsgoto().forEach((q) => { if (q.piso === piso) alvos.push(q); });
      (map.objects || []).forEach((o) => { if ((o.piso || 0) !== piso) return; if (ehEq(o.tipo)) alvos.push({ x: o.x, z: o.y }); if (o.tipo === 'esgoto_tubo') pontosMundo(o).forEach((q) => alvos.push(q)); });
      const s = alvos.map((q) => ({ q, d: Math.hypot(q.x - x, q.z - z) })).sort((a, b) => a.d - b.d)[0]; if (s && s.d < 0.4) { x = s.q.x; z = s.q.z; }
      return { x, z, y: this.prof };
    },
    iniciar(opc) { Object.assign(this, opc || {}); this.ativo = true; this.pts = []; this._ligar(); if (window.InfraUI) InfraUI.toast(this.colocar ? '📍 Clique no chão para colocar: ' + EQ[this.colocar].rotulo.split(' (')[0] : '✏️ Clique os pontos da rede no subsolo (plano a ' + Math.abs(this.prof).toFixed(2).replace('.', ',') + ' m). Enter conclui · Backspace desfaz · Esc cancela · PgUp/PgDn muda a profundidade.', 'ok', 5200); },
    cancelar() { this.ativo = false; this.pts = []; this.colocar = null; this._limparPreview(); this._desligar(); },
    concluir() {
      if (this.pts.length < 2) { this.cancelar(); return; }
      const pts = this.pts.slice(); let r = null;
      emMapa3D((map) => { r = criarTubo(map, pts, { dn: this.dn, material: this.material, piso: this.piso }); return r.ok; });
      if (r && r.ok && window.InfraUI) InfraUI.toast('✅ Trecho de esgoto criado (' + r.obj.esgoto.pontos.length + ' pontos' + (r.caixas ? ', ' + r.caixas + ' caixa(s) de inspeção' : '') + ').');
      this.cancelar();
    },
    _clique(ev) {
      const h = this._hit(ev); if (!h) return;
      if (this.colocar) {
        const tipo = this.colocar; emMapa3D((map) => { const o = Mapping.addObject(map, h.x, h.z, tipo, { piso: this.piso, elevacao: 0, angulo: 0 }); o.esgoto = { fundo: +(this.prof - 0.1).toFixed(2) }; return true; });
        this.cancelar(); return;
      }
      if (this.pts.length) {   /* gravidade: o novo ponto não pode ficar acima do anterior */
        const S = applyHydraulicSlope(this.pts.concat([h]), { dn: this.dn, material: this.material });
        if (!S.ok) { if (window.InfraUI) InfraUI.toast('⛔ ' + ERRO_DECLIVE + ': o ponto ficaria acima do anterior.', 'error', 3500); return; }
        h.y = S.ys[S.ys.length - 1]; this.prof = Math.min(this.prof, h.y);
      }
      this.pts.push(h); this._preview();
    },
    _preview() {
      const eng = View3D._engine; if (!eng) return; const T = eng.THREE, H = alturaPiso(eng.mapData), base = this.piso * H; this._limparPreview();
      if (this.pts.length) { const g = new T.BufferGeometry().setFromPoints(this.pts.map((p) => new T.Vector3(p.x, base + p.y, p.z))); this.linha = new T.Line(g, new T.LineBasicMaterial({ color: 0xffb020, depthTest: false })); this.linha.renderOrder = 999; this.linha.userData.subsolo = true; eng.scene.add(this.linha); }
    },
    _limparPreview() { if (this.linha) { this.linha.parent && this.linha.parent.remove(this.linha); this.linha.geometry.dispose(); this.linha.material.dispose(); this.linha = null; } },
    _ligar() {
      if (this._on) return; this._on = true;
      this._pd = (ev) => { if (!this.ativo) return; const cv = View3D._engine && (View3D._engine.canvas || document.getElementById('v3d-canvas')); if (!cv || (ev.target !== cv && !document.pointerLockElement)) return; if (ev.button !== 0) return; ev.stopPropagation(); ev.preventDefault(); this._clique(ev); };
      this._kd = (ev) => { if (!this.ativo) return; const k = ev.key; if (k === 'Enter') this.concluir(); else if (k === 'Escape') this.cancelar(); else if (k === 'Backspace') { this.pts.pop(); this._preview(); } else if (k === 'PageUp' || k === 'PageDown') { this.prof = Math.max(-1.5, Math.min(-0.6, this.prof + (k === 'PageUp' ? 0.1 : -0.1))); if (window.InfraUI) InfraUI.toast('Plano de desenho a ' + Math.abs(this.prof).toFixed(2).replace('.', ',') + ' m'); } else return; ev.stopPropagation(); ev.preventDefault(); };
      document.addEventListener('pointerdown', this._pd, true); document.addEventListener('keydown', this._kd, true);
    },
    _desligar() { if (!this._on) return; this._on = false; document.removeEventListener('pointerdown', this._pd, true); document.removeEventListener('keydown', this._kd, true); },
  };

  // ═════════════════════════════ "VISUALIZAR SUBSOLO" (Tween de opacidade) ═════════════════════════════
  const Subsolo = {
    alvo: 0, k: 0, _orig: new WeakMap(), _tw: null,
    alternar(on) {
      this.alvo = on == null ? (this.alvo ? 0 : 1) : (on ? 1 : 0); const TW = window.TWEEN, self = this, est = { k: this.k };
      if (this._tw && this._tw.stop) this._tw.stop();
      if (TW && TW.Tween) { this._tw = new TW.Tween(est).to({ k: this.alvo }, 700).easing(TW.Easing && TW.Easing.Quadratic ? TW.Easing.Quadratic.InOut : (t) => t).onUpdate(() => { self.k = est.k; }).start(); }
      else this._tw = null;
      const b = document.getElementById('v3d-subsolo'); if (b) b.classList.toggle('ativo', !!this.alvo);
      return this.alvo;
    },
    /** Aplica k (0 = normal, 1 = subsolo) a TODAS as malhas da cena, menos a rede enterrada (userData.subsolo), o céu e helpers. */
    aplicar(eng) {
      if (!eng || !eng.scene) return; if (!this._tw || !window.TWEEN) { const d = this.alvo - this.k; if (Math.abs(d) > 1e-3) this.k += Math.sign(d) * Math.min(Math.abs(d), 0.05); else this.k = this.alvo; }
      if (this.k <= 0 && !this._sujo) return; this._sujo = this.k > 0;
      const k = this.k, alvoOp = 0.2;
      eng.scene.traverse((o) => {
        if (!o.material || o.isLight) return; let p = o, sub = false; while (p) { if (p.userData && p.userData.subsolo) { sub = true; break; } p = p.parent; } if (sub) return;
        if (o.geometry && o.geometry.boundingSphere === null && o.geometry.computeBoundingSphere) o.geometry.computeBoundingSphere();
        if (o.geometry && o.geometry.boundingSphere && o.geometry.boundingSphere.radius * Math.max(o.scale.x, o.scale.y, o.scale.z) > 400) return;   /* céu / domo */
        (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => {
          let og = this._orig.get(m); if (!og) { if (k <= 0) return; og = { op: m.opacity, tr: m.transparent, dw: m.depthWrite }; this._orig.set(m, og); }
          if (k <= 0) { m.opacity = og.op; m.transparent = og.tr; m.depthWrite = og.dw; this._orig.delete(m); m.needsUpdate = true; return; }
          const op = og.op + (Math.min(og.op, alvoOp) - og.op) * k; if (!m.transparent) { m.transparent = true; m.needsUpdate = true; } m.opacity = op; m.depthWrite = k < 0.5 ? og.dw : false;
        });
      });
    },
  };

  // ═════════════════════════════ ASCII: BLOCO DE SUBSOLO ═════════════════════════════
  /* Exemplo (mesma grade/origem X,Z do banheiro, Y negativo = profundidade das pontas):
   *   'esgoto_banheiro' [0, -0.6, 0]
   *   grade [25 x 19] = [6.25m x 4.75m]
   *    ┌────┐            ← linhas = tubos de PVC (DN da legenda "tubo = pvc 100")
   *    └─ci─┴──tc──f     ← "tc" no meio da linha = trecho de manilha de concreto; f = fossa; ci = caixa de inspeção
   * As pontas soltas perto da saída de uma peça sanitária (vaso, ralo, pia…) ganham o ramal vertical até ela. O fluxo corre das pontas
   * para o terminal mais "final" (rede pública > filtro/biodigestor > fossa); as cotas descem pela declividade mínima de cada trecho. */
  const DT = { '─': 10, '━': 10, '═': 10, '-': 10, '│': 5, '┃': 5, '║': 5, '|': 5, '┌': 6, '╔': 6, '╭': 6, '┐': 12, '╗': 12, '╮': 12, '└': 3, '╚': 3, '╰': 3, '┘': 9, '╝': 9, '╯': 9, '├': 7, '╠': 7, '┤': 13, '╣': 13, '┬': 14, '╦': 14, '┴': 11, '╩': 11, '┼': 15, '╬': 15, '+': 15 };
  const LEG_SUBSOLO = { f: 'fossa_septica', fa: 'filtro_anaerobio', bd: 'biodigestor', ci: 'caixa_inspecao', cg: 'caixa_gordura', rp: 'rede_publica', tc: 'tubo_concreto 300', tubo: 'pvc 100' };
  const APELIDOS_EQ = { fossa: 'fossa_septica', fossa_septica: 'fossa_septica', filtro: 'filtro_anaerobio', filtro_anaerobio: 'filtro_anaerobio', biodigestor: 'biodigestor', caixa_inspecao: 'caixa_inspecao', caixa_de_inspecao: 'caixa_inspecao', inspecao: 'caixa_inspecao', caixa_gordura: 'caixa_gordura', caixa_de_gordura: 'caixa_gordura', gordura: 'caixa_gordura', rede_publica: 'rede_publica', rede: 'rede_publica', pv: 'rede_publica', poco_de_visita: 'rede_publica' };
  const ehBlocoSubsolo = (b) => /subsolo|esgoto|enterrad/i.test(String(b.nome || '')) || ((b.origem || [])[1] < -0.05);
  function blocoSubsolo(b, ctx) {
    const TM = window.TextMapas, av = ctx.av, map = ctx.map, R = b.rows, C = b.cols;
    let cw = b.W > 0 ? b.W / C : (b.celula || 0.5), ch = b.L > 0 ? b.L / R : (b.celula || 0.5);
    const [ox, oy, oz] = b.origem || [0, 0, 0], yTopo = oy < -0.05 ? oy : -0.6, piso = 0, X = (c) => ox + c * cw, Z = (r) => oz + r * ch;
    const g = [], lnDe = []; for (let r = 0; r < R; r++) { const lin = b.grade[r] ? Array.from(b.grade[r].txt) : []; g.push(Array.from({ length: C }, (_, c) => lin[c] || ' ')); lnDe.push(b.grade[r] ? b.grade[r].ln : b.lnGrade); }
    // legenda: a do arquivo vale; as chaves do subsolo entram onde o arquivo não definiu
    const leg = {}; Object.keys(LEG_SUBSOLO).forEach((k) => { leg[k] = LEG_SUBSOLO[k]; }); Object.keys(ctx.leg || {}).forEach((k) => { const s = ctx.leg[k]; if (s && !s.padrao) leg[k] = s.texto || s.modelo; });
    const nrm = (s) => TM.norm(s || ''), num = (s, d) => { const m = /(\d{2,3})/.exec(String(s || '')); return m ? +m[1] : d; };
    const specTubo = nrm(leg.tubo), matPadrao = /concreto|manilha/.test(specTubo) ? 'concreto' : /reforc/.test(specTubo) ? 'pvc_reforcado' : 'pvc', dnPadrao = num(leg.tubo, matPadrao === 'concreto' ? 300 : 100), dnConc = num(leg.tc, 300);
    const eqDe = (k) => { const t = nrm(leg[k]).split('_ ')[0]; const ks = Object.keys(APELIDOS_EQ).sort((a, b2) => b2.length - a.length); const a = ks.find((x) => t.indexOf(x) === 0); return a ? APELIDOS_EQ[a] : null; };
    const chavesEq = Object.keys(leg).filter((k) => k !== 'tubo' && k !== 'tc' && eqDe(k)).sort((a, b2) => b2.length - a.length);
    // células: tubo (máscara), tc (concreto), equipamento
    const kind = g.map((l) => l.map(() => null));
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if (DT[g[r][c]]) kind[r][c] = { t: 'tubo', m: DT[g[r][c]] };
    const eqs = [];
    for (let r = 0; r < R; r++) { let c = 0; while (c < C) {
      if (kind[r][c] || g[r][c] === ' ' || g[r][c] === '.') { c++; continue; }
      const k = (['tc'].concat(chavesEq)).find((kk) => Array.from(kk).every((x, i) => c + i < C && !kind[r][c + i] && g[r][c + i] === x));
      if (!k) { if (!ctx.avisados['sub:' + g[r][c]]) { ctx.avisados['sub:' + g[r][c]] = true; av.add(lnDe[r], 'subsolo', 'CARACTERE_DESCONHECIDO', 'Subsolo: "' + g[r][c] + '" não é tubo nem chave da legenda — ignorado.'); } c++; continue; }
      const n = k.length;
      if (k === 'tc') { for (let i = 0; i < n; i++) kind[r][c + i] = { t: 'tc', m: 10 }; }
      else { const id = eqs.length; eqs.push({ id, tipo: eqDe(k), r, c0: c, c1: c + n - 1, x: X(c + (n - 1) / 2), z: Z(r), ln: lnDe[r] }); for (let i = 0; i < n; i++) kind[r][c + i] = { t: 'eq', id }; }
      c += n; } }
    // grafo de nós: células de tubo/tc (chave "r,c") e equipamentos ("e<id>")
    const no = (r, c) => { const k = kind[r] && kind[r][c]; if (!k) return null; return k.t === 'eq' ? 'e' + k.id : r + ',' + c; };
    const viz = new Map(), liga = (a, b2, L, conc) => { if (!a || !b2 || a === b2) return; if (!viz.has(a)) viz.set(a, new Map()); if (!viz.has(b2)) viz.set(b2, new Map()); viz.get(a).set(b2, { L, conc }); viz.get(b2).set(a, { L, conc }); };
    const PASSO = [[1, -1, 0, 4], [2, 0, 1, 8], [4, 1, 0, 1], [8, 0, -1, 2]];   /* bit, dr, dc, bit oposto */
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const k = kind[r][c]; if (!k || k.t === 'eq') continue;
      PASSO.forEach(([bit, dr, dc, op]) => { if (!(k.m & bit)) return; const r2 = r + dr, c2 = c + dc, k2 = kind[r2] && kind[r2][c2]; if (!k2) return; if (k2.t === 'tubo' && !(k2.m & op)) return; liga(no(r, c), no(r2, c2), dr ? ch : cw, k.t === 'tc' || k2.t === 'tc'); }); }
    if (!viz.size) { av.add(b.ln, 'subsolo', 'SUBSOLO_VAZIO', 'Bloco de subsolo "' + b.nome + '" sem tubos.'); return; }
    // terminal = equipamento mais "final"; distância (BFS) até ele define o sentido do fluxo
    const termEq = eqs.slice().sort((a, b2) => (TERMINAL[b2.tipo] || 1) - (TERMINAL[a.tipo] || 1))[0];
    let term = termEq ? 'e' + termEq.id : null;
    if (!term || !viz.has(term)) { term = [...viz.keys()].filter((k) => viz.get(k).size === 1).pop(); av.add(b.ln, 'subsolo', 'SEM_TRATAMENTO', 'Subsolo "' + b.nome + '": a rede não chega numa fossa, filtro, biodigestor nem na rede pública (f, fa, bd, rp) — o fluxo vai para a última ponta.'); }
    const dist = new Map([[term, 0]]), fila = [term]; while (fila.length) { const a = fila.shift(); viz.get(a).forEach((_, b2) => { if (!dist.has(b2)) { dist.set(b2, dist.get(a) + 1); fila.push(b2); } }); }
    const ups = (n) => [...viz.get(n).keys()].filter((m) => dist.get(m) === dist.get(n) + 1), downs = (n) => [...viz.get(n).keys()].filter((m) => dist.get(m) === dist.get(n) - 1);
    // cotas: das pontas para o terminal
    const yIn = new Map(), yOut = new Map(), ordem = [...dist.keys()].sort((a, b2) => dist.get(b2) - dist.get(a));
    const eqObj = (n) => n[0] === 'e' ? eqs[+n.slice(1)] : null;
    ordem.forEach((n) => {
      const us = ups(n); let y = us.length ? Math.min(...us.map((u) => { const e = viz.get(n).get(u); return yOut.get(u) - declividade(e.conc ? dnConc : dnPadrao, e.conc ? 'concreto' : matPadrao) * e.L; })) : yTopo;
      yIn.set(n, y); const q = eqObj(n); yOut.set(n, q ? y - (q.tipo === 'caixa_inspecao' || q.tipo === 'caixa_gordura' ? 0.02 : 0.05) : y);
    });
    // equipamentos
    const objEq = new Map(); eqs.forEach((q) => { if (!dist.has('e' + q.id)) { av.add(q.ln, 'subsolo', 'EQUIPAMENTO_SOLTO', q.tipo + ' sem tubo ligado.'); } const o = Mapping.addObject(map, q.x, q.z, q.tipo, { piso, elevacao: 0, angulo: 0 }); o.esgoto = { fundo: +((yIn.get('e' + q.id) != null ? yIn.get('e' + q.id) : yTopo) - 0.0).toFixed(3) }; o.nome = o.nome || EQ[q.tipo].rotulo.split(' (')[0]; objEq.set('e' + q.id, o); });
    // trechos: de nó especial a nó especial (ponta, junção, equipamento, terminal)
    const especial = (n) => n === term || n[0] === 'e' || ups(n).length !== 1 || downs(n).length !== 1;
    const pos = (n) => { if (n[0] === 'e') { const q = eqs[+n.slice(1)]; return { x: q.x, z: q.z }; } const [r, c] = n.split(',').map(Number); return { x: X(c), z: Z(r) }; };
    let nTubos = 0;
    [...dist.keys()].filter(especial).forEach((s) => downs(s).forEach((v0) => {
      const cad = [s]; let v = v0, conc = viz.get(s).get(v0).conc; while (true) { cad.push(v); if (especial(v)) break; const d = downs(v); if (!d.length) break; conc = conc || viz.get(v).get(d[0]).conc; v = d[0]; }
      const mundo = cad.map((n, i) => { const p = pos(n); return { x: p.x, z: p.z, y: i === 0 ? yOut.get(n) : yIn.get(n) }; });
      // pontas em equipamento: o tubo para na borda (meia célula para dentro), não no centro do tanque
      [[0, 1], [mundo.length - 1, mundo.length - 2]].forEach(([i, j]) => { if (cad[i][0] !== 'e') return; const a = mundo[i], b2 = mundo[j], L = Math.hypot(a.x - b2.x, a.z - b2.z), q = eqs[+cad[i].slice(1)], rr = Math.min(EQ[q.tipo].raio, L * 0.9); if (L > 1e-6) { a.x = a.x + (b2.x - a.x) / L * rr; a.z = a.z + (b2.z - a.z) / L * rr; } });
      const simpl = mundo.filter((p, i) => { if (i === 0 || i === mundo.length - 1) return true; const a = mundo[i - 1], b2 = mundo[i + 1]; return Math.abs((p.x - a.x) * (b2.z - p.z) - (p.z - a.z) * (b2.x - p.x)) > 1e-6; });
      const o = Mapping.addObject(map, simpl[0].x, simpl[0].z, 'esgoto_tubo', { piso, elevacao: 0, angulo: 0 });
      o.esgoto = { material: conc ? 'concreto' : matPadrao, dn: conc ? dnConc : dnPadrao, derivacoes: [], conexoes: [], inicioLivre: ups(s).length === 0 && s[0] !== 'e' }; o.nome = 'Esgoto ' + (++nTubos) + ' (' + (conc ? 'manilha DN ' + dnConc : 'PVC DN ' + dnPadrao) + ')';
      gravarPontos(o, simpl);
      const nIn = ups(s).length;
      if (s[0] !== 'e' && nIn >= 2) {   /* [179ª] quem segue reto é o coletor; os outros são os ramais da junção */
        const p = mundo[0], ps = pos(s), pd = pos(v0), od = [pd.x - ps.x, pd.z - ps.z], ram = [];
        ups(s).forEach((u) => { const pu = pos(u), du = [ps.x - pu.x, ps.z - pu.z], reto = Math.abs(du[0] * od[1] - du[1] * od[0]) < 1e-6 && (du[0] * od[0] + du[1] * od[1]) > 0; if (!reto) ram.push({ x: pu.x, z: pu.z, dn: dnPadrao }); });
        const r0 = ram.length ? ram : ups(s).slice(1).map((u) => { const pu = pos(u); return { x: pu.x, z: pu.z, dn: dnPadrao }; });
        o.esgoto.derivacoes.push({ x: p.x, y: p.y, z: p.z, tipo: r0.length >= 2 ? 'juncao_dupla' : 'juncao', ramais: r0 });
      }
      if (cad[cad.length - 1][0] === 'e') o.esgoto.para = { eq: objEq.get(cad[cad.length - 1]).id };
    }));
    ctx.esgotoBlocos = (ctx.esgotoBlocos || 0) + 1;
  }
  /** Depois de todos os blocos: pontas soltas de tubo perto da saída de uma peça sanitária ganham o ramal até ela (e o DN da peça). */
  function posImportacao(map, avisos) {
    const B = BSS(); if (!B) return; const pts = B.grafo(map).pontosDeEsgoto();
    (map.objects || []).filter((o) => o.tipo === 'esgoto_tubo' && o.esgoto && o.esgoto.inicioLivre).forEach((o) => {
      const P = pontosMundo(o), p0 = P[0], q = pts.filter((x) => x.piso === (o.piso || 0)).map((x) => ({ x, d: Math.hypot(x.x - p0.x, x.z - p0.z) })).sort((a, b) => a.d - b.d)[0];
      delete o.esgoto.inicioLivre; if (!q || q.d > 1.0) { if (avisos) avisos.push({ linha: 0, tag: 'subsolo', codigo: 'PONTA_SOLTA', msg: (o.nome || o.id) + ': ponta sem peça sanitária a menos de 1 m.', nivel: 'info' }); return; }
      if (q.x.dn > o.esgoto.dn && o.esgoto.material !== 'concreto') o.esgoto.dn = q.x.dn;
      const y0 = yInicioPeca(o.esgoto.dn, o.esgoto.material);   /* [185ª] o tubo começa todo abaixo do piso (antes: −0,05 → a geratriz de cima ficava 5 cm acima do piso) */
      const novos = [{ x: q.x.x, z: q.x.z, y: y0 }].concat(q.d > 0.02 ? [{ x: p0.x, z: p0.z, y: Math.min(p0.y, y0 - declividade(q.x.dn, 'pvc') * q.d) }] : []).concat(P.slice(1));
      o.esgoto.de = { peca: q.x.id, tipo: q.x.tipo }; gravarPontos(o, novos);
    });
    religar(map);   /* [185ª] ramais verticais embutidos das peças de parede (pia, bancada, mictório de louça) */
  }

  // ═════════════════════════════ [185ª] LIGAÇÃO DAS PEÇAS AO RAMAL ENTERRADO ═════════════════════════════
  /* Pedido verbatim: "Ligações de tubulação com a pia devem ser feitas e não ficar 'no ar' ou 'no chão' sem se ligar."
   * Antes: o tubo enterrado começava 5 cm abaixo do piso, num ponto 8 cm à frente da parede, e o sifão da pia terminava na face da
   * parede ~45 cm acima — nada ligava os dois. Agora:
   *   • cada peça informa a SAÍDA REAL da malha (BathroomSanitarySystem.saidaEsgoto: x, z, altura, se é na parede);
   *   • peça de parede (lavatório, bancada, mictório de louça): o sifão entra 5 cm na parede (com canopla) e um RAMAL DE DESCARGA
   *     vertical embutido (objeto esgoto_tubo próprio, com o DN da peça: 40/50) desce dali até encontrar o começo do tubo enterrado;
   *   • vaso e ralo: o tubo enterrado começa exatamente sob a saída (dentro da caixa sifonada / sob a bacia);
   *   • mictório coletivo: o tubo de queda aparente desce até o piso e o tubo enterrado começa embaixo dele.
   * `religar` roda depois da importação ASCII, ao abrir o 3D e sempre que uma peça sanitária muda de lugar (2D ou 3D). */
  const yInicioPeca = (dn, mat) => -(diamExt(dn, mat || 'pvc') + 0.01);
  function religar(map) {
    const B = BSS(); if (!B || !map || !map.objects) return { mud: 0 };
    const saidas = new Map(B.grafo(map).pontosDeEsgoto().map((p) => [p.id, p])), objs = map.objects; let mud = 0;
    const perto = (a, b) => Math.abs(a.x - b.x) < 0.001 && Math.abs(a.z - b.z) < 0.001 && Math.abs(a.y - b.y) < 0.001;
    const vistos = new Set();
    objs.filter((o) => o.tipo === 'esgoto_tubo' && o.esgoto && o.esgoto.de && o.esgoto.de.peca && !o.esgoto.ramalDe).forEach((o) => {
      const q = saidas.get(o.esgoto.de.peca); if (!q || (o.piso || 0) !== q.piso) return; vistos.add(q.id);
      const e = dadosTubo(o), P = pontosMundo(o); if (!P.length) return;
      /* [340ª] "resolva para que haja ligação em todos os andares": as cotas passam a contar a partir do piso da peça (q.base — 0 no térreo; k × piso a piso nos andares de cima dos prédios do editor, que ficam todos no nível 0). O ramal de um andar de cima desce na vertical (de.vertical) até debaixo da laje: o 2º ponto acompanha a peça. */
      const base340 = +q.base || 0;
      const ini = { x: q.x, z: q.z, y: Math.max(base340 + yInicioPeca(e.dn, e.material), P.length > 1 ? P[1].y + 0.001 : -1) };   /* logo abaixo do piso; nunca abaixo do ponto seguinte (gravidade) */
      let mudou340 = false;
      if (o.esgoto.de.vertical && P.length > 2 && (Math.abs(P[1].x - q.x) > 0.001 || Math.abs(P[1].z - q.z) > 0.001)) { P[1] = { x: q.x, z: q.z, y: P[1].y }; mudou340 = true; }
      if (!perto(P[0], ini)) { P[0] = ini; mudou340 = true; }
      if (mudou340) { gravarPontos(o, P); mud++; }
      // ramal de descarga vertical embutido (peças de parede)
      const iR = objs.findIndex((t) => t.tipo === 'esgoto_tubo' && t.esgoto && t.esgoto.ramalDe === q.id);
      if (q.parede && q.y - base340 > 0.05) {
        const dnR = q.dn, rR = diamExt(dnR, 'pvc') / 2, rM = diamExt(e.dn, e.material) / 2;
        const pts = [{ x: q.x, z: q.z, y: +(q.y - rR).toFixed(4) }, { x: q.x, z: q.z, y: +(ini.y + rM - rR).toFixed(4) }];   /* eixo do topo = eixo do sifão; eixo do pé = eixo do começo do tubo enterrado */
        let r = iR >= 0 ? objs[iR] : null;
        if (!r) {
          r = Mapping.addObject(map, q.x, q.z, 'esgoto_tubo', { piso: q.piso, elevacao: 0, angulo: 0 }); if (o.layerId) r.layerId = o.layerId; if (o.grupoId) r.grupoId = o.grupoId;   /* [340ª] o ramal embutido fica na camada (e no grupo) do tubo que ele alimenta */
          if (o.edificioId) { r.edificioId = o.edificioId; r.edificio = Object.assign({}, o.edificio); }   /* [378ª] "sistema de água e esgoto… Pode distribuir em outros prédios": sem o andar, o ramal aparecia na planta 2D de todos os andares e era montado no 3D com o prédio inteiro descarregado */
          r.esgoto = { material: 'pvc', dn: dnR, derivacoes: [], conexoes: [], ramalDe: q.id, de: { peca: q.id, tipo: q.tipo }, para: { tubo: o.id } };
          r.nome = 'Ramal de descarga DN ' + dnR + ' (embutido na parede)'; gravarPontos(r, pts); mud++;
        } else {
          const R = pontosMundo(r); r.esgoto.dn = dnR; r.esgoto.para = { tubo: o.id };
          if (o.edificioId && !r.edificioId) { r.edificioId = o.edificioId; r.edificio = Object.assign({}, o.edificio); mud++; }
          if (R.length !== 2 || !perto(R[0], pts[0]) || !perto(R[1], pts[1])) { gravarPontos(r, pts); mud++; }
        }
      } else if (iR >= 0) { objs.splice(iR, 1); mud++; }
    });
    // ramais cuja peça sumiu (ou deixou de ser de parede)
    for (let i = objs.length - 1; i >= 0; i--) { const t = objs[i]; if (t.tipo === 'esgoto_tubo' && t.esgoto && t.esgoto.ramalDe && !vistos.has(t.esgoto.ramalDe)) { objs.splice(i, 1); mud++; } }
    return { mud };
  }
  /** Assinatura barata das peças sanitárias e dos tubos (para só religar quando algo mudou). */
  function assinaturaPecas(map) {
    const B = BSS(); if (!B || !map) return ''; let s = '';
    (map.objects || []).forEach((o) => { if (B.CAT[o.tipo] && B.CAT[o.tipo].esgoto) s += o.id + ':' + o.x + ',' + o.y + ',' + (o.angulo || 0) + ',' + (o.elevacao || 0) + ',' + (o.largura || '') + ',' + (o.sanit && o.sanit.saida || '') + ';'; else if (o.tipo === 'esgoto_tubo') s += o.id + (o.esgoto && o.esgoto.de ? '>' + o.esgoto.de.peca : '') + ';'; });
    return s;
  }
  const _sigPecas = new WeakMap();
  /** Religa o mapa (e as outras cópias abertas do mesmo mapa: 2D/3D) se as peças mudaram; devolve true se alterou algo. */
  function verificarLigacoes(map, opc) {
    if (!map) return false; const sig = assinaturaPecas(map); if (_sigPecas.get(map) === sig) return false;
    const r = religar(map); _sigPecas.set(map, assinaturaPecas(map));
    if (!r.mud) return false;
    try {
      IT().mapas().forEach((m) => {
        if (m === map || m.id !== map.id) return; m.objects = m.objects || [];
        const ids = new Set(map.objects.map((o) => o.id));
        for (let i = m.objects.length - 1; i >= 0; i--) { const c = m.objects[i]; if (c.tipo === 'esgoto_tubo' && !ids.has(c.id)) m.objects.splice(i, 1); }
        map.objects.forEach((o) => { if (o.tipo !== 'esgoto_tubo') return; const i = m.objects.findIndex((x) => x.id === o.id); if (i < 0) m.objects.push(o); else if (m.objects[i] !== o) m.objects[i] = o; });
        _sigPecas.set(m, assinaturaPecas(m));
      });
    } catch (e) { console.warn('[Esgoto] religar cópias', e); }
    if (!(opc && opc.semSalvar)) { try { if (IT() && IT().salvar) IT().salvar(map); } catch (e) { /* ignora */ } }
    return true;
  }

  // ═════════════════════════════ 2D ═════════════════════════════
  function draw2D(renderer, ctx, obj, iconBoxPx) {
    const e = dadosTubo(obj), z = iconBoxPx.w / Math.max(0.15, obj.largura || 1), P = e.pontos, r = Math.max(1.5, diamExt(e.dn, e.material) * z);
    ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.setLineDash([8, 5]);
    ctx.beginPath(); P.forEach((p, i) => { if (i) ctx.lineTo(p[0] * z, p[2] * z); else ctx.moveTo(p[0] * z, p[2] * z); });
    ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = r + 2; ctx.stroke(); ctx.strokeStyle = (obj._clash && obj._clash.length) ? '#ef4444' : e.material === 'concreto' ? '#8d8a82' : '#a0662f'; ctx.lineWidth = r; ctx.stroke(); ctx.setLineDash([]);
    for (let k = 0; k < P.length - 1; k++) {   /* seta do fluxo no meio de cada trecho */
      const a = P[k], b = P[k + 1], mx = (a[0] + b[0]) / 2 * z, my = (a[2] + b[2]) / 2 * z, ang = Math.atan2(b[2] - a[2], b[0] - a[0]);
      if (Math.hypot(b[0] - a[0], b[2] - a[2]) * z < 18) continue;
      ctx.fillStyle = '#ffd08a'; ctx.beginPath(); ctx.moveTo(mx + 7 * Math.cos(ang), my + 7 * Math.sin(ang)); ctx.lineTo(mx - 5 * Math.cos(ang - 0.6), my - 5 * Math.sin(ang - 0.6)); ctx.lineTo(mx - 5 * Math.cos(ang + 0.6), my - 5 * Math.sin(ang + 0.6)); ctx.closePath(); ctx.fill();
    }
    const a = P[0], fs = Math.max(9, Math.min(13, z * 0.25)); ctx.font = '600 ' + fs + 'px system-ui'; ctx.fillStyle = '#a0662f'; ctx.fillText('DN' + e.dn + ' ' + (declividade(e.dn, e.material) * 100) + '%', a[0] * z + 4, a[2] * z - 4);
    ctx.restore();
  }

  // ═════════════════════════════ PAINÉIS ═════════════════════════════
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const f2 = (v) => (Math.round(v * 100) / 100).toFixed(2).replace('.', ',');
  function comprimento(o) { const P = dadosTubo(o).pontos; let L = 0; for (let k = 1; k < P.length; k++) L += Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1], P[k][2] - P[k - 1][2]); return L; }
  function painelTubo(obj) {
    const e = dadosTubo(obj), P = e.pontos, L = comprimento(obj), queda = P[0][1] - P[P.length - 1][1], hor = P.slice(1).reduce((s, p, k) => s + Math.hypot(p[0] - P[k][0], p[2] - P[k][2]), 0);
    const cl = obj._clash || [], ruins = conferirTubo(obj), con = classificarVertices(P, e.material).filter((c) => c.tipo !== 'luva');
    return '<div class="map-panel-section"><div class="map-panel-section-title">🚽 Esgoto enterrado</div>' +
      '<label class="map-panel-field"><span>Material</span><select data-uss="material">' + Object.keys(MATERIAIS).map((k) => '<option value="' + k + '"' + (k === e.material ? ' selected' : '') + '>' + esc(MATERIAIS[k].rotulo) + '</option>').join('') + '</select></label>' +
      '<label class="map-panel-field"><span>DN (mm)</span><select data-uss="dn">' + MATERIAIS[e.material].dns.map((d) => '<option' + (d === e.dn ? ' selected' : '') + '>' + d + '</option>').join('') + '</select></label>' +
      /* [378ª] fim da rede onde não há esgoto na rua: depois da fossa e do filtro a água volta para o solo por um tubo furado sobre brita */
      '<label class="map-panel-field" title="Tubo furado sobre uma camada de brita: a água tratada na fossa e no filtro volta para o solo. A rede pode terminar aqui."><span>Vala de infiltração (tubo furado)</span><input type="checkbox" data-uss="infiltra"' + (e.infiltra ? ' checked' : '') + '></label>' +
      '<div style="font-size:12px;line-height:1.5">Comprimento ' + f2(L) + ' m · declividade média ' + (hor > 0 ? f2(queda / hor * 100) : '—') + ' % (mín. ' + declividade(e.dn, e.material) * 100 + ' %)<br>Cota de fundo: entrada ' + f2(P[0][1]) + ' m → saída ' + f2(P[P.length - 1][1]) + ' m</div>' +
      (con.length ? '<div style="font-size:11px;opacity:.8">Conexões: ' + con.map((c) => ({ curva45: 'curva 45°', curva90: 'curva 90° longa', caixa: 'caixa de inspeção', queda: 'tubo de queda' }[c.tipo] || c.tipo)).join(', ') + '</div>' : '') +
      ((e.derivacoes || []).length ? '<div style="font-size:11px;opacity:.8">Chegadas: ' + e.derivacoes.map((d) => ({ juncao: 'junção simples 45°', juncao_dupla: 'junção dupla', te: 'tê sanitário' }[d.tipo] || d.tipo)).join(', ') + '</div>' : '') +
      (cl.length ? '<div style="font-size:12px;color:#ef4444">⚠️ Conflito com ' + esc([...new Set(cl.map((c) => c.com))].join(', ')) + ' no(s) trecho(s) ' + [...new Set(cl.map((c) => c.k + 1))].join(', ') + '</div>' : '') +
      (ruins.length ? '<div style="font-size:12px;color:#ef4444">' + ruins.map((x) => esc(x.msg)).join('<br>') + '</div>' : '') +
      '<div style="font-size:11px;margin-top:4px"><b>Peças (lista de compra)</b><br>' + Object.entries(listaPecas(obj)).map(([k, n]) => n + ' × ' + esc(k)).join('<br>') + '</div>' +
      '<button type="button" class="btn sm secondary" data-uss-acao="declive" style="margin-top:4px">📐 Reaplicar a declividade mínima (a partir da 1ª cota)</button></div>';
  }
  function wireTubo(panel, obj) {
    const regravar = (patch) => { IT().paraTodos(obj.id, (o) => { o.esgoto = Object.assign({}, o.esgoto || {}, patch); if (patch.material && MATERIAIS[patch.material].dns.indexOf(o.esgoto.dn) < 0) o.esgoto.dn = MATERIAIS[patch.material].dns[MATERIAIS[patch.material].dns.length > 3 ? 3 : 0]; }); IT().refazer(obj.id); IT().salvar(); };
    panel.querySelector('[data-uss="material"]')?.addEventListener('change', (ev) => regravar({ material: ev.target.value }));
    panel.querySelector('[data-uss="dn"]')?.addEventListener('change', (ev) => regravar({ dn: +ev.target.value }));
    panel.querySelector('[data-uss="infiltra"]')?.addEventListener('change', (ev) => regravar({ infiltra: ev.target.checked || undefined }));
    panel.querySelector('[data-uss-acao="declive"]')?.addEventListener('click', () => {
      const e = dadosTubo(obj), mundo = pontosMundo(obj), S = applyHydraulicSlope(mundo.map((p) => ({ x: p.x, z: p.z })), { dn: e.dn, material: e.material, yInicio: mundo[0].y });
      IT().paraTodos(obj.id, (o) => gravarPontos(o, mundo.map((p, k) => ({ x: p.x, z: p.z, y: S.ys[k] })))); IT().refazer(obj.id); IT().salvar(); if (window.InfraUI) InfraUI.toast('📐 Cotas recalculadas com ' + S.declividade * 100 + ' %.');
    });
  }
  function painelEq(obj) { const e = obj.esgoto || {}; return '<div class="map-panel-section"><div class="map-panel-section-title">🚽 ' + esc(EQ[obj.tipo].rotulo) + '</div><label class="map-panel-field"><span>Cota de fundo / entrada (m)</span><input type="number" step="0.05" max="-0.2" min="-4" data-uss="fundo" value="' + (e.fundo != null ? e.fundo : -0.8) + '"></label><div style="font-size:11px;opacity:.75">Enterrado: a tampa fica no nível do piso. Use 🕳️ Visualizar Subsolo no 3D para ver por dentro.</div></div>'; }
  function wireEq(panel, obj) { panel.querySelector('[data-uss="fundo"]')?.addEventListener('change', (ev) => { const v = Math.min(-0.2, +ev.target.value || -0.8); IT().gravar(obj.id, 'esgoto', { fundo: v }); }); }

  function abrirPainel() {
    if (!window.InfraUI) return; const P = InfraUI.painel('uss-painel', '🚽 Esgoto subterrâneo', { largura: 380 }), map = (window.View3D && View3D._map) || IT().mapaAtivo();
    const tubos = (map && map.objects || []).filter((o) => o.tipo === 'esgoto_tubo'), G = map ? grafo(map) : { pecas: [] };
    const porDn = {}; tubos.forEach((o) => { const e = dadosTubo(o), k = (e.material === 'concreto' ? 'Manilha DN ' : 'PVC DN ') + e.dn; porDn[k] = (porDn[k] || 0) + comprimento(o); });
    const conflitos = tubos.reduce((s, o) => s + ((o._clash || clashes(map, o)).length ? 1 : 0), 0), ruins = tubos.filter((o) => conferirTubo(o).length).length;
    const nomePeca = (id) => { const o = (map.objects || []).find((x) => x.id === id); return o ? (o.nome || o.tipo) : id; };
    P.corpo.innerHTML =
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">' +
      '<label class="map-panel-field"><span>Material</span><select id="uss-mat">' + Object.keys(MATERIAIS).map((k) => '<option value="' + k + '"' + (k === Desenho.material ? ' selected' : '') + '>' + (k === 'concreto' ? 'Manilha de concreto' : k === 'pvc' ? 'PVC série normal' : 'PVC reforçado') + '</option>').join('') + '</select></label>' +
      '<label class="map-panel-field"><span>DN</span><select id="uss-dn">' + MATERIAIS[Desenho.material].dns.map((d) => '<option' + (d === Desenho.dn ? ' selected' : '') + '>' + d + '</option>').join('') + '</select></label></div>' +
      '<label class="map-panel-field"><span>Profundidade do plano de desenho: <b id="uss-prof-v">' + f2(-Desenho.prof) + ' m</b></span><input type="range" id="uss-prof" min="0.6" max="1.5" step="0.05" value="' + (-Desenho.prof) + '"></label>' +
      '<div style="display:flex;flex-wrap:wrap;gap:6px;margin:4px 0"><button type="button" class="btn sm" id="uss-desenhar">✏️ Desenhar trecho</button><button type="button" class="btn sm secondary" id="uss-subsolo">👁️ Visualizar Subsolo</button></div>' +
      '<div style="font-size:11px;opacity:.75;margin-bottom:6px">Declividade automática: ' + declividade(Desenho.dn, Desenho.material) * 100 + ' % (NBR 8160: 2 % abaixo de DN 100; 1 % em DN ≥ 100 e manilhas). Caixa de inspeção sozinha em quebra > 90° e a cada 15 m.</div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:4px">' + Object.keys(EQ).map((k) => '<button type="button" class="btn sm secondary" data-uss-por="' + k + '" title="' + esc(EQ[k].rotulo) + '">📍 ' + esc(EQ[k].rotulo.split(' (')[0]) + '</button>').join('') + '</div>' +
      '<div class="map-panel-section-title" style="margin-top:8px">🧭 Grafo hidráulico (peças → rede → destino)</div>' +
      (G.pecas.length ? '<div style="font-size:12px;max-height:150px;overflow:auto">' + G.pecas.map((p) => (p.ok && p.dnOk !== false ? '✔ ' : '✖ ') + esc(nomePeca(p.id)) + ' → ' + (p.ok ? esc((EQ[p.terminal] || {}).rotulo ? EQ[p.terminal].rotulo.split(' (')[0] : p.terminal === 'infiltra' ? 'Vala de infiltração' : p.terminal) + ' (' + f2(p.comprimento || 0) + ' m)' : '<span style="color:#ef4444">' + esc(p.motivo || '') + '</span>') + (p.ok && p.dnOk === false ? ' <span style="color:#ef4444">(' + esc(p.motivo) + ')</span>' : '')).join('<br>') + '</div>' : '<div style="font-size:12px;opacity:.7">Nenhuma peça sanitária no mapa.</div>') +
      '<div style="font-size:12px;margin-top:6px">' + tubos.length + ' trecho(s): ' + (Object.keys(porDn).map((k) => k + ' ' + f2(porDn[k]) + ' m').join(' · ') || '—') + '</div>' +
      (tubos.length ? '<details style="font-size:11px;margin-top:4px"><summary>🧾 Lista de peças da rede (tubos, conexões, anéis, caixas)</summary>' + (() => { const t = {}; tubos.forEach((o) => Object.entries(listaPecas(o)).forEach(([k, n]) => { t[k] = (t[k] || 0) + n; })); (map.objects || []).filter((o) => ehEq(o.tipo)).forEach((o) => { const k = EQ[o.tipo].rotulo; t[k] = (t[k] || 0) + 1; }); return Object.keys(t).sort().map((k) => t[k] + ' × ' + esc(k)).join('<br>'); })() + '</details>' : '') +
      (conflitos ? '<div style="font-size:12px;color:#ef4444">⚠️ ' + conflitos + ' trecho(s) com conflito (água/cabos) — em vermelho no 3D.</div>' : '') +
      (ruins ? '<div style="font-size:12px;color:#ef4444">⛔ ' + ruins + ' trecho(s) com declividade inválida.</div>' : '');
    const q = (s) => P.corpo.querySelector(s);
    q('#uss-mat').onchange = (ev) => { Desenho.material = ev.target.value; const d = MATERIAIS[Desenho.material].dns; if (d.indexOf(Desenho.dn) < 0) Desenho.dn = d[Math.min(3, d.length - 1)]; abrirPainel(); };
    q('#uss-dn').onchange = (ev) => { Desenho.dn = +ev.target.value; abrirPainel(); };
    q('#uss-prof').oninput = (ev) => { Desenho.prof = -(+ev.target.value); q('#uss-prof-v').textContent = f2(+ev.target.value) + ' m'; };
    q('#uss-desenhar').onclick = () => { P.fechar(); Desenho.iniciar({ colocar: null }); };
    q('#uss-subsolo').onclick = () => Subsolo.alternar();
    P.corpo.querySelectorAll('[data-uss-por]').forEach((b) => { b.onclick = () => { P.fechar(); Desenho.iniciar({ colocar: b.getAttribute('data-uss-por') }); }; });
  }

  // ═════════════════════════════ REGISTRO ═════════════════════════════
  function registrar() {
    const I = IT(); if (!I || !I.registrar || registrar._ok) return; registrar._ok = true;
    I.registrar('esgoto_tubo', { rotulo: 'Tubo de esgoto enterrado (PVC / manilha) — desenhado no 3D ou no ASCII', categoria: 'copa', especial: false, perfil: { w: 0.3, d: 0.3, h: 0.12, y0: 0, color: 0xa0662f },
      icone: '<path d="M3 8h8l2 4h8"/><path d="M3 12h7l2 4h9" opacity=".5"/>', build: construirTubo, aplicarMaterial: () => {}, panelHtml: painelTubo, wirePanel: wireTubo,
      matchesDraw2D: (o) => o.tipo === 'esgoto_tubo', draw2D });
    try { const d = window.ObjectTypes && ObjectTypes.get('esgoto_tubo'); if (d) d.semCaixa2D = true; } catch (e) { /* ignora */ }   /* [177ª] sem a caixa marrom no 2D: só a linha tracejada */
    Object.keys(EQ).forEach((t) => I.registrar(t, { rotulo: EQ[t].rotulo, categoria: 'copa', especial: false, perfil: { w: EQ[t].w, d: EQ[t].d, h: 0.1, y0: 0, color: EQ[t].cor },
      icone: t === 'caixa_inspecao' || t === 'caixa_gordura' ? '<rect x="5" y="5" width="14" height="14"/><path d="M8 12h8"/>' : '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>', build: construirEq, aplicarMaterial: () => {}, panelHtml: painelEq, wirePanel: wireEq }));
    [ 'esgoto_tubo' ].concat(Object.keys(EQ)).forEach((t) => { if (window.ObjCategorias && ObjCategorias.definirTipoUso) ObjCategorias.definirTipoUso(t, 'basico'); });
    // ASCII: blocos de subsolo + pós-importação (ramais até as peças)
    const P = window.ASCIIMapParser;
    if (P && !P.prototype._ussGancho) {
      P.prototype._ussGancho = true; const b0 = P.prototype._bloco, p0 = P.prototype.parse;
      P.prototype._bloco = function (b, ctx) { if (ehBlocoSubsolo(b)) { try { return blocoSubsolo(b, ctx); } catch (e) { console.warn('[Esgoto] ASCII', e); ctx.av.add(b.ln, 'subsolo', 'ERRO', String(e.message || e)); return; } } return b0.call(this, b, ctx); };
      P.prototype.parse = async function (t) { const r = await p0.call(this, t); try { if (r && r.map) posImportacao(r.map, r.avisos); } catch (e) { console.warn('[Esgoto] pós-importação', e); } return r; };
    }
    if (window.TextMapas) Object.assign(TextMapas.APELIDOS, { fossa: 'fossa_septica', fossa_septica: 'fossa_septica', filtro: 'filtro_anaerobio', filtro_anaerobio: 'filtro_anaerobio', biodigestor: 'biodigestor', caixa_inspecao: 'caixa_inspecao', caixa_de_inspecao: 'caixa_inspecao', caixa_gordura: 'caixa_gordura', caixa_de_gordura: 'caixa_gordura', rede_publica: 'rede_publica', poco_de_visita: 'rede_publica', esgoto: 'esgoto_tubo', tubo_esgoto: 'esgoto_tubo' });
    if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro) EnvironmentTimeSystem.porQuadro.push((dt, view, eng) => { try { Subsolo.aplicar(eng); } catch (e) { /* ignora */ } });
    // [185ª] religa as peças ao ramal enterrado: no 3D, 1×/s (só faz algo quando uma peça mudou); no 2D, a cada gravação do mapa
    if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro) { let acc = 1; EnvironmentTimeSystem.porQuadro.push((dt, view, eng) => {
      acc += dt; if (acc < 1) return; acc = 0; const V = window.View3D, map = V && V._map; if (!map || !eng || !eng._ready) return;
      try { if (verificarLigacoes(map) && V._rebuildScene) V._rebuildScene(); } catch (e) { console.warn('[Esgoto] religar', e); } }); }

    document.addEventListener('click', (e) => { const b = e.target && e.target.closest && e.target.closest('#v3d-esgoto, #v3d-subsolo'); if (!b) return; e.stopPropagation(); if (b.id === 'v3d-subsolo') Subsolo.alternar(); else abrirPainel(); }, true);
  }

  const UndergroundSewageSystem = {
    MATERIAIS, EQ, ERRO_DECLIVE, diamExt, declividade, applyHydraulicSlope, conferirTubo, classificarVertices, distSegSeg, clashes, redesAlheias,
    criarTubo, pontosMundo, dadosTubo, grafo, verticesConexao, listaPecas, NOME_PECA, Desenho, Subsolo, abrirPainel, blocoSubsolo, posImportacao, comprimento,
    religar, verificarLigacoes, yInicioPeca,   /* [185ª] */
    /** Libera a pré-visualização do desenho e restaura as opacidades (troca de mapa). As malhas dos tubos são do grupo do motor (dispose dele). */
    dispose() { Desenho.cancelar(); Subsolo.alvo = 0; Subsolo.k = 0; try { Subsolo.aplicar(window.View3D && View3D._engine); } catch (e) { /* ignora */ } },
  };
  window.UndergroundSewageSystem = UndergroundSewageSystem;
  /** [185ª] 2D: a cada gravação do mapa (mover/girar/apagar uma peça), religa as peças ao esgoto antes de gravar. mapview.js carrega depois deste arquivo. */
  function ganchoMapView() {
    const MV = window.MapView;
    if (MV && MV._saveMap && !MV._ussReligar) { MV._ussReligar = true; const sv = MV._saveMap; MV._saveMap = function () { try { if (this._map) verificarLigacoes(this._map, { semSalvar: true }); } catch (e) { /* ignora */ } return sv.apply(this, arguments); }; }
  }
  registrar(); ganchoMapView(); document.addEventListener('DOMContentLoaded', () => { registrar(); ganchoMapView(); });
})();
