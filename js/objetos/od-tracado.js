/* =====================================================================================================================
 * js/objetos/od-tracado.js — [230ª rodada, 12/10/2026] TRAÇADO LIVRE DE ESTRADAS E FERROVIAS (window.Tracado).
 *
 * Pedido: "tanto estradas quanto ferrovias devem poder fazer curvas (uma bézier), com snap de arco, quando se segura o shift. As curvas
 * devem ser não somente no plano ZX, mas também verticalmente (ao longo do eixo Y). Deve ser possível passar uma estrada/ferrovia por cima
 * de outras e outros objetos também. Pilares são colocados automaticamente (opcional)."
 *
 * DADOS (no próprio objeto, gravados com o mapa): obj.tracado = { pts: [[x, z, y, arco?], …], fechado, auto, pilares }
 *   • x, z em coordenadas LOCAIS do objeto (giram e andam junto com ele); y = altura do greide sobre o chão naquele ponto (m; negativo =
 *     abaixo do chão → túnel/trincheira);
 *   • arco = 1 → o trecho que CHEGA neste ponto é um ARCO DE CÍRCULO tangente ao trecho anterior (feito com Shift: ângulo central em
 *     múltiplos de 15° e raio em múltiplos de 5 m); sem arco → curva de Bézier cúbica com tangentes de Catmull-Rom (G1 contínua);
 *   • auto (padrão true) → sobe sozinha por cima de vias, ferrovias e objetos cruzados (gabarito 5,5 m sobre rodovia, 7,2 m sobre ferrovia
 *     eletrificada, objeto + 1 m), com rampas na declividade máxima (rodovia 6 %, ferrovia 3,5 %);
 *   • pilares (padrão true) → pilares automáticos onde o greide está acima do chão (vão de 30 m na rodovia, 25 m na ferrovia), desviando
 *     das vias/objetos que estão embaixo.
 * GREIDE (curva vertical): alturas dos pontos (e as chaves de subida automática) interpoladas por Hermite cúbico monotônico (Fritsch-Carlson)
 *   ao longo do comprimento — concordância suave, sem "passar do ponto" (curva vertical arredondada como a parábola de projeto).
 * FERRAMENTA 2D (TracadoDraw): no painel do objeto, "✏️ Desenhar traçado" — clique ponto a ponto; Shift = arco tangente com snap;
 *   PageUp/PageDown = altura do próximo ponto (±0,5 m; com Shift ±5 m); Backspace desfaz; Enter/duplo clique conclui; Esc cancela.
 *   "Editar pontos": arraste as alças; Alt+clique apaga; a altura do ponto selecionado muda com PageUp/PageDown.
 * PISO: Mapping.alturaDoPiso (quem anda) e ODPredio.pisoCarro (carros) passam a enxergar o tabuleiro das estradas/viadutos.
 *
 * [247ª rodada, 15/10/2026] "Torne mais robusto a construção de estradas e ferrovias" — o traçado ganhou:
 *   • TIPO DE TRECHO por ponto (5º elemento do ponto, opcional — mapas antigos continuam iguais): pts[i] = [x, z, y, arco, ext] com
 *     ext = { s: 'reto' | 'curvo', c1: [x, z], c2: [x, z], v: 'ponte' | 'subsolo' } descrevendo o trecho que CHEGA no ponto i:
 *       'reto'  → segmento de reta puro A→B;
 *       'curvo' → Bézier cúbica B(u) = (1−u)³A + 3(1−u)²u·C1 + 3(1−u)u²·C2 + u³B com as ALÇAS (pontos de controle) C1/C2 gravadas
 *                 (coordenadas locais do objeto; arrastáveis no 2D). Sem ext → a curva automática antiga (tangentes de Catmull-Rom).
 *   • MODIFICADORES VERTICAIS por trecho: v = 'ponte' ergue o greide até tracado.altPonte (padrão 7 m na rodovia, 8 m na ferrovia) com
 *     pilares automáticos até o chão/relevo; v = 'subsolo' afunda até −tracado.profSubsolo (padrão 9 m) → galeria/túnel fechado.
 *   • RELEVO: onde um 'terreno' (montanha/serra/colinas, js/objetos/od-terreno.js) passa mais de 1,5 m acima do greide, o trecho vira
 *     TÚNEL DE MONTANHA (amostra.tunel = true) — a construtora usa a tuneladora (js/objetos/od-tuneladora.js) para abri-lo.
 *   • SNAP ANGULAR (snapAngulo): direção a partir do ponto anterior travada em múltiplos de 15° contados do 0° (eixo +X).
 *   • OBRA (planta de planejamento): obj.obra = { plano, progresso, base, terra, tunel, concluida, fila, i, empresa } — o 2D e o 3D desenham
 *     a parte pronta, a terraplenagem e a base em andamento e o resto como GUIA TRACEJADA semitransparente (desenharBanda2D, guia3D);
 *     túneis aparecem anel a anel até obra.tunel (tunel3D).
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const cl = (v, a, b) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2;
  const GAB = { rodovia: 5.5, ferrovia: 7.2, objeto: 1.0 }, RAMPA = { estrada: 0.06, ferrovia: 0.035 }, VAO = { estrada: 30, ferrovia: 25 };
  /* [247ª] modificadores verticais e túnel de montanha */
  const ALT_PONTE = { estrada: 7, ferrovia: 8 }, PROF_SUBSOLO = 9, COBERTURA_TUNEL = 1.5;
  const TIPOS_TRACADO = () => ['estrada', 'ferrovia'];
  const ehTracado = (o) => !!(o && ((o.tipo === 'estrada') || (o.tipo === 'ferrovia' && (o.modelo === 'livre' || (window.ObjDet && ObjDet.modeloDe(o) === 'livre')))));
  const familia = (o) => (o.tipo === 'ferrovia' ? 'ferrovia' : 'estrada');

  /* ─────────────────────────── mundo ↔ local ─────────────────────────── */
  const paraMundo = (o, x, z) => { const a = o.angulo || 0, c = Math.cos(a), s = Math.sin(a); return { x: o.x + x * c - z * s, z: o.y + x * s + z * c }; };
  const paraLocal = (o, x, z) => { const a = o.angulo || 0, c = Math.cos(a), s = Math.sin(a), dx = x - o.x, dz = z - o.y; return { x: dx * c + dz * s, z: -dx * s + dz * c }; };

  /* ─────────────────────────── pontos ─────────────────────────── */
  function dados(o) {
    const t = o.tracado && typeof o.tracado === 'object' ? o.tracado : null;
    if (t && Array.isArray(t.pts) && t.pts.length >= 2) return t;
    const W = Math.max(20, +o.largura || 60);
    return { pts: [[-W / 2, 0, 0], [W / 2, 0, 0]], fechado: false, auto: true, pilares: true, _padrao: true };
  }
  /* [247ª] 5º elemento opcional (ext): tipo do trecho que chega no ponto, alças da Bézier e modificador vertical */
  const xz = (a) => (Array.isArray(a) && a.length >= 2 && Number.isFinite(+a[0]) && Number.isFinite(+a[1]) ? { x: +a[0], z: +a[1] } : null);
  const P = (p) => {
    const e = p[4] && typeof p[4] === 'object' ? p[4] : null;
    return { x: +p[0] || 0, z: +p[1] || 0, y: +p[2] || 0, arco: !!p[3], seg: e && (e.s === 'reto' || e.s === 'curvo') ? e.s : null, c1: e ? xz(e.c1) : null, c2: e ? xz(e.c2) : null, v: e && (e.v === 'ponte' || e.v === 'subsolo') ? e.v : null };
  };
  const r3 = (v) => +(+v || 0).toFixed(3);
  /** ext limpo (só o que tem valor) ou null. c1/c2 aceitam {x,z} ou [x,z]. */
  function limparExt(e) {
    if (!e) return null; const o = {}, arr = (c) => { const q = Array.isArray(c) ? xz(c) : (c && Number.isFinite(+c.x) ? { x: +c.x, z: +c.z } : null); return q ? [r3(q.x), r3(q.z)] : null; };
    if (e.s === 'reto' || e.s === 'curvo' || e.seg === 'reto' || e.seg === 'curvo') o.s = e.s || e.seg;
    if (o.s === 'curvo') { const a = arr(e.c1), b = arr(e.c2); if (a && b) { o.c1 = a; o.c2 = b; } }
    if (e.v === 'ponte' || e.v === 'subsolo') o.v = e.v;
    return Object.keys(o).length ? o : null;
  }
  /** Ponto gravável: [x, z, y] (+ [arco] + [ext] quando houver). */
  function serial(x, z, y, arco, ext) { const a = [r3(x), r3(z), r3(y)], e = limparExt(ext); if (arco || e) a.push(arco ? 1 : 0); if (e) a.push(e); return a; }
  /** ext de um ponto P() com as alças levadas por fn(x, z) → {x, z} (troca de sistema de coordenadas). */
  function extMap(p, fn) { if (!p.seg && !p.v) return null; const e = { s: p.seg, v: p.v }; if (p.c1 && p.c2) { e.c1 = fn(p.c1.x, p.c1.z); e.c2 = fn(p.c2.x, p.c2.z); } return e; }

  /* rotaciona (x,z) por a (sentido x→z, o mesmo de Math.atan2(z, x)) */
  const rot = (x, z, a) => ({ x: x * Math.cos(a) - z * Math.sin(a), z: x * Math.sin(a) + z * Math.cos(a) });
  const norm = (v) => { const l = Math.hypot(v.x, v.z) || 1; return { x: v.x / l, z: v.z / l }; };
  const cross = (a, b) => a.x * b.z - a.z * b.x, dot = (a, b) => a.x * b.x + a.z * b.z;

  /** Arco que sai de A com tangente t e chega em B: { c (centro), r, th (ângulo central com sinal), tFim }; null se for reto. */
  function arcoDe(A, t, B) {
    const c = { x: B.x - A.x, z: B.z - A.z }, L = Math.hypot(c.x, c.z); if (L < 1e-6) return null;
    const th = 2 * Math.atan2(cross(t, c), dot(t, c)); if (Math.abs(th) < 1e-4) return null;
    const r = L / (2 * Math.sin(th / 2)), n = { x: -t.z, z: t.x }, C = { x: A.x + n.x * r, z: A.z + n.z * r };
    return { C, r, th, tFim: rot(t.x, t.z, th), A };
  }
  /** Snap de arco (Shift): a partir de A com tangente t, o cursor M vira um ponto sobre um arco de ângulo central múltiplo de 15° e raio
   *  múltiplo de 5 m (mín. 10 m). Sem tangente (1º trecho): direção em múltiplos de 15° e comprimento inteiro. */
  function snapArco(A, t, M) {
    const c = { x: M.x - A.x, z: M.z - A.z }, L = Math.hypot(c.x, c.z); if (L < 0.5) return { x: M.x, z: M.z, arco: false };
    if (!t) { const a = Math.round(Math.atan2(c.z, c.x) / (Math.PI / 12)) * (Math.PI / 12), l = Math.max(1, Math.round(L)); return { x: A.x + Math.cos(a) * l, z: A.z + Math.sin(a) * l, arco: false }; }
    let th = 2 * Math.atan2(cross(t, c), dot(t, c)); const passo = Math.PI / 12; th = Math.round(th / passo) * passo;
    if (Math.abs(th) < 1e-6) { const l = Math.max(1, Math.round(dot(t, c))); return { x: A.x + t.x * l, z: A.z + t.z * l, arco: false }; }
    th = cl(th, -Math.PI * 1.5, Math.PI * 1.5);
    let R = L / (2 * Math.abs(Math.sin(th / 2))); R = Math.max(10, Math.round(R / 5) * 5);
    const corda = 2 * R * Math.abs(Math.sin(th / 2)), d = rot(t.x, t.z, th / 2);
    return { x: A.x + d.x * corda, z: A.z + d.z * corda, arco: true, raio: R, angulo: th };
  }
  /** [247ª] SNAP ANGULAR a partir do 0°: a direção A→M (ângulo θ = atan2(dz, dx), 0° = eixo +X) é travada no múltiplo de `passo` graus
   *  mais próximo, θs = round(θ / passo)·passo; o comprimento é a PROJEÇÃO do cursor nessa direção, L = |AM|·cos(θ − θs) (como o "polar
   *  tracking" dos CADs), arredondado a passoL metros quando passoL > 0. Devolve { x, z, ang (rad), graus (0…345), L }. */
  function snapAngulo(A, M, passo, passoL) {
    const dx = M.x - A.x, dz = M.z - A.z, L0 = Math.hypot(dx, dz); if (L0 < 1e-6) return { x: M.x, z: M.z, ang: 0, graus: 0, L: 0 };
    const pa = (passo || 15) * Math.PI / 180, th = Math.atan2(dz, dx), ths = Math.round(th / pa) * pa;
    let L = Math.max(0, L0 * Math.cos(th - ths)); if (passoL > 0) L = Math.max(passoL, Math.round(L / passoL) * passoL);
    const g = Math.round(((ths * 180 / Math.PI) % 360 + 360) % 360);
    return { x: A.x + Math.cos(ths) * L, z: A.z + Math.sin(ths) * L, ang: ths, graus: g % 360, L };
  }
  /** [247ª] Alças automáticas de uma Bézier cúbica que sai de A com a tangente t0 e chega em B: aproxima o ARCO DE CÍRCULO tangente a t0.
   *  φ = ângulo entre t0 e a corda AB; o arco tem ângulo central 2φ e raio R = |AB| / (2 sen φ); o comprimento da alça de uma cúbica que
   *  aproxima um arco de ângulo θ é h = (4/3)·tan(θ/4)·R → h = (4/3)·tan(φ/2)·|AB| / (2 sen φ) (→ |AB|/3 quando φ → 0). A tangente de
   *  chegada t1 é o reflexo de t0 na corda: t1 = 2(t0·u)u − t0. C1 = A + h·t0, C2 = B − h·t1. */
  function alcasAuto(A, B, t0) {
    const L = Math.hypot(B.x - A.x, B.z - A.z) || 1e-6, u = { x: (B.x - A.x) / L, z: (B.z - A.z) / L }, t = t0 ? norm(t0) : u;
    const k = cl(dot(t, u), -1, 1), phi = Math.acos(k), t1 = { x: 2 * k * u.x - t.x, z: 2 * k * u.z - t.z };
    const h = phi < 1e-4 ? L / 3 : Math.min(L * 1.2, (4 / 3) * Math.tan(Math.min(phi, 2.6) / 2) * L / (2 * Math.sin(Math.max(phi, 1e-4))));
    return { c1: { x: A.x + t.x * h, z: A.z + t.z * h }, c2: { x: B.x - t1.x * h, z: B.z - t1.z * h } };
  }

  /** Polilinha densa do traçado horizontal (local) + índices dos pontos de controle. */
  function horizontal(pts, fechado) {
    const n = pts.length, seq = fechado ? pts.concat([pts[0]]) : pts, m = seq.length;
    const catm = (i) => {   /* tangente de Catmull-Rom no ponto i da sequência */
      const a = i > 0 ? seq[i - 1] : (fechado ? seq[m - 2] : seq[i]), b = i < m - 1 ? seq[i + 1] : (fechado ? seq[1] : seq[i]);
      return norm({ x: b.x - a.x, z: b.z - a.z });
    };
    const raw = [], idx = [0]; let tSai = catm(0);
    for (let i = 0; i < m - 1; i++) {
      const A = seq[i], B = seq[i + 1], dAB = Math.hypot(B.x - A.x, B.z - A.z);
      /* [247ª] trecho RETO: segmento de reta puro */
      if (B.seg === 'reto' && dAB > 1e-6) {
        const nPas = Math.max(2, Math.ceil(dAB / 0.8));
        for (let k = raw.length ? 1 : 0; k <= nPas; k++) { const u = k / nPas; raw.push({ x: A.x + (B.x - A.x) * u, z: A.z + (B.z - A.z) * u }); }
        tSai = norm({ x: B.x - A.x, z: B.z - A.z }); idx.push(raw.length - 1); continue;
      }
      /* [247ª] trecho CURVO com alças gravadas: Bézier cúbica A, C1, C2, B */
      if (B.seg === 'curvo' && B.c1 && B.c2 && dAB > 1e-6) {
        const c1 = B.c1, c2 = B.c2, Lp = dAB + Math.hypot(c1.x - A.x, c1.z - A.z) + Math.hypot(c2.x - B.x, c2.z - B.z), nPas = Math.max(10, Math.ceil(Lp / 0.8));
        for (let k = raw.length ? 1 : 0; k <= nPas; k++) {
          const u = k / nPas, a = (1 - u) ** 3, b = 3 * (1 - u) ** 2 * u, c = 3 * (1 - u) * u * u, d = u ** 3;
          raw.push({ x: a * A.x + b * c1.x + c * c2.x + d * B.x, z: a * A.z + b * c1.z + c * c2.z + d * B.z });
        }
        const tf = { x: B.x - c2.x, z: B.z - c2.z }; tSai = Math.hypot(tf.x, tf.z) > 1e-6 ? norm(tf) : norm({ x: B.x - c1.x, z: B.z - c1.z }); idx.push(raw.length - 1); continue;
      }
      if (B.arco && i > 0) {
        const ar = arcoDe(A, tSai, B);
        if (ar) {
          const nPas = Math.max(4, Math.ceil(Math.abs(ar.th * ar.r) / 1.0)), v0 = { x: A.x - ar.C.x, z: A.z - ar.C.z };
          for (let k = raw.length ? 1 : 0; k <= nPas; k++) { const p = rot(v0.x, v0.z, ar.th * k / nPas); raw.push({ x: ar.C.x + p.x, z: ar.C.z + p.z }); }
          tSai = ar.tFim; idx.push(raw.length - 1); continue;
        }
      }
      /* [247ª] curva automática que desemboca num trecho reto/curvo: chega tangente a ele (continuidade G1) */
      const Nx = seq[i + 2], t1nx = Nx && Nx.seg === 'reto' ? norm({ x: Nx.x - B.x, z: Nx.z - B.z }) : (Nx && Nx.seg === 'curvo' && Nx.c1 ? norm({ x: Nx.c1.x - B.x, z: Nx.c1.z - B.z }) : null);
      const t0 = tSai, t1 = t1nx || ((i + 1 === m - 1 && !fechado) ? norm({ x: B.x - A.x, z: B.z - A.z }) : catm(i + 1)), h = dAB * 0.36;
      const c1 = { x: A.x + t0.x * h, z: A.z + t0.z * h }, c2 = { x: B.x - t1.x * h, z: B.z - t1.z * h }, nPas = Math.max(8, Math.ceil(dAB / 0.8));
      for (let k = raw.length ? 1 : 0; k <= nPas; k++) {
        const u = k / nPas, a = (1 - u) ** 3, b = 3 * (1 - u) ** 2 * u, c = 3 * (1 - u) * u * u, d = u ** 3;
        raw.push({ x: a * A.x + b * c1.x + c * c2.x + d * B.x, z: a * A.z + b * c1.z + c * c2.z + d * B.z });
      }
      tSai = t1; idx.push(raw.length - 1);
    }
    return { raw, idx };
  }
  /** Hermite monotônico (Fritsch-Carlson) para a curva vertical: chaves [[s, y], …] ordenadas. */
  function hermite(chaves) {
    const k = chaves.filter((c, i) => i === 0 || c[0] > chaves[i - 1][0] + 1e-6), n = k.length;
    if (n === 1) return () => k[0][1];
    const dx = [], dl = [], m = new Array(n).fill(0);
    for (let i = 0; i < n - 1; i++) { dx.push(k[i + 1][0] - k[i][0]); dl.push((k[i + 1][1] - k[i][1]) / dx[i]); }
    m[0] = dl[0]; m[n - 1] = dl[n - 2];
    for (let i = 1; i < n - 1; i++) m[i] = dl[i - 1] * dl[i] <= 0 ? 0 : (dl[i - 1] + dl[i]) / 2;
    for (let i = 0; i < n - 1; i++) { if (dl[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; } const a = m[i] / dl[i], b = m[i + 1] / dl[i], h = a * a + b * b; if (h > 9) { const t = 3 / Math.sqrt(h); m[i] = t * a * dl[i]; m[i + 1] = t * b * dl[i]; } }
    return (s) => {
      if (s <= k[0][0]) return k[0][1]; if (s >= k[n - 1][0]) return k[n - 1][1];
      let i = 0; while (i < n - 2 && s > k[i + 1][0]) i++;
      const h = dx[i], t = (s - k[i][0]) / h, t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * k[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * k[i + 1][1] + (t3 - t2) * h * m[i + 1];
    };
  }

  /* cache por assinatura (traçado + obstáculos): amostras do eixo com greide */
  const _cache = new WeakMap();
  const assin = (o) => JSON.stringify([dados(o), o.x, o.y, o.angulo, o.tipo, o.modelo]);
  /** Amostras uniformes do eixo (local): [{x, z, y, s, tx, tz, R}], L, fechado, base (greide sem a subida automática). */
  function amostrar(o, passo) {
    passo = passo || 1;
    const sg = assin(o) + '|' + sigObst(o) + '|' + sigTerreno(); let c = _cache.get(o); if (!c) { c = {}; _cache.set(o, c); }
    const cp = c[passo]; if (cp && cp.sg === sg) return cp.A;   /* [247ª] cache por passo (antes, passos diferentes se desalojavam a cada chamada) */
    const d = dados(o), pts = d.pts.map(P), fech = !!d.fechado && pts.length > 2;
    const { raw, idx } = horizontal(pts, fech);
    const cum = [0]; for (let i = 1; i < raw.length; i++) cum.push(cum[i - 1] + Math.hypot(raw[i].x - raw[i - 1].x, raw[i].z - raw[i - 1].z));
    const L = cum[cum.length - 1] || 1, nS = Math.max(2, Math.ceil(L / passo)), out = [];
    let j = 1;
    for (let k = 0; k <= nS; k++) {
      const s = L * k / nS; while (j < raw.length - 1 && cum[j] < s) j++;
      const f = cl((s - cum[j - 1]) / ((cum[j] - cum[j - 1]) || 1), 0, 1), a = raw[j - 1], b = raw[j];
      out.push({ x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, s });
    }
    for (let k = 0; k < out.length; k++) {   /* tangente e raio de curvatura */
      const a = out[Math.max(0, k - 1)], b = out[Math.min(out.length - 1, k + 1)], t = norm({ x: b.x - a.x, z: b.z - a.z }); out[k].tx = t.x; out[k].tz = t.z;
    }
    for (let k = 0; k < out.length; k++) {
      const a = out[Math.max(0, k - 3)], b = out[Math.min(out.length - 1, k + 3)], da = Math.atan2(b.tz, b.tx) - Math.atan2(a.tz, a.tx), dth = Math.abs(((da + Math.PI * 3) % TAU) - Math.PI), ds = Math.max(1e-3, b.s - a.s);
      out[k].R = dth < 1e-5 ? 1e6 : ds / dth;
    }
    /* greide: alturas dos pontos de controle (base) + subida automática sobre o que cruza */
    /* [247ª] modificadores verticais por trecho: o ponto que encosta num trecho 'ponte' sobe até a altura da ponte; num 'subsolo', desce
       até −profSubsolo (o trecho que chega tem prioridade). O trecho vizinho sem marcação vira a rampa de acesso (Hermite). */
    const seq = fech ? pts.concat([pts[0]]) : pts, mS = seq.length, fam = familia(o);
    const altP = Number.isFinite(+d.altPonte) && +d.altPonte > 1 ? +d.altPonte : ALT_PONTE[fam], profS = Number.isFinite(+d.profSubsolo) && +d.profSubsolo > 2 ? +d.profSubsolo : PROF_SUBSOLO;
    const marcaSeg = (k) => (k >= 1 && k < mS ? seq[k].v : null);   /* marcação do trecho que CHEGA no ponto k da sequência */
    const yEff = seq.map((q, j) => {
      const mi = j > 0 ? marcaSeg(j) : (fech ? marcaSeg(mS - 1) : null), mo = j < mS - 1 ? marcaSeg(j + 1) : (fech ? marcaSeg(1) : null), mk = mi || mo;
      return mk === 'ponte' ? Math.max(q.y, altP) : mk === 'subsolo' ? Math.min(q.y, -profS) : q.y;
    });
    const sCtrl = idx.map((i) => cum[i]), chavesBase = sCtrl.map((s, i) => [s, yEff[i]]);
    const base = hermite(chavesBase);
    let kSeg = 0;
    out.forEach((p) => { p.yBase = base(p.s); p.y = p.yBase; while (kSeg < sCtrl.length - 2 && p.s > sCtrl[kSeg + 1]) kSeg++; p.marca = marcaSeg(kSeg + 1) || null; });
    if (d.auto !== false) subirSobre(o, out, fam);
    /* [247ª] relevo: altura do terreno sob cada amostra; altura sobre o chão real (alt) e túnel (subsolo ou montanha acima do greide) */
    const temTer = terrenos().length > 0, el = +o.elevacao || 0;
    out.forEach((p) => {
      let h = 0; if (temTer) { const w = paraMundo(o, p.x, p.z); h = Math.max(0, terrenoEm(w.x, w.z) - el); }
      p.hTer = h; p.alt = p.y - h; p.tunel = p.y < -1.5 || (h - p.y > COBERTURA_TUNEL); p.tipoTunel = p.tunel ? (p.y < -1.5 ? 'subsolo' : 'montanha') : null;
    });
    const A = { pts: out, L, fechado: fech, ctrl: sCtrl, passo, tuneis: faixas(out, (p) => p.tunel, 6, 4), pontes: faixas(out, (p) => p.alt > 0.5, 4, 3) };
    c[passo] = { sg, A };
    return A;
  }
  /** [247ª] Faixas contínuas [{ s0, s1, tipo }] onde cond(p) vale; buracos menores que `junta` m são fechados e faixas menores que `min` m caem. */
  function faixas(pts, cond, junta, min) {
    const out = []; let cur = null;
    pts.forEach((p) => { if (cond(p)) { if (cur && p.s - cur.s1 <= (junta || 0) + 1e-6) cur.s1 = p.s; else { cur = { s0: p.s, s1: p.s, tipo: p.tipoTunel || null }; out.push(cur); } } });
    return out.filter((f) => f.s1 - f.s0 >= (min || 0));
  }

  /* ─────────────────────────── [247ª] relevo (terrenos do mapa) ─────────────────────────── */
  const _terFn = new Map(); let _ter = { t: -1e9, m: null, lista: [], sg: '' };
  /** Terrenos do mapa com a função de altura (ODTerreno.alturaFn, sem o recorte das vias), cacheados por 1 s. */
  function terrenos() {
    const m = mapa(); if (!m) return []; const agora = performance.now();
    if (_ter.m === m && agora - _ter.t < 1000) return _ter.lista;
    const OT = window.ODTerreno, OD = window.ObjDet, lista = [];
    if (OT && OT.alturaFn && OD && OD.REG && OD.REG.terreno) {
      const ts = window.Desempenho && Desempenho.porTipo ? Desempenho.porTipo(m, 'terreno') : (m.objects || []).filter((o) => o.tipo === 'terreno');
      ts.forEach((o) => {
        const mid = OD.modeloDe(o), mo = OD.REG.terreno.modelos[mid] || {}, W = +o.largura || mo.w || 200, D = +o.profundidade || mo.d || 200;
        const o2 = Object.assign({}, o, { terreno: Object.assign({ modelo: mid, altura: mo.h || 30 }, o.terreno || {}) }), sg = JSON.stringify([o.x, o.y, o.angulo, W, D, o2.terreno]);
        let f = _terFn.get(o.id); if (!f || f.sg !== sg) { try { f = { sg, h: OT.alturaFn(o2, W, D) }; _terFn.set(o.id, f); } catch (e) { return; } }
        lista.push({ o, W, D, h: f.h, sg: o.id + sg });
      });
    }
    _ter = { t: agora, m, lista, sg: lista.length ? String(hash(lista.map((x) => x.sg).join('|'))) : '' };
    return lista;
  }
  function sigTerreno() { terrenos(); return _ter.sg; }
  /** Altura do relevo (m) no ponto (x, z) do MUNDO — 0 fora dos terrenos. */
  function terrenoEm(x, z) {
    let best = 0; terrenos().forEach(({ o, W, D, h }) => { const l = paraLocal(o, x, z); if (Math.abs(l.x) > W / 2 || Math.abs(l.z) > D / 2) return; const v = h(l.x / W + 0.5, l.z / D + 0.5); if (v > best) best = v; });
    return best;
  }

  /* ─────────────────────────── obstáculos (o que passa por baixo) ─────────────────────────── */
  const mapa = () => (window.View3D && View3D._map) || (window.MapView && MapView._map) || null;
  const IGNORAR = /^(carro|onibus|pedestre|robo|ovelha|urso|piso|piso-custom|terreno|teto|teto-gesso|telha|cone|lixeira|poste|semaforo|arvore|hidrante|via-urbana|estacao-ferroviaria|texto3d|imagem|empresa-ferroviaria)$/;
  /* [378ª] "O objetivo é usar todos os itens do catálogo de objetos para testá-los e verificar se estão funcionando." — CAUSA do defeito que o projeto
     mostrou: tudo com 40 cm ou mais de altura contava como obstáculo a transpor. A calçada em frente de um prédio de peças subia 60 m (passava por cima
     do último andar), a do outro lado da rua subia 13 m por causa de um poste, e um cano enterrado levantava a via 1 m. O que fica na beira da rua,
     em cima dela ou enterrado, e as peças de prédio, não fazem a via virar viaduto. */
  const NAO_SOBE378 = /^(arvore|vegetacao|planta|grama|poste|semaforo|placa|ponto-onibus|lombada|tampa-|canteiro|banco|meio-fio|calcada|gradil|cancela|guarita|cone|totem|bandeira|hidrante|caminhao|motocicleta|trator|empilhadeira|maquina-obra|conteiner-lixo|animal|ave361|robo|formigueiro|marco-|transformador-poste|controle-portao|esgoto_|caixa_|rede_publica|ct-|hidraulica364|tubo-agua|vaga-|letreiro|barraca|mesa|cadeira)/;
  function obstaculos(o) {
    const m = mapa(); if (!m) return [];
    if (o.tipo === 'calcada' && dados(o).auto !== true) return [];   /* calçada acompanha o chão; só passa por cima se a opção for marcada nela */
    const out = [];
    (m.objects || []).forEach((q) => {
      if (q === o || q.id === o.id) return;
      if (q.tipo === 'via-urbana') { out.push({ q, tipo: 'via', topo: 0.16, gab: GAB.rodovia }); return; }
      if (ehTracado(q)) { out.push({ q, tipo: 'tracado', gab: familia(q) === 'ferrovia' ? GAB.ferrovia : GAB.rodovia }); return; }
      if (q.tipo === 'ferrovia') { out.push({ q, tipo: 'ferrovia-caixa', gab: GAB.ferrovia }); return; }
      if (q.edificioId || IGNORAR.test(q.tipo || '') || NAO_SOBE378.test(q.tipo || '')) return;
      const h = +q.altura || 0; if (h < 0.4 || h > 40) return; const topo378 = (+q.elevacao || 0) + h; if (topo378 < 0.2 || topo378 > 40) return;
      out.push({ q, tipo: 'objeto', topo: (+q.elevacao || 0) + h, gab: GAB.objeto });
    });
    return out;
  }
  /* [330ª] a assinatura dos obstáculos varre TODOS os objetos do mapa — era refeita a cada chamada (várias por quadro e por estrada; com
     milhares de objetos, ~6 ms por quadro só nisto, em qualquer zoom). Agora fica guardada por 0,3 s (e refeita na hora se o número de
     objetos muda): mover um obstáculo atualiza a estrada no máximo 0,3 s depois. */
  const _sigMemo = { t: 0, m: null, n: -1, v: new Map() };
  function sigObst(o) {
    const now = (window.performance && performance.now()) || Date.now(), m0 = mapa(), n0 = m0 && m0.objects ? m0.objects.length : -1;
    if (_sigMemo.m !== m0 || _sigMemo.n !== n0 || now - _sigMemo.t > 300) { _sigMemo.m = m0; _sigMemo.n = n0; _sigMemo.t = now; _sigMemo.v.clear(); }
    const k = o.id || o; if (_sigMemo.v.has(k)) return _sigMemo.v.get(k);
    const r = sigObst0(o); _sigMemo.v.set(k, r); return r;
  }
  function sigObst0(o) {
    const d = dados(o); if (d.auto === false) return '-';
    const m = mapa(); if (!m) return '0';
    let s = '';
    (m.objects || []).forEach((q) => { if (q === o || q.id === o.id) return; if (q.tipo === 'via-urbana' || q.tipo === 'ferrovia' || q.tipo === 'estrada' || (+q.altura || 0) >= 0.4) s += q.id + ':' + Math.round((+q.x || 0) * 10) + ':' + Math.round((+q.y || 0) * 10) + ':' + Math.round((q.angulo || 0) * 100) + ':' + (q.largura | 0) + ':' + (q.profundidade | 0) + (ehTracado(q) && q.id < o.id ? ':' + JSON.stringify(dados(q).pts).length : '') + ';'; });
    return s.length + ':' + hash(s);
  }
  function hash(s) { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; }
  const larguraDe = (o) => (window.Estradas && Estradas.larguraDe ? Estradas.larguraDe(o) : (o.tipo === 'ferrovia' ? 5 : 12));
  /** Altura exigida (greide mínimo) em cada amostra por causa do que está embaixo; depois rampas na declividade máxima. */
  function subirSobre(o, A, fam) {
    const obs0 = obstaculos(o); if (!obs0.length) return;
    const meia = larguraDe(o) / 2, req = new Array(A.length).fill(-Infinity);
    /* [372ª] "cidades com várias estradas (kilômetros)": abrir a cidade de teste (3 × 3 km, 22 avenidas) levava 40 s — para cada amostra da
       estrada (1 a cada 2 m) e cada OUTRA estrada, uma busca do ponto mais próximo (≈ 700 mil buscas). Fase larga, como nos motores de física:
       a caixa (no mundo) de cada obstáculo é calculada uma vez, e só se testa o obstáculo cuja caixa cruza a caixa desta estrada — e, dentro
       do laço, só as amostras que caem dentro da caixa dele. O resultado é o mesmo. */
    const W0 = A.map((p) => paraMundo(o, p.x, p.z)); let ox0 = Infinity, ox1 = -Infinity, oz0 = Infinity, oz1 = -Infinity; W0.forEach((w) => { if (w.x < ox0) ox0 = w.x; if (w.x > ox1) ox1 = w.x; if (w.z < oz0) oz0 = w.z; if (w.z > oz1) oz1 = w.z; });
    const caixa = (ob) => {
      const q = ob.q;
      if (ob.tipo === 'tracado') { const B = amostrar(q, 2); if (!B._bb372) { let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity; B.pts.forEach((p) => { const w = paraMundo(q, p.x, p.z); if (w.x < a) a = w.x; if (w.x > b) b = w.x; if (w.z < c) c = w.z; if (w.z > d) d = w.z; }); B._bb372 = [a, b, c, d]; } const m = larguraDe(q) / 2 + meia + 1; const k = B._bb372; return [k[0] - m, k[1] + m, k[2] - m, k[3] + m]; }
      const r = Math.hypot(+q.largura || 1, +q.profundidade || 1) / 2 + meia + 1, x = +q.x || 0, z = +q.y || 0; return [x - r, x + r, z - r, z + r];
    };
    const obs = []; obs0.forEach((ob) => { if (ob.tipo === 'tracado' && ehTracado(ob.q) && ob.q.id > o.id) return;   /* mesma regra de antes (quem foi criado depois passa por cima): sem pedir a amostragem dele aqui */
      const bb = caixa(ob); if (bb[1] < ox0 || bb[0] > ox1 || bb[3] < oz0 || bb[2] > oz1) return; ob.bb = bb; obs.push(ob); });
    if (!obs.length) return;
    A.forEach((p, i) => {
      const w = W0[i];
      obs.forEach((ob) => {
        const bb = ob.bb; if (w.x < bb[0] || w.x > bb[1] || w.z < bb[2] || w.z > bb[3]) return;
        const q = ob.q;
        if (ob.tipo === 'tracado') {
          if (ehTracado(q) && q.id > o.id) return;   /* entre dois traçados, quem foi criado depois passa por cima (sem dependência circular) */
          const r = maisProximoMundo(q, w.x, w.z); if (!r || r.d > meia + larguraDe(q) / 2) return;
          if (r.y > (p.yBase || 0) + 2) return;   /* ele já passa por cima de mim */
          req[i] = Math.max(req[i], r.yMundo - (+o.elevacao || 0) + ob.gab + (fam === 'ferrovia' ? 1.2 : 1.0)); return;
        }
        const l = paraLocal(q, w.x, w.z), W = (+q.largura || 1) / 2 + meia, D = (+q.profundidade || 1) / 2 + meia;
        if (Math.abs(l.x) > W || Math.abs(l.z) > D) return;
        const topo = ob.tipo === 'objeto' ? ob.topo : ob.tipo === 'via' ? 0.16 : 0.6;
        req[i] = Math.max(req[i], topo + ob.gab + (fam === 'ferrovia' ? 1.2 : 1.0));
      });
    });
    if (!req.some((v) => v > -Infinity)) return;
    /* [230ª] trabalha no ACRÉSCIMO sobre o greide de projeto (nunca abaixo dele): dilata o exigido pelo raio da concordância, faz as rampas
       (declividade máxima) e só então suaviza — assim a média móvel não cria degrau na borda do trecho exigido. */
    const g = RAMPA[fam] || 0.05, ds0 = Math.max(0.5, A[1].s - A[0].s), r = Math.max(1, Math.round(10 / ds0)), n = A.length;
    const ex = A.map((p, i) => (req[i] > -Infinity ? Math.max(0, req[i] - p.yBase) : 0)), dil = ex.slice();
    for (let i = 0; i < n; i++) { let m = 0; for (let k = -r; k <= r; k++) { const j = i + k; if (j >= 0 && j < n && ex[j] > m) m = ex[j]; } dil[i] = m; }
    for (let i = 1; i < n; i++) dil[i] = Math.max(dil[i], dil[i - 1] - g * (A[i].s - A[i - 1].s));
    for (let i = n - 2; i >= 0; i--) dil[i] = Math.max(dil[i], dil[i + 1] - g * (A[i + 1].s - A[i].s));
    const y2 = new Array(n);
    for (let i = 0; i < n; i++) { let s = 0, c = 0; for (let k = -r; k <= r; k++) { const j = cl(i + k, 0, n - 1); s += dil[j]; c++; } y2[i] = Math.max(A[i].yBase + s / c, req[i]); }
    A.forEach((p, i) => { p.y = y2[i]; });
  }

  /** Ponto do eixo mais próximo de (x, z) do MUNDO: { s, x, z, y (local), yMundo, lado (com sinal), d, i, p }. */
  /* [366ª] "FPS variando muito andando numa estrada de 2 km+ com curvas": o arquivo de passos mostra a lógica do quadro (View3D._update) com
     ~35 % do tempo — a altura do piso (pisar na estrada, o carro, a gravidade) chamava esta busca várias vezes por quadro, e ela percorria o
     traçado INTEIRO (24 km = 12 mil segmentos) a cada chamada. Agora há uma GRADE de células de 25 m com os segmentos de cada célula (feita uma
     vez por amostragem): a busca olha só as células em volta (até 50 m) e só varre tudo quando não acha nada perto (mesmo resultado). */
  const CEL366 = 25;
  function grade366(A) {
    if (A._g366) return A._g366; const pts = A.pts, M = new Map();
    for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], x0 = Math.floor(Math.min(a.x, b.x) / CEL366), x1 = Math.floor(Math.max(a.x, b.x) / CEL366), z0 = Math.floor(Math.min(a.z, b.z) / CEL366), z1 = Math.floor(Math.max(a.z, b.z) / CEL366);
      for (let gx = x0; gx <= x1; gx++) for (let gz = z0; gz <= z1; gz++) { const k = gx + ',' + gz; let L = M.get(k); if (!L) M.set(k, (L = [])); L.push(i); } }
    return (A._g366 = M);
  }
  function maisProximoMundo(o, x, z) {
    const A = amostrar(o, 2), l = paraLocal(o, x, z); let best = null;
    const pts = A.pts;
    const testa = (i) => { const a = pts[i], b = pts[i + 1], dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz || 1e-9, t = cl(((l.x - a.x) * dx + (l.z - a.z) * dz) / l2, 0, 1);
      const px = a.x + dx * t, pz = a.z + dz * t, d = Math.hypot(l.x - px, l.z - pz); if (!best || d < best.d) best = { i, t, d, px, pz, a, b }; };
    if (pts.length > 200) {
      const G = grade366(A), cx = Math.floor(l.x / CEL366), cz = Math.floor(l.z / CEL366), vistos = new Set();
      for (let r = 0; r <= 2 && !(best && best.d <= r * CEL366); r++) {
        for (let gx = cx - r; gx <= cx + r; gx++) for (let gz = cz - r; gz <= cz + r; gz++) { if (Math.max(Math.abs(gx - cx), Math.abs(gz - cz)) !== r) continue; const L = G.get(gx + ',' + gz); if (L) L.forEach((i) => { if (!vistos.has(i)) { vistos.add(i); testa(i); } }); }
      }
      if (!best || best.d > 2 * CEL366) { best = null; for (let i = 0; i < pts.length - 1; i++) testa(i); }
    } else for (let i = 0; i < pts.length - 1; i++) testa(i);
    if (!best) return null;
    const { a, b, t } = best, y = a.y + (b.y - a.y) * t, tx = a.tx + (b.tx - a.tx) * t, tz = a.tz + (b.tz - a.tz) * t, lado = (l.x - best.px) * (-tz) + (l.z - best.pz) * tx;
    return { s: a.s + (b.s - a.s) * t, x: best.px, z: best.pz, y, yMundo: y + (+o.elevacao || 0), lado, d: best.d, i: best.i, tx, tz, rampa: (b.y - a.y) / Math.max(1e-3, b.s - a.s) };
  }
  /** Ponto (local) a uma distância s do início. */
  function noS(A, s) {
    const pts = A.pts, L = A.L; s = A.fechado ? ((s % L) + L) % L : cl(s, 0, L);
    const f = s / L * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f)), u = f - i, a = pts[i], b = pts[i + 1];
    const hT = (a.hTer || 0) + ((b.hTer || 0) - (a.hTer || 0)) * u, y = a.y + (b.y - a.y) * u;
    return { x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u, y, tx: a.tx + (b.tx - a.tx) * u, tz: a.tz + (b.tz - a.tz) * u, R: Math.min(a.R, b.R), s, rampa: (b.y - a.y) / Math.max(1e-3, b.s - a.s), hTer: hT, alt: y - hT, tunel: u < 0.5 ? !!a.tunel : !!b.tunel };   /* [247ª] relevo */
  }
  /** Curva 3D do Three (para a ferrovia: getPointAt/getTangentAt por comprimento de arco). */
  function curva3(T, o) {
    const A = amostrar(o, 2), vs = A.pts.map((p) => new T.Vector3(p.x, p.y, p.z));
    if (A.fechado && vs.length > 2 && vs[0].distanceTo(vs[vs.length - 1]) < 0.5) vs.pop();
    const c = new T.CatmullRomCurve3(vs, A.fechado, 'centripetal'); c.arcLengthDivisions = Math.max(500, vs.length * 3); c.updateArcLengths();
    return { curva: c, fechada: A.fechado, L: c.getLength(), A };
  }

  /* ─────────────────────────── pilares ─────────────────────────── */
  /** Posições dos pilares (local): [{ x, z, s, yTopo, tx, tz }]. Vão nominal (30/25 m); desvia ±12 m do que está embaixo. */
  /* [330ª] os pilares eram recalculados a cada quadro do 2D (cada candidato testado contra TODOS os objetos do mapa): agora ficam guardados
     pela mesma assinatura do eixo (traçado + obstáculos + terreno) */
  const _pilCache = new WeakMap();
  function pilares(o, opc) {
    const sgP = assin(o) + '|' + sigObst(o) + '|' + sigTerreno() + '|' + (opc ? JSON.stringify(opc) : ''), cP = _pilCache.get(o);
    if (cP && cP.sg === sgP) return cP.v;
    const v = pilares0(o, opc); _pilCache.set(o, { sg: sgP, v }); return v;
  }
  function pilares0(o, opc) {
    const d = dados(o); if (d.pilares === false) return [];
    const fam = familia(o), A = amostrar(o, 1), vao = (opc && opc.vao) || VAO[fam], esp = (opc && opc.esp) || 1.4, out = [];
    const obs = obstaculos(o), livre = (p) => {
      const w = paraMundo(o, p.x, p.z);
      return !obs.some((ob) => {
        const q = ob.q;
        if (ob.tipo === 'tracado') { const r = maisProximoMundo(q, w.x, w.z); return r && r.d < larguraDe(q) / 2 + 1.2 && r.yMundo < (+o.elevacao || 0) + p.y - 2; }
        const l = paraLocal(q, w.x, w.z); return Math.abs(l.x) < (+q.largura || 1) / 2 + 1.2 && Math.abs(l.z) < (+q.profundidade || 1) / 2 + 1.2;
      });
    };
    for (let s = vao / 2; s < A.L - 2; s += vao) {
      let ok = null;
      for (const ds of [0, 3, -3, 6, -6, 9, -9, 12, -12]) { const p = noS(A, s + ds); if (p.alt - esp > 0.6 && !p.tunel && livre(p)) { ok = p; break; } }   /* [247ª] altura sobre o relevo (pilar nasce no chão do terreno) */
      if (ok) out.push({ x: ok.x, z: ok.z, s: ok.s, yTopo: ok.y - esp, yBase: Math.max(0, ok.hTer || 0), tx: ok.tx, tz: ok.tz });
    }
    return out;
  }

  /* ─────────────────────────── geometria varrida ─────────────────────────── */
  /** Faixa varrendo um PERFIL [[lado, altura], …] ao longo das amostras (sem Frenet). uvU = metros por repetição ao longo. */
  /* [366ª] SIMPLIFICAÇÃO dos pontos para a malha: o traçado é amostrado a cada 1 m (24 km = 24 mil pontos × as faixas da seção ≈ 500 mil
     triângulos no arquivo de passos). Nos trechos retos (ou de curva suave) a malha não precisa de tanto: fica um ponto só quando a linha reta até
     ele se afasta mais de 2 cm (planta) ou 1 cm (altura) de algum ponto do meio, ou a cada 40 m no máximo. As curvas continuam com todos os pontos
     que precisam. Cache pelo próprio array (as várias partes da mesma estrada usam o mesmo). */
  const _simp366 = new WeakMap();
  function simplificar(pts, tol, maxS) {
    if (!pts || pts.length < 4) return pts; const c = _simp366.get(pts); if (c) return c;
    tol = tol || 0.02; maxS = maxS || 40; const out = [pts[0]]; let k = 0;
    const cabe = (k, j) => { const a = pts[k], b = pts[j], dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz || 1e-12, dy = b.y - a.y;
      for (let i = k + 1; i < j; i++) { const p = pts[i], t = ((p.x - a.x) * dx + (p.z - a.z) * dz) / L2, ex = a.x + dx * t - p.x, ez = a.z + dz * t - p.z; if (ex * ex + ez * ez > tol * tol || Math.abs(a.y + dy * t - p.y) > tol * 0.5) return false; if (Math.abs(a.tx * p.tz - a.tz * p.tx) > 0.0087 && i === j - 1) return false; }
      return true; };
    for (let j = 2; j < pts.length; j++) { if (pts[j].s - pts[k].s > maxS || !cabe(k, j)) { out.push(pts[j - 1]); k = j - 1; } }
    out.push(pts[pts.length - 1]); _simp366.set(pts, out); return out;
  }
  function varrer(T, pts, perfil, opc) {
    opc = opc || {}; if (opc.simplificar !== false && window.__semSimp366 !== true) pts = simplificar(pts);
    const pos = [], idx = [], uv = [], m = perfil.length, fechadoPerfil = !!opc.fechadoPerfil, uvU = opc.uvU || 8;
    /* [366ª] "z-fighting nas curvas": numa curva fechada (raio menor que a distância da borda ao eixo) a borda de DENTRO andava para trás —
       a faixa dobrava sobre si mesma e os triângulos sobrepostos na mesma altura piscavam. Agora o ponto da borda que andaria para trás fica
       parado no anterior (a borda de dentro "encolhe" na curva, como no mundo real), sem dobra. */
    const ult = new Array(m).fill(null);
    pts.forEach((p) => { const nx = -p.tz, nz = p.tx; perfil.forEach(([lo, h], k) => { let x = p.x + nx * lo, z = p.z + nz * lo; const u = ult[k]; if (u && Math.abs(lo) > 0.5 && (x - u[0]) * p.tx + (z - u[1]) * p.tz < 0.001) { x = u[0]; z = u[1]; } ult[k] = [x, z]; pos.push(x, p.y + h, z); }); });
    const lar = perfil.map((q, k) => k / Math.max(1, m - 1));
    pts.forEach((p) => lar.forEach((v) => uv.push(p.s / uvU, v)));
    const arestas = fechadoPerfil ? m : m - 1;
    for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < arestas; k++) { const a = i * m + k, b = i * m + (k + 1) % m, c = (i + 1) * m + k, d = (i + 1) * m + (k + 1) % m; idx.push(a, c, b, b, c, d); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  }
  /** Trechos contínuos onde cond(p) vale (para tabuleiro elevado, túnel…). */
  function trechos(pts, cond) { const out = []; let cur = null; pts.forEach((p) => { if (cond(p)) { if (!cur) { cur = []; out.push(cur); } cur.push(p); } else cur = null; }); return out.filter((t) => t.length > 1); }

  /* ─────────────────────────── [247ª] obra (planta de planejamento) ─────────────────────────── */
  /** Estado da obra de um traçado em PLANTA DE PLANEJAMENTO (null = já construído): metros prontos de cada frente.
   *  estrada: terra (terraplenagem/pontes) ≥ base (sub-base compactada) ≥ asf (asfalto = obra.progresso); ferrovia: asf = trilho assentado.
   *  tunel = até onde a tuneladora já escavou e revestiu (s absoluto ao longo do traçado). */
  function obraDe(o, L) {
    const ob = o && o.obra; if (!ob || ob.concluida) return null; L = L == null ? amostrar(o, 2).L : L;
    const asf = cl(+ob.progresso || 0, 0, L), base = Math.max(asf, cl(+ob.base || 0, 0, L)), terra = Math.max(base, cl(+ob.terra || 0, 0, L));
    return { asf, base, terra: o.tipo === 'ferrovia' ? asf : terra, tunel: cl(+ob.tunel || 0, 0, L), L, plano: !!ob.plano, pct: L > 0 ? (o.tipo === 'ferrovia' ? asf : (asf + base + terra) / 3) / L : 0 };
  }
  /** Material compartilhado (por motor) para guias e túneis. */
  function matCache(c, k, criar) { const E = c.engine || {}, C = E._odMats = E._odMats || new Map(); if (!C.has(k)) { const m = criar(); m.userData = Object.assign({}, m.userData, { odCompartilhado: true }); C.set(k, m); } return C.get(k); }
  /** GUIA TRACEJADA 3D da planta de planejamento a partir de s = sDe: eixo e bordas tracejados semitransparentes, faixa de domínio quase
   *  transparente e piquetes de topografia a cada 20 m (laranja). meia = meia largura da via. */
  function guia3D(P, c, o, sDe, meia, A) {
    const T = c.T, K = c.K; A = A || amostrar(o, 1); const resto = A.pts.filter((p) => p.s >= sDe - 0.5); if (resto.length < 2) return;
    const gAm = K.wf ? K.plastico() : matCache(c, 'tracado_guia', () => new T.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.62, depthWrite: false }));
    const gFx = K.wf ? K.plastico() : matCache(c, 'tracado_faixa', () => new T.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.13, depthWrite: false, side: T.DoubleSide }));
    const pique = K.pintado(0xf97316);
    const dy = (p) => (p.y < 0 || p.tunel ? Math.max(0, p.hTer || 0) : Math.max(p.y, p.hTer || 0)) + 0.08;   /* abaixo do chão/dentro do morro: a guia corre na superfície */
    const sobe = (lst) => lst.map((p) => Object.assign({}, p, { y: dy(p) }));
    P.add(varrer(T, sobe(resto), [[meia, 0], [-meia, 0]], {}), gFx, 0, 0, 0);
    for (let s0 = Math.ceil(sDe / 6) * 6; s0 < A.L; s0 += 6) {   /* traços de 3 m a cada 6 m */
      const tr = sobe(A.pts.filter((p) => p.s >= s0 && p.s <= s0 + 3)); if (tr.length < 2) continue;
      [[0.3, 0.02], [meia, 0.02], [-meia + 0.3, 0.02]].forEach(([lo, h]) => P.add(varrer(T, tr, [[lo, h], [lo - 0.3, h]], {}), gAm, 0, 0, 0));
    }
    for (let s = Math.ceil(sDe / 20) * 20; s <= A.L; s += 20) { const p = noS(A, s), y0 = Math.max(0, p.hTer || 0); [-1, 1].forEach((sg) => P.caixa(0.08, 1.0, 0.08, p.x - p.tz * sg * (meia + 0.6), y0 + 0.5, p.z + p.tx * sg * (meia + 0.6), pique)); }
  }
  /** TÚNEL (montanha ou subsolo) escavado pela tuneladora: seção CIRCULAR de raio R = √(meia² + c²) com o centro c metros acima da pista
   *  (a pista é uma corda do círculo de meia largura `meia`), revestida por ANÉIS de concreto (aduelas) — juntas a cada 1,5 m —, luminárias
   *  no topo e pórticos nas bocas. opc = { meia, c (padrão 2 m), ate (s até onde a tuneladora já revestiu; padrão = tudo), A }. */
  function raioTunel(meia, c) { return Math.hypot(meia, c == null ? 2 : c); }
  function tunel3D(P, c, o, opc) {
    const T = c.T, K = c.K, A = (opc && opc.A) || amostrar(o, 1), meia = opc.meia, cc = opc.c == null ? 2 : opc.c, R = raioTunel(meia, cc), ate = opc.ate == null ? Infinity : opc.ate;
    const ds = (cor) => (K.wf ? K.plastico() : matCache(c, 'tracado_tun_' + cor, () => new T.MeshStandardMaterial({ color: cor, roughness: 0.85, metalness: 0.02, side: T.DoubleSide })));
    const conc = ds(0xa8a9a6), junta = ds(0x6f7174), port = K.pintado(0x8f9396);
    const th0 = Math.asin(cl((-0.35 - cc) / R, -1, 1));
    const arco = (r) => { const out = []; for (let k = 0; k <= 20; k++) { const a = th0 + (Math.PI - 2 * th0) * k / 20; out.push([Math.cos(a) * r, cc + Math.sin(a) * r]); } return out; };
    (A.tuneis || []).forEach((f) => {
      const s1 = Math.min(f.s1, ate); if (s1 <= f.s0 + 0.5) return;
      const tr = A.pts.filter((p) => p.s >= f.s0 - 0.01 && p.s <= s1 + 0.01); if (tr.length < 2) return;
      P.add(varrer(T, tr, arco(R), { uvU: 6 }), conc, 0, 0, 0);
      const passo = f.s1 - f.s0 > 400 ? 3 : 1.5;
      for (let s = f.s0 + passo; s < s1 - 0.2; s += passo) { const p0 = noS(A, s), p1 = noS(A, s + 0.22); P.add(varrer(T, [p0, p1], arco(R - 0.12), {}), junta, 0, 0, 0); }
      const luz = K.emissor ? K.emissor(0xffe9b0, 1.3) : conc;
      for (let s = f.s0 + 6; s < s1; s += 12) { const p = noS(A, s); P.caixa(1.2, 0.08, 0.25, p.x, p.y + cc + R - 0.45, p.z, luz, { ry: Math.atan2(-p.tz, p.tx) }); }
      const boca = (p, ladoFim) => { const ry = Math.atan2(-p.tz, p.tx), sg = ladoFim ? 1 : -1, x = p.x + p.tx * sg * 0.5, z = p.z + p.tz * sg * 0.5, topo = cc + R; P.caixa(1.0, 2.4, 2 * R + 3, x, p.y + topo + 0.9, z, port, { ry }); [-1, 1].forEach((k) => P.caixa(1.0, topo + 0.3, 1.6, x - p.tz * k * (R + 0.8), p.y + (topo + 0.3) / 2 - 0.3, z + p.tx * k * (R + 0.8), port, { ry })); };
      boca(tr[0], false); if (s1 >= f.s1 - 0.01) boca(tr[tr.length - 1], true);
    });
  }

  /* ─────────────────────────── piso (quem anda e carros) ─────────────────────────── */
  function tabuleiros() { const m = mapa(); return m ? (m.objects || []).filter(ehTracado) : []; }
  /** Altura do tabuleiro (mundo) sob (x, z), se houver; considera só tabuleiros dentro de [lim − 3, lim + 0,6] quando lim é dado. */
  function pisoEm(x, z, lim) {
    let y = null;
    tabuleiros().forEach((o) => {
      const r = maisProximoMundo(o, x, z); if (!r) return; const meia = larguraDe(o) / 2;
      if (r.d > meia) return;
      const yt = r.yMundo + (o.tipo === 'ferrovia' ? 0.38 : 0.02);
      if (yt < 0.3 && o.tipo !== 'ferrovia') return;   /* no chão: o chão já resolve */
      if (lim != null && yt > lim + 0.6) return;   /* acima do alcance (passa por baixo do viaduto) */
      if (y == null || yt > y) y = yt;
    });
    return y;
  }
  function ganchos() {
    const M = window.Mapping;
    if (M && M.alturaDoPiso && !M._tracadoPiso) {
      M._tracadoPiso = true; const orig = M.alturaDoPiso;
      M.alturaDoPiso = function (map, x, z, opc) {
        const o2 = Object.assign({}, opc || {}, { ignorarTipos: ((opc && opc.ignorarTipos) || []).concat(['estrada']) });
        const r = orig.call(this, map, x, z, o2);
        const n0 = (map && map.objects || []).length; let TT = M._trCache; if (!TT || TT.m !== map || TT.n !== n0 || performance.now() - TT.t > 2000) TT = M._trCache = { m: map, n: n0, t: performance.now(), tem: !!(map && (map.objects || []).some(ehTracado)) };   /* [241ª] some() nos 23 mil objetos a cada consulta de chão */
        if (!TT.tem) return r;
        const lim = opc && opc.limite, y = pisoEm(x, z, lim); if (y == null) return r;
        return lim == null || y <= lim + 0.6 ? Math.max(r || 0, y) : r;
      };
    }
    const PR = window.ODPredio;
    if (PR && PR.pisoCarro && !PR._tracadoCarro) {
      PR._tracadoCarro = true; const o0 = PR.pisoCarro;
      PR.pisoCarro = function (x, z, elev, ang, L) {
        const r = o0.apply(this, arguments); if (r) return r;
        const m = mapa(); if (!m || !(m.objects || []).some((o) => o.tipo === 'estrada')) return r;
        let best = null;
        (m.objects || []).filter((o) => o.tipo === 'estrada').forEach((o) => {
          const q = maisProximoMundo(o, x, z); if (!q || q.d > larguraDe(o) / 2) return; const yt = q.yMundo + 0.02;
          if (Math.abs(yt - (elev || 0)) > 1.4) return;
          const hx = Math.cos(ang || 0), hz = Math.sin(ang || 0), a = o.angulo || 0, tx = q.tx * Math.cos(a) - q.tz * Math.sin(a), tz = q.tx * Math.sin(a) + q.tz * Math.cos(a), sent = hx * tx + hz * tz >= 0 ? 1 : -1;
          if (!best || yt > best.y) best = { y: yt, pitch: Math.atan(q.rampa * sent) };
        });
        return best || r;
      };
    }
  }
  ganchos(); document.addEventListener('DOMContentLoaded', ganchos); setTimeout(ganchos, 2000);

  /* ─────────────────────────── 2D ─────────────────────────── */
  /** Banda do traçado no 2D (ctx no centro do objeto, já girado): preenche com `cor`, desenha linhas por cima (fn) e pilares. */
  /* [366ª] "no mapa 2D, dar zoom derruba o FPS com a estrada longa com curvas": o passo da amostragem mudava a CADA nível de zoom (3/(z/4)),
     então o cache não servia e o traçado inteiro (24 km) era reamostrado em todo quadro do zoom; e todos os pontos eram desenhados mesmo fora da
     tela. Agora: passo em potências de 2 (≈ 1,5 px na tela, de 0,5 m a 64 m — poucas amostragens, todas em cache) e, fora da tela (com folga),
     só um ponto a cada ~100 m (a forma longe da tela não aparece). */
  function pontos2D366(renderer, o, A, meia) {
    const todos = A.pts; if (todos.length < 400) return todos;
    try {
      const R = renderer, W = R.canvas.width, H = R.canvas.height, cs = [[0, 0], [W, 0], [0, H], [W, H]].map(([sx, sy]) => R.screenToWorld(sx, sy)).map((w) => paraLocal(o, w.x, w.y));
      const mg = Math.max(meia * 2, 60), x0 = Math.min(...cs.map((c) => c.x)) - mg, x1 = Math.max(...cs.map((c) => c.x)) + mg, z0 = Math.min(...cs.map((c) => c.z)) - mg, z1 = Math.max(...cs.map((c) => c.z)) + mg;
      const out = []; let ultS = -1e9;
      for (let i = 0; i < todos.length; i++) { const p = todos[i], dentro = p.x >= x0 && p.x <= x1 && p.z >= z0 && p.z <= z1, viz = dentro || (i > 0 && (() => { const q = todos[i - 1]; return q.x >= x0 && q.x <= x1 && q.z >= z0 && q.z <= z1; })()) || (i < todos.length - 1 && (() => { const q = todos[i + 1]; return q.x >= x0 && q.x <= x1 && q.z >= z0 && q.z <= z1; })());
        if (viz || p.s - ultS >= 100 || i === todos.length - 1) { out.push(p); ultS = p.s; } }
      return out;
    } catch (e) { return todos; }
  }
  function desenharBanda2D(renderer, ctx, o, largura, cor, extra) {
    const z = renderer.view.zoom, passo366 = Math.pow(2, Math.round(Math.log2(Math.max(0.5, Math.min(64, 1.5 / Math.max(1e-6, z)))))), A = amostrar(o, passo366), meia = largura / 2, todos = pontos2D366(renderer, o, A, meia);
    /* [247ª] planta de planejamento: só a parte PRONTA leva a cor da via; terraplenagem (marrom) e base (cinza) em andamento; o resto é guia
       tracejada semitransparente (azul-claro + eixo amarelo) */
    const ob = obraDe(o, A.L), entre = (a, b) => todos.filter((p) => p.s >= a - 1e-6 && p.s <= b + 1e-6), pts = ob ? entre(0, ob.asf) : todos;
    const banda = (lst, fill, m) => { if (lst.length < 2) return; m = m || meia; ctx.beginPath(); lst.forEach((p, i) => { const x = (p.x - p.tz * m) * z, y = (p.z + p.tx * m) * z; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }); for (let i = lst.length - 1; i >= 0; i--) { const p = lst[i]; ctx.lineTo((p.x + p.tz * m) * z, (p.z - p.tx * m) * z); } ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); };
    const linha = (lst, off, cor2, lw, dash) => { if (lst.length < 2) return; ctx.beginPath(); lst.forEach((p, i) => { const x = (p.x - p.tz * off) * z, y = (p.z + p.tx * off) * z; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }); ctx.setLineDash(dash || []); ctx.strokeStyle = cor2; ctx.lineWidth = lw; ctx.stroke(); ctx.setLineDash([]); };
    banda(pts, cor);
    if (ob) {
      banda(entre(ob.asf, ob.base), '#8b8680'); banda(entre(ob.base, ob.terra), '#8a6a4a', meia + 0.6);
      const resto = entre(ob.terra, A.L);
      if (resto.length > 1) { banda(resto, 'rgba(56,189,248,.13)'); const d = [Math.max(4, 1.6 * z), Math.max(4, 1.6 * z)]; linha(resto, meia, 'rgba(56,189,248,.85)', 1.5, d); linha(resto, -meia, 'rgba(56,189,248,.85)', 1.5, d); linha(resto, 0, 'rgba(250,204,21,.9)', Math.max(1.5, 0.25 * z), [Math.max(6, 3 * z), Math.max(6, 3 * z)]); }
    }
    const ateTerra = ob ? entre(0, ob.terra) : todos;
    /* trechos elevados: contorno escuro grosso (viaduto); trechos em túnel: tracejado (marrom = já revestido; claro = a escavar) */
    trechos(ateTerra, (p) => p.alt > 0.8).forEach((t) => { [1, -1].forEach((sg) => { ctx.beginPath(); t.forEach((p, i) => { const x = (p.x - sg * p.tz * meia) * z, y = (p.z + sg * p.tx * meia) * z; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }); ctx.strokeStyle = '#0b0f17'; ctx.lineWidth = Math.max(3, 0.9 * z); ctx.stroke(); ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = Math.max(1.2, 0.3 * z); ctx.stroke(); }); });   /* [230ª] borda clara = viaduto (visível no fundo escuro) */
    if (ob) trechos(entre(ob.terra, A.L), (p) => p.alt > 0.8).forEach((t) => [1, -1].forEach((sg) => linha(t, sg * (meia + 0.4), 'rgba(147,197,253,.95)', Math.max(1.5, 0.35 * z), [3, 3])));   /* ponte planejada */
    const tunPronto = ob ? Math.max(ob.terra, ob.tunel) : Infinity;
    trechos(todos, (p) => p.tunel).forEach((t) => { [1, -1].forEach((sg) => { ctx.beginPath(); t.forEach((p, i) => { const x = (p.x - sg * p.tz * meia) * z, y = (p.z + sg * p.tx * meia) * z; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }); ctx.setLineDash([6, 4]); ctx.strokeStyle = t[0].s < tunPronto ? '#78350f' : 'rgba(253,186,116,.9)'; ctx.lineWidth = t[0].s < tunPronto ? 2 : 1.5; ctx.stroke(); ctx.setLineDash([]); }); });
    if (ob) {   /* frente de obra: rótulo com o andamento e a tuneladora (quando está escavando) */
      const pf = noS(A, Math.min(A.L, ob.terra)), txt = ob.pct <= 0.0001 ? '📐 planta de planejamento' : '🏗️ obra ' + Math.round(ob.pct * 100) + ' %';
      ctx.font = 'bold 11px system-ui, sans-serif'; ctx.lineWidth = 3; ctx.strokeStyle = '#0f172a'; ctx.fillStyle = '#facc15'; ctx.strokeText(txt, pf.x * z + 8, pf.z * z - 10); ctx.fillText(txt, pf.x * z + 8, pf.z * z - 10);
      (A.tuneis || []).forEach((f) => { if (ob.tunel > f.s0 + 0.5 && ob.tunel < f.s1 - 0.5) { const p = noS(A, ob.tunel), r = Math.max(4, meia * z * 0.6); ctx.beginPath(); ctx.arc(p.x * z, p.z * z, r, 0, TAU); ctx.fillStyle = '#334155'; ctx.fill(); ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = '#fde68a'; ctx.font = 'bold 10px system-ui'; ctx.fillText('TBM', p.x * z - 10, p.z * z + 3); } });
    }
    if (extra) extra(pts, z);
    pilares(o).filter((p) => !ob || p.s <= ob.terra).forEach((p) => { const s = Math.max(3, 1.4 * z); ctx.fillStyle = '#6b7280'; ctx.strokeStyle = '#111827'; ctx.lineWidth = 1; ctx.fillRect(p.x * z - s / 2, p.z * z - s / 2, s, s); ctx.strokeRect(p.x * z - s / 2, p.z * z - s / 2, s, s); });
    /* rótulos de altura nos pontos de controle (quando há greide) */
    const d = dados(o); if (d.pts.some((q) => Math.abs(+q[2] || 0) > 0.05 || (q[4] && q[4].v)) || todos.some((p) => p.y > 0.8)) {
      ctx.font = '10px system-ui, sans-serif'; ctx.fillStyle = '#f8fafc'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 3;
      A.ctrl.forEach((s) => { const p = noS(A, s), t = (p.y >= 0 ? '+' : '') + p.y.toFixed(1) + ' m'; ctx.strokeText(t, p.x * z + 6, p.z * z - 6); ctx.fillText(t, p.x * z + 6, p.z * z - 6); });
    }
  }
  /** Alças dos pontos de controle (objeto selecionado). */
  function alcas2D(renderer, ctx, o) {
    const z = renderer.view.zoom, Q = dados(o).pts.map(P);
    Q.forEach((p, i) => { if (!(p.seg === 'curvo' && p.c1 && p.c2 && i > 0)) return; const a = Q[i - 1]; ctx.strokeStyle = 'rgba(244,114,182,.9)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a.x * z, a.z * z); ctx.lineTo(p.c1.x * z, p.c1.z * z); ctx.moveTo(p.x * z, p.z * z); ctx.lineTo(p.c2.x * z, p.c2.z * z); ctx.stroke(); [p.c1, p.c2].forEach((c) => { ctx.fillStyle = '#f472b6'; ctx.fillRect(c.x * z - 3, c.z * z - 3, 6, 6); }); });   /* [247ª] alças da Bézier */
    Q.forEach((p, i) => { ctx.beginPath(); ctx.arc(p.x * z, p.z * z, 4.5, 0, TAU); ctx.fillStyle = p.arco ? '#f59e0b' : (i === 0 ? '#22c55e' : '#3b82f6'); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke(); });
  }

  /* ─────────────────────────── recentrar (centro = caixa do traçado) ─────────────────────────── */
  /** Depois de desenhar/editar: o objeto passa a ficar no centro da caixa do traçado; largura/profundidade/altura = caixa. */
  function recentrar(o, ptsLocais) {
    const pts = ptsLocais.map(P);
    const w = pts.map((p) => paraMundo(o, p.x, p.z)), xs = w.map((p) => p.x), zs = w.map((p) => p.z);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2;
    const novo = Object.assign({}, o, { x: cx, y: cz });
    /* [247ª] as alças da Bézier (locais do objeto antigo) vão para o mundo e voltam locais do objeto recentrado */
    const loc = w.map((p, i) => { const l = paraLocal(novo, p.x, p.z), e = extMap(pts[i], (x, z) => { const ww = paraMundo(o, x, z), ll = paraLocal(novo, ww.x, ww.z); return [ll.x, ll.z]; }); return serial(l.x, l.z, pts[i].y, pts[i].arco, e); });
    const lx = loc.map((p) => p[0]), lz = loc.map((p) => p[1]), meia = larguraDe(o) / 2 + 2;
    return { x: +cx.toFixed(3), y: +cz.toFixed(3), largura: +Math.max(4, Math.max(...lx) - Math.min(...lx) + 2 * meia).toFixed(2), profundidade: +Math.max(4, Math.max(...lz) - Math.min(...lz) + 2 * meia).toFixed(2), pts: loc };
  }

  /* ─────────────────────────── ferramenta de desenho 2D ─────────────────────────── */
  const TracadoDraw = {
    ativo: false,
    /** modo: 'novo' | 'continuar' | 'editar'. aoConcluir(patch) grava { tracado, x, y, largura, profundidade }. */
    iniciar(o, modo, aoConcluir) {
      this.cancelar();
      const MV = window.MapView, R = MV && MV._renderer, cv = R && R.canvas;
      if (!MV || !R || !cv || !cv.isConnected) { if (window.Utils && Utils.toast) Utils.toast('Abra o mapa 2D para desenhar o traçado.'); return false; }
      const d = dados(o), S = this.S = { o, modo, aoConcluir, pts: modo === 'novo' ? [] : d.pts.map((p) => P(p)).map((p) => { const w = paraMundo(o, p.x, p.z); return { x: w.x, z: w.z, y: p.y, arco: p.arco, ext: extMap(p, (x, z) => { const q = paraMundo(o, x, z); return [q.x, q.z]; }) }; }),   /* [247ª] ext (tipo do trecho, alças em coordenadas de mundo, ponte/subsolo) preservado */ altura: 0, cursor: null, shift: false, sel: -1, arr: -1, ultimo: 0, fechado: !!d.fechado };
      if (modo === 'continuar' && S.pts.length) S.altura = S.pts[S.pts.length - 1].y;
      const ov = this.ov = document.createElement('canvas'), host = cv.parentElement;
      ov.className = 'tracado-ov'; ov.style.cssText = 'position:absolute;left:' + cv.offsetLeft + 'px;top:' + cv.offsetTop + 'px;width:' + cv.clientWidth + 'px;height:' + cv.clientHeight + 'px;z-index:30;cursor:crosshair;touch-action:none';
      ov.width = cv.width; ov.height = cv.height; host.appendChild(ov);
      const hud = this.hud = document.createElement('div'); hud.className = 'tracado-hud';
      hud.style.cssText = 'position:absolute;left:12px;top:' + (cv.offsetTop + 8) + 'px;z-index:31;background:rgba(15,23,42,.92);color:#e2e8f0;font:12px system-ui,sans-serif;padding:6px 9px;border-radius:8px;max-width:440px;pointer-events:none;line-height:1.45';
      host.appendChild(hud);
      const mundo = (e) => { const r = ov.getBoundingClientRect(), kx = cv.width / Math.max(1, r.width), ky = cv.height / Math.max(1, r.height), w = R.screenToWorld((e.clientX - r.left) * kx, (e.clientY - r.top) * ky); return { x: w.x, z: w.y }; };
      const tangenteFim = () => {   /* tangente no último ponto (para o snap de arco) */
        const p = S.pts; if (p.length < 2) return null;
        const loc = p.map((q) => [q.x, q.z, 0, q.arco ? 1 : 0, q.ext || null]).map(P), h = horizontal(loc, false), r = h.raw, a = r[r.length - 2], b = r[r.length - 1];
        return norm({ x: b.x - a.x, z: b.z - a.z });
      };
      const ajustar = (w, shift) => { const p = S.pts; if (!shift || !p.length) return { x: w.x, z: w.z, arco: false }; return snapArco(p[p.length - 1], tangenteFim(), w); };
      const pertoDe = (w) => { const zoom = R.view.zoom; let b = -1, bd = 9 / zoom; S.pts.forEach((p, i) => { const d = Math.hypot(p.x - w.x, p.z - w.z); if (d < bd) { bd = d; b = i; } }); return b; };
      this._down = (e) => {
        if (e.button === 2) { e.preventDefault(); this.concluir(); return; }
        if (e.button !== 0) return;
        e.preventDefault(); e.stopPropagation(); const w = mundo(e);
        if (S.modo === 'editar') {
          const i = pertoDe(w);
          if (i >= 0 && e.altKey) { if (S.pts.length > 2) S.pts.splice(i, 1); S.sel = -1; this.desenhar(); return; }
          if (i >= 0) { S.sel = i; S.arr = i; S.altura = S.pts[i].y; ov.setPointerCapture && ov.setPointerCapture(e.pointerId); this.desenhar(); return; }
          /* clique fora das alças: insere ponto no trecho mais próximo */
          let bi = -1, bd = 1e9; for (let k = 0; k < S.pts.length - 1; k++) { const a = S.pts[k], b = S.pts[k + 1], dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz || 1, t = cl(((w.x - a.x) * dx + (w.z - a.z) * dz) / l2, 0, 1), d = Math.hypot(w.x - a.x - dx * t, w.z - a.z - dz * t); if (d < bd) { bd = d; bi = k; } }
          if (bi >= 0 && bd < 20 / R.view.zoom * 4) { const a = S.pts[bi], b = S.pts[bi + 1]; S.pts.splice(bi + 1, 0, { x: w.x, z: w.z, y: (a.y + b.y) / 2, arco: false }); S.sel = bi + 1; S.arr = bi + 1; }
          this.desenhar(); return;
        }
        const agora = performance.now(), u = S.ultimo; S.ultimo = agora;
        if (u && agora - u < 380 && S.pts.length >= 2 && S.cursor && Math.hypot(S.cursor.x - S.pts[S.pts.length - 1].x, S.cursor.z - S.pts[S.pts.length - 1].z) < 1) { this.concluir(); return; }
        const p = ajustar(w, e.shiftKey || S.shift);
        if (S.pts.length >= 3 && Math.hypot(p.x - S.pts[0].x, p.z - S.pts[0].z) < 8 / R.view.zoom * 3) { S.fechado = true; this.concluir(); return; }   /* clicou no 1º ponto: fecha o circuito */
        S.pts.push({ x: p.x, z: p.z, y: S.altura, arco: !!p.arco }); this.desenhar();
      };
      this._move = (e) => {
        const w = mundo(e); S.mouse = w;
        if (S.modo === 'editar') { if (S.arr >= 0) { const q = S.pts[S.arr], dx = w.x - q.x, dz = w.z - q.z, mv = (e, k) => { if (e && e[k]) e[k] = [e[k][0] + dx, e[k][1] + dz]; }; mv(q.ext, 'c2'); mv(S.pts[S.arr + 1] && S.pts[S.arr + 1].ext, 'c1'); q.x = w.x; q.z = w.z; q.arco = false; } this.desenhar(); return; }   /* [247ª] as alças acompanham o ponto */
        S.cursor = ajustar(w, e.shiftKey || S.shift); this.desenhar();
      };
      this._up = () => { S.arr = -1; };
      this._wheel = (e) => { e.preventDefault(); cv.dispatchEvent(new WheelEvent('wheel', e)); setTimeout(() => this.desenhar(), 30); };
      this._ctx = (e) => e.preventDefault();
      this._key = (e) => {
        const t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) return;
        if (e.key === 'Shift') { S.shift = e.type === 'keydown'; if (S.mouse && S.modo !== 'editar') S.cursor = ajustar(S.mouse, S.shift); this.desenhar(); return; }
        if (e.type !== 'keydown') return;
        const passo = e.shiftKey ? 5 : 0.5;
        if (e.key === 'PageUp' || e.key === 'PageDown' || e.key === ']' || e.key === '[') {
          e.preventDefault(); e.stopImmediatePropagation(); const dv = (e.key === 'PageUp' || e.key === ']') ? passo : -passo;
          if (S.modo === 'editar' && S.sel >= 0) { S.pts[S.sel].y = +(S.pts[S.sel].y + dv).toFixed(2); S.altura = S.pts[S.sel].y; } else S.altura = +(S.altura + dv).toFixed(2);
          this.desenhar(); return;
        }
        if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); this.cancelar(); return; }
        if (e.key === 'Enter') { e.preventDefault(); e.stopImmediatePropagation(); this.concluir(); return; }
        if (e.key === 'Backspace' || e.key === 'Delete') { e.preventDefault(); e.stopImmediatePropagation(); if (S.modo === 'editar' && S.sel >= 0 && S.pts.length > 2) { S.pts.splice(S.sel, 1); S.sel = -1; } else if (S.modo !== 'editar') S.pts.pop(); this.desenhar(); }
      };
      ov.addEventListener('pointerdown', this._down); ov.addEventListener('pointermove', this._move); ov.addEventListener('pointerup', this._up); ov.addEventListener('wheel', this._wheel, { passive: false }); ov.addEventListener('contextmenu', this._ctx);
      document.addEventListener('keydown', this._key, true); document.addEventListener('keyup', this._key, true);
      this._raf = setInterval(() => { if (!ov.isConnected) { this.cancelar(); return; } if (ov.width !== cv.width || ov.height !== cv.height) { ov.width = cv.width; ov.height = cv.height; ov.style.width = cv.clientWidth + 'px'; ov.style.height = cv.clientHeight + 'px'; } this.desenhar(); }, 120);
      this.ativo = true; this.desenhar(); return true;
    },
    desenhar() {
      const S = this.S, ov = this.ov; if (!S || !ov) return; const MV = window.MapView, R = MV && MV._renderer; if (!R) return;
      const g = ov.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, ov.width, ov.height);
      const pts = S.pts.slice(); if (S.modo !== 'editar' && S.cursor) pts.push({ x: S.cursor.x, z: S.cursor.z, y: S.altura, arco: S.cursor.arco, prev: true });
      const scr = (x, z) => R.worldToScreen(x, z);
      if (pts.length >= 2) {
        const loc = pts.map((p) => [p.x, p.z, p.y, p.arco ? 1 : 0, p.ext || null]).map(P), h = horizontal(loc, !!S.fechado && S.modo === 'editar' && loc.length > 2);
        g.beginPath(); h.raw.forEach((q, i) => { const s = scr(q.x, q.z); if (i) g.lineTo(s.x, s.y); else g.moveTo(s.x, s.y); });
        g.strokeStyle = 'rgba(15,23,42,.85)'; g.lineWidth = 7; g.stroke(); g.strokeStyle = '#facc15'; g.lineWidth = 3; g.stroke();
      }
      pts.forEach((p, i) => { const s = scr(p.x, p.z); g.beginPath(); g.arc(s.x, s.y, p.prev ? 4 : 6, 0, TAU); g.fillStyle = p.prev ? 'rgba(250,204,21,.6)' : (i === S.sel ? '#ef4444' : p.arco ? '#f59e0b' : (i === 0 ? '#22c55e' : '#3b82f6')); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.stroke();
        if (Math.abs(p.y) > 0.01 || i === S.sel) { g.font = '11px system-ui'; g.fillStyle = '#fff'; g.strokeStyle = '#0f172a'; g.lineWidth = 3; const t = (p.y >= 0 ? '+' : '') + p.y.toFixed(1) + ' m'; g.strokeText(t, s.x + 8, s.y - 8); g.fillText(t, s.x + 8, s.y - 8); } });
      const c = S.cursor, last = S.pts[S.pts.length - 1];
      let info = '';
      if (c && last && S.modo !== 'editar') { const L = Math.hypot(c.x - last.x, c.z - last.z); info = ' · trecho ' + L.toFixed(1) + ' m' + (c.arco ? ' · arco R ' + c.raio + ' m, ' + Math.round(Math.abs(c.angulo) * 180 / Math.PI) + '°' : ''); const dy = S.altura - last.y; if (L > 0.5 && Math.abs(dy) > 0.01) info += ' · rampa ' + (dy / L * 100).toFixed(1) + ' %'; }
      this.hud.innerHTML = S.modo === 'editar'
        ? '<b>✏️ Editar pontos do traçado</b><br>arraste as alças · clique no traçado = novo ponto · Alt+clique ou Delete = apagar · PageUp/PageDown = altura do ponto' + (S.sel >= 0 ? ' (ponto ' + (S.sel + 1) + ': ' + S.pts[S.sel].y.toFixed(1) + ' m)' : '') + '<br>Enter conclui · Esc cancela'
        : '<b>✏️ Desenhar traçado</b> — ' + S.pts.length + ' ponto(s)' + info + '<br>Altura do próximo ponto: <b>' + (S.altura >= 0 ? '+' : '') + S.altura.toFixed(1) + ' m</b> (PageUp/PageDown ±0,5 m; com Shift ±5 m)<br><b>Shift</b> = arco tangente com snap (15°, raio de 5 em 5 m) · Backspace desfaz · clique no 1º ponto fecha o circuito · Enter / duplo clique / botão direito conclui · Esc cancela';
    },
    concluir() {
      const S = this.S; if (!S) return; const pts = S.pts.filter((p, i) => i === 0 || Math.hypot(p.x - S.pts[i - 1].x, p.z - S.pts[i - 1].z) > 0.3);
      this._limpar();
      if (pts.length < 2) { if (window.Utils && Utils.toast) Utils.toast('O traçado precisa de pelo menos 2 pontos.'); return; }
      const o = S.o, ptsLoc = pts.map((p) => { const l = paraLocal(o, p.x, p.z), e = p.ext ? Object.assign({}, p.ext, p.ext.c1 && p.ext.c2 ? { c1: (() => { const q = paraLocal(o, p.ext.c1[0], p.ext.c1[1]); return [q.x, q.z]; })(), c2: (() => { const q = paraLocal(o, p.ext.c2[0], p.ext.c2[1]); return [q.x, q.z]; })() } : {}) : null; return serial(l.x, l.z, p.y, p.arco, e); });
      const r = recentrar(o, ptsLoc), d = dados(o);
      const tracado = Object.assign({}, d, { pts: r.pts, fechado: !!S.fechado && pts.length > 2, auto: o.tipo === 'calcada' ? d.auto === true : d.auto !== false, pilares: d.pilares !== false }); delete tracado._padrao;   /* [247ª] mantém altPonte/profSubsolo */
      if (S.aoConcluir) S.aoConcluir({ tracado, x: r.x, y: r.y, largura: r.largura, profundidade: r.profundidade });
    },
    cancelar() { this._limpar(); },
    _limpar() {
      const ov = this.ov; if (ov) { ov.removeEventListener('pointerdown', this._down); ov.removeEventListener('pointermove', this._move); ov.removeEventListener('pointerup', this._up); ov.removeEventListener('wheel', this._wheel); ov.removeEventListener('contextmenu', this._ctx); ov.remove(); }
      if (this.hud) this.hud.remove(); document.removeEventListener('keydown', this._key, true); document.removeEventListener('keyup', this._key, true);
      clearInterval(this._raf); this.ov = null; this.hud = null; this.ativo = false; this.S = null;
      if (window.MapView) MapView._redrawDirty = true;
    },
  };

  /* ─────────────────────────── painel (seção comum) ─────────────────────────── */
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function painelHtml(o) {
    const d = dados(o), A = amostrar(o, 2), yMax = Math.max(...A.pts.map((p) => p.y)), yMin = Math.min(...A.pts.map((p) => p.y));
    let rampaMax = 0; for (let i = 1; i < A.pts.length; i++) rampaMax = Math.max(rampaMax, Math.abs(A.pts[i].y - A.pts[i - 1].y) / Math.max(1e-3, A.pts[i].s - A.pts[i - 1].s));
    const Rmin = Math.min(...A.pts.map((p) => p.R)), nPil = pilares(o).length;
    const linhas = d.pts.map((p, i) => { const q = P(p); return '<div style="display:grid;grid-template-columns:30px 1fr 1fr 1fr 46px;gap:3px;align-items:center"><span style="font-size:11px;opacity:.7" title="' + (q.seg === 'reto' ? 'Trecho reto' : q.seg === 'curvo' ? 'Trecho curvo (Bézier com alças)' : p[3] ? 'Arco tangente' : 'Curva automática') + '">' + (i + 1) + (q.seg === 'reto' ? '╱' : q.seg === 'curvo' ? '∿' : p[3] ? '◠' : '') + '</span>'
      + ['x', 'z', 'y'].map((k, j) => '<input type="number" step="' + (j === 2 ? '0.5' : '1') + '" data-tracado-painel="' + i + ':' + j + '" value="' + (+p[j] || 0).toFixed(j === 2 ? 1 : 1) + '" title="' + (j === 2 ? 'Altura do greide (m; negativo = túnel)' : (k.toUpperCase() + ' local (m)')) + '" style="width:100%">').join('')
      + (i > 0 ? '<select data-tracado-v="' + i + '" title="Trecho que chega neste ponto: nível, ponte (elevado, pilares automáticos) ou subsolo (galeria/túnel)" style="width:100%;font-size:11px"><option value=""' + (!q.v ? ' selected' : '') + '>—</option><option value="ponte"' + (q.v === 'ponte' ? ' selected' : '') + '>🌉</option><option value="subsolo"' + (q.v === 'subsolo' ? ' selected' : '') + '>⛏️</option></select>' : '<span></span>') + '</div>'; }).join('');
    /* [247ª] obra (planta de planejamento), túneis e pontes */
    const ob = obraDe(o, A.L), tun = (A.tuneis || []), mTun = tun.reduce((t, f) => t + f.s1 - f.s0, 0), pon = (A.pontes || []);
    const obraHtml = '<div style="font-size:11px;margin:4px 0;padding:4px 6px;border-radius:6px;background:rgba(148,163,184,.12)">'
      + (ob ? '📐 <b>Planta de planejamento</b> — obra ' + Math.round(ob.pct * 100) + ' %' + (o.tipo === 'ferrovia' ? ' (trilho ' + ob.asf.toFixed(0) + ' m)' : ' (terraplenagem ' + ob.terra.toFixed(0) + ' m · base ' + ob.base.toFixed(0) + ' m · asfalto ' + ob.asf.toFixed(0) + ' m)') + (mTun ? ' · túnel escavado ' + Math.max(0, Math.min(mTun, ob.tunel - (tun[0] ? tun[0].s0 : 0))).toFixed(0) + ' de ' + mTun.toFixed(0) + ' m' : '') + '<br>' + (o.tipo === 'ferrovia' ? 'Construída pela Operadora e construtora ferroviária (abra o 3D).' : 'Construída pela Construtora viária (abra o 3D).')
        : '✅ <b>Já construída</b>')
      + (tun.length ? '<br>⛏️ ' + tun.length + ' túnel(is): ' + tun.map((f) => (f.tipo === 'montanha' ? 'montanha' : 'subsolo') + ' ' + (f.s1 - f.s0).toFixed(0) + ' m').join(', ') + ' — tuneladora (tatuzão)' : '') + (pon.length ? '<br>🌉 ' + pon.length + ' ponte(s)/viaduto(s): ' + pon.map((f) => (f.s1 - f.s0).toFixed(0) + ' m').join(', ') : '')
      + '<div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:4px">' + (ob ? '<button type="button" class="btn btn-sm" id="tracado-pronta" title="Conclui a obra na hora (a via aparece inteira)">✅ Marcar como já construída</button>' : '<button type="button" class="btn btn-sm" id="tracado-planta" title="Volta a ser planta de planejamento: a empresa constrói passo a passo">📐 Voltar à planta de planejamento</button>') + '</div></div>'
      + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:4px"><label class="map-panel-field"><span>Altura das pontes (m)</span><input type="number" id="tracado-altp" min="2" max="60" step="0.5" value="' + (+d.altPonte || ALT_PONTE[familia(o)]) + '"></label><label class="map-panel-field"><span>Profundidade do subsolo (m)</span><input type="number" id="tracado-prof" min="3" max="60" step="0.5" value="' + (+d.profSubsolo || PROF_SUBSOLO) + '"></label></div>';
    return '<div class="map-panel-section tracadoSecao"><div class="map-panel-section-title">〰️ Traçado (curvas e greide)</div>'
      + '<div style="display:flex;gap:4px;flex-wrap:wrap"><button type="button" class="btn btn-primary btn-sm" id="tracadoPainel-novo" title="Desenha o traçado do zero no mapa 2D">✏️ Desenhar traçado</button><button type="button" class="btn btn-sm" id="tracadoPainel-cont">➕ Continuar</button><button type="button" class="btn btn-sm" id="tracadoPainel-edit">✋ Editar pontos</button></div>'
      + '<div style="font-size:11px;opacity:.8;margin:4px 0">Comprimento ' + A.L.toFixed(0) + ' m · greide de ' + yMin.toFixed(1) + ' a ' + yMax.toFixed(1) + ' m · rampa máx. ' + (rampaMax * 100).toFixed(1) + ' % · raio mín. ' + (Rmin > 9e5 ? '∞' : Rmin.toFixed(0) + ' m') + ' · ' + nPil + ' pilar(es)</div>'
      + obraHtml
      + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" id="tracadoPainel-auto"' + ((o.tipo === 'calcada' ? d.auto === true : d.auto !== false) ? ' checked' : '') + ' style="width:auto"> <span title="Sobe sozinha por cima de vias, ferrovias e objetos cruzados (gabarito 5,5 m / 7,2 m), com rampas na declividade máxima">Passar por cima automaticamente</span></label>'
      + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" id="tracadoPainel-pil"' + (d.pilares !== false ? ' checked' : '') + ' style="width:auto"> <span title="Pilares onde o greide está acima do chão (vão de ' + VAO[familia(o)] + ' m), desviando do que está embaixo">Pilares automáticos (pontes e viadutos)</span></label>'
      + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" id="tracadoPainel-fech"' + (d.fechado ? ' checked' : '') + ' style="width:auto"> <span>Circuito fechado</span></label>'
      + '<details style="margin-top:4px"><summary style="cursor:pointer;font-size:12px">Pontos (x, z, altura, trecho)</summary><div style="display:grid;grid-template-columns:30px 1fr 1fr 1fr 46px;gap:3px;font-size:10px;opacity:.6"><span></span><span>x</span><span>z</span><span>altura</span><span>trecho</span></div>' + linhas + '</details></div>';
  }
  function ligarPainel(panel, o, salvar) {
    const q = (s) => panel.querySelector(s), d0 = () => JSON.parse(JSON.stringify(dados(o)));
    const gravar = (patch) => { salvar(patch); if (window.MapView) MapView._redrawDirty = true; };
    const iniciar = (modo) => TracadoDraw.iniciar(o, modo, (patch) => gravar(patch));
    q('#tracadoPainel-novo') && q('#tracadoPainel-novo').addEventListener('click', () => iniciar('novo'));
    q('#tracadoPainel-cont') && q('#tracadoPainel-cont').addEventListener('click', () => iniciar('continuar'));
    q('#tracadoPainel-edit') && q('#tracadoPainel-edit').addEventListener('click', () => iniciar('editar'));
    [['#tracadoPainel-auto', 'auto'], ['#tracadoPainel-pil', 'pilares'], ['#tracadoPainel-fech', 'fechado']].forEach(([s, k]) => { const el = q(s); if (el) el.addEventListener('change', () => { const d = d0(); delete d._padrao; d[k] = el.checked; gravar({ tracado: d }); }); });
    /* [247ª] obra, ponte/subsolo por trecho, alturas */
    panel.querySelectorAll('[data-tracado-v]').forEach((el) => el.addEventListener('change', () => {
      const i = +el.dataset.tracadoV, d = d0(); delete d._padrao; const p = d.pts[i]; if (!p) return; const q = P(p), e = extMap(q, (x, z) => [x, z]) || {}; e.v = el.value || null; d.pts[i] = serial(q.x, q.z, q.y, q.arco, e); gravar({ tracado: d });
    }));
    const vNum = (sel, k) => { const el = q(sel); if (el) el.addEventListener('change', () => { const v = parseFloat(el.value); if (!Number.isFinite(v)) return; const d = d0(); delete d._padrao; d[k] = v; gravar({ tracado: d }); }); };
    vNum('#tracado-altp', 'altPonte'); vNum('#tracado-prof', 'profSubsolo');
    q('#tracado-pronta') && q('#tracado-pronta').addEventListener('click', () => gravar({ obra: Object.assign({}, o.obra || {}, { concluida: true, fim: Date.now() }) }));
    q('#tracado-planta') && q('#tracado-planta').addEventListener('click', () => gravar({ obra: novaObra(o) }));
    panel.querySelectorAll('[data-tracado-painel]').forEach((el) => el.addEventListener('change', () => {
      const [i, j] = el.dataset.tracadoPainel.split(':').map(Number), d = d0(); delete d._padrao; const v = parseFloat(el.value); if (!Number.isFinite(v) || !d.pts[i]) return;
      d.pts[i][j] = v; gravar({ tracado: d });
    }));
  }

  /** [247ª] obra nova (planta de planejamento) para o traçado — ferrovia: trilho/catenária; estrada: terraplenagem, base, asfalto; túnel. */
  function novaObra(o) { return o.tipo === 'ferrovia' ? { plano: true, progresso: 0, catenaria: 0, tunel: 0, concluida: false, inicio: Date.now() } : { plano: true, progresso: 0, base: 0, terra: 0, tunel: 0, concluida: false, inicio: Date.now() }; }

  window.Tracado = { simplificar, dados, amostrar, noS, maisProximoMundo, curva3, pilares, varrer, trechos, snapArco, arcoDe, horizontal, hermite, paraMundo, paraLocal, recentrar, ehTracado, familia,
    desenharBanda2D, alcas2D, painelHtml, ligarPainel, pisoEm, obstaculos, GAB, RAMPA, VAO, TIPOS_TRACADO, TracadoDraw, ganchos,
    /* [247ª] */ P, serial, limparExt, extMap, snapAngulo, alcasAuto, faixas, terrenos, terrenoEm, obraDe, novaObra, guia3D, tunel3D, raioTunel, matCache, ALT_PONTE, PROF_SUBSOLO };
  window.TracadoDraw = TracadoDraw;
})();
