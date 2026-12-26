/* =====================================================================================================================
 * js/objetos/od-rampa-canteiro.js — [255ª] RAMPA DE ACESSO e CANTEIRO DE PEDRA GRÊS (objetos novos do ObjDet).
 *
 * Pedidos (fotos em "novos objetos": rampa.jpg, início da rampa.jpg, parte de baixo da rampa.jpg, canteiro com pedra grês.jpg,
 * canteiro com dimensões menores.jpg, quina do canteiro com pedra grês.jpg):
 *   'rampa'     "Um objeto rampa, como uma rampa de acesso, podendo configurar a seção transversal e comprimento das vigas de baixo e se têm
 *               ou não. Poder controlar a inclinação, a quantidade de pilares, se são em cada lado ou um único pilar extenso se estendendo de
 *               um lado a outro e suas dimensões."
 *               → laje de concreto (piso de concreto lavado/granilha) com o perfil lateral subindo no sentido +Z local; desnível = Altura do
 *                 objeto, comprimento = Profundidade (projeção horizontal), largura = Largura; inclinação em % e em graus no painel (muda o
 *                 comprimento); patamares intermediários e de chegada (NBR 9050: ≥ 1,20 m); guia de balizamento; corrimão/guarda-corpo de tubo
 *                 (duplo 0,70 + 0,92 m, simples 0,92 m ou guarda-corpo 1,05 m + corrimãos) com prolongamento de 30 cm; embaixo: laje com
 *                 vão livre ou maciça (aterro); vigas de borda (longitudinais) e vigas transversais (seção b × h e comprimento), pilares em
 *                 cada lado, um pilar central ou um pilar-parede de lado a lado (seção e comprimento). Dá para andar em cima no Ver em 3D
 *                 (superfície inclinada, ver ganchoSuperficie) e passar por baixo do vão livre.
 *   'canteiro'  "Feito com pedra grês cortada em blocos retangulares/quadrados com terra dentro ou vazio, tendo a possibilidade de se plantar
 *               grama, árvore." → blocos de grês com face rústica (picotada) ou serrada, juntas de argamassa clara, amarração em meia pedra e
 *               quinas alternadas por fiada (como na foto da quina); formato retangular/quadrado ou em L; terra (nível abaixo do topo) ou
 *               vazio; grama, folhagens/arbustos (folhagem tipo calathea, dracena, capim) e árvore (copa, ipê, palmeira, dracena-arbórea).
 * PESQUISA (notas da rodada): NBR 9050:2020 — i = h·100/c; desnível ≤ 1,50 m → 5 %; ≤ 1,00 m → 6,25 %; ≤ 0,80 m → 8,33 % (máx. 15 segmentos);
 *   largura ≥ 1,20 m (recomendado 1,50); patamares ≥ 1,20 m (recomendado 1,50) no início, fim e entre segmentos; corrimãos dos dois lados a
 *   0,92 e 0,70 m, Ø 3–4,5 cm, prolongamento ≥ 30 cm; guia de balizamento ≥ 5 cm. Pedra grês (arenito) de alicerce: fiadas de 9–17 cm de
 *   espessura; tijoleta 14 × 43 cm; acabamento natural (rústico) ou serrado.
 * ESTIMADO pelas fotos: rampa de 1,60 m com vigas de borda de 15 × 30 cm, viga transversal 20 × 40 cm sobre pilares de 30 × 30 cm, corrimão
 *   amarelo Ø 4,5 cm com montantes a cada 1,5 m; canteiro alto de 6 fiadas de blocos 30 × 15 × 15 cm, junta de 1,2 cm; canteiro baixo de
 *   2 fiadas de blocos 60 × 20 × 18 cm.
 * Convenções do ObjDet: frente = +z, base em y = 0, x = largura. JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const { registrar } = window.ObjDet;
  const num = (v, d) => (Number.isFinite(+v) && v !== '' && v != null ? +v : d);
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const cm = (m) => Math.round(m * 1000) / 10;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const TAU = Math.PI * 2;
  /* gerador pseudoaleatório com semente (o mesmo objeto sempre sai igual) */
  const rng = (s) => { let x = (Math.abs(Math.floor(s)) % 2147483646) + 1; return () => { x = (x * 16807) % 2147483647; return (x - 1) / 2147483646; }; };
  const semente = (obj) => { const id = String((obj && obj.id) || 'x'); let h = 7; for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 1000003; return h; };

  /* ─────────────────────────── utilidades de perfil (u, y) ─────────────────────────── */
  /** Valor da poligonal [[u, y]...] (u crescente) em u. */
  function valor(pl, u) {
    if (u <= pl[0][0]) return pl[0][1]; const L = pl[pl.length - 1]; if (u >= L[0]) return L[1];
    for (let i = 1; i < pl.length; i++) if (u <= pl[i][0]) { const a = pl[i - 1], b = pl[i], du = b[0] - a[0]; return du < 1e-9 ? b[1] : a[1] + (b[1] - a[1]) * (u - a[0]) / du; }
    return L[1];
  }
  /** Poligonal max(piso, pl − off) com os pontos onde cruza o piso. */
  function abaixar(pl, off, piso) {
    const out = [], f = (p) => [p[0], p[1] - off];
    for (let i = 0; i < pl.length; i++) {
      const b = f(pl[i]);
      if (i > 0) { const a = f(pl[i - 1]); if ((a[1] - piso) * (b[1] - piso) < 0) { const t = (piso - a[1]) / (b[1] - a[1]); out.push([a[0] + (b[0] - a[0]) * t, piso]); } }
      out.push([b[0], Math.max(piso, b[1])]);
    }
    return out;
  }
  /** Fundo da laje: deslocamento PERPENDICULAR de espessura t de cada trecho (laje inclinada e patamares com a mesma espessura). */
  function fundoLaje(top, t) {
    const L = []; for (let i = 0; i < top.length - 1; i++) { const a = top[i], b = top[i + 1], du = b[0] - a[0]; if (du < 1e-9) continue; const k = (b[1] - a[1]) / du; L.push({ u0: a[0], u1: b[0], k, c: a[1] - k * a[0] - t * Math.sqrt(1 + k * k) }); }
    const out = [[L[0].u0, L[0].k * L[0].u0 + L[0].c]];
    for (let i = 1; i < L.length; i++) { const p = L[i - 1], q = L[i]; if (Math.abs(p.k - q.k) < 1e-9) continue; const u = (q.c - p.c) / (p.k - q.k); out.push([u, p.k * u + p.c]); }
    const z = L[L.length - 1]; out.push([z.u1, z.k * z.u1 + z.c]);
    return out;
  }
  /** Recorta a poligonal ao intervalo [a, b] de u (com os pontos das pontas). */
  function recortar(pl, a, b) { const out = [[a, valor(pl, a)]]; pl.forEach((p) => { if (p[0] > a + 1e-9 && p[0] < b - 1e-9) out.push([p[0], p[1]]); }); out.push([b, valor(pl, b)]); return out; }
  /** Primeiro u em que a poligonal passa de y (ou null). */
  function cruza(pl, y) { for (let i = 1; i < pl.length; i++) { const a = pl[i - 1], b = pl[i]; if (a[1] < y && b[1] >= y) return a[0] + (b[0] - a[0]) * (y - a[1]) / Math.max(1e-9, b[1] - a[1]); if (i === 1 && a[1] >= y) return a[0]; } return null; }
  /** Sólido extrudado: polígono (u, y) no plano lateral, de x = x0 a x = x1; u → z = u + z0 (local). */
  function solidoUY(P, T, poly, x0, x1, z0, mat, opc) {
    const lim = []; poly.forEach((p) => { const q = lim[lim.length - 1]; if (!q || Math.abs(q[0] - p[0]) > 1e-6 || Math.abs(q[1] - p[1]) > 1e-6) lim.push(p); });
    if (lim.length > 2 && Math.abs(lim[0][0] - lim[lim.length - 1][0]) < 1e-6 && Math.abs(lim[0][1] - lim[lim.length - 1][1]) < 1e-6) lim.pop();
    if (lim.length < 3 || x1 - x0 < 1e-4) return;
    let ar = 0; for (let i = 0; i < lim.length; i++) { const a = lim[i], b = lim[(i + 1) % lim.length]; ar += a[0] * b[1] - b[0] * a[1]; } if (Math.abs(ar) < 1e-7) return;
    const sh = new T.Shape(); lim.forEach(([u, y], i) => (i ? sh.lineTo(u, y) : sh.moveTo(u, y)));
    const g = new T.ExtrudeGeometry(sh, { depth: x1 - x0, bevelEnabled: false });
    /* (u, y, w) → (x = x1 − w, y, z = z0 + u): determinante +1 (faces continuam para fora) */
    g.applyMatrix4(new T.Matrix4().set(0, 0, -1, x1, 0, 1, 0, 0, 1, 0, 0, z0, 0, 0, 0, 1)); g.computeVertexNormals();
    porMaterial(P, T, g, mat, opc);
  }
  /** [375ª] põe a geometria com textura em metros (Piso/Parede) e, se o material vier por face ({ porFace, topo, plano, lado, fundo }), separada */
  function porMaterial(P, T, g, mat, opc) {
    const X = window.Texturas375, metros = (m) => !!(X && m && m.userData && X.emMetros(m.userData.t375));
    if (mat && mat.porFace) { const gs = separarFaces(T, g); ['topo', 'plano', 'lado', 'fundo'].forEach((k) => { if (gs[k]) P.add(gs[k], (k === 'plano' && mat.plano) || mat[k === 'plano' ? 'topo' : k], 0, 0, 0, opc); }); g.dispose(); return; }
    P.add(metros(mat) ? X.uv(T, g.index ? g.toNonIndexed() : g) : g, mat, 0, 0, 0, opc);
  }
  /** [375ª] separa uma geometria nas faces de cima (inclinada = topo, horizontal = plano), de baixo e dos lados, com UV em metros */
  function separarFaces(T, g0, junto) {
    const g = g0.index ? g0.toNonIndexed() : g0, at = Object.keys(g.attributes), P = g.attributes.position, a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), L = { topo: [], plano: [], fundo: [], lado: [] };
    for (let i = 0; i + 2 < P.count; i += 3) { a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, i + 1); c.fromBufferAttribute(P, i + 2); b.sub(a); c.sub(a); b.cross(c).normalize(); L[b.y > 0.99999 && !junto ? 'plano' : b.y > 0.6 ? 'topo' : b.y < -0.6 ? 'fundo' : 'lado'].push(i); }
    const out = {}; Object.keys(L).forEach((k) => { if (!L[k].length) return; const n = new T.BufferGeometry(); at.forEach((nm) => { const s = g.attributes[nm], t = s.itemSize, arr = new Float32Array(L[k].length * 3 * t); L[k].forEach((i, j) => { for (let q = 0; q < 3 * t; q++) arr[j * 3 * t + q] = s.array[i * t + q]; }); n.setAttribute(nm, new T.BufferAttribute(arr, t)); }); if (window.Texturas375) Texturas375.uv(T, n); out[k] = n; });
    return out;
  }

  /* ═══════════════════════════════════════ RAMPA ═══════════════════════════════════════ */
  const RAMPA_PAD = {
    espessura: 0.12, preench: 'vao', inter: 0, fim: false, compPat: 1.2,
    guia: true, guiaH: 0.08, guiaL: 0.12,
    corrimao: 'duplo', lados: 'ambos', diam: 0.045, corCorrimao: '#e8b81a', passo: 1.5, prolong: 0.3,
    vigaLong: true, vigaLongB: 0.15, vigaLongH: 0.3,
    vigaTrans: true, vigaTransB: 0.2, vigaTransH: 0.4, vigaTransComp: 0,
    pilares: 2, arranjo: 'lados', pilarB: 0.3, pilarD: 0.3, paredeComp: 0, piso: 'granilha',
  };
  function rampaCfg(obj, m) { return Object.assign({}, RAMPA_PAD, (m && m.cfg) || {}, (obj && obj.rampa) || {}); }
  /** Perfil do piso da rampa (u = 0 no pé, u = D no topo), segmentos inclinados e patamares. */
  function perfilRampa(W, D, H, s) {
    const nI = cl(Math.round(num(s.inter, 0)), 0, 14), fim = !!s.fim, nP = nI + (fim ? 1 : 0);
    let Lp = cl(num(s.compPat, 1.2), 0.3, 20); if (D - Lp * nP < 0.2 * (nI + 1)) Lp = Math.max(0.05, (D - 0.2 * (nI + 1)) / Math.max(1, nP));
    const Li = Math.max(0.05, D - Lp * nP), ls = Li / (nI + 1), hs = H / (nI + 1), top = [[0, 0]], pats = [];
    let u = 0, y = 0;
    for (let i = 0; i <= nI; i++) { u += ls; y += hs; top.push([u, y]); if (i < nI) { pats.push([u, u + Lp]); u += Lp; top.push([u, y]); } }
    if (fim) { pats.push([u, u + Lp]); u += Lp; top.push([u, y]); }
    return { top, pats, Li, ls, hs, i: hs / ls, Lp };
  }
  /** Inclinação máxima por segmento (NBR 9050:2020, tabela 4/5) para o desnível do segmento. */
  function maxNbr(hs) { if (hs <= 0.075) return 12.5; if (hs <= 0.2) return 10; if (hs <= 0.8) return 8.33; if (hs <= 1.0) return 6.25; if (hs <= 1.5) return 5; return null; }

  function texConcreto(K, chave, base, grao) {
    return K.textura('rampa_' + chave, (g, w, h) => {
      g.fillStyle = base; g.fillRect(0, 0, w, h);
      const R = rng(chave.length * 977 + 13);
      for (let i = 0; i < (grao ? 9000 : 2500); i++) { const v = (R() * 70 - 35) | 0, a = grao ? 0.55 : 0.18; g.fillStyle = 'rgba(' + (128 + v) + ',' + (128 + v) + ',' + (124 + v) + ',' + a + ')'; const sz = grao ? 1 + R() * 2.2 : 1 + R() * 3; g.fillRect(R() * w, R() * h, sz, sz); }
      if (!grao) for (let i = 0; i < 14; i++) { g.fillStyle = 'rgba(70,72,70,0.05)'; g.beginPath(); g.ellipse(R() * w, R() * h, 10 + R() * 40, 6 + R() * 20, R() * 3, 0, TAU); g.fill(); }
    }, 256, 256, { roughness: 0.92 });
  }

  function construirRampa(P, c) {
    const { K, T, W, H, D, obj, m } = c, s = rampaCfg(obj, m), pf = perfilRampa(W, D, H, s), top = pf.top, z0 = -D / 2;
    const t = cl(num(s.espessura, 0.12), 0.04, 0.6);
    const conc = texConcreto(K, 'liso', '#9c9d98', false), piso = s.piso === 'liso' ? conc : texConcreto(K, 'granilha', '#8f908b', true);
    /* laje: topo = perfil; fundo = laje inclinada (vão livre) ou o chão (maciça/aterro) */
    const maciça = s.preench === 'macico';
    if (!maciça) solidoUY(P, T, top.concat(abaixar(fundoLaje(top, t), 0, 0).reverse()), -W / 2, W / 2, z0, piso);
    else {   /* com aterro: corpo de concreto liso até o chão e uma capa de 2 cm do piso por cima (sem faces sobrepostas) */
      const cap = 0.02, uc = cruza(top, cap), corpo = uc == null ? null : [[uc, 0]].concat(abaixar(top, cap, 0).filter((p) => p[0] > uc + 1e-6)).concat([[D, 0]]);
      if (corpo) solidoUY(P, T, corpo, -W / 2, W / 2, z0, conc);
      solidoUY(P, T, top.concat((uc == null ? [[D, 0]] : abaixar(top, cap, 0)).slice().reverse()), -W / 2, W / 2, z0, piso);
    }
    const base = maciça ? null : abaixar(fundoLaje(top, t), 0, 0);
    /* guia de balizamento (meio-fio baixo nas bordas, acompanhando o piso) */
    const gH = s.guia ? cl(num(s.guiaH, 0.08), 0.03, 0.3) : 0, gL = s.guia ? cl(num(s.guiaL, 0.12), 0.04, 0.4) : 0;
    if (s.guia) { const gpl = top.map((p) => [p[0], p[1] + gH]).concat(top.slice().reverse()); [-1, 1].forEach((sd) => solidoUY(P, T, gpl, sd > 0 ? W / 2 - gL : -W / 2, sd > 0 ? W / 2 : -W / 2 + gL, z0, conc)); }
    /* estrutura de baixo (só com vão livre) */
    const pilares = [];
    if (!maciça) {
      const vb = cl(num(s.vigaLongB, 0.15), 0.05, W / 2), vh = cl(num(s.vigaLongH, 0.3), 0.05, 2);
      let fundoViga = base;
      if (s.vigaLong) {   /* vigas de borda: logo abaixo da laje, nas duas laterais */
        const a = cruza(base, 0.0005); if (a != null) {
          const topoV = recortar(base, a, D), fundoV = abaixar(topoV, vh, 0);
          [-1, 1].forEach((sd) => solidoUY(P, T, topoV.concat(fundoV.slice().reverse()), sd > 0 ? W / 2 - vb : -W / 2, sd > 0 ? W / 2 : -W / 2 + vb, z0, conc));
          fundoViga = abaixar(base, vh, 0);
        }
      }
      const nL = cl(Math.round(num(s.pilares, 2)), 0, 30), pb = cl(num(s.pilarB, 0.3), 0.08, 3), pd = cl(num(s.pilarD, 0.3), 0.08, 3);
      if (nL > 0) {
        const tb = Math.max(cl(num(s.vigaTransB, 0.2), 0.05, 2), s.vigaTrans ? pd : 0), th = cl(num(s.vigaTransH, 0.4), 0.05, 3);
        let Lt = num(s.vigaTransComp, 0) > 0.05 ? +s.vigaTransComp : W; if (Math.abs(Lt - W) < 0.004) Lt = W - 0.003;   /* ponta da viga 1,5 mm para dentro da face da laje (sem faces coplanares) */
        const uMin = cruza(base, 0.5) != null ? cruza(base, 0.5) : D * 0.5, uMax = D - Math.max(tb, pd) / 2;
        for (let i = 1; i <= nL; i++) {
          const uc = nL === 1 ? uMax : uMin + (uMax - uMin) * (i - 1) / (nL - 1), ua = Math.max(0, uc - Math.max(tb, pd) / 2), ub = Math.min(D, uc + Math.max(tb, pd) / 2);
          let yb;   /* fundo da viga transversal (horizontal) — pelo menos tão fundo quanto as vigas de borda */
          const minBase = Math.min(valor(base, ua), valor(base, ub)), minV = Math.min(valor(fundoViga, ua), valor(fundoViga, ub));
          if (s.vigaTrans) {
            yb = Math.min(minBase - th, minV - 0.001); if (yb < 0.15) continue;
            const ta = Math.max(0, uc - tb / 2), tb2 = Math.min(D, uc + tb / 2), tp = recortar(base, ta, tb2);
            solidoUY(P, T, tp.concat([[tb2, yb], [ta, yb]]), -Lt / 2, Lt / 2, z0, conc);
          } else yb = null;
          /* pilares: em cada lado, um no meio ou um pilar-parede de lado a lado */
          const arr = s.arranjo === 'parede' || s.arranjo === 'centro' ? s.arranjo : 'lados', ins = 0.003;
          const faixas = arr === 'parede' ? [[-(num(s.paredeComp, 0) > 0.05 ? Math.min(+s.paredeComp, Lt) : Lt) / 2 + ins, (num(s.paredeComp, 0) > 0.05 ? Math.min(+s.paredeComp, Lt) : Lt) / 2 - ins]]
            : arr === 'centro' ? [[-pb / 2, pb / 2]] : [[-W / 2 + ins, -W / 2 + ins + pb], [W / 2 - ins - pb, W / 2 - ins]];
          const za = uc - pd / 2, zb = uc + pd / 2;
          faixas.forEach(([x0, x1]) => {
            if (yb != null) solidoUY(P, T, [[za, 0], [zb, 0], [zb, yb], [za, yb]], x0, x1, z0, conc);
            else { const tp = recortar(base, Math.max(0, za), Math.min(D, zb)); if (Math.min(tp[0][1], tp[tp.length - 1][1]) < 0.15) return; solidoUY(P, T, [[tp[tp.length - 1][0], 0], [tp[0][0], 0]].concat(tp), x0, x1, z0, conc); }
            pilares.push({ x0, x1, za, zb });
          });
        }
      }
    }
    /* corrimão / guarda-corpo de tubo (alturas medidas do piso) */
    const tipo = s.corrimao, lados = s.lados;
    if (tipo !== 'nenhum' && lados !== 'nenhum') {
      const r = cl(num(s.diam, 0.045), 0.02, 0.08) / 2, met = K.pintado(s.corCorrimao || '#e8b81a'), alturas = tipo === 'simples' ? [0.92] : tipo === 'guarda' ? [0.7, 0.92, 1.05] : [0.7, 0.92];
      const topoC = Math.max(...alturas), pr = cl(num(s.prolong, 0.3), 0, 1), passo = cl(num(s.passo, 1.5), 0.5, 4);
      const xs = []; if (lados === 'ambos' || lados === 'direito') xs.push(-(W / 2 - (s.guia ? gL / 2 : 0.06))); if (lados === 'ambos' || lados === 'esquerdo') xs.push(W / 2 - (s.guia ? gL / 2 : 0.06));
      xs.forEach((x) => {
        alturas.forEach((ha) => {
          const pts = [[x, ha - 0.1, z0 - pr], [x, ha, z0 - pr]].concat(top.map((p) => [x, p[1] + ha, z0 + p[0]])).concat([[x, H + ha, z0 + D + pr], [x, H + ha - 0.1, z0 + D + pr]]);
          if (pr < 0.01) { pts.splice(0, 2); pts.splice(pts.length - 2, 2); }
          P.tubo(pts, r, met, { seg: 10 });
        });
        /* montantes */
        const n = Math.max(1, Math.ceil((D - 0.2) / passo)); for (let i = 0; i <= n; i++) { const u = 0.1 + (D - 0.2) * i / n, y0 = valor(top, u) + gH; P.cil(r, r, topoC - gH, x, y0 + (topoC - gH) / 2, z0 + u, met, { seg: 10 }); }
      });
    }
    c._rampaPerfil = pf;
  }

  /* ═══════════════════════════════════════ CANTEIRO ═══════════════════════════════════════ */
  const CANT_PAD = { formato: 'retangular', corteL: 0.5, corteP: 0.5, blocoC: 0.3, blocoA: 0.15, blocoE: 0.15, junta: 0.012, acabamento: 'rustico', tom: 'natural', limo: true,
    preench: 'terra', nivel: 0.05, grama: false, arbustos: 0, tipoArbusto: 'folhagem', arvore: 'nenhuma', alturaArvore: 3, corJunta: '#d9d2c3' };
  function cantCfg(obj, m) { return Object.assign({}, CANT_PAD, (m && m.cfg) || {}, (obj && obj.canteiro) || {}); }
  /** Contorno (local x, z) em sentido anti-horário visto de cima (x à direita, z para baixo no 2D). */
  function contornoCanteiro(W, D, s) {
    if (s.formato === 'L') {
      const cW = cl(num(s.corteL, 0.5), 0.1, W - 0.3), cD = cl(num(s.corteP, 0.5), 0.1, D - 0.3);
      return [[-W / 2, -D / 2], [W / 2, -D / 2], [W / 2, D / 2 - cD], [W / 2 - cW, D / 2 - cD], [W / 2 - cW, D / 2], [-W / 2, D / 2]];
    }
    return [[-W / 2, -D / 2], [W / 2, -D / 2], [W / 2, D / 2], [-W / 2, D / 2]];
  }
  const areaPol = (p) => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[i], r = p[(i + 1) % p.length]; a += q[0] * r[1] - r[0] * q[1]; } return a / 2; };
  /** Polígono deslocado para dentro em d (contorno retilíneo). */
  function paraDentro(poly, d) {
    const sg = areaPol(poly) > 0 ? 1 : -1, n = poly.length, N = [];
    for (let i = 0; i < n; i++) { const a = poly[i], b = poly[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; N.push([-(b[1] - a[1]) / L * sg, (b[0] - a[0]) / L * sg]); }
    return poly.map((p, i) => { const a = N[(i - 1 + n) % n], b = N[i]; return [p[0] + (a[0] + b[0]) * d, p[1] + (a[1] + b[1]) * d]; });
  }
  const dentroPol = (poly, x, z) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, zi] = poly[i], [xj, zj] = poly[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };

  const TONS = {
    natural: ['#b9a48e', '#c2ae97', '#a99782', '#b6a08c', '#c6b5a0'],
    rosado: ['#c3a08f', '#bc9886', '#cfae9c', '#b08e7d', '#c7a595'],
    cinza: ['#a8a39a', '#b3ada3', '#9d988f', '#b9b3a8', '#a29c92'],
    amarelado: ['#c9b48a', '#d1bd95', '#bea97f', '#c4ae86', '#d4c39e'],
  };
  function matPedra(K, base, limo, rustico) {
    return K.textura('gres_' + base + (limo ? 'L' : '') + (rustico ? 'R' : 'S'), (g, w, h) => {
      g.fillStyle = base; g.fillRect(0, 0, w, h);
      const R = rng(parseInt(base.slice(1), 16) % 99991 + (rustico ? 7 : 3));
      for (let i = 0; i < 7000; i++) { const v = (R() * 90 - 45) | 0, rr = R() < 0.18 ? 35 : 0, cl2 = R() < 0.08 ? 60 : 0; g.fillStyle = 'rgba(' + (165 + v + rr + cl2) + ',' + (150 + v + cl2) + ',' + (135 + v + cl2) + ',0.5)'; const sz = 1 + R() * (rustico ? 2.5 : 1.4); g.fillRect(R() * w, R() * h, sz, sz); }   /* grãos de areia (claros, rosados e escuros) */
      if (rustico) for (let i = 0; i < 260; i++) { g.fillStyle = 'rgba(55,45,38,' + (0.12 + R() * 0.15) + ')'; g.beginPath(); g.arc(R() * w, R() * h, 0.8 + R() * 1.6, 0, TAU); g.fill(); }   /* marcas do picão (face picotada) */
      if (rustico) for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(60,50,40,' + (0.05 + R() * 0.08) + ')'; g.beginPath(); g.ellipse(R() * w, R() * h, 4 + R() * 14, 2 + R() * 8, R() * 3, 0, TAU); g.fill(); }
      /* arestas um pouco mais escuras (desgaste) */
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(40,35,30,0.18)'); gr.addColorStop(0.08, 'rgba(40,35,30,0)'); gr.addColorStop(0.92, 'rgba(40,35,30,0)'); gr.addColorStop(1, 'rgba(40,35,30,0.22)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      if (limo) { const gl = g.createLinearGradient(0, 0, 0, h); gl.addColorStop(0, 'rgba(70,90,50,0)'); gl.addColorStop(1, 'rgba(70,90,50,0.35)'); g.fillStyle = gl; g.fillRect(0, 0, w, h); for (let i = 0; i < 25; i++) { g.fillStyle = 'rgba(80,100,55,0.12)'; g.beginPath(); g.ellipse(R() * w, h * (0.5 + R() * 0.5), 6 + R() * 20, 3 + R() * 8, 0, 0, TAU); g.fill(); } }
    }, 128, 128, { roughness: 0.95 });
  }
  /** Bloco com face rústica: caixa subdividida com os vértices de dentro das faces grandes empurrados para fora (0–6 mm). */
  function blocoGeo(T, L, A, E, rustico, R) {
    if (!rustico) return new T.BoxGeometry(L, A, E);
    const g = new T.BoxGeometry(L, A, E, 3, 2, 1), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      if (Math.abs(x) < L / 2 - 1e-5 && Math.abs(y) < A / 2 - 1e-5 && Math.abs(Math.abs(z) - E / 2) < 1e-6) p.setZ(i, z + Math.sign(z) * (0.0015 + R() * 0.0045));
      else if (Math.abs(x) < L / 2 - 1e-5 && Math.abs(z) < E / 2 - 1e-5 && Math.abs(Math.abs(y) - A / 2) < 1e-6 && y > 0) p.setY(i, y + R() * 0.002);
    }
    g.computeVertexNormals(); return g;
  }

  function construirCanteiro(P, c) {
    const { K, T, W, H, D, obj, m } = c, s = cantCfg(obj, m), R = rng(semente(obj) + 11);
    const poly = contornoCanteiro(W, D, s), sg = areaPol(poly) > 0 ? 1 : -1, n = poly.length;
    const e = cl(num(s.blocoE, 0.15), 0.05, Math.min(W, D) / 2.2), j = cl(num(s.junta, 0.012), 0.002, 0.04), cb = cl(num(s.blocoC, 0.3), 0.08, 2);
    const nf = Math.max(1, Math.round(H / cl(num(s.blocoA, 0.15), 0.04, 1))), hc = H / nf, rust = s.acabamento !== 'serrado';
    const tons = TONS[s.tom] || TONS.natural, mats = tons.map((b) => matPedra(K, b, false, rust)), matsL = tons.map((b) => matPedra(K, b, true, rust));
    const arg = K.plastico(s.corJunta || '#d9d2c3', 0.97);
    /* paredes: aresta i de V[i] a V[i+1]; normal para dentro; convexidade de cada vértice */
    const W_ = [];
    for (let i = 0; i < n; i++) {
      const a = poly[i], b = poly[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], nn = [-t[1] * sg, t[0] * sg];
      W_.push({ a, L, t, nn });
    }
    const convexo = (k) => { const p = W_[(k - 1 + n) % n].t, q = W_[k].t; return (p[0] * q[1] - p[1] * q[0]) * sg > 0; };   /* vértice k (início da parede k) */
    W_.forEach((w, i) => { w.cIni = convexo(i); w.cFim = convexo((i + 1) % n); });
    const emT = (w, tt, nn) => [w.a[0] + w.t[0] * tt + w.nn[0] * nn, w.a[1] + w.t[1] * tt + w.nn[1] * nn];
    W_.forEach((w, i) => {
      const ry = Math.atan2(-w.t[1], w.t[0]);
      /* núcleo de argamassa (3 mm para dentro das faces; aparece nas juntas) */
      /* paredes pares passam pela quina, as ímpares param na face de dentro delas (núcleos encostados, sem sobreposição) */
      const par = i % 2 === 0, ponta = (cvx) => (cvx ? (par ? 0.003 : e - 0.003) : (par ? -e + 0.003 : -0.003));
      const ci = ponta(w.cIni), cf = w.L - ponta(w.cFim), pc = emT(w, (ci + cf) / 2, e / 2);
      P.caixa(cf - ci, H - 0.007, e - 0.006, pc[0], 0.003 + (H - 0.007) / 2, pc[1], arg, { ry, semArred: true });
      for (let f = 0; f < nf; f++) {
        const ext = (i + f) % 2 === 0;   /* fiadas alternadas: ora esta parede passa na quina, ora a vizinha (amarração da foto da quina) */
        const ta = w.cIni ? (ext ? 0 : e) : (ext ? -e : 0), tb = w.L - (w.cFim ? (ext ? 0 : e) : (ext ? -e : 0)), Lw = tb - ta; if (Lw < 0.02) continue;
        const nb = Math.max(1, Math.round(Lw / cb)), cc = Lw / nb, pecas = (f % 2 === 1 && nb >= 2) ? [cc / 2].concat(Array(nb - 1).fill(cc), [cc / 2]) : Array(nb).fill(cc);
        const y0 = f * hc + (f > 0 ? j / 2 : 0), y1 = (f + 1) * hc - (f < nf - 1 ? j / 2 : 0);
        let u = ta;
        pecas.forEach((len, k) => {
          const l0 = u + (u > ta + 1e-6 || !ext ? j / 2 : 0), l1 = u + len - (k < pecas.length - 1 || !ext ? j / 2 : 0);   /* parede que encosta na vizinha: junta também na quina */ u += len; if (l1 - l0 < 0.01) return;
          const p = emT(w, (l0 + l1) / 2, e / 2), tone = Math.floor(R() * mats.length), mm = s.limo && f < Math.ceil(nf / 2) ? matsL[tone] : mats[tone];
          P.add(blocoGeo(T, l1 - l0, y1 - y0, e, rust, R), mm, p[0], (y0 + y1) / 2, p[1], { ry });
        });
      }
    });
    /* terra, grama e plantas */
    const dentro = paraDentro(poly, e + 0.002), shp = () => { const sh = new T.Shape(); dentro.forEach(([x, z], i) => (i ? sh.lineTo(x, -z) : sh.moveTo(x, -z))); return sh; };
    if (s.preench !== 'vazio') {
      const yT = cl(H - cl(num(s.nivel, 0.05), 0, H - 0.05), 0.03, H), terra = K.textura('terra_canteiro', (g, w, h) => { g.fillStyle = '#4a3526'; g.fillRect(0, 0, w, h); const r = rng(5); for (let i = 0; i < 5000; i++) { const v = (r() * 50 - 25) | 0; g.fillStyle = 'rgba(' + (85 + v) + ',' + (62 + v) + ',' + (44 + v) + ',0.6)'; g.fillRect(r() * w, r() * h, 1 + r() * 2.5, 1 + r() * 2.5); } for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(120,90,50,0.35)'; g.fillRect(r() * w, r() * h, 3 + r() * 8, 1); } }, 128, 128, { roughness: 1 });
      const gt = new T.ExtrudeGeometry(shp(), { depth: yT - 0.02, bevelEnabled: false }); gt.rotateX(-Math.PI / 2); gt.translate(0, 0.02, 0); P.add(gt, terra, 0, 0, 0);
      const plantas = window.ODRampaCanteiro && ODRampaCanteiro._plantas;
      if (plantas) plantas(P, c, s, dentro, yT, R);
    }
  }

  /* ─────────────────────────── vegetação do canteiro ─────────────────────────── */
  function folha(P, T, x, y, z, comp, larg, ry, rx, mat) { const g = new T.SphereGeometry(0.5, 8, 4); g.scale(larg, 0.012, comp); g.translate(0, 0, comp / 2); P.add(g, mat, x, y, z, { ry, rx }); }
  function pontoDentro(poly, R, margem) {
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; poly.forEach(([x, z]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); });
    for (let k = 0; k < 40; k++) { const x = x0 + margem + R() * Math.max(0, x1 - x0 - 2 * margem), z = z0 + margem + R() * Math.max(0, z1 - z0 - 2 * margem); if (dentroPol(poly, x, z)) return [x, z]; }
    return [(x0 + x1) / 2, (z0 + z1) / 2];
  }
  function plantas(P, c, s, poly, yT, R) {
    const { K, T } = c, ar = Math.abs(areaPol(poly));
    if (s.grama) {
      const grama = K.textura('grama_canteiro', (g, w, h) => { g.fillStyle = '#3f6e2a'; g.fillRect(0, 0, w, h); const r = rng(9); for (let i = 0; i < 4000; i++) { const v = (r() * 60 - 30) | 0; g.fillStyle = 'rgba(' + (70 + v) + ',' + (120 + v) + ',' + (50 + v) + ',0.6)'; g.fillRect(r() * w, r() * h, 1, 2 + r() * 3); } }, 128, 128, { roughness: 1 });
      const sh = new T.Shape(); poly.forEach(([x, z], i) => (i ? sh.lineTo(x, -z) : sh.moveTo(x, -z)));
      const gc = new T.ShapeGeometry(sh); gc.rotateX(-Math.PI / 2); const uv = gc.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3, uv.getY(i) * 3);
      P.add(gc, grama, 0, yT + 0.003, 0);
      /* folhas de grama: tufos de 3 lâminas (triângulos), juntados numa geometria só */
      const nT = Math.min(2500, Math.round(ar * 420)), pos = [];
      for (let i = 0; i < nT; i++) {
        const [x, z] = pontoDentro(poly, R, 0.01);
        for (let k = 0; k < 3; k++) { const a = R() * TAU, hh = 0.04 + R() * 0.06, w = 0.006, ix = Math.cos(a) * w, iz = Math.sin(a) * w, lx = Math.cos(a + 1.3) * hh * 0.35, lz = Math.sin(a + 1.3) * hh * 0.35; pos.push(x - ix, yT, z - iz, x + ix, yT, z + iz, x + lx, yT + hh, z + lz); }
      }
      if (pos.length) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0.5), 2)); g.computeVertexNormals(); P.add(g, K.planta(0x4c8a32), 0, 0, 0); }
    }
    const nA = cl(Math.round(num(s.arbustos, 0)), 0, 40), tipo = s.tipoArbusto, v1 = K.planta(0x2f6b2a), v2 = K.planta(0x3d7f35), v3 = K.planta(0x5c8f3e);
    for (let i = 0; i < nA; i++) {
      const [x, z] = pontoDentro(poly, R, 0.12), hh = 0.35 + R() * 0.35;
      if (tipo === 'capim') { for (let k = 0; k < 16; k++) { const a = R() * TAU, l = hh * (0.6 + R() * 0.5); folha(P, T, x, yT + 0.01, z, l, 0.025, a, -0.25 - R() * 0.7, k % 2 ? v2 : v3); } }
      else if (tipo === 'dracena') { for (let k = 0; k < 12; k++) { const a = R() * TAU, l = hh * (0.7 + R() * 0.5), g = new T.ConeGeometry(0.018, l, 4); g.scale(1, 1, 0.25); g.translate(0, l / 2, 0); P.add(g, k % 2 ? v1 : v2, x, yT, z, { ry: a, rz: (R() - 0.5) * 0.5, rx: (R() - 0.5) * 0.5 }); } }
      else {   /* folhagem tipo calathea (foto do canteiro alto): hastes finas e folhas largas listradas */
        const fl = K.textura('calathea', (g, w, h) => { g.fillStyle = '#2c6b3a'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(210,235,215,0.8)'; g.lineWidth = 2; for (let k = 1; k < 9; k++) { g.beginPath(); g.moveTo(w / 2, h * k / 9); g.lineTo(w * 0.05, h * k / 9 - h * 0.08); g.moveTo(w / 2, h * k / 9); g.lineTo(w * 0.95, h * k / 9 - h * 0.08); g.stroke(); } g.fillStyle = 'rgba(220,240,220,0.9)'; g.fillRect(w / 2 - 1, 0, 2, h); }, 64, 64, { roughness: 0.7, side: T.DoubleSide });
        for (let k = 0; k < 9; k++) {
          const a = k / 9 * TAU + R() * 0.5, rr = 0.04 + R() * 0.08, hy = hh * (0.55 + R() * 0.45), px = x + Math.cos(a) * rr, pz = z + Math.sin(a) * rr;
          P.tubo([[x, yT, z], [px, yT + hy, pz]], 0.003, K.planta(0x6b3b2a));
          folha(P, T, px, yT + hy, pz, 0.16 + R() * 0.08, 0.07, -a + Math.PI / 2, -0.5 - R() * 0.6, fl);
        }
      }
    }
    if (s.arvore && s.arvore !== 'nenhuma') {
      const Ha = cl(num(s.alturaArvore, 3), 0.8, 15), tronco = K.madeira(0x5b3a21), x = 0, z = 0, y = yT;
      if (s.arvore === 'palmeira') {
        P.cil(Ha * 0.018, Ha * 0.025, Ha * 0.88, x, y + Ha * 0.44, z, K.pintado(0x9c958a), { seg: 10 });
        for (let a = 0; a < 9; a++) { const an = a / 9 * TAU, l = Ha * 0.3; P.caixa(l, 0.02, Ha * 0.05, x + Math.cos(an) * l * 0.42, y + Ha * 0.9, z - Math.sin(an) * l * 0.42, K.planta(0x356b2a), { ry: an, rz: -0.45 }); }
      } else if (s.arvore === 'dracena') {   /* dracena-arbórea da foto do canteiro baixo: 2–3 troncos finos e tufos de folhas em espada */
        const nt = 3; for (let k = 0; k < nt; k++) {
          const a = k / nt * TAU + 0.4, d = Ha * (0.12 + 0.06 * k), hk = Ha * (0.75 + 0.25 * (k % 2)), topo = [x + Math.cos(a) * d, y + hk, z + Math.sin(a) * d];
          P.tubo([[x + Math.cos(a) * 0.02, y, z + Math.sin(a) * 0.02], [x + Math.cos(a) * d * 0.3, y + hk * 0.5, z + Math.sin(a) * d * 0.3], topo], 0.025 + 0.01 * (nt - k) / nt, tronco, { curvo: true, seg: 7 });
          for (let f = 0; f < 18; f++) { const b = R() * TAU, l = 0.35 + R() * 0.25, g = new T.ConeGeometry(0.02, l, 4); g.scale(1, 1, 0.2); g.translate(0, l / 2, 0); P.add(g, f % 2 ? v1 : v3, topo[0], topo[1], topo[2], { ry: b, rz: (R() - 0.5) * 2.2, rx: (R() - 0.5) * 2.2 }); }
        }
      } else {
        const copa = s.arvore === 'ipe' ? K.planta(0xf2c230) : K.planta(0x3e7a2e), k = Ha / 5.8;
        P.cil(0.08 * k + 0.02, 0.12 * k + 0.03, Ha * 0.55, x, y + Ha * 0.275, z, tronco, { seg: 10 });
        P.tubo([[x, y + Ha * 0.42, z], [x + 0.6 * k, y + Ha * 0.6, z + 0.2 * k]], 0.05 * k + 0.01, tronco, { seg: 6 }); P.tubo([[x, y + Ha * 0.45, z], [x - 0.5 * k, y + Ha * 0.62, z - 0.3 * k]], 0.05 * k + 0.01, tronco, { seg: 6 });
        [[0, 0.71, 0, 1.7], [0.9, 0.64, 0.4, 1.2], [-0.9, 0.66, -0.4, 1.25], [0.2, 0.62, -1.0, 1.1], [-0.3, 0.62, 1.0, 1.1]].forEach(([a, b, cc, r]) => P.esfera(r * k, x + a * k, y + b * Ha, z + cc * k, copa, { seg: 12, segV: 8 }));
      }
    }
  }

  /* ─────────────────────────── modelos ─────────────────────────── */
  const RAMPA_MODELOS = {
    elevada_vigas: { rotulo: 'Rampa elevada de concreto com vigas e pilares — 1,60 × 12,0 m, desnível 0,96 m (8 %)', info: 'Vigas de borda, viga transversal sobre pilares, corrimão duplo amarelo e guia de balizamento', w: 1.6, d: 12, h: 0.96,
      cfg: { pilares: 2, arranjo: 'lados' } },
    elevada_parede: { rotulo: 'Rampa elevada com patamar sobre pilares-parede — 1,50 × 20,4 m, desnível 1,50 m (8,33 % + patamares de 1,20 m)', info: '2 segmentos de 0,75 m (NBR 9050: ≤ 0,80 m a 8,33 %), patamar intermediário e de chegada', w: 1.5, d: 20.4, h: 1.5,
      cfg: { inter: 1, fim: true, compPat: 1.2, pilares: 3, arranjo: 'parede', pilarD: 0.2 } },
    acesso_833: { rotulo: 'Rampa de acesso maciça 8,33 % (1:12) — 1,50 × 9,60 m, desnível 0,80 m', info: 'Aterro até o chão, guia de balizamento e corrimão duplo (0,70 e 0,92 m) dos dois lados', w: 1.5, d: 9.6, h: 0.8,
      cfg: { preench: 'macico', vigaLong: false, vigaTrans: false, pilares: 0 } },
    acesso_5: { rotulo: 'Rampa suave 5 % (1:20) — 1,20 × 6,0 m, desnível 0,30 m', w: 1.2, d: 6, h: 0.3, cfg: { preench: 'macico', vigaLong: false, vigaTrans: false, pilares: 0, corrimao: 'simples' } },
  };
  Object.keys(RAMPA_MODELOS).forEach((k) => { RAMPA_MODELOS[k].build = construirRampa; });
  const CANT_MODELOS = {
    alto_folhagens: { rotulo: 'Canteiro alto de pedra grês — 6 fiadas de blocos 30 × 15 cm (96 cm), com folhagens', info: 'Face rústica, juntas claras, amarração nas quinas', w: 2.4, d: 1.2, h: 0.96,
      cfg: { blocoC: 0.3, blocoA: 0.16, blocoE: 0.15, arbustos: 8, tipoArbusto: 'folhagem', nivel: 0.04 } },
    baixo_arvore: { rotulo: 'Canteiro baixo — 2 fiadas de blocos 60 × 20 cm, com árvore (dracena) e capim', info: 'Como na foto do canteiro menor', w: 1.8, d: 0.9, h: 0.42,
      cfg: { blocoC: 0.6, blocoA: 0.21, blocoE: 0.18, arbustos: 5, tipoArbusto: 'capim', arvore: 'dracena', alturaArvore: 2.6, limo: true, tom: 'cinza' } },
    quadrado_grama: { rotulo: 'Canteiro quadrado com grama e árvore — 1,20 × 1,20 m, 3 fiadas (45 cm)', w: 1.2, d: 1.2, h: 0.45, cfg: { grama: true, arvore: 'copa', alturaArvore: 3.5, limo: false } },
    em_L: { rotulo: 'Canteiro com arbustos — 3,0 × 2,4 m, 4 fiadas (60 cm)', info: 'Retangular ou em L: escolha no campo Formato (este modelo começa em L)', w: 3.0, d: 2.4, h: 0.6, cfg: { formato: 'L', corteL: 1.8, corteP: 1.4, arbustos: 10, tipoArbusto: 'dracena', grama: true } },
    vazio: { rotulo: 'Canteiro vazio (só as paredes de pedra) — 1,50 × 1,00 m, 4 fiadas (60 cm)', w: 1.5, d: 1.0, h: 0.6, cfg: { preench: 'vazio', limo: false, tom: 'rosado' } },
  };
  Object.keys(CANT_MODELOS).forEach((k) => { CANT_MODELOS[k].build = construirCanteiro; });

  /* ─────────────────────────── painéis ─────────────────────────── */
  const campo = (rot, id, val, ex, tit) => '<label class="map-panel-field" title="' + esc(tit || '') + '"><span>' + rot + '</span><input type="number" step="any" id="' + id + '" value="' + val + '"' + (ex || '') + '></label>';
  const sel = (id, rot, ops, v, tit) => '<label class="map-panel-field" title="' + esc(tit || '') + '"><span>' + rot + '</span><select id="' + id + '">' + ops.map(([k, r]) => '<option value="' + k + '"' + (String(k) === String(v) ? ' selected' : '') + '>' + esc(r) + '</option>').join('') + '</select></label>';
  const chk = (id, rot, v, tit) => '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center" title="' + esc(tit || '') + '"><input type="checkbox" id="' + id + '" style="width:auto"' + (v ? ' checked' : '') + '> <span>' + rot + '</span></label>';
  const cor = (id, rot, v, tit) => '<label class="map-panel-field" title="' + esc(tit || '') + '"><span>' + rot + '</span><input type="color" id="' + id + '" value="' + esc(v) + '"></label>';
  function ligar(panel, id, fn, tipo) { const el = panel.querySelector('#' + id); if (!el) return; el.addEventListener('change', () => { if (tipo === 'chk') return fn(el.checked); if (tipo === 'txt') return fn(el.value); const v = parseFloat(String(el.value).replace(',', '.')); if (Number.isFinite(v)) fn(v); }); }
  const modeloDe = (obj, def) => def.modelos[obj && obj.modelo] || def.modelos[def.padrao];
  const reabrir = (panel, obj, ctx) => setTimeout(() => {
    if (!panel.isConnected || !ctx || typeof ctx._openObjectPanel !== 'function') return; const st = panel.scrollTop;
    const vivo = ((ctx._map && ctx._map.objects) || []).find((o) => o.id === obj.id) || obj;
    Promise.resolve(ctx._openObjectPanel(vivo, ctx._engine ? { modoVer3D: true } : undefined)).then((p) => { if (p) p.scrollTop = st; }).catch(() => {});
  }, 0);

  const DEF_RAMPA = {
    rotulo: 'Rampa de acesso (concreto)', padrao: 'elevada_vigas', modelos: RAMPA_MODELOS, semEmpilhar: true,
    painelExtra(obj) {
      const m = modeloDe(obj, DEF_RAMPA), s = rampaCfg(obj, m), W = num(obj.largura, m.w), D = num(obj.profundidade, m.d), H = num(obj.altura, m.h), pf = perfilRampa(W, D, H, s);
      const ip = pf.i * 100, gr = Math.atan(pf.i) * 180 / Math.PI, mx = maxNbr(pf.hs), ok = mx != null && ip <= mx + 0.005;
      const nbr = 'Segmento: ' + cm(pf.hs).toFixed(1).replace('.', ',') + ' cm de desnível em ' + (pf.ls).toFixed(2).replace('.', ',') + ' m → ' + ip.toFixed(2).replace('.', ',') + ' % (' + gr.toFixed(2).replace('.', ',') + '°). '
        + (mx == null ? 'NBR 9050: desnível do segmento acima de 1,50 m — divida com patamares.' : ok ? '✓ NBR 9050 (máx. ' + String(mx).replace('.', ',') + ' % para este desnível).' : '⚠ NBR 9050: máx. ' + String(mx).replace('.', ',') + ' % para este desnível por segmento.');
      const vao = s.preench !== 'macico';
      return '<div class="map-panel-section"><div class="map-panel-section-title">♿ Rampa — inclinação e patamares</div>'
        + campo('Desnível (cm)', 'rp-h', cm(H), ' min="1" max="1500" step="1"', 'Altura que a rampa vence (topo do piso no fim). É a Altura do objeto.')
        + campo('Inclinação (%)', 'rp-i', +ip.toFixed(3), ' min="0.5" max="40" step="0.01"', 'i = desnível × 100 ÷ comprimento inclinado. Mudar a inclinação muda o comprimento (Profundidade) e mantém o desnível.')
        + campo('Inclinação (graus)', 'rp-g', +gr.toFixed(3), ' min="0.3" max="22" step="0.01"', 'A mesma inclinação em graus (8,33 % ≈ 4,76°; 5 % ≈ 2,86°).')
        + '<div style="font-size:11px;opacity:.8;margin:2px 0 4px">' + esc(nbr) + ' Comprimento total ' + D.toFixed(2).replace('.', ',') + ' m (inclinado ' + pf.Li.toFixed(2).replace('.', ',') + ' m).</div>'
        + campo('Patamares intermediários', 'rp-inter', Math.round(num(s.inter, 0)), ' min="0" max="14" step="1"', 'Divide a rampa em segmentos iguais com patamares planos entre eles (NBR 9050: ≥ 1,20 m).')
        + chk('rp-fim', 'Patamar de chegada (no topo)', !!s.fim, 'Trecho plano no fim da rampa, no nível de cima.')
        + campo('Comprimento dos patamares (cm)', 'rp-lp', cm(num(s.compPat, 1.2)), ' min="30" max="2000" step="1"', 'NBR 9050: mínimo 1,20 m, recomendado 1,50 m.')
        + campo('Espessura da laje (cm)', 'rp-t', cm(num(s.espessura, 0.12)), ' min="4" max="60" step="0.5"', 'Laje do piso da rampa (medida na perpendicular).')
        + sel('rp-pre', 'Embaixo da rampa', [['vao', 'Vão livre (laje sobre vigas e pilares)'], ['macico', 'Maciço (aterro até o chão)']], s.preench === 'macico' ? 'macico' : 'vao', 'Vão livre: dá para passar por baixo, com vigas e pilares. Maciço: fechado até o chão.')
        + sel('rp-piso', 'Piso', [['granilha', 'Concreto lavado (granilha)'], ['liso', 'Concreto liso']], s.piso === 'liso' ? 'liso' : 'granilha', 'Acabamento do piso (antiderrapante)')
        + '</div><div class="map-panel-section"><div class="map-panel-section-title">🦯 Guia e corrimão</div>'
        + chk('rp-guia', 'Guia de balizamento', !!s.guia, 'Meio-fio baixo nas bordas (NBR 9050: ≥ 5 cm onde não há parede).')
        + campo('Guia — altura (cm)', 'rp-gh', cm(num(s.guiaH, 0.08)), ' min="3" max="30" step="0.5"') + campo('Guia — largura (cm)', 'rp-gl', cm(num(s.guiaL, 0.12)), ' min="4" max="40" step="0.5"')
        + sel('rp-cor', 'Corrimão', [['duplo', 'Duplo — 0,70 e 0,92 m (NBR 9050)'], ['simples', 'Simples — 0,92 m'], ['guarda', 'Guarda-corpo 1,05 m + corrimãos 0,70 e 0,92 m'], ['nenhum', 'Sem corrimão']], s.corrimao, 'Alturas medidas do piso da rampa; prolongamento nas pontas.')
        + sel('rp-lados', 'Lados', [['ambos', 'Os dois lados'], ['direito', 'Só à direita de quem sobe'], ['esquerdo', 'Só à esquerda de quem sobe']], s.lados, '')
        + campo('Diâmetro do tubo (cm)', 'rp-d', cm(num(s.diam, 0.045)), ' min="2" max="8" step="0.1"', 'NBR 9050: seção circular de 3,0 a 4,5 cm.')
        + campo('Montantes a cada (m)', 'rp-passo', num(s.passo, 1.5), ' min="0.5" max="4" step="0.05"') + campo('Prolongamento nas pontas (cm)', 'rp-pr', cm(num(s.prolong, 0.3)), ' min="0" max="100" step="1"', 'NBR 9050: ≥ 30 cm no início e no fim, com a ponta virada para baixo.')
        + cor('rp-cc', 'Cor do corrimão', s.corCorrimao || '#e8b81a')
        + '</div>' + (vao ? '<div class="map-panel-section"><div class="map-panel-section-title">🏗️ Vigas e pilares (embaixo)</div>'
        + chk('rp-vl', 'Vigas de borda (longitudinais)', !!s.vigaLong, 'Vigas sob as duas laterais da laje, por todo o comprimento.')
        + campo('Viga de borda — largura b (cm)', 'rp-vlb', cm(num(s.vigaLongB, 0.15)), ' min="5" max="80" step="0.5"') + campo('Viga de borda — altura h abaixo da laje (cm)', 'rp-vlh', cm(num(s.vigaLongH, 0.3)), ' min="5" max="200" step="0.5"')
        + chk('rp-vt', 'Vigas transversais (sobre os pilares)', !!s.vigaTrans, 'Uma viga de lado a lado em cada linha de pilares; o pilar fica embaixo dela.')
        + campo('Viga transversal — largura b (cm)', 'rp-vtb', cm(num(s.vigaTransB, 0.2)), ' min="5" max="200" step="0.5"') + campo('Viga transversal — altura h (cm)', 'rp-vth', cm(num(s.vigaTransH, 0.4)), ' min="5" max="300" step="0.5"')
        + campo('Viga transversal — comprimento (cm)', 'rp-vtc', cm(num(s.vigaTransComp, 0) > 0.05 ? +s.vigaTransComp : W), ' min="10" max="3000" step="1"', 'Igual à largura da rampa ou maior (a viga avança dos dois lados, como entrando no prédio).')
        + campo('Linhas de apoio (pilares)', 'rp-np', Math.round(num(s.pilares, 2)), ' min="0" max="30" step="1"', 'Quantas linhas de pilares ao longo da rampa (a última fica no topo). 0 = sem pilares.')
        + sel('rp-arr', 'Pilares em cada linha', [['lados', 'Um pilar em cada lado'], ['parede', 'Pilar-parede único de lado a lado'], ['centro', 'Um pilar no meio']], s.arranjo, '')
        + campo('Pilar — largura (cm)', 'rp-pb', cm(num(s.pilarB, 0.3)), ' min="8" max="300" step="0.5"', 'Medida no sentido da largura da rampa (no pilar-parede, use Comprimento do pilar-parede).')
        + campo('Pilar — espessura (cm)', 'rp-pd', cm(num(s.pilarD, 0.3)), ' min="8" max="300" step="0.5"', 'Medida no sentido do comprimento da rampa.')
        + campo('Comprimento do pilar-parede (cm)', 'rp-pc', cm(num(s.paredeComp, 0) > 0.05 ? +s.paredeComp : W), ' min="10" max="3000" step="1"', 'Pilar-parede: de um lado ao outro (até o comprimento da viga transversal).')
        + '</div>' : '');
    },
    wireExtra(panel, obj, ctx, salvar) {
      const m = () => modeloDe(obj, DEF_RAMPA), up = (p, re) => { salvar({ rampa: Object.assign({}, (obj && obj.rampa) || {}, p) }); if (re) reabrir(panel, obj, ctx); };
      const Dpara = (i) => { const s = rampaCfg(obj, m()), H = num(obj.altura, m().h), nI = cl(Math.round(num(s.inter, 0)), 0, 14), nP = nI + (s.fim ? 1 : 0); return +(H / i + nP * cl(num(s.compPat, 1.2), 0.3, 20)).toFixed(4); };
      ligar(panel, 'rp-h', (v) => { salvar({ altura: cl(v / 100, 0.01, 15) }); reabrir(panel, obj, ctx); });
      ligar(panel, 'rp-i', (v) => { if (v > 0) { salvar({ profundidade: Dpara(v / 100) }); reabrir(panel, obj, ctx); } });
      ligar(panel, 'rp-g', (v) => { if (v > 0 && v < 60) { salvar({ profundidade: Dpara(Math.tan(v * Math.PI / 180)) }); reabrir(panel, obj, ctx); } });
      /* patamares: mantém a inclinação (o comprimento total cresce ou diminui junto) */
      const comPat = (p) => { const s0 = rampaCfg(obj, m()), W = num(obj.largura, m().w), D = num(obj.profundidade, m().d), H = num(obj.altura, m().h), i = perfilRampa(W, D, H, s0).i, s1 = Object.assign({}, s0, p); const nP = cl(Math.round(num(s1.inter, 0)), 0, 14) + (s1.fim ? 1 : 0); salvar({ rampa: Object.assign({}, (obj && obj.rampa) || {}, p), profundidade: +(H / i + nP * cl(num(s1.compPat, 1.2), 0.3, 20)).toFixed(4) }); reabrir(panel, obj, ctx); };
      ligar(panel, 'rp-inter', (v) => comPat({ inter: cl(Math.round(v), 0, 14) })); ligar(panel, 'rp-fim', (v) => comPat({ fim: v }), 'chk'); ligar(panel, 'rp-lp', (v) => comPat({ compPat: cl(v / 100, 0.3, 20) }));
      ligar(panel, 'rp-t', (v) => up({ espessura: cl(v / 100, 0.04, 0.6) })); ligar(panel, 'rp-pre', (v) => up({ preench: v }, true), 'txt'); ligar(panel, 'rp-piso', (v) => up({ piso: v }), 'txt');
      ligar(panel, 'rp-guia', (v) => up({ guia: v }), 'chk'); ligar(panel, 'rp-gh', (v) => up({ guiaH: cl(v / 100, 0.03, 0.3) })); ligar(panel, 'rp-gl', (v) => up({ guiaL: cl(v / 100, 0.04, 0.4) }));
      ligar(panel, 'rp-cor', (v) => up({ corrimao: v }), 'txt'); ligar(panel, 'rp-lados', (v) => up({ lados: v }), 'txt'); ligar(panel, 'rp-d', (v) => up({ diam: cl(v / 100, 0.02, 0.08) }));
      ligar(panel, 'rp-passo', (v) => up({ passo: cl(v, 0.5, 4) })); ligar(panel, 'rp-pr', (v) => up({ prolong: cl(v / 100, 0, 1) })); ligar(panel, 'rp-cc', (v) => up({ corCorrimao: v }), 'txt');
      ligar(panel, 'rp-vl', (v) => up({ vigaLong: v }), 'chk'); ligar(panel, 'rp-vlb', (v) => up({ vigaLongB: cl(v / 100, 0.05, 0.8) })); ligar(panel, 'rp-vlh', (v) => up({ vigaLongH: cl(v / 100, 0.05, 2) }));
      ligar(panel, 'rp-vt', (v) => up({ vigaTrans: v }), 'chk'); ligar(panel, 'rp-vtb', (v) => up({ vigaTransB: cl(v / 100, 0.05, 2) })); ligar(panel, 'rp-vth', (v) => up({ vigaTransH: cl(v / 100, 0.05, 3) })); ligar(panel, 'rp-vtc', (v) => up({ vigaTransComp: cl(v / 100, 0.1, 30) }));
      ligar(panel, 'rp-np', (v) => up({ pilares: cl(Math.round(v), 0, 30) })); ligar(panel, 'rp-arr', (v) => up({ arranjo: v }), 'txt');
      ligar(panel, 'rp-pb', (v) => up({ pilarB: cl(v / 100, 0.08, 3) })); ligar(panel, 'rp-pd', (v) => up({ pilarD: cl(v / 100, 0.08, 3) })); ligar(panel, 'rp-pc', (v) => up({ paredeComp: cl(v / 100, 0.1, 30) }));
    },
  };
  const DEF_CANT = {
    rotulo: 'Canteiro de pedra grês', padrao: 'alto_folhagens', modelos: CANT_MODELOS, naoApoio: false,
    painelExtra(obj) {
      const m = modeloDe(obj, DEF_CANT), s = cantCfg(obj, m), H = num(obj.altura, m.h), nf = Math.max(1, Math.round(H / cl(num(s.blocoA, 0.15), 0.04, 1)));
      return '<div class="map-panel-section"><div class="map-panel-section-title">🪨 Blocos de pedra grês</div>'
        + sel('ct-form', 'Formato', [['retangular', 'Retangular / quadrado'], ['L', 'Em L']], s.formato === 'L' ? 'L' : 'retangular', 'A pegada é Largura × Profundidade; no L, um canto é recortado.')
        + (s.formato === 'L' ? campo('Recorte do L — largura (cm)', 'ct-cl', cm(num(s.corteL, 0.5)), ' min="10" max="3000" step="1"') + campo('Recorte do L — profundidade (cm)', 'ct-cp', cm(num(s.corteP, 0.5)), ' min="10" max="3000" step="1"') : '')
        + campo('Bloco — comprimento (cm)', 'ct-bc', cm(num(s.blocoC, 0.3)), ' min="8" max="200" step="0.5"', 'Comprimento de cada pedra na face (as pedras de cada parede se ajustam ao comprimento dela).')
        + campo('Bloco — altura da fiada (cm)', 'ct-ba', cm(num(s.blocoA, 0.15)), ' min="4" max="100" step="0.5"', 'A Altura do canteiro é dividida em fiadas iguais (agora: ' + nf + ' fiada(s) de ' + cm(H / nf).toFixed(1).replace('.', ',') + ' cm).')
        + campo('Bloco — espessura da parede (cm)', 'ct-be', cm(num(s.blocoE, 0.15)), ' min="5" max="60" step="0.5"', 'Pedra grês de alicerce: 9–17 cm.')
        + campo('Fiadas', 'ct-nf', nf, ' min="1" max="40" step="1"', 'Muda a Altura do canteiro (fiadas × altura da fiada).')
        + campo('Junta (cm)', 'ct-j', cm(num(s.junta, 0.012)), ' min="0.2" max="4" step="0.1"', 'Argamassa entre as pedras.')
        + sel('ct-acab', 'Acabamento', [['rustico', 'Rústico (face picotada)'], ['serrado', 'Serrado (face lisa)']], s.acabamento === 'serrado' ? 'serrado' : 'rustico', '')
        + sel('ct-tom', 'Tom da pedra', [['natural', 'Natural (bege)'], ['rosado', 'Rosado'], ['cinza', 'Acinzentado'], ['amarelado', 'Amarelado']], s.tom, 'Cada pedra sorteia uma variação do tom.')
        + chk('ct-limo', 'Envelhecido (limo nas fiadas de baixo)', !!s.limo, 'Manchas esverdeadas de umidade.')
        + cor('ct-junc', 'Cor da junta', s.corJunta || '#d9d2c3')
        + '</div><div class="map-panel-section"><div class="map-panel-section-title">🌱 Preenchimento e plantio</div>'
        + sel('ct-pre', 'Dentro', [['terra', 'Terra'], ['vazio', 'Vazio']], s.preench === 'vazio' ? 'vazio' : 'terra', '')
        + (s.preench !== 'vazio' ? campo('Terra abaixo do topo (cm)', 'ct-niv', cm(num(s.nivel, 0.05)), ' min="0" max="200" step="0.5"')
          + chk('ct-gra', 'Grama', !!s.grama, 'Gramado sobre a terra (tufos de folhas).')
          + campo('Plantas (folhagens/arbustos)', 'ct-arb', Math.round(num(s.arbustos, 0)), ' min="0" max="40" step="1"')
          + sel('ct-tarb', 'Tipo das plantas', [['folhagem', 'Folhagem larga (calathea)'], ['dracena', 'Dracena / espada'], ['capim', 'Capim / clorofito']], s.tipoArbusto, '')
          + sel('ct-arv', 'Árvore', [['nenhuma', 'Sem árvore'], ['copa', 'Árvore de copa'], ['ipe', 'Ipê-amarelo'], ['palmeira', 'Palmeira'], ['dracena', 'Dracena-arbórea (troncos finos)']], s.arvore, 'Plantada no meio do canteiro.')
          + campo('Altura da árvore (m)', 'ct-ha', num(s.alturaArvore, 3), ' min="0.8" max="15" step="0.1"') : '')
        + '</div>';
    },
    wireExtra(panel, obj, ctx, salvar) {
      const m = () => modeloDe(obj, DEF_CANT), up = (p, re) => { salvar({ canteiro: Object.assign({}, (obj && obj.canteiro) || {}, p) }); if (re) reabrir(panel, obj, ctx); };
      ligar(panel, 'ct-form', (v) => up({ formato: v }, true), 'txt'); ligar(panel, 'ct-cl', (v) => up({ corteL: cl(v / 100, 0.1, 30) })); ligar(panel, 'ct-cp', (v) => up({ corteP: cl(v / 100, 0.1, 30) }));
      ligar(panel, 'ct-bc', (v) => up({ blocoC: cl(v / 100, 0.08, 2) })); ligar(panel, 'ct-ba', (v) => up({ blocoA: cl(v / 100, 0.04, 1) }, true)); ligar(panel, 'ct-be', (v) => up({ blocoE: cl(v / 100, 0.05, 0.6) }));
      ligar(panel, 'ct-nf', (v) => { const s = cantCfg(obj, m()); salvar({ altura: +(cl(Math.round(v), 1, 40) * cl(num(s.blocoA, 0.15), 0.04, 1)).toFixed(4) }); reabrir(panel, obj, ctx); });
      ligar(panel, 'ct-j', (v) => up({ junta: cl(v / 100, 0.002, 0.04) })); ligar(panel, 'ct-acab', (v) => up({ acabamento: v }), 'txt'); ligar(panel, 'ct-tom', (v) => up({ tom: v }), 'txt');
      ligar(panel, 'ct-limo', (v) => up({ limo: v }), 'chk'); ligar(panel, 'ct-junc', (v) => up({ corJunta: v }), 'txt');
      ligar(panel, 'ct-pre', (v) => up({ preench: v }, true), 'txt'); ligar(panel, 'ct-niv', (v) => up({ nivel: cl(v / 100, 0, 2) })); ligar(panel, 'ct-gra', (v) => up({ grama: v }), 'chk');
      ligar(panel, 'ct-arb', (v) => up({ arbustos: cl(Math.round(v), 0, 40) })); ligar(panel, 'ct-tarb', (v) => up({ tipoArbusto: v }), 'txt'); ligar(panel, 'ct-arv', (v) => up({ arvore: v }), 'txt'); ligar(panel, 'ct-ha', (v) => up({ alturaArvore: cl(v, 0.8, 15) }));
    },
  };

  /* ─────────────────────────── superfície para andar (Ver em 3D) ─────────────────────────── */
  /** Altura local da superfície sob (lx, lz) — rampa: piso inclinado; canteiro: topo das pedras ou a terra (vazio: chão). */
  const SUPERFICIE = {
    rampa(o, lx, lz) {
      const d = ObjDet.REG.rampa, m = d.modelos[o.modelo] || d.modelos[d.padrao], W = num(o.largura, m.w), D = num(o.profundidade, m.d), H = num(o.altura, m.h);
      if (Math.abs(lx) > W / 2 + 1e-6 || Math.abs(lz) > D / 2 + 1e-6) return null;
      return valor(perfilRampa(W, D, H, rampaCfg(o, m)).top, lz + D / 2);
    },
    canteiro(o, lx, lz) {
      const d = ObjDet.REG.canteiro, m = d.modelos[o.modelo] || d.modelos[d.padrao], W = num(o.largura, m.w), D = num(o.profundidade, m.d), H = num(o.altura, m.h), s = cantCfg(o, m);
      const poly = contornoCanteiro(W, D, s); if (!dentroPol(poly, lx, lz)) return 0;
      const e = cl(num(s.blocoE, 0.15), 0.05, Math.min(W, D) / 2.2), dentro = paraDentro(poly, e);
      if (!dentroPol(dentro, lx, lz)) return H;
      return s.preench === 'vazio' ? 0 : cl(H - cl(num(s.nivel, 0.05), 0, H - 0.05), 0.03, H);
    },
  };
  function ganchoSuperficie() {
    const M = window.Mapping; if (!M || !M.objectTopHeightAt || M._rampaCanteiroSup) return; M._rampaCanteiroSup = true;
    const orig = M.objectTopHeightAt.bind(M);
    M.objectTopHeightAt = function (o, x, y, alturaPiso, map) {
      const f = o && SUPERFICIE[o.tipo];
      if (f) { try { const a = o.angulo || 0, c = Math.cos(-a), sn = Math.sin(-a), dx = x - o.x, dy = y - o.y, v = f(o, dx * c - dy * sn, dx * sn + dy * c); if (v != null) return (o.elevacao || 0) + v; } catch (e) { /* cai no padrão */ } }
      return orig(o, x, y, alturaPiso, map);
    };
  }
  ganchoSuperficie(); document.addEventListener('DOMContentLoaded', ganchoSuperficie);

  /* ─────────────────────────── desenho 2D ─────────────────────────── */
  function draw2DRampa(renderer, ctx, obj, box, strokeColor, strokeW) {
    const d = ObjDet.REG.rampa, m = d.modelos[obj.modelo] || d.modelos[d.padrao], W = num(obj.largura, m.w), D = num(obj.profundidade, m.d), H = num(obj.altura, m.h), s = rampaCfg(obj, m), pf = perfilRampa(W, D, H, s);
    const kx = box.w / W, kz = box.h / D, z = (u) => (u - D / 2) * kz;
    ctx.save(); ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = Math.max(1, strokeW * 0.6);
    pf.pats.forEach(([a, b]) => { ctx.strokeRect(-box.w / 2, z(a), box.w, (b - a) * kz); });
    if (s.guia) { ctx.beginPath(); [-1, 1].forEach((sd) => { const x = sd * (W / 2 - num(s.guiaL, 0.12)) * kx; ctx.moveTo(x, -box.h / 2); ctx.lineTo(x, box.h / 2); }); ctx.stroke(); }
    /* seta de subida em cada segmento inclinado */
    let u = 0; const segs = []; for (let i = 0; i < pf.top.length - 1; i++) if (pf.top[i + 1][1] > pf.top[i][1] + 1e-6) segs.push([pf.top[i][0], pf.top[i + 1][0]]); void u;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    segs.forEach(([a, b]) => { const za = z(a) + 4, zb = z(b) - 4; if (zb - za < 8) return; ctx.beginPath(); ctx.moveTo(0, za); ctx.lineTo(0, zb); ctx.stroke(); const ah = Math.min(10, (zb - za) * 0.3), aw = Math.min(box.w * 0.25, ah * 0.8); ctx.beginPath(); ctx.moveTo(0, zb); ctx.lineTo(-aw, zb - ah); ctx.lineTo(aw, zb - ah); ctx.closePath(); ctx.fill(); });
    const fs = Math.max(7, Math.min(12, box.w * 0.18)); ctx.font = fs + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (box.h > fs * 6) { ctx.save(); ctx.translate(box.w * 0.22, 0); ctx.rotate(Math.PI / 2); ctx.fillText('SOBE ' + (pf.i * 100).toFixed(1).replace('.', ',') + ' %', 0, 0); ctx.restore(); }
    ctx.restore();
  }
  function draw2DCanteiro(renderer, ctx, obj, box) {
    const d = ObjDet.REG.canteiro, m = d.modelos[obj.modelo] || d.modelos[d.padrao], W = num(obj.largura, m.w), D = num(obj.profundidade, m.d), s = cantCfg(obj, m);
    const kx = box.w / W, kz = box.h / D, poly = contornoCanteiro(W, D, s), e = cl(num(s.blocoE, 0.15), 0.05, Math.min(W, D) / 2.2), dentro = paraDentro(poly, e);
    ctx.save();
    if (s.formato === 'L') {   /* recorte do L: área fora do canteiro, hachurada */
      const cW = W / 2 - poly[3][0], cD = D / 2 - poly[3][1]; ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fillRect(poly[3][0] * kx, poly[3][1] * kz, cW * kx, cD * kz);
      ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); for (let t = 0; t < cW + cD; t += 0.12) { ctx.moveTo((poly[3][0] + Math.min(t, cW)) * kx, (poly[3][1] + Math.max(0, t - cW)) * kz); ctx.lineTo((poly[3][0] + Math.max(0, t - cD)) * kx, (poly[3][1] + Math.min(t, cD)) * kz); } ctx.stroke();
    }
    ctx.fillStyle = s.preench === 'vazio' ? 'rgba(235,235,235,0.9)' : s.grama ? '#5d9a3e' : '#6b4c34';
    ctx.beginPath(); dentro.forEach(([x, z], i) => (i ? ctx.lineTo(x * kx, z * kz) : ctx.moveTo(x * kx, z * kz))); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.beginPath(); poly.forEach(([x, z], i) => (i ? ctx.lineTo(x * kx, z * kz) : ctx.moveTo(x * kx, z * kz))); ctx.closePath(); ctx.stroke();
    if (s.preench !== 'vazio' && s.arvore && s.arvore !== 'nenhuma') { const r = Math.min(box.w, box.h) * 0.22; ctx.fillStyle = s.arvore === 'ipe' ? 'rgba(242,194,48,0.75)' : 'rgba(46,110,40,0.75)'; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill(); ctx.stroke(); }
    ctx.restore();
  }

  /* [256ª] "o modelo 'Canteiro em L com arbustos' deve mudar para 'Canteiro com arbustos', pois é no campo 'Formato' que se escolhe se é
     'Retangular / quadrado' ou 'Em L'" — a chave do modelo continua em_L (mapas gravados) e ele começa em L, mas o nome não fixa mais o formato. */
  /* ─────────────────────────── registro (ícone, categoria, tipo) ─────────────────────────── */
  const reg = (tipo, def, cat, corP, icone, d2) => {
    registrar(tipo, def);
    const d = window.ObjDet.REG[tipo], m0 = d.modelos[d.padrao];
    if (window.InfraTipos && InfraTipos.registrar && !(InfraTipos.tipos && InfraTipos.tipos[tipo])) InfraTipos.registrar(tipo, { rotulo: def.rotulo, categoria: cat, especial: false, perfil: { w: m0.w, d: m0.d, h: m0.h, y0: 0, color: corP }, icone, build: () => true });
    if (window.ObjCategorias && ObjCategorias.definir) ObjCategorias.definir(tipo, cat);
    registrar(tipo, d);
    if (window.ObjectTypes && d2) { const t = ObjectTypes.get(tipo) || {}; t.matchesDraw2D = (o) => o.tipo === tipo; t.draw2D = d2; }
  };
  reg('rampa', DEF_RAMPA, 'estrutura', 0x9c9d98, '<path d="M2 19h20L22 9z"/><path d="M5 19v-2M9 19v-3.5M13 19v-5M17 19v-7"/>', draw2DRampa);
  reg('canteiro', DEF_CANT, 'externa', 0xb9a48e, '<rect x="3" y="12" width="18" height="8"/><path d="M3 16h18M8 12v4M14 12v4M11 16v4M17 16v4"/><path d="M12 12V6M12 8l-3-3M12 7l3-3"/>', draw2DCanteiro);
  window.ODRampaCanteiro = { separarFaces, porMaterial, dentroPol, rampaCfg, cantCfg, perfilRampa, maxNbr, contornoCanteiro, paraDentro, SUPERFICIE, _plantas: plantas, RAMPA_PAD, CANT_PAD,
    /* [282ª] peças reaproveitadas pela rampa/canteiro da 282ª (rampa-canteiro.js) */
    valor, abaixar, fundoLaje, recortar, cruza, solidoUY, texConcreto, matPedra, blocoGeo, TONS, folha, pontoDentro, dentroPol, areaPol,
    DEF_RAMPA, DEF_CANT, RAMPA_MODELOS, CANT_MODELOS, construirRampa, construirCanteiro, draw2DRampa, draw2DCanteiro, campo, sel, chk, cor, ligar, reabrir, modeloDe };
})();
