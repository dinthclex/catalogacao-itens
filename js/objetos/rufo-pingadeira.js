/* =====================================================================================================================
 * js/objetos/rufo-pingadeira.js — [284ª rodada, 24/10/2026] RUFO E PINGADEIRA DE ALUMÍNIO (chapa dobrada) — tipo 'rufo-pingadeira'.
 *
 * Pedido: "Pingadeira de alumínio. Faça pesquisa, buscando medidas, formatos, tipos e modelos, além de documentação. Vá em sites como
 * https://metalcalhas.com.br e outras fabricantes. Depois, implemente no nosso projeto. Deve ser possível aplicar um recorte e colocar no
 * contorno de telhados e na parte de cima (cumeeira). Nas extremidades de uma peça de calha, deve ser possível ativar/desativar uma chapa que é
 * um prolongamento da seção transversal para fora, para além da calha, para a parte de fora. A projeção deve ser perpendicular a linha de
 * contorno naquele ponto e perpendicular a extensão da peça."
 *
 * Pesquisa (assets/pesquisas/pesquisa-284-*.md): os fabricantes (Metal Calhas, Galvo Calhas, Calhas Freitas & Silva…) vendem os rufos pelo
 * "CORTE" — a largura da chapa plana antes de dobrar (o desenvolvimento do perfil): 25, 28, 30, 33 e 50 cm são os usuais (SINAPI 1113/1114/
 * 1116/40873) —, em barras de 2, 3 ou 6 m (dobradeiras fazem até 10 m sem emenda), em alumínio, aço galvanizado/galvalume, zinco ou inox,
 * chapa de 0,5–0,65 mm (caderno de encargos da PBH, cap. 8). Tipos: RUFO INTERNO (embutido na alvenaria, evita infiltração na junta
 * telhado/parede), RUFO EXTERNO (de encosto, fixado na face da parede por cima das telhas), RUFO PINGADEIRA / CAPA DE MURO (cobre o topo do muro
 * ou da platibanda com caimento e as abas com a dobra "pingadeira", que afasta a gota da parede) e RUFO CAPA (cumeeira). Emendas por
 * transpasse ≥ 5 cm com rebite e selante.
 *
 * Modelo: o PERFIL (seção dobrada, com espessura real) é varrido ao longo de um CONTORNO na planta — reto, em L, em U ou retangular fechado (o
 * contorno de um telhado), com cantos em esquadria. A seção tem "lado de fora" (+x, para fora do contorno) e "lado de dentro".
 *   • Recortes: lista (posição ao longo do contorno, comprimento e parte — tudo, só o lado de fora, só o de dentro ou só o topo).
 *   • Pontas (contornos abertos): chapa de PROLONGAMENTO (liga/desliga em cada ponta) — continua a seção para fora do contorno, no plano da
 *     seção (perpendicular à linha do contorno naquele ponto e à extensão da peça), com a altura do lado de fora; e tampa de cabeceira.
 *   • Emendas a cada barra (transpasse de 5 cm aparente), caimento do topo (duas águas, para fora ou para dentro) e inclinação do telhado.
 * Dados: obj.rufo284 = { perfil, contorno, L, abaF, abaD, afast, gola, cai, caiPara, incl, hv, ls, la, friso, esp, acab, emenda, prolIni,
 * prolFim, prolComp, tampaIni, tampaFim, recortes: [...] } (metros; cai/incl em fração).
 * Convenções do ObjDet: base em y = 0, frente = +z, +x = lado de fora no contorno reto. JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const OD = window.ObjDet;
  const num = (v, d) => (Number.isFinite(+v) && v !== '' && v != null ? +v : d);
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const cm = (v) => Math.round(v * 1000) / 10;
  const S45 = Math.SQRT1_2;

  const PERFIS = [
    ['capa-muro', 'Rufo pingadeira / capa de muro (duas abas)'],
    ['platibanda', 'Pingadeira de platibanda (aba de fora com pingadeira, aba curta por dentro)'],
    ['externo', 'Rufo externo (de encosto, telhado × parede)'],
    ['interno', 'Rufo interno (embutido na alvenaria)'],
    ['cumeeira', 'Rufo capa de cumeeira'],
    ['beiral', 'Pingadeira de beiral / contorno do telhado (testeira)'],
  ];
  const CONTORNOS = [['reto', 'Reto (ao longo da Profundidade)'], ['L', 'Em L (dois lados)'], ['U', 'Em U (três lados)'], ['retangulo', 'Retangular fechado (contorno inteiro)']];
  const ACABS = [['natural', 'Alumínio natural'], ['galvalume', 'Galvalume / galvanizado'], ['gasto362', 'Chapa galvanizada envelhecida (textura)'], ['branco', 'Pintado branco'], ['preto', 'Pintado preto'], ['cor', 'Cor do objeto']];
  const PAD = { perfil: 'capa-muro', contorno: 'reto', L: 0.15, abaF: 0.05, abaD: 0.05, afast: 0.01, gola: 0.012, cai: 0.03, caiPara: 'duas', incl: 0.3, hv: 0.1, ls: 0.15, la: 0.18, friso: 0.02, esp: 0.0006, acab: 'natural', emenda: 3, prolIni: false, prolFim: false, prolComp: 0.05, tampaIni: false, tampaFim: false, recortes: [] };
  const cfgDe = (o, m) => Object.assign({}, PAD, (m && m.cfg) || {}, (o && o.rufo284) || {});

  /* ─────────────── PERFIL: polilinha da seção (x = para fora do contorno, y = para cima) com a parte de cada trecho ─────────────── */
  function perfil(s) {
    const g = cl(num(s.gola, 0.012), 0, 0.06), f = cl(num(s.afast, 0.01), 0, 0.1), e = [];   /* e = [{ p: [x, y], tag }] (tag do trecho que COMEÇA no ponto) */
    const P = (x, y, tag) => e.push({ p: [x, y], tag });
    const al = Math.atan(cl(num(s.incl, 0.3), 0, 3)), ca = Math.cos(al), sa = Math.sin(al);
    /* [362ª] "As abas laterais de todas as versões devem poder ser colocadas para dentro opcionalmente, como na foto" — a dobra da ponta da aba
       pode ir PARA DENTRO (volta rente, na direção da parede/do muro: a bainha da foto 'rufo, pingadeira de muro.jpg') em vez da pingadeira a
       45° para fora. ox = sentido "para fora" daquela aba (±1). */
    const dentro362 = s.golaPara362 === 'dentro';
    const GP = (x, y, ox, tag) => { if (dentro362) P(x - ox * g, y, tag); else P(x + ox * g * S45, y - g * S45, tag); };
    switch (s.perfil) {
      case 'externo': case 'interno': {
        const hv = cl(num(s.hv, 0.1), 0.02, 0.5), ls = cl(num(s.ls, 0.15), 0.03, 0.6), fr = s.perfil === 'interno' ? Math.max(0.03, num(s.friso, 0.03)) : cl(num(s.friso, 0.02), 0, 0.1);
        if (fr > 0.001) P(-fr, hv, 'dentro'); P(0, hv, 'dentro'); P(0, 0, 'topo'); P(ls * ca, -ls * sa, 'fora'); if (g > 0.001) { if (dentro362) P(ls * ca - g, -ls * sa, null); else P(ls * ca, -ls * sa - g, null); } else e[e.length - 1].tag = null;
        break;
      }
      case 'cumeeira': {
        const la = cl(num(s.la, 0.18), 0.03, 0.6), x = la * ca, y = -la * sa;
        if (g > 0.001) P(dentro362 ? -x + g : -x, dentro362 ? y : y - g, 'dentro'); P(-x, y, 'dentro'); P(0, 0, 'fora'); P(x, y, 'fora'); if (g > 0.001) P(dentro362 ? x - g : x, dentro362 ? y : y - g, null); else e[e.length - 1].tag = null;
        break;
      }
      case 'beiral': {
        const ls = cl(num(s.ls, 0.1), 0.03, 0.6), av = cl(num(s.abaF, 0.08), 0.01, 0.4);
        P(-ls * ca, ls * sa, 'topo'); P(f, 0, 'fora'); P(f, -av, 'fora'); if (g > 0.001) GP(f, -av, 1, null); else e[e.length - 1].tag = null;
        break;
      }
      default: {   /* capa de muro / platibanda */
        const L = cl(num(s.L, 0.15), 0.04, 1.5), xo = L / 2 + f, xi = -xo, c = cl(num(s.cai, 0.03), 0, 0.3), plat = s.perfil === 'platibanda';
        const aF = cl(num(s.abaF, 0.05), 0.01, 0.4), aD = plat ? cl(num(s.abaD, 0.02), 0.005, 0.4) : cl(num(s.abaD, 0.05), 0.01, 0.4), para = s.caiPara || (plat ? 'dentro' : 'duas');
        const yi = para === 'fora' ? 2 * xo * c : 0, yo = para === 'dentro' ? 2 * xo * c : 0;
        if (!plat && g > 0.001) { if (dentro362) P(xi + g, yi - aD, 'dentro'); else P(xi - g * S45, yi - aD - g * S45, 'dentro'); }
        P(xi, yi - aD, 'dentro'); P(xi, yi, 'topo');
        if (para === 'duas') P(0, xo * c, 'topo');
        P(xo, yo, 'fora'); P(xo, yo - aF, 'fora'); if (g > 0.001) GP(xo, yo - aF, 1, null); else e[e.length - 1].tag = null;
      }
    }
    const ymin = Math.min(...e.map((q) => q.p[1])), ymax = Math.max(...e.map((q) => q.p[1])), xmin = Math.min(...e.map((q) => q.p[0])), xmax = Math.max(...e.map((q) => q.p[0]));
    let corte = 0; for (let i = 1; i < e.length; i++) corte += Math.hypot(e[i].p[0] - e[i - 1].p[0], e[i].p[1] - e[i - 1].p[1]);
    return { e, ymin, ymax, xmin, xmax, corte, ref: -ymin };   /* ref = altura do ponto de referência (topo do muro, borda, cumeeira) acima da base */
  }
  /** Cadeia deslocada de t pela normal ESQUERDA de cada trecho (cantos em esquadria, pontas perpendiculares). */
  function deslocar(pts, t) {
    const L = []; for (let i = 0; i < pts.length - 1; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], dx = x1 - x0, dy = y1 - y0, n = Math.hypot(dx, dy) || 1; L.push({ p: [x0 - dy / n * t, y0 + dx / n * t], d: [dx / n, dy / n] }); }
    const out = [L[0].p];
    for (let i = 0; i < L.length - 1; i++) { const a = L[i], b = L[i + 1], den = a.d[0] * b.d[1] - a.d[1] * b.d[0]; if (Math.abs(den) < 1e-9) { out.push(b.p); continue; } const k = ((b.p[0] - a.p[0]) * b.d[1] - (b.p[1] - a.p[1]) * b.d[0]) / den; out.push([a.p[0] + a.d[0] * k, a.p[1] + a.d[1] * k]); }
    const z = L[L.length - 1], q = pts[pts.length - 1]; out.push([q[0] - z.d[1] * t, q[1] + z.d[0] * t]);
    return out;
  }

  /* ─────────────── CONTORNO na planta (x, z locais), normal "para fora" à direita do sentido ─────────────── */
  function contorno(s, W, D) {
    const a = W / 2, b = D / 2, k = s.contorno;
    if (k === 'L') return { pts: [[a, -b], [a, b], [-a, b]], fechado: false };
    if (k === 'U') return { pts: [[a, -b], [a, b], [-a, b], [-a, -b]], fechado: false };
    if (k === 'retangulo') return { pts: [[a, -b], [a, b], [-a, b], [-a, -b]], fechado: true };
    return { pts: [[0, -b], [0, b]], fechado: false };
  }
  /** Segmentos com comprimento acumulado, normais (para fora) e esquadrias nos vértices. */
  function trilho(C) {
    const P = C.fechado ? C.pts.concat([C.pts[0]]) : C.pts.slice(), seg = [];
    let acc = 0; for (let i = 0; i < P.length - 1; i++) { const dx = P[i + 1][0] - P[i][0], dz = P[i + 1][1] - P[i][1], l = Math.hypot(dx, dz) || 1e-9; seg.push({ a: P[i], b: P[i + 1], l, s0: acc, d: [dx / l, dz / l], n: [dz / l, -dx / l] }); acc += l; }
    const mit = (iA, iB) => { const nA = seg[iA].n, nB = seg[iB].n, mx = nA[0] + nB[0], mz = nA[1] + nB[1], ml = Math.hypot(mx, mz) || 1, m = [mx / ml, mz / ml], dt = m[0] * nA[0] + m[1] * nA[1]; return { n: m, k: 1 / Math.max(0.2, dt) }; };
    const vert = P.map((p, i) => { if (C.fechado) { const iA = (i - 1 + seg.length) % seg.length, iB = i % seg.length; return Object.assign({ p, s: i < seg.length ? seg[i].s0 : acc }, mit(iA, iB)); } if (i === 0) return { p, s: 0, n: seg[0].n, k: 1 }; if (i === P.length - 1) return { p, s: acc, n: seg[seg.length - 1].n, k: 1 }; return Object.assign({ p, s: seg[i].s0 }, mit(i - 1, i)); });
    return { seg, vert, L: acc, fechado: C.fechado };
  }
  /** Estações (posição, normal, escala da esquadria, tangente) de um trecho [a, b] do trilho. */
  function estacoes(TR, a, b) {
    const out = [], ponto = (sv) => { let i = TR.seg.findIndex((g) => sv <= g.s0 + g.l + 1e-9); if (i < 0) i = TR.seg.length - 1; const g = TR.seg[i], f = cl((sv - g.s0) / g.l, 0, 1); return { p: [g.a[0] + (g.b[0] - g.a[0]) * f, g.a[1] + (g.b[1] - g.a[1]) * f], n: g.n, k: 1, d: g.d }; };
    const noVert = (sv) => TR.vert.find((v) => Math.abs(v.s - sv) < 1e-6);
    const ini = noVert(a); out.push(ini && (TR.fechado || (ini.s > 1e-6 && ini.s < TR.L - 1e-6)) ? Object.assign({ d: ponto(a + 1e-4).d }, ini) : ponto(a));
    TR.vert.forEach((v) => { if (v.s > a + 1e-6 && v.s < b - 1e-6) out.push(Object.assign({ d: ponto(v.s).d }, v)); });
    const fim = noVert(b); out.push(fim && (TR.fechado || (fim.s > 1e-6 && fim.s < TR.L - 1e-6)) ? Object.assign({ d: ponto(b - 1e-4).d }, fim) : ponto(b));
    return out;
  }
  /** Varre o polígono fechado `poly` (x, y da seção, sentido anti-horário) pelas estações; tampas nas pontas se pedidas. */
  function varrer(T, poly, est, y0, tampas) {
    const pos = [], add = (A, B, C) => { pos.push(A[0], A[1], A[2], B[0], B[1], B[2], C[0], C[1], C[2]); };
    const ring = (st) => poly.map(([x, y]) => [st.p[0] + st.n[0] * x * st.k, y + y0, st.p[1] + st.n[1] * x * st.k]);
    const R = est.map(ring), n = poly.length;
    for (let k = 0; k < R.length - 1; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, A0 = R[k][i], B0 = R[k][j], A1 = R[k + 1][i], B1 = R[k + 1][j]; add(A0, B0, B1); add(A0, B1, A1); }
    const tri = T.ShapeUtils.triangulateShape(poly.map(([x, y]) => new T.Vector2(x, y)), []).map(([a, b, c]) => { const A = poly[a], B = poly[b], C = poly[c]; return (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]) >= 0 ? [a, b, c] : [a, c, b]; });   /* todos anti-horários */
    if (tampas && tampas[1]) tri.forEach(([a, b, c]) => add(R[R.length - 1][a], R[R.length - 1][b], R[R.length - 1][c]));
    if (tampas && tampas[0]) tri.forEach(([a, b, c]) => add(R[0][a], R[0][c], R[0][b]));
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
  }
  const ccw = (poly) => { let a = 0; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length]; a += p[0] * q[1] - q[0] * p[1]; } return a >= 0 ? poly : poly.slice().reverse(); };
  /** Intervalos livres de [0, L] tirando os recortes de uma parte. */
  function livres(L, cortes) {
    const cs = cortes.map((r) => [cl(r[0], 0, L), cl(r[1], 0, L)]).filter((r) => r[1] - r[0] > 1e-4).sort((a, b) => a[0] - b[0]);
    const out = []; let u = 0; cs.forEach(([a, b]) => { if (a > u + 1e-4) out.push([u, a]); u = Math.max(u, b); }); if (L > u + 1e-4) out.push([u, L]);
    return out;
  }
  function material(K, s, cor) {
    if (s.acab === 'cor' && cor != null) return K.pintado(cor);
    if (s.acab === 'branco') return K.pintado('#eef0f1');
    if (s.acab === 'preto') return K.pintado('#23262a');
    if (s.acab === 'galvalume') return K.metal(0xa9aeb2, 0.45);
    if (s.acab === 'gasto362') { try { const B = window.BibliotecaMateriais, eng = (window.View3D && View3D._engine) || window.__engineEstudio362; if (B && B.MAT.galv_gasto362 && eng) return B.materialDe(eng, B.MAT.galv_gasto362, {}, null); } catch (e) { /* ignora */ } return K.metal(0x9ea3a3, 0.6); }
    return K.metal(0xd4d8dc, 0.32);
  }

  function construir(P, c) {
    const { K, T, W, D, obj, m, cor } = c, s = cfgDe(obj, m), pf = perfil(s), y0 = pf.ref, mat = material(K, s, cor);
    const TR = trilho(contorno(s, W, D)), Lt = TR.L, esp = cl(num(s.esp, 0.0006), 0.0003, 0.005);
    const pts = pf.e.map((q) => q.p), inn = deslocar(pts, esp);
    /* grupos contíguos de trechos com a mesma parte (dentro / topo / fora) — cada um varrido nos seus intervalos livres */
    const grupos = []; for (let i = 0; i < pts.length - 1; i++) { const tag = pf.e[i].tag || (i > 0 ? pf.e[i - 1].tag : 'fora') || 'fora', g = grupos[grupos.length - 1]; if (g && g.tag === tag) g.i1 = i + 1; else grupos.push({ tag, i0: i, i1: i + 1 }); }
    const rcs = (Array.isArray(s.recortes) ? s.recortes : []).filter((r) => r && r.on !== false).map((r) => { const u = num(r.u, 0), l = Math.max(0.005, num(r.comp, 0.1)); return { a: u - l / 2, b: u + l / 2, parte: r.parte || 'tudo' }; });
    grupos.forEach((g) => {
      const poly = ccw(pts.slice(g.i0, g.i1 + 1).concat(inn.slice(g.i0, g.i1 + 1).reverse()));
      const cortes = rcs.filter((r) => r.parte === 'tudo' || r.parte === g.tag).map((r) => [r.a, r.b]);
      livres(Lt, cortes).forEach(([a, b]) => {
        P.add(varrer(T, poly, estacoes(TR, a, b), y0, TR.fechado && a < 1e-4 && b > Lt - 1e-4 ? null : [true, true]), mat, 0, 0, 0, { tinta: true });   /* a borda da chapa (espessura) fechada nas pontas */
      });
    });
    /* emendas: transpasse de 5 cm a cada barra (a sobreposição fica por cima, 1 espessura para fora) */
    const eb = num(s.emenda, 3);
    if (eb >= 0.5) { const outer = deslocar(pts, 2 * esp), polyE = ccw(outer.concat(inn.slice().reverse())); for (let u = eb; u < Lt - 0.06; u += eb) { const ok = !rcs.some((r) => r.parte === 'tudo' && u + 0.05 > r.a && u < r.b); if (ok) P.add(varrer(T, polyE, estacoes(TR, u, u + 0.05), y0, [true, true]), mat, 0, 0, 0, { tinta: true }); } }
    /* pontas (contorno aberto): tampa de cabeceira e chapa de prolongamento */
    if (!TR.fechado) {
      const pontas = [[0, s.tampaIni, s.prolIni, -1], [Lt, s.tampaFim, s.prolFim, 1]];
      const fill = ccw(pts.concat([[pts[pts.length - 1][0], pf.ymin], [pts[0][0], pf.ymin]]).filter((q, i, arr) => i === 0 || Math.hypot(q[0] - arr[i - 1][0], q[1] - arr[i - 1][1]) > 1e-6));
      const prol = cl(num(s.prolComp, 0.05), 0.005, 1);
      pontas.forEach(([sv, tampa, pr, lado]) => {
        const st = estacoes(TR, Math.max(0, sv - (lado > 0 ? esp : 0)), Math.min(Lt, sv + (lado < 0 ? esp : 0)));
        if (tampa) try { P.add(varrer(T, fill, st, y0, [true, true]), mat, 0, 0, 0, { tinta: true }); } catch (e) { /* perfil sem área */ }
        /* [284ª] "chapa que é um prolongamento da seção transversal para fora, para além da calha [...] perpendicular a linha de contorno
           naquele ponto e perpendicular a extensão da peça": no plano da seção da ponta, do lado de fora do perfil até `prol` além dele, com a
           altura do lado de fora (do ponto mais alto da aba de fora até o mais baixo) */
        if (pr) {
          const fora = pts.filter((q, i) => (pf.e[i].tag === 'fora' || (i > 0 && pf.e[i - 1].tag === 'fora'))), ys = (fora.length ? fora : pts).map((q) => q[1]);
          const x0 = pf.xmax, yA = Math.min(...ys), yB = Math.max(...ys), ret = ccw([[x0 - esp, yA], [x0 + prol, yA], [x0 + prol, yB], [x0 - esp, yB]]);
          P.add(varrer(T, ret, st, y0, [true, true]), mat, 0, 0, 0, { tinta: true });
        }
      });
    }
    if (c.g) c.g.userData.rufo284 = { corte: pf.corte, L: Lt, ref: y0 };
  }

  /* ─────────────── 2D: a faixa do perfil ao longo do contorno (recortes vazados) ─────────────── */
  function draw2D(renderer, ctx, obj, box, strokeColor, strokeW) {
    const d = OD.REG['rufo-pingadeira'], m = d.modelos[obj.modelo] || d.modelos[d.padrao], s = cfgDe(obj, m), W = num(obj.largura, m.w), D = num(obj.profundidade, m.d);
    const pf = perfil(s), TR = trilho(contorno(s, W, D)), kx = box.w / W, kz = box.h / D, P2 = (x, z) => [x * kx, z * kz];
    const rcs = (Array.isArray(s.recortes) ? s.recortes : []).filter((r) => r && r.on !== false && (r.parte || 'tudo') === 'tudo').map((r) => [num(r.u, 0) - Math.max(0.005, num(r.comp, 0.1)) / 2, num(r.u, 0) + Math.max(0.005, num(r.comp, 0.1)) / 2]);
    ctx.save(); ctx.fillStyle = s.acab === 'preto' ? 'rgba(40,42,46,0.85)' : 'rgba(176,184,192,0.85)'; ctx.strokeStyle = strokeColor || 'rgba(0,0,0,0.6)'; ctx.lineWidth = Math.max(1, (strokeW || 1) * 0.7);
    livres(TR.L, rcs).forEach(([a, b]) => {
      const st = estacoes(TR, a, b), ext = st.map((q) => P2(q.p[0] + q.n[0] * pf.xmax * q.k, q.p[1] + q.n[1] * pf.xmax * q.k)), int = st.map((q) => P2(q.p[0] + q.n[0] * pf.xmin * q.k, q.p[1] + q.n[1] * pf.xmin * q.k)).reverse();
      ctx.beginPath(); ext.concat(int).forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fill(); ctx.stroke();
    });
    ctx.setLineDash([4, 3]); ctx.strokeStyle = 'rgba(30,64,175,0.8)'; ctx.beginPath(); TR.vert.forEach((v, i) => { const [x, y] = P2(v.p[0], v.p[1]); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }); ctx.stroke();   /* linha do contorno (referência) */
    ctx.restore();
  }

  const MODELOS = {
    muro15: { rotulo: 'Rufo pingadeira de muro 15 cm (corte ≈ 30) — barra 3 m, duas águas', info: 'Capa de alumínio sobre o muro de 15 cm, abas de 5 cm com pingadeira, caimento de 3 % para os dois lados.', w: 0.2, d: 3, h: 0.07, cfg: { perfil: 'capa-muro', L: 0.15 } },
    muro25: { rotulo: 'Rufo pingadeira de muro 25 cm (corte ≈ 40) — barra 3 m, uma água para fora', w: 0.3, d: 3, h: 0.08, cfg: { perfil: 'capa-muro', L: 0.25, caiPara: 'fora' } },
    platibanda: { rotulo: 'Pingadeira de platibanda 20 cm (aba de fora 6 cm, por dentro 2 cm, caimento para o telhado)', w: 0.25, d: 3, h: 0.08, cfg: { perfil: 'platibanda', L: 0.2, abaF: 0.06, abaD: 0.02, caiPara: 'dentro' } },
    externo: { rotulo: 'Rufo externo de encosto (corte ≈ 28) — 10 cm na parede, 15 cm sobre a telha', w: 0.18, d: 3, h: 0.12, cfg: { perfil: 'externo', hv: 0.1, ls: 0.15, incl: 0 } },
    interno: { rotulo: 'Rufo interno embutido (corte ≈ 33) — friso de 3 cm na alvenaria', w: 0.2, d: 3, h: 0.16, cfg: { perfil: 'interno', hv: 0.13, ls: 0.15, friso: 0.03, incl: 0 } },
    cumeeira: { rotulo: 'Rufo capa de cumeeira (corte ≈ 40) — abas de 18 cm, telhado 30 %', w: 0.36, d: 3, h: 0.07, cfg: { perfil: 'cumeeira', la: 0.18, incl: 0.3 } },
    muro362: { rotulo: 'Capa de muro galvanizada 30 cm — abas rentes com bainha para dentro, chapa envelhecida', info: 'Topo quase plano, abas de 6 cm encostadas no muro com a dobra voltada para dentro (bainha), chapa galvanizada com o aspecto gasto do tempo.', w: 0.32, d: 3, h: 0.08, cfg: { perfil: 'capa-muro', L: 0.3, abaF: 0.06, abaD: 0.06, afast: 0.004, cai: 0.01, caiPara: 'duas', gola: 0.012, golaPara362: 'dentro', acab: 'gasto362' } },
    beiral: { rotulo: 'Pingadeira de beiral — contorno retangular do telhado 6 × 8 m (testeira 8 cm)', w: 6, d: 8, h: 0.1, cfg: { perfil: 'beiral', contorno: 'retangulo', ls: 0.1, abaF: 0.08, incl: 0.3, prolComp: 0.05 } },
  };
  Object.keys(MODELOS).forEach((k) => { MODELOS[k].build = construir; });

  const IT = window.Itens282;
  const campo = (rot, id, val, ex, tit) => '<label class="map-panel-field" title="' + esc(tit || '') + '"><span>' + rot + '</span><input type="number" step="any" id="' + id + '" value="' + val + '"' + (ex || '') + '></label>';
  const chk = (id, rot, on, tit) => '<label class="map-panel-field" style="flex:0 0 auto;flex-direction:row;gap:6px;align-items:center;white-space:nowrap" title="' + esc(tit || '') + '"><input type="checkbox" id="' + id + '" style="width:auto"' + (on ? ' checked' : '') + '> <span>' + rot + '</span></label>';
  const sel = (id, rot, ops, v, tit) => '<label class="map-panel-field" title="' + esc(tit || '') + '"><span>' + rot + '</span><select id="' + id + '">' + ops.map(([k, r]) => '<option value="' + k + '"' + (k === v ? ' selected' : '') + '>' + esc(r) + '</option>').join('') + '</select></label>';
  const cfgRecortes = (s) => ({ id: 'rf284-rc', pref: 'rfrc', titulo: '✂️ Recortes', rotNovo: 'Recorte', lista: Array.isArray(s.recortes) ? s.recortes : [], padrao: false, dica: 'Vazio na peça (passagem de cano, pilar, encontro com outra peça). Posição = centro do recorte, medido ao longo do contorno a partir do início.',
    campos: [{ f: 'u', rot: 'Posição (cm, do início)', minV: 0 }, { f: 'comp', rot: 'Comprimento (cm)', minV: 0.005 }, { f: 'parte', rot: 'Parte', tipo: 'sel', ops: [['tudo', 'A seção inteira'], ['fora', 'Só o lado de fora'], ['dentro', 'Só o lado de dentro'], ['topo', 'Só o topo']] }],
    snaps: [], novo: (lst) => { const u = lst[lst.length - 1]; return { id: IT.uid('rc'), nome: 'Recorte ' + (lst.length + 1), on: true, u: u ? +(num(u.u, 0) + 0.5).toFixed(3) : 0.5, comp: u ? num(u.comp, 0.1) : 0.1, parte: u ? u.parte || 'tudo' : 'tudo' }; } });

  OD.registrar('rufo-pingadeira', {
    rotulo: 'Rufo / pingadeira de alumínio (muro, platibanda, encosto, cumeeira, beiral)', icone: '🧱', padrao: 'muro15', semEmpilhar: true, modelos: MODELOS,
    painelExtra: (obj) => {
      const d = OD.REG['rufo-pingadeira'], m = d.modelos[obj.modelo] || d.modelos[d.padrao], s = cfgDe(obj, m), pf = perfil(s), p = s.perfil;
      const muro = p === 'capa-muro' || p === 'platibanda', enc = p === 'externo' || p === 'interno';
      const corteC = cm(pf.corte), cortes = [25, 28, 30, 33, 40, 50], cc = cortes.find((v) => v >= corteC - 0.5);
      let h = '<div class="map-panel-section rf284"><div class="map-panel-section-title">🧱 Rufo / pingadeira</div>'
        + sel('rf-perfil', 'Perfil', PERFIS, p, 'Tipo de peça (a seção dobrada)')
        + sel('rf-cont', 'Contorno', CONTORNOS, s.contorno, 'Linha ao longo da qual a peça corre: reto (na Profundidade), em L, em U ou o retângulo inteiro (Largura × Profundidade) — o contorno de um telhado. +x/para fora = lado de fora do contorno.')
        + '<div style="font-size:11px;opacity:.8;margin:0 0 4px">Corte (chapa plana antes de dobrar) ≈ <b>' + String(corteC).replace('.', ',') + ' cm</b>' + (cc ? ' → barra comercial de corte ' + cc + ' cm' : '') + '. Comprimento ao longo do contorno: ' + (Math.round(trilho(contorno(s, num(obj.largura, m.w), num(obj.profundidade, m.d))).L * 100) / 100).toString().replace('.', ',') + ' m. A referência (' + (muro ? 'topo do muro' : enc ? 'encontro telhado/parede' : p === 'cumeeira' ? 'cumeeira' : 'borda do telhado') + ') fica ' + String(cm(pf.ref)).replace('.', ',') + ' cm acima da base do objeto.</div>';
      if (muro) h += campo('Largura do muro (cm)', 'rf-L', cm(num(s.L, 0.15)), ' min="4" max="150"') + campo('Aba de fora (cm)', 'rf-af', cm(num(s.abaF, 0.05)), ' min="1" max="40"') + campo('Aba de dentro (cm)', 'rf-ad', cm(num(s.abaD, p === 'platibanda' ? 0.02 : 0.05)), ' min="0.5" max="40"')
        + campo('Caimento do topo (%)', 'rf-cai', +(num(s.cai, 0.03) * 100).toFixed(2), ' min="0" max="30" step="0.5"', '2–5 %: a água não para em cima') + sel('rf-para', 'Caimento para', [['duas', 'Os dois lados (duas águas)'], ['fora', 'O lado de fora'], ['dentro', 'O lado de dentro']], s.caiPara || (p === 'platibanda' ? 'dentro' : 'duas'));
      if (enc) h += campo('Altura na parede (cm)', 'rf-hv', cm(num(s.hv, 0.1)), ' min="2" max="50"') + campo('Sobre a telha (cm)', 'rf-ls', cm(num(s.ls, 0.15)), ' min="3" max="60"') + campo((p === 'interno' ? 'Embutido na alvenaria' : 'Friso na parede') + ' (cm)', 'rf-fr', cm(num(s.friso, p === 'interno' ? 0.03 : 0.02)), ' min="0" max="10"');
      if (p === 'cumeeira') h += campo('Aba de cada lado (cm)', 'rf-la', cm(num(s.la, 0.18)), ' min="3" max="60"');
      if (p === 'beiral') h += campo('Sobre o telhado (cm)', 'rf-ls', cm(num(s.ls, 0.1)), ' min="3" max="60"') + campo('Testeira / aba vertical (cm)', 'rf-af', cm(num(s.abaF, 0.08)), ' min="1" max="40"');
      if (!muro) h += campo('Inclinação do telhado (%)', 'rf-incl', +(num(s.incl, 0.3) * 100).toFixed(1), ' min="0" max="300" step="1"', 'Telha cerâmica ≈ 30–35 %; fibrocimento/metálica ≈ 10–15 %; 0 = encontro lateral (sem inclinação na seção)');
      h += campo('Pingadeira — dobra (cm)', 'rf-gola', cm(num(s.gola, 0.012)), ' min="0" max="6" step="0.1"', 'Dobra na ponta da aba (0 = sem)')
        + sel('rf-gpara', 'Dobra das abas', [['fora', 'Para fora, a 45° (pingadeira: a gota cai longe da parede)'], ['dentro', 'Para dentro (bainha rente, voltada para a parede)']], s.golaPara362 === 'dentro' ? 'dentro' : 'fora', 'Vale para as abas de todos os perfis')
        + (muro || p === 'beiral' ? campo('Afastamento da parede (cm)', 'rf-afs', cm(num(s.afast, 0.01)), ' min="0" max="10" step="0.1"') : '')
        + campo('Espessura da chapa (mm)', 'rf-esp', +(num(s.esp, 0.0006) * 1000).toFixed(2), ' min="0.3" max="5" step="0.05"', 'Alumínio/galvanizado: 0,5–0,65 mm')
        + sel('rf-acab', 'Acabamento', ACABS, s.acab) + campo('Emendas a cada (m)', 'rf-em', num(s.emenda, 3), ' min="0" max="12" step="0.5"', 'Barras de 2, 3 ou 6 m, transpasse de 5 cm (0 = peça inteira, sem emendas)');
      if (s.contorno !== 'retangulo') h += '<div style="font-size:11.5px;font-weight:600;margin:6px 0 2px">Pontas</div><div style="display:flex;gap:4px 14px;flex-wrap:wrap">'
        + chk('rf-pi', 'Prolongamento no início', !!s.prolIni, 'Chapa que continua a seção para fora do contorno, no plano da ponta') + chk('rf-pf', 'Prolongamento no fim', !!s.prolFim) + chk('rf-ti', 'Tampa no início', !!s.tampaIni) + chk('rf-tf', 'Tampa no fim', !!s.tampaFim) + '</div>'
        + '<div' + (s.prolIni || s.prolFim ? '' : ' data-esmaecido="1" style="opacity:.45"') + '>' + campo('Prolongamento — quanto passa para fora (cm)', 'rf-pc', cm(num(s.prolComp, 0.05)), ' min="0.5" max="100"' + (s.prolIni || s.prolFim ? '' : ' disabled')) + '</div>';
      return h + (IT ? IT.secao(cfgRecortes(s)) : '') + '</div>';
    },
    wireExtra: (panel, obj, ctx, salvar) => {
      const box = panel.querySelector('.rf284'); if (!box) return;
      const d = OD.REG['rufo-pingadeira'], m = () => d.modelos[obj.modelo] || d.modelos[d.padrao];
      const vivo = () => (((ctx && ctx._map && ctx._map.objects) || []).find((o) => o.id === obj.id)) || obj;
      const reabrir = () => setTimeout(() => { if (panel.isConnected && ctx && typeof ctx._openObjectPanel === 'function') ctx._openObjectPanel(vivo(), ctx._engine ? { modoVer3D: true } : undefined); }, 0);
      const up = (p, re) => { const s1 = Object.assign({}, cfgDe(vivo(), m()), p), pf = perfil(s1), patch = { rufo284: s1 }; if (s1.contorno === 'reto') patch.largura = +Math.max(0.02, pf.xmax - pf.xmin).toFixed(4); patch.altura = +Math.max(0.005, pf.ymax - pf.ymin).toFixed(4); salvar(patch); if (re) reabrir(); };
      const nm = (id, f) => box.querySelector('#' + id)?.addEventListener('change', (e) => { const v = parseFloat(String(e.target.value).replace(',', '.')); if (Number.isFinite(v)) up(f(v), true); });
      const sl = (id, k) => box.querySelector('#' + id)?.addEventListener('change', (e) => up({ [k]: e.target.value }, true));
      const ck = (id, k) => box.querySelector('#' + id)?.addEventListener('change', (e) => up({ [k]: e.target.checked }, true));
      sl('rf-perfil', 'perfil'); sl('rf-para', 'caiPara'); sl('rf-acab', 'acab'); sl('rf-gpara', 'golaPara362');
      box.querySelector('#rf-cont')?.addEventListener('change', (e) => { const v = e.target.value, o = vivo(), patch = { contorno: v }; up(patch, false); if (v !== 'reto' && num(o.largura, 0) < 0.5) salvar({ largura: Math.max(1, num(o.profundidade, 3)) }); reabrir(); });
      nm('rf-L', (v) => ({ L: cl(v / 100, 0.04, 1.5) })); nm('rf-af', (v) => ({ abaF: cl(v / 100, 0.01, 0.4) })); nm('rf-ad', (v) => ({ abaD: cl(v / 100, 0.005, 0.4) })); nm('rf-cai', (v) => ({ cai: cl(v / 100, 0, 0.3) }));
      nm('rf-hv', (v) => ({ hv: cl(v / 100, 0.02, 0.5) })); nm('rf-ls', (v) => ({ ls: cl(v / 100, 0.03, 0.6) })); nm('rf-fr', (v) => ({ friso: cl(v / 100, 0, 0.1) })); nm('rf-la', (v) => ({ la: cl(v / 100, 0.03, 0.6) }));
      nm('rf-incl', (v) => ({ incl: cl(v / 100, 0, 3) })); nm('rf-gola', (v) => ({ gola: cl(v / 100, 0, 0.06) })); nm('rf-afs', (v) => ({ afast: cl(v / 100, 0, 0.1) })); nm('rf-esp', (v) => ({ esp: cl(v / 1000, 0.0003, 0.005) }));
      nm('rf-em', (v) => ({ emenda: cl(v, 0, 12) })); nm('rf-pc', (v) => ({ prolComp: cl(v / 100, 0.005, 1) }));
      ck('rf-pi', 'prolIni'); ck('rf-pf', 'prolFim'); ck('rf-ti', 'tampaIni'); ck('rf-tf', 'tampaFim');
      if (IT) { const cfg = cfgRecortes(cfgDe(vivo(), m())); cfg.gravar = (lista) => up({ recortes: lista || [] }, false); cfg.redesenhar = reabrir; IT.ligar(panel, cfg); }
    },
  });
  if (window.ObjectTypes) { const t = ObjectTypes.get('rufo-pingadeira'); if (t) { t.matchesDraw2D = (o) => o.tipo === 'rufo-pingadeira'; t.draw2D = draw2D; } }
  try { if (window.Engine3D && Array.isArray(Engine3D.TIPOS_ESTRUTURA) && !Engine3D.TIPOS_ESTRUTURA.includes('rufo-pingadeira')) Engine3D.TIPOS_ESTRUTURA.push('rufo-pingadeira'); } catch (e) { /* ignora */ }
  window.RufoPingadeira284 = { perfil, deslocar, contorno, trilho, estacoes, varrer, construir, MODELOS, PERFIS };
})();
