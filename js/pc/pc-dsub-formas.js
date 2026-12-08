/* =====================================================================================================================
 * js/pc/pc-dsub-formas.js — CONECTORES D-SUB COM O "D" DE CANTOS ARREDONDADOS: VGA (DE-15), SERIAL RS-232 (DE-9) E PARALELA (DB-25),
 * MACHO E FÊMEA, NA PORTA (placa) E NO PLUGUE (cabo) — window.PCDsub
 *
 * [300ª rodada, 29/10/2026] Pedido (verbatim): "Os conectores VGA, DB25 e RS232 devem ter arredondamentos nos cantos, assim como o DVI já
 * tem. Pesquise sobre eles e refine seus modelos e formatos (macho e fêmea)."
 *
 * Medidas (catálogos de D-sub ITT Cannon / Amphenol / MIL-DTL-24308, mm):
 *   • casca E (DE-9 e DE-15): flange 30,81 × 12,55; furos de fixação a 24,99 entre centros (Ø 3,05); "D" do MACHO por fora 16,92 × 8,36;
 *   • casca B (DB-25): flange 53,04 × 12,55; furos a 47,04; "D" do macho por fora 38,96 × 8,36;
 *   • lados do "D" inclinados 10° (o lado largo em cima: só encaixa de um jeito); cantos do "D" arredondados (R ≈ 1 mm por fora no macho,
 *     ≈ 0,7 mm na fêmea) e cantos da flange arredondados;
 *   • a casca da FÊMEA (soquetes) é menor e entra na do MACHO (pinos): fêmea por fora ≈ 15,85 × 7,55 (casca E) / 37,90 × 7,55 (casca B),
 *     chapa de 0,3–0,35 mm;
 *   • pinos: Ø 1,0 mm (tamanho 20, DE-9 e DB-25, passo 2,77 mm, fileiras a 2,84 mm) e Ø 0,76 mm no alta densidade (DE-15/VGA, passo
 *     2,29 mm, fileiras a 1,98 mm, a do meio deslocada meio passo); soquete da fêmea com a boca chanfrada (entrada cônica);
 *   • macho: isolante recuado ~4 mm dentro da casca, pinos com a ponta arredondada, covinhas (dimples) de aterramento na casca;
 *     fêmea: isolante quase rente à boca da casca (rebaixo de 0,3 mm);
 *   • colunas sextavadas 4-40 UNC (4,8 mm entre faces, 4,6 mm) com o furo rosqueado — onde entram os parafusos de dedo do plugue;
 *   • flange com o ressalto prensado em volta do "D" (a casca e a flange são uma peça só, estampada).
 * Contratos: porta() — face da porta em z = 0 olhando para −z, o "D" sai para −z (até −5,4 mm), o corpo entra em +z (o mesmo de
 * js/pc/pc-conectores.js); casca()/isolante()/flange() são usadas pelo plugue de js/pc/pc-plugues-detalhados.js (eixo +z para fora).
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const MM = 0.001, TAN = Math.tan(10 * Math.PI / 180), SEC = 1 / Math.cos(10 * Math.PI / 180);
  /* cascas (mm): macho por fora, fêmea por fora, flange, distância dos furos */
  const CASCA = {
    E: { ma: [16.92, 8.36], fe: [15.85, 7.55], fl: [30.81, 12.55], furos: 24.99 },
    B: { ma: [38.96, 8.36], fe: [37.90, 7.55], fl: [53.04, 12.55], furos: 47.04 },
  };
  /* contatos de cada tipo: fileiras (de cima para baixo), passo, distância entre fileiras, deslocamento por fileira, Ø do pino, cor do isolante */
  const TIPOS = {
    vga: { casca: 'E', linhas: [5, 5, 5], passo: 2.29, dy: 1.98, offs: [0, -1.145, 0], pino: 0.76, isol: 0x1d3f8a, portaFemea: true },
    serial: { casca: 'E', linhas: [5, 4], passo: 2.77, dy: 2.84, offs: [0, 0], pino: 1.0, isol: 0x0f766e, portaFemea: false },
    paralela: { casca: 'B', linhas: [13, 12], passo: 2.77, dy: 2.84, offs: [0, 0], pino: 1.0, isol: 0x7a1f3d, portaFemea: true },
  };
  /** largura de cima, altura (mm) do "D" encolhido t mm para dentro (os lados continuam a 10°) */
  const encolher = (wT, h, t) => [wT - 2 * t * (TAN + SEC), h - 2 * t];
  /** pontos (mm → m) do trapézio de cantos arredondados — lado largo em cima (+y), lados a 10°; r em mm; seg pontos por canto */
  function pontosD(wT, h, r, seg) {
    const wB = wT - 2 * h * TAN, V = [[-wB / 2, -h / 2], [wB / 2, -h / 2], [wT / 2, h / 2], [-wT / 2, h / 2]], out = []; seg = seg || 6;
    for (let i = 0; i < 4; i++) {
      const P = V[(i + 3) % 4], C0 = V[i], N = V[(i + 1) % 4];
      const u1 = [P[0] - C0[0], P[1] - C0[1]], u2 = [N[0] - C0[0], N[1] - C0[1]], l1 = Math.hypot(...u1), l2 = Math.hypot(...u2); u1[0] /= l1; u1[1] /= l1; u2[0] /= l2; u2[1] /= l2;
      const th = Math.acos(Math.max(-1, Math.min(1, u1[0] * u2[0] + u1[1] * u2[1]))), rr = Math.min(r, Math.min(l1, l2) * 0.45 * Math.tan(th / 2)), t = rr / Math.tan(th / 2);
      const bis = [u1[0] + u2[0], u1[1] + u2[1]], lb = Math.hypot(...bis), dC = rr / Math.sin(th / 2), Cc = [C0[0] + bis[0] / lb * dC, C0[1] + bis[1] / lb * dC];
      const A = [C0[0] + u1[0] * t, C0[1] + u1[1] * t], B = [C0[0] + u2[0] * t, C0[1] + u2[1] * t];
      const a0 = Math.atan2(A[1] - Cc[1], A[0] - Cc[0]); let da = Math.atan2(B[1] - Cc[1], B[0] - Cc[0]) - a0; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
      for (let k = 0; k <= seg; k++) { const a = a0 + da * k / seg; out.push([(Cc[0] + Math.cos(a) * rr) * MM, (Cc[1] + Math.sin(a) * rr) * MM]); }
    }
    return out;
  }
  function formaD(T, wT, h, r, furo) { const p = pontosD(wT, h, r); const s = furo ? new T.Path() : new T.Shape(); s.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) s.lineTo(p[i][0], p[i][1]); s.closePath(); return s; }
  function retArred(T, w, h, r, furo) {   /* retângulo de cantos arredondados (mm) */
    const s = furo ? new T.Path() : new T.Shape(), x0 = -w / 2 * MM, y0 = -h / 2 * MM, W = w * MM, H = h * MM, R = r * MM;
    s.moveTo(x0 + R, y0); s.lineTo(x0 + W - R, y0); s.absarc(x0 + W - R, y0 + R, R, -Math.PI / 2, 0, false); s.lineTo(x0 + W, y0 + H - R); s.absarc(x0 + W - R, y0 + H - R, R, 0, Math.PI / 2, false);
    s.lineTo(x0 + R, y0 + H); s.absarc(x0 + R, y0 + H - R, R, Math.PI / 2, Math.PI, false); s.lineTo(x0, y0 + R); s.absarc(x0 + R, y0 + R, R, Math.PI, Math.PI * 1.5, false); return s;
  }
  const circulo = (T, x, y, r) => { const p = new T.Path(); p.absarc(x * MM, y * MM, r * MM, 0, Math.PI * 2, true); return p; };
  const extr = (T, sh, prof, mat, z0) => { const m = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: prof * MM, bevelEnabled: false, curveSegments: 10 }), mat); m.position.z = z0 * MM; return m; };
  /** casca em "D" (chapa) — macho: dims de fora do macho; fêmea: dims de fora da fêmea. z0 e prof em mm (extrusão para +z) */
  function casca(T, mat, kCasca, macho, z0, prof, folga) {
    const C = CASCA[kCasca] || CASCA.E, [w, h] = macho ? C.ma : C.fe, f = folga || 0, esp = macho ? 0.35 : 0.3, r = macho ? 1.0 : 0.7;
    const [wo, ho] = encolher(w, h, -f), [wi, hi] = encolher(w, h, esp - f);
    const sh = formaD(T, wo, ho, r + f); sh.holes.push(formaD(T, wi, hi, Math.max(0.25, r - esp + f), true)); return extr(T, sh, prof, mat, z0);
  }
  /** isolante maciço em "D" que enche a casca (macho ou fêmea), z0/prof em mm */
  function isolante(T, mat, kCasca, macho, z0, prof, folga) {
    const C = CASCA[kCasca] || CASCA.E, [w, h] = macho ? C.ma : C.fe, esp = (macho ? 0.35 : 0.3) + (folga || 0.05), [wi, hi] = encolher(w, h, esp);
    return extr(T, formaD(T, wi, hi, Math.max(0.25, (macho ? 1.0 : 0.7) - esp)), prof, mat, z0);
  }
  /** flange de cantos arredondados com o furo do "D" e os 2 furos de fixação; z0/prof em mm. comFuroD: furo do tamanho da casca dada */
  function flange(T, mat, kCasca, z0, prof, furoD) {
    const C = CASCA[kCasca] || CASCA.E, sh = retArred(T, C.fl[0], C.fl[1], 1.2);
    if (furoD) sh.holes.push(formaD(T, furoD[0], furoD[1], furoD[2] || 1.0, true));
    [-1, 1].forEach((s) => sh.holes.push(circulo(T, s * C.furos / 2, 0, 1.55)));
    return extr(T, sh, prof, mat, z0);
  }
  /** campo de contatos: macho = pinos (ponta arredondada) saindo para −z a partir de zBase; fêmea = soquetes (furo escuro + boca chanfrada) na face zBase */
  function contatos(T, g, tp, macho, zBase, compPino, matPino, matFuro, matChanfro, sentido) {
    const s = sentido || -1, rp = tp.pino / 2;
    tp.linhas.forEach((k, li) => { const yy = ((tp.linhas.length - 1) / 2 - li) * tp.dy; for (let i = 0; i < k; i++) { const x = (i - (k - 1) / 2) * tp.passo + (tp.offs ? tp.offs[li] : 0);
      if (macho) {
        const p = new T.Mesh(new T.CylinderGeometry(rp * MM, rp * MM, compPino * MM, 10), matPino); p.rotation.x = Math.PI / 2; p.position.set(x * MM, yy * MM, (zBase + s * compPino / 2) * MM); g.add(p);
        const ponta = new T.Mesh(new T.SphereGeometry(rp * MM, 10, 6), matPino); ponta.position.set(x * MM, yy * MM, (zBase + s * compPino) * MM); g.add(ponta);
      } else {
        /* soquete: o furo escuro e, em volta, a boca chanfrada (anel mais claro) — por cima da face do isolante */
        const ch = new T.Mesh(new T.RingGeometry(rp * 1.02 * MM, rp * 1.6 * MM, 16), matChanfro); ch.position.set(x * MM, yy * MM, (zBase + s * 0.02) * MM); if (s < 0) ch.rotation.y = Math.PI; g.add(ch);
        const f = new T.Mesh(new T.CircleGeometry(rp * 1.05 * MM, 12), matFuro); f.position.set(x * MM, yy * MM, (zBase + s * 0.03) * MM); if (s < 0) f.rotation.y = Math.PI; g.add(f);   /* o disco olha para quem vê a boca */
      }
    } });
  }
  function colunas(T, g, mk, dx) {   /* colunas sextavadas 4-40 (4,8 mm entre faces) com o furo rosqueado */
    [-dx, dx].forEach((x) => {
      const m = new T.Mesh(new T.CylinderGeometry(2.77 * MM, 2.77 * MM, 4.6 * MM, 6), mk(0xb8bdc4, { metalness: 0.85, roughness: 0.3 })); m.rotation.x = Math.PI / 2; m.rotation.y = Math.PI / 6; m.position.set(x * MM, 0, -2.3 * MM); g.add(m);
      const f = new T.Mesh(new T.CylinderGeometry(1.4 * MM, 1.4 * MM, 0.3 * MM, 12), mk(0x111111)); f.rotation.x = Math.PI / 2; f.position.set(x * MM, 0, -4.65 * MM); g.add(f);
      for (let i = 0; i < 3; i++) { const fi = new T.Mesh(new T.TorusGeometry(1.3 * MM, 0.12 * MM, 4, 12), mk(0x2a2a2a)); fi.position.set(x * MM, 0, (-4.4 + i * 0.35) * MM); g.add(fi); }   /* fios da rosca */
    });
  }
  /**
   * porta(T, mk, tipo, o, g) — porta D-sub da placa (face −z). A VGA e a paralela são FÊMEA na placa; a serial é MACHO.
   * o.prof (m): profundidade do corpo para +z.
   */
  function porta(T, mk, tipo, o, g) {
    const tp = TIPOS[tipo]; if (!tp) return null; g = g || new T.Group(); o = o || {};
    const P = (o.prof || 0.012) / MM, met = mk(0xc9ced4, { metalness: 0.85, roughness: 0.28 }), C = CASCA[tp.casca], femea = tp.portaFemea;
    const dExt = femea ? C.fe : C.ma;
    g.add(flange(T, met, tp.casca, 0, 0.6, [encolher(dExt[0], dExt[1], 0.02)[0], encolher(dExt[0], dExt[1], 0.02)[1], femea ? 0.7 : 1.0]));                        /* flange (z 0…0,6 mm) */
    { const [w1, h1] = encolher(dExt[0], dExt[1], -1.3), sh = formaD(T, w1, h1, 2.0); sh.holes.push(formaD(T, encolher(dExt[0], dExt[1], 0.02)[0], encolher(dExt[0], dExt[1], 0.02)[1], femea ? 0.7 : 1.0, true)); g.add(extr(T, sh, 0.45, met, -0.45)); }   /* ressalto prensado em volta do D */
    g.add(casca(T, met, tp.casca, !femea, -5.4, 5.6));                                                                                                            /* casca em D (−5,4…0,2 mm) */
    const corIsol = mk(o.cor != null ? o.cor : tp.isol), escuro = mk(0x050506), chanfro = mk(new T.Color(o.cor != null ? o.cor : tp.isol).multiplyScalar(1.45).getHex());
    if (femea) {   /* fêmea: isolante quase rente à boca (rebaixo de 0,3 mm), soquetes com a boca chanfrada */
      g.add(isolante(T, corIsol, tp.casca, false, -5.1, P + 5.1));
      contatos(T, g, tp, false, -5.1, 0, null, escuro, chanfro, -1);
    } else {        /* macho: isolante recuado ~4 mm, pinos de ponta arredondada, covinhas de aterramento na casca */
      g.add(isolante(T, corIsol, tp.casca, true, -1.2, P + 1.2));
      contatos(T, g, tp, true, -1.2, 3.6, mk(0xd4af37, { metalness: 0.9, roughness: 0.25 }), null, null, -1);
      const [wm, hm] = C.ma; [-1, 1].forEach((sy) => [-0.25, 0.25].forEach((f) => { const cv = new T.Mesh(new T.SphereGeometry(0.75 * MM, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), met); cv.scale.set(1.3, 0.45, 1); cv.rotation.x = sy > 0 ? 0 : Math.PI; cv.position.set(f * wm * MM, sy * hm / 2 * MM, -3.4 * MM); g.add(cv); }));
    }
    colunas(T, g, mk, C.furos / 2);
    g.userData.dsub300 = tipo;
    return g;
  }
  /** dimensões para o recorte do espelho (mm): contorno do "D" com folga e os furos das colunas */
  function recorteEspelho(tipo) { const tp = TIPOS[tipo]; if (!tp) return null; const C = CASCA[tp.casca], [w, h] = encolher(C.ma[0], C.ma[1], -0.6); return { w, h, r: 1.6, furos: C.furos, rFuro: 2.9 }; }
  window.PCDsub = { CASCA, TIPOS, encolher, pontosD, formaD, retArred, casca, isolante, flange, contatos, porta, recorteEspelho, MM };
})();
