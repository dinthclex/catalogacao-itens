/* js/cabletray/ct-route.js — [147ª rodada] ROTEAMENTO AUTOMÁTICO 3D de Eletrocalhas, Perfilados e Canaletas.
 *
 *   class InfrastructureRoute      — a rota (polilinha 3D) que gera as barras, as conexões, as emendas, os terminais e os suportes.
 *   InfrastructureRoute.processConnections(pontos3D, cfg, opc)  — análise VETORIAL de cada nó da polilinha (direção anterior × posterior).
 *   SupportPlanner                 — fixação automática: posições a cada N metros + escolha/ancoragem do suporte por RAYCAST (teto, laje, viga, parede,
 *                                    pilar, piso) ou pela ALTURA DO ANDAR; sem superfície próxima = "no ar" com valores padrão.
 *
 * Coordenadas = Engine3D: X/Z no plano do mapa, Y para cima. Os PONTOS da rota são o EIXO da calha na FACE DE BAIXO da base (o "fundo" da eletrocalha).
 *
 * MEMÓRIA DA GPU: `updateRoute()` percorre o grupo com `traverse()` e chama `geometry.dispose()` e `material.dispose()` em TODA sub-peça antes de
 * reconstruir (ver `_limparGPU`). Cada rota tem os SEUS materiais (as texturas de furação, compartilhadas, ficam em cache — elas não crescem).
 */
(function (raiz) {
  'use strict';
  const K = raiz.CTKernel, V = K.V, Fr = K.Frames, P = raiz.CTPieces, CAT = raiz.CTCatalog;
  const GRAUS = 180 / Math.PI, UP = [0, 1, 0];
  const ehVertical = (d) => Math.abs(d[1]) > 0.985;            // trecho praticamente vertical (até ~10° da vertical)
  const normalCanonica = (d, opc) => {                           // normal "de fábrica" de um trecho não vertical
    if (opc && opc.orientacao === 'parede') { const s = V.norm(V.cross(UP, d)); return V.mul(s, opc.ladoParede === -1 ? -1 : 1); }
    if (opc && opc.orientacao === 'invertida') return V.mul(V.perp(UP, d), -1);   // [148ª] abertura para BAIXO (canaleta fixada no teto)
    return V.perp(UP, d);                                        // abertura para cima (componente de Y perpendicular ao trecho)
  };
  /** [148ª] Abertura desejada de um trecho VERTICAL (dica): `opc.hintsV` = [{ p: [x, y, z], n: [nx, 0, nz] }] — a 1ª dica cujo X/Z está a ≤ 12 cm do
   *  trecho vale (vinda da parede mirada no 3D ou da parede mais próxima no mapa: abertura PARA FORA da parede, base encostada nela). */
  const dicaVertical = (sg, opc) => {
    const L = (opc && opc.hintsV) || []; let melhor = null, md = 0.12;
    L.forEach((h) => { const p = Array.isArray(h.p) ? h.p : [h.p.x, h.p.y, h.p.z], d = Math.hypot(p[0] - sg.a[0], p[2] - sg.a[2]); if (d <= md && h.n) { md = d; melhor = h.n; } });
    if (!melhor) return null;
    const n = V.perp([melhor[0], 0, melhor[2]], sg.d); return V.len(n) > 0.5 ? V.norm(n) : null;
  };
  const angEntre = (a, b) => Math.acos(Math.max(-1, Math.min(1, V.dot(a, b))));
  const arred = (a) => { const g = a * GRAUS; for (const p of [90, 45, 30, 60]) if (Math.abs(g - p) < 1.5) return p; return Math.round(g * 10) / 10; };

  /* ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
   *  processConnections — ANÁLISE DE CADA NÓ DA POLILINHA
   * ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
   *  Para cada nó Pi (entre o trecho que CHEGA, d_in = (Pi − Pi−1)/|…|, e o que SAI, d_out = (Pi+1 − Pi)/|…|):
   *
   *   1) Ângulo de deflexão θ = acos(d_in · d_out)          (0 = continua reto; 90° = curva de 90°)
   *   2) Eixo da curva  k = (d_in × d_out)/|d_in × d_out|   (a curva é uma rotação de θ em torno de k: R(k, θ)·d_in = d_out)
   *   3) Classificação pelo eixo em relação à NORMAL n da calha (lado da abertura) que chega ao nó:
   *        |k · n| ≈ 1  → o giro é NO PLANO DA BASE        → CURVA HORIZONTAL  (eletrocalha/perfilado) / ÂNGULO PLANO (canaleta)
   *        |k · n| ≈ 0  → o giro é no plano que contém n    → CURVA VERTICAL    (interna/externa — ou ÂNGULO interno/externo da canaleta)
   *        entre os dois → curva especial (fora de esquadro).
   *   4) Curva vertical: o CENTRO da curva fica na direção c = (d_out − d_in)/|…| (bissetriz "para dentro" da dobra).
   *        n · c > 0 → a abertura olha para o centro → INTERNA (ex.: horizontal → para cima = "subida");
   *        n · c < 0 → a base olha para o centro       → EXTERNA (ex.: horizontal → para baixo = "descida", e também vertical → horizontal no topo).
   *
   *  ROTAÇÃO DO MODELO DA CURVA VERTICAL (trigonometria — o que a fórmula de Rodrigues faz em ct-kernel.js V.rot):
   *   • Em vez de uma matriz "rotationY + rotationZ" montada à mão, cada quadro do arco é o quadro de entrada {p, t, n} GIRADO pelo ângulo φ ∈ [0, θ]
   *     em torno do eixo k:  v' = v·cos φ + (k × v)·sin φ + k·(k·v)·(1 − cos φ).
   *   • O CENTRO do arco fica a R do ponto de entrada, na direção c0 = k × t:  C = P_A + R·c0; cada ponto do eixo é  C + R(k, φ)·(P_A − C).
   *   • Rumo da calha no plano XZ (o "ângulo no eixo Y" do modelo): ψ = atan2(t_x, t_z). Numa curva VERTICAL k é horizontal e perpendicular a t
   *     (k = ±(t × n)), então a rotação de Rodrigues NÃO altera ψ: só a inclinação  α = asin(t_y) varia de α_in a α_out — a peça sobe/desce
   *     mantendo o rumo; já numa curva HORIZONTAL k = ±Y e só ψ varia (ψ_out = ψ_in ± θ).
   *   • Os pontos de tangência ficam a T = R·tan(θ/2) do vértice Pi:  P_A = Pi − d_in·T  e  P_B = Pi + d_out·T. Para 90°: T = R; para 45°: T ≈ 0,414·R.
   *   • R (raio do EIXO de referência = face de baixo da base): horizontal  R = r_int + W/2;  vertical interna  R = r_int + H (a base fica por fora);
   *     vertical externa  R = r_int (a base fica por dentro). Se o trecho for curto demais para T, o raio é reduzido para caber (e isso vira um aviso).
   *
   *  A NORMAL n é transportada de trecho em trecho pela MESMA rotação R(k, θ) (transporte paralelo — a calha não "gira em torno de si" sozinha). Num
   *  trecho não vertical a normal de fábrica é "abertura para cima"; se a normal transportada não bater com ela (ex.: subiu, virou de lado lá em cima e
   *  seguiu na horizontal) é inserida uma CURVA DE INVERSÃO no começo do trecho, girando a calha em torno do próprio eixo até a posição certa.
   */
  function processConnections(pontos3D, cfg, opc = {}) {
    const avisos = [];
    // 0) pontos: [x, y, z]; tira duplicados (< 2 mm) e pontos colineares (< 0,5°)
    let pts = (pontos3D || []).map((p) => (Array.isArray(p) ? p.slice(0, 3) : [p.x, p.y, p.z]));
    pts = pts.filter((p, i) => i === 0 || V.dist(p, pts[i - 1]) > 0.002);
    for (let i = 1; i < pts.length - 1;) { const a = V.norm(V.sub(pts[i], pts[i - 1])), b = V.norm(V.sub(pts[i + 1], pts[i])); if (angEntre(a, b) < 0.5 / GRAUS) pts.splice(i, 1); else i++; }
    if (pts.length < 2) return { pts, segmentos: [], nos: [], avisos: ['Rota com menos de 2 pontos.'] };

    // 1) trechos
    const seg = [];
    for (let i = 0; i < pts.length - 1; i++) { const d = V.norm(V.sub(pts[i + 1], pts[i])); seg.push({ i, a: pts[i], b: pts[i + 1], d, L: V.dist(pts[i], pts[i + 1]), vertical: ehVertical(d) }); }

    // 2) normais — [148ª rodada] SEM TORÇÃO nas subidas/descidas.
    //    Trecho não vertical: normal de fábrica (abertura para cima / de lado / para baixo).  Trecho vertical: a dica (abertura para fora da parede) ou,
    //    sem dica, a normal TRANSPORTADA pela curva vertical (a que a peça de catálogo dá naturalmente).
    //    Se a normal que uma curva vertical entregaria NÃO bate com a do trecho seguinte, o nó vira JUNÇÃO VERTICAL (curva de inversão sem torção: vão +
    //    terminal, ver CTPieces.juncaoV) — nunca mais uma calha retorcida entre um trecho vertical e um horizontal. A torção só sobra para casos oblíquos
    //    (rampa que vira de lado), marcados "sob medida".
    const transportar = (n, din, dout) => { const k = V.cross(din, dout), l = V.len(k); if (l < 1e-9) return V.perp(n, dout); return V.perp(V.rot(n, V.mul(k, 1 / l), angEntre(din, dout)), dout); };
    const juncao = new Set();   // índices i dos nós (entre seg[i-1] e seg[i]) que viram junção vertical
    const prim = seg.findIndex((s) => !s.vertical);
    if (prim < 0) seg.forEach((s) => { s.n = dicaVertical(s, opc) || V.perp([1, 0, 0], s.d, [0, 0, 1]); });
    else {
      seg[prim].n = normalCanonica(seg[prim].d, opc);
      for (let i = prim - 1; i >= 0; i--) {   // verticais do começo: herdam do trecho seguinte (ou da dica — aí o nó vira junção)
        const nt = transportar(seg[i + 1].n, seg[i + 1].d, seg[i].d), h = seg[i].vertical ? dicaVertical(seg[i], opc) : null;
        seg[i].n = h || nt;
        if (h && angEntre(h, nt) > 3 / GRAUS && !seg[i + 1].vertical) juncao.add(i + 1);
      }
      for (let i = prim + 1; i < seg.length; i++) {
        const nAnt = seg[i - 1].torcao ? seg[i - 1].torcao.nFinal : seg[i - 1].n, nt = transportar(nAnt, seg[i - 1].d, seg[i].d);
        if (seg[i].vertical) {
          const h = dicaVertical(seg[i], opc);
          seg[i].n = h || nt;
          if (h && angEntre(h, nt) > 3 / GRAUS && !seg[i - 1].vertical) juncao.add(i);
          continue;
        }
        const nc = normalCanonica(seg[i].d, opc), tw = angEntre(nt, nc);
        seg[i].n = nc;
        if (tw <= 3 / GRAUS) continue;
        if (seg[i - 1].vertical) { juncao.add(i); continue; }   // vertical → horizontal noutra direção: junção (sem torção)
        seg[i].n = nt;                                           // oblíquo → oblíquo: torção "sob medida" (raro)
        const sg = Math.sign(V.dot(V.cross(nt, nc), seg[i].d)) || 1;
        seg[i].torcao = { ang: tw * sg, nFinal: nc };
      }
    }

    // 3) nós (curvas e junções)
    const nos = [];
    for (let i = 1; i < pts.length - 1; i++) {
      const sIn = seg[i - 1], sOut = seg[i], din = sIn.d, dout = sOut.d, th = angEntre(din, dout);
      const nIn = sIn.torcao ? sIn.torcao.nFinal : sIn.n;
      const kx = V.cross(din, dout), k = V.norm(kx), kn = Math.abs(V.dot(k, nIn));
      const no = { i, ponto: pts[i], th, graus: arred(th), eixo: k, nIn, din, dout };
      if (juncao.has(i) && (sIn.vertical !== sOut.vertical)) {
        // JUNÇÃO VERTICAL: o trecho horizontal (run) termina/começa num terminal com vão; o vertical (riser) encosta no vão
        const runEntra = !sIn.vertical, run = runEntra ? sIn : sOut, riser = runEntra ? sOut : sIn;
        const e = runEntra ? V.mul(din, -1) : dout;                                    // direção que entra no trecho horizontal a partir do nó
        const dirRiser = runEntra ? dout : V.mul(din, -1);                              // direção do nó para dentro do trecho vertical
        const nRun = run.torcao ? run.torcao.nFinal : run.n, ladoBase = V.dot(dirRiser, nRun) < 0;
        const jv = P.juncaoVMedidas(cfg, e, nRun, riser.n, ladoBase);
        Object.assign(no, { tipo: 'juncaoV', R: 0, T: 0, e, nRun, nRiser: riser.n, ladoBase, runEntra, b: jv.b, a: jv.a });
        no.sentido = runEntra ? (dirRiser[1] < 0 ? 'descida' : 'subida') : (dirRiser[1] > 0 ? 'fim da descida' : 'fim da subida');
        // recuos: o trecho horizontal para em `b` (o resto é a peça); o vertical para na base (lado da base) ou no topo da parede/tampa (lado da abertura)
        const recRiser = ladoBase ? 0 : cfg.H + (cfg.tampa ? cfg.t : 0);
        no.recIn = runEntra ? jv.b : recRiser; no.recOut = runEntra ? recRiser : jv.b;
        nos.push(no); continue;
      }
      if (kn > Math.cos(10 / GRAUS)) { no.tipo = 'curvaH'; no.R = P.raioLateral(cfg); }
      else if (kn < Math.sin(10 / GRAUS)) {
        const centro = V.norm(V.sub(dout, din));
        no.tipo = 'curvaV'; no.interna = V.dot(nIn, centro) > 0; no.subida = dout[1] > din[1] + 1e-6;
        // sentido para o rótulo: saindo da horizontal → subida/descida; chegando de um trecho vertical → fim da subida/descida
        no.sentido = Math.abs(din[1]) > 0.7 ? (din[1] > 0 ? 'fim da subida' : 'fim da descida') : (dout[1] > din[1] + 1e-6 ? 'subida' : 'descida');
        no.R = P.raioVertical(cfg, no.interna ? 'interna' : 'externa');
      } else { no.tipo = 'curvaX'; no.R = Math.max(P.raioLateral(cfg), P.raioVertical(cfg, 'interna')); }
      no.T = no.R * Math.tan(th / 2);
      no.recIn = no.T; no.recOut = no.T;
      nos.push(no);
    }
    // 4) cabe? trechos curtos: o raio das curvas das duas pontas é reduzido proporcionalmente
    seg.forEach((s, j) => {
      const tI = j > 0 ? nos[j - 1].recOut : 0, tF = j < nos.length ? nos[j].recIn : 0, tw = s.torcao ? Math.min(0.3, s.L * 0.25) : 0;
      s.compTorcao = tw;
      const sobra = s.L - tI - tF - tw;
      if (sobra < -1e-6) {
        const curvas = [j - 1, j].map((q) => nos[q]).filter((no) => no && no.tipo !== 'juncaoV');
        const fixo = (nos[j - 1] && nos[j - 1].tipo === 'juncaoV' ? nos[j - 1].recOut : 0) + (nos[j] && nos[j].tipo === 'juncaoV' ? nos[j].recIn : 0);
        const tC = curvas.reduce((acc, no) => acc + no.T, 0);
        const f = tC > 1e-9 ? Math.max(0.05, (s.L - tw - fixo) / tC) : 1;
        curvas.forEach((no) => { no.R *= f; no.T *= f; no.recIn = no.T; no.recOut = no.T; no.reduzido = true; });
        avisos.push(`Trecho ${j + 1} curto (${s.L.toFixed(2)} m) para as conexões: raio reduzido.`);
      }
    });
    seg.forEach((s, j) => { s.recuoIni = j > 0 ? nos[j - 1].recOut : 0; s.recuoFim = j < nos.length ? nos[j].recIn : 0; });
    // 5) rótulo comercial de cada conexão
    const F = cfg.familia;
    nos.forEach((no) => {
      if (no.tipo === 'curvaH') no.rotulo = (F === 'canaleta' ? 'Ângulo plano ' : 'Curva horizontal ') + no.graus + '°';
      else if (no.tipo === 'curvaV') no.rotulo = (F === 'canaleta' ? (no.interna ? 'Ângulo interno ' : 'Ângulo externo ') : (no.interna ? 'Curva vertical interna ' : 'Curva vertical externa ')) + no.graus + '° (' + no.sentido + ')';
      else if (no.tipo === 'juncaoV') { no.rotulo = (F === 'canaleta' ? 'Junção vertical (' : 'Curva de inversão 90° sem torção (') + no.sentido + ')'; return; }
      else no.rotulo = 'Curva especial ' + no.graus + '° (fora de esquadro)';
      if (![90, 45, 30, 60].includes(no.graus)) no.rotulo += ' — sob medida';
    });
    return { pts, segmentos: seg, nos, avisos };
  }

  /* ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
   *  SupportPlanner — FIXAÇÃO AUTOMÁTICA
   * ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
   *  Posições: em cada trecho RETO (entre conexões), um suporte a `margem` (0,30 m) de cada ponta — perto de curvas, tês e emendas — e os do meio
   *  igualmente espaçados com vão ≤ `espacamento` (padrão 1,5 m; MOPA/NBR 5410: 1,5–2,0 m).
   *  Escolha (modo 'raycast'): lança raios a partir do suporte — para CIMA (teto/laje/viga), para BAIXO (piso) e para os LADOS (parede/pilar):
   *    encostado no teto (≤ 3 cm) → ômega no teto;  apoiado no piso (≤ 3 cm) → ômega no piso;
   *    parede/pilar ao lado (≤ 1,2 m) e teto longe ou inexistente → mão francesa;
   *    teto/laje/viga acima (≤ alcance) → suspensão por vergalhão (≤ 200 mm: simples; > 200 mm: dupla com travessa de perfilado);
   *    piso perto (≤ 1,0 m) → pedestal de piso;
   *    nada → "no ar": suspensão com haste padrão e tampa âmbar (sem ancoragem).
   *  Modo 'andar': não lança raios; o teto é a altura do andar (n.º do andar × altura do piso + altura do piso) — suspensão até ela.
   *  Trechos verticais: suporte vertical na parede/pilar mais próximo (raios laterais); sem parede → "no ar" (marcado).
   *  `ambiente` = { raycast(origem, dir, max) → { dist, tipo, ponto } | null, andar(y) → { pisoY, tetoY } } — fornecido pelo Engine3D (ver ct-types.js).
   */
  const SupportPlanner = {
    PADRAO: { espacamento: 1.5, margem: 0.3, fixacao: 'raycast', alcanceTeto: 8, alcanceParede: 1.2, alcancePedestal: 1.0, hastePadrao: 0.5, encostado: 0.03 },

    posicoes(trechos, opc = {}) {
      const o = Object.assign({}, SupportPlanner.PADRAO, opc), out = [];
      trechos.forEach((tr) => {
        const L = tr.L; if (L < 0.12) return;
        // [147ª] canaleta: parafusos a cada ≤ 0,6 m (prática dos fabricantes de canaleta de PVC); margem de 10 cm nas pontas
        const esp = tr.familia === 'canaleta' ? Math.min(o.espacamento, 0.6) : o.espacamento, mg = tr.familia === 'canaleta' ? 0.1 : o.margem;
        const m = Math.min(mg, L / 2), util = L - 2 * m, n = util > 1e-6 ? Math.ceil(util / esp - 1e-6) : 0;
        const ss = n ? Array.from({ length: n + 1 }, (_, k) => m + util * k / n) : [L / 2];
        ss.forEach((s) => out.push({ trecho: tr, s, p: V.add(tr.p, V.mul(tr.t, s)), t: tr.t, n: tr.n, vertical: tr.vertical }));
      });
      return out;
    },

    escolher(sup, cfg, amb, opc = {}) {
      const o = Object.assign({}, SupportPlanner.PADRAO, opc), H = cfg.H + (cfg.tampa ? cfg.t : 0), s = V.norm(V.cross(sup.t, sup.n));
      // Raio com RECUO: nasce `rec` metros ANTES da origem (dentro do envelope da calha) — assim uma laje/piso/parede ENCOSTADA na calha
      // (a origem já dentro da superfície) ainda é encontrada pela face da frente; a distância devolvida é medida a partir da origem real.
      const ray = (org, dir, max, tipos, rec = 0.05) => {
        if (!amb || !amb.raycast) return null;
        const h = amb.raycast(V.sub(org, V.mul(dir, rec)), dir, max + rec, tipos);
        return h && !(h.frente < 0.94) ? { ...h, dist: Math.max(0, h.dist - rec) } : null;   // [377ª] só vale a superfície de frente: num ramal a 45° a mão francesa saía torta até uma parede que passa na diagonal
      };
      // [147ª] CANALETA: não leva suspensão/mão francesa/pedestal — é PARAFUSADA (bucha + parafuso) direto na superfície em que a base encosta.
      //   Raio curto a partir da BASE no sentido −n (n = lado da abertura): achou parede/pilar/piso/teto/viga a ≤ 3 cm → fixação direta; senão "no ar".
      if (cfg.familia === 'canaleta') {
        if (o.fixacao === 'andar' || !amb || !amb.raycast) return { tipo: 'direta', sup: 'andar' };
        const h = ray(sup.p, V.mul(sup.n, -1), o.encostado + 0.02, ['parede', 'pilar', 'viga', 'piso', 'teto', 'laje'], Math.min(0.02, H * 0.5));
        return h ? { tipo: 'direta', sup: h.tipo, dist: h.dist } : { tipo: 'noArC' };
      }
      if (sup.vertical) {
        if (o.fixacao !== 'andar') {
          let melhor = null;
          [[V.mul(sup.n, -1), V.mul(sup.n, 0)], [sup.n, V.mul(sup.n, H)], [s, V.add(V.mul(s, cfg.W / 2), V.mul(sup.n, H / 2))], [V.mul(s, -1), V.add(V.mul(s, -cfg.W / 2), V.mul(sup.n, H / 2))]].forEach(([dir, off]) => {
            const h = ray(V.add(sup.p, off), dir, o.alcanceParede, ['parede', 'pilar', 'viga'], 0.01);
            if (h && (!melhor || h.dist < melhor.dist)) melhor = { ...h, dir };
          });
          if (melhor) return { tipo: 'vertical', paraParede: melhor.dir, dist: melhor.dist, sup: melhor.tipo };
        }
        return { tipo: 'noArV' };
      }
      const topo = V.add(sup.p, V.mul(UP, H));
      const pref = o.suporte && o.suporte !== 'auto' ? o.suporte : (cfg.suporte && cfg.suporte !== 'auto' ? cfg.suporte : null);   // [148ª] fixação preferida
      if (o.fixacao === 'andar' || !amb || !amb.raycast) {
        const a = amb && amb.andar ? amb.andar(sup.p[1]) : null;
        if (a && a.tetoY > topo[1] + o.encostado && (pref === 'suspensao' || pref === 'trapezio')) return { tipo: pref, alvoY: a.tetoY, sup: 'andar' };
        if (a && a.tetoY > topo[1] + o.encostado) return { tipo: cfg.W > 0.2 ? 'trapezio' : 'suspensao', alvoY: a.tetoY, sup: 'andar' };
        if (a && a.tetoY >= topo[1] - 0.005) return { tipo: 'omegaTeto', sup: 'andar' };
        return { tipo: 'noAr' };
      }
      const cima = ray(topo, UP, o.alcanceTeto, ['teto', 'viga', 'laje'], Math.min(0.05, H * 0.5));
      const baixo = ray(sup.p, [0, -1, 0], 30, ['piso'], Math.min(0.05, H * 0.5));
      let lado = null;
      [1, -1].forEach((k) => { const h = ray(V.add(V.add(sup.p, V.mul(UP, H / 2)), V.mul(s, k * cfg.W / 2)), V.mul(s, k), o.alcanceParede, ['parede', 'pilar'], 0.01); if (h && (!lado || h.dist < lado.dist)) lado = { ...h, lado: k }; });
      // [148ª rodada] FIXAÇÃO PREFERIDA (painel "Suporte"): usada sempre que a superfície que ela exige foi encontrada; senão, a escolha automática abaixo
      if (pref) {
        if ((pref === 'suspensao' || pref === 'trapezio') && cima) return { tipo: pref, alvoY: cima.ponto[1], sup: cima.tipo };
        if ((pref === 'maoFrancesa' || pref === 'balanco') && lado) return { tipo: pref, lado: lado.lado, dist: lado.dist, sup: lado.tipo };
        if (pref === 'pedestal' && baixo && baixo.dist <= Math.max(o.alcancePedestal, 1.5)) return { tipo: 'pedestal', alt: baixo.dist, sup: baixo.tipo };
        if (pref === 'omega' && cima && cima.dist <= 0.06) return { tipo: 'omegaTeto', sup: cima.tipo };
        if (pref === 'omega' && baixo && baixo.dist <= 0.06) return { tipo: 'omegaPiso', sup: baixo.tipo };
      }
      if (cima && cima.dist <= o.encostado) return { tipo: 'omegaTeto', sup: cima.tipo };
      if (baixo && baixo.dist <= o.encostado) return { tipo: 'omegaPiso', sup: baixo.tipo };
      if (lado && (!cima || cima.dist > 1.5 || cima.dist > lado.dist + 0.3)) return { tipo: 'maoFrancesa', lado: lado.lado, dist: lado.dist, sup: lado.tipo };
      if (cima) return { tipo: cfg.W > 0.2 ? 'trapezio' : 'suspensao', alvoY: cima.ponto[1], sup: cima.tipo };
      if (baixo && baixo.dist <= o.alcancePedestal) return { tipo: 'pedestal', alt: baixo.dist, sup: baixo.tipo };
      return { tipo: 'noAr' };
    },

    /** Constrói a malha de um suporte já escolhido. */
    construir(mb, sup, esc, cfg, opc = {}) {
      const o = Object.assign({}, SupportPlanner.PADRAO, opc), f = { p: sup.p, t: sup.t, n: sup.n };
      switch (esc.tipo) {
        case 'suspensao': P.supSuspensao(mb, cfg, f, { alvoY: esc.alvoY }); break;
        case 'trapezio': P.supTrapezio(mb, cfg, f, { alvoY: esc.alvoY }); break;
        case 'maoFrancesa': P.supMaoFrancesa(mb, cfg, f, { lado: esc.lado, dist: esc.dist }); break;
        case 'balanco': P.supBalanco(mb, cfg, f, { lado: esc.lado, dist: esc.dist }); break;   // [148ª]
        case 'omegaTeto': P.supOmega(mb, cfg, f, { lado: 'teto' }); break;
        case 'omegaPiso': P.supOmega(mb, cfg, f, { lado: 'piso' }); break;
        case 'pedestal': P.supPedestal(mb, cfg, f, { alt: esc.alt }); break;
        case 'vertical': P.supVertical(mb, cfg, f, { paraParede: esc.paraParede, dist: esc.dist }); break;
        case 'noAr': (cfg.W > 0.2 ? P.supTrapezio : P.supSuspensao)(mb, cfg, f, { haste: o.hastePadrao }); break;
        case 'noArV': P.chumbador(mb, V.add(sup.p, V.mul(sup.n, -0.004)), V.mul(sup.n, -1), true); break;
        case 'direta': P.chumbador(mb, V.add(sup.p, V.mul(sup.n, cfg.t)), V.mul(sup.n, -1), false); break;   // cabeça do parafuso no fundo da canaleta, bucha atravessando a base
        case 'noArC': P.chumbador(mb, V.add(sup.p, V.mul(sup.n, -0.004)), V.mul(sup.n, -1), true); break;
        default: break;
      }
    },
  };

  /* ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
   *  class InfrastructureRoute
   * ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════ */
  class InfrastructureRoute {
    /** opc: { calha (JSON da família — CTCatalog.resolver), pontos ([x,y,z] | THREE.Vector3), suportes: true, espacamento, fixacao ('raycast'|'andar'),
     *        terminais: true, emendas: true, orientacao: 'teto'|'parede', ambiente, wireframe, corWire, derivacoes: [...] } */
    constructor(THREE, opc = {}) {
      this.THREE = THREE;
      this.opc = Object.assign({ suportes: true, terminais: true, emendas: true, orientacao: 'teto' }, opc);
      this.cfg = CAT.resolver(this.opc.calha);
      this.group = THREE ? new THREE.Group() : null;
      if (this.group) { this.group.name = 'InfrastructureRoute'; this.group.userData.ctRota = this; }
      this.pontos = [];
      this.relatorio = null;           // lista de materiais / peças geradas (para o painel e a documentação)
      this.suportes = [];              // [{ p, tipo, sup, ... }]
      this.mbCalha = null; this.mbSuportes = null;
      this._mats = null;
      if (opc.pontos) this.setPontos(opc.pontos);
    }

    setPontos(pts) { this.pontos = (pts || []).map((p) => (Array.isArray(p) ? p.slice(0, 3) : [p.x, p.y, p.z])); return this; }
    setConfig(calha) { this.opc.calha = calha; this.cfg = CAT.resolver(calha); return this; }

    /** Análise vetorial dos nós (ver comentário grande acima). */
    static processConnections(pontos3D, cfg, opc) { return processConnections(pontos3D, cfg, opc); }
    processConnections(pontos3D) { return processConnections(pontos3D || this.pontos, this.cfg, this.opc); }

    /** GEOMETRIA (sem THREE): barras, conexões, emendas, terminais → this.mbCalha; trechos retos para os suportes → this._trechos. */
    gerarGeometria() {
      const c = this.cfg, an = this.processConnections(), mb = this.opc.semMalha ? new K.MeshBuilderNulo() : new K.MeshBuilder(), rel = { barras: [], conexoes: [], emendas: 0, terminais: 0, avisos: an.avisos.slice(), comprimento: 0 };
      const trechos = [];
      this._analise = an; this._faixasExtras = [];   // [148ª] faixas (quadros) de peças especiais (junções, tês, cruzetas) para o desenho 2D
      if (!an.segmentos.length) { this.mbCalha = mb; this._trechos = []; this.relatorio = rel; return mb; }
      const emendaEm = (f) => {
        if (!this.opc.emendas || this.opc.semEmendas) return;   // [148ª] semEmendas = otimização 3D (sem talas/parafusos)
        if (c.familia === 'eletrocalha') P.emenda(mb, c, f); else if (c.familia === 'perfilado') P.emendaI(mb, c, f); else if (!c.recorte) P.emendaI(mb, c, f); else return;
        rel.emendas++;
      };
      const quadroEm = (p, t, n) => ({ p, t, n: V.perp(n, t) });
      an.segmentos.forEach((s, j) => {
        let n = s.n, ini = s.recuoIni;
        // curva de inversão no começo do trecho (normal transportada → normal de fábrica)
        if (s.torcao) {
          const L = s.compTorcao, q = Fr.torcao(V.add(s.a, V.mul(s.d, ini)), s.d, n, L, s.torcao.ang, 16);
          P.varrerSecao(mb, c, q); rel.conexoes.push({ rotulo: 'Curva de inversão ' + Math.round(Math.abs(s.torcao.ang) * GRAUS) + '°', ponto: q[0].p });
          ini += L; n = s.torcao.nFinal;
        }
        const ultimo = j === an.segmentos.length - 1;
        if (j === 0) ini += +this.opc.recuoInicio || 0;   // [148ª] ponta ligada a um tê de outra rota: recua até a boca da derivação
        const Lreto = s.L - ini - s.recuoFim - (ultimo ? +this.opc.recuoFim || 0 : 0);
        if (Lreto > 1e-4) {
          const p0 = V.add(s.a, V.mul(s.d, ini));
          // [148ª rodada] TÊS e CRUZETAS AUTOMÁTICOS entre rotas (pedido: "Tês e cruzetas entre duas rotas diferentes devem ser criados automaticamente").
          //   opc.derivacoes = [{ tipo: 'te'|'cruzeta', p (local), lado (±1, tê), Wb }] → esta rota monta a peça no ponto; opc.lacunas = [{ p, meio }] → esta
          //   rota DEIXA um vão (a cruzeta é da outra). Os obstáculos viram intervalos [x0, x1] ao longo do trecho; as barras ocupam só os intervalos livres.
          const obst = [];
          const naReta = (p) => { const dlt = V.sub(p, p0), x = V.dot(dlt, s.d), per = V.len(V.sub(dlt, V.mul(s.d, x))); return per < 0.06 && x > -0.01 && x < Lreto + 0.01 ? x : null; };
          (this.opc.derivacoes || []).forEach((dv) => { if (s.vertical) return; const x = naReta(dv.p); if (x == null) return; const M = P.teHMedidas(c, dv.Wb || c.W); obst.push({ x0: x - M.Lm / 2, x1: x + M.Lm / 2, dv }); });
          (this.opc.lacunas || []).forEach((lc) => { if (s.vertical) return; const x = naReta(lc.p); if (x == null) return; obst.push({ x0: x - lc.meio, x1: x + lc.meio, lacuna: true }); });
          obst.sort((a, b) => a.x0 - b.x0);
          const livres = []; let cur = 0;
          obst.forEach((o) => { const a = Math.max(cur, o.x0); if (a - cur > 1e-4) livres.push([cur, a]); cur = Math.max(cur, Math.min(Lreto, o.x1)); });
          if (Lreto - cur > 1e-4) livres.push([cur, Lreto]);
          livres.forEach(([x0, x1]) => {
            const L0 = x1 - x0, pi = V.add(p0, V.mul(s.d, x0));
            trechos.push({ p: pi, t: s.d, n, L: L0, vertical: s.vertical, seg: j, familia: c.familia });
            // barras comerciais (3 m eletrocalha/perfilado, 2 m canaleta); a última sai cortada na medida
            const nb = Math.max(1, Math.ceil(L0 / c.barra - 1e-6));
            for (let b = 0; b < nb; b++) {
              const xb = b * c.barra, L = Math.min(c.barra, L0 - xb);
              P.reta(mb, c, quadroEm(V.add(pi, V.mul(s.d, xb)), s.d, n), L);
              rel.barras.push({ L, cortada: L < c.barra - 1e-3 });
              if (b > 0) emendaEm(quadroEm(V.add(pi, V.mul(s.d, xb)), s.d, n));
            }
            // [377ª] a tala fica na ponta reta da curva (8 cm), não em cima da dobra: centrada na dobra, metade dela atravessava a parede da curva
            const naCurva = x0 <= 1e-4 && j > 0 && an.nos[j - 1] && an.nos[j - 1].tipo !== 'juncaoV', dx = naCurva ? Math.min(0.08, L0 / 3) : 0;
            if (j > 0 || x0 > 1e-4) emendaEm(quadroEm(V.add(pi, V.mul(s.d, dx)), s.d, n));
            if (x1 < Lreto - 1e-4) emendaEm(quadroEm(V.add(p0, V.mul(s.d, x1)), s.d, n));
          });
          obst.forEach((o) => {
            if (o.lacuna) return;
            const xa = o.x0, fA = quadroEm(V.add(p0, V.mul(s.d, xa)), s.d, n), dv = o.dv, M = P.teHMedidas(c, dv.Wb || c.W);
            const lados = dv.tipo === 'cruzeta' ? [1, -1] : [dv.lado || 1];
            P.teH(mb, c, fA, { lados, Wb: dv.Wb || c.W });
            this._faixasExtras.push(Fr.reta(fA.p, s.d, n, M.Lm));
            const sv = V.norm(V.cross(s.d, n)), meio = V.add(fA.p, V.mul(s.d, M.Lm / 2));
            lados.forEach((l) => this._faixasExtras.push(Fr.reta(V.add(meio, V.mul(sv, l * c.W / 2)), V.mul(sv, l), n, M.alcance - c.W / 2).map((f) => Object.assign({}, f, { W: dv.Wb || c.W }))));
            rel.conexoes.push({ rotulo: (dv.tipo === 'cruzeta' ? (c.familia === 'canaleta' ? 'Derivação em cruz' : 'Cruzeta horizontal 90°') : (c.familia === 'canaleta' ? 'Derivação em T' : 'Tê horizontal 90°')) + ' (encontro com outra rota)', ponto: meio, tipo: dv.tipo });
          });
          rel.comprimento += Lreto;
        }
        // curva no fim deste trecho
        if (j < an.nos.length && an.nos[j].tipo === 'juncaoV') {
          // [148ª] junção vertical sem torção (curva de inversão): trecho com vão + terminal; o vertical encosta no vão
          const no = an.nos[j];
          const jv = P.juncaoV(mb, c, no.ponto, no.e, no.nRun, no.nRiser, no.ladoBase);
          this._faixasExtras.push(jv.frames);
          rel.conexoes.push({ rotulo: no.rotulo, ponto: no.ponto, tipo: no.tipo }); rel.terminais++;
        } else if (j < an.nos.length) {
          const no = an.nos[j], pA = V.sub(no.ponto, V.mul(no.din, no.T));
          const q = Fr.arco(pA, no.din, n, no.eixo, no.R, no.th, c.lowpoly ? 4 : undefined, c.chanfro);   // [148ª] recortes a 45° (eletrocalha)
          P.varrerSecao(mb, c, q);
          rel.conexoes.push({ rotulo: no.rotulo + (no.reduzido ? ' (raio reduzido)' : ''), ponto: no.ponto, tipo: no.tipo });
          rel.comprimento += no.R * no.th;
          if (Lreto > 0.3) emendaEm(quadroEm(V.sub(pA, V.mul(no.din, 0.08)), no.din, n));   // [377ª] idem, do lado de cá da curva (trecho curto: basta a tala do outro lado)
        }
      });
      // terminais nas pontas livres
      if (this.opc.terminais) {
        const s0 = an.segmentos[0], sN = an.segmentos[an.segmentos.length - 1];
        if (!this.opc.inicioLigado) { P.terminal(mb, c, quadroEm(V.add(s0.a, V.mul(s0.d, 0)), V.mul(s0.d, -1), s0.n)); rel.terminais++; }
        if (!this.opc.fimLigado) { const nF = sN.torcao ? sN.torcao.nFinal : sN.n; P.terminal(mb, c, quadroEm(sN.b, sN.d, nF)); rel.terminais++; }
      }
      this.mbCalha = mb; this._trechos = trechos; this.relatorio = rel;
      return mb;
    }

    /** SUPORTES: posições + escolha (raycast/andar) + malha → this.mbSuportes. */
    gerarSuportes(ambiente) {
      const mb = new K.MeshBuilder(), lista = [];
      if (this.opc.suportes !== false && this._trechos) {
        SupportPlanner.posicoes(this._trechos, this.opc).forEach((sp) => {
          const esc = SupportPlanner.escolher(sp, this.cfg, ambiente || this.opc.ambiente, this.opc);
          SupportPlanner.construir(mb, sp, esc, this.cfg, this.opc);
          lista.push({ p: sp.p, t: sp.t, n: sp.n, vertical: sp.vertical, ...esc });
        });
      }
      this.suportes = lista; this.mbSuportes = mb;
      if (this.relatorio) { const cont = {}; lista.forEach((x) => { cont[x.tipo] = (cont[x.tipo] || 0) + 1; }); this.relatorio.suportes = cont; }
      return mb;
    }

    /** Remove da cena E da memória da GPU tudo que a rota gerou: percorre o grupo (traverse) e libera geometria e material de cada malha. */
    _limparGPU() {
      if (!this.group) return;
      const desc = new Set();
      this.group.traverse((o) => {
        if (o.isMesh || o.isLine || o.isPoints) {
          if (o.geometry && !desc.has(o.geometry)) { o.geometry.dispose(); desc.add(o.geometry); }
          const ms = Array.isArray(o.material) ? o.material : [o.material];
          if (!this.opc.mats) ms.forEach((m) => { if (m && !desc.has(m)) { m.dispose(); desc.add(m); } });   // opc.mats = materiais compartilhados (fantasma): quem criou descarta   // texturas (alphaMap) ficam: são compartilhadas e ficam em cache
        }
      });
      for (let i = this.group.children.length - 1; i >= 0; i--) this.group.remove(this.group.children[i]);
      this._mats = null;
    }

    /** Recalcula TUDO (edição ao vivo da polilinha): limpa a GPU, refaz geometria, suportes e malhas. */
    updateRoute(pontos, ambiente) {
      if (pontos) this.setPontos(pontos);
      this._limparGPU();
      this.gerarGeometria();
      this.gerarSuportes(ambiente);
      if (this.THREE) this._montar();
      return this;
    }

    /** Refaz só os suportes (ex.: depois que a cena inteira foi montada e o raycast pode ver todas as superfícies). */
    refazerSuportes(ambiente) {
      if (!this.THREE || !this.group) return this;
      const velho = this.group.getObjectByName('ct:suportes');
      if (velho) { velho.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); } }); this.group.remove(velho); }
      this.gerarSuportes(ambiente);
      const g = this.mbSuportes.toThree(this.THREE, this._materiais()); g.name = 'ct:suportes'; this.group.add(g); this._marcar(g);
      return this;
    }

    _materiais() { if (this.opc.mats) return this.opc.mats; return this._mats || (this._mats = P.materiais(this.THREE, this.cfg, { wireframe: this.opc.wireframe, corWire: this.opc.corWire, barato: this.opc.barato, semFuros: this.opc.semFuros })); }
    _marcar(g) { g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.userData.ctRota = true; } }); }
    _montar() {
      const mats = this._materiais();
      const gc = this.mbCalha.toThree(this.THREE, mats); gc.name = 'ct:calha'; this.group.add(gc); this._marcar(gc);
      if (this.mbSuportes) { const gs = this.mbSuportes.toThree(this.THREE, mats); gs.name = 'ct:suportes'; this.group.add(gs); this._marcar(gs); }
    }

    dispose() { this._limparGPU(); if (this.group && this.group.parent) this.group.parent.remove(this.group); }
  }

  const API = { InfrastructureRoute, processConnections, SupportPlanner };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else { raiz.InfrastructureRoute = InfrastructureRoute; raiz.CTRoute = API; }
})(typeof window !== 'undefined' ? window : globalThis);
