/* =====================================================================================================================
 * js/objetos/od-escadas-metal.js — [256ª] ESCADAS DE METAL: alumínio portátil, marinheiro (fixa na parede) e de incêndio (estilo EUA).
 *
 * Pedido (verbatim): "Deve haver o objeto escada de alumínio (aquela que se pode levar de um lugar para o outro). Deve haver a escada de
 * metal que se fixa na parede. Deve haver a escada de metal como aquelas que ficam nas laterais dos prédios nos EUA para saída de incêndio.
 * Pesquise sobre estes tipos de escada, formatos, medidas e implemente no nosso projeto."
 *
 * PESQUISA (resumo — detalhes e fontes em assets/pesquisas/pesquisa-256-…md)
 *  ▸ Escada de alumínio portátil (OSHA 1910.23 / 1926.1053; ANSI A14.2; fabricantes nacionais):
 *    • degraus a cada 25–36 cm (aqui 30 cm), largura livre ≥ 29 cm (11,5 in) entre os montantes;
 *    • escada de encosto/extensível apoiada na regra 4:1 (a base afasta 1/4 da altura de apoio → 75,5° com o chão) e passando ≥ 1 m
 *      (3 ft) acima do ponto de desembarque; extensível de 2 lanços com sobreposição mínima de ~1 m (3 ft até 36 ft);
 *    • escada de abrir (tesoura): degraus planos (8–9 cm), tampo de apoio no alto (não é degrau), abridores (spreaders) travando as duas
 *      pernas; escada plataforma: plataforma no alto com guarda-corpo (~90 cm).
 *  ▸ Escada marinheiro (NR-35 anexo III — escadas fixas verticais; NR-12 item 12.6; normas de concessionárias):
 *    • largura 40–60 cm entre montantes; degraus a cada 25–30 cm, Ø ≥ 19–25 mm, a 15–20 cm (mín.) da parede;
 *    • gaiola de proteção a partir de 2,0–3,0 m do piso (aqui 2,2 m), com aros e montantes verticais; sem gaiola, trava-quedas em trilho/
 *      cabo (linha de vida vertical);
 *    • lances de no máximo 6 m com plataformas de descanso quando a escada passa de ~10 m (lances desalinhados);
 *    • os montantes passam 1,10–1,20 m acima do topo (saída) e as fixações (mãos-francesas chumbadas) ficam a cada ≤ 2 m.
 *  ▸ Escada de incêndio externa ("fire escape", Nova York — Multiple Dwelling Law §53 e Building Code):
 *    • sacadas (balcões) de ≥ 3 ft (0,91 m) de profundidade em cada andar, piso em grade de barras chatas, guarda-corpo com corrimão
 *      superior e intermediário (os antigos têm balaústres verticais);
 *    • escadas entre as sacadas com inclinação ≤ 60°, degraus ≥ 6 in (15 cm) de piso e espelho ≤ 9 in (23 cm), alternando o sentido a cada
 *      andar; alçapão (abertura) de 21 × 28 in na sacada de cima por onde a escada passa;
 *    • sacada mais baixa a no máximo 16 ft (4,9 m) da calçada, com ESCADA DE DESCIDA (drop ladder, 15 in de largura) que fica recolhida
 *      e desliza até o chão; escada "pescoço de ganso" (gooseneck) da última sacada até a cobertura;
 *    • ferro/aço pintado (preto ou cinza escuro), mãos-francesas chumbadas na fachada.
 *
 * NO JOGO (Ver em 3D, andando)
 *  • Subir/descer: encostado numa escada, W/↑ sobe e S/↓ desce (Espaço solta). No alto, segurando W, a pessoa passa para a laje/cobertura
 *    (se houver piso lá) ou para a plataforma; de cima, S na borda começa a descer.
 *  • Escada de alumínio: mirando nela, E pega a escada (vai junto, deitada ao lado do corpo); E de novo apoia a escada à frente — a de encosto
 *    fica de frente para quem a colocou, encostada no que estiver adiante.
 *  • Escada de incêndio: as sacadas e as escadas entre elas são piso (Mapping.alturaDoPiso em vários níveis); o guarda-corpo segura quem
 *    está na sacada; mirando nela, E baixa/recolhe a escada de descida.
 * JavaScript global puro; sem dependências além do three.js do projeto; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const OD = window.ObjDet, TAU = Math.PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const num = (v, d) => (typeof v === 'number' && isFinite(v) && v > 0.001 ? v : d);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmt = (v, c) => (+v).toFixed(c == null ? 2 : c).replace('.', ',');
  const TH = Math.atan(1 / 4);   /* regra 4:1 → 14,04° com a vertical (75,96° com o chão; "75,5°" na prática) */

  /* ═══════════════════════════════════════════ peças utilitárias ═══════════════════════════════════════════ */
  /** Barra reta de a até b (caixa sx × comprimento × sz ou cilindro de raio sx quando cil). */
  function seg(P, a, b, sx, sz, mat, cil) {
    const T = P.T, A = new T.Vector3(a[0], a[1], a[2]), B = new T.Vector3(b[0], b[1], b[2]), d = B.clone().sub(A), L = d.length(); if (L < 1e-5) return;
    const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()), e = new T.Euler().setFromQuaternion(q, 'XYZ');
    const m = A.add(B).multiplyScalar(0.5), o = { rx: e.x, ry: e.y, rz: e.z, semArred: true };
    if (cil) P.cil(sx, sx, L, m.x, m.y, m.z, mat, Object.assign(o, { seg: cil === true ? 8 : cil })); else P.caixa(sx, L, sz, m.x, m.y, m.z, mat, o);
  }
  const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

  /* ═══════════════════════════════════════════ 1) ESCADA DE ALUMÍNIO ═══════════════════════════════════════════ */
  const alCfg = (o, m) => Object.assign({}, m.cfg, (o && o.escadaAl) || {});
  /** Geometria (medidas) da escada de alumínio conforme o modelo e as opções. */
  function geoAl(o, m) {
    const s = alCfg(o, m), forma = m.forma, nMin = forma === 'abrir' || forma === 'plataforma' ? 2 : 4;
    const n = Math.round(cl(+s.degraus || m.cfg.degraus, nMin, forma === 'extensivel' ? 20 : 16));
    if (forma === 'encosto' || forma === 'extensivel') {
      const Lb = 0.3 * n + 0.15, ext = forma === 'extensivel' ? cl(s.extensao != null ? +s.extensao : Lb - 1, 0, Lb - 1) : 0, L = Lb + ext, off = forma === 'extensivel' ? 0.075 : 0;
      const W = forma === 'extensivel' ? 0.58 : 0.5, H = L * Math.cos(TH) + off * Math.sin(TH) + 0.03, D = L * Math.sin(TH) + 0.2;
      return { forma, n, Lb, ext, L, off, W, D, H, xr: forma === 'extensivel' ? 0.24 : 0.205, zb: D / 2 - 0.09 };
    }
    const e = 0.27, plat = forma === 'plataforma', Ht = plat ? e * (n + 1) : e * (n + 1) - 0.03, zf = Ht * Math.tan(15 * Math.PI / 180);
    const zTras = plat ? 0.45 + Ht * Math.tan(5 * Math.PI / 180) : Ht * Math.tan(11 * Math.PI / 180), zs = -(zf - zTras) / 2;
    const xb = plat ? 0.3 : 0.27, xt = plat ? 0.27 : 0.2;
    return { forma, n, e, Ht, zf, zTras, zs, xb, xt, plat, W: 2 * xb + 0.08, D: zf + zTras + 0.1, H: Ht + (plat ? 0.95 : 0.04) };
  }
  /** Ponto da escada de encosto: s = distância ao longo do montante a partir do pé; desloc = afastamento perpendicular (lanço de cima). */
  const pAl = (G, x, s, desloc) => [x, s * Math.cos(TH) + (desloc || 0) * Math.sin(TH), G.zb - s * Math.sin(TH) + (desloc || 0) * Math.cos(TH)];
  function lanco(P, G, s0, comp, xr, desloc, mats) {
    const { alu, tampa } = mats;
    [-1, 1].forEach((sx) => {
      seg(P, pAl(G, sx * xr, s0, desloc), pAl(G, sx * xr, s0 + comp, desloc), 0.026, 0.075, alu);   /* montante (perfil C 76 × 26 mm) */
      seg(P, pAl(G, sx * xr, s0 + comp - 0.05, desloc), pAl(G, sx * xr, s0 + comp + 0.01, desloc), 0.034, 0.082, tampa);   /* ponteira */
    });
    for (let k = 1; k * 0.3 <= comp - 0.1; k++) {   /* degraus redondos estriados a cada 30 cm */
      const a = pAl(G, -xr, s0 + k * 0.3, desloc), b = pAl(G, xr, s0 + k * 0.3, desloc); seg(P, a, b, 0.016, 0, alu, 10);
      P.caixa(2 * xr - 0.02, 0.006, 0.03, 0, a[1] + 0.014, a[2], alu, { semArred: true });
    }
  }
  function buildAl(P, c) {
    const G = geoAl(c.obj, c.m), K = c.K, alu = K.pintado(0xc6cbd1)   /* alumínio anodizado fosco (o metal "puro" sem reflexo do ambiente fica escuro) */, borr = K.borracha(0x1f2124), tampa = K.plastico(c.cor != null ? c.cor : 0x2f343b), mats = { alu, borr, tampa };
    if (G.forma === 'encosto' || G.forma === 'extensivel') {
      lanco(P, G, 0, G.forma === 'extensivel' ? G.Lb : G.L, G.xr, 0, mats);
      [-1, 1].forEach((sx) => { const p = pAl(G, sx * G.xr, 0); P.caixa(0.07, 0.035, 0.13, p[0], 0.018, p[2], borr, { semArred: true }); P.caixa(0.012, 0.09, 0.08, p[0] + sx * 0.02, 0.06, p[2], alu, { semArred: true }); });   /* sapatas articuladas */
      if (G.forma === 'extensivel') {
        const s0 = G.ext, xr2 = G.xr - 0.035; lanco(P, G, s0, G.Lb, xr2, G.off, mats);
        [-1, 1].forEach((sx) => {
          const g1 = pAl(G, sx * G.xr, G.Lb - 0.25, G.off * 0.5); P.caixa(0.05, 0.1, 0.11, g1[0], g1[1], g1[2], tampa, { rx: -TH, semArred: true });   /* guias do lanço */
          const g2 = pAl(G, sx * xr2, s0 + 0.15, G.off * 0.5); P.caixa(0.05, 0.1, 0.11, g2[0], g2[1], g2[2], tampa, { rx: -TH, semArred: true });
          const tv = pAl(G, sx * (xr2 - 0.05), s0 + 0.62, G.off + 0.03); P.caixa(0.05, 0.07, 0.03, tv[0], tv[1], tv[2], K.pintado(0xd4a017), { rx: -TH, semArred: true });   /* trava (gancho) dos degraus */
          const ap = pAl(G, sx * xr2, s0 + G.Lb, G.off + 0.02); P.caixa(0.05, 0.05, 0.1, ap[0], ap[1], ap[2] - 0.02, borr, { semArred: true });   /* apoio de parede */
        });
        const pol = pAl(G, 0, G.Lb - 0.12, 0.01); P.cil(0.035, 0.035, 0.02, pol[0], pol[1], pol[2], alu, { rz: Math.PI / 2, seg: 14 });   /* roldana e corda */
        seg(P, pAl(G, 0.02, 0.4, 0.05), pol, 0.005, 0, K.plastico(0xe8c26e), 5); seg(P, pol, pAl(G, 0, s0 + 0.31, G.off), 0.005, 0, K.plastico(0xe8c26e), 5);
      } else [-1, 1].forEach((sx) => { const p = pAl(G, sx * G.xr, G.L); P.caixa(0.05, 0.05, 0.08, p[0], p[1] - 0.02, p[2] - 0.03, borr, { semArred: true }); });
      return;
    }
    /* de abrir / plataforma */
    const Z = (z) => z + G.zs, Ht = G.Ht, zTop = G.plat ? 0 : 0.05, xh = (f) => G.xb + (G.xt - G.xb) * f, zF = (f) => G.zf + (zTop - G.zf) * f;
    [-1, 1].forEach((sx) => {
      seg(P, [sx * G.xb, 0, Z(G.zf)], [sx * G.xt, Ht, Z(zTop)], 0.026, 0.07, alu);   /* montantes da frente */
      const tr0 = G.plat ? -0.45 : -0.06, trB = -G.zTras;
      seg(P, [sx * (G.xt - 0.005), Ht - 0.04, Z(tr0)], [sx * (G.xb - 0.03), 0, Z(trB)], 0.026, 0.05, alu);   /* pernas de trás */
      P.caixa(0.06, 0.03, 0.09, sx * G.xb, 0.015, Z(G.zf), borr, { semArred: true }); P.caixa(0.06, 0.03, 0.08, sx * (G.xb - 0.03), 0.015, Z(trB), borr, { semArred: true });
      const fA = 0.45, yA = Ht * fA, ftr = (y) => tr0 + (trB - tr0) * (1 - y / (Ht - 0.04));   /* abridores (spreaders) */
      const pa = [sx * (xh(fA) + 0.02), yA, Z(zF(fA) - 0.03)], pb = [sx * (G.xt + (G.xb - G.xt) * (1 - yA / Ht) - 0.01), yA, Z(ftr(yA) + 0.03)], pm = lerp3(pa, pb, 0.5);
      seg(P, pa, [pm[0], pm[1] - 0.03, pm[2]], 0.004, 0.022, alu); seg(P, [pm[0], pm[1] - 0.03, pm[2]], pb, 0.004, 0.022, alu);
    });
    for (const f of [0.28, 0.62]) { const y = (Ht - 0.04) * f, tr0 = G.plat ? -0.45 : -0.06, z = tr0 + (-G.zTras - tr0) * (1 - f), x = G.xt + (G.xb - 0.03 - G.xt) * (1 - f); seg(P, [-x, y, Z(z)], [x, y, Z(z)], 0.012, 0, alu, 8); }   /* travessas de trás */
    const nD = G.plat ? G.n : G.n;
    for (let i = 1; i <= nD; i++) {   /* degraus planos de 9 cm, antiderrapantes */
      const y = G.e * i, f = y / Ht; if (y > Ht - 0.12) break;
      P.caixa(2 * xh(f) - 0.03, 0.03, 0.09, 0, y, Z(zF(f) - 0.035), alu, { semArred: true });
      for (let r = -1; r <= 1; r++) P.caixa(2 * xh(f) - 0.05, 0.004, 0.006, 0, y + 0.017, Z(zF(f) - 0.035 + r * 0.025), K.metal(0x9ea3a9, 0.5), { semArred: true });
    }
    if (G.plat) {
      P.caixa(2 * G.xt + 0.04, 0.04, 0.47, 0, Ht - 0.02, Z(-0.225), alu, { semArred: true });   /* plataforma */
      for (let r = 0; r < 8; r++) P.caixa(2 * G.xt, 0.004, 0.008, 0, Ht + 0.001, Z(-0.03 - r * 0.055), K.metal(0x9ea3a9, 0.5), { semArred: true });
      [-1, 1].forEach((sx) => {   /* guarda-corpo */
        seg(P, [sx * G.xt, Ht, Z(0)], [sx * G.xt, Ht + 0.92, Z(0)], 0.016, 0, alu, 10); seg(P, [sx * G.xt, Ht, Z(-0.45)], [sx * G.xt, Ht + 0.92, Z(-0.45)], 0.016, 0, alu, 10);
        seg(P, [sx * G.xt, Ht + 0.92, Z(0.02)], [sx * G.xt, Ht + 0.92, Z(-0.45)], 0.016, 0, alu, 10); seg(P, [sx * G.xt, Ht + 0.46, Z(0)], [sx * G.xt, Ht + 0.46, Z(-0.45)], 0.013, 0, alu, 8);
        P.caixa(0.04, 0.12, 0.1, sx * G.xt, Ht + 0.92, Z(0.02), tampa, { semArred: true });
      });
      seg(P, [-G.xt, Ht + 0.92, Z(-0.45)], [G.xt, Ht + 0.92, Z(-0.45)], 0.016, 0, alu, 10); seg(P, [-G.xt, Ht + 0.46, Z(-0.45)], [G.xt, Ht + 0.46, Z(-0.45)], 0.013, 0, alu, 8);
    } else {
      P.caixa(2 * G.xt + 0.09, 0.07, 0.2, 0, Ht + 0.005, Z(-0.005), tampa, { r: 0.012 });   /* tampo (não é degrau) com bandeja de ferramentas */
      P.caixa(0.1, 0.012, 0.06, 0.06, Ht + 0.042, Z(-0.02), K.plastico(0x1b1e22), { semArred: true });
    }
  }
  /** Trilhos de escalada (no referencial do objeto): caminho do CORPO (pés) de a até b; saida = onde pisa ao passar do topo. */
  function trilhosAl(o, m) {
    const G = geoAl(o, m);
    if (G.forma === 'encosto' || G.forma === 'extensivel') {
      const sTopo = G.L - 0.9, b = pAl(G, 0, sTopo, G.ext > 0 ? G.off : 0), topo = pAl(G, 0, G.L, 0);
      return [{ a: [0, 0, G.zb + 0.34], b: [0, b[1], b[2] + 0.34], saida: [0, topo[1], topo[2] - 0.5], rotulo: 'Escada de alumínio' }];
    }
    const Z = (z) => z + G.zs, zTop = G.plat ? 0 : 0.05, zF = (f) => G.zf + (zTop - G.zf) * f, yTopo = G.plat ? G.Ht - G.e : G.e * G.n;
    return [{ a: [0, 0, Z(G.zf + 0.32)], b: [0, yTopo, Z(zF(yTopo / G.Ht) + 0.3)], saida: G.plat ? [0, G.Ht, Z(-0.22)] : null, rotulo: G.plat ? 'Escada plataforma' : 'Escada de abrir' }];
  }

  /* ═══════════════════════════════════════════ 2) ESCADA MARINHEIRO ═══════════════════════════════════════════ */
  const marCfg = (o, m) => Object.assign({}, m.cfg, (o && o.marinheiro) || {});
  function geoMar(o, m) {
    const s = marCfg(o, m), H = num(o && o.altura, m.h), ext = cl(s.saida != null ? +s.saida : 1.1, 0.9, 1.5), topo = Math.max(1.2, H - ext);
    const w = cl(s.largura != null ? +s.largura : 0.45, 0.4, 0.6), dist = cl(s.dist != null ? +s.dist : 0.2, 0.15, 0.3), Rg = 0.36;
    const gaiola = !!s.gaiola, yc = cl(s.inicioGaiola != null ? +s.inicioGaiola : 2.2, 2.0, 3.0), trava = !!s.travaQuedas && !gaiola;
    const descanso = !!s.descanso && topo > 9, nSec = descanso ? Math.ceil(topo / 6 - 1e-6) : 1, secs = [];
    for (let j = 0; j < nSec; j++) secs.push({ y0: topo * j / nSec, y1: topo * (j + 1) / nSec, xo: nSec > 1 ? (j % 2 ? 0.35 : -0.35) : 0, ultimo: j === nSec - 1 });
    const prof = Math.max(gaiola ? 0.02 + Rg + 0.04 : 0.08, descanso ? 0.8 : 0), D = dist + prof, W = nSec > 1 ? 0.7 + Math.max(w, gaiola ? 2 * Rg : w) + 0.2 : (gaiola ? 2 * Rg + 0.08 : w + 0.12);
    return { H, ext, topo, w, dist, Rg, gaiola, yc, trava, descanso, secs, D, W, zr: -D / 2 + dist };
  }
  function buildMar(P, c) {
    const G = geoMar(c.obj, c.m), K = c.K, cor = c.cor != null ? c.cor : (marCfg(c.obj, c.m).acabamento === 'galvanizado' ? null : 0xf2b705);
    const aco = cor == null ? K.pintado(0xa9b0b7) : K.pintado(cor), chumb = K.metal(0x6b7280, 0.5), zr = G.zr, zW = -G.D / 2;
    G.secs.forEach((S, j) => {
      const xo = S.xo, yTopoTrilho = S.y1 + G.ext;
      [-1, 1].forEach((sx) => {
        const x = xo + sx * G.w / 2;
        seg(P, [x, S.y0, zr], [x, S.y1 + (S.ultimo ? 0.2 : G.ext), zr], 0.0095, 0.05, aco);   /* montante em barra chata 2" × 3/8" */
        if (S.ultimo) P.tubo([[x, S.y1 + 0.1, zr], [x, yTopoTrilho, zr], [x, yTopoTrilho, zW - 0.35], [x, S.y1, zW - 0.35]], 0.02, aco, { seg: 8 });   /* saída "pescoço de ganso" sobre a platibanda */
        for (let y = S.y0 + 0.5; y < S.y1 + 0.4; y += Math.min(2, Math.max(1.2, (S.y1 - S.y0) / Math.ceil((S.y1 - S.y0) / 2)))) {   /* mãos-francesas a cada ≤ 2 m */
          seg(P, [x, y, zr - 0.025], [x, y, zW + 0.008], 0.0095, 0.05, aco); seg(P, [x, y - 0.18, zW + 0.01], [x, y - 0.005, zr - 0.03], 0.008, 0.03, aco);
          P.caixa(0.1, 0.16, 0.008, x, y - 0.06, zW + 0.004, chumb, { semArred: true });
          [-0.03, 0.03].forEach((dx) => P.cil(0.008, 0.008, 0.012, x + dx, y - 0.02, zW + 0.012, chumb, { rx: Math.PI / 2, seg: 6 }));
        }
      });
      for (let y = S.y0 + 0.3; y <= S.y1 + 1e-6; y += 0.3) seg(P, [xo - G.w / 2, y, zr], [xo + G.w / 2, y, zr], 0.011, 0, aco, 8);   /* degraus Ø 22 mm a cada 30 cm */
      if (G.gaiola) {
        const ya = j === 0 ? G.yc : S.y0 + 2.2, yb = yTopoTrilho - 0.05, zc = zr + 0.02, aros = []; for (let y = ya; y < yb + 1e-6; y += 1.0) aros.push(y); if (aros[aros.length - 1] < yb - 0.3) aros.push(yb);
        aros.forEach((y) => {
          P.toro(G.Rg, 0.009, xo, y, zc, aco, { arco: Math.PI, rx: Math.PI / 2, segT: 4, seg: 18 });
          [-1, 1].forEach((sx) => seg(P, [xo + sx * G.Rg, y, zc], [xo + sx * G.w / 2, y, zr], 0.01, 0, aco, 6));
        });
        for (let k = 1; k <= 5; k++) { const a = Math.PI * k / 6, x = xo + G.Rg * Math.cos(a), z = zc + G.Rg * Math.sin(a); P.caixa(0.04, yb - ya, 0.006, x, (ya + yb) / 2, z, aco, { ry: -a + Math.PI / 2, semArred: true }); }
      }
      if (G.trava) {   /* trava-quedas: trilho rígido no eixo dos degraus + carrinho */
        P.caixa(0.035, S.y1 + G.ext - 0.3 - S.y0, 0.025, xo, (S.y0 + S.y1 + G.ext - 0.3) / 2, zr + 0.025, K.metal(0xb8bec4, 0.35), { semArred: true });
        if (j === 0) { P.caixa(0.06, 0.13, 0.06, xo, 1.25, zr + 0.065, K.pintado(0xf97316), { r: 0.01 }); P.cil(0.012, 0.012, 0.05, xo, 1.25, zr + 0.11, K.metal(0x4b5563, 0.4), { rx: Math.PI / 2, seg: 8 }); }
      }
      if (!S.ultimo) {   /* plataforma de descanso (grade) com guarda-corpo, furo do lance de baixo */
        const y = S.y1, zf = zr + 0.75, x0 = -G.W / 2 + 0.05, x1 = G.W / 2 - 0.05, hx0 = xo - 0.33, hx1 = xo + 0.33, gr = K.metal(0x8b9096, 0.5);
        P.caixa(hx0 - x0, 0.035, zf - zW, (x0 + hx0) / 2, y - 0.018, (zf + zW) / 2, gr, { semArred: true });
        P.caixa(x1 - hx1, 0.035, zf - zW, (hx1 + x1) / 2, y - 0.018, (zf + zW) / 2, gr, { semArred: true });
        P.caixa(hx1 - hx0, 0.035, zf - (zr + 0.55), xo, y - 0.018, (zf + zr + 0.55) / 2, gr, { semArred: true });
        [[x0, zf, x1, zf], [x0, zW + 0.05, x0, zf], [x1, zW + 0.05, x1, zf]].forEach(([ax, az, bx, bz]) => {
          [1.1, 0.55].forEach((h) => seg(P, [ax, y + h, az], [bx, y + h, bz], 0.02, 0, aco, 8)); P.caixa(Math.abs(bx - ax) + 0.01, 0.15, Math.abs(bz - az) + 0.01, (ax + bx) / 2, y + 0.075, (az + bz) / 2, aco, { semArred: true });
        });
        [[x0, zf], [x1, zf], [x0, zW + 0.05], [x1, zW + 0.05]].forEach(([x, z]) => seg(P, [x, y, z], [x, y + 1.1, z], 0.022, 0, aco, 8));
        [x0 + 0.1, x1 - 0.1].forEach((x) => seg(P, [x, y - 0.6, zW + 0.01], [x, y - 0.03, zf - 0.05], 0.01, 0.05, aco));   /* mãos-francesas da plataforma */
      }
    });
  }
  function trilhosMar(o, m) {
    const G = geoMar(o, m), zr = G.zr, zW = -G.D / 2, out = [];
    G.secs.forEach((S, j) => {
      const prox = G.secs[j + 1];
      out.push({ a: [S.xo, S.y0, zr + 0.34], b: [S.xo, S.y1, zr + 0.34], saida: S.ultimo ? [S.xo, S.y1, zW - 0.65] : [prox.xo, S.y1, zr + 0.42], rotulo: 'Escada marinheiro' + (G.secs.length > 1 ? ' — lance ' + (j + 1) : '') });
    });
    return out;
  }
  function superficieMar(o, m, lx, lz, lim) {
    const G = geoMar(o, m); if (!G.descanso) return [];
    const out = [], zW = -G.D / 2, zf = G.zr + 0.75;
    G.secs.forEach((S) => { if (S.ultimo) return; const naFuro = Math.abs(lx - S.xo) < 0.33 && lz < G.zr + 0.55; if (Math.abs(lx) <= G.W / 2 - 0.05 && lz >= zW && lz <= zf && !naFuro) out.push(S.y1); });
    void lim; return out;
  }

  /* ═══════════════════════════════════════════ 3) ESCADA DE INCÊNDIO (EUA) ═══════════════════════════════════════════ */
  const incCfg = (o, m) => Object.assign({}, m.cfg, (o && o.incendio) || {});
  function geoInc(o, m) {
    const s = incCfg(o, m), n = Math.round(cl(+s.andares || 4, 1, 12))   /* [295ª] 1 sacada já basta */, pe = cl(+s.pe || 3.0, 2.6, 4.2), y1 = cl(+s.primeira || 4.0, 2.6, 4.88), W = Math.max(3.6, num(o && o.largura, m.w));
    const prof = cl(+s.profundidade || 1.0, 0.91, 1.4), D = prof + 0.1, ws = 0.56, zB1 = D / 2 - 0.05, zB0 = zB1 - ws, zP0 = -D / 2 + 0.1;
    const nR = Math.max(4, Math.round(pe / 0.21)), rise = pe / nR, td = cl((W - 1.0) / (nR - 1), 0.15, 0.24), run = td * (nR - 1), ys = []; for (let k = 0; k < n; k++) ys.push(y1 + k * pe);
    const voos = [], aloc = [];
    for (let k = 0; k < n - 1; k++) { const dir = k % 2 ? -1 : 1, xTop = dir * (W / 2 - 0.1), xBot = xTop - dir * run; voos.push({ k, dir, xTop, xBot, y0: ys[k], y1: ys[k + 1] }); aloc.push({ k: k + 1, x0: Math.min(xTop, xTop - dir * 0.78), x1: Math.max(xTop, xTop - dir * 0.78) }); }
    const xD = -(W / 2 - 0.1 - 0.39), descida = s.descida === 'baixada', Ld = y1 + 1.0, zD = (zB0 + zB1) / 2 + 0.12;
    const ybD = descida ? 0 : Math.max(1.8, y1 + pe - 0.25 - Ld);   /* base da escada de descida (recolhida: pendurada sob a 2ª sacada) */
    aloc.push({ k: 0, x0: xD - 0.39, x1: xD + 0.39 });
    const yTopo = ys[n - 1], telhado = s.telhado !== false, yTel = yTopo + cl(+s.ateTelhado || pe, 1.5, 5), dirU = n >= 2 ? voos[n - 2].dir : 1, xG = -dirU * (W / 2 - 0.55);
    /* [295ª] sustentação: 'predio' (mãos-francesas chumbadas na fachada) ou 'montantes' (pilares próprios: 2 nas quinas externas ou 2 no centro) */
    const fixacao = s.fixacao === 'montantes' ? 'montantes' : 'predio', montantes = s.montantes === 'centro' ? 'centro' : 'quinas', bP = 0.1;
    const postes = fixacao !== 'montantes' ? [] : montantes === 'centro' ? [{ x: 0, z: D / 2 + bP / 2 - 0.005 }, { x: 0, z: -D / 2 + bP / 2 + 0.002 }] : [{ x: -W / 2 - bP / 2 + 0.005, z: D / 2 + bP / 2 - 0.005 }, { x: W / 2 + bP / 2 - 0.005, z: D / 2 + bP / 2 - 0.005 }];
    return { n, pe, y1, W, D, prof, ws, zB0, zB1, zP0, nR, rise, td, run, ys, voos, aloc, xD, zD, Ld, ybD, descida, yTopo, telhado, yTel, xG, zG: -D / 2 + 0.18, H: (telhado ? yTel + 1.0 : yTopo + 1.1), fixacao, montantes, postes, bP, seta2D: !!s.seta2D };
  }
  function buildInc(P, c) {
    const G = geoInc(c.obj, c.m), K = c.K, cor = c.cor != null ? c.cor : 0x1f2226, ferro = K.pintado(cor), grade = K.metal(cor === 0x1f2226 ? 0x2b2f34 : cor, 0.55), chumb = K.metal(0x5b6169, 0.5);
    const W = G.W, D = G.D, zW = -D / 2;
    G.ys.forEach((y, k) => {
      const furos = G.aloc.filter((a) => a.k === k);
      /* quadro do piso: cantoneiras de borda */
      P.caixa(W, 0.06, 0.05, 0, y - 0.03, D / 2 - 0.025, ferro, { semArred: true }); P.caixa(W, 0.06, 0.05, 0, y - 0.03, G.zP0 + 0.025, ferro, { semArred: true });
      [-1, 1].forEach((sx) => P.caixa(0.05, 0.06, D - 0.1, sx * (W / 2 - 0.025), y - 0.03, (D / 2 + G.zP0) / 2, ferro, { semArred: true }));
      /* grade de barras chatas (ao longo de x), com o alçapão aberto */
      for (let z = G.zP0 + 0.06; z < D / 2 - 0.05; z += 0.045) {
        const naFaixa = z > G.zB0 - 0.01 && z < G.zB1 + 0.01; let x = -W / 2 + 0.05; const fim = W / 2 - 0.05;
        const cortes = naFaixa ? furos.map((f) => [f.x0, f.x1]).sort((a, b) => a[0] - b[0]) : [];
        cortes.forEach(([a, b]) => { if (a > x) P.caixa(a - x, 0.012, 0.03, (x + a) / 2, y - 0.006, z, grade, { semArred: true }); x = Math.max(x, b); });
        if (fim > x) P.caixa(fim - x, 0.012, 0.03, (x + fim) / 2, y - 0.006, z, grade, { semArred: true });
      }
      /* [295ª] barras de apoio da grade: dentro do alçapão elas cortavam a passagem de quem sobe ("uma haste de metal quase no meio da abertura") —
         ali a barra para na borda do alçapão */
      const noFuro = (x, folga) => furos.some((f) => x > f.x0 - (folga || 0) && x < f.x1 + (folga || 0));
      const zMeio = (D / 2 + G.zP0) / 2;
      for (let x = -W / 2 + 0.6; x < W / 2 - 0.3; x += 0.6) {
        if (!noFuro(x, 0.02)) P.caixa(0.008, 0.05, D - 0.15, x, y - 0.037, zMeio, ferro, { semArred: true });
        else { const zf = G.zB0 - 0.03, zi = G.zP0 + 0.005; P.caixa(0.008, 0.05, zf - zi, x, y - 0.037, (zi + zf) / 2, ferro, { semArred: true }); }
      }
      furos.forEach((f) => { [f.x0, f.x1].forEach((x) => P.caixa(0.03, 0.05, G.ws + 0.02, x, y - 0.025, (G.zB0 + G.zB1) / 2, ferro, { semArred: true })); P.caixa(f.x1 - f.x0, 0.05, 0.03, (f.x0 + f.x1) / 2, y - 0.025, G.zB0 - 0.015, ferro, { semArred: true }); });
      /* guarda-corpo: frente e laterais — corrimão a 1,07 m (42"), intermediário, rodapé e balaústres */
      const hG = 1.07, lados = [[-W / 2 + 0.01, D / 2 - 0.01, W / 2 - 0.01, D / 2 - 0.01], [-W / 2 + 0.01, G.zP0, -W / 2 + 0.01, D / 2 - 0.01], [W / 2 - 0.01, G.zP0, W / 2 - 0.01, D / 2 - 0.01]];
      lados.forEach(([ax, az, bx, bz]) => {
        const L = Math.hypot(bx - ax, bz - az), cx = (ax + bx) / 2, cz = (az + bz) / 2, alongX = Math.abs(bx - ax) > Math.abs(bz - az);
        [hG, 0.55, 0.1].forEach((h, i) => P.caixa(alongX ? L : (i ? 0.012 : 0.05), i ? 0.025 : 0.012, alongX ? (i ? 0.012 : 0.05) : L, cx, y + h, cz, ferro, { semArred: true }));
        const nB = Math.max(2, Math.round(L / 0.13)); for (let i = 1; i < nB; i++) { const t = i / nB; P.caixa(0.016, hG - 0.1, 0.016, ax + (bx - ax) * t, y + 0.1 + (hG - 0.1) / 2, az + (bz - az) * t, ferro, { semArred: true }); }
      });
      [[-W / 2 + 0.02, D / 2 - 0.02], [W / 2 - 0.02, D / 2 - 0.02], [-W / 2 + 0.02, G.zP0 + 0.02], [W / 2 - 0.02, G.zP0 + 0.02]].forEach(([x, z]) => P.caixa(0.04, hG, 0.04, x, y + hG / 2, z, ferro, { semArred: true }));
      /* mãos-francesas chumbadas na fachada — [295ª] só na fixação ao prédio; as das pontas ficam rente às bordas laterais e as do meio, onde
         passa a cabeça de quem vem pelo lance de baixo (ou pelo alçapão), vão só até o corredor junto à parede (antes cruzavam a passagem) */
      const vooAbaixo = G.voos.find((V) => V.k === k - 1), xsLivres = (x) => !noFuro(x, 0.12) && !(vooAbaixo && x > Math.min(vooAbaixo.xBot, vooAbaixo.xTop) - 0.1 && x < Math.max(vooAbaixo.xBot, vooAbaixo.xTop) + 0.1);
      if (G.fixacao === 'predio') {
        const nM = Math.max(2, Math.round(W / 1.5)); for (let i = 0; i <= nM; i++) {
          const x = i === 0 ? -W / 2 + 0.03 : i === nM ? W / 2 - 0.03 : -W / 2 + 0.15 + (W - 0.3) * i / nM, inteira = i === 0 || i === nM || xsLivres(x), zF = inteira ? D / 2 - 0.08 : G.zB0 - 0.03;
          seg(P, [x, y - (inteira ? 0.75 : 0.45), zW + 0.01], [x, y - 0.06, zF], 0.012, 0.05, ferro);
          P.caixa(0.012, 0.05, zF + 0.04 - zW, x, y - 0.085, (zW + zF + 0.04) / 2, ferro, { semArred: true }); P.caixa(0.12, 0.2, 0.01, x, y - (inteira ? 0.68 : 0.4), zW + 0.005, chumb, { semArred: true });
        }
      } else {
        /* montantes próprios: chapas de ancoragem leves na fachada (só travamento) e, no centro, a travessa sob a sacada ligando os dois montantes */
        [-W / 2 + 0.15, W / 2 - 0.15].forEach((x) => P.caixa(0.12, 0.12, 0.01, x, y - 0.06, zW + 0.005, chumb, { semArred: true }));
        if (G.montantes === 'centro') P.caixa(0.05, 0.06, D + 0.02, 0, y - 0.03, (D / 2 + zW) / 2 + 0.01, ferro, { semArred: true });
      }
    });
    /* escadas entre as sacadas: banzos (perfil U), degraus em chapa perfurada, corrimãos dos dois lados */
    G.voos.forEach((V) => {
      const zs = [G.zB0 + 0.02, G.zB1 - 0.02];
      zs.forEach((z, iz) => {
        seg(P, [V.xBot - V.dir * 0.08, V.y0 - 0.02, z], [V.xTop, V.y1 - 0.06, z], 0.025, 0.2, ferro); seg(P, [V.xBot, V.y0, z], [V.xBot, V.y0 + 0.9, z], 0.02, 0, ferro, 8);
        if (iz) { seg(P, [V.xBot, V.y0 + 0.9, z], [V.xTop - V.dir * 0.05, V.y1 + 0.9, z], 0.02, 0, ferro, 8); return; }
        /* [295ª] corrimão do lado da parede: antes subia até 0,90 m acima da sacada de cima e atravessava a saída do alçapão (por onde se pisa
           na sacada). Agora termina embaixo do piso de cima, antes do alçapão, com um montante de arremate */
        const uF = cl(1 - 1.0 / G.pe, 0.3, 0.95), xF = V.xBot + V.dir * G.run * uF, yF = V.y0 + G.pe * uF;
        seg(P, [V.xBot, V.y0 + 0.9, z], [xF, yF + 0.9, z], 0.02, 0, ferro, 8); seg(P, [xF, yF, z], [xF, yF + 0.9, z], 0.02, 0, ferro, 8);
      });
      for (let i = 1; i < G.nR; i++) { const x = V.xBot + V.dir * (i - 0.5) * G.td, y = V.y0 + i * G.rise; P.caixa(G.td + 0.02, 0.025, G.ws - 0.05, x, y - 0.012, (G.zB0 + G.zB1) / 2, grade, { semArred: true }); }
    });
    /* [295ª] montantes próprios (sem mãos-francesas): tubo quadrado 10 × 10 cm do chão até o guarda-corpo da última sacada, com placa de base */
    G.postes.forEach((pp) => {
      const hP = G.yTopo + 1.07; P.caixa(G.bP, hP, G.bP, pp.x, hP / 2, pp.z, ferro, { semArred: true }); P.caixa(G.bP + 0.16, 0.02, G.bP + 0.16, pp.x, 0.01, pp.z, chumb, { semArred: true });
      G.ys.forEach((y) => P.caixa(G.bP + 0.04, 0.12, G.bP + 0.04, pp.x, y - 0.06, pp.z, ferro, { semArred: true }));   /* consoles de ligação com cada sacada */
    });
    /* escada de descida (drop ladder, 15") — recolhida ou baixada até a calçada, com as guias na sacada */
    /* [297ª] "Sobre a escada de incêndio estilo EUA, ao baixar a escada, deve ter uma animação. Atualmente, pula direto para as posições finais
       ou a animação está muito rápida." — a escada de descida agora é uma parte MÓVEL: sempre montada na posição recolhida e deslizando pelas
       guias até a calçada (curso = altura da recolhida), em ~3,2 s com partida e chegada suaves (como a escada contrapesada descendo pelas guias).
       O estado continua em obj.incendio.descida (painel, trilho de subida); a fração em curso fica em ObjDet.K_VIVO, então a reconstrução que a
       troca de estado provoca continua o movimento em vez de pular para o fim. */
    const ybRec = Math.max(1.8, G.y1 + G.pe - 0.25 - G.Ld);
    [-1, 1].forEach((sx) => { P.caixa(0.05, 0.4, 0.09, G.xD + sx * 0.22, G.y1 + 0.3, G.zD, ferro, { semArred: true }); [0.14, 0.46].forEach((y) => P.caixa(0.04, 0.04, 0.22, G.xD + sx * 0.22, G.y1 + y, G.zD - 0.1, ferro, { semArred: true })); });   /* guias, presas à sacada ([378ª] os suportes faltavam: escada e guias pairavam a 13 cm dela) */
    P.sub(0, ybRec, 0, { parte: 'escada de descida', movel: { chave: 'descida297', tipo: 'deslizar', curso: [0, -ybRec, 0], dur: 3.2, suave: true, legado: G.descida, semInteracao: true } }, (Q) => {
      [-1, 1].forEach((sx) => seg(Q, [G.xD + sx * 0.19, 0, G.zD], [G.xD + sx * 0.19, G.Ld, G.zD], 0.012, 0.06, ferro));
      for (let y = 0.3; y < G.Ld - 0.05; y += 0.3) seg(Q, [G.xD - 0.19, y, G.zD], [G.xD + 0.19, y, G.zD], 0.011, 0, ferro, 8);
      Q.caixa(0.5, 0.02, 0.1, G.xD, 0.01, G.zD, ferro, { semArred: true });   /* sapata que pousa na calçada */
      [-1, 1].forEach((sx) => Q.caixa(0.03, 0.06, 0.05, G.xD + sx * 0.2, G.Ld - 0.05, G.zD, ferro, { semArred: true }));   /* batentes do topo (param na guia) */
    });
    /* pescoço de ganso até a cobertura */
    if (G.telhado) {
      const zg = G.zG, y0 = G.yTopo, y1 = G.yTel;
      [-1, 1].forEach((sx) => { const x = G.xG + sx * 0.2; P.tubo([[x, y0, zg], [x, y1 + 0.95, zg], [x, y1 + 0.95, zW - 0.45], [x, y1, zW - 0.45]], 0.019, ferro, { seg: 8 }); for (let y = y0 + 1.2; y < y1; y += 1.5) seg(P, [x, y, zg - 0.01], [x, y, zW + 0.005], 0.01, 0.04, ferro); });
      for (let y = y0 + 0.3; y < y1 + 0.01; y += 0.3) seg(P, [G.xG - 0.2, y, zg], [G.xG + 0.2, y, zg], 0.011, 0, ferro, 8);
    }
  }
  function trilhosInc(o, m) {
    const G = geoInc(o, m), out = [];
    out.push({ a: [G.xD, G.ybD, G.zD - 0.33], b: [G.xD, G.y1, G.zD - 0.33], saida: [G.xD, G.y1, -G.D / 2 + 0.38], rotulo: 'Escada de descida' + (G.descida ? '' : ' (recolhida — E baixa)') });
    if (G.telhado) out.push({ a: [G.xG, G.yTopo, G.zG + 0.34], b: [G.xG, G.yTel, G.zG + 0.34], saida: [G.xG, G.yTel, -G.D / 2 - 0.7], rotulo: 'Escada para a cobertura (pescoço de ganso)' });
    return out;
  }
  /** Alturas de piso (locais) sob (lx, lz): sacadas (sem os alçapões) e o plano de cada lance de escada. */
  function superficieInc(o, m, lx, lz) {
    const G = geoInc(o, m), out = [];
    if (Math.abs(lx) <= G.W / 2 && lz >= G.zP0 - 0.02 && lz <= G.D / 2) G.ys.forEach((y, k) => { const naFaixa = lz > G.zB0 && lz < G.zB1, furo = naFaixa && G.aloc.some((a) => a.k === k && lx > a.x0 && lx < a.x1); if (!furo) out.push(y); });
    if (lz > G.zB0 - 0.02 && lz < G.zB1 + 0.02) G.voos.forEach((V) => { const u = V.dir * (lx - V.xBot); if (u >= -0.05 && u <= G.run + 0.02) out.push(V.y0 + cl(u / G.run, 0, 1) * G.pe); });
    return out;
  }

  /* ═══════════════════════════════════════════ registro dos modelos ═══════════════════════════════════════════ */
  const MOD_AL = {
    encosto: { forma: 'encosto', cfg: { degraus: 10 }, rotulo: 'Escada de encosto (simples) — 10 degraus, 3,15 m' },
    encosto_7: { forma: 'encosto', cfg: { degraus: 7 }, rotulo: 'Escada de encosto (simples) — 7 degraus, 2,25 m' },
    extensivel: { forma: 'extensivel', cfg: { degraus: 12 }, rotulo: 'Escada extensível (2 lanços) — 2 × 12 degraus, até 6,5 m' },
    abrir: { forma: 'abrir', cfg: { degraus: 6 }, rotulo: 'Escada de abrir (tesoura) — 6 degraus, 1,86 m' },
    abrir_4: { forma: 'abrir', cfg: { degraus: 4 }, rotulo: 'Escada de abrir (tesoura) — 4 degraus, 1,32 m' },
    plataforma: { forma: 'plataforma', cfg: { degraus: 4 }, rotulo: 'Escada plataforma com guarda-corpo — 4 degraus, plataforma a 1,35 m' },
  };
  const MOD_MAR = {
    simples: { cfg: { gaiola: false }, h: 4.1, rotulo: 'Sem gaiola — 3,0 m até o topo (+1,1 m de saída)' },
    gaiola: { cfg: { gaiola: true }, h: 7.1, rotulo: 'Com gaiola de proteção — 6,0 m até o topo' },
    trava_quedas: { cfg: { gaiola: false, travaQuedas: true }, h: 9.1, rotulo: 'Com trava-quedas em trilho (sem gaiola) — 8,0 m' },
    alta: { cfg: { gaiola: true, descanso: true }, h: 16.1, rotulo: 'Alta, com gaiola e plataformas de descanso — 15 m (lances ≤ 6 m)' },
    galvanizada: { cfg: { gaiola: true, acabamento: 'galvanizado' }, h: 5.1, rotulo: 'Galvanizada com gaiola — 4,0 m' },
  };
  const MOD_INC = {
    ny4: { w: 4.5, cfg: { andares: 4, pe: 3.0, primeira: 4.0 }, rotulo: 'Estilo Nova York — 4 sacadas, escada de descida e acesso à cobertura' },
    ny3: { w: 4.2, cfg: { andares: 3, pe: 3.0, primeira: 4.0 }, rotulo: 'Estilo Nova York — 3 sacadas' },
    ny6: { w: 4.5, cfg: { andares: 6, pe: 3.0, primeira: 4.2 }, rotulo: 'Estilo Nova York — 6 sacadas (prédio de 7 andares)' },
    curta: { w: 3.8, cfg: { andares: 2, pe: 3.0, primeira: 3.6, telhado: false }, rotulo: 'Curta — 2 sacadas, sem acesso à cobertura' },
  };
  function modelos(MOD, geo, build, base) {
    const out = {};
    Object.keys(MOD).forEach((k) => {
      const m = Object.assign({}, base || {}, MOD[k]);
      const G = geo({}, m), r3 = (v) => +(+v).toFixed(3); m.w = r3(G.W); m.d = r3(G.D); m.h = r3(m.h || G.H); m.build = build;
      m.medidasPara = (o) => { const g = geo(o, m); return { w: r3(g.W), d: r3(g.D), h: geo === geoMar ? num(o && o.altura, m.h) : r3(g.H) }; };
      m.rotulo = MOD[k].rotulo; out[k] = m;
    });
    return out;
  }
  const MODELOS = {
    'escada-aluminio': modelos(MOD_AL, geoAl, buildAl),
    'escada-marinheiro': modelos(MOD_MAR, geoMar, buildMar),
    'escada-incendio': modelos(MOD_INC, geoInc, buildInc),
  };
  const GEO = { 'escada-aluminio': geoAl, 'escada-marinheiro': geoMar, 'escada-incendio': geoInc };
  const TRILHOS = { 'escada-aluminio': trilhosAl, 'escada-marinheiro': trilhosMar, 'escada-incendio': trilhosInc };
  const SUP = { 'escada-aluminio': (o, m, lx, lz) => { const G = geoAl(o, m); return G.plat && Math.abs(lx) <= G.xt + 0.02 && lz <= G.zs + 0.01 && lz >= G.zs - 0.46 ? [G.Ht] : []; }, 'escada-marinheiro': superficieMar, 'escada-incendio': superficieInc };
  const modeloDe = (o) => { const M = MODELOS[o.tipo]; return M[o.modelo] || M[Object.keys(M)[0]]; };

  /* ═══════════════════════════════════════════ entidades no 3D (subir, carregar) ═══════════════════════════════════════════ */
  const ENT = new Map();   /* id → { obj, g, eng, trilhos } */
  function depois(g, c) {
    if (c.wf || c.engine._estudio3d) return;
    let trilhos = []; try { trilhos = TRILHOS[c.obj.tipo](c.obj, c.m); } catch (e) { trilhos = []; }
    ENT.set(c.obj.id, { obj: c.obj, g, eng: c.engine, trilhos });
    if (_carga && _carga.id === c.obj.id) _carga.g = g;
  }
  const vivo = (e) => e && e.g && e.g.parent;
  let _soltar = false;   /* [378ª] "Além de como sair dele": um toque rápido no Espaço caía entre dois quadros (3D lento) e a escada não soltava; agora o toque fica guardado até o quadro seguinte */
  window.addEventListener('keydown', (e) => { if (e.code === 'Space' && _esc && !e.repeat) _soltar = true; }, true);
  let _esc = null, _carga = null, _leg = null, _legAte = 0, _lim = null;
  function aviso(txt, ms) {
    if (!_leg) { _leg = document.createElement('div'); _leg.id = 'od-escada-legenda'; _leg.style.cssText = 'position:fixed;left:50%;bottom:120px;transform:translateX(-50%);z-index:9000;background:rgba(15,23,42,.86);color:#fde68a;font:13px system-ui,Arial;padding:6px 12px;border-radius:8px;pointer-events:none;display:none'; document.body.appendChild(_leg); }
    _leg.textContent = txt; _leg.style.display = 'block'; _legAte = performance.now() + (ms || 2600);
  }
  const tecla = (v, ...cs) => !!(v && v._keys && cs.some((k) => v._keys[k]));
  let _T = null; const V3 = () => (_T || (_T = { a: null }), _T);
  function localDe(e, x, y, z) { const T = e.eng.THREE, v = V3().a || (V3().a = new T.Vector3()); e.g.updateMatrixWorld(true); return e.g.worldToLocal(v.set(x, y, z)); }
  function mundoDe(e, p) { const T = e.eng.THREE; e.g.updateMatrixWorld(true); return e.g.localToWorld(new T.Vector3(p[0], p[1], p[2])); }
  function pisoEm(view, x, z, lim) { try { return window.Mapping && view._map ? Mapping.alturaDoPiso(view._map, x, z, { limite: lim }) : 0; } catch (er) { return 0; } }

  function escalada(dt, view) {
    const cam = view && view._camera; if (!cam || view._carroControlado || view._gravityEnabled === false || _carga) { _esc = null; return; }
    const eye = view.EYE_HEIGHT || 1.65, sobe = tecla(view, 'KeyW', 'ArrowUp'), desce = tecla(view, 'KeyS', 'ArrowDown');
    if (_esc && !vivo(_esc.e)) _esc = null;
    if (!_esc) {
      if (!sobe && !desce) return;
      for (const e of ENT.values()) {
        if (!vivo(e) || !e.trilhos.length) continue;
        const dx = cam.x - e.g.position.x, dz = cam.z - e.g.position.z; if (dx * dx + dz * dz > 40 * 40) continue;
        const l = localDe(e, cam.x, cam.y - eye, cam.z), pes = l.y;
        for (const r of e.trilhos) {
          const h = r.b[1] - r.a[1]; if (h < 0.2) continue;
          if (sobe && pes > r.a[1] - 0.45 && pes < r.b[1] - 0.25) { const t = cl((pes - r.a[1]) / h, 0, 1), p = lerp3(r.a, r.b, t); if (Math.hypot(l.x - p[0], l.z - p[2]) < (r.alcance || 0.6)) { _soltar = false; _esc = { e, r, t };   /* [316ª] r.alcance: trilho dentro de uma estrutura (mastro da grua) — começa a subir encostado nela */ aviso('🪜 ' + r.rotulo + ' — W sobe · S desce · Espaço solta'); break; } }
          if (desce && Math.abs(pes - r.b[1]) < 0.5) { const q = r.saida || r.b; if (Math.hypot(l.x - r.b[0], l.z - r.b[2]) < 0.7 || Math.hypot(l.x - q[0], l.z - q[2]) < 0.7) { _soltar = false; _esc = { e, r, t: 1 }; aviso('🪜 Descendo: ' + r.rotulo + ' — S desce · W sobe · Espaço solta'); break; } }
        }
        if (_esc) break;
      }
      if (!_esc) return;
    }
    const E = _esc, r = E.r, len = Math.max(0.3, Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1], r.b[2] - r.a[2]));
    if (tecla(view, 'Space') || _soltar) { _soltar = false; _esc = null; return; }
    E.t = cl(E.t + ((sobe ? 1.15 : 0) - (desce ? 1.15 : 0)) * dt / len, 0, 1);
    if (E.t >= 1 - 1e-4 && sobe && r.saida) {
      const s = mundoDe(E.e, r.saida), y = pisoEm(view, s.x, s.z, s.y + 0.35);
      if (y > s.y - 0.6) { cam.x = s.x; cam.z = s.z; cam.y = y + eye; if (view._vel) view._vel.y = 0; view._grounded = true; _esc = null; aviso('Você saiu da escada.', 1400); return; }
      if (!E.semSaida) { E.semSaida = true; aviso('🪜 Topo da escada — não há piso para passar (laje/cobertura). S desce · Espaço solta'); }
    }
    if (E.t <= 1e-4 && desce) { _esc = null; return; }
    const p = mundoDe(E.e, lerp3(r.a, r.b, E.t)); E.pes = p.y; E.px = p.x; E.pz = p.z;
    cam.x = p.x; cam.z = p.z; cam.y = p.y + eye; if (view._vel) { view._vel.y = 0; if (view._vel.x != null) view._vel.x = 0; if (view._vel.z != null) view._vel.z = 0; } view._grounded = true;
  }

  /* ─────────── carregar a escada de alumínio ─────────── */
  function pegar(view, obj) {
    const e = ENT.get(obj.id); if (!vivo(e) || _esc) return false;
    _carga = { id: obj.id, obj, g: e.g, eng: e.eng }; aviso('🖐️ Levando a escada — E apoia a escada à frente', 3200); return true;
  }
  function carregar(view) {
    const C = _carga, cam = view && view._camera; if (!C || !cam) return;
    if (!vivo(C)) { const e = ENT.get(C.id); if (vivo(e)) C.g = e.g; else return; }
    const yaw = cam.yaw || 0, fx = -Math.sin(yaw), fz = Math.cos(yaw), rx = -fz, rz = fx, eye = view.EYE_HEIGHT || 1.65, G = GEO['escada-aluminio'](C.obj, modeloDe(C.obj));
    const g = C.g, T = C.eng.THREE, lean = G.forma === 'encosto' || G.forma === 'extensivel';
    g.rotation.set(Math.PI / 2 + (lean ? TH : 0), -yaw, 0, 'YXZ');   /* deitada: o eixo da escada aponta para a frente */
    const meio = lean ? new T.Vector3(0, G.L / 2 * Math.cos(TH), G.zb - G.L / 2 * Math.sin(TH)) : new T.Vector3(0, G.Ht / 2, 0);
    meio.applyEuler(g.rotation);   /* centro da escada na mão, ao lado do corpo */
    g.position.set(cam.x + rx * 0.42 - meio.x, cam.y - eye + 0.8 - meio.y, cam.z + rz * 0.42 - meio.z);
    g.traverse((m) => { const pk = m.userData && m.userData.pick; if (pk && pk.pos) { pk.pos.x = g.position.x; pk.pos.z = g.position.z; } });
  }
  function soltar(view) {
    const C = _carga, cam = view && view._camera; if (!C || !cam) return; _carga = null;
    const yaw = cam.yaw || 0, fx = -Math.sin(yaw), fz = Math.cos(yaw), eye = view.EYE_HEIGHT || 1.65, G = geoAl(C.obj, modeloDe(C.obj));
    const dist = 0.55 + G.D / 2, x = cam.x + fx * dist, z = cam.z + fz * dist, feet = cam.y - eye, y = pisoEm(view, x, z, feet + 0.6);
    const angulo = +(yaw - Math.PI).toFixed(5), el = Math.max(0, +y.toFixed(3));
    if (window.InfraTipos && InfraTipos.paraTodos) { InfraTipos.paraTodos(C.id, (o) => { o.x = +x.toFixed(3); o.y = +z.toFixed(3); o.angulo = angulo; o.elevacao = el; }); InfraTipos.refazer(C.id); InfraTipos.salvar(); }
    else { C.obj.x = x; C.obj.y = z; C.obj.angulo = angulo; C.obj.elevacao = el; }
    aviso('🪜 Escada apoiada.', 1400);
  }
  document.addEventListener('keydown', (ev) => {
    if (!_carga || ev.code !== 'KeyE' || ev.repeat) return; const V = window.View3D; if (!V || !V._camera) return;
    const t = ev.target; if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
    ev.preventDefault(); ev.stopImmediatePropagation(); soltar(V);
  }, true);

  function quadro(dt, view) {
    if (_leg && _legAte && performance.now() > _legAte) { _leg.style.display = 'none'; _legAte = 0; }
    if (!ENT.size) return;
    try { if (_carga) carregar(view); escalada(dt, view); } catch (e) { console.warn('[escadas]', e); _esc = null; }
  }

  /* ─────────── piso em vários níveis, piso da escalada e guarda-corpo da escada de incêndio ─────────── */
  function ganchos() {
    const M = window.Mapping;
    if (M && M.alturaDoPiso && !M._odEscadasMetal) {
      M._odEscadasMetal = true; const orig = M.alturaDoPiso;
      M.alturaDoPiso = function (map, x, z, opc) {
        const ant = _lim; _lim = opc && opc.limite != null ? opc.limite : null; let r;
        try { r = orig.call(this, map, x, z, opc); } finally { _lim = ant; }
        if (_esc && _esc.pes != null && Math.hypot(x - _esc.px, z - _esc.pz) < 1.0) { const lim = opc && opc.limite; if (lim == null || _esc.pes <= lim + 0.05) r = Math.max(r, _esc.pes); }
        return r;
      };
    }
    if (M && M.objectTopHeightAt && !M._odEscadasTopo) {
      M._odEscadasTopo = true; const orig = M.objectTopHeightAt.bind(M);
      M.objectTopHeightAt = function (o, x, y, alturaPiso, map) {
        const f = o && SUP[o.tipo]; if (!f) return orig(o, x, y, alturaPiso, map);
        try {
          const a = o.angulo || 0, c = Math.cos(-a), sn = Math.sin(-a), dx = x - o.x, dy = y - o.y, lx = dx * c - dy * sn, lz = dx * sn + dy * c, el = o.elevacao || 0;
          const cand = f(o, modeloDe(o), lx, lz); if (!cand.length) return el;   /* fora das superfícies: o chão onde a escada está */
          if (_lim == null) return el + Math.max.apply(null, cand);
          const ok = cand.filter((h) => el + h <= _lim + 1e-4); return ok.length ? el + Math.max.apply(null, ok) : el;
        } catch (e) { return o.elevacao || 0; }
      };
    }
    const V = window.View3D;
    if (V && typeof V._resolveCollision === 'function' && !V._odEscIncCol) {
      V._odEscIncCol = true; const o2 = V._resolveCollision;
      V._resolveCollision = function (nx, nz) {
        const r = o2.apply(this, arguments); if (!r || !this._camera) return r;
        try {
          const cam = this._camera, pes = cam.y - (this.EYE_HEIGHT || 1.65);
          ENT.forEach((e) => {
            if (e.obj.tipo !== 'escada-incendio' || !vivo(e) || _esc) return;
            const G = geoInc(e.obj, modeloDe(e.obj)), el = (e.obj.elevacao || 0), py = pes - el; if (py < G.y1 - 0.4 || py > G.yTopo + 1.0) return;
            const a = e.obj.angulo || 0, c = Math.cos(-a), sn = Math.sin(-a), loc = (x, z) => [(x - e.obj.x) * c - (z - e.obj.y) * sn, (x - e.obj.x) * sn + (z - e.obj.y) * c];
            const [ax, az] = loc(cam.x, cam.z); if (Math.abs(ax) > G.W / 2 - 0.05 || az > G.D / 2 - 0.05 || az < G.zP0 - 0.3) return;   /* só segura quem JÁ está na sacada */
            let [bx, bz] = loc(r.x, r.z), mx = false; const lim = G.W / 2 - 0.25;
            if (bx > lim) { bx = lim; mx = true; } if (bx < -lim) { bx = -lim; mx = true; } if (bz > G.D / 2 - 0.25) { bz = G.D / 2 - 0.25; mx = true; }
            if (mx) { const ca = Math.cos(a), sa = Math.sin(a); r.x = e.obj.x + bx * ca - bz * sa; r.z = e.obj.y + bx * sa + bz * ca; }
          });
        } catch (er) { /* ignora */ }
        return r;
      };
    }
  }

  /* ═══════════════════════════════════════════ painéis ═══════════════════════════════════════════ */
  const chk = (id, on, rot, tit) => '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center" title="' + esc(tit || '') + '"><input type="checkbox" id="' + id + '"' + (on ? ' checked' : '') + ' style="width:auto"><span>' + rot + '</span></label>';
  const nm = (id, rot, v, min, max, step, tit) => '<label class="map-panel-field" title="' + esc(tit || '') + '"><span>' + rot + '</span><input type="number" id="' + id + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + v + '"></label>';
  const sel = (id, rot, v, ops) => '<label class="map-panel-field"><span>' + rot + '</span><select id="' + id + '">' + ops.map(([k, t]) => '<option value="' + k + '"' + (k === v ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label>';
  const nota = (t) => '<div style="font-size:11px;opacity:.78;margin-top:4px;line-height:1.35">' + t + '</div>';
  function ligar(panel, obj, chave, geo, salvar) {
    return (id, campo, tipo, conv) => {
      const el = panel.querySelector('#' + id); if (!el) return;
      el.addEventListener('change', () => {
        let v = tipo === 'chk' ? el.checked : tipo === 'txt' ? el.value : parseFloat(String(el.value).replace(',', '.')); if (tipo === 'num' && !isFinite(v)) return; if (conv) v = conv(v);
        const m = modeloDe(obj), novo = Object.assign({}, obj[chave] || {}, { [campo]: v }), o2 = Object.assign({}, obj, { [chave]: novo }), G = geo(o2, m);
        const patch = { [chave]: novo, largura: +G.W.toFixed(3), profundidade: +G.D.toFixed(3) }; if (geo !== geoMar) patch.altura = +G.H.toFixed(3);
        salvar(patch);
      });
    };
  }
  const PAINEL = {
    'escada-aluminio': {
      html(obj) {
        const m = modeloDe(obj), s = alCfg(obj, m), G = geoAl(obj, m), lean = G.forma === 'encosto' || G.forma === 'extensivel';
        let h = '<div class="map-panel-section"><div class="map-panel-section-title">🪜 Escada de alumínio</div>'
          + nm('ea-n', G.forma === 'extensivel' ? 'Degraus por lanço' : 'Degraus', G.n, G.forma === 'abrir' || G.forma === 'plataforma' ? 2 : 4, G.forma === 'extensivel' ? 20 : 16, 1, 'Degraus a cada 30 cm (encosto/extensível) ou 27 cm (abrir/plataforma)');
        if (G.forma === 'extensivel') h += nm('ea-ext', 'Extensão do lanço de cima (m)', fmt(G.ext), 0, fmt(G.Lb - 1), 0.3, 'Sobreposição mínima de 1 m entre os lanços');
        h += nota(lean ? 'Comprimento ' + fmt(G.L) + ' m · apoio a ' + fmt(G.L * Math.cos(TH)) + ' m de altura · base afastada ' + fmt(G.L * Math.sin(TH)) + ' m (regra 4:1, 75,5°) · largura livre ' + Math.round((2 * G.xr - 0.026) * 100) + ' cm · passe 1 m acima do apoio para desembarcar'
          : 'Altura ' + fmt(G.Ht) + ' m · ' + G.n + ' degraus planos de 9 cm a cada 27 cm' + (G.plat ? ' · plataforma 0,45 × ' + fmt(2 * G.xt) + ' m com guarda-corpo de 92 cm' : ' · o tampo não é degrau'));
        h += nota('No Ver em 3D: encostado nela, W sobe e S desce (Espaço solta). Mirando nela, <b>E pega a escada</b> para levar a outro lugar; E de novo apoia à frente.');
        void s; return h + '</div>';
      },
      wire(panel, obj, ctx, salvar) { const L = ligar(panel, obj, 'escadaAl', geoAl, salvar); L('ea-n', 'degraus', 'num', (v) => Math.round(v)); L('ea-ext', 'extensao', 'num'); },
    },
    'escada-marinheiro': {
      html(obj) {
        const m = modeloDe(obj), s = marCfg(obj, m), G = geoMar(obj, m);
        return '<div class="map-panel-section"><div class="map-panel-section-title">🪜 Escada marinheiro (fixa na parede)</div>'
          + chk('em-g', G.gaiola, 'Gaiola de proteção', 'Aros a cada 1 m e 5 montantes verticais')
          + nm('em-gi', 'Início da gaiola (m)', fmt(G.yc), 2.0, 3.0, 0.1, 'NR-35: entre 2,0 e 3,0 m do piso')
          + chk('em-t', !!s.travaQuedas, 'Trava-quedas em trilho (sem gaiola)', 'Linha de vida vertical rígida no eixo dos degraus')
          + chk('em-d', !!s.descanso, 'Plataformas de descanso (lances ≤ 6 m, acima de 9 m)')
          + nm('em-w', 'Largura entre montantes (m)', fmt(G.w), 0.4, 0.6, 0.01, '40 a 60 cm') + nm('em-p', 'Degrau até a parede (m)', fmt(G.dist), 0.15, 0.3, 0.01) + nm('em-s', 'Saída acima do topo (m)', fmt(G.ext), 0.9, 1.5, 0.05, '1,10 a 1,20 m')
          + sel('em-a', 'Acabamento', s.acabamento === 'galvanizado' ? 'galvanizado' : 'pintado', [['pintado', 'Pintado (amarelo segurança)'], ['galvanizado', 'Galvanizado a fogo']])
          + nota('Topo (laje/cobertura) a ' + fmt(G.topo) + ' m — mude pela Altura total (topo + saída). Degraus Ø 22 mm a cada 30 cm; montantes em barra chata 2" × 3/8"; mãos-francesas chumbadas a cada ≤ 2 m.') + nota('No Ver em 3D: encostado nela, W sobe e S desce; no alto, segurando W, passa para a cobertura se houver laje.') + '</div>';
      },
      wire(panel, obj, ctx, salvar) { const L = ligar(panel, obj, 'marinheiro', geoMar, salvar); L('em-g', 'gaiola', 'chk'); L('em-gi', 'inicioGaiola', 'num'); L('em-t', 'travaQuedas', 'chk'); L('em-d', 'descanso', 'chk'); L('em-w', 'largura', 'num'); L('em-p', 'dist', 'num'); L('em-s', 'saida', 'num'); L('em-a', 'acabamento', 'txt'); },
    },
    'escada-incendio': {
      html(obj) {
        const m = modeloDe(obj), s = incCfg(obj, m), G = geoInc(obj, m), ang = Math.atan2(G.rise, G.td) * 180 / Math.PI;
        return '<div class="map-panel-section"><div class="map-panel-section-title">🔥 Escada de incêndio externa</div>'
          + nm('ei-n', 'Sacadas (andares)', G.n, 1, 12, 1, '1 a 12 — com 1 sacada, só a escada de descida (e o acesso à cobertura, se marcado)') + nm('ei-pe', 'Pé-direito entre sacadas (m)', fmt(G.pe), 2.6, 4.2, 0.05) + nm('ei-y1', 'Altura da 1ª sacada (m)', fmt(G.y1), 2.6, 4.88, 0.05, 'Nova York: no máximo 16 ft (4,88 m) da calçada')
          + nm('ei-pr', 'Profundidade das sacadas (m)', fmt(G.prof), 0.91, 1.4, 0.01, '≥ 3 ft (0,91 m)')
          + sel('ei-d', 'Escada de descida', G.descida ? 'baixada' : 'recolhida', [['recolhida', 'Recolhida (pendurada)'], ['baixada', 'Baixada até a calçada']])
          + chk('ei-t', G.telhado, 'Escada "pescoço de ganso" até a cobertura')
          + sel('ei-fx', 'Sustentação', G.fixacao, [['predio', 'Fixada ao prédio (mãos-francesas chumbadas na fachada)'], ['montantes', 'Montantes próprios (pilares da própria escada)']])   /* [295ª] */
          + sel('ei-mt', 'Montantes (se próprios)', G.montantes, [['quinas', '2 nas quinas externas (cantos da frente)'], ['centro', '2 no centro (meio da sacada: na frente e junto à parede)']])
          + chk('ei-s2', G.seta2D, 'Seta de subida no 2D', 'Mostra no mapa 2D o sentido em que o 1º lance sobe')
          + nota('Lances de ' + G.nR + ' espelhos de ' + Math.round(G.rise * 100) + ' cm e pisos de ' + Math.round(G.td * 100) + ' cm (' + fmt(ang, 0) + '°, máx. 60°), largura ' + Math.round(G.ws * 100) + ' cm, alternando o sentido a cada andar; alçapões de 0,56 × 0,78 m; guarda-corpo de 1,07 m.')
          + nota('No Ver em 3D: as sacadas e as escadas são piso. Mirando nela, <b>E baixa/recolhe a escada de descida</b>; W/S sobem e descem as escadas verticais.') + (s.cor ? '' : '') + '</div>';
      },
      wire(panel, obj, ctx, salvar) { const L = ligar(panel, obj, 'incendio', geoInc, salvar); L('ei-n', 'andares', 'num', (v) => Math.round(v)); L('ei-fx', 'fixacao', 'txt'); L('ei-mt', 'montantes', 'txt'); L('ei-s2', 'seta2D', 'chk'); L('ei-pe', 'pe', 'num'); L('ei-y1', 'primeira', 'num'); L('ei-pr', 'profundidade', 'num'); L('ei-d', 'descida', 'txt'); L('ei-t', 'telhado', 'chk'); },
    },
  };

  /* ═══════════════════════════════════════════ desenho 2D (vista de cima) ═══════════════════════════════════════════ */
  function draw2D(renderer, ctx, obj, box) {
    const m = modeloDe(obj), G = GEO[obj.tipo](obj, m), kx = box.w / G.W, kz = box.h / G.D, X = (x) => x * kx, Z = (z) => z * kz;
    ctx.save(); ctx.lineWidth = 1; ctx.strokeStyle = '#1f2937';
    const linha = (ax, az, bx, bz, cor, lw) => { ctx.strokeStyle = cor || '#1f2937'; ctx.lineWidth = lw || 1; ctx.beginPath(); ctx.moveTo(X(ax), Z(az)); ctx.lineTo(X(bx), Z(bz)); ctx.stroke(); };
    if (obj.tipo === 'escada-aluminio') {
      if (G.forma === 'encosto' || G.forma === 'extensivel') {
        const zt = G.zb - G.L * Math.sin(TH); [-1, 1].forEach((s) => linha(s * G.xr, G.zb, s * G.xr, zt, '#6b7280', 3));
        for (let k = 1; k * 0.3 <= G.L - 0.1; k++) { const z = G.zb - k * 0.3 * Math.sin(TH); linha(-G.xr, z, G.xr, z, '#9ca3af', 1.5); }
        if (G.forma === 'extensivel') [-1, 1].forEach((s) => linha(s * (G.xr - 0.035), G.zb - G.ext * Math.sin(TH), s * (G.xr - 0.035), zt, '#4b5563', 2));
      } else {
        const zs = G.zs; [-1, 1].forEach((s) => { linha(s * G.xb, G.zf + zs, s * G.xt, zs, '#6b7280', 3); linha(s * (G.xb - 0.03), -G.zTras + zs, s * G.xt, (G.plat ? -0.45 : -0.06) + zs, '#6b7280', 3); });
        for (let i = 1; i <= G.n; i++) { const f = G.e * i / G.Ht; if (G.e * i > G.Ht - 0.12) break; const xh = G.xb + (G.xt - G.xb) * f, z = G.zf + ((G.plat ? 0 : 0.05) - G.zf) * f - 0.035 + zs; ctx.fillStyle = '#cbd5e1'; ctx.fillRect(X(-xh), Z(z - 0.045), X(2 * xh), Math.max(1, Z(0.09))); }
        ctx.fillStyle = G.plat ? '#94a3b8' : '#374151'; if (G.plat) ctx.fillRect(X(-G.xt), Z(-0.45 + zs), X(2 * G.xt), Z(0.45)); else ctx.fillRect(X(-G.xt - 0.045), Z(-0.105 + zs), X(2 * G.xt + 0.09), Z(0.2));
      }
    } else if (obj.tipo === 'escada-marinheiro') {
      const zW = -G.D / 2; linha(-G.W / 2, zW, G.W / 2, zW, '#475569', 2);
      G.secs.forEach((S, j) => {
        if (!S.ultimo) { ctx.fillStyle = 'rgba(148,163,184,.55)'; ctx.fillRect(X(-G.W / 2 + 0.05), Z(zW), X(G.W - 0.1), Z(G.zr + 0.75 - zW)); }
        [-1, 1].forEach((s) => linha(S.xo + s * G.w / 2, G.zr - 0.025, S.xo + s * G.w / 2, G.zr + 0.025, '#b45309', 3)); linha(S.xo - G.w / 2, G.zr, S.xo + G.w / 2, G.zr, '#b45309', 2);
        if (G.gaiola) { ctx.strokeStyle = '#b45309'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(X(S.xo), Z(G.zr + 0.02), X(G.Rg), Z(G.Rg), 0, 0, Math.PI); ctx.stroke(); }
        if (j === 0 && G.trava) { ctx.fillStyle = '#f97316'; ctx.fillRect(X(S.xo - 0.03), Z(G.zr), X(0.06), Z(0.07)); }
      });
    } else {
      const zW = -G.D / 2; ctx.fillStyle = 'rgba(55,65,81,.35)'; ctx.fillRect(X(-G.W / 2), Z(G.zP0), X(G.W), Z(G.D / 2 - G.zP0));
      ctx.strokeStyle = 'rgba(17,24,39,.35)'; ctx.beginPath(); for (let z = G.zP0 + 0.06; z < G.D / 2; z += 0.09) { ctx.moveTo(X(-G.W / 2), Z(z)); ctx.lineTo(X(G.W / 2), Z(z)); } ctx.stroke();
      ctx.strokeStyle = '#111827'; ctx.lineWidth = 2; ctx.strokeRect(X(-G.W / 2), Z(G.zP0), X(G.W), Z(G.D / 2 - G.zP0));
      const V = G.voos[0]; if (V) { ctx.fillStyle = 'rgba(17,24,39,.55)'; const xa = Math.min(V.xBot, V.xTop), xb = Math.max(V.xBot, V.xTop); ctx.fillRect(X(xa), Z(G.zB0), X(xb - xa), Z(G.ws)); ctx.strokeStyle = '#e5e7eb'; ctx.lineWidth = 1; ctx.beginPath(); for (let i = 1; i < G.nR; i++) { const x = V.xBot + V.dir * i * G.td; ctx.moveTo(X(x), Z(G.zB0)); ctx.lineTo(X(x), Z(G.zB1)); } ctx.stroke(); }
      ctx.setLineDash([4, 3]); ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 1.5; ctx.strokeRect(X(G.xD - 0.39), Z(G.zB0), X(0.78), Z(G.ws)); ctx.setLineDash([]);
      G.postes.forEach((pp) => { ctx.fillStyle = '#111827'; ctx.fillRect(X(pp.x - G.bP / 2), Z(pp.z - G.bP / 2), Math.max(3, X(G.bP)), Math.max(3, Z(G.bP))); });   /* [295ª] montantes */
      if (G.seta2D && V) {   /* [295ª] seta de subida do 1º lance */
        const zc = Z((G.zB0 + G.zB1) / 2), xa = X(V.xBot + V.dir * 0.12), xb = X(V.xTop - V.dir * 0.05), t = Math.max(5, Math.min(11, Z(G.ws) * 0.9));
        ctx.strokeStyle = '#facc15'; ctx.fillStyle = '#facc15'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(xa, zc); ctx.lineTo(xb, zc); ctx.stroke();
        ctx.beginPath(); ctx.arc(xa, zc, 2.5, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.moveTo(xb + V.dir * 2, zc); ctx.lineTo(xb - V.dir * t, zc - t * 0.55); ctx.lineTo(xb - V.dir * t, zc + t * 0.55); ctx.closePath(); ctx.fill();
      }
      linha(G.xD - 0.19, G.zD, G.xD + 0.19, G.zD, '#dc2626', 3); if (G.telhado) linha(G.xG - 0.2, G.zG, G.xG + 0.2, G.zG, '#111827', 3); linha(-G.W / 2, zW, G.W / 2, zW, '#475569', 2);
      const fs = Math.max(8, Math.min(13, box.h * 0.25)); ctx.font = 'bold ' + fs + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#b91c1c'; if (box.w > fs * 8) ctx.fillText('🔥 ' + G.n + (G.n === 1 ? ' sacada' : ' sacadas'), 0, Z(G.zP0 / 2 + 0.05));
    }
    ctx.restore();
  }

  /* ═══════════════════════════════════════════ registro ═══════════════════════════════════════════ */
  const ICONE = {
    'escada-aluminio': '<path d="M8 21L11 3M16 21L13 3"/><path d="M8.6 17h6.8M9.2 13h5.6M9.9 9h4.2M10.5 5.5h3"/>',
    'escada-marinheiro': '<path d="M3 3v18"/><path d="M8 4v17M16 4v17M8 7h8M8 11h8M8 15h8M8 19h8"/><path d="M8 8c0 6 8 6 8 0" opacity=".6"/>',
    'escada-incendio': '<path d="M3 3v18"/><path d="M3 9h18v1.5M3 16h18v1.5"/><path d="M8 16l6-6"/><path d="M18 17.5V22M20 17.5V22"/><path d="M5 3h4"/>',
  };
  const ROT = { 'escada-aluminio': 'Escada de alumínio portátil', 'escada-marinheiro': 'Escada marinheiro (metal, fixa na parede)', 'escada-incendio': 'Escada de incêndio externa (estilo EUA)' };
  const COR = { 'escada-aluminio': 0xc9cdd2, 'escada-marinheiro': 0xf2b705, 'escada-incendio': 0x1f2226 };
  Object.keys(MODELOS).forEach((tipo) => {
    const mods = MODELOS[tipo], k0 = Object.keys(mods)[0], m0 = mods[k0]; Object.keys(mods).forEach((k) => { mods[k].depois = depois; });
    if (window.InfraTipos && InfraTipos.registrar) InfraTipos.registrar(tipo, { rotulo: ROT[tipo], categoria: 'estrutura', especial: true, perfil: { w: m0.w, d: m0.d, h: m0.h, y0: 0, color: COR[tipo] }, icone: ICONE[tipo], build: () => {} });
    if (window.ObjCategorias && ObjCategorias.definir) ObjCategorias.definir(tipo, 'estrutura');
    OD.registrar(tipo, { rotulo: ROT[tipo], padrao: k0, modelos: mods, semEmpilhar: true, naoApoio: true, manterForma: true, painelExtra: PAINEL[tipo].html, wireExtra: PAINEL[tipo].wire });
    if (window.ObjectTypes) { const t = ObjectTypes.get(tipo) || {}; t.matchesDraw2D = (o) => o.tipo === tipo; t.draw2D = draw2D; }
  });
  /* interações (tecla E) */
  function regInteracao() {
    const I = window.Interacao; if (!I || !I.registrar || I._odEscadasMetal) return !!(I && I._odEscadasMetal); I._odEscadasMetal = true;
    I.registrar({ id: 'escada-aluminio-pegar', prioridade: 12, alvo(m, view) { if (!m.obj || m.obj.tipo !== 'escada-aluminio' || _carga || _esc || m.dist > 2.6) return null; return { rotulo: 'pegar a escada (levar para outro lugar)', executar: () => pegar(view, m.obj) }; } });
    I.registrar({ id: 'escada-incendio-descida', prioridade: 12, alvo(m) {
      if (!m.obj || m.obj.tipo !== 'escada-incendio') return null; const G = geoInc(m.obj, modeloDe(m.obj));
      return { rotulo: (G.descida ? 'recolher' : 'baixar') + ' a escada de descida', executar: () => {
        /* [297ª] guarda a fração atual da escada (0 recolhida … 1 baixada) para a reconstrução continuar a animação daqui */
        try { const OD2 = window.ObjDet, eng = window.View3D && View3D._engine; if (OD2 && OD2.K_VIVO && eng && eng._odMoveis) eng._odMoveis.forEach((g) => { const mv = g.userData.odMovel; if (mv && mv.chave === 'descida297' && mv.obj && mv.obj.id === m.obj.id) OD2.K_VIVO.set(OD2.chaveViva(mv.obj, mv), mv.k || 0); }); } catch (e) { /* ignora */ }
        if (window.InfraTipos && InfraTipos.gravar) InfraTipos.gravar(m.obj.id, 'incendio', { descida: G.descida ? 'recolhida' : 'baixada' }); } };
    } });
    return true;
  }
  if (!regInteracao()) document.addEventListener('DOMContentLoaded', regInteracao);
  ganchos(); document.addEventListener('DOMContentLoaded', ganchos);
  if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro) EnvironmentTimeSystem.porQuadro.push(quadro);
  else document.addEventListener('DOMContentLoaded', () => { if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro) EnvironmentTimeSystem.porQuadro.push(quadro); });

  /* [295ª] documentação (Objetos › documentação) */
  const DOCS = {
    'escada-incendio': { r: 'Escada de incêndio externa (estilo Nova York): sacadas metálicas ligadas por lances de escada, escada de descida até a calçada e, opcional, escada "pescoço de ganso" até a cobertura. De 1 a 12 sacadas.', u: 'Encoste na fachada (o lado da parede é o de cima no 2D). No 3D as sacadas e os lances são piso; mirando nela, E baixa/recolhe a escada de descida. Painel: sacadas, pé-direito, altura da 1ª sacada, profundidade, sustentação (fixada ao prédio por mãos-francesas ou com montantes próprios — 2 nas quinas externas ou 2 no centro) e seta de subida no 2D.', m: 'Sacadas ≥ 0,91 m de fundo; 1ª sacada a no máximo 4,88 m da calçada; lances ≤ 60°; guarda-corpo 1,07 m; montantes em tubo 10 × 10 cm.', faz: 'Grade de barras chatas, alçapão por onde o lance passa (sem barras atravessando a abertura), corrimão do lado da parede terminando antes da saída do alçapão, mãos-francesas chumbadas ou montantes com placa de base e consoles.' },
  };
  const docs = () => { const D_ = window.ObjDocsDados && ObjDocsDados.D; if (!D_) return false; Object.keys(DOCS).forEach((k) => { D_[k] = Object.assign({}, D_[k] || {}, DOCS[k]); }); return true; };
  if (!docs()) { setTimeout(docs, 1500); document.addEventListener('DOMContentLoaded', () => setTimeout(docs, 600)); }

  window.ODEscadasMetal = { geoAl, geoMar, geoInc, trilhos: (o) => TRILHOS[o.tipo](o, modeloDe(o)), superficie: (o, lx, lz) => SUP[o.tipo](o, modeloDe(o), lx, lz), ENT, estado: () => ({ escalando: _esc ? { rotulo: _esc.r.rotulo, t: +_esc.t.toFixed(3) } : null, carregando: _carga ? _carga.id : null }), pegar, soltar, MODELOS };
})();
