/* js/objetos/calcados-376.js — [376ª, lote 2] CALÇADOS (window.Calcados376).
 *
 * Pedido (verbatim): "Sobre os objetos 'Calçado (sapato, botina, chinelo, sandália) — par', remodelo os modelos: 'Sapato social com cadarço (nº
 *   41)', 'Sapato casual marrom (nº 41)', 'Botina de couro com biqueira (nº 41, cano 15 cm)', 'Chinelo de dedo (nº 41)' e 'Sandália de tiras com
 *   fivela (nº 41)'. Faça continuarem com baixa quantidade de polígonos, embora preservando as principais características. Sobre o nº de cada
 *   calçado, deve ser possível definir na janela de propriedades de cada cançado. Deve ter, como objetos individuais, o pé direito, o pé esquerdo
 *   ou o par."
 *
 * Como o cabedal é feito: uma casca com 20 pontos em volta do pé. Cada ponto sobe do contorno da sola (forma de pé de verdade: ponta deslocada para
 * dentro, arco estreito, calcanhar redondo), faz a curva do couro e segue reto até a boca do calçado. Tudo o que vai por cima (biqueira, gáspea,
 * língua, cadarço) é recortado da MESMA superfície, um pouco para fora: por isso nada fica voando nem afundado.
 * Numeração brasileira: comprimento do pé (cm) = (nº + 2) × 2/3; a sola tem cerca de 8 mm a mais. nº 41 → 28,7 cm de forma, 29,5 cm de sola.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const CC = window.CatalogoCasa, OD = window.ObjDet; if (!CC || !OD) { console.warn('[calcados-376] catálogo ausente'); return; }
  const TAU = Math.PI * 2, N = 20, cl = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
  const compr = (n) => (n + 2) / 150 + 0.008, L41 = compr(41), numero = (o) => cl(Math.round(+((o || {}).numeroCalcado376) || 41), 16, 48);
  const suave = (t) => { t = cl(t, 0, 1); return t * t * (3 - 2 * t); };

  /* ───────── contorno da sola do pé DIREITO (vista de cima; ponta em −z; dedão do lado −x) ───────── */
  const EST = [[0, 0, 0], [0.035, 0.2, -0.1], [0.12, 0.36, -0.08], [0.3, 0.5, 0], [0.42, 0.475, 0.02], [0.58, 0.36, 0.05], [0.75, 0.33, 0.03], [0.9, 0.3, 0.01], [0.97, 0.19, 0], [1, 0, 0]];   /* [ao longo, meia largura, desvio do eixo] em frações */
  function contorno(L, W, bico) {   /* N pontos: 0 = ponta, N/2 = calcanhar; os primeiros do lado +x (de fora) */
    const em = (t) => { let i = 1; while (i < EST.length - 1 && EST[i][0] < t) i++; const a = EST[i - 1], b = EST[i], u = (t - a[0]) / (b[0] - a[0]); const redondo = i === 1 || i === EST.length - 1; const k = redondo ? (i === 1 ? Math.sqrt(1 - (1 - u) * (1 - u)) : Math.sqrt(Math.max(0, 1 - u * u))) : suave(u) * 0.35 + u * 0.65; return [mix(a[1], b[1], i === EST.length - 1 ? 1 - k : k), mix(a[2], b[2], u)]; };
    const P = []; for (let i = 0; i < N; i++) { const a = i / N * TAU, t = (1 - Math.cos(a)) / 2, q = em(t), lado = Math.sin(a) >= 0 ? 1 : -1, w = q[0] * (t < 0.3 ? mix(bico || 1, 1, t / 0.3) : 1); P.push([(lado * w * (lado > 0 ? 1 : 0.94) + q[1]) * W, (t - 0.5) * L]); } return P;
  }
  const escala = (P, kx, kz, dx, dz) => P.map(([x, z]) => [x * kx + (dx || 0), z * (kz || kx) + (dz || 0)]);

  /* ───────── malhas ───────── */
  function malha(T, V, I) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(V.flat(), 3)); g.setIndex(I); const h = g.toNonIndexed(); g.computeVertexNormals(); void h; g.setAttribute('uv', new T.Float32BufferAttribute(V.flatMap((p) => [p[0] * 8, p[2] * 8]), 2)); return g; }
  /** anéis empilhados (cada anel com N pontos, mesma ordem): superfície virada para fora; tampa = fecha o último anel */
  function aneis(T, R, tampaCima, tampaBaixo) {
    const n = R[0].length, V = [], I = []; R.forEach((r) => r.forEach((p) => V.push(p)));
    for (let k = 0; k + 1 < R.length; k++) for (let i = 0; i < n; i++) { const a = k * n + i, b = k * n + (i + 1) % n, c = a + n, d = b + n; I.push(a, c, b, b, c, d); }
    const tampa = (k, cima) => { const b0 = V.length; R[k].forEach((p) => V.push(p.slice())); for (let i = 1; i + 1 < n; i++) cima ? I.push(b0, b0 + i + 1, b0 + i) : I.push(b0, b0 + i, b0 + i + 1); };
    if (tampaCima) tampa(R.length - 1, true); if (tampaBaixo) tampa(0, false); return malha(T, V, I);
  }
  const nivel = (P, y) => P.map(([x, z]) => [x, typeof y === 'function' ? y(z) : y, z]);
  /** tira chata (couro/borracha) por pontos [x, y, z]: largura ao longo de `dirL` e espessura para fora */
  function tira(T, pts, larg, esp, lat) {
    const V = [], I = [], m = pts.length; const D = new T.Vector3(), A = new T.Vector3(), B = new T.Vector3(), Lt = new T.Vector3(), Nn = new T.Vector3();
    pts.forEach((p, i) => { A.fromArray(pts[Math.max(0, i - 1)]); B.fromArray(pts[Math.min(m - 1, i + 1)]); D.subVectors(B, A).normalize(); const l = typeof lat === 'function' ? lat(i / (m - 1)) : lat; Lt.fromArray(l); Lt.addScaledVector(D, -Lt.dot(D)).normalize(); Nn.crossVectors(Lt, D).normalize(); if (Nn.y < -0.01 && !p[3]) Nn.negate(); const w = (typeof larg === 'function' ? larg(i / (m - 1)) : larg) / 2; [[-w, 0], [w, 0], [w * 0.86, esp], [-w * 0.86, esp]].forEach(([a, b]) => V.push([p[0] + Lt.x * a + Nn.x * b, p[1] + Lt.y * a + Nn.y * b, p[2] + Lt.z * a + Nn.z * b])); });
    const quad = (a, b, c, d) => I.push(a, b, c, a, c, d); for (let i = 0; i + 1 < m; i++) for (let k = 0; k < 4; k++) quad(i * 4 + k, i * 4 + (k + 1) % 4, (i + 1) * 4 + (k + 1) % 4, (i + 1) * 4 + k);
    quad(0, 3, 2, 1); quad((m - 1) * 4, (m - 1) * 4 + 1, (m - 1) * 4 + 2, (m - 1) * 4 + 3);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(V.flat(), 3)); g.setIndex(I); let q = g.toNonIndexed(); q.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(q.attributes.position.count * 2), 2)); q.computeVertexNormals();
    /* vira as faces que ficaram para dentro (o sentido depende da curva) */
    const c0 = new T.Vector3().fromArray(pts[0]), pa = q.attributes.position, nn = q.attributes.normal; const f0 = new T.Vector3().fromBufferAttribute(pa, 0), n0 = new T.Vector3().fromBufferAttribute(nn, 0); void c0;
    const cen = new T.Vector3(); for (let k = 0; k < 8; k++) cen.add(new T.Vector3().fromArray(V[k])); cen.multiplyScalar(1 / 8); if (new T.Vector3().addVectors(f0, new T.Vector3().fromBufferAttribute(pa, 1)).add(new T.Vector3().fromBufferAttribute(pa, 2)).multiplyScalar(1 / 3).sub(cen).dot(n0) < 0) { const arr = pa.array; for (let i = 0; i < pa.count; i += 3) for (let j = 0; j < 3; j++) { const t = arr[i * 3 + 3 + j]; arr[i * 3 + 3 + j] = arr[i * 3 + 6 + j]; arr[i * 3 + 6 + j] = t; } q.computeVertexNormals(); }
    return q;
  }
  const poli = (T, pts, y, cima) => { const V = pts.map(([x, z]) => [x, typeof y === 'function' ? y(z) : y, z]), I = []; for (let i = 1; i + 1 < V.length; i++) cima ? I.push(0, i + 1, i) : I.push(0, i, i + 1); return malha(T, V, I); };

  /* ───────── sapato e botina (um pé, o direito) ───────── */
  function fechado(Q, c, s) {
    const { K, T } = c, L = L41, W = s.W || 0.104, bota = s.tipo === 'botina', couro = K.plastico(s.cor, s.brilho), sola = K.borracha(s.sola), forro = K.plastico(s.forro || 0xb08a5c, 0.85), palm = K.plastico(s.palmilha || 0x8f6b43, 0.8);
    const salto = s.salto, zS = L * 0.2, esp = s.esp;   /* o salto começa em zS e vai até o calcanhar */
    const yb = (z) => { const t = z / L + 0.5; return mix(0.004 * (1 - suave(t / 0.16)), salto - esp, suave((t - 0.38) / 0.34)); };   /* face de baixo da sola: ponta levemente erguida, arco e salto */
    const P0 = contorno(L, W, s.bico), Pv = escala(P0, s.vira, 1 + (s.vira - 1) * 0.5), yt = (z) => yb(z) + esp;
    Q.add(aneis(T, [nivel(Pv, yb), nivel(Pv, yt)], true, true), sola);
    const Ps = []; { const lado = Pv.map((p, i) => ({ p, i })).filter((q) => q.p[1] > zS - 0.001).sort((a, b) => a.i - b.i).map((q) => q.p); const f = lado[0], u = lado[lado.length - 1]; lado.forEach((p) => Ps.push(p)); Ps.unshift([f[0] * 0.98, zS]); Ps.push([u[0] * 0.98, zS]); }
    const g1 = Ps.map(([x, z]) => [x * 0.97, 0, Math.min(z, L / 2 - 0.004)]), g2 = Ps.map(([x, z]) => [x, yb(z) + 0.001, z]); Q.add(aneis(T, [g1, g2], true, true), sola);   /* salto */
    /* cabedal: do contorno (um pouco para dentro da vira) até a boca */
    const Pc = escala(P0, 0.985, 0.985), bz = L * (bota ? 0.23 : 0.2), brz = L * (bota ? 0.2 : 0.235), brx = W * (bota ? 0.36 : 0.3), yF = s.alturaPeito, yC = s.alturaCalcanhar;
    const boca = Pc.map((p, i) => { const a = i / N * TAU; return [Math.sin(a) * brx + 0.002, bz - Math.cos(a) * brz]; });
    const sup = (ang, u, off) => {   /* ângulo em volta (0 = ponta) e altura 0…1 → ponto da superfície, afastado `off` para fora */
      const f = ((ang / TAU) % 1 + 1) % 1 * N, i = Math.floor(f), k = f - i, j = (i + 1) % N, A = [mix(Pc[i % N][0], Pc[j][0], k), mix(Pc[i % N][1], Pc[j][1], k)], B = [mix(boca[i % N][0], boca[j][0], k), mix(boca[i % N][1], boca[j][1], k)];
      const dx = B[0] - A[0], dz = B[1] - A[1], d = Math.hypot(dx, dz) || 1e-6, frente = (1 + Math.cos(ang)) / 2, R = Math.min(mix(0.012, 0.036, frente), d * 0.7), y0 = yt(A[1]), hq = mix(yC * 0.72, s.alturaBico, suave(frente * 1.15)), yTop = mix(yC, yF, suave(frente)); let e, y; const uq = 0.55;
      if (u < uq) { const q = u / uq * Math.PI / 2; e = R * (1 - Math.cos(q)); y = y0 + (hq) * Math.sin(q); } else { const q = (u - uq) / (1 - uq); e = mix(R, d, q); y = mix(y0 + hq, salto + yTop, frente > 0.5 ? Math.pow(q, 1.12) : q); }
      const nx = -dx / d, nz = -dz / d, cv = u < uq ? Math.cos(u / uq * Math.PI / 2) : 0.25 * (1 - frente) + 0.05, o = off || 0; return [A[0] + dx / d * e + nx * cv * o, y + Math.sqrt(1 - cv * cv) * o, A[1] + dz / d * e + nz * cv * o];
    };
    const U = [0, 0.16, 0.33, 0.55, 0.72, 0.87, 1], ang = (i) => i / N * TAU, anel = (u, o) => Array.from({ length: N }, (_, i) => sup(ang(i), u, o)), R = U.map((u) => anel(u, 0));
    const topo = R[R.length - 1], enc = (A, k, y) => A.map((p) => [bz * 0 + (p[0] - 0.002) * k + 0.002, y == null ? p[1] : p[1] + y, bz + (p[2] - bz) * k]);
    let bordo = topo;
    if (bota) { const yc = s.cano + salto; [0.35, 0.75, 1].forEach((k) => { const r = topo.map((p, i) => { const f = (1 + Math.cos(ang(i))) / 2, a = ang(i), x = Math.sin(a) * W * 0.4 + 0.002, z = bz + 0.006 - Math.cos(a) * L * 0.19; return [mix(p[0], x, suave(k)), mix(p[1], yc + 0.004 * (1 - f), k), mix(p[2], z, suave(k))]; }); R.push(r); bordo = r; }); }
    Q.add(aneis(T, R), couro, 0, 0, 0, { tinta: true });
    const dentro = [bordo, enc(bordo, 0.93, 0.0015), enc(bordo, 0.86, -0.002)].concat(bota ? [enc(topo, 0.84, 0)] : []); const fundo = boca.map((p, i) => { const q = Pc[i]; return [mix(p[0], q[0], 0.55) * 0.86, yt(p[1]) + 0.004, mix(p[1], q[1], 0.4)]; });   /* [378ª] no arco do pé o forro saía por fora do couro */
    Q.add(aneis(T, dentro.slice(0, 3)), couro, 0, 0, 0, { tinta: true }); Q.add(aneis(T, [dentro[2]].concat(dentro.slice(3), [fundo])), forro); Q.add(poli(T, fundo.map((p) => [p[0], p[2]]), (z) => yt(z) + 0.0042, true), palm);
    /* recortes da mesma superfície */
    const manta = (a0, a1, u0, u1, na, nu, off, mat, tinta) => { const V = [], I = []; for (let j = 0; j <= nu; j++) for (let i = 0; i <= na; i++) V.push(sup(typeof a0 === 'function' ? mix(a0(j / nu), a1(j / nu), i / na) : mix(a0, a1, i / na), mix(u0, u1, j / nu), off)); const w = na + 1; for (let j = 0; j < nu; j++) for (let i = 0; i < na; i++) { const a = j * w + i; I.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); }
      /* borda: desce até o couro, para dar espessura */
      const beira = (ks) => { const b0 = V.length; ks.forEach(([p, q]) => { V.push(V[p].slice()); V.push(q); }); for (let i = 0; i + 1 < ks.length; i++) { const a = b0 + i * 2; I.push(a, a + 2, a + 1, a + 2, a + 3, a + 1, a, a + 1, a + 2, a + 2, a + 1, a + 3); } }; const A = (j, i) => (typeof a0 === 'function' ? mix(a0(j / nu), a1(j / nu), i / na) : mix(a0, a1, i / na)), pt = (j, i) => [j * w + i, sup(A(j, i), mix(u0, u1, j / nu), -0.0005)]; const cima = [], e = [], d = []; for (let i = 0; i <= na; i++) cima.push(pt(nu, i)); for (let j = 0; j <= nu; j++) { e.push(pt(j, 0)); d.push(pt(j, na)); } beira(cima); beira(e); beira(d);
      Q.add(malha(T, V, I), mat, 0, 0, 0, tinta ? { tinta: true } : {}); };
    const g = s.gaspea || 0.62, escuro = K.plastico(s.costura || 0x0c0806, 0.7), fio = K.tecido(s.cadarco || 0x111111);
    if (s.biqueira) manta(-1.02, 1.02, 0.02, 0.6, 8, 4, 0.0016, couro, true);   /* biqueira */
    manta((t) => -0.2 + t * 0.03, (t) => 0.2 - t * 0.03, g, 1, 2, 3, 0.0006, escuro);   /* língua (a parte escura entre as abas) */
    [-1, 1].forEach((l) => manta((t) => l * (l > 0 ? 0.13 : 1.15), (t) => l * (l > 0 ? 1.15 : 0.13), g, 1, 3, 3, 0.0022, couro, true));   /* abas dos ilhoses */
    if (s.contraforte) manta(Math.PI - 0.75, Math.PI + 0.75, 0.02, 0.8, 6, 3, 0.0016, couro, true);
    const nf = 4; for (let k = 0; k < nf; k++) { const u = mix(g + 0.06, 0.95, k / (nf - 1)), a = 0.21; Q.tubo([sup(-a, u, 0.0028), sup(0, u, 0.0052), sup(a, u, 0.0028)], 0.0016, fio, { seg: 5, semTampa: true }); [-1, 1].forEach((l) => { const p = sup(l * (a + 0.02), u, 0.0026); Q.esfera(0.0028, p[0], p[1], p[2], K.metal(s.ilhos || 0x6f6f6f, 0.4), { seg: 6, segV: 4 }); }); }
    { const p = sup(0, 0.97, 0.007); [-1, 1].forEach((l) => { Q.tubo([p, [p[0] + l * 0.017, p[1] + 0.004, p[2] - 0.006], [p[0] + l * 0.024, p[1] - 0.004, p[2] - 0.014], [p[0] + l * 0.012, p[1] - 0.001, p[2] - 0.01], p], 0.0014, fio, { seg: 5, semTampa: true }); Q.tubo([p, [p[0] + l * 0.012, p[1] - 0.001, p[2] - 0.022], [p[0] + l * 0.02, p[1] - 0.012, p[2] - 0.036]], 0.0014, fio, { seg: 5 }); }); }   /* laço */
    if (bota) {
      const yc = s.cano + salto, zc = bz + 0.006 + L * 0.19; Q.add(tira(T, [[0.002, yc - 0.022, zc + 0.0015, 1], [0.002, yc + 0.01, zc + 0.004, 1], [0.002, yc + 0.018, zc - 0.002, 1], [0.002, yc + 0.008, zc - 0.012, 1], [0.002, yc - 0.018, zc - 0.012, 1]], 0.016, 0.0014, [1, 0, 0]), K.tecido(s.alca || 0x3b2614));   /* alça de calçar */
    }
  }
  /* ───────── chinelo de dedo ───────── */
  function chinelo(Q, c, s) {
    const { K, T } = c, L = L41, W = 0.106, P = contorno(L, W, 1.25), b = K.borracha(s.sola), cor = K.borracha(s.cor), yt = (z) => 0.014 + 0.008 * suave((z / L + 0.5 - 0.35) / 0.5);
    Q.add(aneis(T, [nivel(escala(P, 0.975), 0), nivel(P, 0.004), nivel(P, (z) => yt(z) * 0.62)], false, true), b); Q.add(aneis(T, [nivel(P, (z) => yt(z) * 0.62), nivel(P, (z) => yt(z) - 0.0015), nivel(escala(P, 0.975, 0.99), yt)], true), cor, 0, 0, 0, { tinta: true });   /* 2 cores de borracha: base e palmilha */
    const x0 = -W * 0.1, z0 = -L * 0.27, tc = K.borracha(s.tira), pf = [x0, yt(z0) + 0.013, z0]; Q.cil(0.0042, 0.0052, 0.014, x0, yt(z0) + 0.006, z0, tc, { seg: 8 });
    [[-1, 0.012, 0.36], [1, 0.02, 0.4]].forEach(([l, zf, wx]) => { const xf = l * W * wx, yf = yt(zf); Q.add(tira(T, [pf, [mix(x0, xf, 0.26), 0.041, mix(z0, zf, 0.22)], [mix(x0, xf, 0.6), 0.055, mix(z0, zf, 0.52)], [mix(x0, xf, 0.9), 0.046, mix(z0, zf, 0.8)], [xf * 1.02, yf - 0.001, zf + 0.01, 1]], (t) => mix(0.009, 0.0155, Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.62)), 0.0042, [l * 0.25, 0.1, -1]), tc, 0, 0, 0, s.tiraTinta ? { tinta: true } : {}); Q.cil(0.008, 0.009, 0.004, xf, yf + 0.0015, zf + 0.007, tc, { seg: 8 }); });
    for (let k = 0; k < 5; k++) Q.caixa(W * 0.5, 0.0008, 0.0022, W * 0.01, yt(L * (0.18 + k * 0.05)) + 0.0003, L * (0.18 + k * 0.05), b);   /* frisos do calcanhar */
  }
  /* ───────── sandália de tiras com fivela ───────── */
  function sandalia(Q, c, s) {
    const { K, T } = c, L = L41, W = 0.104, P = contorno(L, W, 1.2), couro = K.plastico(s.cor, 0.5), sola = K.borracha(s.sola), pal = K.plastico(0xc79a6a, 0.75), yb = (z) => 0.012 * suave((z / L + 0.5 - 0.4) / 0.35), yt = (z) => yb(z) + 0.012;
    Q.add(aneis(T, [nivel(P, yb), nivel(P, yt)], false, true), sola); Q.add(aneis(T, [nivel(P, yt), nivel(escala(P, 0.97, 0.985), (z) => yt(z) + 0.003)], true), pal);
    { const S = P.filter((p) => p[1] > L * 0.17); S.unshift([S[0][0], L * 0.17]); S.push([S[S.length - 1][0], L * 0.17]); Q.add(aneis(T, [S.map(([x, z]) => [x * 0.97, 0, z * 0.985]), S.map(([x, z]) => [x, yb(z) + 0.001, z])], false, true), sola); }
    const lado = (z, l) => { let m = 0; for (let i = 0; i < N; i++) { const a = P[i], b = P[(i + 1) % N]; if ((a[1] - z) * (b[1] - z) <= 0 && Math.abs(b[1] - a[1]) > 1e-9) { const x = mix(a[0], b[0], (z - a[1]) / (b[1] - a[1])); if (x * l > 0) m = x; } } return m; };
    const arco = (z0, z1, h, larg, n) => { const x0 = lado(z0, -1) * 0.97, x1 = lado(z1, 1) * 0.97, pts = []; n = n || 8; for (let i = 0; i <= n; i++) { const a = Math.PI * (1 - i / n), k = (Math.cos(a) + 1) / 2, z = mix(z0, z1, k), e = Math.pow(Math.sin(a), 0.72); pts.push([(x0 + x1) / 2 + (x1 - x0) / 2 * Math.cos(a) * 1.0, mix(yt(z) - 0.001, yt(z) + h, e), z]); } Q.add(tira(T, pts, larg, 0.0026, [0, 0.12, -1]), couro, 0, 0, 0, { tinta: true }); return pts; };
    arco(-L * 0.3, -L * 0.25, 0.034, 0.027); arco(-L * 0.12, -L * 0.07, 0.052, 0.027);   /* 2 tiras do peito do pé */
    /* contraforte do calcanhar + tira do tornozelo com fivela */
    const Z = [], y1 = 0.052, zi = L * 0.27; for (let i = 0; i <= 8; i++) { const a = -Math.PI * 0.5 + Math.PI * i / 8, x = Math.sin(a) * W * 0.3, z = zi + Math.cos(a) * L * 0.205; Z.push([x, z]); }
    { const V = [], I = []; Z.forEach(([x, z], i) => { const b = 1 - Math.abs(i / 8 - 0.5) * 2, h = mix(0.028, y1 + 0.012, suave(b * 1.4)); [[0, 0], [0.0026, 0], [0.0026, 1], [0, 1]].forEach(([e, k]) => { const n = Math.hypot(x, z - zi) || 1; V.push([x + x / n * e, yt(z) + k * h, z + (z - zi) / n * e]); }); }); const q = (a, b, d, f) => I.push(a, b, d, a, d, f); for (let i = 0; i < 8; i++) { const a = i * 4; q(a + 1, a + 5, a + 6, a + 2); q(a + 0, a + 3, a + 7, a + 4); q(a + 2, a + 6, a + 7, a + 3); } q(0, 1, 2, 3); q(32, 35, 34, 33); const g = malha(T, V, I).toNonIndexed(); g.computeVertexNormals(); Q.add(g, couro, 0, 0, 0, { tinta: true }); }
    const T2 = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * TAU + Math.PI, x = Math.sin(a) * W * 0.335, z = L * 0.29 - Math.cos(a) * L * 0.2 * (Math.cos(a) > 0 ? 1.12 : 1); T2.push([x, yt(L * 0.3) + 0.055 + 0.018 * Math.max(0, Math.cos(a)), z, 1]); }
    { const V = [], I = []; T2.forEach(([x, y, z]) => { const n = Math.hypot(x, z - L * 0.29) || 1; [[0, -0.0075], [0.0026, -0.0075], [0.0026, 0.0075], [0, 0.0075]].forEach(([e, k]) => V.push([x + x / n * e, y + k, z + (z - L * 0.29) / n * e])); }); for (let i = 0; i < 14; i++) for (let k = 0; k < 4; k++) { const a = i * 4 + k, b = i * 4 + (k + 1) % 4; I.push(a, a + 4, b, b, a + 4, b + 4); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(V.flat(), 3)); g.setIndex(I); const q = g.toNonIndexed(); q.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(q.attributes.position.count * 2), 2)); q.computeVertexNormals(); Q.add(q, couro, 0, 0, 0, { tinta: true }); }
    [-1, 1].forEach((l) => { const x = l * W * 0.315, z = L * 0.22; Q.caixa(0.0026, 0.05, 0.014, x, yt(z) + 0.028, z, couro, { tinta: true }); });   /* ligação da tira com a sola */
    { const x = W * 0.335 + 0.0042, y = yt(L * 0.3) + 0.0555, z = L * 0.27, m = K.metal(0xc9a24a, 0.35); [-1, 1].forEach((k) => { Q.caixa(0.0022, 0.0022, 0.02, x, y + k * 0.0105, z, m); Q.caixa(0.0022, 0.021, 0.0022, x, y, z + k * 0.0098, m); }); Q.caixa(0.0018, 0.0018, 0.021, x + 0.0012, y, z, m); }   /* fivela com o pino */
  }

  const MODELOS = {
    sapato: { rotulo: 'Sapato social com cadarço', h: 0.102, f: fechado, s: { tipo: 'sapato', cor: 0x17100d, brilho: 0.2, sola: 0x1a1512, forro: 0xb9936a, salto: 0.026, esp: 0.006, vira: 1.035, bico: 0.86, alturaBico: 0.036, alturaPeito: 0.068, alturaCalcanhar: 0.058, biqueira: true, contraforte: false } },
    sapato_marrom: { rotulo: 'Sapato casual marrom', h: 0.101, f: fechado, s: { tipo: 'sapato', cor: 0x6b3f1f, brilho: 0.5, sola: 0xd8c9a8, forro: 0x3a2a1c, salto: 0.022, esp: 0.013, vira: 1.05, bico: 1.12, alturaBico: 0.042, alturaPeito: 0.07, alturaCalcanhar: 0.056, contraforte: true, cadarco: 0xcdb48a, ilhos: 0x8f7a4a, costura: 0x3a2110 } },
    botina: { rotulo: 'Botina de couro com biqueira (cano 15 cm)', h: 0.199, f: fechado, s: { tipo: 'botina', cor: 0x5a3a1e, brilho: 0.55, sola: 0x211a14, forro: 0x8a6a45, salto: 0.03, esp: 0.012, vira: 1.06, W: 0.11, bico: 1.15, alturaBico: 0.046, alturaPeito: 0.098, alturaCalcanhar: 0.085, cano: 0.15, biqueira: true, contraforte: true, cadarco: 0xa88a52, ilhos: 0xb08d57, costura: 0x2e1c0e } },
    chinelo: { rotulo: 'Chinelo de dedo', h: 0.061, f: chinelo, s: { cor: 0x1e5aa8, sola: 0xf2f2f2, tira: 0x1e5aa8, tiraTinta: true } },
    sandalia: { rotulo: 'Sandália de tiras com fivela', h: 0.105, f: sandalia, s: { cor: 0x6b3f1f, sola: 0x2c2016 } },
  };
  const LARG = 0.112;   /* largura de um pé com a vira */
  function montar(lado) {   /* 'par' | 'direito' | 'esquerdo' */
    return (m) => (P, c) => {
      const w = lado === 'par' ? 0.24 : LARG, sx = c.W ? c.W / w : 1, sy = c.H ? c.H / m.h : 1, sz = c.D ? c.D / 0.305 : 1, s = Object.assign({}, m.s, c.cor ? { cor: c.cor } : {});
      const G = P.sub(0, 0, 0, {}, (Q0) => { (lado === 'par' ? [1, -1] : [lado === 'direito' ? 1 : -1]).forEach((l) => { const g = Q0.sub(lado === 'par' ? l * 0.062 : 0, 0, 0, {}, (Q) => m.f(Q, c, s)); if (l < 0 && OD.espelharX) OD.espelharX(c.K.T, g); else if (l < 0) g.scale.x = -1; }); });
      G.scale.set(sx, sy, sz);
    };
  }
  /* ───────── propriedades: o número ───────── */
  const painel = (o) => '<div class="map-panel-section calc376"><label class="map-panel-field"><span>Número do calçado (Brasil)</span><input type="number" min="16" max="48" step="1" data-num376 value="' + numero(o) + '"></label><div style="font-size:11px;opacity:.75" data-med376>' + texto(numero(o)) + '</div></div>';
  const texto = (n) => 'nº ' + n + ' = pé de cerca de ' + (((n + 2) * 2 / 3) - 1.5).toFixed(1).replace('.', ',') + ' cm; sola de ' + (compr(n) * 100).toFixed(1).replace('.', ',') + ' cm. O modelo inteiro acompanha o número.';
  function ligar(panel, obj, ctx, salvar) {
    const e = panel.querySelector('.calc376 [data-num376]'); if (!e) return;
    e.addEventListener('change', () => { const n = cl(Math.round(+e.value || 41), 16, 48), antes = numero(obj), k = compr(n) / compr(antes), r = (v) => Math.round(v * k * 10000) / 10000, mo = OD.medidas ? null : null; void mo; const d = OD.REG[obj.tipo].modelos[OD.modeloDe(obj)], v = { numeroCalcado376: n, largura: r(+obj.largura || d.w), profundidade: r(+obj.profundidade || d.d), altura: r(+obj.altura || d.h) }; Object.assign(obj, v); salvar(v); e.value = n; const t = panel.querySelector('[data-med376]'); if (t) t.textContent = texto(n); });
  }
  const CM = 'Cor do painel = cor do couro (ou da borracha). O número fica nas propriedades.';
  const fazer = (lado) => { const f = montar(lado), M = {}; Object.keys(MODELOS).forEach((k) => { const m = MODELOS[k]; M[k] = { rotulo: m.rotulo + (lado === 'par' ? '' : ', pé ' + lado), info: CM, w: lado === 'par' ? 0.24 : LARG, d: 0.305, h: m.h, build: f(m) }; }); return M; };
  CC.reg('calcado', { rotulo: 'Calçado (sapato, botina, chinelo, sandália) — par', icone: '👞', cat: 'vestuario', mao: true, nomeMao: 'o par de calçados', painelExtra: painel, wireExtra: ligar, modelos: fazer('par') });
  CC.reg('calcado-direito', { rotulo: 'Calçado (sapato, botina, chinelo, sandália) — pé direito', icone: '👞', cat: 'vestuario', mao: true, nomeMao: 'o pé direito do calçado', painelExtra: painel, wireExtra: ligar, modelos: fazer('direito') });
  CC.reg('calcado-esquerdo', { rotulo: 'Calçado (sapato, botina, chinelo, sandália) — pé esquerdo', icone: '👞', cat: 'vestuario', mao: true, nomeMao: 'o pé esquerdo do calçado', painelExtra: painel, wireExtra: ligar, modelos: fazer('esquerdo') });
  window.Calcados376 = { MODELOS, numero, compr, contorno };
})();
