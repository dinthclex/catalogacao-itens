/* =====================================================================================================================
 * [213ª] ARRANHA-CÉU FEITO DE PEÇAS — perfil 'arranha-ceu' do ModularBuildingEngine (od-edificio-modular.js).
 *
 * Pedido verbatim (resumo): "Refaça o arranha-céu. Atualmente, o prédio está sendo um objeto único. Não deve ser assim. Cada parede, mesa,
 * gabinete, monitor, mouse, teclado, cadeira, piso, escada, rack, servidor, máquinas, luminárias, disjuntores e sistemas elétricos, sistemas
 * de rede, encanamentos, banheiros, janelas, portas e demais objetos devem ser objetos independentes. [...] No 'Ver em 3D', ao usar o
 * 'Apagar' [...] deve excluir só aquela parede [...] Monte um algoritmo de roteamento de escadas [...] Os elevadores devem ser funcionais,
 * deve ter teclado usável dentro e fora, sistema de acionamento [...] sala de máquinas no terraço. Câmeras que giram de um lado para o outro
 * devem estar nos corredores. Deve haver uma sala de vigilância. Cada andar deve ter uma sala de rede [...] uma sala com disjuntores [...]
 * copas, banheiros, todos com ligações verdadeiras e funcionais. Luminárias com interruptores nas salas. Sistema de ar condicionado predial.
 * Deve haver recepção com recepcionista robô com algumas frases pré-definidas [...] três níveis de subsolo para estacionamento com escadas.
 * A rede de computadores deve ser funcional, com rede de verdade, rack, switch, patchpanel, eletrocalhas."
 *
 * O QUE ESTE ARQUIVO FAZ:
 *   1. ROTEADOR DE ESCADAS (window.StairRouter) — dimensiona e posiciona as escadas de segurança:
 *        • degraus pela fórmula de Blondel (63 ≤ 2e + p ≤ 65 cm, espelho 16–18 cm, piso 27–32 cm — IN 9 CBMSC / NBR 9077) e nº par de
 *          espelhos por andar (escada em "U": 2 lances + patamar intermediário);
 *        • largura pela população (escritórios: 1 pessoa / 7 m²; capacidade da unidade de passagem de 0,55 m nas escadas = 60 pessoas;
 *          mínimo 1,20 m);
 *        • POSIÇÃO: candidatas nas pontas e no meio do núcleo; para cada candidata, um mapa de distâncias (Dijkstra em grade de 0,5 m,
 *          vizinhança 8, só por onde se anda — o núcleo é obstáculo, o corredor do núcleo não) até a porta; para cada PAR de escadas, a
 *          maior distância de qualquer ponto do andar até a escada mais próxima; vale o par que respeita a separação mínima (≥ 1/3 da
 *          diagonal do andar com chuveiros automáticos — IBC 1007.1.1 — e ≥ min(9,14 m; diagonal/4) em edifício alto — IBC 403.5.1) e a
 *          distância máxima a percorrer, com o MENOR percurso máximo (desempate: maior separação). As escadas ficam alinhadas na vertical do
 *          3º subsolo até a cobertura.
 *   2. PLANTA: núcleo central (escadas escolhidas, 2 + 2 elevadores frente a frente, shaft técnico, sala elétrica e sala de telecom —
 *      alinhados na vertical — e, por andar, sanitários, copa, DML e depósito encaixados nos vãos que sobram, "first fit decreasing").
 *   3. GERAÇÃO (cada peça = objeto/parede/porta normal do mapa, com edificioId + edificio:{andar, papel}):
 *        • 3 subsolos de garagem: muros de arrimo, vagas 2,50 × 5,00 m, corredores de 6 m, rampas de 20 % empilhadas, carros, luminárias,
 *          câmeras giratórias, casa de bombas e QGBT;
 *        • térreo: portas de entrada, recepção com balcão e ROBÔ RECEPCIONISTA (frases faladas), catracas, SALA DE VIGILÂNCIA (central
 *          de monitoramento com os monitores das câmeras), administração, sala de espera, acesso da garagem;
 *        • andares-tipo: 4 salas fechadas (com interruptores próprios), estações de trabalho com PC/monitor/teclado/mouse de verdade (cabos de
 *          força, HDMI, USB e rede), copa, sanitários, sala de rede (rack, patch panel, switch, eletrocalha, cabos horizontais),
 *          sala elétrica (quadro com disjuntores por circuito), fan coils de água gelada com termostatos, câmeras giratórias nos corredores;
 *        • cobertura: CASA DE MÁQUINAS dos elevadores (máquinas de tração, quadros de comando, limitadores), chillers, reservatório superior,
 *          casas de escada e platibanda.
 *   As LIGAÇÕES funcionais: circuitos reais no sistema elétrico (map.eletrica), interruptor → luminárias (fio virtual), rede estruturada
 *   (map.cabos: espelho → patch panel → switch, e fibra entre os switches dos andares pelo shaft), cabos dos PCs (map.pcCabos), água,
 *   esgoto e água gelada pelas prumadas (grafos do ModularBuildingEngine).
 * Medidas e fontes: assets/pesquisas/pesquisa-objetos-detalhados.md (seção 26). JavaScript global puro; sem dependências; file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const MB = () => window.ModularBuildingEngine;
  const cl = (v, a, b) => Math.max(a, Math.min(b, v)), r3 = (v) => Math.round(v * 1000) / 1000, PI = Math.PI;

  // ═════════════════════════════ 1. ROTEADOR DE ESCADAS ═════════════════════════════
  const NORMA = {
    espelho: [0.16, 0.18], piso: [0.27, 0.32], blondel: [0.63, 0.65],   /* IN 9 CBMSC (art. 72) / NBR 9077 */
    unidade: 0.55, larguraMin: 1.2, capEscada: 60, m2PorPessoa: 7,           /* unidade de passagem; escritórios (grupo D) */
    separacaoDiag: 1 / 3, altoMin: 9.14, altoDiag: 1 / 4,                   /* IBC 1007.1.1 (com chuveiros) e 403.5.1 (edifício alto) */
    percursoMax: 60,                                                         /* m — conservador (IBC grupo B com chuveiros: 91 m) */
  };
  const StairRouter = {
    NORMA,
    /** Degraus e largura de uma escada em U para o pé-direito H e a população do andar. */
    dimensionar(H, populacao, nEscadas) {
      let n = Math.ceil(H / NORMA.espelho[1] - 1e-6); if (n % 2) n++; let e = H / n;
      while (e < NORMA.espelho[0] && n > 2) { n -= 2; e = H / n; }
      const p = cl(Math.round((0.64 - 2 * e) * 1000) / 1000, NORMA.piso[0], NORMA.piso[1]);
      const unidades = Math.max(2, Math.ceil((populacao || 0) / (NORMA.capEscada * (nEscadas || 2))));
      const largura = Math.max(NORMA.larguraMin, unidades * NORMA.unidade);
      return { espelhos: n, espelho: r3(e), piso: p, blondel: r3(2 * e + p), porLance: n / 2, percurso: r3((n / 2) * p), largura: r3(largura), unidades };
    },
    /** Escolhe o par de escadas. plano = { L, D, CU, CV, CC, EU, SL }; devolve { escolha:[a,b], candidatas, tabela, diag, sepMin }. */
    rotear(plano) {
      const { L, D, CU, CV, CC, EU, SL } = plano, passo = 0.5, nx = Math.round(L / passo), ny = Math.round(D / passo);
      const cx = (i) => -L / 2 + (i + 0.5) * passo, cy = (j) => -D / 2 + (j + 0.5) * passo;
      /* andável: tudo fora do núcleo + o corredor do núcleo (|v| < CC) */
      const livre = new Uint8Array(nx * ny); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const u = cx(i), v = cy(j); livre[j * nx + i] = (Math.abs(u) < CU && Math.abs(v) > CC - 0.1 && Math.abs(v) < CV + 0.1) ? 0 : 1; }
      const cel = (u, v) => [cl(Math.floor((u + L / 2) / passo), 0, nx - 1), cl(Math.floor((v + D / 2) / passo), 0, ny - 1)];
      /* candidatas: pontas de cada fileira do núcleo (porta na testa do núcleo, para fora) e junto do banco de elevadores (porta no corredor) */
      const cand = [];
      [-1, 1].forEach((r) => {
        const vm = r * (CC + CV) / 2, fil = r < 0 ? 'norte' : 'sul';
        cand.push({ id: fil + '-oeste', r, u0: -CU, u1: -CU + SL, ext: -1, porta: { u: -CU - 0.3, v: vm, onde: 'testa' } });
        cand.push({ id: fil + '-leste', r, u0: CU - SL, u1: CU, ext: 1, porta: { u: CU + 0.3, v: vm, onde: 'testa' } });
        cand.push({ id: fil + '-centro-oeste', r, u0: -EU - SL, u1: -EU, ext: -1, porta: { u: -EU - SL + 0.8, v: r * (CC - 0.3), onde: 'corredor' } });
        cand.push({ id: fil + '-centro-leste', r, u0: EU, u1: EU + SL, ext: 1, porta: { u: EU + SL - 0.8, v: r * (CC - 0.3), onde: 'corredor' } });
      });
      /* Dijkstra (8 vizinhos) a partir da porta de cada candidata */
      const campo = (u, v) => {
        /* [214ª] CORRIGIDO — TRAVAVA com laje grande (ex.: o predio-comercial convertido, 60 × 45 m: "Adicionar" nunca terminava). CAUSA RAIZ:
           as distâncias ficavam num Float32Array; acima de ~32 m a precisão do float32 (≈ 4·10⁻⁶) é maior que a tolerância de 10⁻⁶, então um
           vizinho "melhorava" em float64, era gravado arredondado para o MESMO valor e voltava para a fila — ciclo sem fim. Agora Float64Array
           + fila de prioridade em heap binário (antes era busca linear do menor a cada passo, O(células²)). */
        const d = new Float64Array(nx * ny).fill(1e9), [i0, j0] = cel(u, v); d[j0 * nx + i0] = 0;
        const hk = [0], hc = [j0 * nx + i0];
        const empurra = (k, c) => { let n = hk.length; hk.push(k); hc.push(c); while (n > 0) { const pp = (n - 1) >> 1; if (hk[pp] <= hk[n]) break; [hk[pp], hk[n]] = [hk[n], hk[pp]]; [hc[pp], hc[n]] = [hc[n], hc[pp]]; n = pp; } };
        const tira = () => { const k = hk[0], c = hc[0], lk = hk.pop(), lc = hc.pop(); if (hk.length) { hk[0] = lk; hc[0] = lc; let n = 0; for (;;) { const l = 2 * n + 1, r = l + 1; let m = n; if (l < hk.length && hk[l] < hk[m]) m = l; if (r < hk.length && hk[r] < hk[m]) m = r; if (m === n) break; [hk[m], hk[n]] = [hk[n], hk[m]]; [hc[m], hc[n]] = [hc[n], hc[m]]; n = m; } } return [k, c]; };
        const viz = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.4142], [1, -1, 1.4142], [-1, 1, 1.4142], [-1, -1, 1.4142]];
        while (hk.length) {
          const [dd, ci] = tira(), i = ci % nx, j = (ci - i) / nx;
          if (dd > d[ci] + 1e-6) continue;
          for (const [di, dj, c] of viz) { const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= nx || b >= ny || !livre[b * nx + a]) continue; if (di && dj && (!livre[j * nx + a] || !livre[b * nx + i])) continue; const nd = dd + c * passo; if (nd < d[b * nx + a] - 1e-6) { d[b * nx + a] = nd; empurra(nd, b * nx + a); } }
        }
        return d;
      };
      cand.forEach((c) => { c.d = campo(c.porta.u, c.porta.v); });
      const diag = Math.hypot(L, D), sepMin = Math.max(diag * NORMA.separacaoDiag, Math.min(NORMA.altoMin, diag * NORMA.altoDiag)), tabela = [];
      let melhor = null;
      for (let a = 0; a < cand.length; a++) for (let b = a + 1; b < cand.length; b++) {
        const A = cand[a], B = cand[b]; if (A.r === B.r && !(A.u1 <= B.u0 || B.u1 <= A.u0)) continue;   /* sobrepostas */
        let max = 0; for (let q = 0; q < nx * ny; q++) if (livre[q]) { const m = Math.min(A.d[q], B.d[q]); if (m < 1e8 && m > max) max = m; }
        const sep = Math.hypot(A.porta.u - B.porta.u, A.porta.v - B.porta.v), ok = sep >= sepMin && max <= NORMA.percursoMax;
        const lin = { par: A.id + ' + ' + B.id, percursoMax: Math.round(max * 10) / 10, separacao: Math.round(sep * 10) / 10, ok }; tabela.push(lin);
        if (ok && (!melhor || max < melhor.max - 0.05 || (Math.abs(max - melhor.max) <= 0.05 && sep > melhor.sep))) melhor = { a: A, b: B, max, sep };
      }
      if (!melhor) { const A = cand[0], B = cand[cand.length - 3]; melhor = { a: A, b: B, max: NaN, sep: Math.hypot(A.porta.u - B.porta.u, A.porta.v - B.porta.v) }; }
      tabela.sort((x, y) => (y.ok - x.ok) || (x.percursoMax - y.percursoMax));
      cand.forEach((c) => { delete c.d; });
      return { escolha: [melhor.a, melhor.b], percursoMax: Math.round(melhor.max * 10) / 10, separacao: Math.round(melhor.sep * 10) / 10, diag: Math.round(diag * 10) / 10, sepMin: Math.round(sepMin * 10) / 10, tabela: tabela.slice(0, 8), candidatas: cand.map((c) => c.id) };
    },
  };
  window.StairRouter = StairRouter;

  // ═════════════════════════════ 2. PLANTA ═════════════════════════════
  const CORE = { CU: 12, CV: 5, CC: 1.4, EU: 2.6, SL: 6.0 };
  /** Vãos livres de uma fileira do núcleo (r = −1 norte, +1 sul) depois de escadas e elevadores. */
  function vaos(r, ocupados) {
    const occ = ocupados.filter((o) => o.r === r).map((o) => [o.u0, o.u1]).concat([[-CORE.EU, CORE.EU]]).sort((a, b) => a[0] - b[0]), out = []; let u = -CORE.CU;
    occ.forEach(([a, b]) => { if (a - u > 0.5) out.push({ r, u0: u, u1: a }); u = Math.max(u, b); }); if (CORE.CU - u > 0.5) out.push({ r, u0: u, u1: CORE.CU });
    return out;
  }
  /** Encaixa as salas (largura desejada) nos vãos: maior primeiro, no vão que sobra menos; sobras ≥ 1,8 m viram depósito, menores alargam a sala vizinha. */
  function encher(vs, salas) {
    const livres = vs.map((v) => ({ r: v.r, u0: v.u0, u1: v.u1, cur: v.u0, salas: [] })), out = [];
    salas.slice().sort((a, b) => b.w - a.w).forEach((s) => {
      let best = null; livres.forEach((v) => { const sobra = v.u1 - v.cur - s.w; if (sobra >= -0.01 && (!best || sobra < best.sobra)) best = { v, sobra }; });
      if (!best) return; const v = best.v, sala = Object.assign({}, s, { r: v.r, u0: v.cur, u1: v.cur + s.w }); v.cur += s.w; v.salas.push(sala); out.push(sala);
    });
    livres.forEach((v) => { const sobra = v.u1 - v.cur; if (sobra >= 1.8) { const s = { id: 'deposito', nome: 'Depósito', r: v.r, u0: v.cur, u1: v.u1 }; v.salas.push(s); out.push(s); } else if (sobra > 0.01 && v.salas.length) v.salas[v.salas.length - 1].u1 = v.u1; else if (sobra > 0.01) { const s = { id: 'deposito', nome: 'Depósito', r: v.r, u0: v.cur, u1: v.u1 }; out.push(s); } });
    return out;
  }
  function planejar(b, H) {
    const L = b.largura, D = b.profundidade, area = L * D - (2 * CORE.CU) * (2 * CORE.CV), pop = Math.ceil(area / NORMA.m2PorPessoa);
    const rot = StairRouter.rotear({ L, D, CU: CORE.CU, CV: CORE.CV, CC: CORE.CC, EU: CORE.EU, SL: CORE.SL });
    const dim = StairRouter.dimensionar(H, pop, 2), esc = rot.escolha.map((c, i) => Object.assign({}, c, { n: i, nome: 'Escada ' + 'AB'[i] }));
    /* bloco vertical (alinhado em todos os andares): shaft técnico + sala elétrica + sala de telecom — no maior vão, encostado nos elevadores */
    const vs = [].concat(vaos(-1, esc), vaos(1, esc)).sort((a, c) => (c.u1 - c.u0) - (a.u1 - a.u0)), BL = 1.6 + 2.4 + 3.0;
    const v0 = vs.find((v) => v.u1 - v.u0 >= BL) || vs[0], junto = Math.abs(v0.u1 + CORE.EU) < 0.01 ? 'fim' : 'inicio';   /* lado do vão encostado nos elevadores */
    const seq = [['shaft', 'Shaft técnico', 1.6], ['eletrica', 'Sala elétrica (quadro de distribuição)', 2.4], ['telecom', 'Sala de telecomunicações (rack)', 3.0]];
    const verticais = []; let u = junto === 'fim' ? v0.u1 : v0.u0;
    seq.forEach(([id, nome, w]) => { if (junto === 'fim') { verticais.push({ id, nome, r: v0.r, u0: u - w, u1: u }); u -= w; } else { verticais.push({ id, nome, r: v0.r, u0: u, u1: u + w }); u += w; } });
    const resto = vs.map((v) => (v === v0 ? (junto === 'fim' ? { r: v.r, u0: v.u0, u1: u } : { r: v.r, u0: u, u1: v.u1 }) : v)).filter((v) => v.u1 - v.u0 > 0.5);
    return { L, D, pop, rot, dim, esc, verticais, resto, CORE };
  }
  const SALAS = {
    tipo: [{ id: 'wc_m', nome: 'Sanitário masculino', w: 4.2 }, { id: 'wc_f', nome: 'Sanitário feminino', w: 4.2 }, { id: 'copa', nome: 'Copa', w: 3.8 }, { id: 'dml', nome: 'DML (material de limpeza)', w: 2.0 }],
    terreo: [{ id: 'wc_m', nome: 'Sanitário masculino', w: 4.2 }, { id: 'wc_f', nome: 'Sanitário feminino', w: 4.2 }, { id: 'copa', nome: 'Copa dos funcionários', w: 3.8 }],
    subsolo: [{ id: 'bombas', nome: 'Casa de bombas', w: 4.0 }, { id: 'dml', nome: 'DML', w: 2.0 }],
  };

  // ═════════════════════════════ 3. GERADOR ═════════════════════════════
  const ESTACOES = 4;   /* estações de trabalho por lado (norte e sul) em cada andar-tipo */
  function gerar(F) {
    const { map, b, H, N, L, D, S, E, obj, parede, vao, id } = F, PL = planejar(b, H), { CU, CV, CC, EU } = CORE;
    const P = F.P, mundo = (u, v) => P(u, v), rot = (k) => F.rotAndar(k);
    const nnucPor = {}, npilPor = {}, salasMeta = [];
    const circuitos = F.circuitos, ligacoes = F.ligacoes;
    const el = window.Eletrica && Eletrica.dados ? Eletrica.dados(map) : (map.eletrica = map.eletrica || { ativo: true, modo: 'virtual', ligacoes: [], circuitos: [], comodos: [] }); void el;
    if (!Array.isArray(map.cabos)) map.cabos = []; if (!Array.isArray(map.pcCabos)) map.pcCabos = [];
    map.redeLan = Object.assign({}, map.redeLan || {}, { rede: '10.20.0.0', mascara: '255.255.0.0', gateway: '10.20.0.1', dhcp: '10.0.0.1', dns: '10.0.0.1', faixa: [100, 199], leases: (map.redeLan && map.redeLan.leases) || {} });
    let seqCabo = 0; const uidC = (p) => p + '_' + id.slice(-4) + '_' + (++seqCabo).toString(36);
    const pcCabo = (tipo, a, pa, bObj, pb, ex) => map.pcCabos.push(Object.assign({ id: uidC('cabo'), tipo, a: { obj: a.id, porta: pa }, b: { obj: bObj.id, porta: pb } }, ex || {}));
    const caboRede = (tipo, de, pde, lde, para, ppara, lpara, ex) => map.cabos.push(Object.assign({ id: uidC('cabo'), tipo, cor: tipo.indexOf('fibra') === 0 ? '#a855f7' : '#2f6fdb', rotulo: (ex && ex.rotulo) || '', labelID: (ex && ex.rotulo) || '', length: 0, de: { obj: de.id, porta: pde, lado: lde }, para: { obj: para.id, porta: ppara, lado: lpara }, avisos: [], conector: tipo.indexOf('fibra') === 0 ? 'LC' : 'RJ45', categoria: tipo, blindagem: 'U/UTP', padrao568A: 'B', padrao568B: 'B', linkType: 'straight' }, ex || {}));
    const W3 = (u, y, v) => { const p = mundo(u, v); return { x: p.x, y, z: p.y }; };   /* ponto 3D do mundo (pontos extras dos cabos) */
    const circ = (k, s, nome, tipo, ex) => { const c = Object.assign({ id: 'c_ac' + id.slice(-5) + '_' + k + '_' + s, quadroId: null, nome, tipo, esquema: 'mono', fase: 'RST'[(Math.abs(k) + s.length) % 3], disjuntorA: tipo === 'iluminacao' ? 10 : tipo === 'tug' ? 20 : 32, ligado: true, desarmado: false, rotas: [] }, ex || {}); circuitos.push(c); return c; };
    const ligar = (intr, lum) => ligacoes.push({ id: 'lg_' + lum.id, de: intr.id, para: lum.id });
    const ext = (o) => Object.assign({ colisaoTopo: false }, o || {});
    const H2 = H / 2;

    // ── laje do andar k com os furos certos ──
    const furosDe = (k) => {
      const hs = [], m = 0.08;
      if (k > -S) PL.esc.forEach((e) => { const land = e.ext < 0 ? e.u0 + 1.45 : e.u1 - 1.45; hs.push({ u0: Math.min(land, e.ext < 0 ? e.u1 : e.u0) + (e.ext < 0 ? 0 : m), u1: Math.max(land, e.ext < 0 ? e.u1 : e.u0) - (e.ext < 0 ? m : 0), v0: e.r < 0 ? -CV + m : CC + m, v1: e.r < 0 ? -CC - m : CV - m }); });
      if (k > -S && k < N) {
        [[-EU, 0], [0, EU]].forEach(([a, c]) => [-1, 1].forEach((r) => hs.push({ u0: a + m, u1: c - m, v0: r < 0 ? -CV + m : CC + m, v1: r < 0 ? -CC - m : CV - m })));
        const sh = PL.verticais[0]; hs.push({ u0: sh.u0 + m, u1: sh.u1 - m, v0: sh.r < 0 ? -CV + m : CC + m, v1: sh.r < 0 ? -CC - m : CV - m });
      }
      if (S > 0 && k > -S && k <= 0) hs.push({ u0: RAMPA.u0, u1: RAMPA.u1, v0: RAMPA.v0, v1: RAMPA.v1 });
      return hs;
    };
    const RAMPA = { u0: L / 2 - 4.6, u1: L / 2 - 0.4, v0: -10, v1: 8 };
    const lajes = (k) => F.subtrair({ u0: -L / 2, u1: L / 2, v0: -D / 2, v1: D / 2 }, furosDe(k)).forEach((R, i) => {
      const p = mundo((R.u0 + R.u1) / 2, (R.v0 + R.v1) / 2); F.contar();
      Mapping.addObject(map, p.x, p.y, 'piso', Object.assign({ edificioId: id, edificio: { andar: k, papel: 'laje' }, piso: 0, semY0: true, angulo: b.ang, elevacao: r3(k * H), largura: r3(R.u1 - R.u0), profundidade: r3(R.v1 - R.v0), altura: E, forma: 'retangulo', nome: 'Laje ' + rot(k) + ' (' + (i + 1) + ')' }));
    });
    // ── estrutura: pilares de periferia e vigas de borda ──
    const nU = Math.max(2, Math.round((L - 1.2) / 7.5)), nV = Math.max(2, Math.round((D - 1.2) / 7.5)), pilaresUV = [];
    for (let i = 0; i <= nU; i++) for (let j = 0; j <= nV; j++) { if (i > 0 && i < nU && j > 0 && j < nV) continue; pilaresUV.push([-L / 2 + 0.6 + i * (L - 1.2) / nU, -D / 2 + 0.6 + j * (D - 1.2) / nV]); }
    const estrutura = (k) => {
      pilaresUV.forEach(([u, v]) => obj(k, 'pilar', 'pilar', u, v, 0, { modelo: 'concreto_30x30', largura: 0.5, profundidade: 0.5, altura: r3(H - E) }));
      npilPor[k] = pilaresUV.length;
      [[0, -D / 2 + 0.6, 0, L - 1.2], [0, D / 2 - 0.6, 0, L - 1.2], [-L / 2 + 0.6, 0, PI / 2, D - 1.2], [L / 2 - 0.6, 0, PI / 2, D - 1.2]].forEach(([u, v, a, c]) => obj(k, 'viga', 'viga', u, v, a, { modelo: 'concreto', largura: r3(c), profundidade: 0.25, altura: 0.5, elevacao: r3(H - 0.5) }));
    };
    // ── núcleo (paredes de concreto, contam na integridade) ──
    const COR_NUC = [206, 202, 194];
    const nucleo = (k, salas, comPortas) => {
      let n = 0; const nuc = (u1, v1, u2, v2, nome, ex) => { n++; return parede(k, 'nucleo', u1, v1, u2, v2, Object.assign({ nome: nome + ' — ' + rot(k), colorRGB: COR_NUC, material: 'concreto' }, ex || {})); };
      const fundos = [nuc(-CU, -CV, CU, -CV, 'Núcleo (fundo norte)'), nuc(-CU, CV, CU, CV, 'Núcleo (fundo sul)')];
      const testas = {};
      [-1, 1].forEach((r) => [-1, 1].forEach((s) => { const v1 = r < 0 ? -CV : CC, v2 = r < 0 ? -CC : CV; testas[r + ',' + s] = nuc(s * CU, v1, s * CU, v2, 'Testa do núcleo ' + (r < 0 ? 'norte' : 'sul') + (s < 0 ? ' oeste' : ' leste')); }));
      /* divisórias entre módulos e face do corredor de cada módulo */
      const modulos = [].concat(PL.esc.map((e) => ({ tipo: 'escada', e, r: e.r, u0: e.u0, u1: e.u1, nome: e.nome })), [[-EU, 0], [0, EU]].flatMap(([a, c], i) => [-1, 1].map((r) => ({ tipo: 'elevador', n: (r < 0 ? 0 : 2) + i, r, u0: a, u1: c, nome: 'Poço do elevador ' + String.fromCharCode(65 + (r < 0 ? 0 : 2) + i) }))), salas);
      const bordas = new Set(); const frentes = [];
      modulos.forEach((m) => {
        [m.u0, m.u1].forEach((u) => { const key = m.r + ':' + r3(u); if (bordas.has(key) || Math.abs(Math.abs(u) - CU) < 0.01) return; bordas.add(key); nuc(u, m.r * CC, u, m.r * CV, 'Divisa ' + (m.nome || '')); });
        const fr = nuc(m.u0, m.r * CC, m.u1, m.r * CC, 'Face do corredor — ' + (m.nome || '')); frentes.push({ m, w: fr });
      });
      if (comPortas) frentes.forEach(({ m, w }) => {
        const L0 = m.u1 - m.u0, t = (u) => (w.x1 === w.x2 && w.y1 === w.y2) ? 0 : Math.abs(u - m.u0);
        if (m.tipo === 'elevador') vao(k, w, L0 / 2, 'addDoor', { tipo: 'metal', largura: 1.0, altura: r3(2.1 + E), nome: 'Porta de pavimento — elevador ' + String.fromCharCode(65 + m.n) + ' — ' + rot(k), edificioElev: m.n });
        else if (m.tipo !== 'escada' && m.id !== 'shaft_fechado') vao(k, w, m.id === 'shaft' ? L0 / 2 : Math.min(L0 / 2, 0.9), 'addDoor', { largura: m.id === 'telecom' || m.id === 'eletrica' || m.id === 'bombas' ? 0.9 : 0.8, altura: r3(2.1 + E), nome: (m.nome || 'Sala') + ' — ' + rot(k), tipo: m.id === 'eletrica' || m.id === 'telecom' || m.id === 'shaft' || m.id === 'bombas' ? 'metal' : undefined });
        void t;
      });
      /* escadas: porta corta-fogo P-90 na testa (para fora do núcleo) */
      if (comPortas) PL.esc.forEach((e) => { const w = testas[e.r + ',' + e.ext]; vao(k, w, (CV - CC) / 2, 'addDoor', { tipo: 'metal', largura: 0.9, altura: r3(2.1 + E), nome: 'PCF P-90 — ' + e.nome + ' — ' + rot(k) }); });
      nnucPor[k] = n; void fundos; return { testas };
    };
    // ── escada em U de um andar (2 lances + patamar intermediário) ──
    const lanceEscada = (k, e) => {
      const d = PL.dim, ee = e.ext, land = ee < 0 ? e.u0 + 1.45 : e.u1 - 1.45, dir = -ee, run = d.percurso, inner = ee < 0 ? e.u1 : e.u0;
      const larg = 1.55, vf = e.r * (CC + 0.1 + larg / 2), vb = e.r * (CV - 0.1 - larg / 2);
      obj(k, 'escada', 'escada', land + dir * run / 2, vf, ee * PI / 2, { escadaModelo: 'padrao', largura: larg, profundidade: run, escadaDegraus: d.porLance, alturaEscada: H2, altura: H2, nome: e.nome + ' — 1º lance — ' + rot(k) });
      const ilU0 = land + dir * run, ilC = (ilU0 + inner) / 2, ilL = Math.abs(inner - ilU0);
      obj(k, 'patamar', 'piso', ilC, e.r * (CC + CV) / 2, 0, { largura: r3(ilL - 0.05), profundidade: r3(CV - CC - 0.12), altura: E, elevacao: r3(H2), nome: e.nome + ' — patamar intermediário — ' + rot(k) });
      obj(k, 'escada', 'escada', land + dir * run / 2, vb, -ee * PI / 2, { escadaModelo: 'padrao', largura: larg, profundidade: run, escadaDegraus: d.porLance, alturaEscada: H2, altura: H2, elevacao: r3(E + H2), nome: e.nome + ' — 2º lance — ' + rot(k) });
      parede(k, 'escada-bomba', land, e.r * (CC + CV) / 2, land + dir * run, e.r * (CC + CV) / 2, { espessura: 0.1, nome: e.nome + ' — parede entre lances — ' + rot(k), colorRGB: [214, 211, 205] });
      obj(k, 'extintor', 'extintor', land + dir * 0.4, e.r * (CC + 0.177), e.r < 0 ? PI : 0, ext({ modelo: 'pqs4', elevacao: r3(E + 1.0), nome: 'Extintor PQS 4 kg — ' + e.nome + ' — ' + rot(k) }));
      const pu = e.ext < 0 ? -CU - 0.09 : CU + 0.09; obj(k, 'placa', 'placa-saida', pu, e.r * (CC + CV) / 2, e.ext < 0 ? PI / 2 : -PI / 2, ext({ modelo: 'led', elevacao: r3(E + 2.25), nome: 'SAÍDA — ' + e.nome + ' — ' + rot(k) }));
    };
    // ── shaft técnico (prumadas) ──
    const sh = PL.verticais[0], shU = (sh.u0 + sh.u1) / 2, shV = sh.r * (CC + CV) / 2;
    const prumadas = (k) => {
      obj(k, 'busway', 'busway', shU - 0.45, shV + sh.r * 1.2, 0, { modelo: 'vertical_1000a', elevacao: 0, altura: H, nome: 'Busway 1000 A — trecho ' + rot(k) });
      obj(k, 'prumada-agua', 'tubo-agua', shU + 0.4, shV + sh.r * 1.25, 0, { modelo: 'prumada_pvc60', elevacao: 0, altura: H, nome: 'Prumada de água fria DN 60 — trecho ' + rot(k) });
      if (k >= 0) {
        obj(k, 'prumada-dados', 'prumada-dados', shU - 0.45, shV - sh.r * 1.2, PI, { modelo: 'leito_vertical_300', elevacao: 0, altura: H, nome: 'Leito de dados (fibra do backbone) — trecho ' + rot(k) });
        obj(k, 'esgoto', 'tubo-agua', shU + 0.4, shV, 0, { modelo: 'queda_esgoto_100', elevacao: 0, altura: H, nome: 'Tubo de queda de esgoto DN 100 — trecho ' + rot(k) });
        obj(k, 'agua-gelada', 'tubo-agua', shU + 0.25, shV - sh.r * 1.2, 0, { modelo: 'agua_gelada_80', elevacao: 0, altura: H, nome: 'Prumada de água gelada DN 80 — trecho ' + rot(k) });
      }
    };
    // ── iluminação de um retângulo (grade) ligada a um interruptor ──
    const lumGrade = (k, u0, u1, v0, v1, passo, intr, ex) => {
      const nu = Math.max(1, Math.round((u1 - u0) / passo)), nv = Math.max(1, Math.round((v1 - v0) / passo)), out = [];
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const lu = obj(k, 'luminaria', 'luminaria', u0 + (i + 0.5) * (u1 - u0) / nu, v0 + (j + 0.5) * (v1 - v0) / nv, 0, Object.assign({ modelo: 'painel_6060', elevacao: H, largura: 0.595, profundidade: 0.595, altura: 0.034, eletrica: { potencia: 36 } }, ex || {})); if (intr) ligar(intr, lu); out.push(lu); }
      return out;
    };
    const interruptor = (k, u, v, a, c, nome) => obj(k, 'interruptor', 'interruptor', u, v, a, { elevacao: r3(E + 1.1), nome: nome + ' — ' + rot(k), eletrica: { circuitoId: c.id, ligado: true } });
    const tomada = (k, u, v, a, c, nome, elev) => obj(k, 'tomada', 'tomada-dupla', u, v, a, { elevacao: r3(E + (elev == null ? 0.3 : elev)), nome: (nome || 'Tomada') + ' — ' + rot(k), eletrica: { circuitoId: c.id, potencia: 200 } });
    /* posição na face interna de uma parede de sala do núcleo: u ao longo, recuo para dentro da sala */
    const dentro = (s, du, dv) => ({ u: s.u0 + du, v: s.r * (CC + dv) });

    // ── quadro de distribuição do andar (sala elétrica) e circuitos ──
    const salaEl = PL.verticais[1], salaTR = PL.verticais[2];
    const quadro = (k, nomeQ, geralA) => {
      const q = obj(k, 'quadro', 'quadro-distribuicao', (salaEl.u0 + salaEl.u1) / 2, salaEl.r * (CV - 0.12), salaEl.r < 0 ? 0 : PI, { nome: nomeQ + ' (' + rot(k) + ')', elevacao: r3(E + 1.2), eletrica: { nomeQuadro: nomeQ, geralA: geralA || 100, sistema: 'tri', fn: 127, ff: 220, ligado: true } });
      return q;
    };
    const fechaCircuitos = (q, lista) => lista.forEach((c) => { c.quadroId = q.id; });
    const luzSalaNucleo = (k, s, c) => { const it = interruptor(k, s.u0 + 0.35, s.r * (CC + 0.12), s.r < 0 ? PI : 0, c, 'Interruptor — ' + s.nome); const lu = obj(k, 'luminaria', 'luminaria', (s.u0 + s.u1) / 2, s.r * (CC + CV) / 2, 0, { modelo: 'plafon_led', elevacao: H, eletrica: { potencia: 18 } }); ligar(it, lu); return lu; };

    // ── sala de telecom (rack, patch panel, switch, eletrocalha) ──
    const racks = {};
    const telecom = (k, cs, opc) => {
      const s = salaTR, ru = s.u0 + 0.9, rv = s.r * (CV - 0.45), a = s.r < 0 ? 0 : PI;
      const rack = obj(k, 'rack', 'rack', ru, rv, a, { rackUs: 24, rackProfundidade: 600, elevacao: E, nome: 'Rack 19" 24U — ' + rot(k), rackCableEntry: 'top', rackCableExitAlignment: 'center', forma: 'retangulo' });
      const pp = obj(k, 'patchpanel', opc.pp48 ? 'patchpanel48' : 'patchpanel24', ru, rv, a, { nome: 'Patch panel ' + (opc.pp48 ? 48 : 24) + 'p Cat6 — ' + rot(k), rede: { ligado: false, hostname: '', portas: {}, categoria: 'cat6', blindagem: 'U/UTP' } });
      const sw = obj(k, 'switch', opc.sw48 ? 'switch48' : 'switch24', ru, rv, a, { nome: 'Switch ' + (opc.sw48 ? 48 : 24) + 'p PoE — ' + rot(k), rede: { ligado: true, hostname: 'SW-' + (k < 0 ? 'S' + -k : String(k).padStart(2, '0')), portas: {}, poe: true } });
      if (window.RedeEquip && RedeEquip.instalarNoRack) { RedeEquip.instalarNoRack(map, pp, rack, 2); RedeEquip.instalarNoRack(map, sw, rack, opc.pp48 ? 5 : 4); }
      tomada(k, ru + 0.7, s.r * (CV - 0.09), a, cs.rack, 'Tomada do rack (circuito exclusivo)', 0.4);
      luzSalaNucleo(k, s, cs.luzNucleo);
      /* eletrocalha perfurada sobre o forro: da sala de telecom pelo corredor até as duas pontas do núcleo */
      const yE = H - 0.25;
      obj(k, 'eletrocalha', 'eletrocalha', (s.u0 + s.u1) / 2, s.r * (CC + CV) / 2, PI / 2, ext({ modelo: 'perfurada', largura: r3(CV - CC), profundidade: 0.2, altura: 0.1, elevacao: r3(yE), nome: 'Eletrocalha perfurada 200 × 100 (saída do rack) — ' + rot(k) }));
      obj(k, 'eletrocalha', 'eletrocalha', 0, 0, 0, ext({ modelo: 'perfurada', largura: r3(2 * CU), profundidade: 0.2, altura: 0.1, elevacao: r3(yE), nome: 'Eletrocalha perfurada 200 × 100 (corredor do núcleo) — ' + rot(k) }));
      racks[k] = { rack, pp, sw, yE, portaLivre: 1, swPorta: 1 };
      return racks[k];
    };
    /* [378ª] CAMINHO DOS CABOS DE REDE. A lista de pontos ia do rack para a tomada, mas o cabo é desenhado a partir da tomada: ele cruzava o andar em linha
       reta até o rack, voltava pelo caminho inteiro e cruzava as salas de novo; e o das câmeras não tinha caminho nenhum, ia reto pelo ar até o switch
       (visto nas fotos das salas 101 a 108 do projeto). Agora a rota sai do ponto e segue sempre em esquadro: corredor em volta do núcleo, hall dos
       elevadores e sala de telecom. O que fica em mesa ou parede passa por dentro do piso; câmera e ponto alto, por cima do forro, na eletrocalha. */
    const rotaRede = (k, u, v, y) => {
      const s = salaTR, um = s.u0 + 0.7, cu = CU + 1.2, cv = CV + 0.35, sv = v < 0 ? -1 : 1, P = [[u, v]];
      if (Math.abs(v) > CV) { const lado = u >= -um ? 1 : -1; if (Math.abs(u) > CU + 2.4 && Math.abs(v) < cv + 0.1) P.push([Math.sign(u) * cu, v], [Math.sign(u) * cu, 0]); else P.push([u, sv * cv], [lado * cu, sv * cv], [lado * cu, 0]); }
      else if (Math.abs(u) > CU) { const lado = u < 0 ? -1 : 1; P.push([lado * cu, v], [lado * cu, 0]); }
      else P.push([u, 0]);
      P.push([um, 0]); return P.filter((p, i) => !i || Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) > 0.04).map(([a, c]) => Object.assign(W3(a, y, c), { reto: true }));
    };
    /** dentro do rack: atrás dos equipamentos ('tras') ou pela lateral da frente ('frente'), do nível y até a altura do equipamento */
    const noRack = (eq, lado, y) => { const s = salaTR, ru = s.u0 + 0.9, rv = s.r * (CV - 0.45), q = lado === 'tras' ? [ru - 0.2, rv + s.r * 0.22] : [ru + 0.27, rv - s.r * 0.36]; return [W3(q[0], y, q[1]), W3(q[0], r3((+eq.elevacao || 0) + 0.03), q[1])].map((p) => Object.assign(p, { reto: true })); };
    /** da tomada (de mesa ou de parede) até a traseira do patch panel, por dentro do piso; desce 10 cm atrás dela: por trás do tampo ou por dentro da parede */
    const rotaPiso = (k, esp, R) => { const y = k * H + E * 0.5, a = +esp.angulo || 0, x = esp.x + Math.sin(a) * 0.1, z = esp.y - Math.cos(a) * 0.1, q = b ? window.ModularBuildingEngine.paraLocal(b, x, z) : { u: x, v: z }, yT = r3((+esp.elevacao || k * H + E + 0.8) + 0.02); return [Object.assign(W3(q.u, yT, q.v), { reto: true })].concat(rotaRede(k, q.u, q.v, r3(y)), noRack(R.pp, 'tras', r3(y))); };
    /** da câmera (ou outro ponto alto) até a frente do switch, por cima do forro. O rack pode estar no andar de cima ou no de baixo: a mudança de nível é no shaft */
    const rotaAlta = (k, u, v, yo, R, kr) => {
      const y = r3(k * H + H - 0.25), dentro = [Math.max(-L / 2 + 0.35, Math.min(L / 2 - 0.35, u)), Math.max(-D / 2 + 0.35, Math.min(D / 2 - 0.35, v))], P = []; if (Math.hypot(dentro[0] - u, dentro[1] - v) > 0.02) P.push(Object.assign(W3(dentro[0], yo, dentro[1]), { reto: true }));   /* peça do lado de fora: entra pela parede na altura dela */
      P.push(...rotaRede(k, dentro[0], dentro[1], y)); const yr = r3(kr * H + H - 0.25); if (kr !== k) P.push(Object.assign(W3(shU - 0.45, y, 0), { reto: true }), Object.assign(W3(shU - 0.45, y, shV), { reto: true }), Object.assign(W3(shU - 0.45, yr, shV), { reto: true }), Object.assign(W3(shU - 0.45, yr, 0), { reto: true }));
      return P.concat(noRack(R.sw, 'frente', yr));
    };
    /** cabo horizontal espelho → patch panel + patch cord patch panel → switch */
    const cabear = (k, esp, rotulo) => {
      const R = racks[k]; if (!R) return; const n = R.portaLivre++;
      caboRede('cat6', esp, 1, 'tras', R.pp, n, 'tras', { rotulo: rotulo, pontosExtras: rotaPiso(k, esp, R) });
      caboRede('cat6', R.pp, n, 'frente', R.sw, R.swPorta++, 'frente', { rotulo: 'PC-' + rotulo });
    };

    // ── estação de trabalho completa (mesa, cadeira, PC de verdade com cabos, tomadas de mesa) ──
    let nPC = 0;
    const estacao = (k, u, v, a, cs, nome) => {
      const ca = Math.cos(a), sa = Math.sin(a), L2 = (lx, lz) => ({ u: u + lx * ca - lz * sa, v: v + lx * sa + lz * ca });
      const at = (lx, lz) => L2(lx, lz), ob = (papel, tipo, lx, lz, da, ex) => { const p = at(lx, lz); const o = obj(k, papel, tipo, p.u, p.v, a + (da || 0), ex); o._u = p.u; o._v = p.v; return o; };
      ob('mobiliario', 'mesa', 0, 0, 0, { modelo: 'escritorio160' });
      ob('mobiliario', 'cadeira', 0, 0.75, PI, { modelo: 'executiva_tela' });
      nPC++; const tag2 = (k < 0 ? 'S' + -k : String(k).padStart(2, '0')) + '-' + String(nPC % 100).padStart(2, '0');
      const ip = '10.20.' + (k + 10) + '.' + (20 + (nPC % 200));
      const pc = ob('pc', 'pc_gabinete', 0.62, -0.05, 0, { elevacao: E, largura: 0.215, profundidade: 0.44, altura: 0.47, nome: 'PC ' + tag2 + ' — ' + (nome || rot(k)), pc: { ligado: false, rede: { modo: 'estatico', ip, mascara: '255.255.0.0', gateway: '10.20.0.1', dns: '10.0.0.1', hostname: 'PC-' + tag2 } } });
      const mon = ob('pc', 'pc_monitor', 0, -0.2, 0, { elevacao: r3(E + 0.75), largura: 0.55, profundidade: 0.2, altura: 0.46, nome: 'Monitor ' + tag2, pc: { modelo: 'mon_238_fhd' } });
      const tec = ob('pc', 'pc_teclado', 0, 0.14, 0, { elevacao: r3(E + 0.75), largura: 0.44, profundidade: 0.14, altura: 0.03, nome: 'Teclado ' + tag2 });
      const mou = ob('pc', 'pc_mouse', 0.34, 0.14, 0, { elevacao: r3(E + 0.75), largura: 0.062, profundidade: 0.112, altura: 0.025, nome: 'Mouse ' + tag2 });
      const tom = ob('tomada', 'tomada-dupla', -0.62, -0.36, 0, { elevacao: r3(E + 0.75), nome: 'Tomada de mesa ' + tag2, eletrica: { circuitoId: cs.tug.id, potencia: 250 } });
      const esp = ob('rede', 'espelho2', -0.48, -0.36, 0, { elevacao: r3(E + 0.75), nome: 'Tomada de rede ' + tag2 + ' (EP-2)', rede: { ligado: false, hostname: '', portas: {}, categoria: 'cat6', blindagem: 'U/UTP' } });
      pcCabo('ac', pc, 'ac', tom, 's1'); pcCabo('ac', mon, 'ac', tom, 's2'); pcCabo('hdmi', mon, 'hdmi1', pc, 'hdmi_gpu1'); pcCabo('usb', tec, 'usb', pc, 'usb1'); pcCabo('usb', mou, 'usb', pc, 'usb2'); pcCabo('rj45', pc, 'rj45', esp, 'p1');
      cabear(k, esp, 'PT-' + tag2);
      return pc;
    };
    // ── câmera speed dome PTZ que gira de um lado para o outro (ronda) ──
    const cameras = [];
    const camera = (k, u, v, a, nome, sw, porta) => {
      const c = obj(k, 'camera', 'cftv_ptz', u, v, a, ext({ elevacao: r3(H - 0.35), nome: 'Câmera PTZ — ' + nome + ' — ' + rot(k), cftv: { pan: 0, tilt: 22, zoom: 1, ronda: { ativa: true, amplitude: 70, periodo: 22 }, gravacao: { modo: 'continua', dias: 30, resolucao: '2560×1440' } }, rede: { ip: '10.20.250.' + (10 + cameras.length), mascara: '255.255.0.0', gateway: '10.20.0.1', hostname: ('CAM-' + (k < 0 ? 'S' + -k : k) + '-' + cameras.length).slice(0, 15) } }));
      cameras.push(c); if (sw) { const kr = Object.keys(racks).find((q) => racks[q].sw === sw); pcCabo('rj45', c, 'rj45', sw, 'p' + porta, kr != null ? { pontosExtras: rotaAlta(k, u, v, r3(k * H + H - 0.3), racks[kr], +kr) } : null); }
      return c;
    };
    // ── fan coil de água gelada + termostato ──
    const fancoil = (k, u, v, c, nome) => obj(k, 'fancoil-ag', 'fancoil', u, v, 0, ext({ elevacao: r3(H - 0.32), nome: 'Fan coil cassete — ' + nome + ' — ' + rot(k), hvac: { ligado: true, setpoint: 23, capacidade: 10500, ligacao: 'virtual' }, eletrica: { circuitoId: c.id, potencia: 180, ligado: true } }));
    const termostato = (k, u, v, a, nome) => obj(k, 'termostato', 'termostato', u, v, a, ext({ elevacao: r3(E + 1.5), nome: 'Termostato — ' + nome + ' — ' + rot(k), hvac: { ligado: true, setpoint: 23 } }));

    // ── sanitários, copa, DML, depósito (dentro das salas do núcleo) ──
    const ramal = (k) => obj(k, 'ramal-agua', 'tubo-agua', 0, sh.r * (CV - 0.4), 0, ext({ modelo: 'pvc32', largura: r3(2 * CU - 1), elevacao: r3(H - 0.4), nome: 'Ramal de água fria DN 32 — ' + rot(k) }));
    const salaNucleo = (k, s, cs) => {
      const cu = (s.u0 + s.u1) / 2, cv = s.r * (CC + CV) / 2, fundo = s.r * (CV - 0.16),   /* [378ª] a pia e o tanque das salas do lado norte ficavam atravessados na parede (o recuo ia sempre para o sul) */
        aF = s.r < 0 ? 0 : PI, W = s.u1 - s.u0;
      if (s.id === 'wc_m' || s.id === 'wc_f') {
        obj(k, 'piso-banheiro', 'piso_lajotado', cu, cv, 0, { largura: r3(W - 0.15), profundidade: r3(CV - CC - 0.15) });
        const nV = s.id === 'wc_f' ? 3 : 2; for (let i = 0; i < nV; i++) { const u = s.u1 - 0.55 - i * 0.95; obj(k, 'vaso', 'vaso_valvula', u, s.r * (CV - 0.36), aF); obj(k, 'divisoria', 'divisoria_sanitaria', u - 0.47, s.r * (CV - 0.85), PI / 2); }
        if (s.id === 'wc_m') [0, 1].forEach((i) => obj(k, 'mictorio', 'mictorio_louca', s.u0 + 0.5 + i * 0.7, s.r * (CV - 0.2), aF));
        obj(k, 'bancada', 'bancada_cubas', s.u1 - 1.0, s.r * (CC + 0.4), aF + PI);   /* [239ª] longe da porta (u0 + 0,9): a bancada tapava a entrada do sanitário */
        obj(k, 'ralo', 'ralo_sifonado', cu, cv, 0);
        luzSalaNucleo(k, s, cs.luzNucleo);
      } else if (s.id === 'copa') {
        obj(k, 'pia', 'pia', s.u0 + 1.0, fundo - s.r * 0.2, aF, { modelo: 'cozinha' });
        obj(k, 'mobiliario', 'geladeira', s.u1 - 0.45, fundo - s.r * 0.25, aF, { modelo: 'duplex' });
        obj(k, 'mobiliario', 'micro-ondas', s.u0 + 1.9, fundo - s.r * 0.2, aF, { modelo: 'mo20', elevacao: r3(E + 0.92) });
        obj(k, 'mobiliario', 'cafeteira', s.u0 + 0.35, fundo - s.r * 0.2, aF, { modelo: 'eletrica', elevacao: r3(E + 0.92) });
        obj(k, 'mobiliario', 'bebedouro', s.u1 - 0.3, s.r * (CC + 0.4), aF + PI, { modelo: 'purificador' });
        obj(k, 'mobiliario', 'mesa', cu, cv + s.r * 0.15, 0, { modelo: 'reuniao_redonda', largura: 0.9, profundidade: 0.9 });
        [-1, 1].forEach((q) => obj(k, 'mobiliario', 'cadeira', cu + q * 0.75, cv + s.r * 0.15, q < 0 ? -PI / 2 : PI / 2, { modelo: 'plastica' }));   /* [239ª] voltadas para a mesa */
        obj(k, 'mobiliario', 'lixeira', s.u0 + 0.3, s.r * (CC + 0.3), 0, { modelo: 'pedal_inox' });
        tomada(k, s.u0 + 1.6, s.r * (CV - 0.09), aF, cs.tugCopa, 'Tomada da bancada (copa)', 1.1);
        luzSalaNucleo(k, s, cs.luzNucleo);
      } else if (s.id === 'dml') {
        obj(k, 'pia', 'pia', cu, fundo - s.r * 0.2, aF, { modelo: 'tanque' }); obj(k, 'mobiliario', 'armario', s.u0 + 0.35, cv, PI / 2, { modelo: 'aco_baixo' });
        luzSalaNucleo(k, s, cs.luzNucleo);
      } else if (s.id === 'deposito') {
        obj(k, 'mobiliario', 'estante', cu, fundo - s.r * 0.25, aF, { modelo: 'aco5_caixas' }); luzSalaNucleo(k, s, cs.luzNucleo);
      } else if (s.id === 'bombas') {
        [-0.6, 0.6].forEach((d, i) => obj(k, 'bomba', 'motor-trifasico', cu + d, cv, 0, { modelo: 'motobomba', nome: 'Motobomba de recalque ' + (i + 1) + ' (reservatório inferior → superior)' }));
        luzSalaNucleo(k, s, cs.luzNucleo);
      }
    };
    /* sala fechada nas bordas do andar (reunião, diretoria, CCO...) — 2 paredes de drywall + porta, interruptor, luzes, fan coil, termostato */
    const salaBorda = (k, u0, u1, v0, v1, nome, cs, porta) => {
      const su = u0 < 0 ? 1 : -1, sv = v0 < 0 ? 1 : -1, uI = su > 0 ? u1 : u0, vI = sv > 0 ? v1 : v0;   /* lados internos */
      const wU = parede(k, 'divisoria', uI, v0, uI, v1, { material: 'drywall', espessura: 0.1, nome: nome + ' (parede lateral) — ' + rot(k), colorRGB: [236, 236, 232] });
      const wV = parede(k, 'divisoria', u0, vI, u1, vI, { material: 'drywall', espessura: 0.1, nome: nome + ' (parede frontal) — ' + rot(k), colorRGB: [236, 236, 232] });
      void wU; const tp = Math.abs(u1 - u0) - 1.2; vao(k, wV, su > 0 ? tp : 1.2, 'addDoor', { largura: 0.9, altura: r3(2.1 + E), nome: nome + ' — porta — ' + rot(k) });
      const pu = su > 0 ? u1 - 1.95 : u0 + 1.95, it = interruptor(k, pu, vI - sv * 0.08, sv > 0 ? PI : 0, cs.luzSalas, 'Interruptor — ' + nome);
      lumGrade(k, u0 + 0.6, u1 - 0.6, v0 + 0.6, v1 - 0.6, 3.0, it);
      fancoil(k, (u0 + u1) / 2, (v0 + v1) / 2, cs.ar, nome); termostato(k, uI - su * 0.08, (v0 + v1) / 2 + 0.8, su > 0 ? PI / 2 : -PI / 2, nome);
      tomada(k, uI - su * 0.08, (v0 + v1) / 2 - 1, su > 0 ? PI / 2 : -PI / 2, cs.tug, 'Tomada — ' + nome);
      salasMeta.push({ nome, u: (u0 + u1) / 2, v: (v0 + v1) / 2, andar: k });
      void porta; return { u0, u1, v0, v1, cu: (u0 + u1) / 2, cv: (v0 + v1) / 2 };
    };
    const reuniao = (k, R, n) => { obj(k, 'mobiliario', 'mesa', R.cu, R.cv, 0, { modelo: n > 6 ? 'reuniao_8' : 'reuniao_redonda' }); const m = n > 6 ? 4 : 3; for (let i = 0; i < m; i++) [-1, 1].forEach((q) => obj(k, 'mobiliario', 'cadeira', R.cu + (i - (m - 1) / 2) * 0.75, R.cv + q * 0.85, q > 0 ? PI : 0, { modelo: 'interlocutor' })); };

    // ═══════════ CIRCUITOS de um andar ═══════════
    const circuitosAndar = (k, tipoAndar) => {
      const cs = {
        luzN: circ(k, 'ln', 'Iluminação — zona norte', 'iluminacao'), luzS: circ(k, 'ls', 'Iluminação — zona sul', 'iluminacao'), luzO: circ(k, 'lo', 'Iluminação — zona oeste', 'iluminacao'), luzL: circ(k, 'll', 'Iluminação — zona leste', 'iluminacao'),
        luzSalas: circ(k, 'lsa', 'Iluminação — salas fechadas', 'iluminacao'), luzNucleo: circ(k, 'lnu', 'Iluminação — núcleo (corredor, sanitários, copa, salas técnicas)', 'iluminacao'),
        tug: circ(k, 'tug', 'Tomadas — estações de trabalho (TUG)', 'tug', { disjuntorA: 25 }), tugCopa: circ(k, 'tco', 'Tomadas — copa (TUG 20 A)', 'tug'),
        ar: circ(k, 'ar', 'Ar-condicionado — fan coils (TUE)', 'tue', { esquema: 'bi', fase: 'RS', disjuntorA: 32 }), rack: circ(k, 'rk', 'Rack de telecom (TUE exclusiva)', 'tue', { disjuntorA: 16 }),
      };
      if (tipoAndar === 'subsolo') { cs.garagem = circ(k, 'gar', 'Iluminação — garagem (24 h)', 'iluminacao'); }
      return cs;
    };

    // ═══════════ SUBSOLOS ═══════════
    const subsolo = (k) => {
      estrutura(k); lajes(k);
      ['N', 'L', 'S', 'O'].forEach((n, i) => { const s = [[-L / 2, -D / 2, L / 2, -D / 2], [L / 2, -D / 2, L / 2, D / 2], [L / 2, D / 2, -L / 2, D / 2], [-L / 2, D / 2, -L / 2, -D / 2]][i]; parede(k, 'arrimo', s[0], s[1], s[2], s[3], { material: 'concreto', espessura: 0.3, colorRGB: [168, 170, 172], nome: 'Muro de arrimo ' + n + ' — ' + rot(k) }); });
      const salas = encher(PL.resto, k === -S ? SALAS.subsolo : [{ id: 'dml', nome: 'DML', w: 2.0 }]);
      const salasEl = PL.verticais.concat(salas).map((s) => (s.id === 'eletrica' && k === -1 ? Object.assign({}, s, { nome: 'QGBT — quadro geral e medição' }) : s.id === 'telecom' ? Object.assign({}, s, { nome: 'Sala técnica' }) : s));
      nucleo(k, salasEl, true);
      PL.esc.forEach((e) => lanceEscada(k, e)); prumadas(k);
      const cs = circuitosAndar(k, 'subsolo'), q = quadro(k, k === -1 ? 'QGBT' : 'QD-S' + -k, k === -1 ? 630 : 100);
      salas.forEach((s) => salaNucleo(k, s, cs)); ramal(k);
      salasEl.filter((s) => s.id === 'eletrica' || s.id === 'telecom').forEach((s) => luzSalaNucleo(k, s, cs.luzNucleo));
      /* rampa desta laje para baixo (k → k−1) — a de cima (k+1 → k) chega no fundo da faixa */
      if (k > -S) obj(k - 1, 'rampa', 'rampa-veicular', (RAMPA.u0 + RAMPA.u1) / 2, (RAMPA.v0 + RAMPA.v1) / 2, 0, { modelo: 'reta20', largura: r3(RAMPA.u1 - RAMPA.u0), profundidade: r3(RAMPA.v1 - RAMPA.v0), altura: H, elevacao: E, nome: 'Rampa ' + rot(k) + ' → ' + rot(k - 1) });
      /* vagas: fileira norte e sul (5 m) e oeste; corredores de 6 m; PcD perto dos elevadores */
      const vagas = [];
      const vaga = (u, v, a, modelo) => { const o = obj(k, 'vaga', 'vaga-estacionamento', u, v, a, ext({ modelo: modelo || 'carro', largura: 2.5, profundidade: 5.0, altura: 0.01, nome: 'Vaga ' + (vagas.length + 1) + ' — ' + rot(k) })); vagas.push(o); return o; };
      for (let u = -L / 2 + 1.75; u < RAMPA.u0 - 1.3; u += 2.5) { vaga(u, -D / 2 + 2.6, 0, Math.abs(u) < 3 ? 'pcd' : 'carro'); vaga(u, D / 2 - 2.6, PI, Math.abs(u) < 3 ? 'idoso' : 'carro'); }
      for (let v = -D / 2 + 6.5; v < D / 2 - 6.4; v += 2.5) vaga(-L / 2 + 2.6, v, -PI / 2);
      /* carros estacionados (~35 % das vagas, sequência pseudoaleatória fixa) */
      let sem = 1009 + (-k) * 7919; const rn = () => ((sem = (sem * 16807) % 2147483647) / 2147483647); const MOD = ['hatch', 'popular', 'sedan', 'suv', 'picape'];
      vagas.forEach((vg) => { if (rn() > 0.35) return; const pl = MB().paraLocal(b, vg.x, vg.y); obj(k, 'carro', 'carro', pl.u, pl.v, (vg.angulo || 0) - b.ang + PI / 2, ext({ modelo: MOD[Math.floor(rn() * MOD.length)], elevacao: E, nome: 'Carro estacionado — ' + rot(k) })); });
      /* iluminação 24 h: réguas LED nos corredores */
      const it = interruptor(k, -CU - 0.09, -CC - 1.2, PI / 2, cs.garagem, 'Interruptor — iluminação da garagem');
      for (let u = -L / 2 + 4; u < L / 2 - 5; u += 5) [-1, 1].forEach((r) => { const lu = obj(k, 'luminaria', 'luminaria', u, r * (CV + 3), 0, { modelo: 'regua_1t8', elevacao: H, eletrica: { potencia: 18 } }); ligar(it, lu); });
      for (let v = -D / 2 + 9; v < D / 2 - 8; v += 5) [-1, 1].forEach((s) => { if (s > 0) return; const lu = obj(k, 'luminaria', 'luminaria', s * (CU + 3), v, PI / 2, { modelo: 'regua_1t8', elevacao: H, eletrica: { potencia: 18 } }); ligar(it, lu); });
      [[-CU - 3, -CV - 3, 'corredor noroeste'], [CU + 3, CV + 3, 'corredor sudeste']].forEach(([u, v, n], i) => camera(k, u, v, i ? PI : 0, 'garagem, ' + n, racks[0] ? racks[0].sw : null, 34 + (-k - 1) * 2 + i));
      [[-CU - 0.6, -CV - 0.2], [CU + 0.6, CV + 0.2]].forEach(([u, v], i) => obj(k, 'extintor', 'extintor', u, v, 0, ext({ modelo: i ? 'abc6' : 'pqs4', elevacao: r3(E + 1.0), nome: 'Extintor — ' + rot(k) })));
      fechaCircuitos(q, Object.values(cs));
      salasMeta.push({ nome: 'Garagem ' + rot(k) + ' (' + vagas.length + ' vagas)', u: -L / 4, v: -D / 2 + 8, andar: k });
    };

    // ═══════════ TÉRREO ═══════════
    const terreo = () => {
      const k = 0; estrutura(k); lajes(k);
      const fach = [[-L / 2, D / 2, L / 2, D / 2], [L / 2, D / 2, L / 2, -D / 2], [L / 2, -D / 2, -L / 2, -D / 2], [-L / 2, -D / 2, -L / 2, D / 2]].map((s, i) => parede(k, 'fachada', s[0], s[1], s[2], s[3], { material: 'vidro', colorRGB: null, nome: 'Pele de vidro ' + 'SLNO'[i] + ' — Térreo' }));
      /* entrada: 2 portas de vidro no centro da fachada da frente; portão da garagem na faixa da rampa */
      const LF = L;   /* parede da frente vai de u = −L/2 (x1) até +L/2 */
      [-1.3, 1.3].forEach((d, i) => vao(k, fach[0], LF / 2 + d, 'addDoor', { tipo: 'aluminio_vidro_2f_iguais', largura: 1.8, altura: r3(2.6 + E), nome: 'Porta de entrada ' + (i + 1) }));
      if (S > 0) {
        obj(-1, 'rampa', 'rampa-veicular', (RAMPA.u0 + RAMPA.u1) / 2, (RAMPA.v0 + RAMPA.v1) / 2, 0, { modelo: 'reta20', largura: r3(RAMPA.u1 - RAMPA.u0), profundidade: r3(RAMPA.v1 - RAMPA.v0), altura: H, elevacao: E, nome: 'Rampa Térreo → 1º subsolo' });
        vao(k, fach[0], LF / 2 + (RAMPA.u0 + RAMPA.u1) / 2, 'addDoor', { tipo: 'metal', largura: 3.6, altura: r3(2.5 + E), nome: 'Portão da garagem (acesso à rampa)' });
        parede(k, 'divisoria', RAMPA.u0 - 0.15, RAMPA.v0 - 1, RAMPA.u0 - 0.15, D / 2, { material: 'concreto', espessura: 0.15, nome: 'Muro da faixa da rampa — Térreo', colorRGB: [190, 190, 186] });
      }
      const salas = encher(PL.resto, SALAS.terreo); nucleo(k, PL.verticais.concat(salas), true);
      PL.esc.forEach((e) => lanceEscada(k, e)); prumadas(k);
      const cs = circuitosAndar(k, 'terreo'), q = quadro(k, 'QD-T', 125);
      const R = telecom(k, cs, { sw48: true, pp48: true });
      salas.forEach((s) => salaNucleo(k, s, cs)); ramal(k); luzSalaNucleo(k, salaEl, cs.luzNucleo);
      /* recepção: balcão + robô recepcionista (frases) */
      const vb = D / 2 - 6.5; obj(k, 'mobiliario', 'balcao-recepcao', 0, vb, 0, { modelo: 'arco300', nome: 'Balcão da recepção' });
      obj(k, 'recepcao', 'robo-recepcionista', 0, vb - 0.9, 0, ext({ modelo: 'humanoide', elevacao: E, nome: 'Robô recepcionista', recepcao: { ativa: true, raio: 3.5, frases: FRASES.slice(), indice: 0, nomePredio: b.nome } }));
      estacao(k, 4.6, vb - 0.6, 0, cs, 'Recepção');
      /* [214ª] identidade corporativa: painel de marca atrás da recepção (parede do núcleo) e testeira sobre a entrada — nome/slogan do totem */
      obj(k, 'identidade', 'letreiro-corporativo', 0, CV + 0.03, 0, { modelo: 'parede_recepcao', elevacao: E + 1.2, nome: 'Painel de marca — recepção', colisaoTopo: false });
      obj(k, 'identidade', 'letreiro-corporativo', 0, D / 2 + 0.14, 0, { modelo: 'testeira', elevacao: E + 3.0, nome: 'Testeira da entrada', colisaoTopo: false });
      /* catracas nas pontas do corredor do núcleo */
      [-1, 1].forEach((s) => [-0.6, 0.6].forEach((dv) => obj(k, 'catraca', 'catraca', s * (CU + 0.6), dv, PI / 2, { nome: 'Catraca ' + (s < 0 ? 'oeste' : 'leste') + (dv < 0 ? ' 1' : ' 2') })));
      /* SALA DE VIGILÂNCIA (CCO) — canto frontal oeste */
      const cco = salaBorda(k, -L / 2, -L / 2 + 8, D / 2 - 7, D / 2, 'Sala de vigilância (CCO)', cs);
      [-1.4, 1.4].forEach((d, i) => { const m = obj(k, 'cftv', 'monitor_cftv', cco.cu + d, D / 2 - 6.9, 0, ext({ elevacao: r3(E + 1.45), nome: 'Central de monitoramento ' + (i + 1) + ' (NVR + monitor 43″)', cftvMon: { layout: 9, pagina: i, foco: null }, rede: { ip: '10.20.250.' + (2 + i), mascara: '255.255.0.0', gateway: '10.20.0.1', hostname: 'NVR-' + (i + 1) } })); pcCabo('rj45', m, 'rj45', R.sw, 'p' + (40 + i), { pontosExtras: rotaAlta(k, cco.cu + d, D / 2 - 6.97, r3(k * H + E + 1.45), R, k) }); const t = tomada(k, cco.cu + d + 0.5, D / 2 - 6.93, 0, cs.tug, 'Tomada do NVR ' + (i + 1), 1.2); pcCabo('ac', m, 'ac', t, 's1'); });
      obj(k, 'mobiliario', 'mesa', cco.cu, D / 2 - 5.4, 0, { modelo: 'em_L' }); obj(k, 'mobiliario', 'cadeira', cco.cu - 0.4, D / 2 - 4.5, PI, { modelo: 'executiva_tela' }); obj(k, 'mobiliario', 'cadeira', cco.cu + 0.6, D / 2 - 4.5, PI, { modelo: 'executiva_tela' });
      obj(k, 'cftv', 'alarme_central', -L / 2 + 0.12, D / 2 - 3, -PI / 2, ext({ elevacao: r3(E + 1.5), nome: 'Central de alarme' }));
      /* sala de espera (frente leste) */
      const ul = S > 0 ? RAMPA.u0 - 5 : L / 2 - 5; obj(k, 'mobiliario', 'poltrona', ul, D / 2 - 3, PI, { modelo: 'sofa3' }); obj(k, 'mobiliario', 'poltrona', ul - 3, D / 2 - 5, PI / 2, { modelo: 'poltrona' }); obj(k, 'mobiliario', 'mesa', ul, D / 2 - 5, 0, { modelo: 'centro' }); obj(k, 'mobiliario', 'planta', ul + 2, D / 2 - 1.2, 0, { modelo: 'palmeira' });
      /* administração predial (fundos) e gerência */
      const ger = salaBorda(k, -L / 2, -L / 2 + 6.5, -D / 2, -D / 2 + 5.5, 'Gerência predial', cs); obj(k, 'mobiliario', 'mesa', ger.cu, ger.cv, 0, { modelo: 'escritorio120' }); obj(k, 'mobiliario', 'cadeira', ger.cu, ger.cv + 0.7, PI, { modelo: 'presidente' });
      [-6, 0, 6].forEach((u) => estacao(k, u, -D / 2 + 3.5, 0, cs, 'Administração predial'));
      /* iluminação do saguão por zonas */
      const iN = interruptor(k, -CU - 0.09, -CC - 0.6, PI / 2, cs.luzN, 'Interruptor — saguão norte'), iS = interruptor(k, -CU - 0.09, CC + 0.6, PI / 2, cs.luzS, 'Interruptor — saguão sul (recepção)');
      lumGrade(k, -L / 2 + 7, L / 2 - 5, -D / 2 + 6, -CV - 1, 4.8, iN); lumGrade(k, -L / 2 + 9, (S > 0 ? RAMPA.u0 : L / 2) - 1, CV + 1, D / 2 - 1, 4.8, iS);
      const iO = interruptor(k, -CU - 0.09, 1.9, PI / 2, cs.luzO, 'Interruptor — saguão oeste'); lumGrade(k, -L / 2 + 1, -CU - 1, -CV, CV, 4.8, iO);
      const iL = interruptor(k, CU + 0.09, 1.9, -PI / 2, cs.luzL, 'Interruptor — saguão leste'); lumGrade(k, CU + 1, (S > 0 ? RAMPA.u0 : L / 2) - 1, -CV, CV, 4.8, iL);
      lumGrade(k, -CU + 1, CU - 1, -CC + 0.2, CC - 0.2, 5.5, interruptor(k, -CU + 0.3, -CC + 0.09, 0, cs.luzNucleo, 'Interruptor — corredor do núcleo'));
      [[-L / 4, D / 2 - 6], [L / 4, D / 2 - 6], [-L / 4, -CV - 4], [L / 4, -CV - 4]].forEach(([u, v], i) => fancoil(k, u, v, cs.ar, 'saguão ' + (i + 1)));
      termostato(k, CU + 0.09, -2, -PI / 2, 'saguão');
      [[-CU - 2, D / 2 - 2, 'saguão oeste'], [CU - 2, D / 2 - 2, 'saguão leste'], [0, -CV - 1.5, 'fundos']].forEach(([u, v, n], i) => camera(k, u, v, i === 2 ? 0 : PI, n, R.sw, 30 + i * 0 + i));
      fechaCircuitos(q, Object.values(cs));
      salasMeta.push({ nome: 'Recepção / saguão', u: 0, v: D / 2 - 4, andar: 0 }, { nome: 'Sala de vigilância (CCO)', u: cco.cu, v: cco.cv, andar: 0 });
      return R;
    };

    // ═══════════ ANDAR-TIPO ═══════════
    const andarTipo = (k) => {
      estrutura(k); lajes(k);
      ['N', 'L', 'S', 'O'].forEach((n, i) => { const s = [[-L / 2, -D / 2, L / 2, -D / 2], [L / 2, -D / 2, L / 2, D / 2], [L / 2, D / 2, -L / 2, D / 2], [-L / 2, D / 2, -L / 2, -D / 2]][i]; parede(k, 'fachada', s[0], s[1], s[2], s[3], { material: 'vidro', colorRGB: null, nome: 'Pele de vidro ' + n + ' — ' + rot(k) }); });
      const salas = encher(PL.resto, SALAS.tipo); nucleo(k, PL.verticais.concat(salas), true);
      PL.esc.forEach((e) => lanceEscada(k, e)); prumadas(k);
      const cs = circuitosAndar(k, 'tipo'), q = quadro(k, 'QD-' + String(k).padStart(2, '0'), 100);
      const R = telecom(k, cs, {});
      salas.forEach((s) => salaNucleo(k, s, cs)); ramal(k); luzSalaNucleo(k, salaEl, cs.luzNucleo);
      /* 4 salas fechadas nos cantos */
      const RW = 6.5, RD = 5.5, cantos = [['Sala de reunião A', -1, -1], ['Sala de reunião B', 1, -1], ['Diretoria', -1, 1], ['Sala de treinamento', 1, 1]];
      cantos.forEach(([nome, su, sv]) => {
        const u0 = su < 0 ? -L / 2 : L / 2 - RW, v0 = sv < 0 ? -D / 2 : D / 2 - RD, Rr = salaBorda(k, u0, u0 + RW, v0, v0 + RD, nome, cs);
        if (nome === 'Diretoria') { obj(k, 'mobiliario', 'mesa', Rr.cu, Rr.cv, 0, { modelo: 'escritorio160' }); obj(k, 'mobiliario', 'cadeira', Rr.cu, Rr.cv - 0.75, 0, { modelo: 'presidente' }); [-0.5, 0.5].forEach((d) => obj(k, 'mobiliario', 'cadeira', Rr.cu + d, Rr.cv + 0.9, PI, { modelo: 'interlocutor' })); obj(k, 'mobiliario', 'planta', Rr.u0 + 0.5, Rr.v1 - 0.5, 0, { modelo: 'ficus' }); }
        else reuniao(k, Rr, nome.indexOf('treinamento') >= 0 ? 8 : 6);
      });
      /* estações de trabalho: fileiras norte e sul entre as salas */
      const passo = (L - 2 * RW - 2) / ESTACOES;
      for (let i = 0; i < ESTACOES; i++) { const u = -L / 2 + RW + 1 + passo * (i + 0.5); estacao(k, u, -D / 2 + 3.2, 0, cs); estacao(k, u, D / 2 - 3.2, PI, cs); }
      /* oeste: área de convivência; leste: impressão e reunião rápida */
      obj(k, 'mobiliario', 'poltrona', -L / 2 + 3, -1.6, PI / 2, { modelo: 'sofa3' }); obj(k, 'mobiliario', 'poltrona', -L / 2 + 3, 1.8, PI / 2, { modelo: 'sofa2' }); obj(k, 'mobiliario', 'mesa', -L / 2 + 4.6, 0, 0, { modelo: 'centro' }); obj(k, 'mobiliario', 'planta', -CU - 1.2, -CV + 0.5, 0, { modelo: 'espada' });
      obj(k, 'mobiliario', 'mesa', L / 2 - 4, 0, 0, { modelo: 'reuniao_redonda' }); [-1, 1].forEach((q2) => [-1, 1].forEach((p) => obj(k, 'mobiliario', 'cadeira', L / 2 - 4 + q2 * 0.8, p * 0.55, q2 < 0 ? -PI / 2 : PI / 2, { modelo: 'interlocutor' })));
      obj(k, 'mobiliario', 'armario', L / 2 - 0.5, -3.2, -PI / 2, { modelo: 'aco2p' }); obj(k, 'mobiliario', 'armario', L / 2 - 0.5, 3.2, -PI / 2, { modelo: 'aco2p' });
      /* iluminação do salão por zonas (interruptores nas testas do núcleo) */
      const iN = interruptor(k, -CU - 0.09, -CC - 0.6, PI / 2, cs.luzN, 'Interruptor — salão norte'), iS = interruptor(k, CU + 0.09, CC + 0.6, -PI / 2, cs.luzS, 'Interruptor — salão sul');
      const iO = interruptor(k, -CU - 0.09, 0.4, PI / 2, cs.luzO, 'Interruptor — salão oeste'), iL = interruptor(k, CU + 0.09, -0.4, -PI / 2, cs.luzL, 'Interruptor — salão leste');
      lumGrade(k, -L / 2 + RW + 0.5, L / 2 - RW - 0.5, -D / 2 + 1, -CV - 0.5, 4.8, iN); lumGrade(k, -L / 2 + RW + 0.5, L / 2 - RW - 0.5, CV + 0.5, D / 2 - 1, 4.8, iS);
      lumGrade(k, -L / 2 + 1, -CU - 0.5, -D / 2 + RD + 0.5, D / 2 - RD - 0.5, 4.8, iO); lumGrade(k, CU + 0.5, L / 2 - 1, -D / 2 + RD + 0.5, D / 2 - RD - 0.5, 4.8, iL);
      lumGrade(k, -CU + 1, CU - 1, -CC + 0.2, CC - 0.2, 5.5, interruptor(k, -CU + 0.3, -CC + 0.09, 0, cs.luzNucleo, 'Interruptor — corredor do núcleo'));
      /* ar-condicionado central: fan coils de água gelada por zona + termostato do salão */
      [[-L / 4, -D / 2 + 5], [L / 4, -D / 2 + 5], [-L / 4, D / 2 - 5], [L / 4, D / 2 - 5], [-L / 2 + 5, 0], [L / 2 - 5, 0]].forEach(([u, v], i) => fancoil(k, u, v, cs.ar, 'salão ' + (i + 1)));
      termostato(k, CU + 0.09, -2, -PI / 2, 'salão');
      /* câmeras giratórias nos corredores (saídas do corredor do núcleo) */
      camera(k, -CU - 1.5, 0, PI / 2, 'corredor oeste', R.sw, 21); camera(k, CU + 1.5, 0, -PI / 2, 'corredor leste', R.sw, 22);
      fechaCircuitos(q, Object.values(cs));
      return R;
    };

    // ═══════════ COBERTURA ═══════════
    const cobertura = () => {
      const k = N; lajes(k);
      [[-L / 2, D / 2, L / 2, D / 2], [L / 2, D / 2, L / 2, -D / 2], [L / 2, -D / 2, -L / 2, -D / 2], [-L / 2, -D / 2, -L / 2, D / 2]].forEach((s) => parede(N, 'platibanda', s[0], s[1], s[2], s[3], { height: 1.1 + E, colorRGB: [190, 192, 196] }));
      /* casa de máquinas sobre os poços (cobre as 2 fileiras e o corredor) */
      const mu = EU + 0.8, mv = CV + 0.3, cs = { luz: circ(k, 'cmq', 'Casa de máquinas — iluminação', 'iluminacao'), tom: circ(k, 'cmt', 'Casa de máquinas — tomadas', 'tug'), ch: circ(k, 'chl', 'Chiller 1 (força trifásica)', 'tue', { esquema: 'tri', fase: 'RST', disjuntorA: 250 }), ch2: circ(k, 'chl2', 'Chiller 2 (força trifásica)', 'tue', { esquema: 'tri', fase: 'RST', disjuntorA: 250 }) };   /* [378ª] um circuito por chiller. CAUSA: 70 kW a 220 V trifásicos puxam uns 224 A cada, e os dois estavam num disjuntor de 125 A; ninguém via porque o quadro da cobertura nunca recebia energia */
      const wm = [parede(k, 'casa-maquinas', -mu, -mv, mu, -mv, { material: 'tijolo', nome: 'Casa de máquinas (norte)' }), parede(k, 'casa-maquinas', mu, -mv, mu, mv, { material: 'tijolo', nome: 'Casa de máquinas (leste)' }), parede(k, 'casa-maquinas', mu, mv, -mu, mv, { material: 'tijolo', nome: 'Casa de máquinas (sul)' }), parede(k, 'casa-maquinas', -mu, mv, -mu, -mv, { material: 'tijolo', nome: 'Casa de máquinas (oeste)' })];
      vao(k, wm[3], mv, 'addDoor', { tipo: 'metal', largura: 0.9, altura: r3(2.1 + E), nome: 'Porta da casa de máquinas' });
      const q = obj(k, 'quadro', 'quadro-distribuicao', -mu + 0.12, -2.4, -PI / 2, { nome: 'QD-COB (casa de máquinas e chillers)', elevacao: r3(E + 1.2), eletrica: { nomeQuadro: 'QD-COB', geralA: 630, sistema: 'tri', fn: 127, ff: 220, ligado: true } });
      [[-EU / 2, -1], [EU / 2, -1], [-EU / 2, 1], [EU / 2, 1]].forEach(([u, r], i) => {
        const n = (r < 0 ? 0 : 2) + (u < 0 ? 0 : 1), L0 = String.fromCharCode(65 + n), vv = r * (CC + CV) / 2;
        obj(k, 'maquina', 'maquina-tracao', u, vv, 0, { modelo: 'gearless', elevacao: E, nome: 'Máquina de tração — elevador ' + L0, elevador: { n } });
        obj(k, 'comando', 'quadro-comando-elevador', u, r * (CV + 0.048), r < 0 ? 0 : PI, { modelo: 'vvvf', elevacao: E, nome: 'Quadro de comando — elevador ' + L0, elevador: { n } });
        obj(k, 'limitador', 'limitador-velocidade', u + (u < 0 ? -0.95 : 0.95), vv - r * 0.6, 0, { modelo: 'polia300', elevacao: E, nome: 'Limitador de velocidade — elevador ' + L0, elevador: { n } });
      });
      const it = interruptor(k, -mu + 0.12, 0.9, -PI / 2, cs.luz, 'Interruptor — casa de máquinas'); lumGrade(k, -mu + 0.5, mu - 0.5, -mv + 0.5, mv - 0.5, 2.6, it, { modelo: 'calha_2t8' });
      tomada(k, -mu + 0.12, -1.0, -PI / 2, cs.tom, 'Tomada — casa de máquinas');
      /* casas de escada (saída para a cobertura) */
      PL.esc.forEach((e) => { const v1 = e.r < 0 ? -CV : CC, v2 = e.r < 0 ? -CC : CV, uO = e.ext < 0 ? e.u0 : e.u1, uI = e.ext < 0 ? e.u1 : e.u0;
        const wT = parede(k, 'casa-escada', uO, v1, uO, v2, { material: 'tijolo', nome: 'Casa de escada — ' + e.nome }); parede(k, 'casa-escada', uI, v1, uI, v2, { material: 'tijolo', nome: 'Casa de escada (fundo) — ' + e.nome }); parede(k, 'casa-escada', uO, v1, uI, v1, { material: 'tijolo', nome: 'Casa de escada (lado) — ' + e.nome }); parede(k, 'casa-escada', uO, v2, uI, v2, { material: 'tijolo', nome: 'Casa de escada (lado 2) — ' + e.nome });
        vao(k, wT, (CV - CC) / 2, 'addDoor', { tipo: 'metal', largura: 0.9, altura: r3(2.1 + E), nome: 'Porta de acesso à cobertura — ' + e.nome }); });
      /* [213ª] lajes de cobertura da casa de máquinas e das casas de escada (antes ficavam abertas, com as luminárias soltas no ar) */
      const tampa = (u0, u1, v0, v1, papel, nome) => { const p = mundo((u0 + u1) / 2, (v0 + v1) / 2); F.contar(); Mapping.addObject(map, p.x, p.y, 'piso', { edificioId: id, edificio: { andar: k, papel }, piso: 0, semY0: true, angulo: b.ang, elevacao: r3(k * H + H), largura: r3(u1 - u0 + 0.3), profundidade: r3(v1 - v0 + 0.3), altura: E, forma: 'retangulo', nome }); };
      tampa(-mu, mu, -mv, mv, 'casa-maquinas', 'Laje de cobertura — casa de máquinas');
      PL.esc.forEach((e) => { const va = e.r < 0 ? -CV : CC, vb = e.r < 0 ? -CC : CV; tampa(Math.min(e.u0, e.u1), Math.max(e.u0, e.u1), Math.min(va, vb), Math.max(va, vb), 'casa-escada', 'Laje de cobertura — casa de escada ' + e.nome); });
      /* climatização central: 2 chillers de condensação a ar + reservatório superior */
      [[-L / 2 + 5, -7], [-L / 2 + 5, 7]].forEach(([u, v], i) => obj(k, 'chiller', 'chiller_ar', u, v, 0, ext({ elevacao: E, nome: 'Chiller ' + (i + 1) + ' (água gelada 7/12 °C)', hvac: { ligado: true, capacidade: 210000 }, eletrica: { circuitoId: (i ? cs.ch2 : cs.ch).id, potencia: 70000, esquema: 'tri', ligado: true } })));
      obj(k, 'identidade', 'letreiro-corporativo', 0, D / 2 - 0.4, 0, { modelo: 'fachada_luminoso', largura: r3(Math.min(16, L * 0.6)), elevacao: E + 1.3, nome: 'Letreiro de coroamento (nome + slogan)' });   /* [214ª] */
      obj(k, 'reservatorio', 'reservatorio-agua', L / 2 - 6, 0, 0, { modelo: 'concreto_superior', largura: 4, profundidade: 3, altura: 2, nome: 'Reservatório superior (2 células)' });
      fechaCircuitos(q, Object.values(cs)); nnucPor[k] = 0;
    };

    // ═══════════ ORDEM: térreo primeiro (switch central), subsolos, andares, cobertura ═══════════
    const R0 = terreo();
    for (let k = -1; k >= -S; k--) subsolo(k);
    let swAbaixo = R0.sw;
    for (let k = 1; k < N; k++) {
      const R = andarTipo(k);
      /* backbone: fibra OM4 do switch do andar (SFP 25) ao switch de baixo (SFP 26 / térreo: SFP 49+), pelo leito do shaft */
      const sp = (sw) => (sw.tipo === 'switch48' ? 49 : 26), y1 = r3(k * H + H - 0.3), y0 = r3((k - 1) * H + H - 0.3), vq = salaTR.r * (CV - 0.45) - salaTR.r * 0.36, su = shU - 0.45;
      const pts = noRack(R.sw, 'frente', y1).reverse().concat([[y1, vq], [y1, shV], [y0, shV], [y0, vq]].map(([y, v]) => Object.assign(W3(su, y, v), { reto: true })), noRack(swAbaixo, 'frente', y0));
      caboRede('fibra_om4', R.sw, 25, 'frente', swAbaixo, sp(swAbaixo), 'frente', { rotulo: 'BB-' + String(k).padStart(2, '0'), pontosExtras: pts });
      swAbaixo = R.sw;   /* cascata: cada andar sobe a fibra para o de cima */
    }
    cobertura();
    /* elevadores: 4 cabines (A, B norte; C, D sul) — começam no térreo, sobem/descem pelo poço */
    [[-EU / 2, -1, 0], [EU / 2, -1, 1], [-EU / 2, 1, 2], [EU / 2, 1, 3]].forEach(([u, r, n]) => obj(0, 'cabine', 'elevador-cabine', u, r * (CC + 0.15 + 0.85), r < 0 ? 0 : PI, { modelo: 'passageiros_aberta', largura: 1.8, profundidade: 1.6, altura: 2.3, elevacao: E, nome: 'Elevador ' + String.fromCharCode(65 + n) + ' — ' + b.nome, elevador: { andar: 0, n } }));
    /* teclados de despacho por destino: um em cada lado do hall, em todos os andares (−S … N−1) */
    for (let k = -S; k < N; k++) [-1, 1].forEach((r) => obj(k, 'teclado', 'elevador-teclado', 0, r * (CC - 0.096), r < 0 ? 0 : PI,   /* [379ª] DEFEITO: o teclado de destino do hall não aparecia nem respondia. CAUSA: a 3 cm do eixo da parede de 15 cm ele ficava inteiro DENTRO dela; agora as costas encostam na face do corredor */ ext({ modelo: 'parede', elevacao: r3(E + 0.92), nome: 'Teclado de destino — ' + (r < 0 ? 'A/B' : 'C/D') + ' — ' + rot(k) })));
    const frente = mundo(-6, D / 2 + 3.2);
    return { frente, npil: pilaresUV.length, nnuc: nnucPor[1] || 11, meta: { npilPor, nnucPor, entradaEnergia: S > 0 ? -1 : 0, escadas: { rot: PL.rot, dim: PL.dim, pop: PL.pop }, salas: salasMeta.map((x) => ({ nome: x.nome, u: Math.round(x.u * 10) / 10, v: Math.round(x.v * 10) / 10, andar: x.andar })), plano: { CORE, verticais: PL.verticais, rampa: S > 0 ? RAMPA : null }, cameras: cameras.length } };
  }

  // ═════════════════════════════ 4. FRASES DO ROBÔ RECEPCIONISTA ═════════════════════════════
  const FRASES = [
    'Olá! Seja bem-vindo à {predio}. Como posso ajudar?',
    'Para acessar os andares, use o teclado de destino ao lado dos elevadores e digite o número do andar.',
    'Visitantes: apresentem um documento com foto aqui na recepção para liberar a catraca.',
    'Os sanitários e a copa ficam no núcleo central de cada andar.',
    'Em caso de emergência, use as escadas de segurança. Não use os elevadores.',
    'O estacionamento fica nos três subsolos. As vagas preferenciais estão próximas aos elevadores.',
    'Tenha um ótimo dia!',
  ];

  // ═════════════════════════════ 5. REGISTRO DO PERFIL ═════════════════════════════
  function painelExtra(obj) {
    const m = obj.modular || {}, e = m.escadas; if (!e || !e.rot) return '';
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
    const r = e.rot, d = e.dim;
    return '<div class="map-panel-section"><div class="map-panel-section-title">📐 Roteamento das escadas</div><div style="font-size:11.5px;line-height:1.5">'
      + 'Escolhidas: <b>' + esc(r.escolha ? r.escolha.map((c) => c.id).join(' + ') : '') + '</b><br>Percurso máximo até uma escada: <b>' + r.percursoMax + ' m</b> (limite ' + NORMA.percursoMax + ' m) · separação entre portas <b>' + r.separacao + ' m</b> (mín. ' + r.sepMin + ' m = ⅓ da diagonal ' + r.diag + ' m)<br>'
      + 'Degraus: ' + d.espelhos + ' espelhos de ' + Math.round(d.espelho * 1000) / 10 + ' cm, piso ' + Math.round(d.piso * 100) + ' cm (2e + p = ' + Math.round(d.blondel * 100) + ' cm), 2 lances de ' + d.porLance + '; largura ' + d.largura.toFixed(2) + ' m (' + d.unidades + ' unidades de passagem; população ' + e.pop + ' pessoas/andar)'
      + '<table style="width:100%;margin-top:4px;font-size:11px"><tr><th style="text-align:left">Par</th><th>Percurso</th><th>Separação</th></tr>' + (r.tabela || []).map((t) => '<tr><td>' + (t.ok ? '✅ ' : '❌ ') + esc(t.par) + '</td><td style="text-align:center">' + t.percursoMax + ' m</td><td style="text-align:center">' + t.separacao + ' m</td></tr>').join('') + '</table></div></div>';
  }
  function registrarPerfil() {
    const M = MB(); if (!M || !M.registrarGerador || M.GERADORES['arranha-ceu']) return false;
    M.registrarGerador('arranha-ceu', {
      uso: { rotulo: 'Arranha-céu corporativo completo (subsolos, recepção, andares mobiliados, casa de máquinas)', fachada: 'vidro', cor: '#0f4c81', nome: 'TORRE CORPORATIVA', escritorio: 'Escritórios' },
      subsolos: 3,
      norm(b, p) {
        b.largura = cl(+p.largura || 46, 40, 60); b.profundidade = cl(+p.profundidade || 32, 28, 45); b.fachada = 'vidro';
        b.subsolos = Math.round(cl(p.subsolos == null ? 3 : +p.subsolos, 0, 3)); b.mobiliados = b.andares;
        if (b.andares < 2) b.andares = 2;
      },
      gerar, painelExtra,
    });
    /* "Prédio comercial espelhado" e o novo "Arranha-céu" da janela Objetos nascem como peças deste perfil */
    M.CONVERTIVEIS['predio-comercial'] = (o) => ({ uso: 'arranha-ceu', andares: Math.min(30, Math.max(6, (o.predio && +o.predio.andares) || ({ espelhado_80: 24, bronze_60: 24, espelhado_40: 20, verde_20: 16, fume_12: 12 }[o.modelo] || 24))), subsolos: 3, nome: (o.predio && o.predio.nome) || 'TORRE CORPORATIVA' });
    M.CONVERTIVEIS['arranha-ceu'] = (o) => ({ uso: 'arranha-ceu', andares: ({ torre_24: 24, torre_16: 16, torre_10: 10, torre_30: 30 }[o.modelo] || 24), subsolos: 3, nome: o.nome && !/^Arranha/.test(o.nome) ? o.nome : 'TORRE CORPORATIVA' });
    return true;
  }
  /* tipo do catálogo "Arranha-céu (peças individuais)": ao colocar, vira o totem + todas as peças (gancho do Mapping.addObject) */
  function registrarCatalogo() {
    if (!window.ObjDet || ObjDet.REG['arranha-ceu']) return;
    const ICONE = '<path d="M7 22V4l5-2 5 2v18"/><path d="M10 7h4M10 10h4M10 13h4M10 16h4"/><path d="M3 22h18"/>';
    /* [378ª] "usar todos os itens do catálogo de objetos para testá-los": inteiro (Galeria, "↩️ Voltar ao prédio monolítico", conversão em peças
       desligada) ele era uma caixa azul translúcida, sem andar nem porta. Agora tem por fora o que o de peças tem: laje e vidro de cada andar,
       montantes da fachada, saguão alto com marquise e porta, platibanda, casa de máquinas, chillers, torres de resfriamento e caixas-d'água. */
    const mini = (P, c) => {
      const { K, W, D, H } = c, n = Math.max(2, Math.round(H / 3.6)), pe = H / n, vid = K.pintado(0x3f7fb5), laje = K.pintado(0xb8bec5), mont = K.pintado(0x8b939c), conc = K.pintado(0x8f9396), esc = K.pintado(0x2f353b), claro = K.pintado(0x9fc3e0);
      P.caixa(W - 0.3, H - 0.1, D - 0.3, 0, H / 2 - 0.05, 0, vid);                                                                   /* vidro (o miolo é fechado) */
      P.caixa(W + 1.2, 0.12, D + 1.2, 0, 0.06, 0, conc); P.caixa(Math.min(5.2, W * 0.3) + 3.4, 0.12, 2.5, 0, 0.06, D / 2 + 1.85, conc);                                                                              /* calçada do prédio */
      for (let k = 1; k <= n; k++) P.caixa(W, 0.7, D, 0, k * pe - 0.35, 0, laje);                                                      /* laje e peitoril de cada andar */
      const nx = Math.max(4, Math.round(W / 2.3)), nz = Math.max(4, Math.round(D / 2.3)), y0 = pe, hm = H - pe, lx = (i) => -W / 2 + 0.06 + (W - 0.12) * i / nx, lz = (i) => -D / 2 + 0.06 + (D - 0.12) * i / nz;
      for (let i = 0; i <= nx; i++) [1, -1].forEach((s) => P.caixa(0.09, hm, 0.12, lx(i), y0 + hm / 2, s * (D / 2 + 0.05), mont));      /* montantes da frente e de trás */
      for (let i = 1; i < nz; i++) [1, -1].forEach((s) => P.caixa(0.12, hm, 0.09, s * (W / 2 + 0.05), y0 + hm / 2, lz(i), mont));      /* das laterais */
      for (let i = 0; i <= 6; i++) [1, -1].forEach((s) => P.caixa(0.6, pe - 0.7, 0.35, -W / 2 + 0.3 + (W - 0.6) * i / 6, 0.12 + (pe - 0.82) / 2, s * (D / 2 - 0.17), conc));   /* pilares do saguão */
      const pl = Math.min(5.2, W * 0.3), hp = Math.min(2.6, pe * 0.72), zf = D / 2 + 0.01;                                              /* porta de vidro de correr e marquise */
      P.caixa(pl + 0.3, hp + 0.15, 0.1, 0, 0.12 + (hp + 0.15) / 2, zf, esc); [-3, -1, 1, 3].forEach((q) => P.caixa(pl / 4 - 0.08, hp - 0.05, 0.05, q * pl / 8, 0.12 + hp / 2, zf + 0.06, claro));
      P.caixa(pl + 3, 0.22, 3, 0, 0.12 + hp + 0.45, D / 2 + 1.6, laje); [-1, 1].forEach((s) => P.cil(0.09, 0.09, hp + 0.34, s * (pl / 2 + 1.1), 0.12 + (hp + 0.34) / 2, D / 2 + 2.7, mont, { seg: 8 }));
      [1, -1].forEach((s) => { P.caixa(W, 1.1, 0.2, 0, H + 0.55, s * (D / 2 - 0.1), laje); P.caixa(0.2, 1.1, D - 0.4, s * (W / 2 - 0.1), H + 0.55, 0, laje); });   /* platibanda */
      P.caixa(W - 0.4, 0.06, D - 0.4, 0, H + 0.03, 0, K.pintado(0x5b6166));                                                           /* piso da cobertura */
      const cw = Math.min(24, W * 0.52), cd = Math.min(10, D * 0.31), yr = H + 0.06; P.caixa(cw, 3.6, cd, 0, yr + 1.8, 0, conc); P.caixa(cw + 0.4, 0.2, cd + 0.4, 0, yr + 3.7, 0, laje); P.caixa(1, 2.1, 0.06, cw * 0.3, yr + 1.05, cd / 2 + 0.03, esc);   /* casa de máquinas */
      const xe = Math.min(W / 2 - 4.5, W * 0.36), zc = D / 2 - 5; [-1, 1].forEach((s) => { P.caixa(2.2, 2.1, Math.min(7, D * 0.22), s * xe, yr + 1.05, -zc * 0.55, K.pintado(0xd6dade)); [-1, 1].forEach((q) => P.cil(0.8, 0.8, 0.18, s * xe, yr + 2.19, -zc * 0.55 + q * Math.min(1.8, D * 0.055), esc, { seg: 14 }));   /* chillers */
        P.cil(1.35, 1.5, 2.8, s * xe, yr + 1.4, zc * 0.6, claro, { seg: 14 }); P.cil(0.95, 0.95, 0.35, s * xe, yr + 2.97, zc * 0.6, esc, { seg: 14 }); });   /* torres de resfriamento */
      [-1, 1].forEach((s) => P.cil(1.1, 1.2, 1.9, s * Math.min(3.2, cw * 0.14), yr + 3.8 + 0.95, 0, K.plastico(0x2563eb), { seg: 16 }));   /* caixas-d'água em cima da casa de máquinas */
      P.cil(0.05, 0.08, 6, cw / 2 - 0.8, yr + 3.8 + 3, 0, mont, { seg: 6 }); P.cil(0.14, 0.14, 0.24, cw / 2 - 0.8, yr + 3.8 + 6.12, 0, K.plastico(0xdc2626), { seg: 8 });   /* para-raios com a luz de obstáculo */
    };
    const md = (rot, n) => ({ rotulo: rot, info: 'Ao colocar: ' + n + ' andares + 3 subsolos, cada parede, móvel e equipamento como objeto do mapa', w: 46, d: 32, h: n * 3.6, build: mini });
    if (window.InfraTipos && InfraTipos.registrar) InfraTipos.registrar('arranha-ceu', { rotulo: 'Arranha-céu (peças individuais)', categoria: 'cidade', especial: true, perfil: { w: 46, d: 32, h: 86, y0: 0, color: 0x0f4c81 }, icone: ICONE, build: () => true });
    if (window.ObjCategorias && ObjCategorias.definir) ObjCategorias.definir('arranha-ceu', 'cidade');
    ObjDet.registrar('arranha-ceu', { rotulo: 'Arranha-céu (agrupamento de peças)', padrao: 'torre_24', modelos: { torre_24: md('Torre corporativa — 24 andares (térreo + 23) e 3 subsolos', 24), torre_16: md('Torre — 16 andares e 3 subsolos', 16), torre_10: md('Edifício — 10 andares e 3 subsolos', 10), torre_30: md('Torre alta — 30 andares e 3 subsolos (pesado)', 30) } });
  }
  function instalar() { registrarCatalogo(); return registrarPerfil(); }
  if (!instalar()) { document.addEventListener('DOMContentLoaded', instalar); window.addEventListener('load', instalar); }
  window.SkyscraperGenerator = { planejar, gerar, FRASES, CORE, NORMA, encher, vaos };
})();
