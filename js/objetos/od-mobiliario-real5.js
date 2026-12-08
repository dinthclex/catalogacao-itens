/* =====================================================================================================================
 * js/objetos/od-mobiliario-real5.js — [253ª] MOBILIÁRIO REAL — 5º LOTE (medidas do usuário + fotos).
 *
 *   Cadeira de concha de fibra ("cadeira 3")  concha única de fibra de vidro (assento + encosto numa peça, bordas levantadas nas laterais,
 *                       borda da frente do assento virada para baixo), sobre 4 pernas de tubo de aço preto — um tubo dobrado por lado (perna da
 *                       frente → trilho sob o assento → perna de trás, abertas para fora), duas travessas sob o assento, coxins entre o trilho e a
 *                       concha e ponteiras de borracha. É a "side chair" de concha de fibra de vidro com base de 4 pernas (desenho de Charles e
 *                       Ray Eames, 1950 — DSX/DSS, Herman Miller/Vitra), muito copiada no Brasil nos anos 1960–80 para escolas e universidades.
 *                       Referência comercial (Eames Fiberglass Side Chair DSX, Vitra): 46,5 cm de largura × 55 cm de profundidade × 83 cm de
 *                       altura, assento a 43 cm. As das fotos (bege e cinza) são cópias nacionais um pouco mais baixas e com a base de tubo reto.
 *   Mesa 24 ("mesa 5")  escrivaninha de madeira de duas colunas (gaveteiro + armário de cada lado, gaveta no meio). Medidas do usuário: tampo
 *                       150 × 78 × 2,5 cm, topo a 80 cm do chão; tampo maior que a caixa de baixo; em cada coluna, gaveta em cima e porta de
 *                       armário embaixo; hastes de madeira (todas da mesma largura) em todo o contorno da frente e entre a gaveta e a porta; nas
 *                       laterais (externa e interna) de cada coluna, duas hastes horizontais e três verticais (frente, meio e trás) formando um
 *                       "8" deitado, como num display de 7 segmentos (almofadas rebaixadas entre elas); puxador da porta em "soco inglês" (por
 *                       fora um trapézio saliente; por dentro um vão de 1/4 de círculo + reta + 1/4 de círculo, aberto para a porta), do lado do
 *                       meio da mesa; puxadores das gavetas em trapézio inclinado (como a face lateral de uma pirâmide), maiores nas gavetas das
 *                       pontas; no meio uma gaveta só, com dois puxadores; 4 pés (dois na frente e dois atrás, compridos no sentido da largura).
 *                       Gavetas e portas abrem/fecham (E ou duplo clique). É a "mesa de escritório de duas gavetas e dois armários" (escrivaninha
 *                       de repartição/de diretor, em imbuia ou peroba, anos 1950–70); as atuais de 150 cm têm 60–75 cm de profundidade e 74–76 cm
 *                       de altura — a da foto (80 cm) é mais alta que o padrão de hoje (NBR 13966: 72–75 cm).
 * ESTIMADO pelas fotos/pesquisa (o resto é medida do usuário): na cadeira, largura 48 cm, profundidade 54 cm, altura 80 cm, assento a 44 cm,
 *   concha de 6 mm, tubo de Ø 22 mm; na Mesa 24, largura das hastes (4 cm) e espessura (2,2 cm), largura de cada coluna (42 cm), recuo da caixa
 *   sob o tampo (3,5 cm nos lados, 3 cm na frente, 2 cm atrás), altura das gavetas (13 cm), pés de 6 cm de altura × 6 cm × 40 cm, tamanho dos
 *   puxadores (gaveta da ponta 14 × 4,5 cm, do meio 10 × 3,5 cm; porta 10 cm de altura × 3 cm de saliência).
 * Convenções do ObjDet: frente = +z local (quem usa), base em y = 0, x = largura, z = profundidade; esticando, as peças acompanham.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const OD = window.ObjDet, REG = OD.REG;
  /* [253ª] mesmas ferramentas de escala do 4º lote (medidas desenhadas no tamanho real; o objeto esticado acompanha) */
  function mk(P, c, w0, h0, d0) {
    const sx = c.W / w0, sy = c.H / h0, sz = c.D / d0;
    const box = (x0, x1, y0, y1, z0, z1, mat, o) => { const w = Math.abs(x1 - x0) * sx, h = Math.abs(y1 - y0) * sy, d = Math.abs(z1 - z0) * sz; if (!(w > 1e-4 && h > 1e-4 && d > 1e-4)) return; P.caixa(w, h, d, (x0 + x1) / 2 * sx, (y0 + y1) / 2 * sy, (z0 + z1) / 2 * sz, mat, o); };
    const tubo = (pts, r, mat, o) => P.tubo(pts.map(([x, y, z]) => [x * sx, y * sy, z * sz]), r, mat, Object.assign({ curvo: true, seg: 10 }, o || {}));
    return { box, tubo, sx, sy, sz };
  }
  const PRETO = 0x17181a;
  const lerpTab = (tab, s) => { if (s <= tab[0][0]) return tab[0][1]; for (let i = 1; i < tab.length; i++) if (s <= tab[i][0]) { const [a, va] = tab[i - 1], [b, vb] = tab[i]; return va + (vb - va) * (s - a) / (b - a); } return tab[tab.length - 1][1]; };

  // ═══════════════════════════════ CADEIRA DE CONCHA DE FIBRA ("cadeira 3") ═══════════════════════════════
  const C3 = { w: 0.48, d: 0.54, h: 0.80 };
  /* perfil da linha de centro da concha (z, y), da borda da frente do assento (virada para baixo) ao topo do encosto */
  const PERFIL_CONCHA = [[0.25, 0.418], [0.243, 0.436], [0.215, 0.446], [0.12, 0.443], [0.02, 0.437], [-0.07, 0.44], [-0.13, 0.457], [-0.17, 0.495], [-0.195, 0.555], [-0.214, 0.625], [-0.235, 0.70], [-0.256, 0.765], [-0.27, 0.796]];
  const MEIA_LARG = [[0, 0.226], [0.3, 0.222], [0.45, 0.2], [0.56, 0.194], [0.75, 0.216], [1, 0.233]];   /* meia largura ao longo do perfil */
  const CURVA_BORDA = [[0, 0.003], [0.08, 0.03], [0.25, 0.045], [0.5, 0.058], [0.8, 0.068], [0.92, 0.055], [1, 0.03]];   /* quase nada nas pontas (na borda da frente a normal aponta para a frente) */               /* quanto as laterais sobem (assento) / avançam (encosto) */
  /** Concha de fibra: superfície paramétrica (u = largura, s = perfil) com espessura, borda fechada. sx/sy/sz = escala do objeto. */
  function geoConcha(T, sx, sy, sz) {
    const NV = 44, NU = 19, ESP = 0.006;
    const curva = new T.CatmullRomCurve3(PERFIL_CONCHA.map(([z, y]) => new T.Vector3(0, y, z)), false, 'centripetal');
    const topo = [], baixo = [], uvs = [];
    for (let i = 0; i < NV; i++) {
      const s = i / (NV - 1), p = curva.getPointAt(s), t = curva.getTangentAt(s);
      const nz = t.y, ny = -t.z, nl = Math.hypot(nz, ny) || 1, n = [ny / nl, nz / nl];   /* normal do perfil (y, z) para o lado de quem senta */
      let hw = lerpTab(MEIA_LARG, s);
      /* cantos arredondados: as pontas (frente do assento e topo do encosto) estreitam em arco */
      if (s < 0.09) { const k = s / 0.09; hw *= 0.7 + 0.3 * Math.sqrt(Math.max(0, 1 - (1 - k) * (1 - k))); }
      if (s > 0.92) { const k = (1 - s) / 0.08; hw *= 0.55 + 0.45 * Math.sqrt(Math.max(0, 1 - (1 - k) * (1 - k))); }
      const cb = lerpTab(CURVA_BORDA, s);
      for (let j = 0; j < NU; j++) {
        const u = -1 + 2 * j / (NU - 1), sub = cb * Math.pow(Math.abs(u), 2.6), recolhe = 1 - 0.08 * Math.pow(Math.abs(u), 3) * (cb / 0.07);
        const x = u * hw * recolhe, y = p.y + n[0] * sub, z = p.z + n[1] * sub;
        topo.push([x * sx, y * sy, z * sz]); baixo.push([x * sx, (y - n[0] * ESP) * sy, (z - n[1] * ESP) * sz]);
        uvs.push([j / (NU - 1) * 2, s * 3]);
      }
    }
    const N = NV * NU, pos = [], uv = [], idx = [], id = (i, j) => i * NU + j;
    topo.concat(baixo).forEach((v) => pos.push(v[0], v[1], v[2])); uvs.concat(uvs).forEach((v) => uv.push(v[0], v[1]));
    const P3 = (k) => new T.Vector3(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]);
    /* triângulo orientado para "fora" (ref = direção desejada da normal) */
    const tri = (a, b, c, ref) => { const A = P3(a), B = P3(b), C = P3(c), nn = new T.Vector3().subVectors(B, A).cross(new T.Vector3().subVectors(C, A)); if (nn.dot(ref) < 0) idx.push(a, c, b); else idx.push(a, b, c); };
    for (let i = 0; i < NV - 1; i++) {
      const s = i / (NV - 1), t = curva.getTangentAt(s), up = new T.Vector3(0, -t.z, t.y).normalize();   /* normal (x=0, y, z) do lado de quem senta */
      const dn = up.clone().negate();
      for (let j = 0; j < NU - 1; j++) {
        const a = id(i, j), b = id(i, j + 1), c = id(i + 1, j), d = id(i + 1, j + 1);
        tri(a, b, c, up); tri(b, d, c, up);
        tri(N + a, N + c, N + b, dn); tri(N + b, N + c, N + d, dn);
      }
    }
    /* borda: contorno da grade, ligando a pele de cima à de baixo (normal para fora do centro da linha) */
    const laco = [];
    for (let i = 0; i < NV; i++) laco.push([i, 0]);
    for (let j = 1; j < NU; j++) laco.push([NV - 1, j]);
    for (let i = NV - 2; i >= 0; i--) laco.push([i, NU - 1]);
    for (let j = NU - 2; j > 0; j--) laco.push([0, j]);
    const meio = (i) => { const k0 = id(i, (NU - 1) / 2); return P3(k0); };
    for (let k = 0; k < laco.length; k++) {
      const [i0, j0] = laco[k], [i1, j1] = laco[(k + 1) % laco.length], a = id(i0, j0), b = id(i1, j1);
      const ref = P3(a).sub(meio(i0)); if (ref.lengthSq() < 1e-10) ref.set(0, 0, 1);
      tri(a, b, N + b, ref); tri(a, N + b, N + a, ref);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  }
  /** Fibra de vidro: textura cinza-clara com os fios da manta (a cor vem do material, então a cor do painel tinge tudo). */
  function matFibra(K, cor) {
    const c = cor != null ? cor : 0xc6cdcf;
    return K.textura('fibraConcha_' + c.toString(16), (g, w, h) => {
      g.fillStyle = '#ececec'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 700; i++) { const a = Math.random() * Math.PI, L = 4 + Math.random() * 18, x0 = Math.random() * w, y0 = Math.random() * h; g.strokeStyle = Math.random() < 0.5 ? 'rgba(255,255,255,0.35)' : 'rgba(150,150,150,0.16)'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + Math.cos(a) * L, y0 + Math.sin(a) * L); g.stroke(); }
      for (let i = 0; i < 10; i++) { g.fillStyle = 'rgba(120,120,110,0.025)'; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 6 + Math.random() * 20, 0, Math.PI * 2); g.fill(); }   /* manchas de uso */
    }, 256, 256, { color: c, side: K.T.DoubleSide, roughness: 0.42, metalness: 0 });
  }
  function cadeiraConcha(P, c) {
    const { K, T, cor } = c, M = mk(P, c, C3.w, C3.h, C3.d), aco = K.pintado(PRETO), borr = K.borracha(0x0c0c0c), r = 0.011;
    const fibra = c.wf ? K.plastico(0xc6cdcf) : matFibra(K, cor);
    P.add(geoConcha(T, M.sx, M.sy, M.sz), fibra, 0, 0, 0, { tinta: true });
    const X = 0.19, YT = 0.405;
    [-1, 1].forEach((s) => {
      /* um tubo por lado: pé da frente (aberto para fora) → curva → trilho sob o assento → curva → pé de trás (aberto para trás e para fora) */
      M.tubo([[s * 0.222, 0.012, 0.228], [s * 0.214, 0.2, 0.205], [s * 0.203, 0.36, 0.182], [s * X, YT, 0.15], [s * X, YT, 0.02], [s * X, YT, -0.1], [s * 0.198, 0.37, -0.13], [s * 0.212, 0.2, -0.19], [s * 0.226, 0.012, -0.246]], r, aco);
      [[0.226, 0.228], [0.23, -0.246]].forEach(([x, z]) => P.cil(0.013 * M.sx, 0.012 * M.sx, 0.014 * M.sy, s * (x - 0.004) * M.sx, 0.007 * M.sy, z * M.sz, borr));   /* ponteiras */
      [0.11, -0.06].forEach((z) => P.cil(0.012 * M.sx, 0.012 * M.sx, 0.024 * M.sy, s * X * M.sx, (YT + 0.012) * M.sy, z * M.sz, borr, { seg: 12 }));   /* coxins de borracha entre o trilho e a concha */
    });
    [0.12, -0.075].forEach((z) => M.tubo([[-X, YT - 0.004, z], [X, YT - 0.004, z]], r * 0.85, aco, { curvo: false }));   /* travessas sob o assento */
  }

  // ═══════════════════════════════ MESA 24 ("mesa 5") ═══════════════════════════════
  const M24 = { w: 1.5, d: 0.78, h: 0.80 };
  const MAD24 = 0x6e4126, MAD24E = 0x4a2a17, MAD24A = 0x5c351e;   /* madeira (imbuia), hastes escuras/interior, almofadas */
  /** Puxador da gaveta: placa em trapézio (lado maior colado na gaveta, em cima), inclinada para fora e para baixo — como a face lateral de uma
   *  pirâmide; os dedos entram por baixo. Origem: meio da aresta de cima, na face da gaveta. */
  function puxadorGaveta(Q, T, x, y, z, L1, L2, alt, mat) {
    const s = new T.Shape(); s.moveTo(-L1 / 2, 0); s.lineTo(L1 / 2, 0); s.lineTo(L2 / 2, -alt); s.lineTo(-L2 / 2, -alt); s.closePath();
    Q.extrudar(s, 0.012, x, y, z + 0.006 - 0.001, mat, { rx: -0.62, bisel: 0.002 });   /* encaixado 1 mm na gaveta */
    Q.caixa(L1 * 0.9, 0.012, 0.014, x, y - 0.006, z + 0.006, mat);   /* talão de fixação (cobre a junta de cima) */
  }
  /** Puxador da porta em "soco inglês": perfil (z, y) em trapézio saliente com o vão dos dedos (1/4 de círculo + reta + 1/4 de círculo) aberto
   *  para a porta; espessura (largura) e no eixo x. Origem: centro, na face da porta. */
  function puxadorPorta(Q, T, x, y, z, mat) {
    const hl = 0.1, hs = 0.066, pz = 0.03, a = 0.032, r = 0.016, s = new T.Shape();
    s.moveTo(0, -hl / 2); s.lineTo(pz, -hs / 2); s.lineTo(pz, hs / 2); s.lineTo(0, hl / 2); s.lineTo(0, a);
    s.absarc(0, a - r, r, Math.PI / 2, 0, true);          /* 1/4 de círculo */
    s.lineTo(r, -a + r);                                   /* reta */
    s.absarc(0, -a + r, r, 0, -Math.PI / 2, true);         /* 1/4 de círculo */
    s.lineTo(0, -hl / 2);
    Q.extrudar(s, 0.022, x, y, z - 0.001, mat, { ry: -Math.PI / 2, curva: 10 });
  }
  function mesa24(P, c) {
    const { K, T, cor } = c, M = mk(P, c, M24.w, M24.h, M24.d), mad = K.madeira(cor || MAD24), madE = K.madeira(MAD24E), madA = K.madeira(MAD24A), escuro = K.plastico(0x1c120b, 0.85);
    const yT = 0.8, e = 0.025, yC = yT - e, W2 = M24.w / 2, D2 = M24.d / 2;
    const b = 0.04, t = 0.022, hp = 0.06;                                  /* hastes de 4 cm (largura) × 2,2 cm; pés de 6 cm */
    const xC = W2 - 0.035, zf = D2 - 0.03, zb = -D2 + 0.02;                /* caixa sob o tampo (recuada) */
    const LP = 0.42, xI = xC - LP;                                         /* colunas de 42 cm; xI = face interna */
    const yG1 = yC - b, yG0 = yG1 - 0.13, yR0 = yG0 - b, yP0 = hp + b;     /* gaveta (13 cm), haste do meio, porta */
    /* tampo 150 × 78 × 2,5 */
    M.box(-W2, W2, yC, yT, -D2, D2, mad, { tinta: true, r: 0.004 });
    /* haste de cima: todo o contorno da frente, de ponta a ponta */
    M.box(-xC, xC, yC - b, yC, zf - t, zf, mad, { tinta: true });
    /* fundo inteiro (2 mm para dentro das hastes de trás: sem faces coplanares) */
    M.box(-xC + t, xC - t, hp + 0.001, yC - 0.001, zb + 0.002, zb + 0.014, madE);   /* [253ª] 1 mm dentro do tampo e da base (faces de cima/baixo não coincidem com as dos montantes) */
    /* gaveta do meio: fundo do vão (sob a gaveta) e haste de baixo do vão */
    M.box(-xI, xI, yG0 - 0.02, yG0, zb + 0.014, zf - t, madE);
    M.box(-xI, xI, yR0, yG0, zf - t, zf, mad, { tinta: true });
    [-1, 1].forEach((s) => {
      const xo = s * xC, xi = s * xI, xa = Math.min(xo, xi), xb = Math.max(xo, xi);   /* xa..xb = coluna */
      /* FRENTE da coluna ("8" em pé): montantes nas duas bordas, haste do meio (entre gaveta e porta) e haste de baixo */
      M.box(xa, xa + b, hp, yC - b, zf - t, zf, mad, { tinta: true });
      M.box(xb - b, xb, hp, yC - b, zf - t, zf, mad, { tinta: true });
      M.box(xa + b, xb - b, yR0, yG0, zf - t, zf, mad, { tinta: true });
      M.box(xa + b, xb - b, hp, yP0, zf - t, zf, mad, { tinta: true });
      /* LATERAIS externa e interna ("8" deitado): 3 montantes (frente, meio, trás) e 2 hastes; almofadas rebaixadas 8 mm */
      [xo, xi].forEach((xs) => {
        const dir = xs === xa ? 1 : -1;                                   /* para dentro da coluna */
        const xl0 = xs, xl1 = xs + dir * t, X0 = Math.min(xl0, xl1), X1 = Math.max(xl0, xl1);
        const zm = (zb + zf - t) / 2;
        M.box(X0, X1, hp, yC, zf - b, zf - t, mad, { tinta: true });        /* montante da frente (atrás da haste da frente: a quina mostra 4 cm) */
        M.box(X0, X1, hp, yC, zb, zb + b, mad, { tinta: true });            /* montante de trás */
        M.box(X0, X1, hp + b, yC - b, zm - b / 2, zm + b / 2, mad, { tinta: true });   /* montante do meio */
        M.box(X0, X1, yC - b, yC, zb + b, zf - b, mad, { tinta: true });    /* haste de cima */
        M.box(X0, X1, hp, hp + b, zb + b, zf - b, mad, { tinta: true });    /* haste de baixo */
        const A0 = xs + dir * 0.01, A1 = xs + dir * 0.02;                   /* almofada (painel fino), 1 cm para dentro */
        M.box(Math.min(A0, A1), Math.max(A0, A1), hp + b - 0.006, yC - b + 0.006, zb + b - 0.006, zf - b + 0.006, madA);
      });
      /* interior da coluna: fundo do armário, prateleira e divisória sob a gaveta */
      M.box(xa + t, xb - t, hp, yP0, zb + 0.014, zf - t, madE);
      M.box(xa + t, xb - t, yG0 - 0.02, yG0, zb + 0.014, zf - t, madE);
      M.box(xa + t, xb - t, 0.33, 0.348, zb + 0.014, zf - t - 0.03, madE);
      /* 4 pés: um na frente e um atrás de cada coluna, compridos no sentido da largura */
      M.box(xa + 0.01, xb - 0.01, 0, hp, zf - 0.075, zf - 0.012, madE);
      M.box(xa + 0.01, xb - 0.01, 0, hp, zb + 0.012, zb + 0.075, madE);
      /* GAVETA da coluna (desliza para a frente) */
      const gx0 = xa + b + 0.002, gx1 = xb - b - 0.002, gxc = (gx0 + gx1) / 2;
      gaveta(P, c, s < 0 ? 'gaveta:0' : 'gaveta:2', gxc, gx1 - gx0, yG0 + 0.002, yG1 - 0.002, zf, mad, madE, escuro, (Q, N) => puxadorGaveta(Q, T, 0, (yG1 - 0.002 - 0.024) * N.sy, 0, 0.14, 0.1, 0.045, madE));
      /* PORTA do armário (dobradiça na borda de fora; o puxador fica do lado do meio da mesa) */
      const px0 = xa + b + 0.002, px1 = xb - b - 0.002, pw = px1 - px0, py0 = yP0 + 0.002, py1 = yR0 - 0.002, xh = s < 0 ? px0 : px1, sg = s < 0 ? 1 : -1;
      P.sub(xh * M.sx, 0, (zf - 0.003) * M.sz, { movel: { chave: s < 0 ? 'porta:0' : 'porta:1', tipo: 'porta', eixo: 'y', angulo: -sg * 1.75 } }, (Q) => {
        const N = mk(Q, c, M24.w, M24.h, M24.d);
        N.box(0, sg * pw, py0, py1, -0.02, 0, mad, { tinta: true });                                   /* folha */
        const mx = 0.035, mf = 0.012;                                                                     /* moldura aplicada (almofada) */
        const X0 = Math.min(sg * mx, sg * (pw - mx)), X1 = Math.max(sg * mx, sg * (pw - mx));
        N.box(X0, X1, py1 - mx - mf, py1 - mx, 0, 0.004, madE); N.box(X0, X1, py0 + mx, py0 + mx + mf, 0, 0.004, madE);
        [X0, X1 - mf].forEach((xx) => N.box(xx, xx + mf, py0 + mx + mf, py1 - mx - mf, 0, 0.004, madE));
        puxadorPorta(Q, T, sg * (pw - 0.035) * N.sx, (py1 - 0.09) * N.sy, 0, madE);
      });
    });
    /* GAVETA DO MEIO (uma só, dois puxadores menores) */
    const mx0 = -xI + 0.002, mx1 = xI - 0.002;
    gaveta(P, c, 'gaveta:1', 0, mx1 - mx0, yG0 + 0.002, yG1 - 0.002, zf, mad, madE, escuro, (Q, N) => [-0.15, 0.15].forEach((x) => puxadorGaveta(Q, T, x * N.sx, (yG1 - 0.002 - 0.026) * N.sy, 0, 0.1, 0.07, 0.035, madE)));
  }
  /** Gaveta embutida (frente rente ao vão, 3 mm para dentro da haste), caixa de 52 cm de fundo; desliza 38 cm para a frente. */
  function gaveta(P, c, chave, xc, w, y0, y1, zf, mad, madE, escuro, puxadores) {
    const M = mk(P, c, M24.w, M24.h, M24.d), fd = 0.52, h = y1 - y0;
    P.sub(xc * M.sx, 0, (zf - 0.003) * M.sz, { movel: { chave, tipo: 'gaveta', curso: [0, 0, 0.38 * M.sz], interior: [(xc - w / 2 + 0.014) * M.sx, (xc + w / 2 - 0.014) * M.sx, (y0 + 0.012) * M.sy, (y1 - 0.02) * M.sy, (zf - fd) * M.sz, (zf - 0.03) * M.sz] } }, (Q) => {
      const N = mk(Q, c, M24.w, M24.h, M24.d), W2 = w / 2;
      N.box(-W2, W2, y0, y1, -0.02, 0, mad, { tinta: true });                         /* frente */
      N.box(-W2 + 0.006, -W2 + 0.018, y0 + 0.004, y1 - 0.018, -fd, -0.02, madE);      /* laterais da caixa */
      N.box(W2 - 0.018, W2 - 0.006, y0 + 0.004, y1 - 0.018, -fd, -0.02, madE);
      N.box(-W2 + 0.018, W2 - 0.018, y0 + 0.004, y0 + 0.012, -fd + 0.012, -0.02, escuro);   /* fundo */
      N.box(-W2 + 0.018, W2 - 0.018, y0 + 0.004, y1 - 0.025, -fd, -fd + 0.012, madE);  /* traseira */
      puxadores(Q, N);
    });
  }

  function addModelos(tipo, modelos) { const d = REG[tipo]; if (!d) return; Object.assign(d.modelos, modelos); }
  addModelos('cadeira', {
    real_concha_fibra: { rotulo: 'Cadeira de concha de fibra de vidro — 4 pernas de tubo de aço preto (tipo Eames DSX/DSS)', info: 'Concha única (assento + encosto) com bordas levantadas; assento a 44 cm; referência: Eames DSX 46,5 × 55 × 83 cm', w: C3.w, d: C3.d, h: C3.h, build: cadeiraConcha },
  });
  addModelos('mesa', {
    real_mesa24: { rotulo: 'Mesa 24 — escrivaninha de madeira 150 × 78 cm, gaveta e armário em cada coluna, gaveta no meio, hastes em "8"', info: 'Topo a 80 cm; tampo 2,5 cm; puxadores em "soco inglês" nas portas; gavetas e portas abrem', w: M24.w, d: M24.d, h: M24.h, build: mesa24 },
  });
  window.ODMobiliarioReal5 = { C3, M24 };
})();
