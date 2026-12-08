/* =====================================================================================================================
 * js/metro/metro-rede.js — [268ª rodada, 21/10/2026] SIMULADOR DE METRÔ — modelo da malha (window.MetroRede).
 *
 * DADOS (gravados no mapa, map.metro):
 *   { versao, empresa: { nome, estilo, moeda, tarifa: { modelo, base, porZona, porKm, teto, meio }, sinal, obras: { aoEditar, diaSeg, pausado },
 *     ativa, velocidade, hq: { x, z } }, estacoes: [{ id, nome, x, z, tipo, nivel, prof?, comp?, calcada?, tipos?: { linhaId: tipo } }],
 *     linhas: [{ id, sigla, nome, cor, estilo, estacoes: [ids], pontos: { 'a>b': [[x, z], …] }, trens, vmax, sinal?, circular,
 *     expressoDe?, metodos?: { 'a>b': metodo } }], obras: [ … ], jogador: { saldo, gasto, viagens }, geo }
 *   x/z = coordenadas do MUNDO (x e y da planta 2D). Uma estação pode servir várias linhas (baldeação): cada CORREDOR (linha + seus
 *   expressos) ganha um NÍVEL próprio (7,5 m mais fundo a cada corredor que se cruza ali).
 *
 * GEOMETRIA (compilar): para cada linha, o eixo da via é montado com TRECHOS RETOS nas estações (plataforma + 12 m de cada lado) e
 *   curvas de Hermite cúbicas entre elas (passando pelos pontos de controle do trajeto) — amostrado a cada 1 m: X, Z, Y (greide), meia
 *   distância entre as vias (as vias se abrem em volta das ilhas), velocidade máxima na curva (v = √(1,1·R)) e o tipo de estrutura em cada
 *   metro (túnel em vala, tuneladora, NATM, trincheira, superfície, elevado, estação).
 * LAYOUT (layoutNivel): cada estação × corredor vira um "nível" com vias, plataformas, caixa, mezanino(s), linha de bloqueios (área paga ×
 *   livre), escadas fixas e rolantes, entradas na calçada e — para a física — a lista de PISOS andáveis (retângulos no referencial da estação,
 *   rampas/escadas com altura linear) e os BURACOS no chão (aberturas das escadas na calçada).
 * ROTAS (rotas): grafo (linha, estação) com tempo de viagem + baldeação (3 min) → Dijkstra por origem; cada viagem vira pernas { linha,
 *   sentido, desce }.
 * GERADOR (gerarCidade): cidade alinhada à grade do Mundo procedural (quadras de 80 m, avenida a cada 5 ruas = 465 m) com linhas tronco
 *   N–S, E–W, um expresso compartilhando o corredor da linha 1 (estações expressas com 4 vias e 2 ilhas), linha parcialmente elevada,
 *   linha profunda de tuneladora e uma linha circular.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const D = window.MetroDados; if (!D) return;
  const cl = (v, a, b) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2, sm = (t) => { t = cl(t, 0, 1); return t * t * (3 - 2 * t); };
  /** Greide entre estações: rampa de inclinação constante com concordâncias suaves nos primeiros/últimos 15 % (inclinação máx. = 1,18 × média). */
  const rampa = (t, e) => { e = e || 0.15; t = cl(t, 0, 1); const v = 1 / (1 - e); if (t < e) return v * t * t / (2 * e); if (t > 1 - e) return 1 - v * (1 - t) * (1 - t) / (2 * e); return v * (e / 2 + (t - e)); };
  const ESPACO_NIVEL = 7.5, RISER = 0.17, PISADA = 0.30, K_ESC = PISADA / RISER, TAN_ROL = Math.tan(30 * Math.PI / 180);
  const Y_MEZ = -5.79, Y_MEZ_ELEV = 5.0, CALCADA = 9.75;

  // ─────────────────────────── dados no mapa ───────────────────────────
  function novo() {
    return { versao: 1, empresa: { nome: D.EMPRESA.nome, estilo: 'ny_b', moeda: 'R$', tarifa: { modelo: 'unica', base: 5.0, porZona: 1.5, porKm: 0.35, teto: 60, meio: 'aproximacao' }, sinal: 'bloco', obras: { aoEditar: true, diaSeg: 0.5, pausado: false }, ativa: true, velocidade: 1 },
      estacoes: [], linhas: [], obras: [], jogador: { saldo: 20, gasto: 0, viagens: 0 }, geo: 1 };
  }
  function dados(m, criar) {
    if (!m) return null; if (!m.metro && criar) m.metro = novo(); const M = m.metro; if (!M) return null;
    const n = novo(); M.empresa = Object.assign({}, n.empresa, M.empresa || {}); M.empresa.tarifa = Object.assign({}, n.empresa.tarifa, M.empresa.tarifa || {}); M.empresa.obras = Object.assign({}, n.empresa.obras, M.empresa.obras || {});
    M.estacoes = M.estacoes || []; M.linhas = M.linhas || []; M.obras = M.obras || []; M.jogador = Object.assign({}, n.jogador, M.jogador || {}); M.geo = M.geo || 1;
    return M;
  }
  const mapaAtual = () => { const V = window.View3D; if (V && V._map && V._engine && V._container && V._container.isConnected) return V._map; return (window.MapView && MapView._map) || (V && V._map) || null; };
  /** As cópias do mesmo mapa (2D e 3D) passam a apontar para o MESMO objeto map.metro. */
  function sincronizar(m) { const M = m && m.metro; if (!M) return; [window.MapView && MapView._map, window.View3D && View3D._map].forEach((x) => { if (x && x !== m && x.id === m.id) x.metro = M; }); }
  let _tGravar = null;
  /** Marca a malha como alterada (geometria refeita) e agenda a gravação do mapa. */
  function alterou(m, geo) {
    const M = dados(m); if (!M) return; if (geo !== false) { M.geo = (M.geo || 1) + 1; _cache = null; _rotas = null; }
    sincronizar(m); clearTimeout(_tGravar);
    _tGravar = setTimeout(() => { try { const MV = window.MapView; if (MV && MV._map && MV._map.id === m.id && MV._saveMap) MV._saveMap('metrô', { silencioso: true }); else if (window.DB && DB.saveMap) DB.saveMap(m); } catch (e) { console.warn('[Metrô] gravar:', e); } }, 2500);
    try { document.dispatchEvent(new CustomEvent('metro:alterou', { detail: { geo: geo !== false } })); } catch (e) { /* ignora */ }
    if (window.MapView) MapView._redrawDirty = true;
  }
  const est = (M, id) => M.estacoes.find((e) => e.id === id) || null;
  const lin = (M, id) => M.linhas.find((l) => l.id === id) || null;
  const novoId = (pre, lista) => { let i = lista.length + 1; while (lista.some((x) => x.id === pre + i)) i++; return pre + i; };
  const estiloDe = (M, L) => D.ESTILOS[(L && L.estilo) || M.empresa.estilo] || D.ESTILOS.ny_b;
  /** Linha principal do corredor (o expresso usa a via da linha local). */
  const corredorDe = (M, L) => (L && L.expressoDe && lin(M, L.expressoDe)) || L;
  const compTrem = (E, L) => { const n = cl(Math.round(+((L && L.vagoes) || E.vagoes)), 1, 12); return n * E.Lc + (n - 1) * 0.9; };
  /** Estações onde a linha PARA (o expresso só para nas dele). */
  const paradas = (M, L) => (L.estacoes || []).filter((id) => est(M, id));
  const tipoEm = (e, L) => (e.tipos && L && e.tipos[L.id]) || e.tipo || 'lateral';

  // ─────────────────────────── níveis das estações ───────────────────────────
  /** Corredores que passam pela estação (na ordem das linhas) → nível k de cada um. */
  /* [269ª] VIA COMPARTILHADA (como os troncos de Nova York — A/C na 8ª Av., N/Q/R/W na Broadway — e o trecho Central–Botafogo das linhas 1 e 2
   *  do Rio): se duas estações seguidas de uma linha também são seguidas numa linha anterior, a linha nova corre NOS MESMOS TRILHOS
   *  (mesma via, mesmas plataformas, mesmos sinais); fora disso ela tem a sua via e sai/entra por um ENTRONCAMENTO junto à estação.
   *  L.trilhosProprios = true desliga (linha paralela com via própria). compart(M) → Map(id da linha → { ids, pares: [{ dono, a, b } | null],
   *  donoEm(eid) }) — "dono" é o corredor que realmente tem a via (a raiz, se a linha anterior também compartilhava). */
  let _comp = null;
  function compart(M) {
    if (_comp && _comp.M === M && _comp.geo === M.geo) return _comp.R; const res = new Map(), base = M.linhas.filter((L) => !L.expressoDe);
    base.forEach((L, li) => {
      const ids = (L.estacoes || []).filter((id) => est(M, id)), n = ids.length, fech = !!L.circular && n >= 3, pares = [];
      for (let i = 0; i < n - 1 + (fech ? 1 : 0); i++) {
        const a = ids[i], b = ids[(i + 1) % n]; let dono = null;
        if (!L.trilhosProprios) for (const C of base.slice(0, li)) {
          const rc = res.get(C.id); if (!rc) continue; const ci = rc.ids, nC = ci.length, ja = ci.indexOf(a), jb = ci.indexOf(b); if (ja < 0 || jb < 0) continue;
          const fC = !!C.circular && nC >= 3; let k = -1;
          if (jb === ja + 1) k = ja; else if (ja === jb + 1) k = jb; else if (fC && ja === nC - 1 && jb === 0) k = nC - 1; else if (fC && jb === nC - 1 && ja === 0) k = nC - 1;
          if (k < 0) continue; const pc = rc.pares[k]; dono = pc ? pc.dono : C.id; break;
        }
        pares.push(dono ? { dono, a, b } : null);
      }
      const donoEm = (eid) => { const i = ids.indexOf(eid); if (i < 0) return L.id; const pA = i > 0 ? pares[i - 1] : (fech ? pares[n - 1] : null), pB = i < pares.length ? pares[i] : null; return (pB && pB.dono) || (pA && pA.dono) || L.id; };
      res.set(L.id, { ids, pares, donoEm, fech });
    });
    _comp = { M, geo: M.geo, R: res }; return res;
  }
  /** Corredor (via física) da linha L na estação eid. */
  function donoEm(M, L, eid) { const B = corredorDe(M, L), cp = compart(M).get(B.id); return lin(M, cp ? cp.donoEm(eid) : B.id) || B; }
  /** Corredores (vias físicas) que passam pela estação, na ordem das linhas → nível k de cada um. */
  function niveisDe(M, e) {
    const out = []; M.linhas.forEach((L) => { const B = corredorDe(M, L); if (!B) return; const tem = (B.estacoes || []).indexOf(e.id) >= 0 || (L.expressoDe && (L.estacoes || []).indexOf(e.id) >= 0); if (!tem) return; const PC = donoEm(M, L, e.id); if (out.indexOf(PC) < 0) out.push(PC); });
    return out;
  }
  /** Linhas que param num nível (estação × via física). */
  function linhasNoNivel(M, EL) { return M.linhas.filter((L) => (L.estacoes || []).indexOf(EL.e.id) >= 0 && donoEm(M, L, EL.e.id) === EL.C); }
  /** Cota do topo do trilho do corredor C na estação e. */
  function yTrilho(M, e, C) {
    const niv = niveisDe(M, e), t = tipoEm(e, C), elevado = (X) => tipoEm(e, X) === 'elevada';
    /* o nível conta só entre os corredores do mesmo "andar": elevados empilham para cima (6 m), subterrâneos para baixo (7,5 m) */
    const mesmos = niv.filter((X) => elevado(X) === (t === 'elevada')), k = Math.max(0, mesmos.indexOf(C));
    if (t === 'elevada') return 8.5 + 6 * k;
    if (t === 'superficie' && k === 0) return 0.35;
    /* cada corredor tem a sua profundidade preferida (nível da estação para ele, ou da linha); quem vem depois fica pelo menos 7,5 m abaixo */
    const base = (X, kk) => { if (kk === 0 && e.prof != null && e.prof !== '' && Number.isFinite(+e.prof)) return +e.prof; const nv = (e.niveis && e.niveis[X.id]) || (kk === 0 ? e.nivel : null) || X.nivel || 'media'; return (D.NIVEIS[nv] || D.NIVEIS.media).trilho; };
    let y = base(mesmos[0] || C, 0); for (let i = 1; i <= k; i++) y = Math.min(base(mesmos[i], i), y - ESPACO_NIVEL);
    return y;
  }
  /** Índice do corredor entre os do mesmo andar (0 = o mais raso/baixo). */
  function kAndar(M, e, C) { const niv = niveisDe(M, e), t = tipoEm(e, C) === 'elevada'; return Math.max(0, niv.filter((X) => (tipoEm(e, X) === 'elevada') === t).indexOf(C)); }

  // ─────────────────────────── traçado (eixo amostrado a cada 1 m) ───────────────────────────
  function hermite(p0, p1, t0, t1, n, out) {
    for (let i = 1; i <= n; i++) { const t = i / n, t2 = t * t, t3 = t2 * t, h00 = 2 * t3 - 3 * t2 + 1, h10 = t3 - 2 * t2 + t, h01 = -2 * t3 + 3 * t2, h11 = t3 - t2;
      out.push([h00 * p0[0] + h10 * t0[0] + h01 * p1[0] + h11 * t1[0], h00 * p0[1] + h10 * t0[1] + h01 * p1[1] + h11 * t1[1]]); }
  }
  const norm = (v) => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  /** Monta o eixo do corredor C. Devolve { X, Z, N, L, fechada, est: [{ id, s, d, h, Lp }] } ou null. */
  function eixo(M, C, G) {
    const ids = (C.estacoes || []).filter((id) => est(M, id)); if (ids.length < 2) return null;
    const P = ids.map((id) => { const e = est(M, id); return [+e.x, +e.z]; }), n = P.length, fechada = !!C.circular && n >= 3;
    const W = (i) => { const j = fechada ? (i + 1) % n : i + 1; if (j >= n) return []; return ((C.pontos || {})[ids[i] + '>' + ids[j]] || []).map((p) => [+p[0], +p[1]]); };
    const E = estiloDe(M, C), Ltr = Math.max(compTrem(E, C), ...M.linhas.filter((X) => X.expressoDe === C.id).map((X) => compTrem(estiloDe(M, X), X)));
    const Lp = ids.map((id) => { const e = est(M, id); return Math.max(40, +e.comp || (Ltr + 10)); });
    /* [269ª] trechos compartilhados: estação e trecho copiam a geometria do dono (direção, comprimento e as amostras do túnel) */
    const cp = compart(M).get(C.id), par = (i) => (cp && cp.pares[i]) || null;
    const infoPar = (i) => { const pr = par(i); if (!pr || !G) return null; const axO = G.corredores.get(pr.dono); if (!axO) return null; const so = axO.est, ja = so.findIndex((x) => x.id === pr.a), jb = so.findIndex((x) => x.id === pr.b); if (ja < 0 || jb < 0) return null; const nO = so.length;
      const sent = (jb === ja + 1 || (axO.fechada && ja === nO - 1 && jb === 0)) ? 1 : -1; return { axO, sa: so[ja], sb: so[jb], sent, dono: pr.dono }; };
    const IP = []; for (let i = 0; i < n - (fechada ? 0 : 1); i++) IP[i] = infoPar(i);
    const ED = ids.map((_, i) => { const a = (i < n - 1 || fechada) ? IP[i] : null, b = (i > 0 || fechada) ? IP[(i - 1 + n) % n] : null; if (a) return { so: a.sa, sent: a.sent, dono: a.dono }; if (b) return { so: b.sb, sent: b.sent, dono: b.dono }; return null; });
    const ant = (i) => { if (i === 0 && !fechada) return null; const k = (i - 1 + n) % n, w = W(k); return w.length ? w[w.length - 1] : P[k]; };
    const prox = (i) => { if (i === n - 1 && !fechada) return null; const w = W(i); return w.length ? w[0] : P[(i + 1) % n]; };
    const d = P.map((p, i) => { if (ED[i]) return [ED[i].so.d[0] * ED[i].sent, ED[i].so.d[1] * ED[i].sent]; const a = ant(i), b = prox(i); if (a && b) return norm(sub(b, a)); if (b) return norm(sub(b, p)); return norm(sub(p, a)); });
    ED.forEach((x, i) => { if (x) Lp[i] = x.so.Lp; });
    const h = Lp.map((l, i) => (ED[i] ? ED[i].so.h : l / 2 + 12));
    for (let i = 0; i < n - (fechada ? 0 : 1); i++) { const j = (i + 1) % n, c = dist(P[i], P[j]); const tot = h[i] + h[j]; if (tot > c * 0.8 && !IP[i]) { const f = (c * 0.8) / tot; if (!ED[i]) h[i] = Math.max(Lp[i] / 2 + 2, Math.min(h[i], h[i] * f)); if (!ED[j]) h[j] = Math.max(Lp[j] / 2 + 2, Math.min(h[j], h[j] * f)); } }
    const pts = [], marca = [];
    const reta = (a, b) => { const c = dist(a, b), m = Math.max(1, Math.ceil(c)); for (let k = 1; k <= m; k++) pts.push([a[0] + (b[0] - a[0]) * k / m, a[1] + (b[1] - a[1]) * k / m]); };
    const A = (i) => [P[i][0] - d[i][0] * h[i], P[i][1] - d[i][1] * h[i]], B = (i) => [P[i][0] + d[i][0] * h[i], P[i][1] + d[i][1] * h[i]];
    if (!fechada) { const c0 = [A(0)[0] - d[0][0] * 40, A(0)[1] - d[0][1] * 40]; pts.push(c0); reta(c0, A(0)); } else pts.push(A(0));
    for (let i = 0; i < n; i++) {
      const a = A(i), b = B(i); if (dist(pts[pts.length - 1], a) > 0.01) reta(pts[pts.length - 1], a);
      const iA = pts.length - 1; reta(a, b); marca.push({ i, iA, iB: pts.length - 1 });
      if (i === n - 1 && !fechada) { const fim = [b[0] + d[i][0] * 40, b[1] + d[i][1] * 40]; reta(b, fim); break; }
      const j = (i + 1) % n;
      if (IP[i]) {   /* [269ª] trecho compartilhado: as amostras do túnel do dono, do fim desta estação ao começo da próxima */
        const q = IP[i], axO = q.axO, s0 = q.sa.s + q.sent * q.sa.h, s1 = q.sb.s - q.sent * q.sb.h; let len = (s1 - s0) * q.sent; if (axO.fechada) len = ((len % axO.L) + axO.L) % axO.L;
        const m = Math.max(1, Math.ceil(len)); for (let t = 1; t <= m; t++) { const qq = noEixo(axO, s0 + q.sent * len * t / m); pts.push([qq.x, qq.z]); }
        continue;
      }
      const Q = [b].concat(W(i), [A(j)]);
      for (let k = 0; k < Q.length - 1; k++) {
        const c = dist(Q[k], Q[k + 1]), t0 = k === 0 ? [d[i][0] * c, d[i][1] * c] : [(Q[k + 1][0] - Q[k - 1][0]) / 2, (Q[k + 1][1] - Q[k - 1][1]) / 2];
        const t1 = k === Q.length - 2 ? [d[j][0] * c, d[j][1] * c] : [(Q[k + 2][0] - Q[k][0]) / 2, (Q[k + 2][1] - Q[k][1]) / 2];
        hermite(Q[k], Q[k + 1], t0, t1, Math.max(4, Math.ceil(c / 2)), pts);
      }
      if (fechada && i === n - 1) { /* volta ao início: o último ponto é A(0) */ }
    }
    /* comprimento acumulado e reamostragem a cada 1 m */
    const cum = [0]; for (let k = 1; k < pts.length; k++) cum.push(cum[k - 1] + dist(pts[k], pts[k - 1]));
    const Ltot = cum[cum.length - 1], N = Math.max(2, Math.floor(Ltot) + 1), X = new Float32Array(N), Z = new Float32Array(N);
    let q = 0; for (let k = 0; k < N; k++) { const s = Math.min(k, Ltot); while (q < cum.length - 2 && cum[q + 1] < s) q++; const f = (s - cum[q]) / Math.max(1e-6, cum[q + 1] - cum[q]); X[k] = pts[q][0] + (pts[q + 1][0] - pts[q][0]) * f; Z[k] = pts[q][1] + (pts[q + 1][1] - pts[q][1]) * f; }
    const estS = marca.map((mk) => ({ id: ids[mk.i], s: (cum[mk.iA] + cum[mk.iB]) / 2, d: d[mk.i], h: h[mk.i], Lp: Lp[mk.i], dono: ED[mk.i] ? ED[mk.i].dono : null }));
    /* [269ª] mapa para a via física: VIA (índice do dono em G.viaIds, −1 = própria), SV (s no eixo do dono), DV (±1: mesmo sentido ou contrário) */
    const VIA = new Int16Array(N).fill(-1), SV = new Float32Array(N), DV = new Int8Array(N).fill(1);
    for (let i = 0; i < n - (fechada ? 0 : 1); i++) {
      const q = IP[i]; if (!q || !G) continue; const j = (i + 1) % n, sa = estS[i].s, sbRaw = estS[j].s, sb = j < i ? sbRaw + (N - 1) : sbRaw;
      let vi = G.viaIds.indexOf(q.dono); if (vi < 0) { G.viaIds.push(q.dono); vi = G.viaIds.length - 1; }
      for (let k = Math.floor(sa - h[i]); k <= Math.ceil(sb + h[j]); k++) { if (!fechada && (k < 0 || k >= N)) continue; const kk = ((k % (N - 1)) + (N - 1)) % (N - 1); let so = q.sa.s + q.sent * (k - sa); if (q.axO.fechada) so = ((so % q.axO.L) + q.axO.L) % q.axO.L; VIA[kk] = vi; SV[kk] = so; DV[kk] = q.sent; if (fechada && kk === 0) { VIA[N - 1] = vi; SV[N - 1] = so; DV[N - 1] = q.sent; } }
    }
    return { X, Z, N, L: N - 1, fechada, est: estS, VIA, SV, DV };
  }

  // ─────────────────────────── layout de um nível de estação ───────────────────────────
  /** Medidas transversais: vias (u), plataformas, meia distância das vias locais (m) e do expresso (mX), extensão (u0..u1). */
  function secao(M, e, C) {
    const t = tipoEm(e, C), E = estiloDe(M, C), TE = D.TIPOS_ESTACAO[t] || D.TIPOS_ESTACAO.lateral, borda = E.W / 2 + 0.08;
    const temX = M.linhas.filter((X) => X.expressoDe === C.id), xPara = temX.some((X) => (X.estacoes || []).indexOf(e.id) >= 0);
    const pw = +e.largPlat || TE.plat, out = { tipo: t, E, borda, vias: [], plats: [], m: E.meia, mX: null, expressos: temX };
    if (t === 'central') { out.m = pw / 2 + borda; out.plats.push({ u0: -pw / 2, u1: pw / 2, serve: [-1, 1] }); }
    else if (t === 'espanhola') { const pl = TE.lat; out.m = pw / 2 + borda; out.plats.push({ u0: -pw / 2, u1: pw / 2, serve: [-1, 1] }); [-1, 1].forEach((s) => { const a = out.m + borda, b = a + pl; out.plats.push({ u0: s > 0 ? a : -b, u1: s > 0 ? b : -a, serve: [s] }); }); }
    else if (t === 'expressa') { out.m = E.meia; [-1, 1].forEach((s) => { const a = out.m + borda, b = a + pw; out.plats.push({ u0: s > 0 ? a : -b, u1: s > 0 ? b : -a, serve: [s, 2 * s] }); }); out.mX = out.m + 2 * borda + pw; }
    else { out.m = E.meia; [-1, 1].forEach((s) => { const a = out.m + borda, b = a + pw; out.plats.push({ u0: s > 0 ? a : -b, u1: s > 0 ? b : -a, serve: [s] }); }); }
    let ext = Math.max(out.m + borda, ...out.plats.map((p) => Math.max(Math.abs(p.u0), Math.abs(p.u1))));
    if (temX.length && out.mX == null) out.mX = ext + 1.2 + E.W / 2;   /* expresso passa por trás da parede (túnel próprio) */
    out.vias.push({ u: -out.m, lado: -1 }, { u: out.m, lado: 1 });
    if (temX.length) { out.vias.push({ u: -out.mX, lado: -2, expresso: true, dentro: t === 'expressa' }, { u: out.mX, lado: 2, expresso: true, dentro: t === 'expressa' }); if (t === 'expressa') ext = out.mX + borda; }
    out.ext = ext + 0.35; out.xPara = xPara; return out;
  }
  /** Retângulo menos buracos (todos no mesmo referencial a/u): devolve retângulos que não se sobrepõem. */
  function retMenos(r, buracos) {
    const bs = (buracos || []).filter((b) => b.a1 > r.a0 && b.a0 < r.a1 && b.u1 > r.u0 && b.u0 < r.u1); if (!bs.length) return [r];
    const as = [r.a0, r.a1]; bs.forEach((b) => { as.push(cl(b.a0, r.a0, r.a1), cl(b.a1, r.a0, r.a1)); }); as.sort((x, y) => x - y);
    const out = [];
    for (let i = 0; i < as.length - 1; i++) {
      const a0 = as[i], a1 = as[i + 1]; if (a1 - a0 < 1e-4) continue; const am = (a0 + a1) / 2;
      const cort = bs.filter((b) => b.a0 <= am && b.a1 >= am).map((b) => [Math.max(r.u0, b.u0), Math.min(r.u1, b.u1)]).sort((x, y) => x[0] - y[0]);
      let u = r.u0; cort.forEach(([c0, c1]) => { if (c0 > u + 1e-4) out.push(Object.assign({}, r, { a0, a1, u0: u, u1: c0 })); u = Math.max(u, c1); });
      if (r.u1 > u + 1e-4) out.push(Object.assign({}, r, { a0, a1, u0: u, u1: r.u1 }));
    }
    return out;
  }
  /** Layout completo do nível (estação e × corredor C, nível k). Referencial: a ao longo da via (sentido da linha), u para a direita, y absoluto. */
  function layoutNivel(M, e, C, k, frame, Lp) {
    const S = secao(M, e, C), E = S.E, yT = yTrilho(M, e, C), yP = yT + E.piso, tipo = S.tipo, elev = tipo === 'elevada', sup = tipo === 'superficie' && yT > -1;
    const L2 = Lp / 2, cxa = S.ext, pisos = [], buracos = [], escadas = [], mez = [], entradas = [], catracas = [], maquinas = [], cabines = [];
    const nivel = elev ? 'elevada' : sup ? 'superficie' : (k > 0 ? 'baldeacao' : ((e.nivel === 'rasa' && (tipo === 'lateral')) ? 'rasa' : (e.nivel === 'profunda' ? 'profunda' : 'media')));
    const tetoP = yP + (E.estacao.teto === 'abobada' ? (E.estacao.alturaAbobada || 5.9) - E.piso + 0.7 : E.estacao.teto === 'tubo' ? 3.4 : 3.6);
    const caixa = { a0: -L2 - 6, a1: L2 + 6, u0: -cxa, u1: cxa, y0: yT - 0.35, y1: tetoP };
    const buracoPlat = [];   /* aberturas no piso das plataformas (escadas que descem/sobem dali) */
    /* plataformas e leito das vias */
    S.plats.forEach((p, i) => { p.a0 = -L2; p.a1 = L2; p.i = i; });
    /* escada genérica: de (a0, y0) a (a1, y1) na faixa u, largura w; tipo 'escada' | 'rolante' */
    const esc = (a0, a1, u, w, y0, y1, zona, tipo2, extra) => { const r = Object.assign({ a0: Math.min(a0, a1), a1: Math.max(a0, a1), u0: u - w / 2, u1: u + w / 2, ya: a0 < a1 ? y0 : y1, yb: a0 < a1 ? y1 : y0, tipo: tipo2 || 'escada', zona, sobe: a0 < a1 ? (y1 > y0 ? 1 : -1) : (y0 > y1 ? 1 : -1) }, extra || {}); escadas.push(r); return r; };
    const lenEsc = (dy) => Math.abs(dy) * K_ESC, lenRol = (dy) => Math.abs(dy) / TAN_ROL;
    const wEsc = (p) => Math.max(1.2, Math.min(2.2, (p.u1 - p.u0) - 1.8));
    /* bloco de mezanino: centro aC, comprimento Lm, y; pagos = intervalo de a pago; fare lines */
    const mezBloco = (aC, Lm, y, larg, pago, linhasCat) => { const m = { a0: aC - Lm / 2, a1: aC + Lm / 2, u0: -larg, u1: larg, y, pago, cat: linhasCat, buracos: [] }; mez.push(m); return m; };
    const linhaCat = (a, sinalPago, u0, u1, y) => {   /* sinalPago: +1 = área paga em a maior que a linha */
      const W = u1 - u0, lanes = [], nC = Math.max(3, Math.min(8, Math.floor((W - 4.2) / 0.9)));
      let u = u0 + 0.6; cabines.push({ a: a + sinalPago * -2.2, u: u + 1.0, y, ang: 0 }); u += 2.4;
      for (let i = 0; i < nC; i++) { lanes.push({ u0: u, u1: u + 0.62, tipo: 'catraca' }); u += 0.9; }
      lanes.push({ u0: u + 0.1, u1: u + 1.05, tipo: 'portao' }); u += 1.4;
      if (u + 1.4 < u1) lanes.push({ u0: u, u1: u + 0.8, tipo: 'giratoria' });
      const c = { a, sinal: sinalPago, u0, u1, y, lanes }; catracas.push(c);
      [-1, 1].forEach((s) => { if (u1 - 1.6 > u0 + 4) maquinas.push({ a: a - sinalPago * 4.5, u: s < 0 ? u0 + 0.5 : u1 - 0.5, y, ang: s < 0 ? Math.PI / 2 : -Math.PI / 2 }); });
      return c;
    };
    if (nivel === 'rasa' || nivel === 'superficie') {
      /* sem mezanino: área de controle no fim de cada plataforma lateral, bloqueios no nível da plataforma, escada direto da calçada
       * (na rasa a escada desce da calçada; na de superfície ela sobe do chão até a plataforma) */
      S.plats.forEach((p) => {
        const s = (p.u0 + p.u1) > 0 ? 1 : -1;
        [-1, 1].forEach((sa) => {
          const aIni = sa * L2, aFim = sa * (L2 + 13), uIn = s > 0 ? p.u0 : -(CALCADA + 1.3), uOut = s > 0 ? CALCADA + 1.3 : p.u1;
          const ctrl = { a0: Math.min(aIni, aFim), a1: Math.max(aIni, aFim), u0: Math.min(uIn, uOut), u1: Math.max(uIn, uOut), y: yP };
          mez.push(Object.assign({ pago: null, cat: [], buracos: [], controle: true }, ctrl));
          linhaCat(sa * (L2 + 3.2), -sa, ctrl.u0, ctrl.u1, yP);
          const len = lenEsc(yP), r = esc(sa * (L2 + 11), sa * (L2 + 11 + len), s * CALCADA, 1.6, yP, 0, 'livre'); r.rua = true;
          entradas.push({ a0: r.a0, a1: r.a1, u0: r.u0, u1: r.u1, sa, s, desce: !sup });
          if (!sup) buracos.push({ a0: r.a0, a1: r.a1, u0: r.u0 - 0.05, u1: r.u1 + 0.05 });
        });
      });
      caixa.a0 = -L2 - 14; caixa.a1 = L2 + 14; caixa.u0 = Math.min(caixa.u0, -(CALCADA + 1.3)); caixa.u1 = Math.max(caixa.u1, CALCADA + 1.3); caixa.ctrl = true;
    } else if (nivel === 'media' || nivel === 'profunda' || nivel === 'elevada') {
      const yM = elev ? yP - 4.6 : Y_MEZ, Lm = 64, larg = CALCADA + 1.3, pagoH = 15;
      const m = mezBloco(0, Lm, yM, larg, { a0: -pagoH, a1: pagoH }, []);
      m.cat.push(linhaCat(-pagoH, 1, -larg, larg, yM), linhaCat(pagoH, -1, -larg, larg, yM));
      /* [269ª] sanitários (masculino e feminino) na área livre de uma ponta do mezanino, encostados na parede; portas para o meio */
      if (!elev) { const a0 = pagoH + 6.5, a1 = a0 + 6.8, u0 = larg - 4.05, uMeio = (a0 + a1) / 2; m.banheiro = { a0, a1, u0, u1: larg, meio: uMeio, portas: [[a0 + 1.0, a0 + 2.0], [a1 - 2.0, a1 - 1.0]] }; m.bloqueios = [{ a0: a0 - 0.3, a1: a1 + 0.3, u0: u0 - 0.3, u1: larg }]; }
      /* acesso às plataformas (escadas fixas na média/elevada; escadas rolantes + fixa na profunda) */
      S.plats.forEach((p) => {
        const uc = (p.u0 + p.u1) / 2, w = wEsc(p), dy = yM - yP;
        [-1, 1].forEach((sa) => {
          if (nivel === 'profunda') {
            const len = lenRol(dy), a0 = sa * 4, a1 = sa * (4 + len), wb = Math.min(3.8, (p.u1 - p.u0) - 1.2);
            const r = esc(a0, a1, uc, wb, yM, yP, 'paga', 'rolante', { nRol: wb > 3 ? 2 : 1 }); m.buracos.push({ a0: r.a0, a1: r.a1, u0: r.u0 - 0.1, u1: r.u1 + 0.1 });
          } else {
            const len = lenEsc(dy), aTop = sa * 3.5, aBot = sa * (3.5 + len);
            const r = esc(aTop, aBot, uc, w, yM, yP, 'paga'); m.buracos.push({ a0: r.a0, a1: r.a1, u0: r.u0 - 0.1, u1: r.u1 + 0.1 });
            if (elev) buracoPlat.push({ a0: r.a0, a1: r.a1 - (r.sobe > 0 ? 1.2 : 0), u0: r.u0 - 0.15, u1: r.u1 + 0.15, plat: p.i, chao: true });   /* elevada: a escada sobe do mezanino e fura o piso da plataforma */
          }
        });
      });
      /* escadas da rua (4: dois lados × duas pontas) */
      [-1, 1].forEach((sa) => [-1, 1].forEach((s) => {
        const dy = yM, len = lenEsc(dy), aB = sa * (Lm / 2 - 3), aT = sa * (Lm / 2 - 3 + len), u = s * CALCADA;
        const r = esc(aT, aB, u, 1.6, 0, yM, 'livre'); r.rua = true; entradas.push({ a0: r.a0, a1: r.a1, u0: r.u0, u1: r.u1, sa, s, desce: !elev });
        if (!elev) buracos.push({ a0: r.a0, a1: r.a1, u0: r.u0 - 0.05, u1: r.u1 + 0.05 });
      }));
    } else {
      /* nível de baldeação (k ≥ 1): mezaninos nas duas pontas, perto da rua, com rolantes até a plataforma */
      const yM = Y_MEZ, Lm = 34, larg = CALCADA + 1.3;
      [-1, 1].forEach((sa) => {
        const aC = sa * Math.max(L2 - 10, 31), m = mezBloco(aC, Lm, yM, larg, sa > 0 ? { a0: aC - Lm / 2, a1: aC } : { a0: aC, a1: aC + Lm / 2 }, []);
        m.cat.push(linhaCat(aC, -sa, -larg, larg, yM));
        S.plats.forEach((p) => {
          const uc = (p.u0 + p.u1) / 2, dy = yM - yP, len = lenRol(dy), wb = Math.min(3.8, (p.u1 - p.u0) - 1.2);
          const a0 = aC - sa * 6, a1 = a0 - sa * len, r = esc(a0, a1, uc, wb, yM, yP, 'paga', 'rolante', { nRol: wb > 3 ? 2 : 1 });
          m.buracos.push({ a0: Math.max(r.a0, m.a0), a1: Math.min(r.a1, m.a1), u0: r.u0 - 0.1, u1: r.u1 + 0.1 });
        });
        [-1, 1].forEach((s) => { const len = lenEsc(yM), aB = aC + sa * (Lm / 2 - 3), aT = aB + sa * len, u = s * CALCADA; const r = esc(aT, aB, u, 1.6, 0, yM, 'livre'); r.rua = true; entradas.push({ a0: r.a0, a1: r.a1, u0: r.u0, u1: r.u1, sa, s, desce: true }); buracos.push({ a0: r.a0, a1: r.a1, u0: r.u0 - 0.05, u1: r.u1 + 0.05 }); });
      });
    }
    /* ─── pisos andáveis (para a física) ─── */
    const P = (r, y, zona, ex) => pisos.push(Object.assign({ a0: r.a0, a1: r.a1, u0: r.u0, u1: r.u1, ya: y, yb: y, eixo: 'a', zona }, ex || {}));
    S.plats.forEach((p) => {
      /* só a escada que SOBE do mezanino (estação elevada) fura o piso da plataforma; as que descem do mezanino pousam nela */
      const bur = buracoPlat.filter((b) => b.plat === p.i);
      retMenos({ a0: p.a0, a1: p.a1, u0: p.u0, u1: p.u1 }, bur).forEach((r) => P(r, yP, 'paga', { plat: p.i }));
    });
    /* leito das vias (entre/ao lado das plataformas) */
    const yV = yT - 0.2;
    S.vias.forEach((v) => { if (v.expresso && !v.dentro) return; P({ a0: caixa.a0 + (caixa.ctrl ? 14 : 0), a1: caixa.a1 - (caixa.ctrl ? 14 : 0), u0: v.u - S.borda, u1: v.u + S.borda }, yV, 'via', { via: v.lado }); });
    mez.forEach((m) => {
      const zonas = [];
      if (m.controle) zonas.push({ a0: m.a0, a1: m.a1, zona: 'misto' });
      else if (m.pago) { if (m.pago.a0 > m.a0 + 0.01) zonas.push({ a0: m.a0, a1: m.pago.a0, zona: 'livre' }); zonas.push({ a0: m.pago.a0, a1: m.pago.a1, zona: 'paga' }); if (m.pago.a1 < m.a1 - 0.01) zonas.push({ a0: m.pago.a1, a1: m.a1, zona: 'livre' }); }
      zonas.forEach((z) => retMenos({ a0: z.a0, a1: z.a1, u0: m.u0, u1: m.u1 }, m.buracos.concat(m.bloqueios || [])).forEach((r) => P(r, m.y, z.zona, { mez: true })));
      const B = m.banheiro; if (B) {   /* [269ª] piso dos sanitários: 2 salas (paredes de 0,3 m) + a passagem de cada porta */
        P({ a0: B.a0, a1: B.meio - 0.15, u0: B.u0, u1: B.u1 - 0.05 }, m.y, 'livre', { banheiro: 'M' }); P({ a0: B.meio + 0.15, a1: B.a1, u0: B.u0, u1: B.u1 - 0.05 }, m.y, 'livre', { banheiro: 'F' });
        B.portas.forEach(([pa0, pa1]) => P({ a0: pa0, a1: pa1, u0: B.u0 - 0.32, u1: B.u0 + 0.02 }, m.y, 'livre', { portaBanheiro: true }));
      }
    });
    /* área de controle (rasa): pago entre a linha de bloqueios e a plataforma */
    pisos.filter((p) => p.zona === 'misto').forEach((p) => { const c = catracas.find((q) => q.a > p.a0 - 0.01 && q.a < p.a1 + 0.01 && q.u0 <= p.u0 + 0.01 && q.u1 >= p.u1 - 0.01); if (!c) { p.zona = 'livre'; return; }
      const pago = Object.assign({}, p), livre = Object.assign({}, p); if (c.sinal > 0) { pago.a0 = c.a; livre.a1 = c.a; } else { pago.a1 = c.a; livre.a0 = c.a; } pago.zona = 'paga'; livre.zona = 'livre'; pisos.splice(pisos.indexOf(p), 1, pago, livre); });
    escadas.forEach((r) => pisos.push({ a0: r.a0, a1: r.a1, u0: r.u0, u1: r.u1, ya: r.ya, yb: r.yb, eixo: 'a', zona: r.zona, escada: r.tipo, rua: !!r.rua, sobe: r.sobe, nRol: r.nRol }));
    return { e, C, k, frame, Lp, S, E, yT, yP, tipo, nivel, caixa, pisos, buracos, escadas, mez, entradas, catracas, maquinas, cabines, buracoPlat, aberturas: [] };
  }

  // ─────────────────────────── compilação da malha ───────────────────────────
  let _cache = null;
  function compilar(M) {
    if (!M) return null; if (_cache && _cache.M === M && _cache.geo === M.geo) return _cache.G;
    const G = { linhas: new Map(), corredores: new Map(), niveis: [], porEst: new Map(), erros: [], viaIds: [] };
    /* 1) eixo de cada corredor (na ordem das linhas: quem compartilha via copia a geometria do dono, que vem antes) */
    M.linhas.forEach((L) => { if (L.expressoDe) return; try { const ax = eixo(M, L, G); if (ax) G.corredores.set(L.id, Object.assign(ax, { C: L, cid: L.id })); } catch (er) { G.erros.push(L.id + ': ' + er.message); } });
    /* 2) níveis das estações (layout) */
    G.corredores.forEach((ax, cid) => {
      ax.est.forEach((st) => {
        if (st.dono && st.dono !== cid) { const axO = G.corredores.get(st.dono), so = axO && axO.est.find((x) => x.id === st.id); st.EL = so && so.EL; if (st.EL) return; }   /* [269ª] estação da via compartilhada: o nível é o do dono */
        const e = est(M, st.id), C = ax.C, k = kAndar(M, e, C);
        const frame = { cx: +e.x, cz: +e.z, tx: st.d[0], tz: st.d[1], nx: -st.d[1], nz: st.d[0] };
        const EL = layoutNivel(M, e, C, k, frame, st.Lp); EL.s = st.s; EL.h = st.h; EL.cid = cid; G.niveis.push(EL);
        if (!G.porEst.has(e.id)) G.porEst.set(e.id, []); G.porEst.get(e.id).push(EL); st.EL = EL;
      });
    });
    /* 2b) [269ª] PASSAGENS DE BALDEAÇÃO: o corredor de cada nível mais fundo (mezanino da ponta, área paga) liga-se à área paga do nível
     *  de cima por um túnel de pedestres de 3 m na cota dos mezaninos — como as passagens de baldeação de Nova York. */
    G.passagens = []; G.porEst.forEach((lst) => { try { passagensDe(lst, G); } catch (er) { G.erros.push('passagem: ' + er.message); } });
    /* 3) greide, meia distância das vias, velocidade e estrutura (por corredor) */
    G.corredores.forEach((ax, cid) => {
      const C = ax.C, E = estiloDe(M, C), N = ax.N, Y = new Float32Array(N), MEIA = new Float32Array(N), MX = new Float32Array(N), EST = new Uint8Array(N), VL = new Float32Array(N);
      const st = ax.est, fechada = ax.fechada, L = ax.L;
      const yE = st.map((s) => s.EL.yT), mE = st.map((s) => s.EL.S.m), mxE = st.map((s) => s.EL.S.mX || (s.EL.S.m + 3.8));
      const dS = (a, b) => { let d = b - a; if (fechada) { d = ((d % L) + L) % L; } return d; };
      for (let k = 0; k < N; k++) {
        /* estação anterior/seguinte no s */
        let iA = -1, iB = -1, dA = 1e9, dB = 1e9;
        st.forEach((s, i) => { const da = fechada ? dS(s.s, k) : k - s.s, db = fechada ? dS(k, s.s) : s.s - k; if (da >= 0 && da < dA) { dA = da; iA = i; } if (db >= 0 && db < dB) { dB = db; iB = i; } });
        if (iA < 0) { iA = iB; dA = 0; } if (iB < 0) { iB = iA; dB = 0; }
        const a = st[iA], b = st[iB], dentroA = dA <= a.h, dentroB = dB <= b.h;
        if (dentroA || dentroB || iA === iB) { const s0 = dentroA ? a : b, i0 = dentroA ? iA : iB; Y[k] = yE[i0]; MEIA[k] = mE[i0]; MX[k] = mxE[i0]; EST[k] = (dentroA ? dA : dB) <= s0.Lp / 2 + 6 ? 9 : 0; }
        else {
          const tot = dA + dB - a.h - b.h, f = (dA - a.h) / Math.max(1, tot); Y[k] = yE[iA] + (yE[iB] - yE[iA]) * rampa(f);
          const tr = Math.max(5, Math.min(60, tot / 2)), fa = sm(1 - (dA - a.h) / tr), fb = sm(1 - (dB - b.h) / tr), base = E.meia, baseX = base + 3.8;
          MEIA[k] = base + (mE[iA] - base) * fa + (mE[iB] - base) * fb; MX[k] = baseX + (mxE[iA] - baseX) * fa + (mxE[iB] - baseX) * fb;
          EST[k] = 0;
        }
      }
      /* estrutura fora das estações: elevado, superfície, trincheira, túnel (método) */
      const met = C.metodos || {};
      for (let k = 0; k < N; k++) {
        if (EST[k] === 9 || ax.VIA[k] >= 0) continue; const y = Y[k];
        if (y >= 4.5) EST[k] = 5; else if (y > -1) EST[k] = 4; else if (y > -7) EST[k] = 3;
        else {
          let iA = 0; st.forEach((s, i) => { if ((fechada ? dS(s.s, k) : k - s.s) >= 0) iA = i; });
          const key = st[iA].id + '>' + (st[(iA + 1) % st.length] || st[iA]).id, mm = met[key] || (y > -16 ? 'vala' : 'shield');
          EST[k] = mm === 'shield' ? 1 : (mm === 'natm' || mm === 'rocha') ? 2 : 0;
        }
      }
      /* velocidade máxima na curva: v = √(a·R), a = 1,1 m/s² (olha ±8 m) */
      const vmax = cl(+C.vmax || E.vmax, 20, 140) / 3.6;
      for (let k = 0; k < N; k++) {
        const i0 = fechada ? (k - 8 + N - 1) % (N - 1) : Math.max(0, k - 8), i1 = fechada ? (k + 8) % (N - 1) : Math.min(N - 1, k + 8);
        const ax1 = ax.X[k] - ax.X[i0], az1 = ax.Z[k] - ax.Z[i0], ax2 = ax.X[i1] - ax.X[k], az2 = ax.Z[i1] - ax.Z[k];
        const l1 = Math.hypot(ax1, az1), l2 = Math.hypot(ax2, az2); let ang = 0; if (l1 > 0.5 && l2 > 0.5) ang = Math.acos(cl((ax1 * ax2 + az1 * az2) / (l1 * l2), -1, 1));
        const R = ang > 1e-4 ? ((l1 + l2) / 2) / ang : 1e5; VL[k] = Math.min(vmax, Math.sqrt(1.1 * R));
      }
      /* [269ª] trechos e estações na via de outro corredor: greide, vias e estrutura copiados do dono; EST = 8 (o dono desenha) */
      for (let k = 0; k < N; k++) { if (ax.VIA[k] < 0) continue; const axO = G.corredores.get(G.viaIds[ax.VIA[k]]); if (!axO || !axO.Y) continue; const q = noEixo(axO, ax.SV[k]); Y[k] = q.y; MEIA[k] = q.meia; MX[k] = q.meiaX; EST[k] = 8; }
      Object.assign(ax, { Y, MEIA, MX, EST, VL, E, vmax });
    });
    /* 4) linhas (cada uma aponta para o eixo do seu corredor) */
    M.linhas.forEach((L) => {
      const C = corredorDe(M, L), ax = G.corredores.get(C.id); if (!ax) return; const E = estiloDe(M, L), expresso = !!L.expressoDe;
      const para = (L.estacoes || []).map((id) => ax.est.find((s) => s.id === id)).filter(Boolean).sort((a, b) => a.s - b.s);
      if (para.length < 2) return;
      const Ltr = compTrem(E, L), mao = E.mao === 'esquerda' ? -1 : 1;
      G.linhas.set(L.id, { L, C, ax, E, expresso, para, Ltr, mao, fechada: ax.fechada && !expresso, cap: cl(Math.round(+(L.vagoes || E.vagoes)), 1, 12) * E.cap, vagoes: cl(Math.round(+(L.vagoes || E.vagoes)), 1, 12), vmax: Math.min(ax.vmax, cl(+L.vmax || E.vmax, 20, 140) / 3.6) });
    });
    _cache = { M, geo: M.geo, G }; return G;
  }
  /** [269ª] Passagens entre os níveis subterrâneos de uma estação (cada nível ≥ 1 liga-se ao de cima pelas duas pontas). */
  function passagensDe(lst, G) {
    const sub = lst.filter((EL) => EL.tipo !== 'elevada' && EL.yT < -1).sort((a, b) => b.yT - a.yT);
    for (let i = 1; i < sub.length; i++) {
      const E1 = sub[i], E0 = sub[i - 1]; if (E1.nivel !== 'baldeacao') continue;
      E1.mez.forEach((m1, j) => {
        if (!m1.pago) return; const aIn = Math.abs(m1.pago.a0 - m1.a0) < 0.01 ? m1.a0 : m1.a1, [tx, tz] = paraMundo(E1.frame, aIn, 0);
        const [ta, tu] = paraLocal(E0.frame, tx, tz); let S0 = null, yS;
        const m0 = E0.mez.find((m) => !m.controle && m.pago);
        if (m0) { if (Math.abs(tu) <= m0.u1 && ta > m0.pago.a0 && ta < m0.pago.a1) return; const sg = tu >= 0 ? 1 : -1; S0 = { a: cl(ta, m0.pago.a0 + 2.2, m0.pago.a1 - 2.2), u: sg * m0.u1, tipo: 'mezLado', sg }; yS = m0.y; }
        else if (E0.nivel === 'rasa') { const sg = tu >= 0 ? 1 : -1, p = E0.S.plats.find((pp) => Math.sign(pp.u0 + pp.u1) === sg); if (!p) return; S0 = { a: cl(ta, -E0.Lp / 2 + 6, E0.Lp / 2 - 6), u: sg > 0 ? p.u1 : p.u0, tipo: 'caixaLado', sg, plat: p }; yS = E0.yP; }
        else return;
        const [sx, sz] = paraMundo(E0.frame, S0.a, S0.u), dx = tx - sx, dz = tz - sz, L = Math.hypot(dx, dz); if (L < 2) return;
        const t = [dx / L, dz / L], fr = { cx: (sx + tx) / 2, cz: (sz + tz) / 2, tx: t[0], tz: t[1], nx: -t[1], nz: t[0] }, yT0 = m1.y;
        const PS = { id: E1.e.id + '|' + E1.cid + '|' + j, e: E1.e, de: E0, para: E1, fr, L, a0: -L / 2 - 0.6, a1: L / 2 + 0.6, u0: -1.5, u1: 1.5, ya: yS, yb: yT0, linhas: [E0.C, E1.C] };
        G.passagens.push(PS);
        E0.aberturas.push(S0.tipo === 'mezLado' ? { tipo: 'mezLado', sg: S0.sg, a0: S0.a - 1.7, a1: S0.a + 1.7, y0: yS, y1: yS + 2.7 } : { tipo: 'caixaLado', sg: S0.sg, a0: S0.a - 1.7, a1: S0.a + 1.7, y0: yS, y1: yS + 2.7, uPlat: S0.u });
        E1.aberturas.push({ tipo: 'mezTopo', a: aIn, u0: -1.7, u1: 1.7, y0: yT0, y1: yT0 + 2.7 });
      });
    }
  }
  /** Ponto do eixo em s (interpolado): { x, z, y, tx, tz, nx, nz }. */
  function noEixo(ax, s) {
    const N = ax.N; if (ax.fechada) s = ((s % ax.L) + ax.L) % ax.L; else s = cl(s, 0, ax.L);
    const i = Math.min(N - 2, Math.floor(s)), f = s - i, j = i + 1;
    const x = ax.X[i] + (ax.X[j] - ax.X[i]) * f, z = ax.Z[i] + (ax.Z[j] - ax.Z[i]) * f, y = ax.Y ? ax.Y[i] + (ax.Y[j] - ax.Y[i]) * f : 0;
    const i0 = Math.max(0, i - 2), i1 = Math.min(N - 1, i + 3); let tx = ax.X[i1] - ax.X[i0], tz = ax.Z[i1] - ax.Z[i0]; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
    const meia = ax.MEIA ? ax.MEIA[i] + (ax.MEIA[j] - ax.MEIA[i]) * f : 1.9, meiaX = ax.MX ? ax.MX[i] + (ax.MX[j] - ax.MX[i]) * f : 5.7;
    return { x, z, y, tx, tz, nx: -tz, nz: tx, meia, meiaX, est: ax.EST ? ax.EST[i] : 0 };
  }
  /** Local (a, u) de um nível → mundo; e o inverso. */
  const paraMundo = (fr, a, u) => [fr.cx + a * fr.tx + u * fr.nx, fr.cz + a * fr.tz + u * fr.nz];
  const paraLocal = (fr, x, z) => { const dx = x - fr.cx, dz = z - fr.cz; return [dx * fr.tx + dz * fr.tz, dx * fr.nx + dz * fr.nz]; };

  // ─────────────────────────── rotas (Dijkstra por origem) ───────────────────────────
  let _rotas = null;
  function rotas(M) {
    const G = compilar(M); if (_rotas && _rotas.G === G) return _rotas;
    const nos = [], idx = new Map(), adj = [];
    const no = (lid, eid) => { const k = lid + '|' + eid; if (!idx.has(k)) { idx.set(k, nos.length); nos.push({ lid, eid }); adj.push([]); } return idx.get(k); };
    G.linhas.forEach((LG, lid) => {
      const p = LG.para, v = Math.max(8, LG.vmax * 0.62);
      for (let i = 0; i < p.length - (LG.fechada ? 0 : 1); i++) {
        const a = p[i], b = p[(i + 1) % p.length], d = LG.fechada ? ((b.s - a.s) % LG.ax.L + LG.ax.L) % LG.ax.L : b.s - a.s, t = d / v + 25;
        const na = no(lid, a.id), nb = no(lid, b.id); adj[na].push({ j: nb, t, dir: 1 }); adj[nb].push({ j: na, t, dir: -1 });
      }
    });
    const porE = new Map(); nos.forEach((n, i) => { if (!porE.has(n.eid)) porE.set(n.eid, []); porE.get(n.eid).push(i); });
    porE.forEach((lst) => lst.forEach((i) => lst.forEach((j) => { if (i !== j) adj[i].push({ j, t: 180, troca: true }); })));
    _rotas = { G, nos, idx, adj, porE, cache: new Map() }; return _rotas;
  }
  /** Pernas de viagem de origem → destino: [{ linha, dir, desce }] (null se não há caminho). */
  function viagem(M, o, d) {
    if (o === d) return null; const R = rotas(M); let tab = R.cache.get(o);
    if (!tab) {
      const n = R.nos.length, dd = new Float64Array(n).fill(Infinity), pr = new Int32Array(n).fill(-1), prE = new Array(n), vis = new Uint8Array(n);
      (R.porE.get(o) || []).forEach((i) => { dd[i] = 0; });
      for (;;) { let u = -1, b = Infinity; for (let i = 0; i < n; i++) if (!vis[i] && dd[i] < b) { b = dd[i]; u = i; } if (u < 0) break; vis[u] = 1;
        R.adj[u].forEach((ed) => { const nd = dd[u] + ed.t; if (nd < dd[ed.j]) { dd[ed.j] = nd; pr[ed.j] = u; prE[ed.j] = ed; } }); }
      tab = { dd, pr, prE }; R.cache.set(o, tab); if (R.cache.size > 400) R.cache.delete(R.cache.keys().next().value);
    }
    let best = -1, bt = Infinity; (R.porE.get(d) || []).forEach((i) => { if (tab.dd[i] < bt) { bt = tab.dd[i]; best = i; } }); if (best < 0) return null;
    const cam = []; let u = best; while (u >= 0 && tab.pr[u] >= 0) { cam.push({ no: u, ed: tab.prE[u] }); u = tab.pr[u]; } cam.reverse();
    const pernas = []; cam.forEach(({ no: u2, ed }) => { if (ed.troca) return; const n = R.nos[u2], ult = pernas[pernas.length - 1]; if (ult && ult.linha === n.lid && ult.dir === ed.dir) ult.desce = n.eid; else pernas.push({ linha: n.lid, dir: ed.dir, desce: n.eid }); });
    return pernas.length ? { pernas, t: bt } : null;
  }

  // ─────────────────────────── gerador: cidade metropolitana (tamanho real) ───────────────────────────
  /** Gera a malha alinhada à grade do Mundo procedural (avenidas a cada 5 ruas). opc: { semente, quadra, estilo } */
  function gerarCidade(m, opc) {
    opc = opc || {}; const semente = opc.semente != null ? opc.semente | 0 : 2026, quadra = opc.quadra || 80, P = quadra + 13, s5 = ((semente % 5) + 5) % 5, s5z = (((semente + 3) % 5) + 5) % 5;
    const AX = (j) => P * (s5 + 5 * j), AZ = (j) => P * (s5z + 5 * j);   /* eixo das avenidas (grade do od-mundo-procedural.js) */
    const M = novo(); M.empresa.estilo = opc.estilo || 'ny_b'; M.empresa.obras.aoEditar = true;
    const nomeAvX = (j) => 'Av. ' + D.AVENIDAS[((j % 20) + 20) % 20], nomeAvZ = (l) => 'Rua ' + (110 + 10 * l);
    const chave = new Map();
    const estacao = (j, l, ex) => {
      const k = j + ',' + l; if (chave.has(k)) { const e = chave.get(k); if (ex && ex.tipos) e.tipos = Object.assign(e.tipos || {}, ex.tipos); return e.id; }
      const e = Object.assign({ id: 'E' + (M.estacoes.length + 1), nome: nomeAvZ(l) + ' · ' + nomeAvX(j).replace('Av. ', ''), x: +AX(j).toFixed(2), z: +AZ(l).toFixed(2), tipo: 'lateral', nivel: 'media' }, ex || {});
      chave.set(k, e); M.estacoes.push(e); return e.id;
    };
    const linha = (L) => { const o = Object.assign({ trens: 8, estacoes: [], pontos: {} }, L); M.linhas.push(o); return o; };
    /* Linha A (azul) — N–S sob a Av. Atlântida, estações rasas (estilo IRT de 1904: plataformas laterais, entrada por sentido) */
    const A = linha({ id: 'A', sigla: 'A', nome: 'Linha A — ' + nomeAvX(-6), cor: '#0039a6', estilo: 'ny_b', trens: 9 });
    for (let l = -9; l <= 9; l++) A.estacoes.push(estacao(-6, l, { nivel: l % 3 === 0 ? 'media' : 'rasa' }));
    /* Linha 1 (vermelha, local) e 2 (expresso) — corredor de 4 vias sob a Av. Central; estações expressas a cada 3 */
    const L1 = linha({ id: '1', sigla: '1', nome: 'Linha 1 — ' + nomeAvX(0) + ' (local)', cor: '#ee352e', estilo: 'ny_a', trens: 10 });
    const L2 = linha({ id: '2', sigla: '2', nome: 'Linha 2 — ' + nomeAvX(0) + ' (expresso)', cor: '#d4271f', estilo: 'ny_a', trens: 7, expressoDe: '1', vmax: 89 });
    for (let l = -10; l <= 10; l++) { const exp = l % 3 === 0 || Math.abs(l) === 10; const id = estacao(0, l, { tipo: exp ? 'expressa' : (l % 2 ? 'central' : 'lateral') }); L1.estacoes.push(id); if (exp) L2.estacoes.push(id); }
    /* Linha 4 (verde) — N–S sob a Av. das Nações */
    const L4 = linha({ id: '4', sigla: '4', nome: 'Linha 4 — ' + nomeAvX(5), cor: '#00933c', estilo: 'ny_a', trens: 9 });
    for (let l = -9; l <= 9; l++) L4.estacoes.push(estacao(5, l, { tipo: l % 4 === 0 ? 'espanhola' : 'lateral' }));
    /* Linha L (cinza) — E–W, CBTC */
    const LL = linha({ id: 'L', sigla: 'L', nome: 'Linha L — ' + nomeAvZ(-2) + ' (CBTC)', cor: '#a7a9ac', estilo: 'ny_b', trens: 10, sinal: 'cbtc' });
    for (let j = -8; j <= 9; j++) LL.estacoes.push(estacao(j, -2, { tipo: j % 2 ? 'central' : 'lateral' }));
    /* Linha 7 (roxa) — E–W, elevada a leste (portal entre as avenidas 3 e 4) */
    const L7 = linha({ id: '7', sigla: '7', nome: 'Linha 7 — ' + nomeAvZ(4) + ' (elevada a leste)', cor: '#b933ad', estilo: 'ny_a', trens: 8 });
    for (let j = -8; j <= 10; j++) L7.estacoes.push(estacao(j, 4, j >= 5 ? { tipo: 'elevada', tipos: { '7': 'elevada' } } : j === 4 ? { tipo: 'lateral', nivel: 'rasa' } : { tipo: j % 3 === 0 ? 'espanhola' : 'lateral' }));
    /* Linha G (verde-limão) — E–W profunda, tuneladora */
    const LG = linha({ id: 'G', sigla: 'G', nome: 'Linha G — ' + nomeAvZ(-7) + ' (profunda)', cor: '#6cbe45', estilo: 'ny_b', trens: 7, metodos: {}, nivel: 'profunda' });
    for (let j = -7; j <= 7; j++) LG.estacoes.push(estacao(j, -7, { nivel: 'profunda', tipo: 'central' }));
    for (let i = 0; i < LG.estacoes.length - 1; i++) LG.metodos[LG.estacoes[i] + '>' + LG.estacoes[i + 1]] = 'shield';
    /* Linha C (laranja) — circular pelas avenidas −3/+3 × −5/+5 */
    const LC = linha({ id: 'C', sigla: 'C', nome: 'Linha C — Circular', cor: '#ff6319', estilo: 'ny_b', trens: 10, circular: true });
    const anel = []; for (let j = -3; j < 3; j++) anel.push([j, -5]); for (let l = -5; l < 5; l++) anel.push([3, l]); for (let j = 3; j > -3; j--) anel.push([j, 5]); for (let l = 5; l > -5; l--) anel.push([-3, l]);
    const anelIds = []; anel.forEach(([j, l]) => { const canto = (Math.abs(j) === 3 && Math.abs(l) === 5); if (canto) { anelIds.push({ canto: [AX(j), AZ(l)] }); return; } anelIds.push({ id: estacao(j, l, { nivel: 'media', tipo: 'central' }) }); });
    /* cantos viram pontos de controle do trajeto */
    let pend = []; const primeiro = anelIds.findIndex((x) => x.id); const ordem = anelIds.slice(primeiro).concat(anelIds.slice(0, primeiro));
    let ultimo = null; ordem.forEach((x) => { if (x.canto) { pend.push([+x.canto[0].toFixed(1), +x.canto[1].toFixed(1)]); return; } if (ultimo && pend.length) LC.pontos[ultimo + '>' + x.id] = pend; pend = []; LC.estacoes.push(x.id); ultimo = x.id; });
    if (pend.length) LC.pontos[ultimo + '>' + LC.estacoes[0]] = pend;
    /* S (cinza-escuro) — lançadeira curta entre as linhas 1 e 4 */
    const LS = linha({ id: 'S', sigla: 'S', nome: 'S — Lançadeira ' + nomeAvZ(0), cor: '#808183', estilo: 'ny_a', trens: 2, vagoes: 4 });
    [0, 1, 2].forEach((j) => LS.estacoes.push(estacao(j, 0, {})));
    /* [269ª] Q (amarela) — serviço que CORRE NOS TRILHOS da linha 4 entre a Rua 80 e a Rua 140 (mesmas plataformas e sinais, como os
     *  serviços que dividem um tronco em Nova York) e, depois de um entroncamento ao sul, segue em via própria pela Av. Jacarandá */
    const LQ = linha({ id: 'Q', sigla: 'Q', nome: 'Linha Q — via linha 4 + Av. ' + D.AVENIDAS[7 % 20], cor: '#fccc0a', estilo: 'ny_a', trens: 6 });
    for (let l = -3; l <= 3; l++) LQ.estacoes.push(estacao(5, l, {}));
    for (let l = 5; l <= 8; l++) LQ.estacoes.push(estacao(7, l, { tipo: l === 8 ? 'central' : 'lateral' }));
    /* nomes: estações de baldeação ganham o nome das duas avenidas */
    M.estacoes.forEach((e, i) => { const n = M.linhas.filter((L) => (L.estacoes || []).indexOf(e.id) >= 0 && !L.expressoDe).length; if (n > 1) e.nome = e.nome.replace(' · ', ' – '); else if (i % 7 === 3) e.nome = D.BAIRROS[(i / 7 | 0) % D.BAIRROS.length]; });
    M.empresa.hq = { x: +(AX(0) + P * 1.5).toFixed(1), z: +(AZ(0) + P * 1.5).toFixed(1) };
    M.empresa.cidade = { semente, quadra, estilo: 'cidade' };
    return M;
  }

  window.MetroRede = { passagensDe, compart, donoEm, linhasNoNivel, kAndar, ESPACO_NIVEL, RISER, PISADA, Y_MEZ, CALCADA, novo, dados, mapaAtual, sincronizar, alterou, est, lin, novoId, estiloDe, corredorDe, compTrem, paradas, tipoEm, niveisDe, yTrilho, eixo, secao, retMenos, layoutNivel, compilar, noEixo, paraMundo, paraLocal, rotas, viagem, gerarCidade, invalidar: () => { _cache = null; _rotas = null; } };
})();
