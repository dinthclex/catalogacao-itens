/* =====================================================================================================================
 * js/objetos/od-cozinha-loucas.js — [280ª rodada, 23/10/2026] COZINHA: TALHERES, COPOS, CANECAS, XÍCARAS, PIRES, PRATOS, BULE E PANELAS
 *
 * Medidas de referência (catálogos de fabricantes nacionais de louça/vidro/inox e alumínio; ver pesquisa-280):
 *   • talheres de mesa em inox: garfo 19,5 cm, faca 21,5 cm (serrilhada), colher de sopa 19 cm, de sobremesa 17 cm, de chá 13,5 cm,
 *     faca de churrasco 22 cm (cabo de madeira com rebites);
 *   • copo americano 190 mL (9,3 cm de altura, boca Ø 7,3 cm, fundo Ø 5,8 cm, parede facetada embaixo e faixa lisa em cima), copo liso 300 mL,
 *     copo long drink 350 mL, copo de requeijão 250 mL;
 *   • caneca de porcelana 300 mL (Ø 8 × 9,5 cm), caneca esmaltada (ágata) 350 mL com borda azul;
 *   • xícara de café 80 mL (Ø 6,2 × 5,2 cm) e de chá 180 mL (Ø 9 × 6 cm), pires Ø 11 e Ø 15 cm;
 *   • pratos de porcelana: raso Ø 26 cm, fundo Ø 22,5 cm, sobremesa Ø 19 cm; prato de vidro temperado Ø 23,5 cm;
 *   • bule (chaleira) de alumínio para fogão 2 L, alça de baquelite; panelas de alumínio (caçarolas Ø 16/18/20/24 cm, frigideira Ø 24 cm,
 *     caldeirão Ø 30 cm) e panela de pressão 4,5 L (cabo com trava, válvula de segurança e pino de peso).
 * Todos vão para a mão (E) e podem ser deixados em qualquer superfície; os recipientes guardam líquido (window.Liquido) — encher na pia,
 * despejar de um no outro, esvaziar com R —, e a superfície do líquido balança quando o recipiente se move. Tampas das panelas e do bule
 * abrem (E na tampa). JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet || !window.CatalogoCasa) return;
  const CC = window.CatalogoCasa, L = window.Liquido, TAU = Math.PI * 2;

  // ─────────────────────────── TALHERES ───────────────────────────
  /** talher deitado (comprimento ao longo de z, a frente = a ponta). Medidas em m. */
  function talher(P, c, tipo) {
    const { K, T } = c, inox = CC.M.inox(K);
    const L0 = { garfo: 0.195, faca: 0.215, colher_sopa: 0.19, colher_sobremesa: 0.17, colher_cha: 0.135, faca_churrasco: 0.22 }[tipo] || 0.19;
    const cabo = tipo === 'faca_churrasco' ? 0.105 : L0 * 0.56, e = 0.0024;
    /* cabo: placa afunilada levemente curva (mais larga no fim) */
    const sh = new T.Shape(), wC = tipo === 'colher_cha' ? 0.017 : 0.022, wP = 0.008;
    sh.moveTo(-wP / 2, 0); sh.lineTo(wP / 2, 0); sh.quadraticCurveTo(wC / 2 + 0.002, cabo * 0.7, wC / 2, cabo); sh.quadraticCurveTo(0, cabo + 0.01, -wC / 2, cabo); sh.quadraticCurveTo(-wC / 2 - 0.002, cabo * 0.7, -wP / 2, 0);
    if (tipo === 'faca_churrasco') {
      const mad = K.madeira(0x5a3418);
      P.caixa(0.02, 0.013, cabo, 0, 0.0065, -L0 / 2 + cabo / 2, mad, { r: 0.004 });
      [0.25, 0.55, 0.85].forEach((f) => P.cil(0.0025, 0.0025, 0.0135, 0, 0.0066, -L0 / 2 + cabo * f, CC.M.inox(K), { seg: 10 }));
      const lam = new T.Shape(); lam.moveTo(0, -0.009); for (let i = 0; i < 16; i++) { lam.lineTo(0.008 + i * 0.0055, -0.009); lam.lineTo(0.0107 + i * 0.0055, -0.0102); } lam.lineTo(L0 - cabo - 0.015, -0.009);   /* [378ª] a serrilha faz parte do gume (era uma fileira de cubos solta debaixo da lâmina) */ lam.quadraticCurveTo(L0 - cabo, -0.006, L0 - cabo, 0.004); lam.lineTo(0, 0.011); lam.lineTo(0, -0.009);
      const g = new T.ExtrudeGeometry(lam, { depth: 0.0018, bevelEnabled: false }); g.rotateY(-Math.PI / 2); g.rotateZ(Math.PI / 2);   /* lâmina em pé (corte para baixo) */
      P.add(g, inox, 0.0009, 0.0074, -L0 / 2 + cabo, {});
      return;
    }
    const gC = new T.ExtrudeGeometry(sh, { depth: e, bevelEnabled: true, bevelThickness: 0.0006, bevelSize: 0.0006, bevelSegments: 1 }); gC.rotateX(Math.PI / 2);
    P.add(gC, inox, 0, 0.004 + e, -L0 / 2 + cabo, { ry: Math.PI });   /* cabo apoiado, ponta do cabo em −z */
    const z0 = -L0 / 2 + cabo, comp = L0 - cabo;
    if (tipo === 'garfo') {
      P.caixa(0.008, e, 0.034, 0, 0.0066, z0 + 0.012, inox, { rx: -0.16 });   /* [378ª] o pescoço sobe até a palma (o ângulo estava invertido e os dentes ficavam soltos) */
      const wD = 0.024, nD = 4; P.caixa(wD, e, 0.022, 0, 0.0085, z0 + 0.038, inox, { r: 0.002, rx: 0.12 });
      for (let i = 0; i < nD; i++) P.caixa(0.0035, e, comp - 0.05, -wD / 2 + 0.003 + i * (wD - 0.006) / (nD - 1), 0.0095, z0 + 0.049 + (comp - 0.05) / 2, inox, { r: 0.0012 });
    } else if (tipo === 'faca') {
      P.caixa(0.009, e * 1.2, 0.02, 0, 0.004, z0 + 0.008, inox);
      const lam = new T.Shape(); lam.moveTo(-0.008, 0); lam.lineTo(0.009, 0); lam.lineTo(0.0095, comp - 0.03); lam.quadraticCurveTo(0.008, comp, 0, comp); lam.lineTo(-0.008, comp - 0.004); for (let i = 15; i >= 0; i--) { const yy = 0.012 + i * 0.0045; if (yy + 0.004 > comp - 0.004) continue; lam.lineTo(-0.008, yy + 0.0044); lam.lineTo(-0.0088, yy + 0.0022); } lam.lineTo(-0.008, 0.012); lam.lineTo(-0.008, 0);   /* [378ª] serrilha no próprio gume */
      const g = new T.ExtrudeGeometry(lam, { depth: 0.0018, bevelEnabled: false }); g.rotateX(Math.PI / 2); P.add(g, inox, 0, 0.005, z0 + 0.016);   /* [378ª] a lâmina estava virada para trás, por cima do cabo: a faca aparecia sem lâmina, só com os dentes no ar */
    } else {   /* colheres: concha elipsoidal */
      const rC = { colher_sopa: 0.022, colher_sobremesa: 0.019, colher_cha: 0.014 }[tipo] || 0.02, lC = rC * 2.5;
      /* [378ª] a concha estava de BRUÇOS (convexa para cima), sem espessura e 7 mm acima do cabo: agora é côncava, com 1,2 mm de chapa, apoiada na mesa e unida ao cabo */
      const hC = rC * 0.38, yB = hC + 0.0008, dz = comp - lC + 0.004, ang = Math.atan2(yB - 0.0052, dz); P.caixa(0.007, e, Math.hypot(dz, yB - 0.0052) + 0.004, 0, (yB + 0.0052) / 2, z0 + dz / 2, inox, { rx: -ang });
      const perf = [[0, 0], [rC * 0.45, hC * 0.1], [rC * 0.76, hC * 0.36], [rC * 0.94, hC * 0.72], [rC, hC]]; P.torno(CC.paredeFina ? CC.paredeFina(perf, 0.0012, 0.0012) : perf, 0, 0.0008, z0 + comp - lC / 2, inox, { seg: 24, sz: lC / 2 / rC });
    }
  }
  const TALHERES = { garfo: ['Garfo de mesa (inox) — 19,5 cm', 0.195], faca: ['Faca de mesa serrilhada (inox) — 21,5 cm', 0.215], colher_sopa: ['Colher de sopa (inox) — 19 cm', 0.19], colher_sobremesa: ['Colher de sobremesa (inox) — 17 cm', 0.17], colher_cha: ['Colher de chá (inox) — 13,5 cm', 0.135], faca_churrasco: ['Faca de churrasco (inox, cabo de madeira) — 22 cm', 0.22] };
  CC.reg('talher', { rotulo: 'Talher (garfo, faca, colheres)', icone: '🍴', cat: 'cozinha', mao: true,
    modelos: Object.fromEntries(Object.entries(TALHERES).map(([k, [r, l]]) => [k, { rotulo: r, info: 'Inox 18/10', w: 0.026, d: l, h: 0.016, build: (P, c) => CC.escalado(P, c, 0.026, 0.016, l, (Q) => talher(Q, c, k)) }])) });

  // ─────────────────────────── COPOS ───────────────────────────
  const COPOS = {
    /* [281ª] copo americano refeito (pedido: "partes planas no entorno enquanto o bocal é um casco de cilindro"): 190 mL, altura 9 cm, boca Ø 7 cm,
     *  fundo Ø 5,2 cm; 20 faces PLANAS (prisma tronco-piramidal) que terminam em arco logo abaixo do bocal; o bocal é uma faixa cilíndrica lisa e
     *  vertical de ≈ 2 cm; por dentro é liso (cone) e o fundo é grosso (≈ 7 mm). */
    americano: { rot: 'Copo americano 190 mL (20 faces + bocal liso)', h: 0.09, rb: 0.026, rt: 0.035, cap: 0.19, americano: true, facetas: 20, faixa: 0.02 },
    liso_300: { rot: 'Copo de vidro liso 300 mL', h: 0.12, rb: 0.03, rt: 0.037, cap: 0.3 },
    long_drink: { rot: 'Copo long drink 350 mL', h: 0.15, rb: 0.03, rt: 0.032, cap: 0.35 },
    requeijao: { rot: 'Copo de requeijão 250 mL (com frisos)', h: 0.105, rb: 0.033, rt: 0.037, cap: 0.25, frisos: true },
  };
  /** [281ª] Copo americano: casca externa com N faces planas (polígono de raio circunscrito R(y), tronco de pirâmide) que se fundem no círculo do
   *  bocal (cada face termina num arco: o centro da face sobe mais que as arestas); bocal = casco de cilindro vertical; parede interna lisa;
   *  fundo grosso com leve chanfro. Geometria própria (BufferGeometry) — as normais são por face nas facetas (vértices não compartilhados). */
  function copoAmericano(P, c, s, vid) {
    const { T } = c, N = s.facetas || 20, SUB = 6, h = s.h, rb = s.rb, rt = s.rt, yF = h - s.faixa, arco = 0.006, zona = 0.004, e = 0.0021, eF = 0.007;
    /* raio circunscrito das facetas sobe de rb (fundo) a rt*0.985 (início do bocal) */
    const Rf = (y) => rb + (rt * 0.985 - rb) * Math.min(1, y / yF);
    const meia = Math.PI / N;
    const ys = []; for (let i = 0; i <= 10; i++) ys.push(0.004 + (yF - arco - zona - 0.004) * i / 10);
    for (let i = 1; i <= 14; i++) ys.push(yF - arco - zona + (arco + zona * 2) * i / 14);
    for (let i = 1; i <= 4; i++) ys.push(yF + zona + (h - yF - zona) * i / 4);
    const nA = N * SUB, pos = [], norm = [], uv = [];
    const ponto = (iA, y) => {
      const th = iA / nA * Math.PI * 2, fase = ((th % (2 * meia)) + 2 * meia) % (2 * meia) - meia;   /* −meia…+meia em torno do centro da face */
      const R = y <= yF ? Rf(y) : rt * 0.985 + (rt - rt * 0.985) * Math.min(1, (y - yF) / zona);
      const rPol = R * Math.cos(meia) / Math.cos(fase), u = fase / meia;
      const yFim = yF - arco * (1 - u * u) * 0 + arco * (1 - u * u) - arco;   /* a face termina mais alto no centro (arco) */
      const b = Math.max(0, Math.min(1, (y - (yFim - zona * 0.5)) / zona)), bs = b * b * (3 - 2 * b);
      const r = rPol + (R - rPol) * bs;
      return [r * Math.sin(th + meia), y, r * Math.cos(th + meia)];
    };
    const tri = (a, b2, c2) => {
      const ux = b2[0] - a[0], uy = b2[1] - a[1], uz = b2[2] - a[2], vx = c2[0] - a[0], vy = c2[1] - a[1], vz = c2[2] - a[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      [a, b2, c2].forEach((p) => { pos.push(p[0], p[1], p[2]); norm.push(nx, ny, nz); uv.push(Math.atan2(p[0], p[2]) / (Math.PI * 2) + 0.5, p[1] / h); });
    };
    /* lateral externa (inclui o chanfro do pé: de y=0 com raio 0,93·R a y=0,004) */
    const linhas = [0].concat(ys);
    for (let j = 0; j < linhas.length - 1; j++) for (let i = 0; i < nA; i++) {
      const y0 = linhas[j], y1 = linhas[j + 1];
      const p = (ii, yy) => { const q = ponto(ii % nA, Math.max(yy, 0.004)); if (yy < 0.004) { q[0] *= 0.93; q[2] *= 0.93; q[1] = yy; } return q; };
      const a = p(i, y0), b2 = p(i + 1, y0), c2 = p(i + 1, y1), d = p(i, y1);
      tri(a, b2, c2); tri(a, c2, d);
    }
    /* fundo (de baixo) — leque com a mesma borda */
    for (let i = 0; i < nA; i++) { const a = ponto(i, 0.004), b2 = ponto((i + 1) % nA, 0.004); a[0] *= 0.93; a[2] *= 0.93; a[1] = 0; b2[0] *= 0.93; b2[2] *= 0.93; b2[1] = 0; tri([0, 0.0012, 0], b2, a); }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(norm, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    P.add(g, vid, 0, 0, 0, { solta: true });
    /* parede interna lisa (cone) + fundo interno grosso e o lábio arredondado do bocal */
    const rbI = rb * Math.cos(meia) - e * 1.6;
    /* [363ª E] "olhando de cima pra dentro do copo, acaba ficando com as partes internas invisíveis": o perfil ia de baixo para cima e o
       torno virava a face para FORA (o lado de dentro do copo era o verso, descartado); agora o perfil vai de cima para baixo e a parede
       e o fundo internos ficam virados para dentro do copo */
    P.torno([[rt - e, h], [rt - e, yF], [rbI + 0.0015, eF + 0.0015], [rbI, eF], [0, eF]], 0, 0, 0, vid, { seg: 40, solta: true });
    P.toro(rt - e / 2, e * 0.55, 0, h, 0, vid, { rx: Math.PI / 2, seg: 40, segT: 6, solta: true });
    L.desenhar(P, c, [[rbI, eF], [rt - e, yF], [rt - e, h]], 0, 0, { espuma: true, seg: 40 });
  }
  function copo(P, c, s) {
    const { K, T } = c, vid = CC.M.vidroCopo(K), e = 0.0022, eF = 0.006;
    const ext = [[s.rb, 0], [s.rb + (s.rt - s.rb) * 0.15, s.h * 0.15], [s.rt, s.h]];
    if (s.americano) { copoAmericano(P, c, s, vid); return; }
    if (s.facetas) {   /* parte de baixo facetada + faixa lisa em cima (copo americano) */
      const hf = s.h - s.faixa, rF = s.rb + (s.rt - s.rb) * (hf / s.h);
      P.add(CC.tornoFacetado(T, [[0, 0], [s.rb, 0], [rF, hf], [rF - e, hf], [s.rb - e, eF], [0, eF]], s.facetas), vid, 0, 0, 0, { solta: true });
      P.torno([[rF, hf], [s.rt, s.h], [s.rt - e, s.h], [rF - e, hf]], 0, 0, 0, vid, { seg: 28, solta: true });
      P.toro(s.rt - e / 2, e * 0.6, 0, s.h, 0, vid, { rx: Math.PI / 2, seg: 28, segT: 6, solta: true });
    } else {
      P.torno(CC.paredeFina(ext, e, eF), 0, 0, 0, vid, { seg: 30, solta: true });
      P.toro(s.rt - e / 2, e * 0.6, 0, s.h, 0, vid, { rx: Math.PI / 2, seg: 28, segT: 6, solta: true });
      if (s.frisos) [0.25, 0.32, 0.39].forEach((f) => P.toro(s.rb + (s.rt - s.rb) * f + 0.0006, 0.0012, 0, s.h * f, 0, vid, { rx: Math.PI / 2, seg: 28, segT: 6, solta: true }));
    }
    L.desenhar(P, c, CC.perfilInterno(ext, e, eF), 0, 0, { espuma: true });
  }
  CC.reg('copo', { rotulo: 'Copo de vidro (americano, liso, long drink, requeijão)', icone: '🥛', cat: 'cozinha', mao: true,
    modelos: Object.fromEntries(Object.entries(COPOS).map(([k, s]) => [k, { rotulo: s.rot, info: 'Vidro; pode ser enchido (E pega, mire a pia; R esvazia)', w: s.rt * 2, d: s.rt * 2, h: s.h, build: (P, c) => CC.escalado(P, c, s.rt * 2, s.h, s.rt * 2, (Q) => copo(Q, c, s)) }])) });
  L.registrar('copo', { cap: (m) => (COPOS[m] || COPOS.americano).cap, tipoPadrao: 'agua' });

  // ─────────────────────────── CANECAS, XÍCARAS, PIRES ───────────────────────────
  /* [364ª G] "a alça [da xícara] não deve ficar com as extremidades voando, devem se ligar à xícara": a alça em "C" saía de um x fixo
     (x0) e, na xícara (parede cônica), a ponta de baixo ficava ~4 mm fora da parede, no ar. Agora, com o perfil da peça (ext), cada ponta
     começa DENTRO da parede (raio da parede na altura da ponta − meia espessura do tubo) e chega à curva por um trecho reto. */
  const raioEm = (ext, y) => { if (!ext) return null; for (let i = 0; i < ext.length - 1; i++) { const [r0, y0] = ext[i], [r1, y1] = ext[i + 1]; if (y >= y0 && y <= y1) return y1 > y0 ? r0 + (r1 - r0) * (y - y0) / (y1 - y0) : r1; } return ext[ext.length - 1][0]; };
  function alcaC(P, K, mat, x0, y0, y1, aba, esp, ext) {   /* alça em "C" do lado +x */
    const rw0 = raioEm(ext, y0), rw1 = raioEm(ext, y1), xc = ext ? Math.max(x0, rw0, rw1) : x0;
    const n = 10, pts = []; for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + i / n * Math.PI, ym = (y0 + y1) / 2, ry = (y1 - y0) / 2; pts.push([xc + Math.cos(a) * aba, ym + Math.sin(a) * ry, 0]); }
    if (ext) { pts.unshift([rw0 - esp * 0.6, y0, 0], [(rw0 + xc) / 2, y0, 0]); pts.push([(rw1 + xc) / 2, y1, 0], [rw1 - esp * 0.6, y1, 0]); P.tubo(pts, esp, mat, { seg: 8 }); return; }
    P.tubo(pts, esp, mat, { curvo: true, seg: 8 });
  }
  const CANECAS = {
    porcelana: { rot: 'Caneca de porcelana 300 mL', h: 0.095, r: 0.04, cap: 0.3, cor: 0xf6f4ef },
    agata: { rot: 'Caneca esmaltada (ágata) 350 mL, borda azul', h: 0.085, r: 0.045, cap: 0.35, cor: 0xf2f2ee, borda: 0x1f4e9a },
    aluminio: { rot: 'Caneca de alumínio 400 mL', h: 0.09, r: 0.047, cap: 0.4, metal: true },
  };
  function caneca(P, c, s) {
    const { K } = c, mat = s.metal ? CC.M.aluminio(K) : K.plastico(s.cor, s.borda ? 0.25 : 0.18), e = s.metal ? 0.0012 : 0.004;
    const ext = [[s.r - 0.002, 0], [s.r, 0.004], [s.r, s.h]];
    P.torno(CC.paredeFina(ext, e, e + 0.002), 0, 0, 0, mat, { seg: 32 });
    if (s.borda) P.toro(s.r - e / 2, e * 0.65, 0, s.h, 0, K.plastico(s.borda, 0.25), { rx: Math.PI / 2, seg: 32, segT: 6 });
    alcaC(P, K, mat, s.r - 0.002, s.h * 0.2, s.h * 0.82, 0.026, s.metal ? 0.003 : 0.0045, ext);
    L.desenhar(P, c, CC.perfilInterno(ext, e, e + 0.002), 0, 0, { espuma: true });
  }
  CC.reg('caneca', { rotulo: 'Caneca (porcelana, ágata, alumínio)', icone: '☕', cat: 'cozinha', mao: true,
    modelos: Object.fromEntries(Object.entries(CANECAS).map(([k, s]) => [k, { rotulo: s.rot, w: s.r * 2 + 0.03, d: s.r * 2, h: s.h, build: (P, c) => CC.escalado(P, c, s.r * 2 + 0.03, s.h, s.r * 2, (Q) => caneca(Q, c, s)) }])) });
  L.registrar('caneca', { cap: (m) => (CANECAS[m] || CANECAS.porcelana).cap, tipoPadrao: 'cafe' });

  const XICARAS = {
    cafe: { rot: 'Xícara de café (cafezinho) 80 mL, porcelana', h: 0.052, rb: 0.018, rt: 0.031, cap: 0.08 },
    cha: { rot: 'Xícara de chá 180 mL, porcelana', h: 0.06, rb: 0.024, rt: 0.045, cap: 0.18 },
  };
  function xicara(P, c, s) {
    const { K } = c, mat = CC.M.porcelana(K), e = 0.0028;
    const ext = [[s.rb, 0], [s.rb, 0.005], [s.rb + (s.rt - s.rb) * 0.55, s.h * 0.45], [s.rt, s.h]];
    P.torno(CC.paredeFina(ext, e, 0.006), 0, 0, 0, mat, { seg: 32 });
    P.toro(s.rt - e / 2, e * 0.55, 0, s.h, 0, mat, { rx: Math.PI / 2, seg: 32, segT: 6 });
    P.toro(s.rb * 0.85, 0.0018, 0, 0.0015, 0, mat, { rx: Math.PI / 2, seg: 24 });   /* pé */
    alcaC(P, K, mat, s.rb + (s.rt - s.rb) * 0.75, s.h * 0.3, s.h * 0.85, s.h * 0.32, 0.0032, ext);
    L.desenhar(P, c, CC.perfilInterno(ext, e, 0.006), 0, 0, { espuma: true });
  }
  CC.reg('xicara', { rotulo: 'Xícara de porcelana (café, chá)', icone: '☕', cat: 'cozinha', mao: true,
    modelos: Object.fromEntries(Object.entries(XICARAS).map(([k, s]) => [k, { rotulo: s.rot, w: s.rt * 2 + 0.025, d: s.rt * 2, h: s.h, build: (P, c) => CC.escalado(P, c, s.rt * 2 + 0.025, s.h, s.rt * 2, (Q) => xicara(Q, c, s)) }])) });
  L.registrar('xicara', { cap: (m) => (XICARAS[m] || XICARAS.cafe).cap, tipoPadrao: 'cafe' });

  /** prato/pires de torno: aba inclinada, fundo com pé (anel) */
  function prato(P, c, s) {
    const { K } = c, mat = s.vidro ? K.vidro(0xdfeee8, 0.5) : CC.M.porcelana(K), R = s.d / 2, e = s.vidro ? 0.004 : 0.0045;
    const rF = R * (s.fundoF || 0.55), hP = s.h;
    const ext = [[rF * 0.85, 0], [rF * 0.9, 0.006], [rF, 0.006], [R * 0.98, hP - 0.002], [R, hP]];
    const pts = [[0, 0.003]].concat([[rF * 0.85, 0.003], [rF * 0.85, 0], [rF * 0.9, 0], [rF * 0.92, 0.006], [rF, 0.006], [R * 0.98, hP - 0.002], [R, hP], [R - 0.003, hP + 0.0005], [R * 0.97 - e, hP - 0.003 + e * 0.2], [rF - e * 0.5, 0.006 + e], [0, 0.006 + e]]);
    P.torno(pts, 0, 0, 0, mat, { seg: 48, solta: !!s.vidro });
    if (s.filete) P.toro(R * 0.86, 0.0009, 0, hP * 0.86 + 0.002, 0, K.metal(0xc9a85a, 0.3), { rx: Math.PI / 2, seg: 48, segT: 4 });   /* filete dourado */
    if (s.cap) L.desenhar(P, c, [[rF - e, 0.006 + e], [R * 0.85, hP * 0.75], [R * 0.95, hP]], 0, 0);
  }
  const PRATOS = {
    raso: { rot: 'Prato raso de porcelana Ø 26 cm', d: 0.26, h: 0.025 },
    fundo: { rot: 'Prato fundo de porcelana Ø 22,5 cm', d: 0.225, h: 0.042, fundoF: 0.48, cap: 0.4 },
    sobremesa: { rot: 'Prato de sobremesa de porcelana Ø 19 cm', d: 0.19, h: 0.02 },
    raso_filete: { rot: 'Prato raso com filete dourado Ø 26 cm', d: 0.26, h: 0.025, filete: true },
    vidro: { rot: 'Prato raso de vidro temperado Ø 23,5 cm', d: 0.235, h: 0.022, vidro: true },
  };
  CC.reg('prato', { rotulo: 'Prato (raso, fundo, sobremesa)', icone: '🍽️', cat: 'cozinha', mao: true,
    modelos: Object.fromEntries(Object.entries(PRATOS).map(([k, s]) => [k, { rotulo: s.rot, w: s.d, d: s.d, h: s.h + 0.004, build: (P, c) => CC.escalado(P, c, s.d, s.h + 0.004, s.d, (Q) => prato(Q, c, s)) }])) });
  L.registrar('prato', { cap: (m) => (PRATOS[m] && PRATOS[m].cap) || 0.15, tipoPadrao: 'sopa' });
  const PIRES = { cafe: { rot: 'Pires para xícara de café Ø 11 cm', d: 0.11, h: 0.016, fundoF: 0.42 }, cha: { rot: 'Pires para xícara de chá Ø 15 cm', d: 0.15, h: 0.018, fundoF: 0.42 } };
  CC.reg('pires', { rotulo: 'Pires de porcelana', icone: '🫖', cat: 'cozinha', mao: true,
    modelos: Object.fromEntries(Object.entries(PIRES).map(([k, s]) => [k, { rotulo: s.rot, w: s.d, d: s.d, h: s.h + 0.004, build: (P, c) => CC.escalado(P, c, s.d, s.h + 0.004, s.d, (Q) => prato(Q, c, s)) }])) });

  // ─────────────────────────── BULE DE ALUMÍNIO ───────────────────────────
  function bule(P, c) {
    const { K, T } = c, al = CC.M.aluminio(K), bq = K.plastico(0x111111, 0.4), e = 0.0012;
    const ext = [[0.085, 0], [0.09, 0.012], [0.088, 0.09], [0.07, 0.135], [0.045, 0.15]];
    P.torno(CC.paredeFina(ext, e, e), 0, 0, 0, al, { seg: 40 });
    P.toro(0.0885, 0.0016, 0, 0.012, 0, al, { rx: Math.PI / 2, seg: 40 });
    /* bico: tubo afunilado saindo de baixo, subindo inclinado */
    const bico = [[0.078, 0.03, 0], [0.11, 0.07, 0], [0.14, 0.12, 0], [0.155, 0.145, 0]];
    P.tubo(bico, 0.011, al, { curvo: true, seg: 10 }); P.torno([[0.006, 0], [0.0075, 0.012], [0.0065, 0.012]], 0.157, 0.142, 0, al, { seg: 12, rz: -0.7 });
    /* alça: arco de arame sobre a tampa com pegador de baquelite */
    const alca = []; for (let i = 0; i <= 12; i++) { const a = Math.PI * i / 12; alca.push([Math.cos(a) * 0.075, 0.135 + Math.sin(a) * 0.075, 0]); }
    P.tubo(alca, 0.0025, al, { curvo: true, seg: 8 });
    P.cil(0.011, 0.011, 0.07, 0, 0.21, 0, bq, { rz: Math.PI / 2, seg: 14 });
    /* tampa removível (E abre) com pegador */
    P.sub(-0.05, 0.15, 0, { parte: 'tampa', movel: { chave: 'tampa', tipo: 'porta', eixo: 'z', angulo: 1.2, rotulos: ['abrir a tampa', 'fechar a tampa'] } }, (Q) => {
      Q.torno([[0.048, 0], [0.05, 0.002], [0.035, 0.014], [0, 0.016], [0, 0.013], [0.033, 0.011], [0.045, 0]], 0.05, 0, 0, al, { seg: 32 });
      Q.cil(0.008, 0.012, 0.016, 0.05, 0.022, 0, bq, { seg: 14 });
    });
    L.desenhar(P, c, CC.perfilInterno(ext, e, e), 0, 0);
  }
  CC.reg('bule', { rotulo: 'Bule (chaleira) de alumínio 2 L', icone: '🫖', cat: 'cozinha', mao: true,
    modelos: { aluminio_2l: { rotulo: 'Bule (chaleira) de alumínio para fogão — 2 L', info: 'Alça de arame com pegador de baquelite; tampa removível; encha na pia e despeje nas xícaras', w: 0.33, d: 0.19, h: 0.23, build: (P, c) => CC.escalado(P, c, 0.33, 0.23, 0.19, (Q) => bule(Q, c)) } } });
  L.registrar('bule', { cap: 2, tipoPadrao: 'agua' });

  // ─────────────────────────── PANELAS ───────────────────────────
  function panela(P, c, s) {
    const { K } = c, al = s.antiad ? K.plastico(0x2a2a2c, 0.35) : CC.M.aluminio(K), ext0 = CC.M.aluminio(K), bq = K.plastico(0x141414, 0.45), R = s.d / 2, e = 0.0022;
    const ext = [[R - 0.006, 0], [R, 0.008], [R + (s.frig ? 0.02 : 0.002), s.h]];
    P.torno(CC.paredeFina(ext, e, 0.004), 0, 0, 0, al, { seg: 48 });   /* antiaderente: corpo escuro (revestimento) */
    if (s.antiad) P.cil(R - 0.008, R - 0.008, 0.0012, 0, -0.0004, 0, ext0, { seg: 40 });   /* fundo de alumínio aparente */
    P.toro(R + (s.frig ? 0.02 : 0.002) - e / 2, 0.0022, 0, s.h, 0, ext0, { rx: Math.PI / 2, seg: 48 });   /* borda virada */
    if (s.cabo) {   /* frigideira / caçarola de cabo */
      P.caixa(0.032, 0.016, 0.03, R + 0.012, s.h * 0.75, 0, ext0, { r: 0.004 });
      P.caixa(0.17, 0.022, 0.03, R + 0.11, s.h * 0.78 + 0.01, 0, bq, { r: 0.009, rz: 0.12 });
      P.cil(0.006, 0.006, 0.032, R + 0.188, s.h * 0.78 + 0.02, 0, ext0, { rx: Math.PI / 2, seg: 14 });   /* furo de pendurar (anel) */
    } else {   /* duas alças laterais de baquelite */
      [-1, 1].forEach((k) => { P.caixa(0.02, 0.014, 0.05, k * (R + 0.008), s.h * 0.82, 0, ext0, { r: 0.003 }); P.caixa(0.045, 0.018, 0.075, k * (R + 0.035), s.h * 0.84, 0, bq, { r: 0.008 }); });
    }
    if (s.pressao) {   /* panela de pressão: tampa travada por cabo, válvula e pino de peso */
      P.sub(R + 0.006, s.h, 0, { parte: 'tampa', movel: { chave: 'tampa', tipo: 'porta', eixo: 'z', angulo: -1.0, rotulos: ['destravar e abrir a tampa', 'fechar e travar a tampa'] } }, (Q) => {   /* dobradiça do lado oposto ao cabo */
        const ox = -R - 0.006;
        Q.torno([[R + 0.004, 0], [R + 0.006, 0.006], [R * 0.9, 0.02], [0.03, 0.03], [0, 0.031], [0, 0.026], [R * 0.85, 0.016], [R, 0.004], [R, 0]], ox, 0, 0, ext0, { seg: 48 });
        Q.caixa(0.2, 0.024, 0.034, ox - R - 0.06, 0.032, 0, bq, { r: 0.01 });   /* cabo da tampa (sobrepõe o do corpo e trava) */
        Q.cil(0.006, 0.006, 0.03, ox, 0.045, 0, ext0, { seg: 10 });   /* pino da válvula */
        Q.cil(0.013, 0.011, 0.022, ox, 0.068, 0, ext0, { seg: 18 });  /* peso */
        Q.cil(0.009, 0.009, 0.006, ox + 0.05, 0.028, 0.02, K.plastico(0xc62828, 0.4), { seg: 12 });   /* válvula de segurança (vermelha) */
      });
      P.caixa(0.2, 0.024, 0.034, -R - 0.06, s.h - 0.005, 0, bq, { r: 0.01 });   /* cabo do corpo */
    } else if (s.tampa !== false) {
      P.sub(-R - 0.003, s.h, 0, { parte: 'tampa', movel: { chave: 'tampa', tipo: 'porta', eixo: 'z', angulo: 1.2, rotulos: ['abrir a tampa', 'fechar a tampa'] } }, (Q) => {   /* abre girando pela borda */
        const ox = R + 0.003;
        Q.torno([[R + 0.003, 0], [R + 0.003, 0.004], [R * 0.6, 0.016], [0, 0.02], [0, 0.017], [R * 0.6, 0.013], [R - 0.002, 0.002], [R - 0.002, 0]], ox, 0, 0, s.vidroTampa ? K.vidro(0xd8e8ee, 0.4) : ext0, { seg: 48, solta: !!s.vidroTampa });
        if (s.vidroTampa) Q.toro(R + 0.002, 0.003, ox, 0.002, 0, CC.M.inox(K), { rx: Math.PI / 2, seg: 48 });
        Q.caixa(0.05, 0.018, 0.022, ox, 0.03, 0, bq, { r: 0.007 }); Q.cil(0.005, 0.005, 0.012, ox, 0.022, 0, ext0, { seg: 10 });
      });
    }
    L.desenhar(P, c, CC.perfilInterno(ext, e, 0.004), 0, 0);
  }
  const PANELAS = {
    cacarola_16: { rot: 'Caçarola de alumínio Ø 16 cm (1,9 L)', d: 0.16, h: 0.095, cap: 1.9 },
    cacarola_18: { rot: 'Caçarola de alumínio Ø 18 cm (2,6 L)', d: 0.18, h: 0.105, cap: 2.6 },
    cacarola_20: { rot: 'Caçarola de alumínio Ø 20 cm (3,5 L)', d: 0.2, h: 0.115, cap: 3.5 },
    cacarola_24: { rot: 'Caçarola de alumínio Ø 24 cm (5,8 L), tampa de vidro', d: 0.24, h: 0.13, cap: 5.8, vidroTampa: true },
    caldeirao_30: { rot: 'Caldeirão de alumínio Ø 30 cm (13 L)', d: 0.3, h: 0.19, cap: 13 },
    frigideira_24: { rot: 'Frigideira antiaderente Ø 24 cm', d: 0.22, h: 0.045, cap: 1.2, cabo: true, frig: true, tampa: false, antiad: true },
    panela_cabo_14: { rot: 'Panela de cabo (leiteira) Ø 14 cm', d: 0.14, h: 0.085, cap: 1.2, cabo: true, tampa: false },
    pressao_45: { rot: 'Panela de pressão de alumínio 4,5 L', d: 0.22, h: 0.13, cap: 4.5, pressao: true, cabo: false },
  };
  CC.reg('panela', { rotulo: 'Panela (caçarolas, caldeirão, frigideira, pressão)', icone: '🍲', cat: 'cozinha', mao: true,
    modelos: Object.fromEntries(Object.entries(PANELAS).map(([k, s]) => { const w = s.d + (s.cabo ? 0.2 : s.pressao ? 0.29 : 0.09), d = s.d + 0.01, h = s.h + (s.pressao ? 0.08 : s.tampa === false ? 0.01 : 0.05); return [k, { rotulo: s.rot, info: 'Tampa abre (E na tampa); guarda líquido', w, d, h, build: (P, c) => CC.escalado(P, c, w, h, d, (Q) => panela(Q, c, s)) }]; })) });
  L.registrar('panela', { cap: (m) => (PANELAS[m] || PANELAS.cacarola_18).cap, tipoPadrao: 'agua' });

  window.CozinhaLoucas = { talher, copo, caneca, xicara, prato, bule, panela, COPOS, CANECAS, XICARAS, PRATOS, PANELAS };
})();
