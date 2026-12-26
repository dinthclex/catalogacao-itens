/* js/objetos/dutos-377-malha.js — [377ª rodada, lote 7] REDE DE DUTOS DO AR CENTRAL: a malha 3D (window.Dutos377M)
 *
 * Desenha as peças calculadas em dutos-377-nucleo.js com as medidas de obra: chapa com flange de encaixe a cada 1,20 m, cantoneira de apoio com
 * dois tirantes de 3/8" a cada 2,40 m, curva com raio do eixo igual à largura (raio longo) e lâminas direcionadoras nas grandes, sapata de 45° nas
 * derivações, colarinho com registro + flexível Ø 20 cm nos difusores, moldura onde o duto atravessa uma parede e, na laje, luva com damper
 * corta-fogo e cantoneiras de apoio. Tudo com volume fechado (sem faces abertas) e fundido por material: uma rede de 200 peças = 8 a 10 malhas.
 */
(function () {
  'use strict';
  const N = () => window.Dutos377N;
  const TAU = Math.PI * 2;

  /** Casca que liga anéis retangulares {p, s, n, w, h}. suave = normais dos anéis (curvas); senão, normal de cada face. */
  function casca(T, aneis, op) {
    op = op || {}; const { soma, sub, cruz, mod, esc } = N(), pos = [], nor = [], uv = [], esU = op.uv || 0.6;
    const q = (a) => { const s = a.w / 2, h = a.h / 2, C = (i, j) => soma(soma(a.p, a.s, i * s), a.n, j * h); return [C(-1, -1), C(1, -1), C(1, 1), C(-1, 1)]; };
    const tri = (A, B, C, na, nb, nc, ua, ub, uc) => { pos.push(...A, ...B, ...C); nor.push(...na, ...nb, ...nc); uv.push(...ua, ...ub, ...uc); };
    const quad = (A, B, C, D, n1, n2, u1, u2, v1, v2) => { tri(A, B, C, n1, n2, n2, [u1, v1], [u2, v1], [u2, v2]); tri(A, C, D, n1, n2, n1, [u1, v1], [u2, v2], [u1, v2]); };
    let u = 0; for (let k = 0; k < aneis.length - 1; k++) {
      const a = aneis[k], b = aneis[k + 1], A = q(a), B = q(b), du = mod(sub(b.p, a.p)) / esU; const dirs = [[0, 1, (x) => esc(x.n, -1), a.w], [1, 2, (x) => x.s, a.h], [2, 3, (x) => x.n, a.w], [3, 0, (x) => esc(x.s, -1), a.h]];
      dirs.forEach(([i, j, fn, med]) => { let n1, n2; if (op.suave) { n1 = fn(a); n2 = fn(b); } else { const c = cruz(sub(B[i], A[i]), sub(A[j], A[i])), m = mod(c) || 1; let nn = esc(c, 1 / m); const ref = fn(a); if (nn[0] * ref[0] + nn[1] * ref[1] + nn[2] * ref[2] < 0) nn = esc(nn, -1); n1 = n2 = nn; }
        quad(A[i], B[i], B[j], A[j], n1, n2, u, u + du, 0, med / esU); }); u += du;
    }
    const tampa = (a, sinal) => { const A = q(a), t = esc(cruz(a.n, a.s), sinal), w = a.w / esU, h = a.h / esU; tri(A[0], A[1], A[2], t, t, t, [0, 0], [w, 0], [w, h]); tri(A[0], A[2], A[3], t, t, t, [0, 0], [w, h], [0, h]); };
    if (!op.semTampas) { tampa(aneis[0], op.inv ? 1 : -1); tampa(aneis[aneis.length - 1], op.inv ? -1 : 1); }
    /* sentido dos triângulos pela normal (frente para fora) */
    for (let i = 0; i < pos.length; i += 9) { const A = pos.slice(i, i + 3), B = pos.slice(i + 3, i + 6), C = pos.slice(i + 6, i + 9), c = cruz(sub(B, A), sub(C, A)), nm = [nor[i] + nor[i + 3] + nor[i + 6], nor[i + 1] + nor[i + 4] + nor[i + 7], nor[i + 2] + nor[i + 5] + nor[i + 8]]; if (c[0] * nm[0] + c[1] * nm[1] + c[2] * nm[2] < 0) { for (let j = 0; j < 3; j++) { pos[i + 3 + j] = C[j]; pos[i + 6 + j] = B[j]; const t = nor[i + 3 + j]; nor[i + 3 + j] = nor[i + 6 + j]; nor[i + 6 + j] = t; } const j2 = i / 9 * 6; for (let j = 0; j < 2; j++) { const t = uv[j2 + 2 + j]; uv[j2 + 2 + j] = uv[j2 + 4 + j]; uv[j2 + 4 + j] = t; } } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    const n = pos.length / 3, ix = new Array(n); for (let i = 0; i < n; i++) ix[i] = i; g.setIndex(ix); return g;
  }
  const anel = (f, w, h) => ({ p: f.p, s: N().lado(f), n: f.n, w: w == null ? f.w : w, h: h == null ? f.h : h });
  /** Caixa no quadro f: centro em (a ao longo do ar, b para a direita, c para cima), medidas L × w × h. */
  function caixaEm(T, f, a, b, c, L, w, h, uv) { const { soma, lado } = N(), s = lado(f), p = soma(soma(soma(f.p, f.t, a - L / 2), s, b), f.n, c); return casca(T, [{ p, s, n: f.n, w, h }, { p: soma(p, f.t, L), s, n: f.n, w, h }], { uv }); }
  function cilEntre(T, A, B, r, seg, r2) { const { sub, mod } = N(), d = sub(B, A), L = mod(d), g = new T.CylinderGeometry(r2 == null ? r : r2, r, L, seg || 8); const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(d[0] / L, d[1] / L, d[2] / L)); g.applyQuaternion(q); g.translate((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2); return g; }

  /**
   * P = Pecas do objeto; perc = percorrer(...). op: { K, T, mats: { chapa, galv, ferro, flex, branco, lona, vermelho, aviso }, vis(k), geo: { H, teto, forro, base },
   * paredes: [{ x1, z1, x2, z2, esp, y0, y1 }] (locais), semSuporte, fantasma }
   */
  function desenhar(P, perc, op) {
    const { T } = op, M = op.mats, { soma, sub, dot, mod, lado, esc, girar, cruz } = N(), G = op.geo, por = (g, m) => { if (g) P.add(g, m, 0, 0, 0, { semArred: true }); };
    const cx = (f, a, b, c, L, w, h, m) => por(caixaEm(T, f, a, b, c, L, w, h), m), pt = (f, a, b, c) => soma(soma(soma(f.p, f.t, a), lado(f), b), f.n, c);
    const andar = (y) => Math.floor((y + 0.02) / G.H), tetoDe = (y) => andar(y) * G.H + G.teto, forroDe = (y) => (G.forro == null ? null : andar(y) * G.H + G.forro);
    const horiz = (f) => Math.abs(f.t[1]) < 0.3;
    /* [378ª] a flange passa 0,8 mm da ponta do duto: as duas faces no mesmo plano brigavam na tela */
    const flange = (f, a, w, h) => cx(f, a, 0, 0, 0.03, (w == null ? f.w : w) + 0.044, (h == null ? f.h : h) + 0.044, M.galvF || M.galv);
    const suporte = (f, a) => {   /* cantoneira por baixo e 2 tirantes até a laje de cima */
      if (op.semSuporte || op.fantasma || !horiz(f)) return; const tt = tetoDe(f.p[1]), yb = f.p[1] - f.h / 2; if (tt - yb < 0.05) return;
      cx(f, a, 0, -f.h / 2 - 0.006, 0.04, f.w + 0.14, 0.012, M.ferro); [-1, 1].forEach((k) => { const p = pt(f, a, k * (f.w / 2 + 0.05), 0), topo = Math.max(tt, f.p[1] + f.h / 2 + 0.02); por(cilEntre(T, [p[0], yb - 0.03, p[2]], [p[0], topo, p[2]], 0.0048, 6), M.ferro); por(cilEntre(T, [p[0], yb - 0.022, p[2]], [p[0], yb - 0.012, p[2]], 0.011, 6), M.ferro); });
    };
    const corpo = (f, L) => { por(casca(T, [anel(f), anel(Object.assign({}, f, { p: soma(f.p, f.t, L) }))]), M.chapa); };
    /** Difusor quadrado 4 vias (ou grelha de retorno tipo colmeia) no ponto (x, z) com a face no forro y; o colarinho sobe até yDuto. */
    const difusor = (x, y, z, yDuto, ret, R) => {
      const Q = P; Q.caixa(0.6, 0.012, 0.6, x, y + 0.006, z, M.branco, { semArred: true });
      if (ret) { for (let i = 0; i < 12; i++) { Q.caixa(0.52, 0.018, 0.006, x, y - 0.009, z - 0.25 + i * 0.0455, M.branco, { semArred: true }); Q.caixa(0.006, 0.0176, 0.52, x - 0.25 + i * 0.0455, y - 0.009, z, M.branco, { semArred: true }); } } else for (let k = 0; k < 4; k++) Q.caixa(0.48 - 0.1 * k, 0.012, 0.48 - 0.1 * k, x, y - 0.004 - 0.008 * k, z, M.branco, { semArred: true });
      const falta = yDuto - y - 0.012; if (falta > 0.02) { const hp = Math.min(0.16, falta); Q.caixa(0.42, hp, 0.42, x, y + 0.012 + hp / 2, z, M.galv, { semArred: true }); if (falta - hp > 0.005) Q.cil(R || 0.1, R || 0.1, falta - hp + 0.004, x, y + 0.012 + hp + (falta - hp) / 2, z, M.galv, { seg: 18 }); }
      const gt = P.sub(x, y - 0.03, z, {}, () => {}); gt.userData.acc362term = ret ? 'retorno' : 'difusor';
    };
    const grelha = (f, w, h, ret) => {
      cx(f, 0.012, 0, 0, 0.024, w + 0.08, h + 0.08, M.branco); const n = Math.max(3, Math.round(h / 0.03)); for (let i = 0; i < n; i++) { const c = -h / 2 + (i + 0.5) * h / n; cx(f, 0.032, 0, c, 0.022, w, 0.005, M.branco); } [-1, 1].forEach((k) => cx(f, 0.032, k * w / 2, 0, 0.022, 0.012, h, M.branco));
      const p = pt(f, 0.05, 0, 0), gt = P.sub(p[0], p[1], p[2], { ry: Math.atan2(-f.t[2], f.t[0]) }, () => {}); gt.userData.acc362term = ret ? 'retorno' : 'grelha';
    };
    /** Onde o trecho reto atravessa paredes (moldura) e lajes (luva com damper corta-fogo). */
    const travessias = (f, L, it) => {
      if (op.fantasma) return; const B = soma(f.p, f.t, L);
      if (horiz(f)) (op.paredes || []).forEach((w) => { if (f.p[1] + f.h / 2 < w.y0 || f.p[1] - f.h / 2 > w.y1) return; const dx = w.x2 - w.x1, dz = w.z2 - w.z1, Lw = Math.hypot(dx, dz); if (Lw < 0.05) return; const nx = -dz / Lw, nz = dx / Lw, dA = (f.p[0] - w.x1) * nx + (f.p[2] - w.z1) * nz, dB = (B[0] - w.x1) * nx + (B[2] - w.z1) * nz; if (dA * dB >= 0 || Math.abs(dA - dB) < 0.05) return;
        const k = dA / (dA - dB), x = f.p[0] + (B[0] - f.p[0]) * k, z = f.p[2] + (B[2] - f.p[2]) * k, u = ((x - w.x1) * dx + (z - w.z1) * dz) / (Lw * Lw); if (u < -0.02 || u > 1.02) return; const a = L * k, incl = Math.abs(f.t[0] * nx + f.t[2] * nz) || 1, e = (w.esp || 0.15) / 2 / incl; if (incl < 0.6) return;
        [-1, 1].forEach((sg) => cx(f, a + sg * (e + 0.006), 0, 0, 0.012, f.w + 0.12, f.h + 0.12, M.galvF || M.galv)); });
      else { const y0 = Math.min(f.p[1], B[1]), y1 = Math.max(f.p[1], B[1]), up = f.t[1] > 0 ? 1 : -1; const fol = it.pai && it.pai.c.p !== 'reto' ? 0.18 : -0.02, i0 = f.t[1] > 0 ? y0 - fol : y0 + 0.02, i1 = f.t[1] > 0 ? y1 - 0.02 : y1 + fol; for (let k = Math.ceil(i0 / G.H); k * G.H < i1; k++) { const y = k * G.H, a = (y - f.p[1]) * up, e = 0.1;
        const emb = up > 0 ? a : L - a, ac = emb > 0.46 ? a - (up > 0 ? 1 : -1) * (e / 2 + 0.17) : a + (up > 0 ? 1 : -1) * (e / 2 + 0.2);   /* luva com o damper: embaixo da laje quando cabe; senão, logo acima do piso */
        cx(f, ac, 0, 0, 0.36, f.w + 0.05, f.h + 0.05, M.galvF || M.galv); cx(f, ac, 0, f.h / 2 + 0.029, 0.16, Math.min(0.24, f.w * 0.6), 0.008, M.vermelho); cx(f, ac, f.w * 0.36, f.h / 2 + 0.036, 0.05, 0.02, 0.022, M.ferro);
        [-1, 1].forEach((sg) => { cx(f, a + up * 0.02, 0, sg * (f.h / 2 + 0.02), 0.04, f.w + 0.3, 0.04, M.ferro); cx(f, a - up * (e + 0.006), sg * (f.w / 2 + 0.03), 0, 0.012, 0.06, f.h + 0.12, M.galvF || M.galv); cx(f, a - up * (e + 0.006), 0, sg * (f.h / 2 + 0.03), 0.012, f.w, 0.06, M.galvF || M.galv); }); } }
    };
    perc.itens.forEach((it) => {
      if (op.vis && !op.vis(it.k)) return; const { c, f, S } = it, L = S.L, ret = f.raiz === 1;
      if (c.p === 'reto') {
        corpo(f, L); const n = Math.max(1, Math.round(L / 1.2)); for (let i = 0; i <= n; i++) flange(f, i === 0 ? 0.0142 : i === n ? L - 0.0142 : i * L / n); travessias(f, L, it);
        const ns = Math.max(1, Math.round(L / 2.4)); if (L > 0.55) for (let i = 0; i < ns; i++) { let a = (i + 0.5) * L / ns; if (n % 2 === 0 && ns === n / 2) a += 0.05; suporte(f, a); }
      } else if (c.p === 'curva' || c.p === 'curva45') {
        const m = c.p === 'curva' ? 14 : 8, R = []; for (let i = 0; i <= m; i++) { const g = i ? girar(f, S.l, S.g * i / m, S.R) : f; R.push(anel(g)); } por(casca(T, R, { suave: true }), M.chapa); flange(f, 0.0142); const fb = girar(f, S.l, S.g, S.R); flange(fb, -0.0142);
        const med = S.l === 'S' || S.l === 'B' ? f.h : f.w; if (med > 0.75 && !op.fantasma) { const cxs = girar(f, S.l, S.g / 2, S.R); [-0.25, 0.25].forEach((k) => { const l = S.l === 'S' || S.l === 'B' ? [0, k * f.h] : [k * f.w, 0]; [-1, 1].forEach((sg) => { const q = S.l === 'S' || S.l === 'B' ? [sg * (f.w / 2 + 0.002), l[1]] : [l[0], sg * (f.h / 2 + 0.002)]; por(caixaEm(T, cxs, 0, q[0], q[1], 0.12, S.l === 'S' || S.l === 'B' ? 0.004 : 0.012, S.l === 'S' || S.l === 'B' ? 0.012 : 0.004), M.galvF || M.galv); }); }); }
        if (horiz(f) && horiz(fb)) { const g = girar(f, S.l, S.g / 2, S.R); suporte(g, 0); }
      } else if (c.p === 'reducao') { const fb = Object.assign({}, f, { p: soma(f.p, f.t, L), w: S.w, h: S.h }); por(casca(T, [anel(f), anel(fb)]), M.chapa); flange(f, 0.0142); flange(fb, -0.0142);
      } else if (c.p === 'deriv' || c.p === 'derivDupla' || c.p === 'te') {
        corpo(f, L); flange(f, 0.0142); if (c.p !== 'te') flange(f, L - 0.0142); suporte(f, L / 2);
        S.ramais.forEach((b) => { const b1 = b.bruto, ini = Object.assign({}, b1, { p: soma(b1.p, b1.t, c.p === 'te' ? -0.05 : -0.15) });
          if (c.p === 'te') por(casca(T, [anel(ini), anel(b1)], { semTampas: false }), M.chapa);
          else { /* sapata de 45°: a boca é mais larga do lado de onde vem o ar */ const sx = dot(lado(b1), f.t), sn = dot(b1.n, f.t), al = 0.1, A = anel(ini), Bq = anel(b1); if (Math.abs(sx) > 0.5) { A.w += al; A.p = soma(A.p, f.t, -al / 2); } else if (Math.abs(sn) > 0.5) { A.h += al; A.p = soma(A.p, f.t, -al / 2); } por(casca(T, [A, Bq]), M.chapa); }
          flange(b1, 0.004); });
      } else if (c.p === 'registro') { corpo(f, L); flange(f, 0.0142); flange(f, L - 0.0142); const s = f.w / 2, k = horiz(f) ? 1 : 1; cx(f, L / 2, k * (s + 0.004), 0, 0.12, 0.008, 0.12, M.ferro); por(cilEntre(T, pt(f, L / 2, s, 0), pt(f, L / 2, s + 0.03, 0), 0.008, 10), M.galv); cx(f, L / 2 + 0.035, s + 0.022, 0.02, 0.1, 0.006, 0.014, M.vermelho); suporte(f, L / 2);
      } else if (c.p === 'fogo') { corpo(f, L); cx(f, L / 2, 0, 0, L - 0.06, f.w + 0.05, f.h + 0.05, M.galvF || M.galv); cx(f, L / 2, f.w / 2 + 0.029, 0, 0.16, 0.008, Math.min(0.16, f.h * 0.6), M.vermelho); por(cilEntre(T, pt(f, L / 2, f.w / 2 + 0.02, -f.h * 0.36), pt(f, L / 2, f.w / 2 + 0.07, -f.h * 0.36), 0.012, 10), M.ferro); flange(f, 0.0142); flange(f, L - 0.0142);
      } else if (c.p === 'lona') { por(casca(T, [anel(f, f.w - 0.01, f.h - 0.01), anel(Object.assign({}, f, { p: soma(f.p, f.t, L / 2) }), f.w - 0.035, f.h - 0.035), anel(Object.assign({}, f, { p: soma(f.p, f.t, L) }), f.w - 0.01, f.h - 0.01)]), M.lona); flange(f, 0.0142); flange(f, L - 0.0142);
      } else if (c.p === 'difBaixo') {
        corpo(f, L); flange(f, 0.0142); flange(f, L - 0.0142); const y = f.p[1] - f.h / 2, F = forroDe(f.p[1]), yF = F != null && F < y - 0.05 ? F : y - 0.2, q = pt(f, L / 2, 0, 0); if (horiz(f)) difusor(q[0], yF, q[2], y, ret); else grelha(Object.assign(N().girar(f, 'D', Math.PI / 2, 0), { p: pt(f, L / 2, f.w / 2, 0) }), 0.35, 0.25, ret);
      } else if (c.p === 'difLat') {
        corpo(f, L); flange(f, 0.0142); flange(f, L - 0.0142); suporte(f, L * 0.82); const l = c.lado === 'E' ? 'E' : 'D', sg = l === 'E' ? -1 : 1, s = f.w / 2, y = f.p[1];
        if (op.antigo || !horiz(f)) { const g = Object.assign(N().girar(f, l, Math.PI / 2, 0), { p: pt(f, L / 2, sg * s, 0) }); grelha(g, 0.35, Math.min(0.28, f.h - 0.04), ret); return; }
        por(cilEntre(T, pt(f, L / 2, sg * s, 0), pt(f, L / 2, sg * (s + 0.09), 0), 0.1, 18), M.galv); cx(f, L / 2, sg * (s + 0.05), 0.107, 0.012, 0.07, 0.012, M.vermelho);
        const F = forroDe(y), yF = F != null && F < y - 0.02 ? F : y - f.h / 2 - 0.25, a = pt(f, L / 2, sg * (s + 0.08), 0), b = pt(f, L / 2, sg * (s + 0.45), 0), z = pt(f, L / 2, sg * (s + 0.75), 0), topo = yF + 0.2;
        const cur = new T.CatmullRomCurve3([new T.Vector3(...a), new T.Vector3(...b), new T.Vector3(z[0], (y + topo) / 2 + 0.02, z[2]), new T.Vector3(z[0], topo, z[2])]); por(new T.TubeGeometry(cur, 22, 0.102, 14, false), M.flex); difusor(z[0], yF, z[2], topo, ret);
      } else if (c.p === 'tampa') { cx(f, 0.01, 0, 0, 0.02, f.w + 0.044, f.h + 0.044, M.galvF || M.galv);
      } else if (c.p === 'grelha') { grelha(f, f.w, f.h, ret);
      } else if (c.p === 'difusor') {
        if (!horiz(f)) { if (f.t[1] < 0) { const m = Math.min(f.w, f.h); void m; difusor(f.p[0], f.p[1] - 0.012, f.p[2], f.p[1], ret); } else grelha(f, f.w, f.h, ret); return; }
        flange(f, 0.0); corpo(f, 0.5); suporte(f, 0.42); const q = pt(f, 0.25, 0, 0), y = f.p[1] - f.h / 2, F = forroDe(f.p[1]), yF = F != null && F < y - 0.05 ? F : y - 0.2; difusor(q[0], yF, q[2], y, ret);
      }
    });
    /* retorno pelo entreforro: grelhas soltas no forro das salas (o vão acima do forro leva o ar de volta à máquina) */
    (op.ret || []).forEach((q) => { const F = forroDe(q[1]); if (F != null && (!op.vis || op.vis(1e6 - 1) || op.vis(perc.itens.length - 1))) difusor(q[0], F, q[2], F + 0.09, true); });
    /* pontas abertas: aba verde (é ali que a próxima peça encaixa) */
    if (op.pontas !== false) perc.pontas.forEach((po) => { const g = caixaEm(T, po.f, 0.012, 0, 0, 0.014, po.f.w + 0.06, po.f.h + 0.06); por(g, M.aviso); });
  }
  window.Dutos377M = { casca, anel, caixaEm, cilEntre, desenhar };
})();
