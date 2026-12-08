/* =====================================================================================================================
 * js/piso-volumes.js — [291ª rodada, 26/10/2026] PISO: VOLUMES DE RECORTE (cilindro, esfera, cone, pirâmide, caixa).
 *
 * Pedido: "A sistemática de recorte deve ser expandida para volumes de recorte. Por exemplo, colocar um cilindro para ser recortado. Para todas
 * as formas, deve ser possível controlar dois eixos de giro (como pitch e yaw de câmera). Por padrão, já vem perpendicular ao piso. Fica três
 * métodos: perpendicular ao piso; perpendicular ao chão (pois o piso pode estar inclinado); e o inclinação livre [...]. Deve ter várias opções
 * de volume como cilindro, esfera, cone, pirâmide, caixa/cubo. Todas as formas devem poder ser modificáveis, por exemplo, achatar ou esticar
 * uma esfera [...]. Deve ter os ghosts dos volumes ao editá-los, na mesma sistemática de destaque que já tem, só que com outra cor."
 *
 *   • Dados: obj.pisoPoligono.volumes = [{ id, nome, on, forma: 'cilindro'|'esfera'|'cone'|'piramide'|'caixa', x, z (centro na planta, m, nas
 *     coordenadas do piso), y (altura do centro a partir da base do piso), dx, dy, dz (largura, altura, profundidade — esticar/achatar),
 *     topo (cone e pirâmide: 0 = ponta, 1 = sem afunilar), modo: 'piso' | 'chao' | 'livre', pitch, yaw (graus) }].
 *   • Orientação: 'piso' = eixo do volume na normal do piso (padrão); 'chao' = eixo na vertical do mundo (difere quando o piso foi inclinado em
 *     Transformação › giro X/Z); 'livre' = yaw (giro em volta da normal do piso) e pitch (inclinação a partir dela).
 *   • Corte (3D): os volumes são convexos — o piso é refeito com a face de cima menos a seção do volume na altura do topo, a face de baixo menos
 *     a seção na base, as laterais de sempre e, para cada volume, as PAREDES DO FURO: seções do volume em várias alturas da espessura
 *     (interseção das arestas da malha do volume com o plano + envoltória convexa) ligadas entre si; se o volume termina dentro da espessura
 *     (bacia — ex.: esfera que não atravessa), o fundo é fechado na última seção. Partes fora do piso ou dentro de recortes não aparecem.
 *   • 2D: a seção do topo é o "buraco" (escuro) e a da base fica tracejada; com o piso selecionado, o contorno projetado do volume inteiro
 *     aparece em magenta. 3D: ao editar um volume na janela, o GHOST dele (magenta translúcido com arestas) aparece no lugar.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const PC = window.PisoCustom; if (!PC) return;
  const FORMAS = { cilindro: 'Cilindro', esfera: 'Esfera / elipsoide', cone: 'Cone (ou tronco)', piramide: 'Pirâmide (ou tronco)', caixa: 'Caixa / cubo' };
  const MODOS = { piso: 'Perpendicular ao piso', chao: 'Perpendicular ao chão (vertical)', livre: 'Inclinação livre (pitch e yaw)' };
  const num = (v, d) => (Number.isFinite(+v) && v !== '' && v != null ? +v : d);
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const DEG = Math.PI / 180;

  /* ─────────────── quatérnios mínimos ─────────────── */
  const qMul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  const qEixo = (ax, ang) => { const s = Math.sin(ang / 2); return [ax[0] * s, ax[1] * s, ax[2] * s, Math.cos(ang / 2)]; };
  const qConj = (q) => [-q[0], -q[1], -q[2], q[3]];
  const qRot = (q, v) => { const p = qMul(qMul(q, [v[0], v[1], v[2], 0]), qConj(q)); return [p[0], p[1], p[2]]; };
  const qEulerXYZ = (x, y, z) => qMul(qMul(qEixo([1, 0, 0], x), qEixo([0, 1, 0], y)), qEixo([0, 0, 1], z));
  /** rotação mínima que leva (0,1,0) em u */
  const qDeCima = (u) => { const d = cl(u[1], -1, 1); if (d > 0.999999) return [0, 0, 0, 1]; if (d < -0.999999) return qEixo([1, 0, 0], Math.PI); const ax = [u[2], 0, -u[0]], l = Math.hypot(ax[0], ax[2]); return qEixo([ax[0] / l, 0, ax[2] / l], Math.acos(d)); };

  /** rotação do volume no referencial do piso */
  function rotacaoVolume(v, obj) {
    const modo = v.modo === 'chao' || v.modo === 'livre' ? v.modo : 'piso';
    if (modo === 'livre') return qMul(qEixo([0, 1, 0], num(v.yaw, 0) * DEG), qEixo([1, 0, 0], num(v.pitch, 0) * DEG));
    if (modo === 'chao') {
      /* vertical do mundo levada ao referencial do piso: q_mundo = extra(rotX, rotZ) · Ry(−ângulo) → u = q_mundo⁻¹ · (0,1,0) */
      const xf = (obj && obj.customMeshXform) || {}, qx = qEulerXYZ(+xf.rotX || 0, 0, +xf.rotZ || 0), qw = qMul(qx, qEixo([0, 1, 0], -(obj && obj.angulo || 0)));
      return qDeCima(qRot(qConj(qw), [0, 1, 0]));
    }
    return [0, 0, 0, 1];
  }

  /* ─────────────── malha (vértices + arestas) de cada forma, no referencial do piso ─────────────── */
  function malhaVolume(v, obj, lp) {
    const f = FORMAS[v.forma] ? v.forma : 'cilindro', rx = Math.max(0.005, num(v.dx, 0.5) / 2), ry = Math.max(0.005, num(v.dy, 0.6) / 2), rz = Math.max(0.005, num(v.dz, num(v.dx, 0.5)) / 2), topo = cl(num(v.topo, 0), 0, 1);
    const V = [], E = [], N = lp ? 12 : 40, add = (x, y, z) => { V.push([x, y, z]); return V.length - 1; }, ed = (a, b) => E.push([a, b]);
    const anel = (y, kx, kz, n, giro) => { const ids = []; for (let k = 0; k < n; k++) { const t = k / n * Math.PI * 2 + (giro || 0); ids.push(add(Math.cos(t) * kx, y, Math.sin(t) * kz)); } for (let k = 0; k < n; k++) ed(ids[k], ids[(k + 1) % n]); return ids; };
    const liga = (A, B) => { const n = A.length; for (let k = 0; k < n; k++) { ed(A[k], B[k]); ed(A[k], B[(k + 1) % n]); } };
    if (f === 'caixa') { const c = []; [-1, 1].forEach((sy) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sz]) => c.push(add(sx * rx, sy * ry, sz * rz)))); [0, 1, 2, 3].forEach((k) => { ed(c[k], c[(k + 1) % 4]); ed(c[4 + k], c[4 + (k + 1) % 4]); ed(c[k], c[4 + k]); }); }
    else if (f === 'cilindro') { liga(anel(-ry, rx, rz, N), anel(ry, rx, rz, N)); }
    else if (f === 'cone' || f === 'piramide') {
      const n = f === 'piramide' ? 4 : N, giro = f === 'piramide' ? Math.PI / 4 : 0, k = f === 'piramide' ? Math.SQRT2 : 1, A = anel(-ry, rx * k, rz * k, n, giro);
      if (topo > 0.001) liga(A, anel(ry, rx * k * topo, rz * k * topo, n, giro)); else { const ap = add(0, ry, 0); A.forEach((i) => ed(i, ap)); }
    } else {   /* esfera / elipsoide */
      const NL = lp ? 6 : 16, NP = lp ? 10 : 32, polos = [add(0, -ry, 0), add(0, ry, 0)], aneis = [];
      for (let i = 1; i < NL; i++) { const fi = -Math.PI / 2 + i / NL * Math.PI; aneis.push(anel(Math.sin(fi) * ry, Math.cos(fi) * rx, Math.cos(fi) * rz, NP)); }
      aneis[0].forEach((i) => ed(i, polos[0])); aneis[aneis.length - 1].forEach((i) => ed(i, polos[1])); for (let i = 0; i < aneis.length - 1; i++) liga(aneis[i], aneis[i + 1]);
    }
    const q = rotacaoVolume(v, obj), c = [num(v.x, 0), num(v.y, 0.1), num(v.z, 0)];
    const W = V.map((p) => { const r = qRot(q, p); return [r[0] + c[0], r[1] + c[1], r[2] + c[2]]; });
    return { V: W, E, q, c, forma: f };
  }
  /** envoltória convexa 2D (monotone chain) */
  function envoltoria(P) {
    if (P.length < 3) return [];
    const p = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], hi = [];
    for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 1e-12) lo.pop(); lo.push(q); }
    for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (hi.length >= 2 && cr(hi[hi.length - 2], hi[hi.length - 1], q) <= 1e-12) hi.pop(); hi.push(q); }
    const h = lo.slice(0, -1).concat(hi.slice(0, -1)); return h.length >= 3 && Math.abs(area(h)) > 1e-9 ? h : [];
  }
  const area = (r) => { let a = 0; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; };
  /** seção do volume no plano y = h → polígono convexo [[x, z]] (vazio se não corta) */
  function secao(M, h) {
    const pts = [];
    for (const [a, b] of M.E) { const A = M.V[a], B = M.V[b], fa = A[1] - h, fb = B[1] - h; if (fa === 0 && fb === 0) { pts.push([A[0], A[2]], [B[0], B[2]]); continue; } if ((fa <= 0 && fb >= 0) || (fa >= 0 && fb <= 0)) { const t = fa / (fa - fb || 1e-12); pts.push([A[0] + (B[0] - A[0]) * t, A[2] + (B[2] - A[2]) * t]); } }
    return envoltoria(pts);
  }
  const dentroAnel = (x, y, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if (((a[1] > y) !== (b[1] > y)) && (x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0])) c = !c; } return c; };
  const ativos = (obj) => ((obj && obj.pisoPoligono && obj.pisoPoligono.volumes) || []).filter((v) => v && v.on !== false);
  const espDe = (obj) => Math.max(0.01, (obj && obj.altura) || 0.2);

  /* ─────────────── geometria do piso com os volumes ─────────────── */
  function construir(floor, contorno, furos) {
    const T = floor.THREE, obj = floor.obj291, vols = floor.volumes291 || [], esp = floor.extrudeSettings.depth, lp = !!(window.LowPoly && window.LowPoly.ativo);
    const toA = (p) => (Array.isArray(p) ? p : [p.x, p.y]), C = contorno.map(toA), F = furos.map((f) => f.map(toA));
    const faces = PC.faces(C, F), PB = window.PolyBool2D, Ms = vols.map((v) => malhaVolume(v, obj, lp));
    const noMaterial = (x, z) =>   /* (no material = dentro do material do piso) */ faces.some((f) => dentroAnel(x, z, f.outer) && !f.holes.some((h) => dentroAnel(x, z, h)));
    const partes = [];
    const ccw = (pts) => (T.ShapeUtils.isClockWise(pts) ? pts.slice().reverse() : pts), cw = (pts) => (T.ShapeUtils.isClockWise(pts) ? pts : pts.slice().reverse());
    /* laterais (contorno e recortes): cada aresta é um retângulo (s ao longo da aresta, y na espessura) MENOS a seção de cada volume pelo plano
       vertical da aresta — um volume na borda do piso abre o entalhe também na lateral */
    {
      const pos = [], uv = []; let sAc = 0;
      faces.forEach((f) => [f.outer].concat(f.holes).forEach((ring) => {
        if (!ring || ring.length < 3) return;
        for (let i = 0; i < ring.length; i++) {
          const a = ring[i], b = ring[(i + 1) % ring.length], ex = b[0] - a[0], ez = b[1] - a[1], L = Math.hypot(ex, ez); if (L < 1e-6) continue;
          const tx = ex / L, tz = ez / L; let nx = tz, nz = -tx; const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; if (noMaterial(mx + nx * 1e-4, mz + nz * 1e-4)) { nx = -nx; nz = -nz; }   /* a normal aponta para FORA do material */
          const cortes = [];
          Ms.forEach((M) => {
            const pts = []; M.E.forEach(([i1, i2]) => { const A = M.V[i1], B = M.V[i2], da = (A[0] - a[0]) * nx + (A[2] - a[1]) * nz, db = (B[0] - a[0]) * nx + (B[2] - a[1]) * nz; if ((da <= 0 && db >= 0) || (da >= 0 && db <= 0)) { const t = Math.abs(da - db) < 1e-12 ? 0 : da / (da - db), P = [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t]; pts.push([(P[0] - a[0]) * tx + (P[2] - a[1]) * tz, P[1]]); } });
            const h = envoltoria(pts); if (h.length >= 3 && h.some((q) => q[0] > -0.001 && q[0] < L + 0.001) && h.some((q) => q[1] > -0.001 && q[1] < esp + 0.001)) cortes.push(h);
          });
          const ret = [[0, 0], [L, 0], [L, esp], [0, esp]];
          const fs = cortes.length && PB && PB.diferenca ? (PB.diferenca(ret, cortes) || [{ outer: ret, holes: [] }]) : [{ outer: ret, holes: [] }];
          const P3 = (q) => [a[0] + tx * q[0], q[1], a[1] + tz * q[0]];
          fs.forEach((g) => {
            if (!g.outer || g.outer.length < 3) return; const O = ccw(g.outer.map((q) => new T.Vector2(q[0], q[1]))), H = (g.holes || []).filter((h) => h && h.length >= 3).map((h) => cw(h.map((q) => new T.Vector2(q[0], q[1]))));
            let tris = []; try { tris = T.ShapeUtils.triangulateShape(O, H); } catch (e) { tris = []; } const todos = O.concat(...H);
            tris.forEach((t3) => {
              const A = P3([todos[t3[0]].x, todos[t3[0]].y]), B = P3([todos[t3[1]].x, todos[t3[1]].y]), Cc = P3([todos[t3[2]].x, todos[t3[2]].y]);
              const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = Cc[0] - A[0], vy = Cc[1] - A[1], vz = Cc[2] - A[2], cnx = uy * vz - uz * vy, cnz = ux * vy - uy * vx, ok = cnx * nx + cnz * nz >= 0;
              (ok ? [A, B, Cc] : [A, Cc, B]).forEach((p) => { pos.push(p[0], p[1], p[2]); uv.push(sAc + (p[0] - a[0]) * tx + (p[2] - a[1]) * tz, p[1]); });
            });
          });
          sAc += L;
        }
      }));
      if (pos.length) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); partes.push(g); }
    }
    /* face de cima e de baixo, menos as seções dos volumes no topo e na base */
    const tampa = (y, cima) => {
      const cortes = Ms.map((M) => secao(M, y)).filter((s) => s.length >= 3);
      faces.forEach((f) => {
        const fs = cortes.length ? (PB && PB.diferenca ? PB.diferenca(f.outer, f.holes.concat(cortes)) : null) || [{ outer: f.outer, holes: f.holes.concat(cortes) }] : [f];
        fs.forEach((g) => { if (!g.outer || g.outer.length < 3) return; const sgn = cima ? -1 : 1, sh = new T.Shape(ccw(g.outer.map((p) => new T.Vector2(p[0], sgn * p[1])))); (g.holes || []).forEach((h) => { if (h && h.length >= 3) sh.holes.push(new T.Path(cw(h.map((p) => new T.Vector2(p[0], sgn * p[1]))))); }); const sg = new T.ShapeGeometry(sh, 1); sg.rotateX(cima ? -Math.PI / 2 : Math.PI / 2); sg.translate(0, y, 0); uvXZ(sg); partes.push(sg.index ? sg.toNonIndexed() : sg); });
      });
    };
    tampa(esp, true); tampa(0, false);
    /* paredes do furo de cada volume */
    const NIV = lp ? 4 : 12, MR = lp ? 16 : 40;
    Ms.forEach((M, mi) => {
      let y0 = Infinity, y1 = -Infinity; M.V.forEach((p) => { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
      const niv = new Set(); for (let i = 0; i <= NIV; i++) niv.add(+(esp * i / NIV).toFixed(6)); [y0 + 1e-5, y1 - 1e-5].forEach((y) => { if (y > 0 && y < esp) niv.add(+y.toFixed(6)); });
      const L = [...niv].sort((a, b) => b - a).map((y) => ({ y, s: secao(M, y) }));
      const outros = Ms.filter((_, k) => k !== mi);
      const pos = [], uv = [];
      const reamostra = (S) => { const c = S.reduce((a, p) => [a[0] + p[0] / S.length, a[1] + p[1] / S.length], [0, 0]), out = []; for (let k = 0; k < MR; k++) { const t = k / MR * Math.PI * 2, dx = Math.cos(t), dz = Math.sin(t); let best = null; for (let i = 0; i < S.length; i++) { const a = S[i], b = S[(i + 1) % S.length], ex = b[0] - a[0], ez = b[1] - a[1], den = dx * ez - dz * ex; if (Math.abs(den) < 1e-14) continue; const wx = a[0] - c[0], wz = a[1] - c[1], tt = (wx * ez - wz * ex) / den, mu = (wx * dz - wz * dx) / den; if (tt >= 0 && mu >= -1e-9 && mu <= 1 + 1e-9 && (!best || tt > best)) best = tt; } out.push([c[0] + dx * (best || 0), c[1] + dz * (best || 0)]); } return { pts: out, c }; };
      const tri = (A, B, Cc, centro) => {
        const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = Cc[0] - A[0], vy = Cc[1] - A[1], vz = Cc[2] - A[2], nx = uy * vz - uz * vy, nz = ux * vy - uy * vx;
        const mx = (A[0] + B[0] + Cc[0]) / 3, mz = (A[2] + B[2] + Cc[2]) / 3, ok = nx * (centro[0] - mx) + nz * (centro[1] - mz) >= 0;   /* normal para dentro do furo (o vazio) */
        (ok ? [A, B, Cc] : [A, Cc, B]).forEach((p) => { pos.push(p[0], p[1], p[2]); uv.push(p[0] + p[2], p[1]); });
      };
      for (let i = 0; i < L.length - 1; i++) {
        const a = L[i], b = L[i + 1];
        if (a.s.length >= 3 && b.s.length >= 3) {
          const RA = reamostra(a.s), RB = reamostra(b.s), cen = [(RA.c[0] + RB.c[0]) / 2, (RA.c[1] + RB.c[1]) / 2], ym = (a.y + b.y) / 2;
          for (let k = 0; k < MR; k++) {
            const k2 = (k + 1) % MR, P1 = [RA.pts[k][0], a.y, RA.pts[k][1]], P2 = [RA.pts[k2][0], a.y, RA.pts[k2][1]], P3 = [RB.pts[k2][0], b.y, RB.pts[k2][1]], P4 = [RB.pts[k][0], b.y, RB.pts[k][1]];
            const mx = (P1[0] + P2[0] + P3[0] + P4[0]) / 4, mz = (P1[2] + P2[2] + P3[2] + P4[2]) / 4;
            if (!noMaterial(mx, mz)) continue;   /* fora do piso ou dentro de um recorte */
            if (outros.some((O) => { const so = secao(O, ym); return so.length >= 3 && dentroAnel(mx, mz, so); })) continue;   /* dentro de outro volume */
            tri(P1, P2, P3, cen); tri(P1, P3, P4, cen);
          }
        } else if (a.s.length >= 3 || b.s.length >= 3) {
          /* o volume termina dentro da espessura: fecha o fundo (ou o teto) da bacia na última seção */
          const S = a.s.length >= 3 ? a.s : b.s, y = a.s.length >= 3 ? a.y : b.y, cima = a.s.length >= 3;   /* bacia vinda de cima: fundo olhando para cima */
          const c = S.reduce((acc, p) => [acc[0] + p[0] / S.length, acc[1] + p[1] / S.length], [0, 0]); if (!noMaterial(c[0], c[1])) continue;
          for (let k = 0; k < S.length; k++) { const p = S[k], q2 = S[(k + 1) % S.length], A = [c[0], y, c[1]], B = [p[0], y, p[1]], Cc = [q2[0], y, q2[1]]; const ux = B[0] - A[0], uz = B[2] - A[2], vx = Cc[0] - A[0], vz = Cc[2] - A[2], ny = uz * vx - ux * vz; ((ny > 0) === cima ? [A, B, Cc] : [A, Cc, B]).forEach((pp) => { pos.push(pp[0], pp[1], pp[2]); uv.push(pp[0], pp[2]); }); }
        }
      }
      if (pos.length) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); g.userData.corte292 = 1; partes.push(g); }   /* [292ª] superfície do recorte (paredes do furo e fundo da bacia): concreto lavado */
    });
    return juntar(T, partes);
  }
  function fatia(T, g, start, count) {
    const out = new T.BufferGeometry(), src = g.index ? g.toNonIndexed() : g;
    ['position', 'normal', 'uv'].forEach((k) => { const a = src.attributes[k]; if (!a) return; out.setAttribute(k, new T.Float32BufferAttribute(a.array.slice(start * a.itemSize, (start + count) * a.itemSize), a.itemSize)); });
    return out;
  }
  function uvXZ(g) { const p = g.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i); uv[i * 2 + 1] = p.getZ(i); } g.setAttribute('uv', new g.attributes.position.constructor(uv, 2)); }
  function juntar(T, partes) {
    let n = 0; partes.forEach((g) => { if (!g.attributes.normal) g.computeVertexNormals(); n += g.attributes.position.count; });
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), crt = new Float32Array(n); let o = 0;   /* [292ª] crt: 1 = superfície de recorte */
    partes.forEach((g) => { const c = g.attributes.position.count; pos.set(g.attributes.position.array.subarray(0, c * 3), o * 3); nor.set(g.attributes.normal.array.subarray(0, c * 3), o * 3); if (g.attributes.uv) uv.set(g.attributes.uv.array.subarray(0, c * 2), o * 2); if (g.userData && g.userData.corte292) crt.fill(1, o, o + c); o += c; g.dispose(); });
    const out = new T.BufferGeometry(); out.setAttribute('position', new T.BufferAttribute(pos, 3)); out.setAttribute('normal', new T.BufferAttribute(nor, 3)); out.setAttribute('uv', new T.BufferAttribute(uv, 2)); out.setAttribute('corte292', new T.BufferAttribute(crt, 1)); out.computeBoundingSphere();
    return out;
  }

  /* ─────────────── ligação com o CustomFloor / 3D ─────────────── */
  const CF = window.CustomFloor;
  if (CF && CF.prototype && !CF.prototype._volumes291) {
    CF.prototype._volumes291 = true;
    const b0 = CF.prototype.buildGeometry;
    CF.prototype.buildGeometry = function (contorno = this.verticesContorno, furos = this.furos, flag2D = this.flag2D) {
      if (!flag2D && this.volumes291 && this.volumes291.length) { try { return construir(this, contorno, furos); } catch (e) { console.warn('[Piso 291] volumes de recorte:', e); } }
      return b0.call(this, contorno, furos, flag2D);
    };
  }
  const malhaDe = (eng, id) => (eng && eng._pickMeshes || []).find((m) => m.userData && m.userData.pisoCustom && m.userData.pick && m.userData.pick.ref && m.userData.pick.ref.id === id);
  const prep = (floor, obj) => { if (!floor || !obj) return; floor.obj291 = obj; floor.volumes291 = PC.tem(obj) ? ativos(obj) : []; };
  const def = window.ObjectTypes && ObjectTypes.get && ObjectTypes.get('piso');
  if (def && typeof def.buildMesh3D === 'function') {
    const bm0 = def.buildMesh3D;
    def.buildMesh3D = function (engine, obj) {
      const r = bm0.apply(this, arguments);
      try { if (PC.tem(obj) && ativos(obj).length) { const m = malhaDe(engine, obj.id); if (m) { prep(m.userData.pisoCustom, obj); m.userData.pisoCustom.updateVertices(obj.pisoPoligono.contorno, obj.pisoPoligono.furos, espDe(obj)); PC._pickDe(engine, m, obj, m.userData.pick); } } } catch (e) { console.warn('[Piso 291]', e); }
      return r;
    };
  }
  const a0 = PC.atualizar3D; PC.atualizar3D = function (engine, obj) { try { const m = malhaDe(engine, obj.id); if (m) prep(m.userData.pisoCustom, obj); } catch (e) { /* segue */ } return a0.apply(this, arguments); };
  const f0 = PC.forcar3D; PC.forcar3D = function (obj) { try { const eng = window.View3D && View3D._engine, m = obj && malhaDe(eng, obj.id); if (m) prep(m.userData.pisoCustom, obj); } catch (e) { /* segue */ } return f0.apply(this, arguments); };

  /* ─────────────── 2D (chamado de PC.draw2D; ctx no centro/rotação do piso, escala z px/m) ─────────────── */
  PC.desenharVolumes2D = function (renderer, ctx, obj, z, faces) {
    const L = ativos(obj); if (!L.length) return;
    const esp = espDe(obj), ativo = !!(window.PisoCustomEdit && PisoCustomEdit.ativo2D && PisoCustomEdit.ativo2D(renderer, obj)), sel = API.selecionado;
    const caminho = (pts) => PC.anel2D(renderer, ctx, pts, z);   /* [305ª] recortado na tela com zoom alto (pedido: "ao dar zoom, começa a travar conforme vai se chegando próximo do limite de zoom") */
    ctx.save(); ctx.beginPath(); faces.forEach((f) => [f.outer].concat(f.holes).forEach(caminho)); ctx.clip('evenodd');
    L.forEach((v) => {
      const M = malhaVolume(v, obj, false), sT = secao(M, esp), sB = secao(M, 0);
      if (sT.length >= 3) { ctx.beginPath(); caminho(sT); ctx.fillStyle = 'rgba(12,16,22,0.88)'; ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.8)'; ctx.lineWidth = 1; ctx.stroke(); }
      if (sB.length >= 3) { ctx.beginPath(); caminho(sB); ctx.setLineDash([4, 3]); ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1; ctx.stroke(); ctx.setLineDash([]); }
    });
    ctx.restore();
    if (ativo) L.forEach((v) => { const M = malhaVolume(v, obj, true), H = envoltoria(M.V.map((p) => [p[0], p[2]])); if (H.length < 3) return; ctx.save(); ctx.beginPath(); caminho(H); ctx.setLineDash([5, 4]); ctx.strokeStyle = sel && sel.id === obj.id && sel.vid === v.id ? '#f472b6' : 'rgba(244,114,182,.55)'; ctx.lineWidth = sel && sel.vid === v.id ? 2.2 : 1.2; ctx.stroke(); ctx.restore(); });
  };

  /* ─────────────── ghost 3D (ao editar na janela) ─────────────── */
  const GHOST = { t: 0, alvo: null };
  function ghostPasso() {
    const a = GHOST.alvo, eng = window.View3D && View3D._engine, aberto = a && a.panel.isConnected && a.panel.getClientRects().length > 0;
    const limpar = () => { if (!eng || !eng._group) return; const fora = []; eng._group.traverse((o) => { if (o.userData && o.userData.vol291Ghost) fora.push(o); }); fora.forEach((o) => { if (o.parent) o.parent.remove(o); o.traverse((x) => { if (x.geometry) x.geometry.dispose(); if (x.material) x.material.dispose(); }); }); };
    if (!aberto) { limpar(); clearInterval(GHOST.t); GHOST.t = 0; GHOST.alvo = null; API.selecionado = null; return; }
    if (!eng || !eng._group) return;
    const m = malhaDe(eng, a.id), obj = m && m.userData.pick.ref, sel = API.selecionado;
    const L = obj && PC.tem(obj) ? ativos(obj) : [], chave = JSON.stringify([sel && sel.vid, L, obj && obj.altura, obj && obj.customMeshXform, obj && obj.angulo]);
    const ja = m && m.children.find((x) => x.userData && x.userData.vol291Ghost); if (ja && ja.userData.chave === chave) return; limpar(); if (!m || !L.length) return;
    const T = eng.THREE, g = new T.Group(); g.userData = { vol291Ghost: true, chave, semPick: true };
    L.forEach((v) => {
      const forte = sel && sel.vid === v.id, M = malhaVolume(v, obj, false), pts = [];
      M.E.forEach(([i, j]) => { const A = M.V[i], B = M.V[j]; pts.push(new T.Vector3(A[0], A[1], A[2]), new T.Vector3(B[0], B[1], B[2])); });
      const ls = new T.LineSegments(new T.BufferGeometry().setFromPoints(pts), new T.LineBasicMaterial({ color: 0xf472b6, transparent: true, opacity: forte ? 0.9 : 0.3, depthTest: false })); ls.renderOrder = 1001; g.add(ls);
      if (forte) {   /* superfície translúcida: envoltória convexa em 3D aproximada pelas seções em várias alturas */
        let y0 = Infinity, y1 = -Infinity; M.V.forEach((p) => { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }); const n = 18, an = [];
        for (let i = 0; i <= n; i++) { const y = y0 + (y1 - y0) * (i === 0 ? 0.0005 : i === n ? 0.9995 : i / n), s = secao(M, y); if (s.length >= 3) an.push({ y, s }); }
        const pos = [], RM = 32, ra = (S) => { const c = S.reduce((acc, p) => [acc[0] + p[0] / S.length, acc[1] + p[1] / S.length], [0, 0]); return Array.from({ length: RM }, (_, k) => { const t = k / RM * Math.PI * 2, dx = Math.cos(t), dz = Math.sin(t); let best = 0; for (let i = 0; i < S.length; i++) { const p = S[i], q = S[(i + 1) % S.length], ex = q[0] - p[0], ez = q[1] - p[1], den = dx * ez - dz * ex; if (Math.abs(den) < 1e-14) continue; const wx = p[0] - c[0], wz = p[1] - c[1], tt = (wx * ez - wz * ex) / den, mu = (wx * dz - wz * dx) / den; if (tt >= 0 && mu >= -1e-9 && mu <= 1 + 1e-9) best = Math.max(best, tt); } return [c[0] + dx * best, c[1] + dz * best]; }); };
        for (let i = 0; i < an.length - 1; i++) { const A = ra(an[i].s), B = ra(an[i + 1].s), ya = an[i].y, yb = an[i + 1].y; for (let k = 0; k < RM; k++) { const k2 = (k + 1) % RM; pos.push(A[k][0], ya, A[k][1], A[k2][0], ya, A[k2][1], B[k2][0], yb, B[k2][1], A[k][0], ya, A[k][1], B[k2][0], yb, B[k2][1], B[k][0], yb, B[k][1]); } }
        const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
        const ms = new T.Mesh(sg, new T.MeshBasicMaterial({ color: 0xf472b6, transparent: true, opacity: 0.2, depthWrite: false, side: T.DoubleSide })); ms.renderOrder = 1000; g.add(ms);
      }
    });
    g.traverse((o) => { o.raycast = () => {}; o.frustumCulled = false; }); m.add(g); if (eng.requestRender) eng.requestRender();
  }

  /* ─────────────── janela de propriedades ─────────────── */
  let seq = 0; const uid = () => 'vol' + Date.now().toString(36).slice(-4) + (++seq).toString(36);
  const cm = (m) => Math.round((+m || 0) * 1000) / 10;
  function html(M, obj) {
    const L = (PC.tem(obj) && obj.pisoPoligono.volumes) || [], esp = espDe(obj), selV = API.selecionado && API.selecionado.id === obj.id ? API.selecionado.vid : null;
    const sel = (f, ops, v, dis, tit) => '<label class="map-panel-field" style="flex:1 1 46%;min-width:120px" title="' + (tit || '') + '"><span>' + f[1] + '</span><select data-vf="' + f[0] + '"' + (dis ? ' disabled' : '') + '>' + Object.keys(ops).map((k) => '<option value="' + k + '"' + (k === v ? ' selected' : '') + '>' + ops[k] + '</option>').join('') + '</select></label>';
    const nm = (f, rot, v, dis, tit, ex) => '<label class="map-panel-field" style="flex:1 1 30%;min-width:86px' + (dis ? ';opacity:.45' : '') + '" title="' + (tit || '') + '"><span>' + rot + '</span><input type="number" step="any" data-vf="' + f + '" value="' + v + '"' + (dis ? ' disabled' : '') + (ex || '') + '></label>';
    return (M._secaoHtml ? M._secaoHtml('🧊 Volumes de recorte (' + L.length + ')') : '<b>🧊 Volumes de recorte</b>')
      + (L.length ? '' : '<div style="font-size:11.5px;opacity:.7">Nenhum volume. "＋ Volume" põe um cilindro atravessando o piso no centro — troque a forma, as medidas e a orientação; o ghost magenta mostra o volume no 3D.</div>')
      + L.map((v) => {
        const livre = v.modo === 'livre', afunila = v.forma === 'cone' || v.forma === 'piramide';
        return '<div class="vol291" data-vid="' + v.id + '" style="border:1px solid ' + (selV === v.id ? '#f472b6' : 'rgba(148,163,184,.35)') + ';border-radius:8px;padding:6px;margin:4px 0">'
          + '<div style="display:flex;gap:6px;align-items:center;margin-bottom:4px"><input type="checkbox" data-vf="on"' + (v.on !== false ? ' checked' : '') + ' title="Ligado (desmarcado: o volume não corta)"><input type="text" data-vf="nome" value="' + String(v.nome || 'Volume').replace(/"/g, '&quot;') + '" style="flex:1;min-width:60px"><button type="button" class="btn sm secondary" data-vacao="ver" title="Destacar (ghost magenta no 3D e contorno no 2D)">🔍</button><button type="button" class="btn sm danger" data-vacao="rm" title="Excluir este volume (Ctrl+Z desfaz)">✕</button></div>'
          + '<div style="display:flex;flex-wrap:wrap;gap:4px 8px">'
          + sel(['forma', 'Forma'], FORMAS, v.forma || 'cilindro', false, 'Forma do volume que corta o piso')
          + sel(['modo', 'Orientação'], MODOS, v.modo || 'piso', false, 'Perpendicular ao piso (padrão): o eixo do volume na normal do piso. Perpendicular ao chão: na vertical do mundo (difere se o piso foi inclinado em Transformação). Livre: yaw e pitch')
          + nm('pitch', 'Pitch (°)', num(v.pitch, 0), !livre, 'Inclinação a partir da normal do piso (0° = perpendicular)', ' min="-180" max="180"')
          + nm('yaw', 'Yaw (°)', num(v.yaw, 0), !livre, 'Giro em volta da normal do piso (direção da inclinação)', ' min="-360" max="360"')
          + nm('x', 'Posição X (cm)', cm(v.x), false, 'Centro na largura do piso, a partir do centro do piso')
          + nm('z', 'Posição Z (cm)', cm(v.z), false, 'Centro na profundidade do piso, a partir do centro do piso')
          + nm('y', 'Altura do centro (cm)', cm(num(v.y, esp / 2)), false, 'Altura do centro do volume a partir da base do piso (metade da espessura = centrado)')
          + nm('dx', 'Largura (cm)', cm(num(v.dx, 0.5)), false, 'Medida no eixo X do volume — esticar/achatar', ' min="0.5"')
          + nm('dy', 'Altura (cm)', cm(num(v.dy, 0.6)), false, 'Medida no eixo do volume (o eixo que a orientação aponta)', ' min="0.5"')
          + nm('dz', 'Profundidade (cm)', cm(num(v.dz, num(v.dx, 0.5))), false, 'Medida no eixo Z do volume', ' min="0.5"')
          + nm('topo', 'Topo (%)', Math.round(num(v.topo, 0) * 100), !afunila, 'Cone e pirâmide: tamanho do topo em % da base (0 = ponta; 100 = sem afunilar)', ' min="0" max="100"')
          + '</div></div>';
      }).join('')
      + '<button type="button" class="btn sm secondary" data-vacao="novo" style="margin:4px 0" title="Acrescenta um volume (cilindro atravessando o piso, no centro)">＋ Volume</button>'
      /* [292ª] textura dos recortes e queda pelas aberturas */
      + '<div style="display:flex;flex-wrap:wrap;gap:4px 8px;align-items:center;margin-top:2px">'
      + '<label class="map-panel-field" style="flex:1 1 46%;min-width:140px" title="[292ª] Superfícies dos recortes (paredes dos furos dos volumes, fundo das bacias e paredes dos recortes 2D)"><span>Textura dos recortes</span><select data-p292="padraoCortes292"><option value=""' + (obj.padraoCortes292 !== 'igual' ? ' selected' : '') + '>Concreto lavado (padrão)</option><option value="igual"' + (obj.padraoCortes292 === 'igual' ? ' selected' : '') + '>Igual ao resto do piso</option></select></label>'
      + '<label style="flex:1 1 46%;min-width:140px;display:flex;gap:6px;align-items:center;font-size:12px" title="[292ª] No 3D, o personagem cai por uma abertura que atravessa o piso inteiro e em que ele cabe (folga de ~29 cm até a borda em toda a espessura). Bacias: o chão fica no fundo. Aberturas menores continuam sendo chão."><input type="checkbox" data-p292="quedaVolumes292"' + (obj.quedaVolumes292 !== false ? ' checked' : '') + '> Cair pelas aberturas</label>'
      + '</div>';
  }
  function ligar(M, panel, obj, box) {
    const cont = box || panel; if (!cont) return;
    const gravar = (rot, reabrir) => { try { M._saveMap(rot); } catch (e) { /* ignora */ } M._redrawDirty = true; try { PC.forcar3D(obj); } catch (e) { /* 3D fechado */ } if (reabrir) try { if (M._panelEl) M._openObjectPanel(obj); } catch (e) { /* ignora */ } };
    const lista = () => { if (!PC.tem(obj)) PC.tornarEditavel(obj); obj.pisoPoligono.volumes = obj.pisoPoligono.volumes || []; return obj.pisoPoligono.volumes; };
    const marcar = (vid) => { API.selecionado = { id: obj.id, vid }; GHOST.alvo = { panel, id: obj.id }; if (!GHOST.t) GHOST.t = setInterval(ghostPasso, 300); setTimeout(ghostPasso, 30); M._redrawDirty = true; cont.querySelectorAll('.vol291').forEach((c) => { c.style.borderColor = c.dataset.vid === vid ? '#f472b6' : 'rgba(148,163,184,.35)'; }); };
    cont.querySelectorAll('.vol291').forEach((card) => {
      const vid = card.dataset.vid, v = () => lista().find((q) => q.id === vid);
      card.addEventListener('focusin', () => marcar(vid)); card.addEventListener('pointerdown', () => marcar(vid));
      card.querySelectorAll('[data-vf]').forEach((el) => {
        const f = el.dataset.vf, ev = el.tagName === 'SELECT' || el.type === 'checkbox' ? 'change' : 'change';
        el.addEventListener(ev, () => {
          const it = v(); if (!it) return;
          if (f === 'on') it.on = el.checked; else if (f === 'nome') it.nome = el.value; else if (f === 'forma' || f === 'modo') it[f] = el.value;
          else { const n = parseFloat(el.value); if (!Number.isFinite(n)) return; it[f] = f === 'pitch' || f === 'yaw' ? n : f === 'topo' ? cl(n / 100, 0, 1) : (f === 'dx' || f === 'dy' || f === 'dz') ? Math.max(0.005, n / 100) : n / 100; }
          gravar('volume de recorte do piso', f === 'forma' || f === 'modo');
        });
      });
      card.querySelector('[data-vacao="ver"]').onclick = () => marcar(vid);
      card.querySelector('[data-vacao="rm"]').onclick = () => {
        const L = lista(), i = L.findIndex((q) => q.id === vid), tirado = L[i]; if (!tirado) return;
        const aplicar = (com) => { const L2 = lista(); if (com) L2.splice(Math.min(i, L2.length), 0, tirado); else { const k = L2.indexOf(tirado); if (k >= 0) L2.splice(k, 1); } gravar('volume de recorte do piso', true); };
        try { History.push({ label: 'Excluir volume de recorte', undo: () => aplicar(true), redo: () => aplicar(false) }); } catch (e) { /* ignora */ }
        aplicar(false);
      };
    });
    cont.querySelectorAll('[data-p292]').forEach((el) => el.addEventListener('change', () => {   /* [292ª] */
      const k = el.dataset.p292;
      if (k === 'quedaVolumes292') { if (el.checked) delete obj.quedaVolumes292; else obj.quedaVolumes292 = false; }
      else { if (el.value) obj[k] = el.value; else delete obj[k]; }
      gravar(k === 'quedaVolumes292' ? 'queda pelas aberturas do piso' : 'textura dos recortes do piso', false);
      try { const eng = window.View3D && View3D._engine; if (eng) aplicarCortes(eng, obj, 0); } catch (e) { /* 3D fechado */ }
    }));
    const bn = cont.querySelector('[data-vacao="novo"]');
    if (bn) bn.onclick = () => {
      const L = lista(), b = PC.bbox(obj), esp = espDe(obj), u = L[L.length - 1];
      const nv = u ? Object.assign({}, u, { id: uid(), nome: 'Volume ' + (L.length + 1), x: num(u.x, 0) + 0.6 }) : { id: uid(), nome: 'Volume 1', on: true, forma: 'cilindro', modo: 'piso', pitch: 0, yaw: 0, x: +((b.x0 + b.x1) / 2).toFixed(3), z: +((b.y0 + b.y1) / 2).toFixed(3), y: +(esp / 2).toFixed(4), dx: 0.5, dy: +(esp + 0.4).toFixed(3), dz: 0.5, topo: 0 };
      L.push(nv); API.selecionado = { id: obj.id, vid: nv.id }; gravar('volume de recorte do piso', true);
    };
  }

  /* ═══════════════════════════════ [292ª] RECORTES EM CONCRETO LAVADO + QUEDA PELAS ABERTURAS ═══════════════════════════════
   * Pedidos: "Os recortes devem ficar com a textura de concreto lavado." e "andar sobre um furo de volume deve fazer o personagem cair. Apenas
   * se tiver a abertura e for um tamanho suficiente para isto."
   *  • TEXTURA: a geometria do piso ganha o atributo `corte292` (1 nas paredes do furo e no fundo da bacia de cada volume e nas paredes dos
   *    recortes 2D — faces verticais em cima de uma aresta de recorte); o material do piso recebe um trecho de shader que, nessas faces, troca a
   *    cor pelo concreto lavado (o mesmo das laterais, PisosReferencia.concretoLado), com UV do mundo em metros (horizontal no fundo da bacia,
   *    ao longo da face × altura nas paredes) e sem o relevo do desenho de cima. Janela do piso › 🧊 › "Textura dos recortes" (padrão:
   *    concreto lavado; "Igual ao resto do piso" = como antes).
   *  • QUEDA: um ponto da planta só deixa de ser chão quando está numa ABERTURA que atravessa a laje inteira (dentro da seção do volume em
   *    todas as alturas da espessura — 13 níveis) e com folga de 0,9 × o raio do personagem até a borda em todos eles (a abertura precisa caber
   *    o personagem: ~58 cm). Bacia (volume que não atravessa) com folga: o chão fica no fundo dela. Abertura menor que o personagem: continua
   *    chão (como antes). Seções guardadas por piso (refeitas só quando os volumes mudam). Janela do piso › 🧊 › "Cair pelas aberturas".
   * ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════ */
  const QUEDA = { raio: () => 0.9 * ((window.View3D && View3D.PLAYER_RADIUS) || 0.32), N: 12 };
  const ptoArr = (p) => (Array.isArray(p) ? p : [p.x, p.y]);
  /** marca como recorte as faces verticais que estão sobre uma aresta de recorte 2D (furos/entalhes) */
  function marcarFuros(T, g, furos) {
    const P = g.attributes.position, N = g.attributes.normal; if (!P) return;
    let C = g.attributes.corte292; if (!C || C.count !== P.count) { C = new T.BufferAttribute(new Float32Array(P.count), 1); g.setAttribute('corte292', C); }
    const F = (furos || []).map((f) => f.map(ptoArr)).filter((f) => f.length >= 2); if (!F.length) return;
    const naAresta = (x, z) => { for (const f of F) for (let i = 0; i < f.length; i++) { const a = f[i], b = f[(i + 1) % f.length], ex = b[0] - a[0], ez = b[1] - a[1], L2 = ex * ex + ez * ez; let t = L2 > 0 ? ((x - a[0]) * ex + (z - a[1]) * ez) / L2 : 0; t = Math.max(0, Math.min(1, t)); if (Math.hypot(x - (a[0] + t * ex), z - (a[1] + t * ez)) < 2e-3) return true; } return false; };
    for (let i = 0; i < P.count; i += 3) {   /* por triângulo (geometria não indexada): os 3 vértices numa aresta de recorte e a face vertical */
      const ny = N ? Math.abs(N.getY(i)) : 0; if (ny > 0.5) continue;
      if (naAresta(P.getX(i), P.getZ(i)) && naAresta(P.getX(i + 1), P.getZ(i + 1)) && naAresta(P.getX(i + 2), P.getZ(i + 2))) { C.setX(i, 1); C.setX(i + 1, 1); C.setX(i + 2, 1); }
    }
    C.needsUpdate = true;
  }
  if (CF && CF.prototype && !CF.prototype._cortes292) {
    CF.prototype._cortes292 = true;
    const b1 = CF.prototype.buildGeometry;
    CF.prototype.buildGeometry = function (contorno = this.verticesContorno, furos = this.furos, flag2D = this.flag2D) {
      const g = b1.call(this, contorno, furos, flag2D);
      if (!flag2D && g && g.attributes && g.attributes.position && !g.index) { try { marcarFuros(this.THREE, g, furos); } catch (e) { /* segue sem a marcação */ } }
      return g;
    };
  }
  /** trecho de shader: faces marcadas (corte292) com o concreto lavado */
  function injetarCorte(T, mat, ligado) {
    if (!mat || Array.isArray(mat)) return;
    const ud = mat.userData || (mat.userData = {});
    if (ud.corte292 && !ud.corte292.mapa) delete ud.corte292;   /* [293ª] cópia de um material (clone): sem a textura e sem o onBeforeCompile — refaz */
    if (ud.corte292) { if (ud.corte292.off !== !ligado) { ud.corte292.off = !ligado; mat.needsUpdate = true; } return; }
    if (!ligado) return;
    const PRf = window.PisosReferencia; if (!PRf || !PRf.concretoLado) return;
    /* [293ª] "ao clicar em Aplicar em um dos cards, acaba travando a página": a textura ficava ENUMERÁVEL em material.userData — todo
       material.clone() (o "sem texturas" clona os materiais da cena inteira ao refazer a cena) faz JSON.stringify(userData), e o three.js
       serializava a textura do concreto como imagem (canvas.toDataURL) a cada clone: ~18 s travados no mapa do IF. Agora a textura fica numa
       propriedade não enumerável (fora do JSON). */
    ud.corte292 = { off: false }; Object.defineProperty(ud.corte292, 'mapa', { value: PRf.concretoLado(T), enumerable: false, writable: true, configurable: true });
    const ant = mat.onBeforeCompile, antKey = mat.customProgramCacheKey ? mat.customProgramCacheKey.bind(mat) : () => '';
    mat.onBeforeCompile = function (sh, r) {
      if (ant) ant.call(this, sh, r);
      const c = ud.corte292; if (!c || c.off) return;
      c.mapa.updateMatrix(); sh.uniforms.tCrt292 = { value: c.mapa }; sh.uniforms.mCrt292 = { value: c.mapa.matrix.clone() };
      sh.vertexShader = 'attribute float corte292;\nvarying float vCrt292; varying vec3 vPw292; varying vec3 vNw292;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vCrt292 = corte292; vPw292 = (modelMatrix * vec4(transformed, 1.0)).xyz; vNw292 = normalize(mat3(modelMatrix) * objectNormal);');
      sh.fragmentShader = 'uniform sampler2D tCrt292; uniform mat3 mCrt292; varying float vCrt292; varying vec3 vPw292; varying vec3 vNw292;\n'
        + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n  if (vCrt292 > 0.5) { vec3 n292 = normalize(vNw292); vec2 uv292 = abs(n292.y) > 0.7 ? vPw292.xz : vec2(abs(n292.x) > abs(n292.z) ? vPw292.z : vPw292.x, vPw292.y); diffuseColor.rgb = texture2D(tCrt292, (mCrt292 * vec3(uv292, 1.0)).xy).rgb; }');
      if (sh.fragmentShader.indexOf('#include <normal_fragment_maps>') >= 0) sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', 'vec3 nc292 = normal;\n#include <normal_fragment_maps>\n  if (vCrt292 > 0.5) normal = nc292;');
    };
    mat.customProgramCacheKey = () => antKey() + (ud.corte292 && !ud.corte292.off ? '|c292' : '');
    mat.needsUpdate = true;
  }
  const cortesLigados = (obj) => !!(obj && obj.padraoCortes292 !== 'igual' && PC.tem(obj) && ((obj.pisoPoligono.furos || []).length || ativos(obj).length));
  function aplicarCortes(engine, obj, n0) {
    if (!engine || !engine._group || !obj || !engine.THREE) return;
    const on = cortesLigados(obj), ch = engine._group.children;
    for (let i = n0 || 0; i < ch.length; i++) { const m = ch[i]; if (m.isMesh && m.userData && m.userData.pisoCustom && m.userData.pick && m.userData.pick.ref === obj) injetarCorte(engine.THREE, m.material, on); }
  }
  if (def && typeof def.buildMesh3D === 'function' && !def.buildMesh3D._c292) {
    const bm1 = def.buildMesh3D;
    def.buildMesh3D = function (engine, obj, perfil, baseY, wireframe) { const n0 = engine && engine._group ? engine._group.children.length : 0, r = bm1.apply(this, arguments); try { if (!wireframe) aplicarCortes(engine, obj, n0); } catch (e) { console.warn('[Piso 292] recortes', e); } return r; };
    def.buildMesh3D._c292 = true;
  }
  { const a1 = PC.atualizar3D; PC.atualizar3D = function (engine, obj) { const r = a1.apply(this, arguments); try { const m = malhaDe(engine, obj && obj.id); if (m) injetarCorte(engine.THREE, m.material, cortesLigados(obj)); } catch (e) { /* segue */ } return r; }; }

  /* ── queda pelas aberturas ── */
  const _niveis = new WeakMap();
  function niveisDe(obj) {
    const vs = ativos(obj); if (!vs.length) return null;
    const esp = espDe(obj), xf = obj.customMeshXform || {}, sig = JSON.stringify(vs) + '|' + esp + '|' + (+xf.rotX || 0) + ',' + (+xf.rotZ || 0);
    let c = _niveis.get(obj); if (c && c.sig === sig) return c;
    const Ms = vs.map((v) => malhaVolume(v, obj, false)), niv = [];
    for (let i = 0; i <= QUEDA.N; i++) { const y = esp * i / QUEDA.N; niv.push({ y, s: Ms.map((M) => secao(M, Math.min(esp - 1e-5, Math.max(1e-5, y)))) }); }
    c = { sig, niv, esp }; _niveis.set(obj, c); return c;
  }
  const distBorda = (x, z, r) => { let d = Infinity; for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length], ex = b[0] - a[0], ez = b[1] - a[1], L2 = ex * ex + ez * ez; let t = L2 > 0 ? ((x - a[0]) * ex + (z - a[1]) * ez) / L2 : 0; t = Math.max(0, Math.min(1, t)); d = Math.min(d, Math.hypot(x - (a[0] + t * ex), z - (a[1] + t * ez))); } return d; };
  /** altura (local, 0..espessura) do material sólido mais alto sob (lx, lz), descontando o que os volumes tiram com folga para o personagem;
   *  −1 = abertura que atravessa a laje (cai) */
  function topoSolido(obj, lx, lz, reta) {
    const c = niveisDe(obj); if (!c) return null;
    /* [293ª] "a queda ignora a inclinação de um piso girado": com o piso inclinado (Transformação › rotX/rotZ), a vertical do mundo por (x, z)
       atravessa a laje na diagonal — cada nível y da laje é cortado num ponto (lx, lz) diferente. `reta` = { p0: ponto da vertical no referencial
       do piso, u: direção da vertical do mundo no referencial do piso } (ver localDe3); sem ela, o piso está reto e o ponto é o mesmo em todos. */
    const pt = (nv) => { if (!reta || Math.abs(reta.u[1]) < 1e-6) return [lx, lz]; const s = (nv.y - reta.p0[1]) / reta.u[1]; return [reta.p0[0] + reta.u[0] * s, reta.p0[2] + reta.u[2] * s]; };
    const R = QUEDA.raio(), cavado = (nv) => { const [x, z] = pt(nv); return nv.s.some((s) => s.length >= 3 && dentroAnel(x, z, s) && distBorda(x, z, s) >= R); };
    let k = c.niv.length - 1; while (k >= 0 && cavado(c.niv[k])) k--;
    if (k < 0) return -1;
    return k === c.niv.length - 1 ? c.esp : c.niv[k].y;
  }
  const localDe = (o, x, y) => { const ang = o.angulo || 0, cs = Math.cos(-ang), sn = Math.sin(-ang), dx = x - o.x, dy = y - o.y; return [dx * cs - dy * sn, dx * sn + dy * cs]; };
  /** [293ª] vertical do mundo por (x, z) no referencial do piso INCLINADO: o motor gira o piso em torno do pé (obj.x, base, obj.y) com
   *  q = extra(rotX, rotZ) · Ry(−ângulo) (engine3d.js _applyObjectExtraTransform); local = q⁻¹ · (mundo − pé). Devolve null com o piso reto. */
  const localDe3 = (o, x, y) => {
    const xf = o.customMeshXform || {}; if (!(+xf.rotX) && !(+xf.rotZ)) return null;
    const q = qMul(qEulerXYZ(+xf.rotX || 0, 0, +xf.rotZ || 0), qEixo([0, 1, 0], -(o.angulo || 0))), qi = qConj(q);
    return { p0: qRot(qi, [x - o.x, 0, y - o.y]), u: qRot(qi, [0, 1, 0]) };
  };
  function instalarQueda() {
    const M = window.Mapping; if (!M || M._queda292) return !!(M && M._queda292); M._queda292 = true;
    const pf0 = M.pointInObjectFootprint, ot0 = M.objectTopHeightAt;
    M.pointInObjectFootprint = function (o, x, y) {
      const r = pf0.apply(this, arguments);
      if (!r || !o || o.quedaVolumes292 === false || !PC.tem(o) || !ativos(o).length) return r;
      try { const L = localDe(o, x, y), t = topoSolido(o, L[0], L[1], localDe3(o, x, y)); return t == null || t >= 0; } catch (e) { return r; }
    };
    if (typeof ot0 === 'function') M.objectTopHeightAt = function (o, x, y) {
      const r = ot0.apply(this, arguments);
      /* [293ª] "a queda ignora a inclinação de um piso girado": piso inclinado (Transformação › X/Z) — a altura do chão é onde a vertical do
         mundo por (x, z) fura a face de cima da laje inclinada (antes: a altura do piso reto, o personagem flutuava/afundava na rampa); com
         volumes, o nível sólido mais alto achado ao longo da mesma vertical */
      if (o && PC.tem(o) && Number.isFinite(r)) {
        const reta = localDe3(o, x, y);
        if (reta && Math.abs(reta.u[1]) > 0.2) {
          try {
            const esp = espDe(o), base = r - esp, L = localDe(o, x, y), vs = o.quedaVolumes292 !== false && ativos(o).length;
            const t = vs ? topoSolido(o, L[0], L[1], reta) : esp;
            if (t != null && t >= 0) return base + (t - reta.p0[1]) / reta.u[1];
          } catch (e) { /* segue */ }
        }
      }
      if (!o || o.quedaVolumes292 === false || !PC.tem(o) || !ativos(o).length || !Number.isFinite(r)) return r;
      try { const L = localDe(o, x, y), reta = localDe3(o, x, y), t = topoSolido(o, L[0], L[1], reta), esp = espDe(o); if (t != null && t >= 0 && t < esp - 1e-4) return r - (esp - t) / Math.max(0.2, reta ? Math.abs(reta.u[1]) : 1); } catch (e) { /* segue */ }   /* [293ª] inclinado: a distância na vertical do mundo entre dois níveis é Δy / cos */
      return r;
    };
    return true;
  }
  if (!instalarQueda()) document.addEventListener('DOMContentLoaded', instalarQueda);

  const API = { FORMAS, MODOS, malhaVolume, secao, construir, html, ligar, ativos, selecionado: null, ghostPasso, topoSolido, injetarCorte, cortesLigados, localDe3 };   /* [292ª] + topoSolido, injetarCorte, cortesLigados */
  window.PisoVolumes291 = API;
})();
