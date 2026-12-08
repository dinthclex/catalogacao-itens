/* js/objecttypes/railing-models.js — [105ª rodada] RailingModels: os 2 modelos extras do Guarda-Corpo/Corrimão (além do 'tubular' do AutomatedRailing).
 *
 *   'amarelo' — alumínio pintado de amarelo (referências: pasta "amarelo"). Corrimão de CIMA ligado por conexões roscadas (curva nas pontas, T nos postes intermediários,
 *               T curvo nas quinas); barra do MEIO soldada direto nos postes. Medidas em metros (constantes AM abaixo).
 *   'inox'    — metal cromado/inox (pasta "cinza metálico"). Tubo contínuo em cima e embaixo, balaústres secundários (8 entre postes principais), corrimão secundário de dois
 *               tubos com semicírculo nas pontas, preso por hastes finas encurvadas; prato no pé dos postes principais.
 *
 * ENTRADA: build(THREE, engine, obj, cfg, pts, fechado) com pts = THREE.Vector3 LOCAIS (x, altura relativa do piso, z), igual ao AutomatedRailing. Devolve { group, material, dispose() }.
 * O piso de cada ponto é pts[i].y; tudo é medido a partir dele. Postes entram `entradaPisoCm` abaixo do piso (configurável / desligável).
 */
(function () {
  'use strict';

  /** Medidas do modelo AMARELO (m), todas vindas do pedido. */
  const AM = {
    dTop: 0.06, dMid: 0.042, dPost: 0.06,
    yTop: 0.80 + 0.03,            // centro do tubo de cima: 80 cm do piso até a parte de baixo do tubo + raio
    yMid: 0.325 + 0.021,          // centro do tubo do meio: 32,5 cm até a parte de baixo + raio
    body: 0.066, collar: 0.07, collarL: 0.013,
    armT: 0.117 / 2,              // T: parte horizontal 11,7 cm → cada braço 5,85 cm do centro
    rbCurva: 0.035,               // raio de curvatura da curva arredondada (centro do tubo)
    armC: 0.093 - 0.033,          // curva: quadrado externo de 9,3 cm = braço + raio do corpo (3,3 cm) → braço 6 cm
    slope: 0.06,                  // tubos saem 6 cm retos da conexão antes de dobrar (rampa/escada)
    plateW: 0.039, plateT: 0.007, plateMax: 0.18, plateFrac: 0.25,
  };
  /** Medidas do modelo INOX (m). */
  const IX = { dTop: 0.06, dBot: 0.06, dMain: 0.06, dSec: 0.042, dRail: 0.05, dRod: 0.005, prato: 0.01, gapPiso: 0.12, railSep: 0.30, railGap: 0.30, railOffset: 0.07, R: 0.15, proj: 0.30 };

  const hdir = (T, a, b) => { const v = new T.Vector3(b.x - a.x, 0, b.z - a.z); return v.lengthSq() < 1e-10 ? new T.Vector3(1, 0, 0) : v.normalize(); };

  /** Postes ao longo do trajeto (mesma regra do AutomatedRailing): [{pos, vert, seg}] — vert = índice do vértice (ou -1), seg = trecho. */
  function distribuir(T, pts, esp, fechado) {
    /* [307ª] trajeto fechado com o 1º ponto repetido no fim (perímetro): sem o ponto repetido — o segmento de volta já fecha o anel, e o último
       poste não sai duplicado em cima do primeiro */
    if (fechado && pts.length > 3 && pts[0].distanceTo(pts[pts.length - 1]) < 1e-6) pts = pts.slice(0, -1);
    const out = [], nSeg = fechado ? pts.length : pts.length - 1;
    for (let k = 0; k < nSeg; k++) {
      const A = pts[k], B = pts[(k + 1) % pts.length], L = A.distanceTo(B), n = Math.max(1, Math.ceil(L / esp - 1e-9));
      for (let i = (k === 0 ? 0 : 1); i <= n; i++) {
        if (fechado && k === nSeg - 1 && i === n) continue;   // último = primeiro
        out.push({ pos: new T.Vector3().lerpVectors(A, B, i / n), vert: i === 0 ? k : (i === n ? (k + 1) % pts.length : -1), seg: k });
      }
    }
    return out;
  }

  const unitY = (T) => new T.Vector3(0, 1, 0);
  function cilindro(T, g, mat, A, B, d, seg) {
    const L = A.distanceTo(B); if (L < 1e-5) return null;
    const m = new T.Mesh(new T.CylinderGeometry(d / 2, d / 2, L, seg || 14), mat);
    m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(unitY(T), new T.Vector3().subVectors(B, A).normalize()); g.add(m); return m;
  }
  let QUAD = false;   // [116ª] perfil das barras (propriedades): true = perfil quadrado em tubos, postes e balaústres
  /** Haste reta (poste/balaústre): cilindro, ou barra quadrada se o perfil escolhido for 'quadrado'. */
  function haste(T, g, mat, A, B, d, seg) {
    if (!QUAD) return cilindro(T, g, mat, A, B, d, seg);
    const L = A.distanceTo(B); if (L < 1e-5) return null;
    const m = new T.Mesh(new T.BoxGeometry(d, L, d), mat);
    m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(unitY(T), new T.Vector3().subVectors(B, A).normalize()); g.add(m); return m;
  }
  function tubo(T, g, mat, vs, fechado, d, nome, planoA, planoB) {
    const AR = window.AutomatedRailing; if (!AR || vs.length < 2) return null;
    vs = vs.filter((v, i) => i === 0 || v.distanceTo(vs[i - 1]) > 1e-3);   // pontos repetidos (projeção nula) geram NaN na esquadria
    if (vs.length < 2) return null;
    const m = new T.Mesh(AR.prototype._varrerEsquadria.call({ THREE: T }, vs, !!fechado, QUAD, d, planoA, planoB), mat); m.name = nome || 'tubo'; g.add(m); return m;
  }
  function esfera(T, g, mat, c, r) { const m = new T.Mesh(new T.SphereGeometry(r, 16, 12), mat); m.position.copy(c); g.add(m); return m; }

  /** Trajeto de tubo que SAI RETO da conexão (s m) e só então segue em rampa — a distância entre os tubos se mantém. */
  function viaSlope(T, a, b, sa, sb) {
    if (Math.abs(a.y - b.y) < 1e-3) return [a, b];
    const hd = hdir(T, a, b), Lh = Math.hypot(b.x - a.x, b.z - a.z), U = Math.max(0, Lh - sa - sb);
    const s1 = Math.min(sa, Math.max(0.01, sa * (U > 0 ? 1 : 0.2))), s2 = Math.min(sb, Math.max(0.01, sb * (U > 0 ? 1 : 0.2)));   // projeção reta SEMPRE existe (encolhe se faltar espaço)
    return [a, new T.Vector3(a.x + hd.x * s1, a.y, a.z + hd.z * s1), new T.Vector3(b.x - hd.x * s2, b.y, b.z - hd.z * s2), b];
  }

  /** CURVA das pontas (corrimão → poste), ARREDONDADA: quarto de toroide (raio de curvatura AM.rbCurva) + trechos retos com colar roscado nas duas bocas. */
  function curvaArredondada(T, g, mat, f) {
    const u = f.arms[0].dir, down = new T.Vector3(0, -1, 0), rb = AM.rbCurva, R = AM.armC, C = f.C;
    const Q = C.clone().addScaledVector(u, rb).addScaledVector(down, rb);          // centro do arco
    const x = u.clone().negate(), y = new T.Vector3(0, 1, 0), z = new T.Vector3().crossVectors(x, y);
    const tor = new T.Mesh(new T.TorusGeometry(rb, AM.body / 2, 16, 20, Math.PI / 2), mat);
    tor.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z)); tor.position.copy(Q); g.add(tor);
    [u, down].forEach((d) => {
      const ini = C.clone().addScaledVector(d, rb), fim = C.clone().addScaledVector(d, R);
      cilindro(T, g, mat, ini, fim, AM.body, 16);
      cilindro(T, g, mat, C.clone().addScaledVector(d, R - AM.collarL), fim, AM.collar, 18);
    });
  }

  // ───────────────────────────── AMARELO ─────────────────────────────
  /** Cota do piso REAL sob um ponto local do objeto (escada/plataforma/piso do mapa), relativa à base do objeto; sem mapa → `padrao`. Postes e pratos ficam rentes a ela. */
  /** [126ª] Raio da base do poste (sem folga): o piso sob o poste é o que o poste de fato toca — um degrau/escada vizinho, fora da base, não conta. */
  function raioPoste(obj) { try { const CR = window.CustomRailing; return CR && CR.diamPoste ? CR.diamPoste(CR.cfgDe(obj)) / 2 : 0.035; } catch (_) { return 0.035; } }
  /* [306ª] postes em modo MANUAL (guardaCorpo.postesModo = 'manual'): cada poste fica na altura gravada no trajeto (pontos[i][2]); nada de "piso sob o poste" */
  function manual(obj) { const g = obj && obj.guardaCorpo; return !!(g && g.postesModo === 'manual'); }
  /** [306ª] todas as superfícies sob um ponto local (relativas à base do objeto), em ordem decrescente — null sem mapa. Mesmo limite (pisoAteCm) do pisoLocal. */
  function candidatosLocal(engine, obj, x, z, padrao) {
    try {
      const M = window.Mapping, map = engine && engine.mapData; if (!M || !M.alturasDoPiso || !map || !obj) return null;
      const a = obj.angulo || 0, co = Math.cos(a), si = Math.sin(a), wx = (obj.x || 0) + x * co - z * si, wz = (obj.y || 0) + x * si + z * co, el = obj.elevacao || 0;
      const gc = obj.guardaCorpo || {}, lim = Number.isFinite(+gc.pisoAteCm) && gc.pisoAteCm !== '' && gc.pisoAteCm != null ? el + Math.abs(+gc.desnivel || 0) + gc.pisoAteCm / 100 : undefined;
      const L = M.alturasDoPiso(map, wx, wz, { tol: raioPoste(obj), piso: obj.piso || 0, ignorarTipos: ['guarda-corpo'], limite: lim }).map((h) => h - el);
      if (lim !== undefined && L.length === 1 && L[0] <= -el + 1e-6 && el > 0.05) return [padrao];
      return L.filter((h) => Number.isFinite(h));
    } catch (_) { return null; }
  }
  function pisoLocal(engine, obj, x, z, padrao) {
    if (manual(obj)) return padrao;   /* [306ª] */
    try {
      const M = window.Mapping, map = engine && engine.mapData; if (!M || !M.alturaDoPiso || !map || !obj) return padrao;
      const a = obj.angulo || 0, co = Math.cos(a), si = Math.sin(a), wx = (obj.x || 0) + x * co - z * si, wz = (obj.y || 0) + x * si + z * co;
      /* [240ª] guardaCorpo.pisoAteCm: o "piso sob o poste" só vale até essa altura acima da base (+ desnível) — num prédio a laje de cima, vigas e abóbadas
         ficam sobre o trajeto e o poste "subia" até elas (postes em V pendurados no teto da escada e na passarela). Sem o campo, nada muda. */
      const gc = obj.guardaCorpo || {}, lim = Number.isFinite(+gc.pisoAteCm) && gc.pisoAteCm !== '' && gc.pisoAteCm != null ? (obj.elevacao || 0) + Math.abs(+gc.desnivel || 0) + gc.pisoAteCm / 100 : undefined;
      const h = M.alturaDoPiso(map, wx, wz, { tol: raioPoste(obj), piso: obj.piso || 0, ignorarTipos: ['guarda-corpo'], limite: lim }) - (obj.elevacao || 0);
      if (lim !== undefined && h <= -(obj.elevacao || 0) + 1e-6 && (obj.elevacao || 0) > 0.05) return padrao;   /* nada abaixo do limite: fica na própria base */
      return Number.isFinite(h) ? h : padrao;
    } catch (_) { return padrao; }
  }

  /** Cada poste assenta no piso REAL sob ele (escada/rampa), não só os clicados/extremos; em trechos retos a altura é ajustada numa reta única (tubos paralelos). Altera P[i].pos.y. */
  /** Plano da escada (reta que liga os narizes dos degraus; inclinação da PRÓPRIA escada) sob um ponto local do objeto, relativo à base do objeto — ou null fora de escadas. */
  function planoLocal(engine, obj, x, z) {
    try {
      const M = window.Mapping, map = engine && engine.mapData; if (!M || !M.planoDaEscada || !map || !obj) return null;
      const a = obj.angulo || 0, co = Math.cos(a), si = Math.sin(a), wx = (obj.x || 0) + x * co - z * si, wz = (obj.y || 0) + x * si + z * co;
      const r = M.planoDaEscada(map, wx, wz, { piso: obj.piso || 0 }); if (!r) return null;
      return { y: r.y - (obj.elevacao || 0), pend: r.pend, g: [r.g[0] * co + r.g[1] * si, -r.g[0] * si + r.g[1] * co] };   // g já no sistema LOCAL do objeto
    } catch (_) { return null; }
  }

  /* [306ª] pedido verbatim: "Algum jeito deve ser implementado para não ocasionar o problema de, ao mover um poste do corrimão e ter vários pisos,
   * apenas um dos poste acabar ficando num piso mais elevado, enquanto os outros estão nos degraus de uma escada, por exemplo." — CONTINUIDADE: um
   * poste com mais de uma superfície embaixo (o degrau e a laje/mezanino acima dele, por exemplo) não pega mais sempre a mais alta: pega a que fica
   * mais perto da altura esperada, interpolada (pela distância ao longo do trajeto) entre os postes vizinhos SEM ambiguidade (âncoras, só uma
   * superfície embaixo). Sem nenhuma âncora, o 1º poste fica na mais alta (como antes) e os outros seguem a linha. Ver
   * assets/pesquisas/corrimao-postes-multiplos-pisos-workspace-selecao.md (nível de referência + continuidade, como os elementos "hospedados" no
   * BIM). No modo manual nada disso vale: cada poste fica na altura gravada. */
  function resolverContinuidade(P) {
    const n = P.length, amb = P.map((p) => !!p.cand); if (!amb.some(Boolean)) return;
    const res = P.map((p, i) => (amb[i] ? null : p.pos.y)); if (res.every((v) => v == null)) res[0] = P[0].pos.y;
    const s = []; let acc = 0; P.forEach((p, i) => { if (i) acc += Math.hypot(p.pos.x - P[i - 1].pos.x, p.pos.z - P[i - 1].pos.z); s.push(acc); });
    for (let i = 0; i < n; i++) {
      if (res[i] != null) continue;
      let a = i - 1; while (a >= 0 && res[a] == null) a--; let b = i + 1; while (b < n && res[b] == null) b++;
      const esp = a >= 0 && b < n ? res[a] + (res[b] - res[a]) * (s[i] - s[a]) / Math.max(1e-6, s[b] - s[a]) : a >= 0 ? res[a] : res[b];
      const c = P[i].cand.reduce((m, v) => (Math.abs(v - esp) < Math.abs(m - esp) ? v : m), P[i].cand[0]); res[i] = c; P[i].pos.y = c;
    }
  }
  function ajustarAlturas(T, P, engine, obj, fechado, usarPlano) {
    const n = P.length;
    if (manual(obj)) { P.forEach((p) => { p.stair = null; }); return; }   /* [306ª] postes manuais: a altura é a do trajeto (pontos) */
    P.forEach((p) => {
      const pl = usarPlano ? planoLocal(engine, obj, p.pos.x, p.pos.z) : null; p.stair = pl; p.cand = null;
      if (pl) { p.pos.y = pl.y; return; }
      const cs = candidatosLocal(engine, obj, p.pos.x, p.pos.z, p.pos.y);   /* [306ª] todas as superfícies; a mais alta por padrão (como pisoLocal) */
      if (cs && cs.length) { p.pos.y = cs[0]; if (cs.length > 1) p.cand = cs; } else p.pos.y = pisoLocal(engine, obj, p.pos.x, p.pos.z, p.pos.y);
    });
    resolverContinuidade(P);   /* [306ª] */
    if (fechado || n < 3) return;
    // trechos de subida/descida de mesmo sentido (≥3 postes seguidos subindo ou descendo) ficam numa reta única (tubos paralelos); patamares e picos mantêm a altura REAL do piso sob cada poste
    const sinal = (k) => { const d = P[k + 1].pos.y - P[k].pos.y; return Math.abs(d) < 1e-3 ? 0 : (d > 0 ? 1 : -1); };
    let i = 0;
    while (i < n - 1) {
      const sg = sinal(i); let j = i + 1;
      if (sg !== 0) while (j < n - 1 && sinal(j) === sg) j++;
      if (sg !== 0 && j - i >= 2) { const y0 = P[i].pos.y, y1 = P[j].pos.y, L = Math.hypot(P[j].pos.x - P[i].pos.x, P[j].pos.z - P[i].pos.z) || 1; for (let k = i + 1; k < j; k++) if (!P[k].stair) P[k].pos.y = y0 + (y1 - y0) * Math.hypot(P[k].pos.x - P[i].pos.x, P[k].pos.z - P[i].pos.z) / L; }
      i = j;
    }
  }

  /** Posições dos postes (com altura do piso REAL sob cada um, ajustada em reta por trecho) para modelos que desenham a partir do trajeto: { pts: Vector3[], mapa: vérticeAntigo → índice novo }. */
  function posicoesAjustadas(T, pts, esp, fechado, engine, obj) {
    const P = distribuir(T, pts, esp, fechado); ajustarAlturas(T, P, engine, obj, fechado);
    const mapa = []; P.forEach((p, i) => { if (p.vert >= 0) mapa[p.vert] = i; });
    return { pts: P.map((p) => p.pos.clone()), mapa };
  }

  function amarelo(T, c, pts, fechado, mat, g, engine, obj) {
    const entrada = c.entradaPiso === false ? 0 : (Number.isFinite(+c.entradaPisoCm) ? +c.entradaPisoCm / 100 : 0.10), omit = new Set(c.semPostes || []);
    const P = distribuir(T, pts, (c.postesAuto === false ? 1e6 : Math.max(0.3, c.espacamentoPostes || 1.31)), fechado), n = P.length, Yd = new T.Vector3(0, -1, 0), HJ = AM.armT + 0.06;   // centro do T → pivô: perna original do T (armT) + 6 cm do tubo rosqueado
    ajustarAlturas(T, P, engine, obj, fechado, true);
    const yv = P.map((p) => p.pos.y);
    const info = P.map((p, i) => {
      const py = yv[i]; let C = new T.Vector3(p.pos.x, py + AM.yTop, p.pos.z); const ant = (i > 0 || fechado) ? P[(i - 1 + n) % n].pos : null, prox = (i < n - 1 || fechado) ? P[(i + 1) % n].pos : null;
      const arms = []; let tipo, stem = Yd.clone();
      if (!ant || !prox) { tipo = 'curva'; arms.push({ dir: hdir(T, p.pos, (prox || ant)), len: AM.armC }); }
      else {
        const din = hdir(T, ant, p.pos), dout = hdir(T, p.pos, prox); tipo = din.dot(dout) > 0.98 ? 'T' : 'Tcurvo';
        let ain = din.clone().negate(), aout = dout;
        if (tipo === 'T') {   // T em rampa/escada: eixo = inclinação única do trecho (vizinhos já ajustados); o T tem o tamanho original e o tubo rosqueado sai dele 6 cm
          const ya = (i > 0 || fechado) ? yv[(i - 1 + n) % n] : py, yb = (i < n - 1 || fechado) ? yv[(i + 1) % n] : py;
          const d3 = new T.Vector3(dout.x * Math.hypot(prox.x - ant.x, prox.z - ant.z), yb - ya, dout.z * Math.hypot(prox.x - ant.x, prox.z - ant.z)).normalize();
          const dh1 = Math.hypot(p.pos.x - ant.x, p.pos.z - ant.z) || 1, dh2 = Math.hypot(prox.x - p.pos.x, prox.z - p.pos.z) || 1, s1 = (py - ya) / dh1, s2 = (yb - py) / dh2;
          const uniforme = Math.abs(s1 - s2) <= 0.15 * Math.max(Math.abs(s1), Math.abs(s2)) + 0.02;   // só inclina o T em trecho de inclinação constante (escada)
          let d3e = d3;   // poste SOBRE UMA ESCADA: inclinação = a da própria escada (h/d de um degrau ao outro) projetada na direção do trajeto — igual para todos os postes dela
          if (p.stair) { const sp = p.stair.pend * (dout.x * p.stair.g[0] + dout.z * p.stair.g[1]), hh = Math.hypot(prox.x - ant.x, prox.z - ant.z) || 1; d3e = new T.Vector3(dout.x * hh, sp * hh, dout.z * hh).normalize(); }
          if ((uniforme || p.stair) && Math.abs(d3e.y) > 0.02) { const d3 = d3e; aout = d3; ain = d3.clone().negate(); const sd = new T.Vector3().crossVectors(d3, new T.Vector3(0, 1, 0)).normalize(); stem = new T.Vector3().crossVectors(sd, d3).normalize(); if (stem.y > 0) stem.negate(); C = new T.Vector3(p.pos.x, py + AM.yTop - HJ, p.pos.z).addScaledVector(stem, -HJ); }   // pivô de giro no eixo do poste, 6 cm abaixo do fundo do T
        }
        arms.push({ dir: ain, len: AM.armT }, { dir: aout, len: AM.armT });
      }
      const hs = tipo === 'curva' ? AM.armC : AM.armT;
      arms.push({ dir: stem, len: hs, stem: true });
      return { C, tipo, arms, down: hs + (tipo === 'curva' ? 0 : 0.06), stem, p, py };
    });
    const braco = (f, dir) => { const a = f.arms.filter((q) => !q.stem).sort((x, y) => y.dir.dot(dir) - x.dir.dot(dir))[0]; return a || { dir: dir, len: AM.armT }; };
    // [115ª] CURVA da ponta ao lado de um trecho inclinado: a projeção reta até a dobra soldada é a que faz o tubo inclinado ficar PARALELO e alinhado aos demais (sem valor fixo);
    // se a reta dos T não alcança a altura da curva à frente (offset do giro), a curva sobe/desce o mínimo necessário (dy) com projeção mínima de 4 cm.
    info.forEach((f) => { f.dy = 0; });
    if (!fechado) [[0, 1], [n - 1, n - 2]].forEach(([ia, ib]) => {
      const F = info[ia], N = info[ib]; if (!F || !N || F === N || F.tipo !== 'curva' || N.tipo === 'curva') return;
      const hd = hdir(T, F.p.pos, N.p.pos), armF = braco(F, hd), armN = braco(N, hd.clone().negate());
      if (Math.abs(armN.dir.y) < 0.02 || Math.abs(armF.dir.y) > 0.02) return;
      const topF = F.C.clone().addScaledVector(armF.dir, armF.len), topN = N.C.clone().addScaledVector(armN.dir, armN.len), Lh = Math.hypot(topN.x - topF.x, topN.z - topF.z);
      const tAt = (topN.y - topF.y) / armN.dir.y, Xp = topN.clone().addScaledVector(armN.dir, -tAt), pa = (Xp.x - topF.x) * hd.x + (Xp.z - topF.z) * hd.z;   // projeção exata (curva → dobra), com sinal
      const th = Math.hypot(armN.dir.x, armN.dir.z) || 1, yLinha = (s) => topN.y + armN.dir.y * ((Lh - s) / th);   // altura da reta dos T a s m da curva
      const s0 = Math.max(pa, 0.04), dy = pa >= 0.04 - 1e-9 && pa <= Lh ? 0 : yLinha(s0) - topF.y;
      // [131ª] a curva da ponta NÃO sobe/desce mais: o poste mantém sempre a altura padrão (80 cm acima do piso sob ele) — o tubo é que se dobra para alcançar o vizinho.
      void dy;
    });
    // [118ª] TRECHO QUE ATRAVESSA UMA ESCADA (ex.: poste no degrau mais alto + poste no chão a 1 m, sem postes automáticos): a parte sobre a escada segue a reta que liga as quinas
    // dos degraus (inclinação da PRÓPRIA escada); antes e depois o tubo fica horizontal no nível de cada poste, e as dobras ficam onde essa reta cruza esses níveis.
    const nSegR = fechado ? n : n - 1, refs = [];
    for (let i = 0; i < nSegR; i++) {
      const A = info[i], B = info[(i + 1) % n], hd = hdir(T, A.p.pos, B.p.pos), Lh = Math.hypot(B.p.pos.x - A.p.pos.x, B.p.pos.z - A.p.pos.z); let ref = null;
      if (Lh > 0.05 && A.tipo !== 'T' && B.tipo !== 'T') for (let k = 0; k <= 40 && !ref; k++) {
        const u = Lh * k / 40, r = planoLocal(engine, obj, A.p.pos.x + hd.x * u, A.p.pos.z + hd.z * u);
        if (r) { const m = r.pend * (hd.x * r.g[0] + hd.z * r.g[1]); if (Math.abs(m) > 1e-4) ref = { s: u, y: r.y, m, hd, A0: A.p.pos, Lh }; }
      }
      refs[i] = ref;
    }
    // curvas das pontas nesses trechos: se a reta da escada só alcança o nível da curva dentro do braço dela, a curva sobe/desce o mínimo (projeção mínima de 4 cm)
    refs.forEach((ref, i) => {
      if (!ref) return; const A = info[i], B = info[(i + 1) % n], hd = ref.hd, armA = braco(A, hd), armB = braco(B, hd.clone().negate());
      if (Math.abs(armA.dir.y) > 0.02 || Math.abs(armB.dir.y) > 0.02) { refs[i] = null; return; }
      const ua = armA.len, ub = ref.Lh - armB.len, yl = (u) => ref.y + ref.m * (u - ref.s) + AM.yTop;
      const a0 = A.C.y, b0 = B.C.y, u1 = ref.s + (a0 - AM.yTop - ref.y) / ref.m, u2 = ref.s + (b0 - AM.yTop - ref.y) / ref.m;
      void yl; void u1; void u2; void ua; void ub;   // [131ª] sem deslocar as curvas das pontas (altura do poste = padrão)
    });
    // conexões: corpo (cilindros + esfera central) e colares roscados nas pontas
    info.forEach((f) => {
      if (f.tipo === 'curva') { curvaArredondada(T, g, mat, f); return; }
      if (f.tipo === 'Tcurvo' && c.chapaCurva) chapaCurva(T, g, mat, f);   /* [277ª] chapa de ligação opcional por dentro da curva */
      esfera(T, g, mat, f.C, AM.body / 2);
      f.arms.forEach((a) => {
        cilindro(T, g, mat, f.C, f.C.clone().addScaledVector(a.dir, a.len), AM.body, 16);
        cilindro(T, g, mat, f.C.clone().addScaledVector(a.dir, a.len - AM.collarL), f.C.clone().addScaledVector(a.dir, a.len), AM.collar, 18);
      });
    });
    // postes verticais (entram `entrada` m no piso REAL) — pulam os que já existem em outro objeto; T inclinado: dobra soldada do tubo da conexão para o poste
    info.forEach((f) => {
      if (f.p.vert >= 0 && omit.has(f.p.vert)) return;
      const S = f.C.clone().addScaledVector(f.stem, f.down), chao = pisoLocal(engine, obj, f.p.pos.x, f.p.pos.z, f.p.pos.y);
      haste(T, g, mat, new T.Vector3(f.p.pos.x, Math.min(chao, S.y - 0.05) - entrada, f.p.pos.z), new T.Vector3(f.p.pos.x, S.y, f.p.pos.z), AM.dPost, 16);
      if (f.tipo !== 'curva') cilindro(T, g, mat, f.C.clone().addScaledVector(f.stem, AM.armT), S, AM.dPost, 16);   // tubo rosqueado: 6 cm para fora da conexão, antes da dobra
      if (f.stem.y > -0.999) esfera(T, g, mat, new T.Vector3(f.p.pos.x, S.y, f.p.pos.z), AM.dPost / 2);
    });
    // tubos horizontais: cima (entre as pontas das conexões; SEMPRE sai reto da conexão, mesmo que pouco, e só então dobra soldado) e meio (soldado no eixo dos postes)
    const nSeg = fechado ? n : n - 1;
    for (let i = 0; i < nSeg; i++) {
      const A = info[i], B = info[(i + 1) % n], hd = hdir(T, A.p.pos, B.p.pos), armA = braco(A, hd), armB = braco(B, hd.clone().negate());
      const topA = A.C.clone().addScaledVector(armA.dir, armA.len), topB = B.C.clone().addScaledVector(armB.dir, armB.len), Ltop = topA.distanceTo(topB);
      // [115ª] tubo que sai reto da conexão; a PROJEÇÃO até a dobra soldada NÃO é fixa: é a distância em que a reta paralela às demais (a do lado inclinado) encontra a altura do lado horizontal
      // [137ª] projeção horizontal mínima (reta) saindo de cada conexão antes de o tubo inclinar: `projecaoMinCm` (0 = automática: 1 cm + o recuo da parede interna da dobra, que cresce com a inclinação
      // — evita o tubo inclinado atravessar o corpo/colar da conexão). O valor configurado vale como projeção mínima além da ponta da conexão.
      const LhAx = Math.hypot(B.p.pos.x - A.p.pos.x, B.p.pos.z - A.p.pos.z), dyP = B.C.y - A.C.y;
      const stubDe = (len) => { const man = Number.isFinite(+c.projecaoMinCm) ? +c.projecaoMinCm / 100 : 0; if (man > 0) return Math.max(0.005, man); const th = Math.atan2(Math.abs(dyP), Math.max(0.05, len)); return 0.01 + 0.05 * Math.tan(th / 2) + 0.01; };
      let stub = stubDe(Math.max(0.05, LhAx - armA.len - armB.len - 0.02));
      for (let it = 0; it < 6; it++) stub = stubDe(Math.max(0.05, LhAx - armA.len - armB.len - 2 * stub));
      const uBend = { A0: A.p.pos, hd, u1: armA.len + stub, u2: LhAx - armB.len - stub, d: 0, stub };
      const uniao = (a, da, b, db, esMeio) => {
        const hA = Math.abs(da.y) < 0.02, hB = Math.abs(db.y) < 0.02, Lh = Math.hypot(b.x - a.x, b.z - a.z);
        if (Math.abs(a.y - b.y) < 1e-3 && hA && hB) return [a, b];
        let X = null;
        if (hA && !hB) { const t = (b.y - a.y) / db.y; X = b.clone().addScaledVector(db, -t); }
        else if (hB && !hA) { const t = (b.y - a.y) / da.y; X = a.clone().addScaledVector(da, t); }
        else if (!hA && !hB && da.dot(db) > 0.999) return [a, b];
        if (X) { const pa = Math.hypot(X.x - a.x, X.z - a.z), pb = Math.hypot(X.x - b.x, X.z - b.z); if (pa + pb <= Lh * 1.001 + 0.01 && Math.abs(X.y - a.y) < 1e-3 + (hA ? 0 : 1e9) && pa >= 0 && pb >= 0 && Math.abs(pa + pb - Lh) < 0.02 + 0.02 * Lh) return [a, X, b]; }
        // [132ª] níveis diferentes (poste/cubo em andares distintos, sem reta de escada): os DOIS tubos dobram nas MESMAS posições horizontais — a projeção reta da conexão é só o
        // suficiente (4 cm além da ponta da conexão) e o trecho inclinado fica paralelo e alinhado, com a mesma distância vertical (43,3 cm livres) entre o tubo de cima e o do meio.
        if (hA && hB && uBend && uBend.u2 > uBend.u1 + 0.05) {
          const pt = (u, y) => new T.Vector3(uBend.A0.x + uBend.hd.x * u, y, uBend.A0.z + uBend.hd.z * u);
          const dd = esMeio ? uBend.d : 0;
          return [a, pt(uBend.u1 + dd, a.y), pt(uBend.u2 + dd, b.y), b];
        }
        const sp = Math.max(0.02, Lh * 0.25);   // sem referência de inclinação (nível ↔ nível com alturas diferentes): projeção proporcional ao vão, nunca um valor fixo
        return [a, a.clone().addScaledVector(da, sp), b.clone().addScaledVector(db, sp), b];
      };
      const porEscada = (a, b, off, esMeio) => {   // polilinha [a, dobra1, dobra2, b] com o miolo sobre a reta da escada; null se não couber
        const ref = refs[i]; if (!ref) return null;
        const u = (p) => (p.x - ref.A0.x) * ref.hd.x + (p.z - ref.A0.z) * ref.hd.z, ua2 = u(a), ub2 = u(b), ex = 0,   // [134ª] distância vertical constante entre os tubos
        u1 = ref.s + (a.y - off - ref.y + ex) / ref.m, u2 = ref.s + (b.y - off - ref.y + ex) / ref.m;   // [133ª] meio: deslocado na PERPENDICULAR
        const sMin = uBend.stub; if (!(u1 >= ua2 + sMin - 1e-3 && u2 <= ub2 - sMin + 1e-3 && u2 > u1)) return null;   // [137ª] a dobra só começa depois da projeção mínima
        const pt = (uu, y) => new T.Vector3(ref.A0.x + ref.hd.x * uu, y, ref.A0.z + ref.hd.z * uu);
        return [a, pt(u1, a.y), pt(u2, b.y), b];
      };
      // [138ª] DETECÇÃO: o traçado do tubo só vale se cada ponta sai ALINHADA ao braço da conexão (sem ponta/corte de esquadria para fora do colar), nenhum trecho é curto demais e nenhuma dobra é
      // fechada demais. Se não valer (limite de inclinação, vão curto, ajustes), tenta em ordem: reta da escada → dobras mínimas → projeções 2×, 3×, 4×, 6× → projeção proporcional ao vão → reta.
      const dirSeg = (p, q) => q.clone().sub(p).normalize();
      const valido = (vs, dA, dB) => {
        if (!vs || vs.length < 2) return false;
        for (let k = 0; k < vs.length; k++) if (!isFinite(vs[k].x + vs[k].y + vs[k].z)) return false;
        for (let k = 1; k < vs.length; k++) if (vs[k].distanceTo(vs[k - 1]) < 0.008) return false;
        if (dA && dirSeg(vs[0], vs[1]).dot(dA) < 0.9995) return false;
        if (dB && dirSeg(vs[vs.length - 1], vs[vs.length - 2]).dot(dB) < 0.9995) return false;
        for (let k = 1; k < vs.length - 1; k++) if (dirSeg(vs[k - 1], vs[k]).dot(dirSeg(vs[k], vs[k + 1])) < Math.cos(80 * Math.PI / 180)) return false;
        return true;
      };
      const tuboSeguro = (a, b, off, esMeio, dA, dB, diam, nome) => {
        const st0 = uBend.stub, u10 = uBend.u1, u20 = uBend.u2, lenL = Math.max(0.05, LhAx - armA.len - armB.len);
        const cands = [() => porEscada(a, b, off, esMeio), () => uniao(a, armA.dir, b, armB.dir, esMeio)];
        [2, 3, 4, 6].forEach((f) => cands.push(() => { uBend.u1 = armA.len + st0 * f; uBend.u2 = LhAx - armB.len - st0 * f; return uniao(a, armA.dir, b, armB.dir, esMeio); }));
        cands.push(() => { uBend.u1 = armA.len + lenL * 0.3; uBend.u2 = LhAx - armB.len - lenL * 0.3; return uniao(a, armA.dir, b, armB.dir, esMeio); });
        cands.push(() => [a, b]);
        let usado = null;
        for (const gen of cands) { let vs = null; try { vs = gen(); } catch (e) { vs = null; } if (valido(vs, dA, dB)) { usado = vs; break; } }
        uBend.u1 = u10; uBend.u2 = u20;
        if (!usado) { usado = [a, b]; if (window.console && console.warn) console.warn('[RailingModels] amarelo: nenhum traçado de tubo válido (trecho ' + i + '); usando reta entre as conexões'); }
        // [139ª] boca do tubo cortada no plano da FACE da conexão (normal = braço): se o tubo sai inclinado em relação ao braço, a boca perpendicular ao tubo deixaria um vão aberto
        return tubo(T, g, mat, usado, false, diam, nome, dA || undefined, dB || undefined);
      };
      if (Ltop > 0.01) tuboSeguro(topA, topB, AM.yTop + 0, false, armA.dir, armB.dir, AM.dTop, 'corrimao');
      // barras do meio (soldadas nos eixos dos postes; `barras` = quantidade, a 1ª na altura original e as demais subindo): mesma regra, paralelas ao corrimão
      const nBar = Math.max(0, Math.round(c.barras != null ? c.barras : 1)), passo = (AM.yTop - AM.yMid - 0.12) / Math.max(1, nBar);
      for (let kb = 0; kb < nBar; kb++) {
        const yb = AM.yMid + kb * passo, mA = new T.Vector3(A.p.pos.x, A.py + A.dy + yb, A.p.pos.z), mB = new T.Vector3(B.p.pos.x, B.py + B.dy + yb, B.p.pos.z);
        tuboSeguro(mA, mB, yb, true, null, null, AM.dMid, 'barra-intermediaria-' + (kb + 1));
      }
    }
    if (c.chapaSolda && engine && engine.mapData && window.CustomRailing && window.CustomRailing.postesMundo) placas(T, g, mat, P, obj, engine.mapData.objects || []);
  }

  /** [277ª] "O 'T curva' deve ter uma chapa de ligação opcional na parte de dentro da curva" (fotos da pasta 'corrimão'): chapa plana de 4 mm no
   *  plano dos dois braços da conexão (o do corrimão), preenchendo o canto de DENTRO entre eles — vai do corpo até 5 cm além das bocas (encostada nos tubos do corrimão)
   *  com a borda livre côncava (concordância), como a aba fundida das conexões das fotos. f = conexão (C = centro, arms = braços). */
  function chapaCurva(T, g, mat, f) {
    const br = f.arms.filter((q) => !q.stem); if (br.length < 2) return;
    const a1 = br[0].dir.clone().normalize(), a2 = br[1].dir.clone().normalize(), cosA = a1.dot(a2); if (cosA < -0.985 || cosA > 0.985) return;   /* reto (T normal) ou degenerado */
    const nrm = new T.Vector3().crossVectors(a1, a2).normalize(), u = a1.clone(), v = new T.Vector3().crossVectors(nrm, u).normalize();   /* base do plano dos braços */
    /* [281ª] "a chapa triangular do T curva vai só de borda a borda": antes saía do CENTRO da conexão e passava 5 cm das bocas (entrava nos
       braços e nos tubos). Agora vai da superfície de um braço à do outro: o canto Q é o encontro das retas tangentes aos braços (afastadas
       do eixo pelo raio do corpo), e as pontas E1/E2 terminam na boca de cada braço — sem passar dela. */
    const L = Math.min(br[0].len, br[1].len), ang = Math.acos(Math.max(-1, Math.min(1, cosA))), r = AM.body / 2 * 0.96, sa = Math.sin(ang), ca = Math.cos(ang);
    const Q = [r * (1 + ca) / sa, r], E1 = [L, r], E2 = [L * ca + r * sa, L * sa - r * ca];
    if (E1[0] - Q[0] < 0.01) return;   /* braço curto demais para caber chapa entre as bordas */
    const kC = 0.47, Cc = [Q[0] + ((E1[0] - Q[0]) + (E2[0] - Q[0])) * kC, Q[1] + ((E1[1] - Q[1]) + (E2[1] - Q[1])) * kC];   /* controle da borda livre côncava */
    const sh = new T.Shape(); sh.moveTo(Q[0], Q[1]); sh.lineTo(E1[0], E1[1]); sh.quadraticCurveTo(Cc[0], Cc[1], E2[0], E2[1]); sh.closePath();
    const esp = 0.004, geo = new T.ExtrudeGeometry(sh, { depth: esp, bevelEnabled: true, bevelThickness: 0.0008, bevelSize: 0.0008, bevelSegments: 2, curveSegments: 12 });
    geo.translate(0, 0, -esp / 2);
    const m = new T.Mesh(geo, mat); m.name = 'chapa-T-curvo';
    m.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(u, v, nrm)); m.position.copy(f.C); g.add(m);
  }
  /** Chapa de solda opcional entre postes de estruturas SEPARADAS (vão ≤ 15 cm): a 1/4 da distância entre o tubo de cima e o do meio, mais perto do de cima. */
  function placas(T, g, mat, P, obj, todos) {
    const ang = obj.angulo || 0, co = Math.cos(ang), si = Math.sin(ang), nivel = AM.yTop - AM.plateFrac * (AM.yTop - AM.yMid);
    const nObj = (window.CustomRailing.caminho(obj) || []).length;
    todos.forEach((o) => {
      if (!o || o.id === obj.id || o.tipo !== 'guarda-corpo') return;
      const cfg = window.CustomRailing.cfgDe(o); if (cfg.modelo !== 'amarelo') return;
      if (cfg.chapaSolda && String(o.id) < String(obj.id)) return;   // as duas com a opção ligada: só uma desenha a chapa
      window.CustomRailing.postesMundo(o).forEach((w) => {
        if (!(w[4] === 0 || w[4] === w[5] - 1)) return;   // só o poste de EXTREMIDADE da outra estrutura
        const dx = w[0] - obj.x, dz = w[1] - obj.y, lx = dx * co + dz * si, lz = -dx * si + dz * co;
        P.forEach((p) => {
          if (!(p.vert === 0 || p.vert === nObj - 1)) return;   // …e o de extremidade desta
          const dd = Math.hypot(lx - p.pos.x, lz - p.pos.z), gap = dd - AM.dPost;
          // [123ª] teste por ESFERA (distância 3D entre os eixos dos postes), não pela distância no plano ZX: postes sobrepostos em planta mas em andares/alturas diferentes não ganham chapa "no ar"
          const dy = ((obj.elevacao || 0) + p.pos.y) - (w[2] || 0), d3 = Math.hypot(dd, dy);
          if (gap < 0.002 || d3 - AM.dPost > AM.plateMax) return;
          const m = new T.Mesh(new T.BoxGeometry(gap, AM.plateW, AM.plateT), mat); m.name = 'chapa-solda';
          m.position.set((lx + p.pos.x) / 2, p.pos.y + nivel, (lz + p.pos.z) / 2); m.rotation.y = -Math.atan2(lz - p.pos.z, lx - p.pos.x); g.add(m);
        });
      });
    });
  }

  // ───────────────────────────── INOX ─────────────────────────────
  function inox(T, c, pts, fechado, mat, g, obj, engine) {
    const entrada = c.entradaPiso === false ? 0 : (Number.isFinite(+c.entradaPisoCm) ? +c.entradaPisoCm / 100 : 0.10), omit = new Set(c.semPostes || []);
    const Ht = Math.max(0.6, (obj && obj.altura) || 1.1), yTop = Ht - IX.dTop / 2, yBot = IX.prato + IX.gapPiso + IX.dBot / 2, ns = Math.max(0, Math.round(c.secundarios != null ? c.secundarios : 8));
    const P = distribuir(T, pts, (c.postesAuto === false ? 1e6 : Math.max(0.3, c.espacamentoPostes || 1.485)), fechado), n = P.length, lado = c.lado === -1 ? -1 : 1;
    ajustarAlturas(T, P, engine, obj, fechado, true);
    tubo(T, g, mat, P.map((p) => new T.Vector3(p.pos.x, p.pos.y + yTop, p.pos.z)), fechado, IX.dTop, 'corrimao');
    tubo(T, g, mat, P.map((p) => new T.Vector3(p.pos.x, p.pos.y + yBot, p.pos.z)), fechado, IX.dBot, 'barra-intermediaria-1');
    const nBarI = Math.max(0, Math.round(c.barras != null ? c.barras : 0));   // barras intermediárias extras entre o tubo de baixo e o de cima
    for (let kb = 0; kb < nBarI; kb++) { const yk = yBot + (yTop - yBot) * (kb + 1) / (nBarI + 1); tubo(T, g, mat, P.map((p) => new T.Vector3(p.pos.x, p.pos.y + yk, p.pos.z)), fechado, IX.dSec, 'barra-intermediaria-' + (kb + 2)); }
    // postes principais (+ prato virado para baixo no pé)
    P.forEach((p) => {
      if (p.vert >= 0 && omit.has(p.vert)) return;
      const chao = Math.min(pisoLocal(engine, obj, p.pos.x, p.pos.z, p.pos.y), p.pos.y + yTop - 0.1);   // piso REAL sob o poste (degrau/plataforma): prato rente a ele e `entrada` m para dentro
      haste(T, g, mat, new T.Vector3(p.pos.x, chao - entrada, p.pos.z), new T.Vector3(p.pos.x, p.pos.y + yTop, p.pos.z), IX.dMain, 16);
      if (c.prato !== false) { const m = new T.Mesh(new T.CylinderGeometry(0.085, 0.085, IX.prato, 28), mat); m.position.set(p.pos.x, chao + IX.prato / 2, p.pos.z); m.name = 'prato'; g.add(m); }
    });
    // balaústres secundários: `ns` entre cada par de postes principais
    const nSeg = fechado ? n : n - 1;
    for (let i = 0; i < nSeg; i++) for (let k = 1; k <= ns; k++) {
      const q = new T.Vector3().lerpVectors(P[i].pos, P[(i + 1) % n].pos, k / (ns + 1));
      haste(T, g, mat, new T.Vector3(q.x, q.y + yBot, q.z), new T.Vector3(q.x, q.y + yTop, q.z), IX.dSec, 10);
    }
    // corrimão secundário (2 tubos a 30 cm; vão de 30 cm sob o tubo de cima), afastado 7 cm da estrutura
    const D = IX.dMain / 2 + IX.railOffset + IX.dRail / 2, yU = yTop - IX.dTop / 2 - IX.railGap - IX.dRail / 2, yL = yU - IX.railSep, m = pts.length;
    const nrm = (a, b) => { const d = hdir(T, a, b); return new T.Vector3(d.z * lado, 0, -d.x * lado); };
    const nv = pts.map((p, i) => {
      const nA = (i > 0 || fechado) ? nrm(pts[(i - 1 + m) % m], p) : null, nB = (i < m - 1 || fechado) ? nrm(p, pts[(i + 1) % m]) : null;
      if (nA && nB) { const s = nA.clone().add(nB), f = Math.max(0.3, 1 + nA.dot(nB)); return s.multiplyScalar(D / f); }
      return (nA || nB).clone().multiplyScalar(D);
    });
    const nivel = (y) => pts.map((p, i) => new T.Vector3(p.x + nv[i].x, p.y + y, p.z + nv[i].z));
    if (fechado) { tubo(T, g, mat, nivel(yU), true, IX.dRail, 'corrimao-secundario'); tubo(T, g, mat, nivel(yL), true, IX.dRail, 'corrimao-secundario'); }
    else if (m >= 2) {
      // PONTAS: o corrimão duplo segue as extremidades (acompanhando rampa/escada), SE ENDIREITA no nível do piso da ponta (trecho horizontal) e só então faz o
      // semicírculo — de modo que a ponta do semicírculo fica IX.proj (30 cm) além da extremidade do corrimão.
      const hz = (a, b) => hdir(T, a, b), h0 = hz(pts[1], pts[0]), hN = hz(pts[m - 2], pts[m - 1]), R2 = IX.railSep / 2, reto = Math.max(0, IX.proj - R2);
      const U = nivel(yU), Lw = nivel(yL), cima = (v, h, k) => v.clone().addScaledVector(h, k);
      const extN = [cima(U[m - 1], hN, reto), cima(Lw[m - 1], hN, reto)], ext0 = [cima(U[0], h0, reto), cima(Lw[0], h0, reto)];
      const cN = extN[0].clone().add(extN[1]).multiplyScalar(0.5), c0 = ext0[0].clone().add(ext0[1]).multiplyScalar(0.5), arcN = [], arc0 = [];
      for (let t = 1; t < 12; t++) { const f = t / 12 * Math.PI; arcN.push(cN.clone().addScaledVector(hN, R2 * Math.sin(f)).add(new T.Vector3(0, R2 * Math.cos(f), 0))); arc0.push(c0.clone().addScaledVector(h0, R2 * Math.sin(f)).add(new T.Vector3(0, -R2 * Math.cos(f), 0))); }
      const sup = [ext0[0], ...U, extN[0]], inf = [ext0[1], ...Lw, extN[1]];
      if (reto < 1e-4) { sup.shift(); sup.pop(); inf.shift(); inf.pop(); }
      tubo(T, g, mat, sup.concat(arcN, inf.slice().reverse(), arc0), true, IX.dRail, 'corrimao-secundario');
      // hastes finas encurvadas (0,5 cm) ligando cada poste principal ao corrimão secundário
      P.forEach((p) => {
        const off = p.vert >= 0 ? nv[p.vert].clone() : nrm(pts[p.seg], pts[(p.seg + 1) % m]).multiplyScalar(D);
        [yU, yL].forEach((y) => {
          const A = new T.Vector3(p.pos.x, p.pos.y + y, p.pos.z), B = A.clone().add(off), M = A.clone().add(B).multiplyScalar(0.5); M.y += 0.03;
          const curva = new T.QuadraticBezierCurve3(A, M, B); g.add(new T.Mesh(new T.TubeGeometry(curva, 8, IX.dRod / 2, 6, false), mat));
        });
      });
    }
    return 0;
  }

  // ───────────────────────────── [223ª] INOX: POSTES + CORRIMÃO EM LAÇO ─────────────────────────────
  /** Só postes verticais e um corrimão que "vai e volta": tubo de cima no alto dos postes e tubo de baixo `separacaoCm` abaixo, ligados por um
   *  semicírculo em cada ponta, `projecaoCm` além do último poste. O laço passa pelos POSTES (com a altura já ajustada ao piso real sob cada
   *  um — degrau, plataforma), então acompanha qualquer descida/subida do trajeto; as pontas seguem a inclinação do último trecho. */
  function inoxCorrimao(T, c, pts, fechado, mat, g, obj, engine) {
    const entrada = c.entradaPiso === false ? 0 : (Number.isFinite(+c.entradaPisoCm) ? +c.entradaPisoCm / 100 : 0.10), omit = new Set(c.semPostes || []);
    const dR = Math.min(0.3, Math.max(0.01, +c.espessura || 0.05)), Ht = Math.max(0.4, (obj && obj.altura) || 0.92), yU = Ht - dR / 2;
    const sep = Math.max(0.08, Math.min(Ht - 0.15, (Number.isFinite(+c.separacaoCm) ? +c.separacaoCm : 22) / 100)), yL = yU - sep, R2 = sep / 2;
    const proj = Math.max(R2, (Number.isFinite(+c.projecaoCm) ? +c.projecaoCm : 30) / 100), reto = Math.max(0, proj - R2);
    const P = distribuir(T, pts, (c.postesAuto === false ? 1e6 : Math.max(0.3, c.espacamentoPostes || 1.485)), fechado), n = P.length;
    ajustarAlturas(T, P, engine, obj, fechado, true);
    /* postes (+ prato) até o tubo de cima */
    P.forEach((p) => {
      if (p.vert >= 0 && omit.has(p.vert)) return;
      const chao = Math.min(pisoLocal(engine, obj, p.pos.x, p.pos.z, p.pos.y), p.pos.y + yU - 0.1);
      haste(T, g, mat, new T.Vector3(p.pos.x, chao - entrada, p.pos.z), new T.Vector3(p.pos.x, p.pos.y + yU, p.pos.z), dR, 16);
      if (c.prato !== false) { const m = new T.Mesh(new T.CylinderGeometry(0.085, 0.085, IX.prato, 28), mat); m.position.set(p.pos.x, chao + IX.prato / 2, p.pos.z); m.name = 'prato'; g.add(m); }
    });
    const linha = (y) => P.map((p) => new T.Vector3(p.pos.x, p.pos.y + y, p.pos.z));
    if (fechado || n < 2) { tubo(T, g, mat, linha(yU), fechado, dR, 'corrimao'); tubo(T, g, mat, linha(yL), fechado, dR, 'corrimao-retorno'); return 0; }
    /* pontas: direção 3D do último trecho (segue rampa/escada) e semicírculo no plano vertical que contém essa direção */
    const ponta = (a, b) => { const d = new T.Vector3().subVectors(b, a); return d.lengthSq() < 1e-10 ? new T.Vector3(1, 0, 0) : d.normalize(); };
    const U = linha(yU), L = linha(yL);
    const dN = ponta(U[n - 2], U[n - 1]), d0 = ponta(U[1], U[0]);
    const perpV = (d) => { const h = new T.Vector3(d.x, 0, d.z); if (h.lengthSq() < 1e-10) h.set(1, 0, 0); h.normalize(); const lat = new T.Vector3(-h.z, 0, h.x); return new T.Vector3().crossVectors(lat, d).normalize(); };   /* "para cima" perpendicular ao trecho */
    const arco = (cU, cL, d) => {
      const centro = cU.clone().add(cL).multiplyScalar(0.5), cima = cU.clone().sub(centro), out = [];
      const r = cima.length() || R2, up = cima.clone().normalize();
      for (let t = 1; t < 14; t++) { const f = (t / 14) * Math.PI; out.push(centro.clone().addScaledVector(up, r * Math.cos(f)).addScaledVector(d, r * Math.sin(f))); }
      return out;
    };
    const eUN = U[n - 1].clone().addScaledVector(dN, reto), eLN = L[n - 1].clone().addScaledVector(dN, reto);
    const eU0 = U[0].clone().addScaledVector(d0, reto), eL0 = L[0].clone().addScaledVector(d0, reto);
    const arcN = arco(eUN, eLN, dN), arc0 = arco(eL0, eU0, d0);
    const sup = reto > 1e-4 ? [eU0, ...U, eUN] : U.slice(), inf = reto > 1e-4 ? [eL0, ...L, eLN] : L.slice();
    tubo(T, g, mat, sup.concat(arcN, inf.slice().reverse(), arc0), true, dR, 'corrimao-laco');
    return 0;
  }

  // ───────────────────────────── [271ª] CORRIMÃO FIXADO NA PAREDE ─────────────────────────────
  /** Pedido: "corrimão fixado na parede — outra opção de corrimão" (fotos: tubo de aço pintado de azul ~Ø 4,5 cm, preso na parede por
   *  suportes — chapa quadrada de ~8 × 8 cm com 4 parafusos e um braço de barra chata dobrado que segura o tubo por baixo; nas pontas o tubo
   *  faz uma curva de 90° e desce; na quina entre dois lances, o tubo faz a curva junto da quina da parede). Sem postes: o trajeto é o
   *  corrimão; a parede fica do lado `lado` (+1 = esquerda de quem vai do 1º ao último ponto) a `afastamentoCm` livres (NBR 9050: ≥ 4 cm). */
  function filete(T, vs, r) {   /* cantos arredondados (raio r) num polilinha 3D */
    if (vs.length < 3) return vs.slice(); const out = [vs[0].clone()];
    for (let i = 1; i < vs.length - 1; i++) {
      const A = vs[i - 1], B = vs[i], C = vs[i + 1], dA = new T.Vector3().subVectors(A, B), dC = new T.Vector3().subVectors(C, B), lA = dA.length(), lC = dC.length();
      if (lA < 1e-4 || lC < 1e-4) { out.push(B.clone()); continue; }
      dA.normalize(); dC.normalize(); const ang = Math.acos(Math.max(-1, Math.min(1, dA.dot(dC)))); if (ang > Math.PI - 0.03) { out.push(B.clone()); continue; }
      const t = Math.min(lA * 0.45, lC * 0.45, r / Math.tan(ang / 2)), P0 = B.clone().addScaledVector(dA, t), P2 = B.clone().addScaledVector(dC, t), cv = new T.QuadraticBezierCurve3(P0, B.clone(), P2);
      for (let k = 0; k <= 8; k++) out.push(cv.getPoint(k / 8));
    }
    out.push(vs[vs.length - 1].clone()); return out;
  }
  function parede(T, c, pts, fechado, mat, g, obj, engine) {
    const dR = Math.min(0.12, Math.max(0.02, +c.espessura || 0.045)), Ht = Math.max(0.4, (obj && obj.altura) || 0.92), yT = Ht - dR / 2;
    const lado = c.lado === -1 ? -1 : 1, afast = Math.max(0.02, (Number.isFinite(+c.afastamentoCm) ? +c.afastamentoCm : 4) / 100), pontas = c.pontas || 'baixo', pontaL = Math.max(0, (Number.isFinite(+c.pontaCm) ? +c.pontaCm : 10) / 100);
    const P = distribuir(T, pts, (c.postesAuto === false ? 1e6 : Math.max(0.3, c.espacamentoPostes || 1.2)), fechado), n = P.length; if (n < 2) return 0;
    ajustarAlturas(T, P, engine, obj, fechado, true);
    const latDe = (seg) => { const A = pts[seg], B = pts[(seg + 1) % pts.length], h = new T.Vector3(B.x - A.x, 0, B.z - A.z); if (h.lengthSq() < 1e-10) h.set(1, 0, 0); h.normalize(); return new T.Vector3(-h.z, 0, h.x).multiplyScalar(lado); };
    /* linha do tubo (só os vértices do trajeto + os pontos de fixação, já na altura do piso real) */
    const linha = P.map((p) => new T.Vector3(p.pos.x, p.pos.y + yT, p.pos.z));
    let vs = filete(T, linha, 0.09);
    /* pontas: curva de 90° para baixo (ou de volta para a parede) */
    const ponta = (a, b, fim) => {
      const d = new T.Vector3().subVectors(b, a); if (d.lengthSq() < 1e-10) return []; d.normalize();
      if (pontas === 'reta' || pontaL < 0.01) return [];
      const rr = Math.min(0.06, pontaL * 0.6), out = [];
      const dir2 = pontas === 'parede' ? latDe(fim ? P[n - 1].seg : P[0].seg).clone().normalize() : new T.Vector3(0, -1, 0);
      const L2 = pontas === 'parede' ? afast + dR / 2 : pontaL;
      for (let k = 1; k <= 6; k++) { const f = (k / 6) * Math.PI / 2; out.push(b.clone().addScaledVector(d, rr * Math.sin(f)).addScaledVector(dir2, rr * (1 - Math.cos(f)))); }
      out.push(b.clone().addScaledVector(d, rr).addScaledVector(dir2, Math.max(rr + 0.005, L2)));
      return out;
    };
    if (!fechado) { const ini = ponta(vs[1], vs[0], false), fim = ponta(vs[vs.length - 2], vs[vs.length - 1], true); vs = ini.reverse().concat(vs, fim); }
    tubo(T, g, mat, vs, fechado, dR, 'corrimao-parede');
    /* tampões nas pontas */
    if (!fechado) [vs[0], vs[vs.length - 1]].forEach((v) => esfera(T, g, mat, v, dR / 2 * 0.98));
    /* suportes: chapa quadrada 8 × 8 × 0,6 cm com 4 parafusos na parede + braço de barra chata (3 × 0,6 cm) dobrado que sobe até o tubo */
    const parafuso = new T.MeshStandardMaterial({ color: 0x2a2f36, metalness: 0.6, roughness: 0.4 });
    P.forEach((p, i) => {
      if (!fechado && (i === 0 || i === n - 1) && pontas !== 'parede' && n > 2 && p.vert >= 0 && (i === 0 || i === n - 1)) { /* nas pontas o suporte fica um pouco para dentro */ }
      const lat = p.vert > 0 && p.vert < pts.length - 1 ? latDe(p.seg).add(latDe(Math.min(pts.length - 2, p.seg + 1))).normalize() : latDe(p.seg);
      let base = new T.Vector3(p.pos.x, p.pos.y + yT, p.pos.z);
      if (!fechado && (i === 0 || i === n - 1)) { const j = i === 0 ? 1 : n - 2, q = P[j].pos, dd = new T.Vector3(q.x - p.pos.x, 0, q.z - p.pos.z); const L0 = dd.length(); if (L0 > 0.3) base.addScaledVector(dd.normalize(), 0.15).setY(p.pos.y + yT + (P[j].pos.y - p.pos.y) * 0.15 / L0); }
      const muro = base.clone().addScaledVector(lat, dR / 2 + afast), yC = base.y - 0.07, ang = Math.atan2(lat.x, lat.z);
      const chapa = new T.Mesh(new T.BoxGeometry(0.08, 0.08, 0.006), mat); chapa.position.set(muro.x - lat.x * 0.003, yC, muro.z - lat.z * 0.003); chapa.rotation.y = ang; g.add(chapa);
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { const pz = new T.Mesh(new T.CylinderGeometry(0.0045, 0.0045, 0.003, 8), parafuso); const lx = Math.cos(ang) * a * 0.028, lz = -Math.sin(ang) * a * 0.028; pz.position.set(chapa.position.x + lx - lat.x * 0.004, yC + b * 0.028, chapa.position.z + lz - lat.z * 0.004); pz.rotation.x = Math.PI / 2; pz.rotation.z = 0; pz.rotateOnWorldAxis(new T.Vector3(0, 1, 0), ang); g.add(pz); });
      /* braço: sai horizontal da chapa e sobe até a parte de baixo do tubo */
      const ombro = base.clone(); ombro.y = yC; const braco1 = muro.clone(); braco1.y = yC;
      const seg1 = new T.Mesh(new T.BoxGeometry(0.03, 0.006, Math.max(0.01, braco1.distanceTo(ombro))), mat); seg1.position.copy(braco1.clone().add(ombro).multiplyScalar(0.5)); seg1.rotation.y = ang; g.add(seg1);
      const hV = Math.max(0.01, base.y - dR / 2 - yC); const seg2 = new T.Mesh(new T.BoxGeometry(0.03, hV, 0.006), mat); seg2.position.set(base.x, yC + hV / 2, base.z); seg2.rotation.y = ang; g.add(seg2);
      const sela = new T.Mesh(new T.CylinderGeometry(dR * 0.55, dR * 0.55, 0.03, 12, 1, true, 0, Math.PI), mat); sela.position.set(base.x, base.y, base.z); sela.rotation.set(0, ang + Math.PI / 2, Math.PI / 2); g.add(sela);
    });
    return 0;
  }

  function build(THREE, engine, obj, c, pts, fechado) {
    const T = THREE, g = new T.Group(); g.name = 'RailingModel-' + c.modelo;
    const amar = c.modelo === 'amarelo';
    // [116ª] opções comuns dos 3 tipos: perfil, espessura, material (inox cromado × alumínio pintado com a cor do Preenchimento)
    QUAD = c.perfil === 'quadrado';
    const esp = Math.min(0.3, Math.max(0.01, +c.espessura || 0.06)), k = esp / 0.06;
    AM.dTop = esp; AM.dMid = esp * 0.7; AM.yTop = 0.80 + esp / 2; AM.yMid = 0.325 + AM.dMid / 2;
    IX.dTop = esp; IX.dBot = esp; IX.dSec = 0.042 * k;
    const pintado = c.material === 'aluminio', cor = /^#[0-9a-f]{6}$/i.test(obj.cor || '') ? parseInt(obj.cor.slice(1), 16) : (amar ? 0xf2c200 : c.modelo === 'parede' ? 0x1f74c4 : 0xe6e9ee);
    const mat = pintado ? new T.MeshStandardMaterial({ color: cor, metalness: 0.15, roughness: 0.5, side: T.DoubleSide })
      : new T.MeshStandardMaterial({ color: 0xe6e9ee, metalness: 1.0, roughness: 0.2, side: T.DoubleSide });
    if (pts.length >= 2) { if (amar) amarelo(T, c, pts, fechado, mat, g, engine, obj); else if (c.modelo === 'parede') parede(T, c, pts, fechado, mat, g, obj, engine); else if (c.modelo === 'inox_corrimao') inoxCorrimao(T, c, pts, fechado, mat, g, obj, engine); else inox(T, c, pts, fechado, mat, g, obj, engine); }
    return {
      group: g, material: mat,
      dispose() { const vistos = new Set(); g.traverse((o) => { if (o.geometry && !vistos.has(o.geometry)) { vistos.add(o.geometry); o.geometry.dispose(); } }); mat.dispose(); if (g.parent) g.parent.remove(g); },
    };
  }

  window.RailingModels = { build, AM, IX, distribuir, posicoesAjustadas, ajustarAlturas, parede, filete, manual, candidatosLocal, pisoLocal, resolverContinuidade };   /* [306ª] + manual/candidatos/continuidade */
})();
