/* =====================================================================================================================
 * js/metro/metro-sim.js — [268ª rodada, 21/10/2026] SIMULADOR DE METRÔ — operação (window.MetroSim).
 *
 * Roda sozinho (sem o 3D): é chamado a cada quadro pelo "Ver em 3D" (js/metro/metro-3d.js) e, com o 3D fechado, pelo relógio da janela
 * do mapa da malha (js/metro/metro-mapa.js). Velocidade da simulação: empresa.velocidade (1× no 3D; até 60× no mapa).
 *   • TRENS: cada linha tem N composições espalhadas no ciclo ida + volta; a posição é o s (m) no eixo do corredor e o sentido dir (±1).
 *     Cinemática: aceleração e frenagem do estilo (ex.: 2,5 / 3,0 mi/h/s nos carros de Nova York), curva de frenagem v = √(2·b·d) até a
 *     próxima parada, ao sinal vermelho ou ao trem da frente (CBTC), e limite de velocidade nas curvas (eixo.VL) olhando 150 m à frente.
 *     Nas estações: abre portas, desembarque/embarque (tempo ∝ passageiros / portas), "afastem-se das portas", fecha e parte; no terminal
 *     o trem troca de via (aparelho de mudança de via) e volta. Expresso para só nas estações expressas, na via de fora do corredor.
 *   • SINALIZAÇÃO: bloco fixo (blocos de 300 m por via: vermelho se o bloco seguinte está ocupado, amarelo se o depois dele está; o trip-stop
 *     freia quem passar no vermelho) ou CBTC (bloco móvel: margem de 60 m atrás do trem da frente). Escolha por linha ou da empresa.
 *   • PASSAGEIROS: demanda por estação (peso × perfil da hora: picos 7–9 h e 17–19 h) com destinos por gravidade (peso / distância^0,7);
 *     cada grupo recebe a ROTA (MetroRede.viagem: pernas com baldeação) e espera na plataforma do sentido certo; embarca se houver lugar
 *     (capacidade dos carros), desce na estação da perna e, se não chegou, espera a próxima linha (baldeação dentro da área paga).
 *   • TARIFA: única, por zonas (anéis de 2,5 km a partir do centro) ou por distância; receita por linha/estação; teto semanal no cartão do
 *     jogador (jogador.saldo / gasto).
 *   • OBRAS (sistemática da empresa): fila de obras de estações e trechos; cada uma segue as fases do método (MetroDados.METODOS) em dias
 *     de obra (empresa.obras.diaSeg segundos por dia); "frentes" obras andam ao mesmo tempo. Linha com estação ou trecho em obra não opera.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const D = window.MetroDados, R = window.MetroRede; if (!D || !R) return;
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const S = { M: null, G: null, geo: 0, trens: [], espera: new Map(), tempo: 0, hora0: 8, acum: 0, stats: null, ultimoPasso: 0, eventos: [], ouvintes: new Set(), proxId: 1, pesos: null, rng: 1234567 };
  const rnd = () => { S.rng = (S.rng * 1103515245 + 12345) & 0x7fffffff; return S.rng / 0x7fffffff; };

  // ─────────────────────────── estado ───────────────────────────
  function zerarStats() { S.stats = { porLinha: {}, porEst: {}, receita: 0, concluidas: 0, tViagem: 0, emViagem: 0, saidas: [] }; }
  zerarStats();
  const stL = (id) => S.stats.porLinha[id] || (S.stats.porLinha[id] = { embarques: 0, receita: 0, partidas: [], carga: 0, cap: 0 });
  const stE = (id) => S.stats.porEst[id] || (S.stats.porEst[id] = { entradas: 0, receita: 0, saidas: 0 });
  /** Hora do dia (0–24) — do relógio do cenário, se houver; senão 8 h + tempo simulado. */
  function hora() { try { if (window.TimeManager && TimeManager.hora) { const h = TimeManager.hora(); if (Number.isFinite(h)) return h; } } catch (e) { /* ignora */ } return (S.hora0 + S.tempo / 3600) % 24; }
  /** Perfil de demanda ao longo do dia (picos da manhã e da tarde). */
  const perfil = (h) => 0.15 + 0.85 * Math.exp(-Math.pow((h - 8) / 1.2, 2)) + 0.75 * Math.exp(-Math.pow((h - 18) / 1.4, 2)) + 0.35 * Math.exp(-Math.pow((h - 13) / 2.5, 2)) - (h < 5 ? 0.1 : 0);
  const emObra = (M, tipo, ref) => M.obras.some((o) => !o.concluida && o.alvo === tipo && o.ref === ref);
  /** Linha pode operar? (nenhuma estação ou trecho dela em obra) */
  function linhaPronta(M, L) {
    const C = R.corredorDe(M, L), ids = C.estacoes || []; if (M.obras.some((o) => !o.concluida && o.alvo === 'linha' && o.ref === L.id)) return false;
    for (let i = 0; i < ids.length; i++) { if (emObra(M, 'estacao', ids[i])) return false; const j = C.circular ? (i + 1) % ids.length : i + 1; if (j < ids.length && emObra(M, 'trecho', C.id + ':' + ids[i] + '>' + ids[j])) return false; }
    return true;
  }

  /** (Re)monta trens e filas quando a geometria muda (preserva o que dá). */
  function montar(M) {
    const G = R.compilar(M); S.M = M; S.G = G; S.geo = M.geo; S.pesos = null;
    const antigos = S.trens; S.trens = [];
    G.linhas.forEach((LG, lid) => {
      LG.pronta = linhaPronta(M, LG.L); if (!LG.pronta || M.empresa.ativa === false) return;
      const n = cl(Math.round(+LG.L.trens || 6), 1, 40), p = LG.para, s0 = p[0].s, s1 = p[p.length - 1].s, Lc = LG.fechada ? LG.ax.L : (s1 - s0);
      const velhos = antigos.filter((t) => t.lid === lid);
      for (let i = 0; i < n; i++) {
        let s, dir;
        if (LG.fechada) { s = (s0 + Lc * i / n) % LG.ax.L; dir = i % 2 ? -1 : 1; }
        else { const c = (2 * Lc * i / n) % (2 * Lc); if (c < Lc) { s = s0 + c; dir = 1; } else { s = s1 - (c - Lc); dir = -1; } }
        const v = velhos[i]; if (v && v.LG && v.LG.ax === LG.ax) { s = cl(v.s, 0, LG.ax.L); dir = v.dir; }
        const tr = { id: S.proxId++, lid, LG, s, dir, v: v ? v.v : 0, aCur: 0, fase: 'rodando', t: 0, portas: 0, grupos: v ? v.grupos : [], carga: v ? v.carga : 0, num: lid + '-' + String(i + 1).padStart(2, '0'), troca: null, ultima: null };
        tr.prox = proxParada(tr); S.trens.push(tr);
      }
    });
    S.espera.forEach((_, k) => { const lid = k.split('|')[1]; if (!G.linhas.has(lid)) S.espera.delete(k); });
    emitir('montou');
  }
  const wrapS = (LG, s) => (LG.fechada ? ((s % LG.ax.L) + LG.ax.L) % LG.ax.L : cl(s, 0, LG.ax.L));
  /** Distância no sentido da marcha de a até b (no circular, módulo L). */
  function adiante(LG, a, b, dir) { let d = (b - a) * dir; if (LG.fechada) d = ((d % LG.ax.L) + LG.ax.L) % LG.ax.L; return d; }
  /** Próxima parada (índice em LG.para) no sentido do trem. */
  function proxParada(tr) {
    const LG = tr.LG; let best = -1, bd = Infinity;
    LG.para.forEach((p, i) => { if (p === tr.ultima) return; const d = adiante(LG, tr.s, p.s, tr.dir); if (d >= -0.5 && d < bd) { bd = d; best = i; } });
    if (best < 0 && !LG.fechada) { tr.dir = -tr.dir; return proxParada2(tr); }
    return best;
  }
  function proxParada2(tr) { const LG = tr.LG; let best = -1, bd = Infinity; LG.para.forEach((p, i) => { const d = adiante(LG, tr.s, p.s, tr.dir); if (d >= -0.5 && d < bd) { bd = d; best = i; } }); return best; }
  const sinalDe = (M, LG) => LG.L.sinal || M.empresa.sinal || 'bloco';
  /** Lado da via (local ±1; expresso ±2) e deslocamento lateral do trem no s. */
  function lado(tr) { return tr.dir * tr.LG.mao * (tr.LG.expresso ? 2 : 1); }
  function offsetEm(tr, s) {
    const q = R.noEixo(tr.LG.ax, s), m = tr.LG.expresso ? q.meiaX : q.meia; let u = tr.dir * tr.LG.mao * m;
    if (tr.troca) { const f = cl(adiante(tr.LG, tr.troca.s0, s, tr.dir) / tr.troca.len, 0, 1); const ff = f * f * (3 - 2 * f); u = tr.troca.u0 + (u - tr.troca.u0) * ff; }
    return { q, u };
  }

  // ─────────────────────────── demanda ───────────────────────────
  function pesos(M) {
    if (S.pesos) return S.pesos; const E = M.estacoes.filter((e) => S.G.porEst.has(e.id)); let cx = 0, cz = 0; E.forEach((e) => { cx += e.x; cz += e.z; }); cx /= Math.max(1, E.length); cz /= Math.max(1, E.length);
    const w = E.map((e) => { const nL = M.linhas.filter((L) => (L.estacoes || []).indexOf(e.id) >= 0).length, r = Math.hypot(e.x - cx, e.z - cz); return (+e.demanda || 1) * (0.6 + 0.5 * nL) * (0.5 + 1.6 * Math.exp(-(r * r) / (3500 * 3500))); });
    S.pesos = { E, w, cx, cz, soma: w.reduce((a, b) => a + b, 0) }; return S.pesos;
  }
  function sortearDestino(P, i) {
    const o = P.E[i]; let tot = 0; const acc = new Float64Array(P.E.length);
    for (let j = 0; j < P.E.length; j++) { if (j !== i) tot += P.w[j] / Math.pow(Math.max(400, Math.hypot(P.E[j].x - o.x, P.E[j].z - o.z)), 0.7); acc[j] = tot; }
    const r = rnd() * tot; let lo = 0, hi = P.E.length - 1; while (lo < hi) { const mid = (lo + hi) >> 1; if (acc[mid] < r) lo = mid + 1; else hi = mid; } return P.E[lo];
  }
  /** Tarifa de uma viagem o → d (no modelo da empresa). */
  function tarifa(M, o, d) {
    const T = M.empresa.tarifa, base = +T.base || 0; if (!o || !d || T.modelo === 'unica') return base;
    const P = pesos(M);
    if (T.modelo === 'zonas') { const z = (e) => 1 + Math.floor(Math.hypot(e.x - P.cx, e.z - P.cz) / 2500); return base + (+T.porZona || 0) * Math.abs(z(o) - z(d)); }
    return base + (+T.porKm || 0) * Math.max(0, Math.hypot(o.x - d.x, o.z - d.z) / 1000 - 3);
  }
  const chaveEsp = (eid, lid, dir) => eid + '|' + lid + '|' + dir;
  function enfileirar(eid, perna, fim, n, t0) {
    const k = chaveEsp(eid, perna.linha, perna.dir); let q = S.espera.get(k); if (!q) { q = []; S.espera.set(k, q); }
    const g = q.find((x) => x.fim === fim && x.desce === perna.desce); if (g) { g.t0 = (g.t0 * g.n + t0 * n) / (g.n + n); g.n += n; } else q.push({ fim, desce: perna.desce, n, t0 });
  }
  function gerarDemanda(M, dt) {
    const P = pesos(M); if (!P.E.length) return; const h = hora(), f = perfil(h) * (+M.empresa.demanda || 1);
    S.acum += dt; if (S.acum < 10) return; const passo = S.acum; S.acum = 0;
    P.E.forEach((e, i) => {
      const lam = 900 * P.w[i] * f * passo / 3600; let n = Math.floor(lam); if (rnd() < lam - n) n++; if (!n) return;
      const grupos = Math.min(n, 4); for (let g = 0; g < grupos; g++) {
        const ng = Math.round(n / grupos) || 1, d = sortearDestino(P, i), v = R.viagem(M, e.id, d.id); if (!v) continue;
        enfileirar(e.id, v.pernas[0], d.id, ng, S.tempo); const tf = tarifa(M, e, d) * ng; S.stats.receita += tf; stE(e.id).entradas += ng; stE(e.id).receita += tf; stL(v.pernas[0].linha).receita += tf; S.stats.emViagem += ng;
      }
    });
  }

  // ─────────────────────────── trens ───────────────────────────
  /** [269ª] Ponto da linha na VIA FÍSICA: { via (id do corredor dono da via), s (no eixo do dono), dv (±1) } — trens de linhas que
   *  compartilham a via (tronco/entroncamento) se enxergam pelos mesmos blocos. */
  function fis(LG, s) {
    const ax = LG.ax; s = wrapS(LG, s); const i = Math.max(0, Math.min(ax.N - 1, Math.round(s)));
    if (!ax.VIA || ax.VIA[i] < 0 || !S.G) return { via: ax.cid, s, dv: 1 };
    const L = (S.G.corredores.get(S.G.viaIds[ax.VIA[i]]) || {}).L || 1e9; let so = ax.SV[i] + (s - i) * ax.DV[i]; if (so < 0 || so > L) so = ((so % L) + L) % L;
    return { via: S.G.viaIds[ax.VIA[i]], s: so, dv: ax.DV[i] };
  }
  const ladoF = (tr, dv) => tr.dir * dv * tr.LG.mao * (tr.LG.expresso ? 2 : 1);
  const CEL_F = 25;
  /** Ocupação das vias físicas: b = blocos de 300 m (sinais), f = células de 25 m (CBTC e entroncamentos). Chave via|lado|célula. */
  function ocupados(M) {
    const b = new Map(), f = new Map(), Lb = D.SINALIZACAO.bloco.bloco; void M;
    S.trens.forEach((tr) => {
      const h = tr.LG.Ltr / 2;
      for (let t = -h; t <= h + 0.1; t += Math.min(20, h)) { const p = fis(tr.LG, tr.s + t), ld = ladoF(tr, p.dv), k = p.via + '|' + ld + '|'; b.set(k + Math.floor(p.s / Lb), tr); f.set(k + Math.floor(p.s / CEL_F), tr); }
    });
    b.f = f; return b;
  }
  /** Restrição de sinal à frente: { dist (m até parar), lim (m/s) } */
  function restricao(M, tr, occ) {
    const LG = tr.LG, h = LG.Ltr / 2, fr = tr.s + tr.dir * h, fim = (k) => !LG.fechada && ((tr.dir > 0 && fr + k > LG.ax.L) || (tr.dir < 0 && fr - k < 0));
    if (sinalDe(M, LG) === 'cbtc') {
      /* bloco móvel: o primeiro trecho de 25 m ocupado por outro trem à frente (na mesma via física, inclusive depois de um entroncamento) */
      for (let k = 6; k <= 640; k += 20) { if (fim(k)) break; const p = fis(LG, fr + tr.dir * k), o = occ.f.get(p.via + '|' + ladoF(tr, p.dv) + '|' + Math.floor(p.s / CEL_F)); if (o && o !== tr) return { dist: k - 12 - D.SINALIZACAO.cbtc.margem, lim: Infinity, aspecto: 'cbtc' }; }
      return { dist: Infinity, lim: Infinity, aspecto: 'livre' };
    }
    const Lb = D.SINALIZACAO.bloco.bloco, pF = fis(LG, fr), pd = tr.dir * pF.dv, bAt = Math.floor(pF.s / Lb), bnd = pd > 0 ? (bAt + 1) * Lb : bAt * Lb, dS = Math.max(0, (bnd - pF.s) * pd);
    const chave = (k) => { if (fim(k)) return null; const p = fis(LG, fr + tr.dir * k); return p.via + '|' + ladoF(tr, p.dv) + '|' + Math.floor(p.s / Lb); };
    const c1 = chave(dS + 2), c2 = chave(dS + 2 + Lb), k1 = c1 && occ.get(c1), k2 = c2 && occ.get(c2);
    if (k1 && k1 !== tr) return { dist: dS - 6, lim: Infinity, aspecto: 'vermelho' };
    if (k2 && k2 !== tr) return { dist: Infinity, lim: tr.LG.vmax * 0.55, aspecto: 'amarelo' };
    return { dist: Infinity, lim: Infinity, aspecto: 'verde' };
  }
  function passoTrem(M, tr, dt, occ) {
    const LG = tr.LG, E = LG.E, a = E.acel, b = E.frea;
    if (tr.fase === 'rodando') {
      if (tr.prox < 0) tr.prox = proxParada(tr);
      const p = LG.para[tr.prox]; let dAlvo = p ? adiante(LG, tr.s, p.s, tr.dir) : Infinity, lim = LG.vmax;
      const rs = restricao(M, tr, occ); tr.aspecto = rs.aspecto; if (rs.dist < dAlvo) { dAlvo = Math.max(0, rs.dist); tr.porSinal = true; } else tr.porSinal = false; lim = Math.min(lim, rs.lim);
      if (tr.obstaculo != null && tr.obstaculo < dAlvo) { dAlvo = Math.max(0, tr.obstaculo); tr.porSinal = true; }   /* pessoa na via (metro-3d) */
      for (let k = 0; k <= 150; k += 15) { const s = wrapS(LG, tr.s + tr.dir * (k + LG.Ltr / 2)); const vl = LG.ax.VL[Math.min(LG.ax.N - 1, Math.max(0, Math.round(s)))]; lim = Math.min(lim, Math.sqrt(vl * vl + 2 * b * k)); }
      if (Number.isFinite(dAlvo)) lim = Math.min(lim, Math.sqrt(2 * b * Math.max(0, dAlvo)));
      const alvoA = tr.v < lim - 0.3 ? a : 0; tr.aCur += cl(alvoA - tr.aCur, -1.2 * dt, 1.2 * dt);
      const v0 = tr.v; tr.v = tr.v < lim ? Math.min(lim, tr.v + Math.max(tr.aCur, 0.05) * dt) : Math.max(lim, tr.v - b * 1.4 * dt);
      const ds = Math.min(tr.v * dt, Math.max(0, dAlvo)); tr.s = wrapS(LG, tr.s + tr.dir * ds); tr.dist = (tr.dist || 0) + ds; tr.acc = (tr.v - v0) / Math.max(dt, 1e-3);
      if (tr.troca && adiante(LG, tr.troca.s0, tr.s, tr.dir) > tr.troca.len) tr.troca = null;
      if (p && !tr.porSinal && adiante(LG, tr.s, p.s, tr.dir) < 0.35) { tr.s = p.s; tr.v = 0; tr.aCur = 0; tr.fase = 'abrindo'; tr.t = 0; tr.est = p; emitir('chegou', tr); }
      else if (!p && !LG.fechada && (tr.s <= 0.01 || tr.s >= LG.ax.L - 0.01)) { tr.dir = -tr.dir; tr.prox = proxParada(tr); }
    } else if (tr.fase === 'abrindo') { tr.portas = Math.min(1, tr.portas + dt / 2.4); if (tr.portas >= 1) { tr.fase = 'embarque'; tr.t = 0; tr.tEmb = embarque(M, tr); } }
    else if (tr.fase === 'embarque') { tr.t += dt; if (tr.t >= tr.tEmb && M.empresa.ativa !== false) { tr.fase = 'fechando'; emitir('fechando', tr); } }
    else if (tr.fase === 'fechando') {
      tr.portas = Math.max(0, tr.portas - dt / 3.0);
      if (tr.portas <= 0) {
        tr.fase = 'rodando'; tr.ultima = tr.est; const st = stL(tr.lid); if (tr.est === LG.para[LG.para.length >> 1]) { st.partidas.push(S.tempo); if (st.partidas.length > 300) st.partidas.shift(); }
        const iE = LG.para.indexOf(tr.est), fim = !LG.fechada && ((tr.dir > 0 && iE === LG.para.length - 1) || (tr.dir < 0 && iE === 0));
        if (fim) { const u0 = offsetEm(tr, tr.s).u; tr.dir = -tr.dir; tr.troca = { s0: tr.s, u0, len: 70 }; }
        tr.prox = proxParada(tr); emitir('partiu', tr);
      }
    }
  }
  /** Desembarque e embarque na parada: devolve a duração da parada (s). */
  function embarque(M, tr) {
    const e = tr.est, LG = tr.LG; let desc = 0, emb = 0;
    /* desce quem tem esta estação como fim da perna */
    const fica = []; tr.grupos.forEach((g) => {
      if (g.desce !== e.id) { fica.push(g); return; } desc += g.n; tr.carga -= g.n;
      if (g.fim === e.id) { S.stats.concluidas += g.n; S.stats.tViagem += g.n * (S.tempo - g.t0); S.stats.emViagem -= g.n; stE(e.id).saidas += g.n; }
      else { const v = R.viagem(M, e.id, g.fim); if (v) enfileirar(e.id, v.pernas[0], g.fim, g.n, g.t0); else { S.stats.emViagem -= g.n; } }
    });
    tr.grupos = fica; tr.carga = Math.max(0, tr.carga);
    /* no terminal o sentido já é o da volta: embarca quem vai no sentido novo */
    const iE = LG.para.indexOf(e), terminal = !LG.fechada && ((tr.dir > 0 && iE === LG.para.length - 1) || (tr.dir < 0 && iE === 0)), dirEmb = terminal ? -tr.dir : tr.dir;
    const q = S.espera.get(chaveEsp(e.id, tr.lid, dirEmb)) || []; let vagas = LG.cap - tr.carga;
    while (q.length && vagas > 0) { const g = q[0], n = Math.min(g.n, vagas); tr.grupos.push({ fim: g.fim, desce: g.desce, n, t0: g.t0 }); g.n -= n; vagas -= n; tr.carga += n; emb += n; if (g.n <= 0) q.shift(); }
    stL(tr.lid).embarques += emb; tr.ultDesc = desc; tr.ultEmb = emb;
    const portas = LG.vagoes * LG.E.portas, t = 14 + (desc + emb) / (portas * 1.1);
    return cl(t, 15, terminal ? 75 : 55);
  }

  // ─────────────────────────── obras (sistemática da empresa) ───────────────────────────
  function fasesDe(o) { const Mt = D.METODOS[o.metodo] || D.METODOS.vala; return Mt.fases.map((f) => ({ id: f.id, rotulo: f.rotulo, vis: f.vis, dias: (f.dias || 0) + (f.porMetro ? f.porMetro * (o.comp || 0) : 0) })); }
  /** Cria (ou atualiza) a obra de um elemento. alvo: 'estacao' | 'trecho'; ref: id da estação ou 'corredor:a>b'. */
  function criarObra(M, alvo, ref, metodo, comp, rotulo) {
    let o = M.obras.find((x) => x.alvo === alvo && x.ref === ref && !x.concluida);
    if (!o) { o = { id: 'O' + (M.obras.length + 1) + '-' + Date.now().toString(36).slice(-4), alvo, ref, metodo, comp: comp || 0, rotulo: rotulo || ref, i: 0, prog: 0, concluida: false, ini: Date.now() }; M.obras.push(o); }
    else { o.metodo = metodo || o.metodo; o.comp = comp || o.comp; }
    return o;
  }
  function obraAtual(o) { const F = fasesDe(o); return { F, fase: F[o.i] || null, frac: F.length ? (o.i + (F[o.i] ? cl(o.prog / Math.max(0.01, F[o.i].dias), 0, 1) : 0)) / F.length : 1 }; }
  function passoObras(M, dtReal) {
    const cfg = M.empresa.obras || {}; if (cfg.pausado) return; const frentes = cl(Math.round(+cfg.frentes || 4), 1, 20), dias = dtReal / Math.max(0.01, +cfg.diaSeg || 0.5);
    let ativas = 0, mudou = false;
    for (const o of M.obras) {
      if (o.concluida) continue; if (ativas >= frentes) break; ativas++;
      const F = fasesDe(o); let rest = dias;
      while (rest > 0 && o.i < F.length) { const f = F[o.i], falta = f.dias - o.prog; if (rest >= falta) { rest -= Math.max(0, falta); o.i++; o.prog = 0; mudou = true; emitir('fase', o); } else { o.prog += rest; rest = 0; } }
      if (o.i >= F.length && !o.concluida) { o.concluida = true; o.fim = Date.now(); mudou = true; emitir('obraPronta', o); }
    }
    if (mudou) { const m = R.mapaAtual(); if (m && m.metro === M) R.alterou(m, false); S._remontar = true; }
  }

  // ─────────────────────────── passo ───────────────────────────
  let _avisou = false;
  /** Avança a simulação dtReal segundos de relógio (× velocidade da empresa). origem: '3d' | 'mapa' */
  function passo(dtReal, origem) {
    const m = R.mapaAtual(), M = m && R.dados(m); if (!M || !M.linhas.length) { S.M = null; return; }
    const agora = performance.now(); if (origem !== '3d' && agora - S.ultimoPasso < 400 && S.origem === '3d') return; S.ultimoPasso = agora; S.origem = origem;
    try {
      if (S.M !== M || S.geo !== M.geo || S._remontar) { S._remontar = false; montar(M); }
      const vel = cl(+M.empresa.velocidade || 1, 0, 120), dt = Math.min(0.25, dtReal) * vel;
      passoObras(M, Math.min(0.25, dtReal) * Math.max(1, vel));
      if (!dt) return; let rest = dt;
      while (rest > 1e-6) {
        const h = Math.min(0.2, rest); rest -= h; S.tempo += h;
        gerarDemanda(M, h); const occ = ocupados(M); S.trens.forEach((tr) => passoTrem(M, tr, h, occ));
      }
      /* carga por linha (para o painel) */
      Object.keys(S.stats.porLinha).forEach((k) => { S.stats.porLinha[k].carga = 0; S.stats.porLinha[k].cap = 0; });
      S.trens.forEach((tr) => { const st = stL(tr.lid); st.carga += tr.carga; st.cap += tr.LG.cap; });
    } catch (e) { if (!_avisou) { _avisou = true; console.warn('[Metrô] simulação:', e); } }
  }
  function emitir(tipo, dado) { S.ouvintes.forEach((f) => { try { f(tipo, dado); } catch (e) { /* ignora */ } }); }
  function ouvir(f) { S.ouvintes.add(f); return () => S.ouvintes.delete(f); }
  /** Espera total na estação (todas as linhas/sentidos) ou num par linha/sentido. */
  function esperando(eid, lid, dir) { let n = 0; S.espera.forEach((q, k) => { const [e, l, d] = k.split('|'); if (e !== eid || (lid && l !== lid) || (dir && +d !== dir)) return; q.forEach((g) => { n += g.n; }); }); return n; }
  /** Próximos trens numa estação: [{ lid, dir, t (s), tr }] ordenados. */
  function proximos(eid, lim) {
    const out = []; S.trens.forEach((tr) => {
      const LG = tr.LG, p = LG.para.find((x) => x.id === eid); if (!p) return;
      if (tr.fase !== 'rodando' && tr.est === p) { out.push({ lid: tr.lid, dir: tr.dir, t: 0, tr, naPlat: true }); return; }
      let d = (p.s - tr.s) * tr.dir, dir = tr.dir, nPar;
      if (LG.fechada) { d = adiante(LG, tr.s, p.s, tr.dir); nPar = LG.para.filter((q) => adiante(LG, tr.s, q.s, tr.dir) < d).length; }
      else if (d >= 0) nPar = LG.para.filter((q) => { const dq = (q.s - tr.s) * tr.dir; return dq > 0 && dq < d; }).length;
      else { const fim = tr.dir > 0 ? LG.para[LG.para.length - 1].s : LG.para[0].s, a = Math.abs(fim - tr.s), b = Math.abs(fim - p.s); d = a + b; dir = -tr.dir; nPar = LG.para.filter((q) => (q.s - tr.s) * tr.dir > 0).length + LG.para.filter((q) => (q.s - p.s) * dir < 0 && Math.abs(q.s - fim) > 1).length + 1; }
      out.push({ lid: tr.lid, dir, t: d / Math.max(6, LG.vmax * 0.6) + nPar * 30, tr });
    });
    return out.sort((a, b) => a.t - b.t).slice(0, lim || 8);
  }
  /** Trens por hora observados numa linha (partidas da última hora simulada). */
  const tph = (lid) => { const st = S.stats.porLinha[lid]; if (!st) return 0; const n = st.partidas.filter((t) => S.tempo - t < 3600).length, jan = Math.min(3600, Math.max(300, S.tempo)); return n / 2 * 3600 / jan; };   /* partidas na estação do meio, dois sentidos */

  window.MetroSim = { fis, ladoF, S, passo, montar, offsetEm, lado, adiante, proxParada, tarifa, hora, perfil, criarObra, fasesDe, obraAtual, linhaPronta, emObra, esperando, proximos, ouvir, tph, zerarStats, sinalDe, restricao, ocupados };
})();
