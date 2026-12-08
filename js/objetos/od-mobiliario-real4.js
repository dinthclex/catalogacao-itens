/* =====================================================================================================================
 * js/objetos/od-mobiliario-real4.js — [252ª] MOBILIÁRIO REAL — 4º LOTE (medidas do usuário + fotos nas pastas da Área de Trabalho).
 *
 *   Cadeira empilhável ("cadeira 1")   estrutura de tubo de aço preto curvado (um "U" invertido por lado: perna da frente → trecho ao lado do
 *                       assento → perna de trás), duas hastes atrás do encosto, assento e encosto estofados em tecido azul com contracapa preta.
 *                       Medidas do usuário: 50,5 cm entre os pés (frente–trás), 80,5 cm do topo ao chão, pernas de tubo curvado com 50 cm
 *                       (medidos ao longo do tubo: trecho inclinado + curva até o trilho, que fica a 44 cm).
 *   Cadeira universitária ("cadeira 2") base em trapézio de cantos arredondados (um laço de tubo por lado, apoiado no chão), concha de
 *                       polipropileno azul com furos no assento e no encosto, prancheta à direita presa por três hastes de metal e grade de 5
 *                       barras sob o assento (porta-livros).
 *   Mesa 20 ("mesa 1")  tampo 80,5 × 60,5 × 1,8 cm de cantos arredondados (raio de 3,5 cm), borda de borracha preta que entra 3 mm, topo a
 *                       73,5 cm; pé de 53 cm com seção de 4 × 2 cm; perna dupla (cada perna 2 × 4 cm, 10,8 cm entre elas, 18,8 cm de fora a
 *                       fora), 12,5 cm da frente do pé até a perna da frente; painel frontal azul.
 *   Mesa 21 ("mesa 2")  tampo 140 × 76 × 2,8 cm a 74,2 cm; pernas de 3 cm (no lado curto) × 5,8 cm (no lado comprido), 122,6 cm entre as pernas
 *                       por dentro no lado comprido; travessa lateral em "H" de 64 cm × 5,8 cm com o topo a 38,5 cm; travessa sob o tampo de
 *                       5,8 cm em cada lado curto (com as pernas e o "H" forma um "A" de display de 7 segmentos); tábua sob o tampo, a 20,8 cm
 *                       da perna da frente, do tampo até a parte de baixo do "H".
 *   Mesa 22 ("mesa 3")  tampo 211 × 83 × 3,8 cm a 75 cm com perfil de metal dobrado 1,5 cm por cima e por baixo (cantos em 45°); pé de 61,8 cm
 *                       (com as ponteiras de plástico de 0,9 cm) e perna de 5 × 3 cm; travessa baixa entre as pernas (5 × 3, a 12 cm do chão);
 *                       travessa sob o tampo de 42 cm formando um "T" com a perna, a 30,3 cm da lateral da mesa; cantoneiras em L de 2,5 cm
 *                       ligando as pontas de trás dos "T" e as da frente (viradas uma para cada lado).
 *   Mesa 23 ("mesa 4")  mesa de computador: tampo em U (35 cm + vão + 35 cm; 60,5 cm de profundidade), bandeja de teclado no vão 5,5 cm mais baixa
 *                       (o vão entra 35 cm a partir da frente), todos os cantos arredondados, topo a 73,3 cm, pernas duplas, dois tampos mais
 *                       baixos à esquerda (no sentido frente–trás: prateleira da CPU e base junto ao chão) e painel sob o tampo da perna da
 *                       frente direita à da frente esquerda.
 * "Frente", nas medidas do usuário, é o lado de quem olha a mesa da sala (o lado do painel); no modelo, quem senta fica em +z (frente do
 * objeto) e o painel fica em −z — a "esquerda" do usuário, olhando da sala, é a direita de quem senta.
 * ESTIMADO pelas fotos (o resto é medida do usuário): na cadeira empilhável, largura (53 cm), assento 46 × 42 cm, encosto 44 × 30 cm; na
 * universitária, assento 44 × 42 cm a 46 cm, encosto 42 × 30 cm, prancheta 55 × 32 cm a 71 cm; espessura da travessa em "H" da Mesa 21 (2,2 cm)
 * e da tábua (1,8 cm); vão da bandeja da Mesa 23 (46 cm, para o teclado de 45 cm) e espessura do tampo (2,5 cm); alturas dos tampos baixos.
 * Convenções do ObjDet: frente = +z local (quem usa), base em y = 0, x = largura, z = profundidade; esticando, as peças acompanham.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const OD = window.ObjDet, REG = OD.REG;
  function mk(P, c, w0, h0, d0) {
    const sx = c.W / w0, sy = c.H / h0, sz = c.D / d0;
    const box = (x0, x1, y0, y1, z0, z1, mat, o) => { const w = Math.abs(x1 - x0) * sx, h = Math.abs(y1 - y0) * sy, d = Math.abs(z1 - z0) * sz; if (!(w > 1e-4 && h > 1e-4 && d > 1e-4)) return; P.caixa(w, h, d, (x0 + x1) / 2 * sx, (y0 + y1) / 2 * sy, (z0 + z1) / 2 * sz, mat, o); };
    const tubo = (pts, r, mat, o) => P.tubo(pts.map(([x, y, z]) => [x * sx, y * sy, z * sz]), r, mat, Object.assign({ curvo: true, seg: 10 }, o || {}));
    /** Tampo: Shape no plano (x, −z) extrudado em y (topo em yTop, espessura e). */
    const tampo = (shape, yTop, e, mat, o) => P.extrudar(shape, e * sy, 0, (yTop - e / 2) * sy, 0, mat, Object.assign({ rx: -Math.PI / 2, curva: 16 }, o || {}));
    /** Retângulo arredondado (x0..x1, z0..z1) no plano do tampo, opcionalmente com furo (outro retângulo). */
    const ret = (x0, x1, z0, z1, r) => {
      const s = new c.T.Shape(), X0 = x0 * sx, X1 = x1 * sx, Z0 = -z1 * sz, Z1 = -z0 * sz, R = Math.max(0.0005, Math.min(r, (X1 - X0) / 2 - 1e-4, (Z1 - Z0) / 2 - 1e-4));
      s.moveTo(X0 + R, Z0); s.lineTo(X1 - R, Z0); s.quadraticCurveTo(X1, Z0, X1, Z0 + R); s.lineTo(X1, Z1 - R); s.quadraticCurveTo(X1, Z1, X1 - R, Z1); s.lineTo(X0 + R, Z1); s.quadraticCurveTo(X0, Z1, X0, Z1 - R); s.lineTo(X0, Z0 + R); s.quadraticCurveTo(X0, Z0, X0 + R, Z0);
      return s;
    };
    const furo = (shape, x0, x1, z0, z1, r) => { const h = ret(x0, x1, z0, z1, r); const p = new c.T.Path(h.getPoints(6).reverse()); shape.holes.push(p); return shape; };
    return { box, tubo, tampo, ret, furo, sx, sy, sz };
  }
  const AZUL_TEC = 0x1592c4, AZUL_PP = 0x1f63d6, AZUL_TAMPO = 0x5a6fbf, PRETO = 0x17181a, CREME = 0xe8e2cc, BRANCO = 0xeeeeea;

  /* ─────────────── [253ª] geometrias auxiliares: contornos, tubos com cantos de raio único, almofada e chapa curvada ─────────────── */
  /** Retângulo arredondado amostrado (a0..a1 × b0..b1), anti-horário, com n pontos por canto. */
  function contornoRet(a0, a1, b0, b1, r, n) {
    const R = Math.max(0.001, Math.min(r, (a1 - a0) / 2 - 1e-4, (b1 - b0) / 2 - 1e-4)), pts = [];
    [[a1 - R, b1 - R, 0], [a0 + R, b1 - R, 0.5], [a0 + R, b0 + R, 1], [a1 - R, b0 + R, 1.5]].forEach(([ca, cb, k]) => {
      for (let i = 0; i <= n; i++) { const t = (k + i / n * 0.5) * Math.PI; pts.push([ca + R * Math.cos(t), cb + R * Math.sin(t)]); }
    });
    return pts;
  }
  /** Reamostra um polígono fechado [[a,b]…] com passo máximo (para a almofada acompanhar a curvatura nas bordas retas). */
  function reamostrar(pts, passo) {
    const out = [];
    pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.ceil(L / passo)); for (let k = 0; k < n; k++) out.push([p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]); });
    return out;
  }
  /** Polilinha 3D com cada vértice interno trocado por um arco de raio rc (UM arredondamento por canto). fechada = laço. */
  function polyArred(pts, rc, n, fechada) {
    const V = (p) => ({ x: p[0], y: p[1], z: p[2] }), sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z }), len = (a) => Math.hypot(a.x, a.y, a.z);
    const nor = (a) => { const l = len(a) || 1; return { x: a.x / l, y: a.y / l, z: a.z / l }; }, add = (a, b, s) => ({ x: a.x + b.x * s, y: a.y + b.y * s, z: a.z + b.z * s });
    const P = pts.map(V), N = P.length, out = [];
    for (let i = 0; i < N; i++) {
      const interno = fechada || (i > 0 && i < N - 1);
      if (!interno) { out.push({ p: P[i], k: 0 }); continue; }
      const a = P[(i + N - 1) % N], b = P[(i + 1) % N], c = P[i], la = len(sub(c, a)), lb = len(sub(b, c)), d1 = nor(sub(c, a)), d2 = nor(sub(b, c));
      const cosA = Math.max(-1, Math.min(1, d1.x * d2.x + d1.y * d2.y + d1.z * d2.z)), alfa = Math.acos(cosA);
      if (alfa < 1e-3) { out.push({ p: c, k: 0 }); continue; }
      const td = Math.min(rc * Math.tan(alfa / 2), la * 0.48, lb * 0.48), r = td / Math.tan(alfa / 2);
      const S = add(c, d1, -td), E = add(c, d2, td), bis = nor(sub(d2, d1)), O = add(c, bis, r / Math.cos(alfa / 2));
      const u = nor(sub(S, O)), w = nor(sub(E, O)), ang = Math.acos(Math.max(-1, Math.min(1, u.x * w.x + u.y * w.y + u.z * w.z)));
      for (let j = 0; j <= n; j++) {
        const t = j / n, s0 = Math.sin((1 - t) * ang) / Math.sin(ang), s1 = Math.sin(t * ang) / Math.sin(ang);
        out.push({ p: add(O, { x: u.x * s0 + w.x * s1, y: u.y * s0 + w.y * s1, z: u.z * s0 + w.z * s1 }, r), k: Math.sin(Math.PI * t) });
      }
    }
    return out;
  }
  /** Inverte o sentido dos triângulos quando a normal de teste aponta para o lado errado. */
  function conferirSentido(geo, iTeste, dir) {
    geo.computeVertexNormals(); const n = geo.attributes.normal, p = geo.attributes.position;
    const dot = n.getX(iTeste) * dir[0] + n.getY(iTeste) * dir[1] + n.getZ(iTeste) * dir[2];
    if (dot < 0) { const ix = geo.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } geo.index.needsUpdate = true; geo.computeVertexNormals(); }
    return geo;
  }
  /** Tubo em laço fechado (plano) com cantos de raio único e seção que AFINA e ACHATA na dobra (como o tubo curvado de verdade):
   *  no meio da curva a seção fica com (1 − achat) do raio no plano da dobra e (1 + achat/2) no outro sentido. */
  function tuboLaco(T, pts, rc, r, achat) {
    const S = polyArred(pts, rc, 10, true), N = S.length, M = 14, pos = [], idx = [];
    const p0 = S[0].p, p1 = S[Math.floor(N / 3)].p, p2 = S[Math.floor(2 * N / 3)].p;
    const e1 = new T.Vector3(p1.x - p0.x, p1.y - p0.y, p1.z - p0.z), e2 = new T.Vector3(p2.x - p0.x, p2.y - p0.y, p2.z - p0.z), Nb = e1.cross(e2).normalize();
    for (let i = 0; i < N; i++) {
      const a = S[(i + N - 1) % N].p, b = S[(i + 1) % N].p, tg = new T.Vector3(b.x - a.x, b.y - a.y, b.z - a.z).normalize(), np = new T.Vector3().crossVectors(tg, Nb).normalize();
      const k = S[i].k, ra = r * (1 - achat * k), rb = r * (1 + achat * 0.5 * k);
      for (let j = 0; j < M; j++) { const f = j / M * Math.PI * 2, c = Math.cos(f) * ra, s = Math.sin(f) * rb; pos.push(S[i].p.x + np.x * c + Nb.x * s, S[i].p.y + np.y * c + Nb.y * s, S[i].p.z + np.z * c + Nb.z * s); }
    }
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * M + j, b = ((i + 1) % N) * M + j, c = ((i + 1) % N) * M + (j + 1) % M, d = i * M + (j + 1) % M; idx.push(a, b, d, b, c, d); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    /* teste: o vértice j = 0 do anel 0 fica para fora no plano da dobra (np) */
    const a = S[N - 1].p, b = S[1].p, tg = new T.Vector3(b.x - a.x, b.y - a.y, b.z - a.z).normalize(), np = new T.Vector3().crossVectors(tg, Nb).normalize();
    return conferirSentido(g, 0, [np.x, np.y, np.z]);
  }
  /** Tubo comum por uma polilinha de cantos arredondados (seção constante). */
  function tuboCantos(P, pts, rc, r, mat, sx, sy, sz) {
    const S = polyArred(pts, rc, 8, false).map((s) => [s.p.x * sx, s.p.y * sy, s.p.z * sz]);
    return P.tubo(S, r, mat, { curvo: false, seg: 10 });
  }
  /** ALMOFADA de cantos boleados: contorno [[a,b]…] (anti-horário) no plano a–b; superfície média y = f(a,b); meia-espessura rho (borda em
   *  meia-cana) e abaulado "crown" no meio do lado de cima. Devolve [geoCima, geoBaixo] — a costura fica no meio da borda (sem sobreposição),
   *  para o tecido ficar em cima e a contracapa preta embaixo seguindo o mesmo contorno. Saída: x = a, y = altura, z = b. */
  function almofada(T, contorno, f, rho, crown) {
    const P = reamostrar(contorno, 0.02), M = P.length, NR = 9, J = 8;
    const nOut = P.map((p, i) => { const a = P[(i + M - 1) % M], b = P[(i + 1) % M], da = b[0] - a[0], db = b[1] - a[1], l = Math.hypot(da, db) || 1; return [db / l, -da / l]; });
    const Q = P.map((p, i) => [p[0] - nOut[i][0] * rho, p[1] - nOut[i][1] * rho]);
    const cx = Q.reduce((s, q) => s + q[0], 0) / M, cz = Q.reduce((s, q) => s + q[1], 0) / M;
    const anel = (fn) => { const r = []; for (let k = 0; k < M; k++) r.push(fn(k)); return r; };
    const grade = (t, lado) => anel((k) => { const a = cx + (Q[k][0] - cx) * t, b = cz + (Q[k][1] - cz) * t; return [a, f(a, b) + lado * (rho + (lado > 0 ? crown : crown * 0.25) * (1 - t * t)), b]; });
    const borda = (phi) => anel((k) => { const a = Q[k][0] + nOut[k][0] * rho * Math.cos(phi), b = Q[k][1] + nOut[k][1] * rho * Math.cos(phi); return [a, f(Q[k][0], Q[k][1]) + rho * Math.sin(phi), b]; });
    const montar = (centro, aneis, dirTeste) => {
      const pos = [centro[0], centro[1], centro[2]], idx = [];
      aneis.forEach((an) => an.forEach((v) => pos.push(v[0], v[1], v[2])));
      for (let k = 0; k < M; k++) idx.push(0, 1 + k, 1 + (k + 1) % M);
      for (let r = 0; r < aneis.length - 1; r++) for (let k = 0; k < M; k++) { const a = 1 + r * M + k, b = 1 + r * M + (k + 1) % M, c = 1 + (r + 1) * M + (k + 1) % M, d = 1 + (r + 1) * M + k; idx.push(a, d, b, b, d, c); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
      return conferirSentido(g, 0, dirTeste);
    };
    const cimaAneis = [], baixoAneis = [];
    for (let i = 1; i <= NR; i++) cimaAneis.push(grade(i / NR, 1));
    for (let j = 1; j <= J / 2; j++) cimaAneis.push(borda(Math.PI / 2 - j / J * Math.PI));
    for (let j = J / 2; j <= J; j++) baixoAneis.push(borda(Math.PI / 2 - j / J * Math.PI));
    for (let i = NR - 1; i >= 1; i--) baixoAneis.push(grade(i / NR, -1));
    baixoAneis.reverse();   /* do centro de baixo para a borda */
    const cC = [cx, f(cx, cz) + rho + crown, cz], cB = [cx, f(cx, cz) - rho - crown * 0.25, cz];
    return [montar(cC, cimaAneis, [0, 1, 0]), montar(cB, baixoAneis, [0, -1, 0])];
  }
  /** Perfil curvo y = g(w) parametrizado pelo comprimento de arco (s = 0 em w = 0): devolve s → { w, y, tw, ty } (ponto e tangente unitária). */
  function perfilArco(g, lim) {
    /* [253ª] lim: meia-largura amostrada — g pode não existir além dela (arco de círculo: raiz negativa → NaN em toda a chapa) */
    const L = lim || 0.7, ws = [], ss = []; let s = 0, wp = -L, yp = g(wp);
    for (let w = -L; w <= L + 1e-4; w += 0.002) { const y = g(w); s += Math.hypot(w - wp, y - yp); ws.push(w); ss.push(s); wp = w; yp = y; }
    const i0 = ws.findIndex((w) => w >= 0), s0 = ss[i0]; for (let i = 0; i < ss.length; i++) ss[i] -= s0;
    return (A) => {
      let lo = 0, hi = ss.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (ss[m] < A) lo = m; else hi = m; }
      const t = (A - ss[lo]) / ((ss[hi] - ss[lo]) || 1), w = ws[lo] + (ws[hi] - ws[lo]) * t, y = g(w), dy = (g(w + 1e-4) - g(w - 1e-4)) / 2e-4, l = Math.hypot(1, dy);
      return { w, y, tw: 1 / l, ty: dy / l };
    };
  }
  /** Recorta um polígono convexo [[A,B]…] na faixa lo ≤ A ≤ hi (Sutherland–Hodgman). */
  function recorteFaixa(poly, lo, hi) {
    const corta = (pts, dentro, x) => { const out = []; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length], ip = dentro(p), iq = dentro(q); if (ip) out.push(p); if (ip !== iq) { const t = (x - p[0]) / (q[0] - p[0]); out.push([x, p[1] + (q[1] - p[1]) * t]); } } return out; };
    return corta(corta(poly, (p) => p[0] >= lo, lo), (p) => p[0] <= hi, hi);
  }
  /** CHAPA CURVADA (concha de polipropileno): contorno convexo no plano A–B (A = sentido da curvatura, comprimento "planificado"), furos
   *  [[A,B]…], espessura e, curvatura mapa = perfilArco(g). Fatiada em tiras ao longo de A (cortes fora dos furos) para a curva ser lisa;
   *  as paredes internas das tiras ficam escondidas dentro da chapa. Saída: x = w (sentido curvo), y = altura (normal), z = −B. */
  function chapaCurva(T, contorno, furos, e, mapa, passo) {
    const as = contorno.map((p) => p[0]), amin = Math.min(...as), amax = Math.max(...as);
    const vaos = furos.map((f) => { const xs = f.map((p) => p[0]); return [Math.min(...xs) - 0.0015, Math.max(...xs) + 0.0015]; });
    const cortes = [amin - 1]; for (let a = amin + passo; a < amax - 0.002; a += passo / 4) { if (a - cortes[cortes.length - 1] < passo) continue; if (!vaos.some(([x0, x1]) => a > x0 && a < x1)) cortes.push(a); } cortes.push(amax + 1);
    const geos = [];
    for (let i = 0; i < cortes.length - 1; i++) {
      const lo = cortes[i], hi = cortes[i + 1], poly = recorteFaixa(contorno, lo, hi); if (poly.length < 3) continue;
      const sh = new T.Shape(poly.map((p) => new T.Vector2(p[0], p[1])));
      furos.forEach((f) => { const c = f.reduce((s, p) => s + p[0], 0) / f.length; if (c > lo && c < hi) sh.holes.push(new T.Path(f.map((p) => new T.Vector2(p[0], p[1])))); });
      const g = new T.ExtrudeGeometry(sh, { depth: e, bevelEnabled: false, curveSegments: 4 }), pos = g.attributes.position, nor = g.attributes.normal;
      for (let k = 0; k < pos.count; k++) {
        const A = pos.getX(k), B = pos.getY(k), h = pos.getZ(k) - e / 2, m = mapa(A), nA = nor.getX(k), nB = nor.getY(k), nH = nor.getZ(k);
        pos.setXYZ(k, m.w - m.ty * h, m.y + m.tw * h, -B);
        nor.setXYZ(k, nA * m.tw - nH * m.ty, nA * m.ty + nH * m.tw, -nB);
      }
      geos.push(g);
    }
    return geos;
  }
  const oval = (a, b, ra, rb, n) => { const p = []; for (let i = 0; i < (n || 14); i++) { const t = i / (n || 14) * Math.PI * 2; p.push([a + ra * Math.cos(t), b + rb * Math.sin(t)]); } return p; };
  const quadrado = (a, b, s) => [[a - s, b - s], [a + s, b - s], [a + s, b + s], [a - s, b + s]];
  /** Lado da prancheta (−1 = destro: à direita de quem senta, que olha para +z, fica em −x; +1 = canhoto). */
  const ladoPrancheta = (obj) => (obj && obj.ladoPrancheta === 'canhoto' ? 1 : -1);

  // ═══════════════════════════════ CADEIRA EMPILHÁVEL ("cadeira 1") ═══════════════════════════════
  /* [253ª] refeita pelo pedido: cada lateral é UM tubo em "U" invertido (pé da frente → trecho de cima a 44 cm, ao lado do assento e acima da
     face de baixo dele → pé de trás), sem a alça; duas travessas sob o assento perto dos pés (frente e trás) com ponteiras de borracha que saem
     para fora; assento mais fino com a frente e o fundo bem curvados; encosto mais largo que alto, no mesmo estilo; contracapa preta seguindo o
     contorno (embaixo do assento e atrás do encosto); duas hastes saem de baixo do assento por dentro, curvam e sobem atrás do encosto até o meio. */
  const CE = { w: 0.53, d: 0.53, h: 0.805 };
  function cadeiraEmpilhavel(P, c) {
    const { K, cor, T } = c, M = mk(P, c, CE.w, CE.h, CE.d), aco = K.pintado(PRETO), tec = K.tecido(cor || AZUL_TEC), capa = K.plastico(0x111214, 0.5), borr = K.borracha(0x0c0c0c), r = 0.011;
    /* [253ª] o trecho de cima do "U" (YT) fica na altura da metade de cima do assento — o tubo passa AO LADO do assento, acima da face de baixo
       (antes ficava embaixo); vai da frente do assento até o fundo dele (a curva de trás aparece logo atrás do assento, como na foto) */
    /* [264ª] "O 'U' invertido das laterais da cadeira tem a parte de baixo do 'U' um pouco menor": o trecho de cima (o "fundo" do U invertido)
       encurtou de 39 para 30,5 cm (zTF 0,21 → 0,17; zTB −0,18 → −0,135) — os pés continuam a 50,5 cm um do outro, então as pernas abrem mais */
    const X = 0.235, YT = 0.466, ZF = 0.2525, ZB = -0.2525, zTF = 0.17, zTB = -0.135, sc = { sx: M.sx, sy: M.sy, sz: M.sz };
    /* assento: almofada FINA (meia-espessura 1,5 cm) com a frente e o fundo bem curvados para baixo ("cascata") */
    const yA = 0.453, rhoA = 0.015;
    const fA = (a, b) => { const zf = b - 0.01; return zf > 0.08 ? -0.045 * Math.pow((zf - 0.08) / 0.13, 2) : zf < -0.08 ? -0.03 * Math.pow((-0.08 - zf) / 0.12, 2) : 0; };
    const yBaixoA = (b) => yA + fA(0, b) - rhoA - 0.0012;   /* face de baixo (contracapa) do assento em b */
    /* pernas: reta do pé até o começo da curva do "U" */
    const zPerna = (y, zTopo, zPe) => zPe + (zTopo - zPe) * (y - 0.006) / (YT - 0.006);
    [-1, 1].forEach((s) => {
      const x = s * X;
      tuboCantos(P, [[x, 0.006, ZF], [x, YT, zTF], [x, YT, zTB], [x, 0.006, ZB]], 0.05, r, aco, M.sx, M.sy, M.sz);   /* "U" invertido, sem alça */
      [ZF, ZB].forEach((z) => P.cil(0.0135 * M.sx, 0.0125 * M.sx, 0.014 * M.sy, x * M.sx, 0.007 * M.sy, z * M.sz, borr));   /* ponteiras dos pés */
    });
    /* duas travessas sob o assento, perto das pernas (dos lados do "U"), encostadas por baixo do assento; ponteiras de borracha nas pontas,
       que saem para fora das pernas */
    [[zTF, ZF, 0.9], [zTB, ZB, -0.9]].forEach(([zt, zp]) => {
      let y = 0.40; for (let k = 0; k < 4; k++) { const z = zPerna(y, zt, zp); y = Math.min(0.405, yBaixoA(Math.max(-0.19, Math.min(0.205, z))) - 0.0088); }
      const z = zPerna(y, zt, zp);
      /* [264ª] "As 2 hastes que se dispõem horizontalmente embaixo do assento são encostadas na parte de dentro do 'U', não ficam passando por
         dentro da própria haste que forma o 'U'": a travessa vai da face de DENTRO de um tubo à do outro (x = ±(X − r), 0,5 mm encaixada) e
         não tem mais as ponteiras que saíam para fora das pernas */
      /* [270ª] "As duas barras … devem ficar com as suas extremidades aparentes e com uma borracha na ponta. É como pegar as barras ir embaixo
         do assento, encostá-las pela parte de dentro do 'U' invertido e soldá-las ali": a travessa passa COLADA na perna pelo lado de dentro do
         "U" (atrás da perna da frente / à frente da de trás), soldada nela (cordão de solda), e as pontas passam 1,4 cm para fora do tubo com
         ponteira de borracha. */
      const rb = 0.009, dentro = zt > 0 ? -1 : 1, zb = z + dentro * (r + rb - 0.0008), xe = X + r + 0.014;
      M.tubo([[-xe, y, zb], [xe, y, zb]], rb, aco, { curvo: false });
      [-1, 1].forEach((sg) => {
        P.cil(0.0102 * M.sx, 0.0102 * M.sx, 0.016 * M.sx, sg * (xe + 0.006) * M.sx, y * M.sy, zb * M.sz, borr, { rz: Math.PI / 2, seg: 14 });   /* ponteira de borracha */
        P.cil(0.0098 * M.sx, 0.0098 * M.sx, 0.006 * M.sx, sg * (xe + 0.0145) * M.sx, y * M.sy, zb * M.sz, borr, { rz: Math.PI / 2, seg: 14 });   /* fundo arredondado da ponteira */
        P.esfera(0.0045 * M.sx, sg * X * M.sx, y * M.sy, (z + dentro * (r + 0.0005)) * M.sz, aco, { seg: 8, segV: 6 });   /* cordão de solda entre a travessa e a perna */
        P.esfera(0.0045 * M.sx, sg * X * M.sx, (y + 0.006) * M.sy, (z + dentro * (r + 0.0012)) * M.sz, aco, { seg: 8, segV: 6 });
      });
    });
    const [aC, aB] = almofada(T, contornoRet(-0.22, 0.22, -0.20, 0.22, 0.065, 6), fA, rhoA, 0.006);
    P.add(aC, tec, 0, yA * M.sy, 0, Object.assign({ tinta: true }, sc)); P.add(aB, capa, 0, yA * M.sy, 0, sc);   /* tecido em cima, contracapa preta embaixo (costura no meio da borda, sem sobreposição) */
    /* encosto: 44 × 31 cm (mais largo que alto), levemente envolvente (cilindro de pé) e com as bordas de cima e de baixo viradas para trás; ~10° */
    const rhoE = 0.016, fE = (a, b) => 0.3 * a * a - (Math.abs(b) > 0.1 ? 0.012 * Math.pow((Math.abs(b) - 0.1) / 0.055, 2) : 0);
    const [eC, eB] = almofada(T, contornoRet(-0.22, 0.22, -0.155, 0.155, 0.07, 6), fE, rhoE, 0.005);
    const rxE = Math.PI / 2 - 0.175, yE = 0.647, zE = -0.235, cE = Math.cos(rxE), sE = Math.sin(rxE);
    P.sub(0, yE * M.sy, zE * M.sz, { rx: rxE }, (Q) => { Q.add(eC, tec, 0, 0, 0, Object.assign({ tinta: true }, sc)); Q.add(eB, capa, 0, 0, 0, sc); });
    /* hastes do encosto (Ø 1,7 cm): saem de baixo do assento, por dentro, correm para trás rentes à contracapa, curvam por baixo da borda de trás
       do assento e sobem COLADAS na parte de trás do encosto até o meio dele (pontos calculados na própria superfície da contracapa) */
    const rs = 0.0085, costas = (a, b) => { const h = fE(a, b) - rhoE - rs + 0.0015; return [a, yE + h * cE - b * sE, zE + h * sE + b * cE]; };
    [-1, 1].forEach((s) => {
      const x = s * 0.16, pts = [[x, yBaixoA(0.07) - rs + 0.0015, 0.07], [x, yBaixoA(-0.09) - rs + 0.0015, -0.09], [x, 0.398, -0.218]];
      [0.155, 0.13, 0.1, 0.065, 0.03, 0].forEach((b) => pts.push(costas(x, b)));
      tuboCantos(P, pts, 0.03, rs, aco, M.sx, M.sy, M.sz);
    });
  }

  // ═══════════════════════════════ CADEIRA UNIVERSITÁRIA ("cadeira 2") ═══════════════════════════════
  /* [253ª] refeita pelo pedido: base = dois trapézios de tubo (um por lado), cada um com UM arredondamento por canto e a seção afinando/achatando
     nas dobras, sem sapatas; grade sob o assento com barra reta atrás e barra em "V" raso de fundo achatado na frente, as duas presas de um
     trapézio ao outro, e varetas finas trás–frente (5 ou 7, mesmo espaçamento); concha com o assento curvado (cede no meio e "língua" virada para
     baixo na frente e atrás) e o encosto curvo como um cilindro de pé, borda de cima em arco grande e de baixo em arco menor, com volumes nas
     laterais onde entram as hastes; furos ovais (1; 5; 4; 5; 4 no encosto e 5 no assento) ou quadrados (8; 8; 8; 8 e 8); prancheta no formato do
     desenho do usuário, com haste em L rente por baixo, duas hastes vindas de baixo do assento e a terceira da quina de cima da frente do
     trapézio; destro ou canhoto (obj.ladoPrancheta), padrão dos furos (obj.padraoFuros) e varetas (obj.varetasGrade). */
  const CU = { w: 0.59, d: 0.70, h: 0.83 }, CU_DZ = -0.05;
  function cadeiraUniversitaria(P, c) {
    const { K, cor, T, obj } = c, L = ladoPrancheta(obj), quad = !(obj && obj.padraoFuros === 'ovalado');
    const nVar = obj && (+obj.varetasGrade === 5 || +obj.varetasGrade === 7) ? +obj.varetasGrade : (quad ? 7 : 5);
    const DX = -L * 0.0645;   /* a prancheta sai 35,5 cm para um lado e a cadeira 22,6 para o outro: centraliza */
    const M0 = mk(P, c, CU.w, CU.h, CU.d), sx = M0.sx, sy = M0.sy, sz = M0.sz, sc = { sx, sy, sz };
    const aco = K.pintado(PRETO), pp = K.plastico(cor || AZUL_PP, 0.45), lam = K.plastico(CREME, 0.5), bordaPr = K.plastico(0xb9b3a0, 0.6), r = 0.011;
    const W = (x, y, z) => [(x + DX) * sx, y * sy, (z + CU_DZ) * sz];
    const tubo = (pts, rr, mat, rc) => tuboCantos(P, pts.map(([x, y, z]) => [x + DX, y, z + CU_DZ]), rc || 0.03, rr, mat, sx, sy, sz);
    const X = 0.215, YT = 0.43, YG = 0.25;
    /* trapézios laterais — [264ª] "O trapézio que forma as laterais da cadeira tem uma maior diferença entre o comprimento da base maior e o
       comprimento da base menor": chão z −0,30 … 0,26 (56 cm, antes 53) e topo a 43 cm z −0,13 … 0,15 (28 cm, antes 36) — diferença de 28 cm
       (antes 17); as pernas ficam mais inclinadas */
    const ZF0 = 0.26, ZT0 = -0.30, ZF1 = 0.15, ZT1 = -0.13;
    const zPF = (y) => ZF0 - (ZF0 - ZF1) * (y - r) / (YT - r), zPT = (y) => ZT0 + (ZT1 - ZT0) * (y - r) / (YT - r);
    [-1, 1].forEach((s) => {
      const g = tuboLaco(T, [[s * X, r, ZF0], [s * X, YT, ZF1], [s * X, YT, ZT1], [s * X, r, ZT0]], 0.05, r, 0.3);
      P.add(g, aco, DX * sx, 0, CU_DZ * sz, sc);
    });
    /* grade: barra reta atrás e "V" raso de fundo achatado na frente (de um trapézio ao outro) + varetas finas trás–frente */
    const zT = zPT(YG), zF = zPF(YG), xV = 0.07, fundoV = zF - 0.06;
    tubo([[-X, YG, zT], [X, YG, zT]], 0.0095, aco);
    tubo([[-X, YG, zF], [-xV, YG, fundoV], [xV, YG, fundoV], [X, YG, zF]], 0.0095, aco, 0.04);
    const zVde = (x) => (Math.abs(x) <= xV ? fundoV : fundoV + (Math.abs(x) - xV) / (X - xV) * (zF - fundoV));
    const esp = 0.055, yVar = YG + 0.0095 + 0.0035 - 0.0012;
    for (let i = 0; i < nVar; i++) {
      const x = (i - (nVar - 1) / 2) * esp, z0 = zT - 0.012, z1 = zVde(x) + 0.012;
      P.cil(0.0035 * sx, 0.0035 * sx, (z1 - z0) * sz, ...W(x, yVar, (z0 + z1) / 2), aco, { rx: Math.PI / 2, seg: 8 });
    }
    /* assento: chapa de 6 mm curvada — cede no meio e vira "língua" para baixo na frente e atrás */
    const gA = (z) => { const z1 = 0.13, d = 0.008, u = Math.abs(z) - z1; return u <= 0 ? d * (z / z1) * (z / z1) : d + 2 * d / z1 * u - (z > 0 ? 5.9 : 5.2) * u * u; };
    const furosA = []; if (quad) for (let i = 0; i < 8; i++) furosA.push(quadrado(-0.165, (i - 3.5) * 0.035, 0.0055)); else for (let i = 0; i < 5; i++) furosA.push(oval(-0.165, (i - 2) * 0.07, 0.009, 0.005));
    chapaCurva(T, contornoRet(-0.215, 0.225, -0.225, 0.225, 0.06, 6), furosA, 0.006, perfilArco(gA), 0.012).forEach((g) => { g.rotateY(-Math.PI / 2); P.add(g, pp, ...W(0, 0.4445, 0), Object.assign({ tinta: true }, sc)); });
    /* presilhas (pretas) entre o topo dos trapézios e o fundo do assento, onde a concha sobe por causa da curvatura */
    [-1, 1].forEach((s) => [-0.1, 0.1].forEach((z) => { const yb = 0.4445 + gA(z) - 0.003, y0 = YT + r - 0.003; P.caixa(0.026 * sx, (yb - y0 + 0.002) * sy, 0.03 * sz, ...W(s * X, (y0 + yb + 0.002) / 2, z), aco, { r: 0.004 }); }));
    /* encosto: borda de cima em arco de raio grande (0,75 m) e de baixo em arco menor (0,35 m); curvo como um cilindro de pé (R 0,55 m) */
    const RE = 0.55, gE = (u) => RE - Math.sqrt(RE * RE - u * u), cont = [];
    const vTopo = (u) => 0.15 - (0.75 - Math.sqrt(0.75 * 0.75 - u * u)), vBase = (u) => -0.15 + (0.35 - Math.sqrt(0.35 * 0.35 - u * u)), U = 0.21;
    for (let i = 0; i <= 12; i++) { const u = -U + i / 12 * 2 * U; cont.push([u, vBase(u)]); }
    for (let i = 0; i <= 12; i++) { const u = U - i / 12 * 2 * U; cont.push([u, vTopo(u)]); }
    const contE = []; cont.forEach((p, i) => {   /* quinas com um arredondamento pequeno (1,5 cm) */
      if (!(i === 0 || i === 12 || i === 13 || i === 25)) { contE.push(p); return; }
      const a = cont[(i + cont.length - 1) % cont.length], b = cont[(i + 1) % cont.length], la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
      const A = [p[0] + (a[0] - p[0]) / la * 0.015, p[1] + (a[1] - p[1]) / la * 0.015], B = [p[0] + (b[0] - p[0]) / lb * 0.015, p[1] + (b[1] - p[1]) / lb * 0.015];
      contE.push(A, [0.25 * A[0] + 0.5 * p[0] + 0.25 * B[0], 0.25 * A[1] + 0.5 * p[1] + 0.25 * B[1]], B);
    });
    const furosE = [];
    if (quad) [0.10, 0.065, 0.03, -0.005].forEach((v) => { for (let i = 0; i < 8; i++) furosE.push(quadrado((i - 3.5) * 0.035, v, 0.0055)); });
    else { furosE.push(oval(0, 0.108, 0.042, 0.011, 20)); [[0.06, 5], [0.02, 4], [-0.02, 5], [-0.06, 4]].forEach(([v, n]) => { for (let i = 0; i < n; i++) furosE.push(oval((i - (n - 1) / 2) * 0.07, v, 0.0055, 0.0095)); }); }
    const rxE = Math.PI / 2 - 0.17, yE = 0.68, zE = -0.238, mapaE = perfilArco(gE, 0.4);
    const geosE = chapaCurva(T, contE, furosE, 0.006, mapaE, 0.03);
    P.sub(...W(0, yE, zE), { rx: rxE }, (Q) => {
      geosE.forEach((g) => Q.add(g, pp, 0, 0, 0, Object.assign({ tinta: true }, sc)));
      /* volumes (encaixes) nas laterais, por trás, onde as hastes entram — [264ª] "Atrás do encosto, as partes plásticas que cobrem as 2
         hastes que sustentam o encosto deve ser 2x aquele tamanho": 22 cm de comprimento (antes 11), 4,4 × 3,2 cm de seção (antes 3 × 2,2);
         a boca de baixo continua no mesmo lugar (v = −0,10) e a capa sobe até v = +0,12 */
      /* [270ª] "A parte plástica de trás que cobre a haste metálica é um pouco menor, tendo a sua extremidade entre o furo de cima e o logo abaixo
         do encosto": a boca continua em v = −0,10 e a ponta de cima vai ao meio entre a 1ª e a 2ª fileira de furos (v = 0,0825 nos quadrados,
         0,084 nos ovais) → 18,3 cm */
      const vTopoCapa = quad ? (0.10 + 0.065) / 2 : (0.108 + 0.06) / 2, compCapa = vTopoCapa + 0.10, zCapa = -(vTopoCapa - 0.10) / 2;
      [-1, 1].forEach((s) => { const m = mapaE(s * 0.175); Q.caixa(0.044 * sx, 0.032 * sy, compCapa * sz, (m.w - m.ty * -0.017) * sx, (m.y + m.tw * -0.017) * sy, zCapa * sz, pp, { rz: Math.atan2(m.ty, m.tw), r: 0.01, tinta: true }); });
    });
    /* hastes do encosto: saem do topo do trapézio (por dentro), passam sob o fundo do assento e sobem até o fundo dos encaixes */
    const eul = new T.Euler(rxE, 0, 0);
    [-1, 1].forEach((s) => {
      const m = mapaE(s * 0.175), loc = (zl) => new T.Vector3(m.w - m.ty * -0.017, m.y + m.tw * -0.017, zl).applyEuler(eul);   /* z local = −v ([264ª] eixo da capa maior) */
      const boca = loc(0.115), dentro = loc(0.06);   /* a boca do encaixe fica em v = −0,10; a ponta da haste fica escondida dentro dele */
      tubo([[s * (X - 0.004), YT, -0.08], [s * 0.18, YT - 0.002, -0.14], [s * 0.178, YT + 0.004, -0.235], [boca.x, yE + boca.y, zE + boca.z], [dentro.x, yE + dentro.y, zE + dentro.z]], 0.0085, aco, 0.03);
    });
    /* prancheta (desenho do usuário: braço estreito atrás, diagonal e parte larga na frente), 30 × 56 cm, 1,8 cm, topo a 71 cm */
    const yP = 0.71, eP = 0.018, xo = L * 0.355, lx = (d) => xo - L * d;   /* d = distância a partir da borda de fora */
    const forma = [[0, -0.15], [0.113, -0.15], [0.113, -0.0], [0.30, 0.13], [0.30, 0.40], [0, 0.40]];
    const raios = [0.03, 0.03, 0.02, 0.025, 0.03, 0.03], pr = new T.Shape();
    forma.forEach((p, i) => {
      const a = forma[(i + 5) % 6], b = forma[(i + 1) % 6], la = Math.hypot(p[0] - a[0], p[1] - a[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), rr = Math.min(raios[i], la / 2.2, lb / 2.2);
      const A = [p[0] + (a[0] - p[0]) / la * rr, p[1] + (a[1] - p[1]) / la * rr], B = [p[0] + (b[0] - p[0]) / lb * rr, p[1] + (b[1] - p[1]) / lb * rr];
      const S = (q) => [(lx(q[0]) + DX) * sx, -(q[1] + CU_DZ) * sz];
      const SA = S(A), SP = S(p), SB = S(B); if (i === 0) pr.moveTo(SA[0], SA[1]); else pr.lineTo(SA[0], SA[1]); pr.quadraticCurveTo(SP[0], SP[1], SB[0], SB[1]);
    });
    pr.closePath();
    P.add(new T.ExtrudeGeometry(pr, { depth: (eP - 0.004) * sy, bevelEnabled: true, bevelThickness: 0.002 * sy, bevelSize: 0.002, bevelSegments: 2, curveSegments: 6 }).rotateX(-Math.PI / 2), lam, 0, (yP - eP + 0.002) * sy, 0, { tinta: true });
    /* haste em L rente por baixo (ao longo da borda de fora e da frente, curva arredondada) */
    const yL = yP - eP - 0.0085 + 0.0005;
    tubo([[lx(0.035), yL, -0.12], [lx(0.035), yL, 0.355], [lx(0.24), yL, 0.355]], 0.0085, aco, 0.06);
    /* duas hastes de baixo do assento até o L e a terceira da quina de cima da frente do trapézio */
    /* [253ª] as duas primeiras partem de BAIXO do assento (por dentro), cruzam o topo do trapézio e sobem até o L */
    [-0.09, 0.07].forEach((z) => tubo([[L * 0.1, YT, z], [L * X, YT - 0.001, z], [L * 0.275, YT - 0.004, z], [L * 0.32, 0.5, z], [lx(0.035), yL, z + 0.012], [lx(0.035), yP - eP + 0.004, z + 0.014]], 0.0085, aco, 0.04));
    /* [264ª] a 3ª haste sai da perna da frente do trapézio (agora mais inclinada), logo abaixo da quina de cima */
    { const z3 = zPF(0.412) - 0.004; tubo([[L * X, 0.412, z3], [L * 0.255, 0.47, Math.max(z3 + 0.05, 0.235)], [L * 0.27, 0.6, 0.31], [lx(0.12), yL, 0.355], [lx(0.12), yP - eP + 0.004, 0.356]], 0.0085, aco, 0.04); }
  }

  // ═══════════════════════════════ MESA 20 ("mesa 1") ═══════════════════════════════
  const M20 = { w: 0.805, d: 0.605, h: 0.735 };
  function pernaDupla(M, x, zFrenteDoPe, zPernaFrente, yPe, yTopo, compPe, mat, cap) {
    /* pé (2 × 4 cm, 2 de largura, 4 de altura) no sentido frente–trás + duas pernas 2 × 4 cm com 10,8 cm entre elas (18,8 de fora a fora) */
    M.box(x - 0.01, x + 0.01, 0, 0.04, zFrenteDoPe, zFrenteDoPe + compPe, mat, { tinta: true });
    [0, 0.148].forEach((dz) => M.box(x - 0.01, x + 0.01, 0.04, yTopo, zPernaFrente + dz, zPernaFrente + dz + 0.04, mat, { tinta: true }));
    if (cap) [zFrenteDoPe, zFrenteDoPe + compPe].forEach((z, i) => M.box(x - 0.0105, x + 0.0105, 0, 0.0405, i ? z : z - 0.004, i ? z + 0.004 : z, cap));   /* ponteiras */
  }
  function mesa20(P, c) {
    const { K, cor } = c, M = mk(P, c, M20.w, M20.h, M20.d), tampoM = K.plastico(cor || AZUL_TAMPO, 0.5), borr = K.borracha(0x101010), aco = K.pintado(PRETO), painel = K.plastico(0x5f74c4, 0.6);
    const yT = 0.735, e = 0.018, W2 = M20.w / 2, D2 = M20.d / 2, B = 0.003;
    /* tampo + borda de borracha preta (anel de 3 mm em volta) */
    const anel = M.ret(-W2, W2, -D2, D2, 0.035); M.furo(anel, -W2 + B, W2 - B, -D2 + B, D2 - B, 0.032);
    M.tampo(anel, yT + 0.0005, e + 0.001, borr);   /* [253ª] a borda sai 0,5 mm acima e abaixo do tampo (volume próprio, sem faces no mesmo plano) */
    M.tampo(M.ret(-W2 + B, W2 - B, -D2 + B, D2 - B, 0.032), yT, e, tampoM, { tinta: true });
    /* pernas duplas nos dois lados; a "frente" do usuário (lado do painel) é −z: 12,5 cm da ponta do pé até a perna da frente */
    const zPe = -0.265, zPerna = zPe + 0.125;
    [-1, 1].forEach((s) => pernaDupla(M, s * (W2 - 0.04), zPe, zPerna, 0.04, yT - e, 0.53, aco, borr));
    /* [253ª] travessa sob o tampo ligando as duas pernas de cada par (só entre elas — antes passava das pernas e ficava com as pontas no ar);
       0,6 mm mais estreita que a perna, para as faces laterais não coincidirem com as da perna */
    [-1, 1].forEach((s) => M.box(s * (W2 - 0.04) - 0.0094, s * (W2 - 0.04) + 0.0094, yT - e - 0.03, yT - e, zPerna + 0.04, zPerna + 0.148, aco));
    /* [253ª] painel: rente ao tampo, da perna da frente esquerda à da frente direita (lado da sala), encostado nas faces de dentro das pernas */
    M.box(-W2 + 0.05, W2 - 0.05, yT - e - 0.3, yT - e, zPerna + 0.012, zPerna + 0.028, painel, { tinta: true });
  }

  // ═══════════════════════════════ MESA 21 ("mesa 2") ═══════════════════════════════
  const M21 = { w: 1.4, d: 0.76, h: 0.742 };
  function mesa21(P, c) {
    const { K, cor } = c, M = mk(P, c, M21.w, M21.h, M21.d), mad = K.madeira(cor || 0x6b3a1e), madE = K.madeira(0x5a2f17);
    const yT = 0.742, e = 0.028, yS = yT - e, W2 = M21.w / 2, D2 = M21.d / 2;
    M.box(-W2, W2, yS, yT, -D2, D2, mad, { tinta: true });                                                   /* tampo 140 × 76 × 2,8 */
    const xIn = 1.226 / 2, xOut = xIn + 0.058, zIn = 0.32, zOut = zIn + 0.03;                                /* pernas 5,8 (comprido) × 3 (curto) */
    [-1, 1].forEach((sx) => [-1, 1].forEach((sz) => M.box(sx * xIn, sx * xOut, 0, yS, sz * zIn, sz * zOut, mad, { tinta: true })));
    const yH1 = 0.385, yH0 = yH1 - 0.058;
    [-1, 1].forEach((sx) => {
      const x0 = sx * (xIn + 0.018), x1 = sx * (xIn + 0.04);
      M.box(x0, x1, yH0, yH1, -zIn, zIn, madE, { tinta: true });                                            /* travessa do "H" (64 cm entre as pernas) */
      M.box(x0, x1, yS - 0.058, yS, -zIn, zIn, madE, { tinta: true });                                      /* travessa sob o tampo (barra de cima do "A") */
    });
    /* [253ª] sem as travessas ao longo do lado comprido sob o tampo (não existem); a tábua vai do tampo até a parte de baixo do "H" */
    const zT = -zIn + 0.208;                                                                                 /* tábua a 20,8 cm da perna da frente */
    M.box(-xIn - 0.018, xIn + 0.018, yH0, yS, zT, zT + 0.018, mad, { tinta: true });   /* [253ª] as pontas encostam nas travessas laterais (sem faces sobrepostas) */
  }

  // ═══════════════════════════════ MESA 22 ("mesa 3") ═══════════════════════════════
  /* [253ª] perfil do tampo como REVESTIMENTO com volume próprio (perfil em "C"): a aba de cima fica POR CIMA do tampo (sai 1,5 mm), a de baixo
     POR BAIXO, e a face da borda entre elas — peças que só encostam, sem faces no mesmo plano sobrepostas (era o z-fighting dos contornos
     pretos). Quinas do tampo com leve arredondamento (6 mm). Ponteiras maiores que a seção do pé, também nas pontas do "T" sob o tampo; as
     cantoneiras em L vão de dentro de um "T" ao outro, logo depois das ponteiras, com a aba horizontal virada para DENTRO. */
  const M22 = { w: 2.11, d: 0.83, h: 0.75 };
  function mesa22(P, c) {
    const { K, cor } = c, M = mk(P, c, M22.w, M22.h, M22.d), tampoM = K.plastico(cor || 0xe6dcc6, 0.55), perfil = K.pintado(0x2b2d31), aco = K.pintado(0x1d1e21), cap = K.plastico(0x111111, 0.6);
    const yT = 0.75, e = 0.038, W2 = M22.w / 2, D2 = M22.d / 2, t = 0.0015, aba = 0.015, rq = 0.006, yB = yT - e + t;   /* yB = face de baixo do miolo */
    const anel = (a0, a1) => { const s = M.ret(-W2 + a0, W2 - a0, -D2 + a0, D2 - a0, rq - a0); M.furo(s, -W2 + a1, W2 - a1, -D2 + a1, D2 - a1, Math.max(0.0006, rq - a1)); return s; };
    M.tampo(M.ret(-W2 + t, W2 - t, -D2 + t, D2 - t, rq - t), yT - t, e - 2 * t, tampoM, { tinta: true });   /* miolo do tampo */
    M.tampo(anel(0, t), yT - t, e - 2 * t, perfil);                                                          /* face da borda (entre as abas) */
    M.tampo(anel(0, aba), yT, t, perfil);                                                                    /* aba de cima, sobre o tampo */
    M.tampo(anel(0, aba), yB, t, perfil);                                                                    /* aba de baixo, sob o tampo */
    const xL = W2 - 0.303, yP = 0.052, yR = yB - 0.05;                                                        /* pernas a 30,3 cm da lateral */
    const ponteira = (x, z0, z1, y0, y1) => M.box(x - 0.0185, x + 0.0185, y0, y1, z0, z1, cap, { r: 0.002 });   /* [253ª] 3,7 × 5,7: maior que a seção 3 × 5, quinas boleadas */
    [-1, 1].forEach((s) => {
      const x = s * xL;
      M.box(x - 0.015, x + 0.015, 0.002, yP, -0.3, 0.3, aco, { tinta: true });                                /* pé (5 de altura × 3) */
      ponteira(x, -0.309, -0.3, 0, yP + 0.0055); ponteira(x, 0.3, 0.309, 0, yP + 0.0055);                     /* ponteiras de 0,9 cm → 61,8 cm */
      M.box(x - 0.015, x + 0.015, yP, yR, -0.025, 0.025, aco, { tinta: true });                               /* perna 5 × 3 */
      M.box(x - 0.015, x + 0.015, yR, yB, -0.201, 0.201, aco, { tinta: true });                              /* travessa do "T" (42 cm com as ponteiras) */
      ponteira(x, -0.21, -0.201, yR - 0.0065, yB - 0.0004); ponteira(x, 0.201, 0.21, yR - 0.0065, yB - 0.0004);   /* ponteiras das pontas do "T" (rentes ao tampo) */
    });
    M.box(-xL + 0.015, xL - 0.015, 0.12, 0.17, -0.015, 0.015, aco, { tinta: true });                            /* travessa baixa (5 × 3, a 12 cm) */
    /* cantoneiras em L (2,5 × 2,5 cm, chapa de 3 mm): de dentro de um "T" ao outro, logo depois das ponteiras; aba horizontal para dentro */
    [-1, 1].forEach((k) => {
      const zf = k * 0.2;                                                                                    /* face de fora da aba vertical (1 mm antes da ponteira) */
      M.box(-xL + 0.015, xL - 0.015, yB - 0.003, yB, Math.min(zf, zf - k * 0.025), Math.max(zf, zf - k * 0.025), aco);           /* aba horizontal */
      M.box(-xL + 0.015, xL - 0.015, yB - 0.025, yB - 0.003, Math.min(zf, zf - k * 0.003), Math.max(zf, zf - k * 0.003), aco);   /* aba vertical */
    });
  }

  // ═══════════════════════════════ MESA 23 ("mesa 4") ═══════════════════════════════
  /* [253ª] contornos pretos (fita de borda de 3 mm que sai 0,5 mm acima e abaixo) no tampo em U, na bandeja e nos dois tampos baixos; embaixo
     do tampo é branco; bandeja do teclado no mesmo estilo do U, presa por dois suportes em L no "vale" do U (sem as chapas pretas); pernas
     duplas mais para o meio do pé (como na foto); painel do meio sob o tampo de uma perna da frente à outra; os dois tampos baixos (iguais,
     um sobre o outro) ficam do lado de dentro do pé e atrás do painel, sem serem cortados pelas pernas. */
  const VAO23 = 0.46, M23 = { w: 0.35 + VAO23 + 0.35, d: 0.605, h: 0.733 };
  function mesa23(P, c) {
    const { K, cor } = c, M = mk(P, c, M23.w, M23.h, M23.d), branco = K.plastico(cor || BRANCO, 0.45), borda = K.plastico(0x1b1c1f, 0.5), aco = K.pintado(PRETO), borr = K.borracha(0x101010);
    const yT = 0.733, e = 0.025, W2 = M23.w / 2, D2 = M23.d / 2, V2 = VAO23 / 2, zV = D2 - 0.35, r = 0.035, B = 0.003;
    /* tampo em U (o vão entra 35 cm a partir da frente, lado de quem senta, +z); o = recuo (para a fita de borda) */
    const formaU = (o) => {
      const u = new c.T.Shape(), S = (x, z) => [x * M.sx, -z * M.sz];
      const cU = [[-W2 + o, -D2 + o, r - o], [W2 - o, -D2 + o, r - o], [W2 - o, D2 - o, r - o], [V2 + o, D2 - o, r - o], [V2 + o, zV - o, r + o], [-V2 - o, zV - o, r + o], [-V2 - o, D2 - o, r - o], [-W2 + o, D2 - o, r - o]], n = cU.length;
      cU.forEach((p, i) => {
        const a = cU[(i + n - 1) % n], b = cU[(i + 1) % n], la = Math.hypot(p[0] - a[0], p[1] - a[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), rr = Math.min(p[2], la / 2.2, lb / 2.2);
        const p0 = [p[0] + (a[0] - p[0]) / la * rr, p[1] + (a[1] - p[1]) / la * rr], p1 = [p[0] + (b[0] - p[0]) / lb * rr, p[1] + (b[1] - p[1]) / lb * rr];
        const A = S(...p0), C = S(p[0], p[1]), Bq = S(...p1); if (i === 0) u.moveTo(A[0], A[1]); else u.lineTo(A[0], A[1]); u.quadraticCurveTo(C[0], C[1], Bq[0], Bq[1]);
      });
      u.closePath(); return u;
    };
    const fitaU = formaU(0); fitaU.holes.push(new c.T.Path(formaU(B).getPoints(8).reverse()));
    M.tampo(formaU(B), yT, e, branco, { tinta: true });
    M.tampo(fitaU, yT + 0.0005, e + 0.001, borda);
    /* tampo retangular com fita de borda (bandeja e tampos baixos) */
    const tampoComFita = (x0, x1, z0, z1, rr, yTop, esp) => {
      const f = M.ret(x0, x1, z0, z1, rr); M.furo(f, x0 + B, x1 - B, z0 + B, z1 - B, rr - B);
      M.tampo(M.ret(x0 + B, x1 - B, z0 + B, z1 - B, rr - B), yTop, esp, branco, { tinta: true });
      M.tampo(f, yTop + 0.0005, esp + 0.001, borda);
    };
    /* bandeja do teclado no vão: 5,5 cm mais baixa, no mesmo estilo; dois suportes em L presos na borda do "vale" do U */
    const yb = yT - 0.055, eb = 0.018, zb0 = zV + 0.0045;
    tampoComFita(-V2 + 0.01, V2 - 0.01, zb0, D2 - 0.01, 0.03, yb, eb);
    [-1, 1].forEach((s) => {
      const x = s * (V2 - 0.08);
      M.box(x - 0.0125, x + 0.0125, yb - eb - 0.0035, yT - 0.003, zV + 0.0006, zV + 0.0036, aco);              /* aba vertical (encostada na borda do vale) */
      M.box(x - 0.0125, x + 0.0125, yb - eb - 0.0035, yb - eb - 0.0005, zV + 0.0036, zV + 0.13, aco);          /* aba horizontal (sob a bandeja) */
    });
    /* pernas duplas sob as abas, mais para o meio do pé (a "frente" do usuário, lado da sala, é −z) */
    /* [253ª] pé de 54 cm (−0,255 … 0,285) com o par de pernas por volta de 1/5 e 1/2 do pé (foto): perna da frente a 10 cm da ponta */
    const zPe = -0.255, zPerna = -0.155, xP = W2 - 0.06;
    /* [271ª] conferido com as fotos novas ("parte direita da mesa", "parte de baixo (direita da mesa)"): do lado dos tampos baixos (+x) o par
       de pernas fica na borda de DENTRO da aba (xR) e os dois tampos baixos ficam POR FORA dele, sob a aba, até perto da ponta do tampo;
       o tampo do meio apoia numa travessa preta horizontal que cruza as pernas na altura dele; uma CHAPA FINA de metal, à esquerda das duas
       tábuas, vai do tampo de baixo até a parte de baixo do tampo e as segura; o painel branco sob o tampo vai de um par de pernas ao outro e
       tem, na ponta da direita, o RECORTE curvo (a borda de baixo sobe numa curva côncava). Tacos pretos sob o tampo sobre cada par de pernas. */
    /* [272ª] "na lateral direita há apenas duas hastes (as pernas), por fora, como no lado esquerdo": o par de pernas da direita volta para
       xP (espelho da esquerda). As duas tábuas deitadas ficam POR DENTRO, encostadas nas pernas duplas da direita — uma perto do pé e a
       outra um pouco acima da borda de baixo da tábua lado-lado (o painel sob o tampo, que tem o recorte curvo justamente para ela passar);
       por dentro, uma haste bem fina e achatada, paralela às pernas, encosta nas tábuas. Sem pezinhos: as hastes laterais as sustentam. */
    pernaDupla(M, -xP, zPe, zPerna, 0.04, yT - e, 0.54, aco, borr);
    pernaDupla(M, xP, zPe, zPerna, 0.04, yT - e, 0.54, aco, borr);
    [-xP, xP].forEach((x) => M.box(x - 0.02, x + 0.02, yT - e - 0.035, yT - e, zPerna - 0.03, zPerna + 0.218, aco, { r: 0.004 }));   /* tacos sob o tampo */
    /* [275ª] as tábuas deitadas passam pela abertura do painel (22 cm): 21 cm de largura */
    /* [278ª] "as duas tábuas são mais largas de modo que a barra fina achatada que liga as duas encoste na lateral da abertura do U do tampo":
       a borda de dentro das tábuas vai até 3,5 mm além do vão (x = V2), e a barra (3 mm) fica com a face de dentro rente à lateral do vão do U
       (alinhada com a borda do tampo, encostada embaixo dele). As tábuas passam a ter (xb − V2 − 3,5 mm) ≈ 27,7 cm; a abertura do painel
       acompanha (1 cm de folga, como antes). */
    const xb = xP - 0.01, xa = V2 + 0.0035, za = zPerna - 0.06, zb = 0.27, yTb1 = 0.40;
    /* [275ª] medidas do usuário: a abertura do painel (na ponta da direita, embaixo) é RETANGULAR, de 22 cm × 8,5 cm, com um só arredondamento,
       o canto de dentro da tábua; e as laterais (o topo de 1,6 cm) são pretas: miolo preto com as duas faces brancas (0,6 mm) */
    { const x0 = -xP + 0.01, x1 = xP - 0.01, yA = yT - e - 0.32, yB2 = yT - e, wA = (x1 - xa) + 0.01 /* [278ª] era 22 cm */, hA = 0.085, rc = 0.03, xc = x1 - wA, sh = new c.T.Shape(), S = (x, y) => [x * M.sx, y * M.sy];
      sh.moveTo(...S(x0, yA)); sh.lineTo(...S(xc, yA)); sh.lineTo(...S(xc, yA + hA - rc)); sh.quadraticCurveTo(...S(xc, yA + hA), ...S(xc + rc, yA + hA));
      sh.lineTo(...S(x1, yA + hA)); sh.lineTo(...S(x1, yB2)); sh.lineTo(...S(x0, yB2)); sh.closePath();
      const z0 = zPerna + 0.02, ep = 0.016, ef = 0.0006;
      P.extrudar(sh, (ep - 2 * ef) * M.sz, 0, 0, z0 * M.sz, borda);   /* extrudar centraliza na espessura */
      [-1, 1].forEach((k) => P.extrudar(sh, ef * M.sz, 0, 0, (z0 + k * (ep / 2 - ef / 2)) * M.sz, branco, { tinta: true })); }
    tampoComFita(xa, xb, za, zb, 0.02, yTb1, 0.018);
    tampoComFita(xa, xb, za, zb, 0.02, 0.062, 0.018);
    /* haste bem fina e achatada, vertical, por dentro, encostada nas duas tábuas: do pé da tábua de baixo até o tampo
       [278ª] a maior medida da seção passa a 2/3 (3 cm → 2 cm), no mesmo centro; face de dentro em x = V2 (rente à lateral do vão do U) */
    M.box(xa - 0.0035, xa - 0.0005, 0.044, yT - e, (za + zb) / 2 + 0.065, (za + zb) / 2 + 0.085, aco);
  }

  function addModelos(tipo, modelos) { const d = REG[tipo]; if (!d) return; Object.assign(d.modelos, modelos); }
  addModelos('cadeira', {
    real_empilhavel_tecido: { rotulo: 'Cadeira empilhável — tubo de aço preto curvado, assento e encosto estofados em tecido azul', info: '50,5 cm entre os pés; 80,5 cm de altura; pernas de 50 cm (ao longo do tubo curvo)', w: CE.w, d: CE.d, h: CE.h, build: cadeiraEmpilhavel },
    real_universitaria: { rotulo: 'Cadeira universitária — concha azul com furos, prancheta em 3 hastes (destro ou canhoto), base em trapézio, grade porta-livros', info: 'Assento a 45 cm; prancheta a 71 cm; furos ovais ou quadrados e 5 ou 7 varetas na grade (escolha no painel)', w: CU.w, d: CU.d, h: CU.h, build: cadeiraUniversitaria },
  });
  /* [253ª] painel da cadeira: lado da prancheta (destro/canhoto) na universitária e na de auditório; padrão dos furos e varetas na universitária */
  { const d = REG.cadeira; if (d) { const h0 = d.painelExtra, w0 = d.wireExtra;
    const sel = (id, rot, val, ops) => `<label class="map-panel-field"><span>${rot}</span><select id="${id}">${ops.map(([v, t]) => `<option value="${v}" ${String(val) === String(v) ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`;
    d.painelExtra = (obj) => {
      const base = h0 ? (h0(obj) || '') : '', mod = OD.modeloDe(obj);
      if (mod !== 'real_universitaria' && mod !== 'real_auditorio_azul') return base;
      let html = sel('od-lado-prancheta', 'Lado da prancheta', obj.ladoPrancheta === 'canhoto' ? 'canhoto' : 'destro', [['destro', 'Destro (prancheta à direita)'], ['canhoto', 'Canhoto (prancheta à esquerda)']]);
      if (mod === 'real_universitaria') {
        html += sel('od-padrao-furos', 'Furos da concha', obj.padraoFuros === 'ovalado' ? 'ovalado' : 'quadrado', [['quadrado', 'Quadrados (8; 8; 8; 8 no encosto, 8 no assento)'], ['ovalado', 'Ovais (1; 5; 4; 5; 4 no encosto, 5 no assento)']]);
        html += sel('od-varetas-grade', 'Varetas da grade', +obj.varetasGrade === 5 || +obj.varetasGrade === 7 ? +obj.varetasGrade : 'auto', [['auto', 'Conforme os furos (7 quadrados, 5 ovais)'], [5, '5 varetas'], [7, '7 varetas']]);
      }
      return base + `<div class="map-panel-section"><div class="map-panel-section-title">🪑 Cadeira com prancheta</div>${html}</div>`;
    };
    d.wireExtra = (panel, obj, ctx, salvar) => {
      if (w0) w0(panel, obj, ctx, salvar);
      const liga = (id, fn) => { const s = panel.querySelector('#' + id); if (s) s.addEventListener('change', () => salvar(fn(s.value))); };
      liga('od-lado-prancheta', (v) => ({ ladoPrancheta: v }));
      liga('od-padrao-furos', (v) => ({ padraoFuros: v }));
      liga('od-varetas-grade', (v) => ({ varetasGrade: v === 'auto' ? null : +v }));
    };
  } }
  addModelos('mesa', {
    real_mesa20: { rotulo: 'Mesa 20 — escolar 80,5 × 60,5 cm, borda de borracha preta, perna dupla de aço e painel frontal', info: 'Topo a 73,5 cm; tampo 1,8 cm (cantos de raio 3,5 cm); pé de 53 cm', w: M20.w, d: M20.d, h: M20.h, build: mesa20 },
    real_mesa21: { rotulo: 'Mesa 21 — de professor em madeira, 140 × 76 cm, travessas em "H" e tábua sob o tampo', info: 'Topo a 74,2 cm; tampo 2,8 cm; 122,6 cm entre as pernas', w: M21.w, d: M21.d, h: M21.h, build: mesa21 },
    real_mesa22: { rotulo: 'Mesa 22 — 211 × 83 cm com perfil de metal na borda, pés em "T" e cantoneiras em L', info: 'Topo a 75 cm; tampo 3,8 cm; travessa baixa a 12 cm', w: M22.w, d: M22.d, h: M22.h, build: mesa22 },
    real_mesa23: { rotulo: 'Mesa 23 — de computador com tampo em U, bandeja de teclado rebaixada e tampos baixos para a CPU', info: 'Topo a 73,3 cm; abas de 35 cm; bandeja 5,5 cm mais baixa', w: M23.w, d: M23.d, h: M23.h, build: mesa23,
      vazio: (lx, lz, W, D) => Math.abs(lx) < VAO23 / 2 * W / M23.w && lz > D / 2 - 0.35 * D / M23.d },
  });
  window.ODMobiliarioReal4 = { CE, CU, M20, M21, M22, M23 };
})();
