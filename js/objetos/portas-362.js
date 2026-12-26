/* js/objetos/portas-362.js — [362ª, lote G] PORTAS, PORTÕES, JANELAS E GRELHAS NOVAS + VÃO ENTRE O MARCO E A FOLHA EM TODAS AS PORTAS
 * (window.Portas362).
 *
 * Pedidos (verbatim, resumidos; o texto completo está em claude/rodada-362-pedido.md):
 *  • Portão azul ('novo portão azul.jpg'): porta de metal de 207,5 cm (só a porta), recorte de 251,5 cm, "repare no marco e os vãos".
 *  • Portão amarelo ('novo portão metálico amarelo.jpg' + dobradiça): recorte de 250 cm, cadeado (parte de baixo 5 × 4 × 1,6 cm), marco de
 *    220 cm com contorno de 3 cm, 2 mm entre o marco e as folhas, 2 folhas de 3 partes separadas por faixa saliente de 3 cm (sulcos de 3 mm),
 *    dobradiça de 6,7 cm × Ø 1,5 cm.
 *  • Grelha veneziana autofechante (18,6 × 18,6 × 1,5 cm, contorno 1,6 cm entrando 0,9 cm, 2º contorno, 4 aletas de 15,2 × 4,1 cm em arco,
 *    pinos de 2,5 mm × Ø 2 mm) e outros modelos.
 *  • Porta metálica cinza: folha 80,9 × 206,7 cm, contorno 5,6 cm, 30 aletas com dobra na ponta, 3 dobradiças de 4 partes, marco de 1,1 cm,
 *    vão marco–folha de 7 mm, folha a 0,5 cm do chão, saída de exaustão 34 × 34 cm com 5 aletas e moldura de 2,5 cm.
 *  • Janela veneziana azul: contornos de 3 cm (também entre as partes), 58 cm de altura.
 *  • Porta azul veneziana: vão de 2 mm marco–folha ("deve ser possível controlar esse vão em todas as portas"), contorno de 4 cm (na folha do
 *    trinco 2,5 + 3,5 cm), faixa do meio de 14,8 cm, folha 56,1 × 204,7 cm, faixa de baixo de 18,8 cm, 15 + 16 aletas (86,7 cm das 16),
 *    aleta com dobra embaixo, dobradiça 7 × Ø 1,5 cm, marco de 3 cm coplanar com a folha fechada.
 *  • Portão azul com porta (garagem): 311 cm, folha móvel de 195 cm que sobe (3 dobradiças em cima), porta de 86 cm no meio.
 *  • Veneziana metálica fixa: 165,3 × 135 cm, contorno e haste do meio de 3,2 cm, mais aletas em cima (para cada 2 de baixo, mais 1 no meio),
 *    configurável.
 *  • Grelha veneziana fixa: 50,3 × 61,5 cm, contorno 4,3 (laterais) e 4,2 (em cima/embaixo), 9 mm, 15 aletas planas; e outra de 40,5 × 63,3 com 16.
 *  • Porta de metal azul com vidro e grade: folha 212,8 × 105,8 × 3 cm a 6 mm do chão, contorno 9 cm, alumínio interno de 1 cm com o vidro no
 *    sulco, grade atrás com 5 "U" deitados (92,5 × 5,4 cm, barra 1,9 cm × 4 mm, a 49,8 cm um do outro) e 8 barras redondas verticais,
 *    maçaneta curva (9 cm + 3,8 cm do eixo), dobradiça 7 × Ø 1,5 cm.
 *  • Janela de metal preta com vidro: folha de 98,5 cm, contorno 2,6 cm e outro interno de 3,2 cm (em outro plano), giro no meio da folha com
 *    a saliência do eixo de 3,5 cm.
 * COMO É FEITO: as portas usam o construtor de esquadrias (js/objetos/od-esquadrias-aluminio.js: marco no quadro + folhas que giram na
 * dobradiça, com a animação de abrir das portas); o portão basculante sobe girando nas 3 dobradiças de cima (animado aqui) e a porta do meio
 * abre como uma porta comum quando ele está baixado. As janelas novas e as grelhas seguem os construtores das janelas e o catálogo de objetos.
 * VÃO MARCO–FOLHA (todas as portas): campo "Vão entre o marco e a folha (mm)" na janela da porta. Nas portas novas o vão entra na montagem; nas
 * outras, a folha é medida contra as peças do marco e redimensionada para o vão pedido do lado do trinco e em cima (o lado da dobradiça é o do
 * modelo, porque é onde a folha gira).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const num = (v, d) => (v !== '' && v != null && Number.isFinite(+v) ? +v : d), cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const EA = () => window.EsquadriasAluminio;

  /* ═════════════ peças comuns ═════════════ */
  /** faixa com espessura por uma polilinha no plano (z, y), extrudada ao longo de x (largura w, centrada) */
  function faixa(T, pts, t, w) {
    const top = [], bot = [];
    for (let i = 0; i < pts.length; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dz = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dz, dy) || 1, nz = -dy / L, ny = dz / L; top.push([pts[i][0], pts[i][1]]); bot.push([pts[i][0] - nz * t, pts[i][1] - ny * t]); }
    const sh = new T.Shape(); sh.moveTo(top[0][0], top[0][1]); top.slice(1).forEach((p) => sh.lineTo(p[0], p[1])); bot.reverse().forEach((p) => sh.lineTo(p[0], p[1])); sh.closePath();
    const g = new T.ExtrudeGeometry(sh, { depth: w, bevelEnabled: false, curveSegments: 2 }); g.translate(0, 0, -w / 2); g.rotateY(-Math.PI / 2); return g;
  }
  /** aleta de veneziana (inclinada, frente embaixo) com dobra na ponta de baixo; centro em (yc, zc) */
  function aleta(T, w, prof, passo, yc, zc, o) {
    o = o || {}; const inc = o.inc != null ? o.inc : 0.75, b = Math.min(prof * 0.95 / Math.cos(inc), passo * 1.5), dz = b * Math.cos(inc), dy = b * Math.sin(inc), lip = o.dobra != null ? o.dobra : Math.min(0.012, passo * 0.25);
    const pts = [[zc - dz / 2, yc + dy / 2], [zc + dz / 2, yc - dy / 2]]; if (lip > 0) pts.push([zc + dz / 2 - 0.001, yc - dy / 2 - lip]);
    return faixa(T, pts, o.esp || 0.0012, w);
  }
  function dobradica(C, M, x, y, z, h, r, partes, metadeFolha) {   /* barril com "partes" anéis; metadeFolha: 'pares'|'impares'|'todas' */
    const hp = h / partes; for (let i = 0; i < partes; i++) { const daFolha = i % 2 === 1; if (metadeFolha === 'todas' || (metadeFolha === 'folha') === daFolha) C.cil(r, hp - 0.0008, x, y - h / 2 + hp * (i + 0.5), z, i % 2 ? M.pint : M.pintE, 'y', 12); }
  }
  function corDe(el, pad) { return el.colorRGB ? (el.colorRGB[0] << 16) | (el.colorRGB[1] << 8) | el.colorRGB[2] : pad; }
  const folgaDe = (el, s, pad) => { const f = num(el.folgaMarco362, NaN); return Number.isFinite(f) ? cl(f, 0, 0.05) : num(s.folga, pad); };

  /* ═════════════ PORTÃO AZUL (2 folhas, 2 painéis cada) ═════════════ */
  function folhaPaineis(T, M, H4, Wf, Hf, e, cortes, o) {
    o = o || {}; const C = new H4.Coletor(T), q = o.quadro || 0.04; C.anel(Wf, Hf, q, e, 0, 0, 0, M.pint);
    const ys = [-Hf / 2 + q].concat(cortes.map((u) => -Hf / 2 + Hf * u)).concat([Hf / 2 - q]);
    for (let i = 0; i + 1 < ys.length; i++) { const y0 = ys[i] + (i ? o.faixa / 2 || 0.02 : 0), y1 = ys[i + 1] - (i + 1 < ys.length - 1 ? o.faixa / 2 || 0.02 : 0); C.caixa(Wf - 2 * q, Math.max(0.01, y1 - y0), 0.0025, 0, (y0 + y1) / 2, e / 2 - 0.006, M.pint); C.caixa(Wf - 2 * q, Math.max(0.01, y1 - y0), 0.0025, 0, (y0 + y1) / 2, -e / 2 + 0.006, M.pintE); }
    cortes.forEach((u) => { const y = -Hf / 2 + Hf * u; if (o.faixaSaliente) { C.caixa(Wf - 2 * q, o.faixa, e + 0.004, 0, y, 0, M.pint); [-1, 1].forEach((k) => C.caixa(Wf - 2 * q, 0.003, 0.001, 0, y + k * (o.faixa / 2 + 0.0015), e / 2 + 0.0025, M.preto)); } else C.caixa(Wf - 2 * q, o.faixa || 0.04, e, 0, y, 0, M.pint); });
    return C;
  }
  function montarPortao(x, variante) {
    const { T, el, s, C, folhas, extras, W, H, prof, hs } = x, H4 = x.H4, cor = corDe(el, variante === 'amarelo' ? 0xc9a94a : 0x1f4fb8), M = H4.materiais(T, x.wf, x.cw, cor);
    const amarelo = variante === 'amarelo', mc = amarelo ? 0.03 : num(s.marco, 0.045), folga = folgaDe(el, s, amarelo ? 0.002 : 0.005), entre = amarelo ? 0.004 : 0.008, e = 0.04, chao = num(s.chao, 0.012);
    const pm = Math.min(prof, 0.1), z0 = prof / 2 - pm / 2;
    C.caixa(mc, H, pm, -W / 2 + mc / 2, H / 2, z0, M.pintE); C.caixa(mc, H, pm, W / 2 - mc / 2, H / 2, z0, M.pintE); C.caixa(W - 2 * mc, mc, pm, 0, H - mc / 2, z0, M.pintE);   /* marco (cantoneira/tubo) */
    C.caixa(W - 2 * mc, 0.008, 0.03, 0, 0.004, z0, M.preto);                                                                                     /* batente de chão */
    const Wf = (W - 2 * mc - 2 * folga - entre) / 2, Hf = H - mc - folga - chao, zF = prof / 2 - e / 2 - 0.004;
    const cortes = amarelo ? [1 / 3, 2 / 3] : [0.52], op = amarelo ? { faixa: 0.03, faixaSaliente: true } : { faixa: 0.04 };
    [hs, -hs].forEach((lado, i) => {
      const L = folhaPaineis(T, M, H4, Wf, Hf, e, cortes, op), hd = amarelo ? 0.067 : 0.1, r = amarelo ? 0.0075 : 0.009;
      [Hf / 2 - 0.25, 0, -Hf / 2 + 0.25].forEach((y) => dobradica(L, M, lado * (Wf / 2 + r), y, 0, hd, r, 2, 'folha'));
      if (i === 0) L.peca({ macModelo375: 'espelho' }, () => { L.caixa(0.03, 0.12, 0.01, -lado * (Wf / 2 - 0.035), -Hf / 2 + 1.0, e / 2 + 0.005, M.preto); L.cil(0.008, 0.06, -lado * (Wf / 2 - 0.035), -Hf / 2 + 1.0, e / 2 + 0.02, M.cromo, 'z', 10); });   /* puxador/fechadura */
      if (i === 1) [-1, 1].forEach((k) => L.cil(0.006, 0.18, -lado * (Wf / 2 - 0.03), k * (Hf / 2 - 0.12), -e / 2 - 0.006, M.cromo, 'y', 8));   /* ferrolhos da folha passiva */
      if (amarelo && s.cadeado !== false) {   /* porta-cadeado (aldrava) nas duas folhas + cadeado */
        const yc = -Hf / 2 + 1.05; L.caixa(0.06, 0.035, 0.004, -lado * (Wf / 2 - 0.03), yc, e / 2 + 0.002, M.preto); L.caixa(0.012, 0.02, 0.025, -lado * (Wf / 2 - 0.012), yc, e / 2 + 0.014, M.preto);
        if (i === 0) { const P = new H4.Coletor(T), bz = e / 2 + 0.03; P.caixa(0.05, 0.04, 0.016, 0, -0.03, 0, new T.MeshStandardMaterial({ color: 0xb8902e, roughness: 0.35, metalness: 0.8 })); P.geo(new T.TorusGeometry(0.016, 0.0035, 8, 18, Math.PI), M.cromo, 0, -0.01, 0);
          const g = P.fechar(new T.Group()); g.position.set(-lado * (Wf / 2 + entre / 2), yc - 0.01, bz); L.soltas.push(g); }
      }
      folhas.push({ g: L.fechar(new T.Group()), Wf, Hf, yF0: chao, hingeSign: lado, principal: i === 0, centro: lado * (W / 2 - mc - folga - Wf / 2) });
      [Hf / 2 - 0.25, 0, -Hf / 2 + 0.25].forEach((y) => dobradica(C, M, lado * (W / 2 - mc - folga + 0.0), chao + Hf / 2 + y, zF, hd, r, 2, 'marco'));
    });
    void extras;
    return zF;
  }

  /* ═════════════ PORTA METÁLICA CINZA (aletas + exaustão) ═════════════ */
  function montarCinza(x) {
    const { T, el, s, C, folhas, W, H, prof, hs } = x, H4 = x.H4, M = H4.materiais(T, x.wf, x.cw, corDe(el, 0xbfc3c7));
    const mc = num(s.marco, 0.011), folga = folgaDe(el, s, 0.007), chao = num(s.chao, 0.005), e = 0.035, pm = Math.min(prof, 0.08), z0 = prof / 2 - pm / 2;
    C.caixa(mc, H, pm, -W / 2 + mc / 2, H / 2, z0, M.pintE); C.caixa(mc, H, pm, W / 2 - mc / 2, H / 2, z0, M.pintE); C.caixa(W - 2 * mc, mc, pm, 0, H - mc / 2, z0, M.pintE);
    const Wf = W - 2 * mc - 2 * folga, Hf = H - mc - folga - chao, zF = prof / 2 - e / 2 - 0.003, L = new H4.Coletor(T), ct = num(s.contorno, 0.056);
    L.anel(Wf, Hf, ct, e, 0, 0, 0, M.pint);
    const n = Math.round(num(s.aletas, 30)), y0 = -Hf / 2 + ct, y1 = Hf / 2 - ct, passo = (y1 - y0) / n, wa = Wf - 2 * ct;
    const ex = s.exaustao !== false, eL = 0.34, eB = 0.025, exX = hs * (Wf / 2 - ct - eL / 2 - 0.04), exY = y1 - eL / 2 - 0.04;   /* saída de exaustão no alto, do lado da dobradiça */
    for (let i = 0; i < n; i++) {
      const yc = y0 + passo * (i + 0.5);
      if (ex && Math.abs(yc - exY) < eL / 2 + 0.002) {   /* fileiras atrás da exaustão: a aleta para dos dois lados da moldura */
        const xi = Wf / 2 - ct; [[-xi, exX - eL / 2], [exX + eL / 2, xi]].forEach(([a, b]) => { if (b - a > 0.01) L.geo(aleta(T, b - a, e * 0.9, passo, yc, 0, { dobra: 0.008 }), i % 2 ? M.pint : M.pintE, (a + b) / 2, 0, 0); }); continue; }
      L.geo(aleta(T, wa, e * 0.9, passo, yc, 0, { dobra: 0.008 }), i % 2 ? M.pint : M.pintE, 0, 0, 0);
    }
    if (ex) { L.anel(eL, eL, eB, e + 0.012, exX, exY, 0, M.pintE); const pe = (eL - 2 * eB) / 5; for (let i = 0; i < 5; i++) L.geo(aleta(T, eL - 2 * eB, e, pe, exY - (eL / 2 - eB) + pe * (i + 0.5), 0, { dobra: 0.006, inc: 0.8 }), M.pint, exX, 0, 0); L.caixa(eL - 2 * eB, eL - 2 * eB, 0.001, exX, exY, -e / 2 + 0.002, M.preto); }
    const xm = -hs * (Wf / 2 - ct / 2), ym = -Hf / 2 + 1.0; [-1, 1].forEach((k) => { const MC = window.EsquadriasAluminio.HELP.MAC375; L.peca(MC('espelho', xm, ym, e, hs), () => { L.cil(0.025, 0.006, xm, ym, k * (e / 2 + 0.003), M.cromo, 'z', 14); L.cil(0.01, 0.005, xm, ym - 0.08, k * (e / 2 + 0.003), M.preto, 'z', 10); }); L.peca(MC('alavanca', xm, ym, e, hs), () => { L.caixa(0.11, 0.016, 0.014, xm + hs * 0.05, ym, k * (e / 2 + 0.035), M.cromo); L.cil(0.008, 0.035, xm, ym, k * (e / 2 + 0.02), M.cromo, 'z', 8); }); });
    const hd = 0.1, r = 0.008, ys = [Hf / 2 - 0.22, 0.05, -Hf / 2 + 0.22];
    ys.forEach((y) => dobradica(L, M, hs * (Wf / 2 + r), y, e / 2 - 0.004, hd, r, 4, 'folha'));
    ys.forEach((y) => dobradica(C, M, hs * (W / 2 - mc - folga + r * 0.2), chao + Hf / 2 + y, zF + e / 2 - 0.004, hd, r, 4, 'marco'));
    folhas.push({ g: L.fechar(new T.Group()), Wf, Hf, yF0: chao, hingeSign: hs, principal: true, centro: 0 });
    return zF;
  }

  /* ═════════════ PORTA AZUL VENEZIANA (2 folhas) ═════════════ */
  function folhaVeneziana(T, M, H4, Wf, Hf, e, s, lado, comTrinco) {
    const L = new H4.Coletor(T), ct = num(s.contorno, 0.04), fb = num(s.faixaBaixo, 0.188), fm = num(s.faixaMeio, 0.148), hCima = num(s.vaoCima, 0.867), nB = Math.round(num(s.aletasBaixo, 15)), nC = Math.round(num(s.aletasCima, 16));
    const ext = comTrinco ? 0.025 : ct, int = comTrinco ? 0.035 : 0;   /* folha do trinco: contorno de dentro em 2 partes (2,5 + 3,5 cm) */
    const xL = -lado * Wf / 2;   /* lado do trinco/encontro (oposto à dobradiça) */
    L.caixa(ct, Hf, e, lado * (Wf / 2 - ct / 2), 0, 0, M.pint);                                     /* montante da dobradiça */
    L.caixa(ext, Hf, e + (comTrinco ? 0.006 : 0), xL + lado * ext / 2, 0, comTrinco ? 0.003 : 0, M.pint);   /* montante do encontro (2,5 cm, mata-junta saliente) */
    if (int) L.caixa(int, Hf, e, xL + lado * (ext + int / 2), 0, 0, M.pintE);                       /* + 3,5 cm */
    const xi0 = xL + lado * (ext + int), xi1 = lado * (Wf / 2 - ct), wi = Math.abs(xi1 - xi0), xc = (xi0 + xi1) / 2;
    L.caixa(wi, ct, e, xc, Hf / 2 - ct / 2, 0, M.pint);                                             /* travessa de cima */
    L.caixa(wi, fb, e, xc, -Hf / 2 + fb / 2, 0, M.pint);                                            /* faixa de baixo (18,8 cm) */
    const yTopo = Hf / 2 - ct, yMeioTopo = yTopo - hCima, yMeioBase = yMeioTopo - fm, yBase = -Hf / 2 + fb;
    L.caixa(wi, fm, e, xc, (yMeioTopo + yMeioBase) / 2, 0, M.pint);                                 /* faixa do meio (14,8 cm) */
    const fill = (ya, yb, n) => { const p = (yb - ya) / n; for (let i = 0; i < n; i++) L.geo(aleta(T, wi, e * 0.85, p, ya + p * (i + 0.5), 0, { dobra: 0.009 }), i % 2 ? M.pint : M.pintE, xc, 0, 0); };
    fill(yMeioTopo, yTopo, nC); fill(yBase, yMeioBase, nB);
    if (comTrinco) { const xm = xL + lado * 0.03, ym = -Hf / 2 + 1.02; [-1, 1].forEach((k) => { const MC = window.EsquadriasAluminio.HELP.MAC375; L.peca(MC('espelho', xm, ym, e, lado), () => L.caixa(0.03, 0.15, 0.006, xm, ym - 0.03, k * (e / 2 + 0.003), M.cromo)); L.peca(MC('alavanca', xm, ym, e, lado), () => { L.cil(0.009, 0.05, xm, ym, k * (e / 2 + 0.025), M.cromo, 'z', 8); L.caixa(0.1, 0.016, 0.014, xm + lado * 0.045, ym, k * (e / 2 + 0.048), M.cromo); }); }); }
    else [-1, 1].forEach((k) => L.cil(0.006, 0.16, xL + lado * 0.02, k * (Hf / 2 - 0.1), -e / 2 - 0.006, M.cromo, 'y', 8));   /* ferrolhos */
    [Hf / 2 - 0.2, 0, -Hf / 2 + 0.2].forEach((y) => dobradica(L, M, lado * (Wf / 2 + 0.0075), y, 0, 0.07, 0.0075, 2, 'folha'));
    return L;
  }
  function montarVenezianaAzul(x) {
    const { T, el, s, C, folhas, W, H, prof, hs } = x, H4 = x.H4, M = H4.materiais(T, x.wf, x.cw, corDe(el, 0x1f63c6));
    const mc = num(s.marco, 0.03), folga = folgaDe(el, s, 0.002), entre = 0.002, chao = num(s.chao, 0.01), e = 0.035, zF = prof / 2 - e / 2 - 0.002;
    C.caixa(mc, H, e, -W / 2 + mc / 2, H / 2, zF, M.pintE); C.caixa(mc, H, e, W / 2 - mc / 2, H / 2, zF, M.pintE); C.caixa(W - 2 * mc, mc, e, 0, H - mc / 2, zF, M.pintE);   /* marco de 3 cm coplanar com a folha */
    C.caixa(mc * 0.6, H - mc, Math.max(0.01, prof - e - 0.004), -W / 2 + mc * 0.3, (H - mc) / 2, zF - e / 2 - (prof - e - 0.004) / 2, M.pintE); C.caixa(mc * 0.6, H - mc, Math.max(0.01, prof - e - 0.004), W / 2 - mc * 0.3, (H - mc) / 2, zF - e / 2 - (prof - e - 0.004) / 2, M.pintE);
    const Wf = (W - 2 * mc - 2 * folga - entre) / 2, Hf = H - mc - folga - chao;
    [hs, -hs].forEach((lado, i) => { folhas.push({ g: folhaVeneziana(T, M, H4, Wf, Hf, e, s, lado, i === 0).fechar(new T.Group()), Wf, Hf, yF0: chao, hingeSign: lado, principal: i === 0, centro: lado * (W / 2 - mc - folga - Wf / 2) });
      [Hf / 2 - 0.2, 0, -Hf / 2 + 0.2].forEach((y) => dobradica(C, M, lado * (W / 2 - mc - folga + 0.0075 * 0.3), chao + Hf / 2 + y, zF, 0.07, 0.0075, 2, 'marco')); });
    return zF;
  }

  /* ═════════════ PORTA AZUL COM VIDRO E GRADE ═════════════ */
  function macanetaCurva(T, L, M, x, y, z, lado, sentido) {   /* haste do eixo (3,8 cm) + alavanca curva (9 cm) */
    const k = sentido; L.cil(0.026, 0.008, x, y, z, M.cromo, 'z', 16); L.cil(0.0085, 0.038, x, y, z + k * 0.019, M.cromo, 'z', 10);
    const pts = []; for (let i = 0; i <= 8; i++) { const u = i / 8; pts.push(new T.Vector3(x + -lado * u * 0.09, y - Math.sin(u * Math.PI) * 0.012 - u * u * 0.006, z + k * (0.038 - u * u * 0.012))); }
    L.geo(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 16, 0.0075, 8, false), M.cromo, 0, 0, 0);
  }
  function montarVidroGrade(x) {
    const { T, engine, el, s, C, folhas, W, H, prof, hs, sw } = x, H4 = x.H4, M = H4.materiais(T, x.wf, x.cw, corDe(el, 0x1e4fa3)), alu = new T.MeshStandardMaterial({ color: 0xc4c8cc, roughness: 0.4, metalness: 0.5 });
    const mc = num(s.marco, 0.04), folga = folgaDe(el, s, 0.004), chao = num(s.chao, 0.006), e = num(s.espessura, 0.03), pm = Math.min(prof, 0.07), z0 = prof / 2 - pm / 2;
    C.caixa(mc, H, pm, -W / 2 + mc / 2, H / 2, z0, M.pintE); C.caixa(mc, H, pm, W / 2 - mc / 2, H / 2, z0, M.pintE); C.caixa(W - 2 * mc, mc, pm, 0, H - mc / 2, z0, M.pintE);
    const Wf = W - 2 * mc - 2 * folga, Hf = H - mc - folga - chao, zF = prof / 2 - e / 2 - 0.004, L = new H4.Coletor(T), ct = num(s.contorno, 0.09), ai = 0.01;
    L.anel(Wf, Hf, ct, e, 0, 0, 0, M.pint); L.anel(Wf - 2 * ct, Hf - 2 * ct, ai, e, 0, 0, 0, alu);
    L.anel(Wf - 2 * ct - 2 * ai + 0.008, Hf - 2 * ct - 2 * ai + 0.008, 0.006, 0.006, 0, 0, 0, M.preto);   /* sulco do alumínio onde o vidro encaixa */
    L.vidro(engine, Wf - 2 * ct - 2 * ai + 0.006, Hf - 2 * ct - 2 * ai + 0.006, 0, 0, 0);
    /* grade atrás: 5 "U" deitados (92,5 × 5,4 cm, barra 1,9 cm × 4 mm) e 8 barras redondas */
    const lt = -sw, zB = lt * (e / 2), uW = num(s.uLargura, 0.925), uD = num(s.uProf, 0.054), nU = 5, pU = num(s.uPasso, 0.498), y0U = -pU * (nU - 1) / 2, bh = 0.019, bt = 0.004;
    for (let i = 0; i < nU; i++) { const y = y0U + pU * i; L.caixa(uW, bh, bt, 0, y, zB + lt * uD, M.pint); [-1, 1].forEach((k) => L.caixa(bt, bh, uD, k * (uW / 2 - bt / 2), y, zB + lt * uD / 2, M.pint)); }
    const nB = 8; for (let i = 0; i < nB; i++) { const xb = -uW / 2 + 0.06 + i * (uW - 0.12) / (nB - 1); L.cil(0.006, pU * (nU - 1) + bh, xb, 0, zB + lt * (uD - bt / 2 - 0.007), M.pint, 'y', 10); }
    const xm = -hs * (Wf / 2 - 0.045), ym = -Hf / 2 + 1.02; [-1, 1].forEach((k) => L.peca(window.EsquadriasAluminio.HELP.MAC375('alavanca', xm, ym, e, hs), () => macanetaCurva(T, L, M, xm, ym, k * (e / 2 + 0.002), hs, k)));
    [Hf / 2 - 0.2, 0, -Hf / 2 + 0.2].forEach((y) => dobradica(L, M, hs * (Wf / 2 + 0.0075), y, 0, 0.07, 0.0075, 2, 'folha'));
    [Hf / 2 - 0.2, 0, -Hf / 2 + 0.2].forEach((y) => dobradica(C, M, hs * (W / 2 - mc - folga + 0.002), chao + Hf / 2 + y, zF, 0.07, 0.0075, 2, 'marco'));
    folhas.push({ g: L.fechar(new T.Group()), Wf, Hf, yF0: chao, hingeSign: hs, principal: true, centro: 0 });
    return zF;
  }

  /* ═════════════ PORTÃO BASCULANTE COM PORTA ═════════════ */
  const BASC = new Map();   /* id → { g, k, el } */
  function montarBasculante(x) {
    const { T, engine, el, s, C, folhas, extras, W, H, prof, hs } = x, H4 = x.H4, M = H4.materiais(T, x.wf, x.cw, corDe(el, 0x2a5bb8));
    const mc = num(s.marco, 0.05), folga = 0.006, e = 0.04, hF = Math.min(H - mc - 0.01, num(s.folhaAltura, 1.95)), Wf = W - 2 * mc - 2 * folga, zF = prof / 2 - e / 2 - 0.004, pm = Math.min(prof, 0.1), z0 = prof / 2 - pm / 2;
    C.caixa(mc, H, pm, -W / 2 + mc / 2, H / 2, z0, M.pintE); C.caixa(mc, H, pm, W / 2 - mc / 2, H / 2, z0, M.pintE); C.caixa(W - 2 * mc, mc, pm, 0, H - mc / 2, z0, M.pintE);
    if (H - mc - hF > 0.05) C.caixa(W - 2 * mc, H - mc - hF - folga, 0.003, 0, hF + folga + (H - mc - hF - folga) / 2, zF, M.pint);   /* bandeira fixa de chapa */
    const wp = cl(num(s.porta, 0.86), 0.6, Wf - 0.6), hp = hF - 0.1, folP = 0.004;
    /* folha móvel: quadro, chapa com frisos verticais, o vão da porta no meio, 3 dobradiças em cima */
    const B = new H4.Coletor(T), q = 0.05, yc = -hF / 2;   /* origem do grupo = eixo das dobradiças (alto da folha) */
    B.anel(Wf, hF, q, e, 0, yc, 0, M.pint);
    const xs = [-Wf / 2 + q, -wp / 2 - 0.03, wp / 2 + 0.03, Wf / 2 - q];
    [[xs[0], xs[1]], [xs[2], xs[3]]].forEach(([a, b]) => { B.caixa(b - a, hF - 2 * q, 0.003, (a + b) / 2, yc, e / 2 - 0.006, M.pint); for (let xf = a + 0.12; xf < b - 0.05; xf += 0.12) B.caixa(0.012, hF - 2 * q, 0.004, xf, yc, e / 2 - 0.004, M.pintE); });
    const yb = -hF + 0.012, yt = yb + hp;   /* vão da porta do meio (coordenadas do grupo: 0 = alto da folha) */
    [-1, 1].forEach((k) => B.caixa(0.03, yt - (-hF + q) + 0.0, e, k * (wp / 2 + 0.015), (yt + (-hF + q)) / 2, 0, M.pint));   /* batentes da porta */
    if (-q - (yt + 0.03) > 0.01) { B.caixa(wp + 0.06, 0.03, e, 0, yt + 0.015, 0, M.pint); B.caixa(wp + 0.06, -q - (yt + 0.03), 0.003, 0, (yt + 0.03 - q) / 2, e / 2 - 0.006, M.pint); }   /* travessa e chapa acima da porta */
    [-Wf / 2 + 0.3, 0, Wf / 2 - 0.3].forEach((xd) => { B.cil(0.012, 0.12, xd, 0, e / 2 + 0.01, M.pintE, 'x', 12); B.caixa(0.12, 0.004, 0.06, xd, -0.03, e / 2 + 0.005, M.pintE); C.caixa(0.12, 0.06, 0.004, xd, hF + 0.03, zF + e / 2 + 0.012, M.pintE); });   /* 3 dobradiças em cima */
    [-1, 1].forEach((k) => B.caixa(0.03, 0.03, 0.12, k * (Wf / 2 - 0.1), yc - hF / 2 + 0.25, -e / 2 - 0.06, M.preto));   /* braços / contrapeso */
    B.caixa(0.15, 0.03, 0.02, Wf / 4 + 0.3, yc - hF / 2 + 0.6, e / 2 + 0.012, M.cromo);   /* puxador */
    /* porta do meio: abre como porta (quando o portão está baixado); com o portão subindo vai junto */
    const P = new H4.Coletor(T), pw = wp - 2 * folP, ph = hp - folP; P.anel(pw, ph, 0.04, e * 0.9, 0, 0, 0, M.pint); P.caixa(pw - 0.08, ph - 0.08, 0.003, 0, 0, e * 0.45 - 0.004, M.pint);
    const xm = -hs * (pw / 2 - 0.05); [-1, 1].forEach((kz) => { P.peca({ macModelo375: 'espelho' }, () => P.caixa(0.03, 0.14, 0.006, xm, -ph / 2 + 1.0, kz * (e * 0.45 + 0.003), M.cromo)); P.peca(H4.MAC375('alavanca', xm, -ph / 2 + 1.0, e * 0.9, hs), () => P.caixa(0.1, 0.016, 0.014, xm + hs * 0.045, -ph / 2 + 1.0, kz * (e * 0.45 + 0.03), M.cromo)); });
    [ph / 2 - 0.2, -ph / 2 + 0.2].forEach((y) => dobradica(P, M, hs * (pw / 2 + 0.0075), y, 0, 0.08, 0.0075, 2, 'todas'));
    const st = BASC.get(el.id) || { k: el.basculanteAberto362 ? 1 : 0 }; const g = B.fechar(new T.Group()); g.position.set(0, hF, zF); g.userData.basc362 = { id: el.id, hF }; g.rotation.x = -st.k * Math.PI * 0.48; g.position.z = zF + st.k * 0.0;
    const portaFixa = P.fechar(new T.Group()); portaFixa.position.set(0, -hF + 0.012 + folP + ph / 2, 0); portaFixa.visible = st.k > 0.001; portaFixa.userData.portaFixa362 = 1; g.add(portaFixa);
    extras.push(g); BASC.set(el.id, { g, k: st.k, el, portaFixa });
    const PP = new H4.Coletor(T); PP.anel(pw, ph, 0.04, e * 0.9, 0, 0, 0, M.pint); PP.caixa(pw - 0.08, ph - 0.08, 0.003, 0, 0, e * 0.45 - 0.004, M.pint); [-1, 1].forEach((kz) => { PP.caixa(0.03, 0.14, 0.006, xm, -ph / 2 + 1.0, kz * (e * 0.45 + 0.003), M.cromo); PP.caixa(0.1, 0.016, 0.014, xm + hs * 0.045, -ph / 2 + 1.0, kz * (e * 0.45 + 0.03), M.cromo); });
    [ph / 2 - 0.2, -ph / 2 + 0.2].forEach((y) => dobradica(PP, M, hs * (pw / 2 + 0.0075), y, 0, 0.08, 0.0075, 2, 'todas'));
    const gp = PP.fechar(new T.Group()); gp.visible = st.k <= 0.001; gp.userData.portaBasc362 = el.id;
    folhas.push({ g: gp, Wf: pw, Hf: ph, yF0: 0.012 + folP, hingeSign: hs, principal: true, centro: 0 });
    return zF;
  }
  function animarBasculantes(engine, dt) {
    BASC.forEach((b, id) => { if (!b.g.parent) { BASC.delete(id); return; } const alvo = b.el.basculanteAberto362 ? 1 : 0; if (Math.abs(b.k - alvo) < 1e-4) return; b.k += Math.sign(alvo - b.k) * Math.min(Math.abs(alvo - b.k), dt / 2.2);
      const ease = b.k * b.k * (3 - 2 * b.k); b.g.rotation.x = -ease * Math.PI * 0.48; b.portaFixa.visible = b.k > 0.001;
      const rt = engine._doorRuntime && engine._doorRuntime.get(id); if (rt && rt.leafMesh) rt.leafMesh.visible = b.k <= 0.001; });
  }

  /* ═════════════ registro das portas ═════════════ */
  const TIPOS = {
    portao_azul362: { label: 'Portão azul de 2 folhas — 2 painéis por folha, recorte 251,5 cm, porta de 207,5 cm', cor: 0x1f4fb8, preset: { largura: 2.515, altura: 2.14 }, cfg: { marco: 0.045, folga: 0.005, chao: 0.012 }, montar: (x) => montarPortao(x, 'azul'), dupla: true },
    portao_amarelo362: { label: 'Portão amarelo de 2 folhas — 3 partes com faixas salientes, marco 220 cm, cadeado', cor: 0xc9a94a, preset: { largura: 2.5, altura: 2.2 }, cfg: { folga: 0.002, chao: 0.012, cadeado: true }, montar: (x) => montarPortao(x, 'amarelo'), dupla: true },
    porta_cinza_aletas362: { label: 'Porta metálica cinza de aletas — folha 80,9 × 206,7 cm, 30 aletas dobradas, exaustão 34 × 34 cm', cor: 0xbfc3c7, preset: { largura: 0.845, altura: 2.09 }, cfg: { marco: 0.011, folga: 0.007, chao: 0.005, contorno: 0.056, aletas: 30, exaustao: true }, montar: montarCinza },
    porta_azul_veneziana362: { label: 'Porta azul veneziana de 2 folhas — 56,1 × 204,7 cm cada, 16 + 15 aletas, faixa do meio', cor: 0x1f63c6, preset: { largura: 1.188, altura: 2.089 }, cfg: { marco: 0.03, folga: 0.002, chao: 0.01, contorno: 0.04, faixaMeio: 0.148, faixaBaixo: 0.188, vaoCima: 0.867, aletasCima: 16, aletasBaixo: 15 }, montar: montarVenezianaAzul, dupla: true },
    porta_azul_vidro_grade362: { label: 'Porta de metal azul com vidro e grade atrás — folha 105,8 × 212,8 × 3 cm, maçaneta curva', cor: 0x1e4fa3, preset: { largura: 1.146, altura: 2.178 }, cfg: { marco: 0.04, folga: 0.004, chao: 0.006, contorno: 0.09 }, montar: montarVidroGrade },
    portao_basculante362: { label: 'Portão basculante azul com porta no meio — 311 cm, folha de 195 cm que sobe, porta de 86 cm', cor: 0x2a5bb8, preset: { largura: 3.11, altura: 2.05 }, cfg: { marco: 0.05, folhaAltura: 1.95, porta: 0.86 }, montar: montarBasculante },
  };
  function painelHtml(d, s, F) {
    const t = d.tipo; let h = '';
    if (t === 'portao_amarelo362') h += '<label><input type="checkbox" id="p362-cad"' + (s.cadeado !== false ? ' checked' : '') + '> Cadeado na aldrava</label>';
    if (t === 'porta_cinza_aletas362') { h += F.campo('Aletas', 'p362-al', Math.round(F.num(s.aletas, 30)), ' min="8" max="60" step="1"'); h += '<label><input type="checkbox" id="p362-ex"' + (s.exaustao !== false ? ' checked' : '') + '> Saída de exaustão (34 × 34 cm, 5 aletas)</label>'; }
    if (t === 'porta_azul_veneziana362') { h += F.campo('Aletas em cima', 'p362-ac', Math.round(F.num(s.aletasCima, 16)), ' min="4" max="40" step="1"'); h += F.campo('Aletas embaixo', 'p362-ab', Math.round(F.num(s.aletasBaixo, 15)), ' min="4" max="40" step="1"'); }
    if (t === 'portao_basculante362') { h += '<label title="A folha grande sobe girando nas 3 dobradiças de cima"><input type="checkbox" id="p362-bas"' + (d.basculanteAberto362 ? ' checked' : '') + '> Portão levantado (basculante)</label>'; h += F.campo('Largura da porta do meio (cm)', 'p362-pw', F.cm(F.num(s.porta, 0.86)), ' min="60" max="120"'); }
    return h;
  }
  function ligarPainel(panel, d, salvar, refazer, up) {
    const ck = (id, k) => panel.querySelector('#' + id)?.addEventListener('change', (e) => up({ [k]: e.target.checked }, true));
    const nI = (id, k, mn, mx) => panel.querySelector('#' + id)?.addEventListener('change', (e) => { const v = Math.round(parseFloat(e.target.value)); if (Number.isFinite(v)) up({ [k]: cl(v, mn, mx) }, true); });
    ck('p362-cad', 'cadeado'); ck('p362-ex', 'exaustao'); nI('p362-al', 'aletas', 8, 60); nI('p362-ac', 'aletasCima', 4, 40); nI('p362-ab', 'aletasBaixo', 4, 40);
    panel.querySelector('#p362-pw')?.addEventListener('change', (e) => { const v = parseFloat(String(e.target.value).replace(',', '.')); if (Number.isFinite(v)) up({ porta: cl(v, 60, 120) / 100 }, true); });
    panel.querySelector('#p362-bas')?.addEventListener('change', (e) => { d.basculanteAberto362 = e.target.checked; salvar({ basculanteAberto362: e.target.checked }); try { const V = window.View3D, je = V && V._engine && ((V._engine.mapData.portas || []).find((p) => p.id === d.id)); if (je) je.basculanteAberto362 = e.target.checked; } catch (er) { /* ignora */ } });
  }

  /* ═════════════ JANELAS ═════════════ */
  const JT = {
    janela_veneziana_azul362: { label: 'Janela veneziana azul fixa — contornos de 3 cm, 58 cm de altura, partes configuráveis', color: '#bfe3ff', frameColor: '#1f63c6', material: 'fixa', preset: { largura: 2.4, altura: 0.58, alturaPeitoril: 2.0 } },
    janela_preta_pivotante362: { label: 'Janela de metal preta com vidro — folhas de 98,5 cm que giram no meio (eixo com saliência de 3,5 cm)', color: '#bfe3ff', frameColor: '#1d1e20', material: 'fixa', preset: { largura: 3.03, altura: 0.86, alturaPeitoril: 0.25 } },
  };
  function construirJanela(engine, el, mapData) {
    const JF = window.JanelasFolhas333, T = engine.THREE, wf = engine.mode === 'wireframe'; const { pos, baseY, esp, rotY } = JF.posBase(engine, el, mapData, 1);
    const W = Math.max(0.3, +el.largura || JT[el.tipo].preset.largura), H = Math.max(0.2, +el.altura || JT[el.tipo].preset.altura), cor = JF.corEsquadria(el), mat = JF.materialDe(T, wf, cor, 'aluminio');
    const matE = wf ? mat : new T.MeshStandardMaterial({ color: new T.Color(cor).multiplyScalar(0.8), roughness: 0.6, metalness: 0.2 });
    const raiz = new T.Group(); raiz.position.set(pos.x, baseY, pos.y); raiz.rotation.y = rotY; const F = JF.fabrica(engine, T, mat), d = Math.min(esp, 0.06), c = el.jan362 || {};
    if (el.tipo === 'janela_veneziana_azul362') {
      const b = 0.03, n = cl(Math.round(num(c.partes, 3)), 1, 8), wi = W - 2 * b, cw = (wi - (n - 1) * b) / n, hi = H - 2 * b, na = cl(Math.round(num(c.aletas, Math.round(hi / 0.05))), 3, 30), p = hi / na;
      F.anel(raiz, W, H, d, b, 0, H / 2, 0);
      for (let i = 1; i < n; i++) F.caixa(raiz, b, hi, d, -wi / 2 + i * (cw + b) - b / 2, H / 2, 0);
      if (window.Aletas366 && Aletas366.ativo(el)) {   /* [366ª] perfis de aleta com dobras (js/aletas-366.js) */
        for (let i = 0; i < n; i++) { const gp = new T.Group(); gp.position.x = -wi / 2 + i * (cw + b) + cw / 2; raiz.add(gp); Aletas366.montar(T, gp, el, mat, { w: cw, hl: hi, yBase: b, zc: 0, prof: d * 0.9, sinalFora: 1, base: { n: na, ang: 43 } }); }
      } else
      for (let i = 0; i < n; i++) { const xc = -wi / 2 + i * (cw + b) + cw / 2; for (let k = 0; k < na; k++) { const m = new T.Mesh(aleta(T, cw, d * 0.9, p, b + p * (k + 0.5), 0, { dobra: 0.008 }), k % 2 ? mat : matE); m.position.x = xc; raiz.add(m); } }
    } else {
      const b1 = 0.026, b2 = 0.032, dz = 0.012, wF = num(c.folha, 0.985), n = cl(Math.round(num(c.folhas, Math.max(1, Math.round((W - 0.06) / wF)))), 1, 6), mw = 0.03, wi = W - 2 * mw, fw = (wi - (n - 1) * mw * 0.6) / n, ang = cl(num(c.abertura, 0), 0, 80) * Math.PI / 180;
      F.anel(raiz, W, H, d, mw, 0, H / 2, 0); for (let i = 1; i < n; i++) F.caixa(raiz, mw * 0.6, H - 2 * mw, d, -wi / 2 + i * (fw + mw * 0.6) - mw * 0.3, H / 2, 0);
      const hf = H - 2 * mw - 0.004;
      for (let i = 0; i < n; i++) {
        const xc = -wi / 2 + i * (fw + mw * 0.6) + fw / 2, g = new T.Group(); g.position.set(xc, H / 2, 0); g.rotation.x = (i % 2 ? 1 : 1) * ang; raiz.add(g);
        F.anel(g, fw - 0.004, hf, 0.02, b1, 0, 0, dz); F.anel(g, fw - 0.004 - 2 * b1, hf - 2 * b1, 0.025, b2, 0, 0, -0.002);   /* contorno de fora (2,6 cm) mais para fora; o de dentro (3,2 cm) noutro plano */
        F.caixa(g, fw - 0.004 - 2 * (b1 + b2), 0.025, 0.02, 0, 0, -0.002);                                                   /* travessa do meio (2 vidros) */
        const vw = fw - 0.004 - 2 * (b1 + b2), vh = (hf - 2 * (b1 + b2) - 0.025) / 2; [-1, 1].forEach((k) => F.vidro(g, vw, vh, 0, k * (vh / 2 + 0.0125), -0.002));
        [-1, 1].forEach((k) => { F.caixa(raiz, 0.012, 0.035, 0.03, xc + k * (fw / 2 + 0.002), H / 2, 0, matE); });   /* saliência do eixo de giro (3,5 cm) */
      }
    }
    engine._group.add(raiz); raiz.userData.abertura331 = { kind: 'janela', id: el.id };
    JF.registrarPick(engine, el, raiz, W, H, baseY, pos); try { JF.desviarEntreFaces && JF.desviarEntreFaces(engine, el, mapData, [raiz]); } catch (e) { /* ignora */ }
    return raiz;
  }
  function painelJanela() {
    document.querySelectorAll('.map2d-props-panel[data-panel-type="janela"]').forEach((pn) => {
      if (!pn.isConnected) return; const ctx = pn.classList.contains('v3d-abertura-props') && window.View3D ? View3D : window.MapView; if (!ctx || !ctx._map) return;
      const j = (ctx._map.janelas || []).find((x) => x && String(x.id) === pn.dataset.entityId); if (!j) return; let box = pn.querySelector('.jan362'); if (!JT[j.tipo]) { if (box) box.remove(); return; }
      const c = j.jan362 || {}, assin = JSON.stringify([j.id, j.tipo, c]); if (box && box.dataset.assin === assin) return; if (box && box.contains(document.activeElement)) return; if (box) box.remove();
      box = document.createElement('div'); box.className = 'map-panel-section jan362'; box.dataset.assin = assin;
      const campo = (r, k, v, a) => '<label class="map-panel-field"><span>' + r + '</span><input type="number" data-j362="' + k + '" value="' + v + '"' + a + '></label>';
      box.innerHTML = '<div class="map-panel-section-title">🪟 ' + (j.tipo === 'janela_veneziana_azul362' ? 'Veneziana' : 'Folhas pivotantes') + '</div>' + (j.tipo === 'janela_veneziana_azul362'
        ? campo('Partes (separadas por 3 cm)', 'partes', num(c.partes, 3), ' min="1" max="8" step="1"') + campo('Aletas por parte', 'aletas', num(c.aletas, 10), ' min="3" max="30" step="1"')
        : campo('Folhas', 'folhas', num(c.folhas, 3), ' min="1" max="6" step="1"') + campo('Abertura (°, giro no meio)', 'abertura', num(c.abertura, 0), ' min="0" max="80" step="5"'));
      const ref = pn.querySelector('#janela-cor'), lr = ref && ref.closest('label'); if (lr && lr.parentNode) lr.parentNode.insertBefore(box, lr.nextSibling); else pn.appendChild(box);
      box.addEventListener('pointerdown', (e) => e.stopPropagation());
      box.addEventListener('change', (e) => { const k = e.target.dataset.j362; if (!k) return; const v = parseFloat(String(e.target.value).replace(',', '.')); if (!Number.isFinite(v)) return; const nv = Object.assign({}, j.jan362 || {}, { [k]: v });
        const copias = new Set([j]); [window.MapView && MapView._map, window.View3D && View3D._map, window.View3D && View3D._engine && View3D._engine.mapData].forEach((m) => { const x = m && (m.janelas || []).find((q) => q.id === j.id); if (x) copias.add(x); }); copias.forEach((x) => { x.jan362 = JSON.parse(JSON.stringify(nv)); });
        try { ctx._saveMap && ctx._saveMap('🪟 Janela'); } catch (er) { /* ignora */ } if (ctx === window.MapView) ctx._redrawDirty = true;
        try { const E = window.View3D && View3D._engine, je = E && ((E.mapData && E.mapData.janelas) || []).find((q) => q.id === j.id); if (je && E.rebuildAberturaIncremental) E.rebuildAberturaIncremental('janela', je, [je.parentWallId]); } catch (er) { /* ignora */ } });
    });
  }

  /* ═════════════ GRELHAS E VENEZIANAS FIXAS (catálogo) ═════════════ */
  function arredRet(T, w, h, r) { const s = new T.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; }
  /** [378ª] aleta de veneziana redonda: segue a circunferência (r) em vez de ser um retângulo saindo do aro; pts = [z, y] a partir do eixo, y0 = altura do eixo ao centro */
  function abaRedonda(T, pts, t, y0, r) {
    const P = [], q = (a, b, c, d) => P.push(...a, ...b, ...c, ...a, ...c, ...d), L = pts.map(([z, y]) => { const w = Math.sqrt(Math.max(1e-6, r * r - (y0 + y) * (y0 + y))); return { a: [-w, y, z], b: [w, y, z], c: [-w, y, z - t], d: [w, y, z - t] }; });
    for (let i = 0; i + 1 < L.length; i++) { const A = L[i], B = L[i + 1]; q(B.a, B.b, A.b, A.a); q(A.c, A.d, B.d, B.c); q(A.a, A.c, B.c, B.a); q(B.b, B.d, A.d, A.b); } const A = L[0], B = L[L.length - 1]; q(A.a, A.b, A.d, A.c); q(B.c, B.d, B.b, B.a);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.computeVertexNormals(); return g;
  }
  function autofechante(P, c, o) {
    const { K, T, W, H, D } = c, branco = K.plastico(c.cor || 0xeeeeea, 0.45), cinza = K.plastico(0xb8bcbf, 0.45), ct = o.contorno || 0.016, aberto = c.obj && c.obj.aletasAbertas362;
    /* moldura: contorno de 1,6 cm (cantos de fora arredondados, recorte de dentro reto) que entra 0,9 cm; 2º contorno extrudado por dentro */
    if (o.redonda) { P.torno([[W / 2 - ct, 0], [W / 2, 0], [W / 2, 0.003], [W / 2 - ct, 0.003], [W / 2 - ct, 0]], 0, H / 2, D / 2 - 0.003, branco, { rx: Math.PI / 2, seg: 40 });   /* [378ª] flange com 3 mm: era um anel sem espessura, invisível por trás */ P.cil(W / 2 - ct, W / 2 - ct, D, 0, H / 2, D / 2 - D / 2, branco, { rx: Math.PI / 2, aberto: true, seg: 40 }); }
    else { const sh = arredRet(T, W, H, 0.012), ho = new T.Path(); const wi = W - 2 * ct, hi = H - 2 * ct; ho.moveTo(-wi / 2, -hi / 2); ho.lineTo(-wi / 2, hi / 2); ho.lineTo(wi / 2, hi / 2); ho.lineTo(wi / 2, -hi / 2); ho.closePath(); sh.holes.push(ho); P.extrudar(sh, 0.009, 0, H / 2, D - 0.0045, branco, {});
      const sh2 = new T.Shape(); sh2.moveTo(-wi / 2, -hi / 2); sh2.lineTo(wi / 2, -hi / 2); sh2.lineTo(wi / 2, hi / 2); sh2.lineTo(-wi / 2, hi / 2); sh2.closePath(); const h2 = new T.Path(); const w3 = wi - 0.006, h3 = hi - 0.006; h2.moveTo(-w3 / 2, -h3 / 2); h2.lineTo(-w3 / 2, h3 / 2); h2.lineTo(w3 / 2, h3 / 2); h2.lineTo(w3 / 2, -h3 / 2); h2.closePath(); sh2.holes.push(h2); P.extrudar(sh2, D, 0, H / 2, D / 2, branco, {}); }
    /* aletas em arco (4), com pinos nas pontas; abertas quando o exaustor sopra */
    const n = o.aletas || 4, rI = W / 2 - ct - 0.0015, alt = o.redonda ? 2 * rI - 0.012 : H - 2 * ct, ca = alt / n, arco = 0.041;
    for (let i = 0; i < n; i++) { const yp = H / 2 + alt / 2 - ca * i - (o.redonda ? 0 : 0.002), la = o.redonda ? 2 * Math.sqrt(rI * rI - (yp - H / 2) * (yp - H / 2)) - 0.004 : o.la || (W - 2 * ct - 0.008);
      P.sub(0, yp, D - 0.008, { parte: 'aleta' + i, rx: aberto ? -1.0 : 0 }, (Q) => { const pts = []; for (let j = 0; j <= 6; j++) { const a = j / 6 * 0.9, R = arco / 0.9; pts.push([R * (1 - Math.cos(a)) * 0.6, -R * Math.sin(a)]); }   /* aleta em arco de 4,1 cm, presa em cima */
        const pe = pts.map((q) => [q[0] * Math.min(1, ca / arco), q[1] * Math.min(1, ca / arco)]); Q.add(o.redonda ? abaRedonda(T, pe, 0.0015, yp - H / 2, rI - 0.001) : faixa(T, pe, 0.0015, la), cinza, 0, 0, 0, {});
        [-1, 1].forEach((k) => Q.cil(0.001, 0.001, 0.0045, k * (la / 2 + 0.00225), 0, 0, branco, { rz: Math.PI / 2, seg: 6 })); });
      if (o.redonda) [-1, 1].forEach((k) => P.caixa(0.004, 0.005, D * 0.55, k * (la / 2 + 0.0035), yp, D * 0.72, branco, { semArred: true })); }   /* [378ª] mancais dos pinos: na redonda as aletas ficavam à frente do tubo, sem apoio */
  }
  function grelhaFixa(P, c, o) {
    const { K, T, W, H, D } = c, m = K.plastico(c.cor || 0xe4e4e0, 0.5), me = K.plastico(0xc4c4c0, 0.5), cl_ = o.lat, ct = o.topo, n = o.aletas;
    P.caixa(cl_, H, D, -W / 2 + cl_ / 2, H / 2, D / 2, m, { semArred: true }); P.caixa(cl_, H, D, W / 2 - cl_ / 2, H / 2, D / 2, m, { semArred: true }); P.caixa(W - 2 * cl_, ct, D, 0, ct / 2, D / 2, m, { semArred: true }); P.caixa(W - 2 * cl_, ct, D, 0, H - ct / 2, D / 2, m, { semArred: true });
    const hi = H - 2 * ct, p = hi / n; for (let i = 0; i < n; i++) P.caixa(W - 2 * cl_, 0.0015, Math.min(D * 1.6, p * 1.3), 0, ct + p * (i + 0.5), D / 2, i % 2 ? m : me, { rx: 0.6, semArred: true });   /* aletas planas inclinadas */
    P.caixa(W - 2 * cl_, hi, 0.001, 0, H / 2, 0.0005, K.plastico(0x111111, 0.9), { semArred: true });
    void T;
  }
  function venezianaFixa(P, c) {
    const { K, T, W, H, D } = c, s = (c.obj && c.obj.ven362) || {}, m = K.pintado(c.cor || 0x5f86b8), me = K.pintado(0x4f72a0), ct = num(s.contorno, 0.032), meio = num(s.haste, 0.032);
    P.caixa(ct, H, D, -W / 2 + ct / 2, H / 2, D / 2, m, { semArred: true }); P.caixa(ct, H, D, W / 2 - ct / 2, H / 2, D / 2, m, { semArred: true }); P.caixa(W - 2 * ct, ct, D, 0, ct / 2, D / 2, m, { semArred: true }); P.caixa(W - 2 * ct, ct, D, 0, H - ct / 2, D / 2, m, { semArred: true });
    if (meio > 0) P.caixa(meio, H - 2 * ct, D, 0, H / 2, D / 2, m, { semArred: true });
    const hi = H - 2 * ct, nBase = Math.round(num(s.aletas, 14)), fr = cl(num(s.zonaDensa, 0.4), 0, 1), ext = Math.round(num(s.extras, 1)), passo = hi / nBase, wl = meio > 0 ? (W - 2 * ct - meio) / 2 : W - 2 * ct, ys = [];
    for (let i = 0; i < nBase; i++) { const y = ct + passo * (i + 0.5); ys.push(y); if (y > ct + hi * (1 - fr) && i + 1 < nBase) for (let k = 1; k <= ext; k++) ys.push(y + passo * k / (ext + 1)); }   /* zona de cima: +1 aleta entre cada 2 */
    ys.forEach((y, i) => { const g = aleta(T, wl, D * 0.9, passo / (y > ct + hi * (1 - fr) ? ext + 1 : 1), y, 0, { dobra: 0.01, inc: 0.7 }); if (meio > 0) [-1, 1].forEach((k) => P.add(g.clone(), i % 2 ? m : me, k * (meio / 2 + wl / 2), 0, D / 2, {})); else P.add(g, i % 2 ? m : me, 0, 0, D / 2, {}); });
    P.caixa(W - 2 * ct, hi, 0.001, 0, H / 2, 0.0005, K.plastico(0x15181c, 0.9), { semArred: true });
  }
  function regObjetos() {
    const O = window.ObjDet; if (!O || !O.registrar) return false; if (O.REG.grelha362) return true;
    O.registrar('grelha362', { rotulo: 'Grelha / veneziana de ventilação (autofechante, fixa, metálica)', padrao: 'autofechante186', icone: '▤', modelos: {
      autofechante186: { rotulo: 'Grelha veneziana autofechante 18,6 × 18,6 × 1,5 cm — 4 aletas em arco', info: 'Contorno de 1,6 cm (cantos de fora arredondados) entrando 0,9 cm; aletas de 15,2 × 4,1 cm com pinos de 2,5 × Ø 2 mm', w: 0.186, d: 0.015, h: 0.186, y0: 2.2, build: (P, c) => autofechante(P, c, {}) },
      autofechante250: { rotulo: 'Grelha autofechante 25 × 25 cm — 5 aletas', w: 0.25, d: 0.02, h: 0.25, y0: 2.2, build: (P, c) => autofechante(P, c, { aletas: 5, contorno: 0.02 }) },
      autofechante_redonda100: { rotulo: 'Veneziana automática redonda Ø 10 cm (saída de exaustor) — 3 aletas', w: 0.13, d: 0.03, h: 0.13, y0: 2.2, build: (P, c) => autofechante(P, c, { redonda: true, aletas: 3, contorno: 0.015 }) },
      autofechante_redonda150: { rotulo: 'Veneziana automática redonda Ø 15 cm — 4 aletas', w: 0.18, d: 0.035, h: 0.18, y0: 2.2, build: (P, c) => autofechante(P, c, { redonda: true, aletas: 4, contorno: 0.015 }) },
      fixa503x615: { rotulo: 'Grelha veneziana fixa 50,3 × 61,5 × 0,9 cm — 15 aletas planas', info: 'Contorno de 4,3 cm nas laterais e 4,2 cm em cima e embaixo', w: 0.503, d: 0.009, h: 0.615, y0: 0.6, build: (P, c) => grelhaFixa(P, c, { lat: 0.043, topo: 0.042, aletas: 15 }) },
      fixa405x633: { rotulo: 'Grelha veneziana fixa 40,5 × 63,3 × 0,9 cm — 16 aletas planas', w: 0.405, d: 0.009, h: 0.633, y0: 0.6, build: (P, c) => grelhaFixa(P, c, { lat: 0.04, topo: 0.04, aletas: 16 }) },
      veneziana1653x1350: { rotulo: 'Veneziana metálica fixa de ventilação 165,3 × 135 cm — mais aletas em cima (configurável)', info: 'Contorno e haste do meio de 3,2 cm; para cada 2 aletas de baixo, +1 no meio na zona de cima', w: 1.653, d: 0.06, h: 1.35, y0: 0.4, build: venezianaFixa },
    }, painelExtra: (o) => {
      if (OD_modelo(o) === 'veneziana1653x1350') { const s = o.ven362 || {}; const li = (r, k, v, a) => '<label class="map-panel-field"><span>' + r + '</span><input type="number" data-v362="' + k + '" value="' + v + '"' + a + '></label>';
        return '<div class="map-panel-section v362"><div class="map-panel-section-title">▤ Aletas</div>' + li('Aletas (base)', 'aletas', num(s.aletas, 14), ' min="4" max="40" step="1"') + li('Zona de cima mais densa (% da altura)', 'zonaDensa', Math.round(num(s.zonaDensa, 0.4) * 100), ' min="0" max="100" step="5"') + li('Aletas a mais entre cada 2 (zona de cima)', 'extras', num(s.extras, 1), ' min="0" max="3" step="1"') + li('Haste do meio (cm, 0 = sem)', 'haste', +(num(s.haste, 0.032) * 100).toFixed(1), ' min="0" max="10" step="0.1"') + '</div>'; }
      if (/^autofechante/.test(OD_modelo(o))) return '<div class="map-panel-section v362"><label style="display:flex;gap:6px;font-size:12px"><input type="checkbox" data-v362b="aletasAbertas362"' + (o.aletasAbertas362 ? ' checked' : '') + '> Aletas abertas (exaustor soprando)</label></div>';
      return ''; },
    wireExtra: (panel, o, ctx, salvar) => { const box = panel.querySelector('.v362'); if (!box) return; box.addEventListener('change', (e) => { const k = e.target.dataset.v362, kb = e.target.dataset.v362b; if (kb) return salvar({ [kb]: e.target.checked }); if (!k) return; let v = parseFloat(String(e.target.value).replace(',', '.')); if (!Number.isFinite(v)) return; if (k === 'zonaDensa') v /= 100; if (k === 'haste') v /= 100; salvar({ ven362: Object.assign({}, o.ven362 || {}, { [k]: v }) }); }); } });
    return true;
  }
  const OD_modelo = (o) => { try { return window.ObjDet.modeloDe(o); } catch (e) { return o.modelo; } };

  /* ═════════════ vão marco–folha em TODAS as portas ═════════════ */
  function ajustarVao(engine, el, mapData) {
    const g = num(el.folgaMarco362, NaN); if (!Number.isFinite(g) || TIPOS[el.tipo]) return;
    const rt = engine._doorRuntime && engine._doorRuntime.get(el.id), f = rt && rt.leafMesh; if (!f || rt.folha2_265) return;
    const T = engine.THREE, pos = Mapping.resolveDoorWindowPos(mapData, el), parede = el.parentWallId ? (mapData.walls || []).find((w) => w.id === el.parentWallId) : null;
    const pisoY = ((parede ? parede.piso : el.piso) || 0) * (mapData.alturaPiso || 2.8), baseY = (+el.alturaPeitoril || 0) + pisoY + (+el.elevacaoBase || 0), rotY = window.objAnguloToRotY ? objAnguloToRotY(pos.angulo || 0) : -(pos.angulo || 0);
    const inv = new T.Matrix4().compose(new T.Vector3(pos.x, baseY, pos.y), new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), rotY), new T.Vector3(1, 1, 1)).invert(), M4 = new T.Matrix4();
    const folhaSet = new Set(); f.traverse((x) => folhaSet.add(x));
    const bbLocal = (m) => { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); return m.geometry.boundingBox.clone().applyMatrix4(M4.multiplyMatrices(inv, m.matrixWorld)); };
    f.updateWorldMatrix(true, true); const L = new T.Box3(); f.traverse((m) => { if (m.isMesh && m.geometry && !m.userData.mac334) L.union(bbLocal(m)); }); if (L.isEmpty()) return;
    let esq = -Infinity, dir = Infinity, topo = Infinity;
    (engine._group.children || []).filter((n) => n.userData && n.userData.abertura331 && n.userData.abertura331.id === el.id).forEach((n) => { n.updateWorldMatrix(true, true); n.traverse((m) => { if (!m.isMesh || !m.geometry || folhaSet.has(m) || m.userData.mac334) return; const b = bbLocal(m);
      if (b.max.y > L.min.y + 0.3 && b.min.y < L.max.y - 0.3) { if (b.max.x <= L.min.x + 0.03 && b.max.x > esq) esq = b.max.x; if (b.min.x >= L.max.x - 0.03 && b.min.x < dir) dir = b.min.x; }
      if (b.min.y >= L.max.y - 0.03 && b.max.x > L.min.x + 0.1 && b.min.x < L.max.x - 0.1 && b.min.y < topo) topo = b.min.y; }); });
    { const Wv = +el.largura || 0.9, Hv = +el.altura || 2.1; if (!Number.isFinite(esq)) esq = -Wv / 2; if (!Number.isFinite(dir)) dir = Wv / 2; if (!Number.isFinite(topo)) topo = Hv; }   /* sem marco: a borda do vão faz o papel do marco */
    if (f.isMesh) {   /* folha de malha única (portas genéricas): animada pelo centro — encolhe dos dois lados por igual */
      if (Number.isFinite(esq) && Number.isFinite(dir)) { const wN = dir - esq - 2 * g, wA = L.max.x - L.min.x; if (wN > 0.2 && Math.abs(wN - wA) > 0.0005) f.scale.x *= wN / wA; }
      try { Object.defineProperty(el, '_vao362', { enumerable: false, value: { esq: Number.isFinite(esq) ? +(L.min.x - esq).toFixed(4) : null, dir: Number.isFinite(dir) ? +(dir - L.max.x).toFixed(4) : null, topo: Number.isFinite(topo) ? +(topo - L.max.y).toFixed(4) : null }, writable: true, configurable: true }); } catch (e) { /* ignora */ }
      return; }
    const hsg = el.abertura === 'esquerda' ? -1 : 1;   /* lado da dobradiça: + (direita local) */
    const wNova = hsg > 0 ? (L.max.x - (Number.isFinite(esq) ? esq + g : L.min.x)) : ((Number.isFinite(dir) ? dir - g : L.max.x) - L.min.x), wAnt = L.max.x - L.min.x;
    if (wNova > 0.2 && Math.abs(wNova - wAnt) > 0.0005) f.scale.x *= wNova / wAnt;
    if (Number.isFinite(topo)) { const hNova = topo - g - L.min.y, hAnt = L.max.y - L.min.y; if (hNova > 0.5 && Math.abs(hNova - hAnt) > 0.0005) { f.scale.y *= hNova / hAnt; f.updateWorldMatrix(true, true); const L2 = new T.Box3(); f.traverse((m) => { if (m.isMesh && m.geometry && !m.userData.mac334) L2.union(bbLocal(m)); }); f.position.y += L.min.y - L2.min.y; } }
    try { Object.defineProperty(el, '_vao362', { enumerable: false, value: { esq: Number.isFinite(esq) ? +(L.min.x - esq).toFixed(4) : null, dir: Number.isFinite(dir) ? +(dir - L.max.x).toFixed(4) : null, topo: Number.isFinite(topo) ? +(topo - L.max.y).toFixed(4) : null }, writable: true, configurable: true }); } catch (e) { /* ignora */ }
  }
  function painelPorta() {
    document.querySelectorAll('.map2d-props-panel[data-panel-type="porta"]').forEach((pn) => {
      if (!pn.isConnected || pn.querySelector('.vao362')) return; const ctx = pn.classList.contains('v3d-abertura-props') && window.View3D ? View3D : window.MapView; if (!ctx || !ctx._map) return;
      const d = (ctx._map.portas || []).find((x) => x && String(x.id) === pn.dataset.entityId); if (!d) return;
      const ref = pn.querySelector('[data-k="folgaBaixo335"]'), sec = ref ? ref.closest('label') : null; const lab = document.createElement('label'); lab.className = 'map-panel-field vao362'; lab.title = 'Vão (folga) entre o marco e a folha, em milímetros. Vazio = o do modelo.';
      const s = (EA() && EA().cfgDe ? EA().cfgDe(d) : {}), pad = TIPOS[d.tipo] ? num(s.folga, 0.004) : null;
      lab.innerHTML = '<span>Vão entre o marco e a folha (mm)</span><input type="number" min="0" max="50" step="0.5" placeholder="' + (pad != null ? (pad * 1000).toFixed(1).replace('.', ',') : 'do modelo') + '" value="' + (d.folgaMarco362 != null && d.folgaMarco362 !== '' ? +(d.folgaMarco362 * 1000).toFixed(1) : '') + '">';
      if (sec && sec.parentNode) sec.parentNode.insertBefore(lab, sec.nextSibling); else { const alvo = pn.querySelector('.map-panel-section') || pn; alvo.appendChild(lab); }
      lab.addEventListener('pointerdown', (e) => e.stopPropagation());
      lab.querySelector('input').addEventListener('change', (e) => { const v = String(e.target.value).trim() === '' ? null : parseFloat(String(e.target.value).replace(',', '.')) / 1000; const copias = new Set([d]); [window.MapView && MapView._map, window.View3D && View3D._map, window.View3D && View3D._engine && View3D._engine.mapData].forEach((m) => { const x = m && (m.portas || []).find((q) => q.id === d.id); if (x) copias.add(x); });
        copias.forEach((x) => { if (v == null || !Number.isFinite(v)) delete x.folgaMarco362; else x.folgaMarco362 = cl(v, 0, 0.05); }); try { ctx._saveMap && ctx._saveMap('🚪 Vão marco–folha'); } catch (er) { /* ignora */ } if (ctx === window.MapView) ctx._redrawDirty = true;
        try { const E = window.View3D && View3D._engine, je = E && ((E.mapData && E.mapData.portas) || []).find((q) => q.id === d.id); if (je && E.rebuildAberturaIncremental) E.rebuildAberturaIncremental('porta', je, [je.parentWallId]); } catch (er) { /* ignora */ } });
    });
  }

  function instalar() {
    const A = EA(), D = window.DOOR_TYPES, WT = window.WINDOW_TYPES, E = window.Engine3D, JF = window.JanelasFolhas333; if (!A || !A.EXT || !A.HELP || !D || !WT || !E || !E.prototype || !E.prototype._buildDoorOrWindowMesh || !JF || !JF.registrarPick) return false; if (A._p362) return true; A._p362 = true;
    Object.keys(TIPOS).forEach((k) => { const t = TIPOS[k]; A.PORTAS[k] = { label: t.label, preset: t.preset, cor: t.cor, cfg: t.cfg }; if (!D[k]) D[k] = { label: t.label, color: '#' + t.cor.toString(16).padStart(6, '0'), material: 'metal', preset: t.preset }; A.EXT[k] = { montar: t.montar, dupla: !!t.dupla, painelHtml, ligarPainel }; });
    Object.keys(JT).forEach((k) => { if (!WT[k]) WT[k] = JT[k]; });
    const b0 = E.prototype._buildDoorOrWindowMesh;
    E.prototype._buildDoorOrWindowMesh = function (el, kind, mapData) {
      if (kind === 'janela' && el && JT[el.tipo] && mapData && !(this._moldeGeoAjustada && this._moldeGeoAjustada('janela', 1, 1, 1))) { const g = this._group, antes = g ? g.children.length : 0; try { construirJanela(this, el, mapData); try { this._applyGrupoOpacidadeDestaque && this._applyGrupoOpacidadeDestaque(el, antes, this.mode === 'wireframe'); } catch (e) { /* ignora */ } return; } catch (e) { console.warn('[Portas362] janela', e); } }
      const r = b0.apply(this, arguments);
      if (kind === 'porta' && el && mapData && el.folgaMarco362 != null) { try { ajustarVao(this, el, mapData); } catch (e) { console.warn('[Portas362] vão', e); } }
      return r;
    };
    const a0 = E.prototype._updateDoorAnimations; if (a0 && !E.prototype._basc362) { E.prototype._basc362 = true; E.prototype._updateDoorAnimations = function (dt) { const r = a0.call(this, dt); try { animarBasculantes(this, dt || 0.016); } catch (e) { /* ignora */ } return r; }; }
    try { const PL = window.PlantaPortas341; if (PL && PL.DETALHE354) Object.keys(TIPOS).forEach((k) => PL.DETALHE354.add(k)); } catch (e) { /* ignora */ }
    return true;
  }
  (function tentar(n) { if (!instalar() && n < 160) setTimeout(() => tentar(n + 1), 250); })(0);
  (function t2(n) { if (!regObjetos() && n < 160) setTimeout(() => t2(n + 1), 250); })(0);
  setInterval(() => { try { painelJanela(); painelPorta(); } catch (e) { /* ignora */ } }, 600);
  (function reg(n) { if (window.AoPainel332) AoPainel332(() => { painelJanela(); painelPorta(); }); else if (n < 80) setTimeout(() => reg(n + 1), 250); })(0);
  window.Portas362 = { TIPOS, JT, BASC, ajustarVao, aleta, faixa };
})();
