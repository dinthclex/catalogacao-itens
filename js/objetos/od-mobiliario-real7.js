/* =====================================================================================================================
 * js/objetos/od-mobiliario-real7.js — [271ª rodada, 21/10/2026] MOBILIÁRIO REAL — 7º LOTE: três mesas novas (medidas do usuário + fotos)
 * e números nas mesas do catálogo que ainda não tinham.
 *
 *   Mesa 27 ("mesa redonda")  tampo Ø 174,5 × 2,5 cm com o contorno ARREDONDADO (meia-cana), topo a 73,5 cm; 5 pernas cilíndricas Ø 7,5 cm
 *                       (4 perto da borda e 1 no centro) com um pé de 1,2 cm embaixo de cada uma; hastes cilíndricas Ø 2,5 × 47 cm ligando
 *                       cada perna de fora à do centro (em "X", altura estimada pelas fotos: 14 cm); e, rente à parte de baixo do tampo,
 *                       hastes de seção 2 × 3 cm paralelas a elas (com as plaquinhas de fixação no tampo). Branca, como nas fotos.
 *   Mesa 28 ("mesa de metal e compensado")  tampo 120 × 70 × 2,5 cm, topo a 74 cm, frente e fundo do tampo com o contorno curvo (1,5 cm de
 *                       profundidade, frente–trás); DUAS PASSAGENS DE CABO (passa-fios) no tampo: anel de Ø 7 cm com 9 mm de aba (2 mm de
 *                       espessura) sobre o tampo e 1,9 cm de anel dentro do furo; tampa de 2 mm com o recorte em arco que entra 2,1 cm (abertura
 *                       ≈ 90°, estimada pelas fotos) e, embaixo dela, o cilindro de Ø 5,3 × 1 cm (parede de 2 mm); a 25,5 cm da frente e
 *                       5,7 cm das laterais. Pernas de chapa de 20 cm (6 + 8 + 6 cm, a faixa do meio saliente) × 2,5 cm; pé em "T"
 *                       invertido de 57 × 5,7 × 3 cm (ponteiras de 2,6 cm, pezinhos que o deixam a 1,8 cm do chão), 13,8 cm à frente da
 *                       perna; tábua de 37,2 cm × 1,5 cm rente ao tampo, de uma perna à outra, a 17 cm do fundo da perna; e, na face de
 *                       dentro de cada perna, os dois recortes da chapa (embaixo 4,5 × 2 cm; em cima o "T" de 8 × 1,3 + 4,5 × 2 cm).
 *   Mesa 29 ("mesa hexagonal")  hexágono de lado 61,5 cm × 2 cm, topo a 78,3 cm; pé em cruz (4 folhas de 2 cm, giradas de 90°, 26 cm da ponta
 *                       de uma folha à folha do lado); numa das laterais, embaixo do tampo, a caixa em "U" de 6 × 3,4 × 10,2 cm com o vão de
 *                       3,2 × 1,9 cm. Madeira, como nas fotos.
 *   Números: as mesas genéricas do catálogo viram Mesa 30 a 36 (escritório 120, escritório 160, em L, reunião redonda, reunião 8 lugares,
 *   jantar, centro).
 * Convenções do ObjDet: frente = +z local (quem usa), base em y = 0, x = largura, z = profundidade; esticando, as peças acompanham.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const OD = window.ObjDet, REG = OD.REG, TAU = Math.PI * 2;
  function mk(P, c, w0, h0, d0) {
    const sx = c.W / w0, sy = c.H / h0, sz = c.D / d0;
    const box = (x0, x1, y0, y1, z0, z1, mat, o) => { const w = Math.abs(x1 - x0) * sx, h = Math.abs(y1 - y0) * sy, d = Math.abs(z1 - z0) * sz; if (!(w > 1e-4 && h > 1e-4 && d > 1e-4)) return; P.caixa(w, h, d, (x0 + x1) / 2 * sx, (y0 + y1) / 2 * sy, (z0 + z1) / 2 * sz, mat, Object.assign({ semArred: true }, o || {})); };
    return { box, sx, sy, sz };
  }

  // ═══════════════════════════════ MESA 27 — REDONDA ═══════════════════════════════
  const M27 = { w: 1.745, d: 1.745, h: 0.735 };
  /** [272ª] fixador em "L" da Mesa 27: em (x, y, z) já escalados, y = face de baixo do tampo; ry = giro da haste; lado = ±1 (face da haste) */
  function arredondado(T, pts, r) {
    const s = new T.Shape(), n = pts.length;
    pts.forEach((p, i) => {
      const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], la = Math.hypot(p[0] - a[0], p[1] - a[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), rr = Math.min(r, la / 2.2, lb / 2.2);
      const p0 = [p[0] + (a[0] - p[0]) / la * rr, p[1] + (a[1] - p[1]) / la * rr], p1 = [p[0] + (b[0] - p[0]) / lb * rr, p[1] + (b[1] - p[1]) / lb * rr];
      if (i === 0) s.moveTo(p0[0], p0[1]); else s.lineTo(p0[0], p0[1]); s.quadraticCurveTo(p[0], p[1], p1[0], p1[1]);
    });
    s.closePath(); return s;
  }
  /** [275ª] contorno com raio por canto: pts = [[x, y, r], …] (r = 0 → canto vivo) */
  function contornoR(T, pts) {
    const s = new T.Shape(), n = pts.length;
    pts.forEach((p, i) => {
      const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], la = Math.hypot(p[0] - a[0], p[1] - a[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), rr = Math.min(p[2] || 0, la / 2.2, lb / 2.2);
      if (!rr) { if (i === 0) s.moveTo(p[0], p[1]); else s.lineTo(p[0], p[1]); return; }
      const p0 = [p[0] + (a[0] - p[0]) / la * rr, p[1] + (a[1] - p[1]) / la * rr], p1 = [p[0] + (b[0] - p[0]) / lb * rr, p[1] + (b[1] - p[1]) / lb * rr];
      if (i === 0) s.moveTo(p0[0], p0[1]); else s.lineTo(p0[0], p0[1]); s.quadraticCurveTo(p[0], p[1], p1[0], p1[1]);
    });
    s.closePath(); return s;
  }
  /* [275ª] "Cada fixador é uma peça única. É feito um entortamento para adquirir a forma final. O triângulo da parte de baixo deve ter suas
     laterais partindo do prolongamento retangular da parte de cima": uma chapa só (2,5 mm) — a faixa retangular de 2,2 cm sobe da haste, faz a
     dobra de 90° (raio interno de 2 mm, arco de verdade) e segue deitada sob o tampo; embaixo, as laterais do triângulo saem dos dois cantos da
     faixa (não mais da ponta no meio) e abrem até a base de 4,8 cm, de pontas arredondadas, soldada na face da haste. */
  function fixadorL(T, P, mat, x, y, z, ry, lado, sh, sv) {
    const ch = 0.0025, face = 0.01, rb = 0.002, mw = 0.011, yR = -ch - rb;
    /* parte de pé (triângulo + prolongamento retangular), na face da haste */
    const vert = new T.ExtrudeGeometry(contornoR(T, [[-0.024, -0.027, 0.008], [0.024, -0.027, 0.008], [mw, -0.012, 0.004], [mw, yR, 0], [-mw, yR, 0], [-mw, -0.012, 0.004]]), { depth: ch, bevelEnabled: false, curveSegments: 6 });
    vert.translate(0, 0, lado > 0 ? face : -face - ch); vert.scale(sh, sv, sh); P.add(vert, mat, x, y, z, { ry });
    /* a dobra: quarto de anel (raio interno rb, externo rb + ch) na largura da faixa */
    const cz = lado * (face + ch + rb), cy = -ch - rb, arco = new T.Shape(), N = 8;
    for (let k = 0; k <= N; k++) { const t = Math.PI / 2 + k / N * Math.PI / 2, uu = cz - lado * Math.abs(Math.cos(t)) * (rb + ch), v = cy + Math.sin(t) * (rb + ch); if (k) arco.lineTo(uu, v); else arco.moveTo(uu, v); }
    for (let k = N; k >= 0; k--) { const t = Math.PI / 2 + k / N * Math.PI / 2, uu = cz - lado * Math.abs(Math.cos(t)) * rb, v = cy + Math.sin(t) * rb; arco.lineTo(uu, v); }
    const dob = new T.ExtrudeGeometry(arco, { depth: 2 * mw, bevelEnabled: false, curveSegments: 6 });
    dob.rotateY(-Math.PI / 2); dob.translate(mw, 0, 0); dob.scale(sh, sv, sh); P.add(dob, mat, x, y, z, { ry });
    /* parte deitada sob o tampo (3,2 cm), mesma largura da faixa, com a ponta arredondada */
    const ab = new T.ExtrudeGeometry(contornoR(T, [[-mw, 0, 0], [mw, 0, 0], [mw, 0.032, 0.008], [-mw, 0.032, 0.008]]), { depth: ch, bevelEnabled: false, curveSegments: 6 });
    ab.rotateX(Math.PI / 2); if (lado < 0) ab.rotateY(Math.PI); ab.translate(0, 0, lado * (face + ch + rb)); ab.scale(sh, sv, sh); P.add(ab, mat, x, y, z, { ry });
    const par = new T.CylinderGeometry(0.0035, 0.0035, 0.0015, 10); par.translate(0, -ch - 0.00075, lado * (face + ch + rb + 0.019)); par.scale(sh, sv, sh); P.add(par, mat, x, y, z, { ry });
  }
  function mesa27(P, c) {
    const { K, T, cor } = c, M = mk(P, c, M27.w, M27.h, M27.d), sx = M.sx, sy = M.sy, sz = M.sz, smin = Math.min(sx, sz);
    const branco = K.plastico(cor || 0xeceae4, 0.42), metal = K.pintado(0xeeede8), pe = K.plastico(0x9a9a96, 0.6);
    const H = 0.735, e = 0.025, R = 1.745 / 2, yT0 = H - e, rB = e / 2;
    /* tampo: torno com o contorno em meia-cana (raio = meia espessura) */
    const perfil = [[0, yT0], [R - rB, yT0]]; for (let k = 1; k < 10; k++) { const a = -Math.PI / 2 + k / 10 * Math.PI; perfil.push([R - rB + Math.cos(a) * rB, yT0 + rB + Math.sin(a) * rB]); } perfil.push([R - rB, H], [0, H]);
    const tampo = new T.LatheGeometry(perfil.map(([r, y]) => new T.Vector2(r, y)), 96); tampo.scale(sx, sy, sz); P.add(tampo, branco, 0, 0, 0, { tinta: true });
    /* pernas: centro + 4 em "X" (a 54,5 cm do centro: 47 cm de haste + 2 × 3,75 cm de raio) */
    const rP = 0.0375, yPe = 0.012, Rp = 0.47 + 2 * rP, ang = [Math.PI / 4, 3 * Math.PI / 4, 5 * Math.PI / 4, 7 * Math.PI / 4];
    const pos = [[0, 0]].concat(ang.map((a) => [Math.cos(a) * Rp, Math.sin(a) * Rp]));
    pos.forEach(([x, z]) => {
      P.cil(rP * smin, rP * smin, (yT0 - yPe) * sy, x * sx, (yPe + (yT0 - yPe) / 2) * sy, z * sz, metal, { seg: 24 });
      P.cil(0.03 * smin, 0.032 * smin, yPe * sy, x * sx, yPe / 2 * sy, z * sz, pe, { seg: 16 });   /* pé (1,2 cm) */
    });
    /* hastes cilíndricas Ø 2,5 × 47 cm entre cada perna de fora e a do centro (altura estimada pelas fotos) */
    const yH = 0.14;
    ang.forEach((a) => { const x0 = Math.cos(a) * rP, z0 = Math.sin(a) * rP, x1 = Math.cos(a) * (Rp - rP), z1 = Math.sin(a) * (Rp - rP); P.tubo([[x0 * sx, yH * sy, z0 * sz], [x1 * sx, yH * sy, z1 * sz]], 0.0125 * smin, metal, { seg: 12 }); });
    /* hastes 2 × 3 cm rente ao tampo, paralelas às cilíndricas, com as plaquinhas de fixação */
    ang.forEach((a) => {
      const L = Rp - 2 * rP, xm = Math.cos(a) * Rp / 2, zm = Math.sin(a) * Rp / 2;
      P.caixa(L * smin, 0.03 * sy, 0.02 * smin, xm * sx, (yT0 - 0.015) * sy, zm * sz, metal, { ry: -a, semArred: true });
      /* [272ª] fixadores: um de cada lado da haste — chapa em triângulo de pontas bem arredondadas soldada na face da haste, com a ponta de
         cima dobrada em "L" (aba um pouco mais comprida) deitada sob o tampo, onde é parafusada */
      /* [275ª] "cada haste tem dois fixadores em cada lado": 4 por haste (a 32 % e a 68 % do raio, dos dois lados) */
      [[0.32, 1], [0.68, 1], [0.32, -1], [0.68, -1]].forEach(([f, lado]) => fixadorL(T, P, metal, Math.cos(a) * Rp * f * sx, yT0 * sy, Math.sin(a) * Rp * f * sz, -a, lado, smin, sy));
    });
    /* [272ª] "na parte de cima da perna central não tem aquele anel": saiu o disco */
  }

  // ═══════════════════════════════ MESA 28 — METAL E COMPENSADO ═══════════════════════════════
  const M28 = { w: 1.20, d: 0.70, h: 0.74 };
  /** perfil do tampo (corte frente–trás): frente e fundo curvos com 1,5 cm de profundidade; extrudado ao longo de x */
  function tampoCurvo(T, W, D, e, prof, y0) {
    const s = new T.Shape(), Z = D / 2, n = 10;
    s.moveTo(-(Z - prof), y0);
    s.lineTo(Z - prof, y0);
    for (let k = 1; k <= n; k++) { const a = -Math.PI / 2 + k / n * Math.PI; s.lineTo(Z - prof + Math.cos(a) * prof, y0 + e / 2 + Math.sin(a) * e / 2); }
    s.lineTo(-(Z - prof), y0 + e);
    for (let k = 1; k <= n; k++) { const a = Math.PI / 2 + k / n * Math.PI; s.lineTo(-(Z - prof) + Math.cos(a) * prof, y0 + e / 2 + Math.sin(a) * e / 2); }
    s.closePath();
    const g = new T.ExtrudeGeometry(s, { depth: W, bevelEnabled: false }); g.translate(0, 0, -W / 2); g.rotateY(-Math.PI / 2);   /* rotateY(−90°): x do shape → +z (frente–trás); a extrusão → x */
    return g;
  }
  /** [278ª] borda curva do tampo (só a meia-cana da frente, lado = +1, ou do fundo, lado = −1), extrudada ao longo de x */
  function tampoBorda(T, W, D, e, prof, y0, lado) {
    const s = new T.Shape(), Z = D / 2, n = 10, z0 = lado * (Z - prof);
    s.moveTo(z0, y0);
    for (let k = 1; k < n; k++) { const a = -Math.PI / 2 + k / n * Math.PI; s.lineTo(z0 + lado * Math.cos(a) * prof, y0 + e / 2 + Math.sin(a) * e / 2); }
    s.lineTo(z0, y0 + e); s.closePath();   /* (a ExtrudeGeometry acerta o sentido do contorno sozinha) */
    const g = new T.ExtrudeGeometry(s, { depth: W, bevelEnabled: false }); g.translate(0, 0, -W / 2); g.rotateY(-Math.PI / 2);
    return g;
  }
  /** [278ª] geometrias da TAMPA do passa-fios (usadas no tampo da mesa 28 e no objeto avulso "Tampa de passa-fios"): disco Ø 7 cm × 2 mm com o
   *  recorte em arco (voltado para −z), a saia Ø 5,3 × 1 cm (parede de 2 mm, aberta no recorte) e o pino pequeno por dentro (fotos). Origem:
   *  centro do disco (o disco desce 2 mm a partir dela; a saia é centrada na sua altura). */
  function geoTampaPF(T, sx, sy, sz) {
    sx = sx || 1; sy = sy || 1; sz = sz || 1;
    const Rf = 0.035, rn = 0.035, dn = Rf - 0.021 + rn, sh = new T.Shape(), nA = 48, cen = [0, -dn], inside = (x, y) => Math.hypot(x - cen[0], y - cen[1]) < rn;
    const pts = []; for (let k = 0; k <= nA; k++) { const a = k / nA * TAU, x = Math.cos(a) * Rf, y = Math.sin(a) * Rf; if (!inside(x, y)) pts.push([x, y]); else pts.push([cen[0] + (x - cen[0]) / Math.hypot(x - cen[0], y - cen[1]) * rn, cen[1] + (y - cen[1]) / Math.hypot(x - cen[0], y - cen[1]) * rn]); }
    pts.forEach(([x, y], i) => (i ? sh.lineTo(x * sx, y * sz) : sh.moveTo(x * sx, y * sz))); sh.closePath();
    const disco = new T.ExtrudeGeometry(sh, { depth: 0.002 * sy, bevelEnabled: false, curveSegments: 8 }); disco.rotateX(Math.PI / 2);   /* y do shape → +z; a espessura desce */
    const meia = Math.acos(Math.max(-1, Math.min(1, (0.0265 * 0.0265 + dn * dn - rn * rn) / (2 * 0.0265 * dn))));
    const saia = new T.CylinderGeometry(0.0265, 0.0265, 0.01, 28, 1, true, Math.PI + meia, TAU - 2 * meia); saia.scale(sx, sy, sz);
    const saiaIn = new T.CylinderGeometry(0.0245, 0.0245, 0.01, 28, 1, true, Math.PI + meia, TAU - 2 * meia); saiaIn.scale(-sx, sy, sz);   /* face de dentro (2 mm) */
    const pino = new T.CylinderGeometry(0.0018, 0.0022, 0.006, 10); pino.translate(0.008, 0, 0.006); pino.scale(sx, sy, sz);
    return { disco, saia, saiaIn, pino };
  }
  function mesa28(P, c) {
    const { K, T, cor } = c, obj = c.obj, M = mk(P, c, M28.w, M28.h, M28.d), sx = M.sx, sy = M.sy, sz = M.sz, smin = Math.min(sx, sz);
    const tampoM = K.plastico(cor || 0xdcdcd8, 0.5), chapa = K.pintado(0xcfcfca), chapaE = K.pintado(0xb9b9b4), plast = K.plastico(0xd2d0c8, 0.55), escuro = K.plastico(0x202022, 0.8), pezinho = K.plastico(0x8e8e8a, 0.6);
    const H = 0.74, e = 0.025, W2 = 0.60, D2 = 0.35, yT0 = H - e;
    /* tampo com os 2 furos dos passa-fios (furo Ø 5,8 cm para o anel)
       [278ª] "ao se tirar a tampa, deve poder se ver através do buraco": o tampo agora tem os FUROS DE VERDADE — miolo plano (placa com os 2
       furos, extrudada na vertical) + as duas bordas curvas (frente e fundo, 1,5 cm, o mesmo perfil de antes); saiu o disco escuro que fingia
       o fundo do furo. */
    const xF = W2 - 0.057 - 0.035, zF = D2 - 0.255 - 0.035, rFuro = 0.029, prof = 0.015;
    { const sh = new T.Shape(), Zm = D2 - prof; sh.moveTo(-W2, Zm); sh.lineTo(W2, Zm); sh.lineTo(W2, -Zm); sh.lineTo(-W2, -Zm); sh.closePath();   /* (x, −z) */
      [-1, 1].forEach((s) => { const h = new T.Path(); h.absarc(s * xF, -zF, rFuro, 0, TAU, true); sh.holes.push(h); });
      const g = new T.ExtrudeGeometry(sh, { depth: e, bevelEnabled: false, curveSegments: 40 }); g.rotateX(-Math.PI / 2); g.translate(0, yT0, 0); g.scale(sx, sy, sz); P.add(g, tampoM, 0, 0, 0, { tinta: true });
      [-1, 1].forEach((lado) => { const g2 = tampoBorda(T, 1.20, 0.70, e, prof, yT0, lado); g2.scale(sx, sy, sz); P.add(g2, tampoM, 0, 0, 0, { tinta: true }); }); }
    /* passa-fios: aba Ø 7 cm × 2 mm com 9 mm para dentro; anel de 1,9 cm dentro do furo; tampa de 2 mm com o recorte em arco (entra 2,1 cm,
       abertura ≈ 90°) e o cilindro Ø 5,3 × 1 cm (parede de 2 mm) embaixo dela */
    /* [278ª] a ESTRUTURA que fica encaixada no tampo (vista sem a tampa, pelas fotos): aba sobre o tampo + luva (anel com parede de 1,6 mm)
       que desce pelo furo até a face de baixo, com um ressalto fino por dentro, embaixo; a tampa assenta na aba e a saia dela entra na luva.
       As tampas são OBJETOS do catálogo ("Tampa de passa-fios"): E na tampa a pega (fica na mão, como as peças do PC); com ela na mão, E perto
       de um furo aberto encaixa; E longe de um furo a deixa no cenário (e E nela a pega de novo). */
    const Rf = 0.035, rIn = 0.027;
    if (c.g) c.g.userData.objRef = obj;
    /* [281ª] "segundo modelo de abertura com profundidade de 1,9 cm por cima": obj.passaFiosModelo = 'aba' (o de antes: aba Ø 7 cm sobre o
       tampo) | 'embutido' (sem aba: luva rente ao tampo, REBAIXO de 1,9 cm por cima e a tampa — menor, do diâmetro da luva — assentada no
       ressalto lá embaixo do rebaixo) */
    const emb = !!(obj && obj.passaFiosModelo === 'embutido'), REB = 0.019, yTampa = emb ? H - REB + 0.002 : H + 0.004, kT = emb ? (rIn - 0.0006) / Rf : 1;
    if (c.g) c.g.userData.pf28 = [-1, 1].map((s) => [s * xF * sx, (emb ? H - REB + 0.002 : H + 0.002) * sy, zF * sz]);   /* centros dos furos (no grupo do objeto) — encaixe da tampa na mão */
    [-1, 1].forEach((s) => {
      const cx = s * xF, cz = zF, i = s > 0 ? 1 : 0;
      P.sub(0, 0, 0, { parte: 'passafio:' + i }, (Q) => {
        if (emb) {   /* [281ª] embutido: luva rente ao tampo, rebaixo de 1,9 cm e o ressalto onde a tampa assenta */
          Q.torno([[rFuro - 0.0002, H], [rFuro - 0.0002, yT0 - 0.001], [rIn - 0.004, yT0 - 0.001], [rIn - 0.004, H - REB], [rIn, H - REB], [rIn, H - 0.0008], [rIn + 0.0008, H], [rFuro - 0.0002, H]].reverse(), cx * sx, 0, cz * sz, plast, { seg: 40 });
        } else {
          Q.torno([[rIn, H], [Rf, H], [Rf, H + 0.0015], [Rf - 0.0015, H + 0.002], [rIn, H + 0.002], [rIn, H]], cx * sx, 0, cz * sz, plast, { seg: 40 });   /* aba sobre o tampo */
          Q.torno([[rFuro - 0.0002, H], [rFuro - 0.0002, yT0 - 0.001], [rIn - 0.0016, yT0 - 0.001], [rIn - 0.0016, yT0 + 0.0015], [rIn, yT0 + 0.003], [rIn, H], [rFuro - 0.0002, H]].reverse(), cx * sx, 0, cz * sz, plast, { seg: 40 });   /* luva + ressalto de baixo */
        }
      });
      const semTampa = !!(obj && Array.isArray(obj.passaFiosSem) && obj.passaFiosSem[i]);
      if (!semTampa) P.sub(0, 0, 0, { parte: 'passafio:' + i }, (Q) => { const gs = geoTampaPF(T, sx * kT, sy, sz * kT); const y0t = yTampa - 0.002; Q.add(gs.disco, plast, cx * sx, yTampa * sy, cz * sz); if (!emb) { Q.add(gs.saia, plast, cx * sx, (y0t - 0.005) * sy, cz * sz); Q.add(gs.saiaIn, plast, cx * sx, (y0t - 0.005) * sy, cz * sz); } Q.add(gs.pino, plast, cx * sx, (y0t - 0.003) * sy, cz * sz); });   /* [281ª] no embutido a tampa é do Ø da luva e fica no fundo do rebaixo */
    });
    /* pernas de chapa: 20 cm (6 + 8 + 6, a faixa do meio saliente) × 2,5 cm, perto das laterais */
    const xL = W2 - 0.045, wP = 0.20, eP = 0.025, yPe = 0.018 + 0.03, zPF = 0.285 - 0.138, zPT = zPF - wP;   /* frente da perna a 13,8 cm da ponta do pé */
    [-1, 1].forEach((s) => {
      const x = s * xL, dentro = -s;
      M.box(x - eP / 2, x + eP / 2, yPe, yT0, zPT, zPT + 0.06, chapa, { tinta: true });
      M.box(x - eP / 2, x + eP / 2, yPe, yT0, zPF - 0.06, zPF, chapa, { tinta: true });
      M.box(x - eP / 2 - 0.004, x + eP / 2 + 0.004, yPe, yT0, zPT + 0.06, zPF - 0.06, chapa, { tinta: true });   /* faixa do meio (8 cm), saliente */
      [zPT + 0.06, zPF - 0.06].forEach((z) => M.box(x - eP / 2 - 0.0045, x + eP / 2 + 0.0045, yPe, yT0, z - 0.0012, z + 0.0012, chapaE));   /* vincos entre as faixas */
      /* recortes da chapa na face de dentro: embaixo 4,5 × 2; em cima o "T" (8 × 1,3 + 4,5 × 2) */
      const xi = x + dentro * (eP / 2 + 0.0045 + 0.0004), zc = (zPT + zPF) / 2;
      /* [275ª] recorte de baixo: 4,5 cm na horizontal × 2 cm, rente à parte de baixo da perna; "T" de cima: a barra (8 × 1,3) a 2 cm do tampo e a
         haste com a maior medida na horizontal (4,5 × 2) logo abaixo */
      M.box(xi - 0.0006, xi + 0.0006, yPe, yPe + 0.02, zc - 0.0225, zc + 0.0225, escuro);
      M.box(xi - 0.0006, xi + 0.0006, yT0 - 0.02 - 0.013, yT0 - 0.02, zc - 0.04, zc + 0.04, escuro);
      M.box(xi - 0.0006, xi + 0.0006, yT0 - 0.033 - 0.02, yT0 - 0.033, zc - 0.0225, zc + 0.0225, escuro);
      /* pé em "T" invertido: 57 × 5,7 (largura) × 3 cm (altura), ponteiras de 2,6 cm arredondadas, pezinhos de 1,8 cm */
      const z0 = zPF + 0.138 - 0.57, z1 = zPF + 0.138;
      /* [275ª] "as extremidades dos pés são 1 mm mais largas que o pé e o cobrem, não algo encostado": o pé vai por baixo da ponteira, que é uma capa
         1 mm maior de cada lado (e por cima), com a ponta arredondada */
      M.box(x - 0.0285, x + 0.0285, 0.018, 0.048, z0 + 0.012, z1 - 0.012, chapa, { r: 0.008, tinta: true });
      [[z0, z0 + 0.026], [z1 - 0.026, z1]].forEach(([a, b]) => M.box(x - 0.0295, x + 0.0295, 0.0172, 0.049, a, b, plast, { r: 0.012 }));
      [z0 + 0.03, z1 - 0.03].forEach((z) => P.cil(0.012 * smin, 0.014 * smin, 0.018 * sy, x * sx, 0.009 * sy, z * sz, pezinho, { seg: 14 }));
    });
    /* [272ª] tábua sob o tampo, 37,2 cm × 1,5 cm, de uma perna à outra (não no ar): fica no meio da faixa de 6 cm da perna mais perto da
       frente da mesa (perna = 6 + 8 + 6 cm de medida lateral) */
    const zTb = zPF - 0.03;
    M.box(-xL + eP / 2, xL - eP / 2, yT0 - 0.372, yT0, zTb - 0.0075, zTb + 0.0075, tampoM, { tinta: true });
  }

  // ═══════════════════════════════ MESA 29 — HEXAGONAL ═══════════════════════════════
  const L29 = 0.615, M29 = { w: 2 * L29, d: Math.sqrt(3) * L29, h: 0.783 };
  function mesa29(P, c) {
    const { K, T, cor } = c, M = mk(P, c, M29.w, M29.h, M29.d), sx = M.sx, sy = M.sy, sz = M.sz;
    const mad = K.madeira(cor || 0xa8703c), madE = K.madeira(0x8a5a2e), H = 0.783, e = 0.02, yT0 = H - e;
    /* tampo hexagonal (vértices em ±x) */
    const sh = new T.Shape(); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3, x = Math.cos(a) * L29 * sx, z = Math.sin(a) * L29 * sz; if (k) sh.lineTo(x, -z); else sh.moveTo(x, -z); } sh.closePath();
    P.extrudar(sh, e * sy, 0, (yT0 + e / 2) * sy, 0, mad, { rx: -Math.PI / 2, tinta: true, bisel: 0.0015 });
    /* pé em cruz: 4 folhas de 2 cm giradas de 90°; 26 cm da ponta de uma folha à folha do lado → cada folha sai 27 cm do centro */
    const Lf = 0.26 + 0.01;
    M.box(-Lf, Lf, 0, yT0, -0.01, 0.01, mad, { tinta: true });
    M.box(-0.01, 0.01, 0, yT0, -Lf, -0.01, mad, { tinta: true }); M.box(-0.01, 0.01, 0, yT0, 0.01, Lf, mad, { tinta: true });
    /* [272ª] DUAS caixas em "U" sob o tampo, cada uma perto de uma ponta do mesmo lado (o da frente, +z): seção de 6 cm (3,2 de vão + 2 laterais
       de 1,4 cm) × 3,4 cm (fundo do U de 1,5 cm + vão de 1,9), com 10,2 cm de comprimento do lado para dentro e o vão aberto para fora */
    const zA = Math.sqrt(3) / 2 * L29, ze = zA - 0.005, zi = ze - 0.102, yU = yT0 - 0.034, xU = L29 / 2 - 0.05;
    [-1, 1].forEach((k) => {
      const x = k * xU;
      M.box(x - 0.03, x - 0.016, yU, yT0, zi, ze, madE);           /* lateral de 1,4 cm */
      M.box(x + 0.016, x + 0.03, yU, yT0, zi, ze, madE);           /* lateral de 1,4 cm */
      M.box(x - 0.016, x + 0.016, yU, yU + 0.015, zi, ze, madE);   /* fundo do U, 1,5 cm */
    });
  }

  // ─────────────────────────── registro ───────────────────────────
  function addModelos(tipo, modelos) { const d = REG[tipo]; if (!d) return; Object.assign(d.modelos, modelos); }
  addModelos('mesa', {
    real_mesa27: { rotulo: 'Mesa 27 — redonda Ø 174,5 cm, 5 pernas cilíndricas Ø 7,5 cm (4 + centro), hastes em "X" e contorno arredondado', info: 'Topo a 73,5 cm; tampo 2,5 cm; hastes Ø 2,5 × 47 cm; barras 2 × 3 cm sob o tampo; pés de 1,2 cm', w: M27.w, d: M27.d, h: M27.h, build: mesa27 },
    real_mesa28: { rotulo: 'Mesa 28 — de metal e compensado 120 × 70 cm, 2 passa-fios com tampa, pernas de chapa de 20 cm e pés em "T"', info: 'Topo a 74 cm; contorno curvo de 1,5 cm na frente e no fundo; tábua de 37,2 cm sob o tampo', w: M28.w, d: M28.d, h: M28.h, build: mesa28 },
    real_mesa29: { rotulo: 'Mesa 29 — hexagonal de madeira (lado 61,5 cm), pé em cruz e duas caixas em "U" sob uma lateral', info: 'Topo a 78,3 cm; tampo 2 cm; folhas do pé de 2 cm, 26 cm entre a ponta de uma e a folha do lado', w: M29.w, d: M29.d, h: M29.h, build: mesa29 },
  });
  /* números nas mesas que ainda não tinham: Mesa 30 a 36 — renomeadas na fonte (js/objetos/od-mobiliario.js) */
  const NUM = { escritorio120: 30, escritorio160: 31, em_L: 32, reuniao_redonda: 33, reuniao_8: 34, jantar: 35, centro: 36 };
  /* [272ª] "Para todas as mesas que são L e as pontas deste L são diferentes, deve ser possível selecionar o lado": Mesa 10 (bloco comprido
     de um lado, quadrado do outro) e Mesa 19 (ponta reta e ponta em meia-circunferência). O modelo ganha ladoL = { a, b } (os dois lados,
     como na foto e espelhado); obj.ladoL = 'espelhado' é aplicado no ObjDet (espelho da geometria e do vão da pegada). */
  const LADOS = {
    real_mesa10: { a: 'Bloco comprido à esquerda, quadrado à direita (como na foto)', b: 'Bloco comprido à direita, quadrado à esquerda' },
    real_mesa19: { a: 'Ponta reta à esquerda, meia-circunferência à direita (como na foto)', b: 'Ponta reta à direita, meia-circunferência à esquerda' },
  };
  Object.keys(LADOS).forEach((k) => { const m = REG.mesa && REG.mesa.modelos[k]; if (m) m.ladoL = LADOS[k]; });
  (function () {
    const d = REG.mesa; if (!d) return;
    const h0 = d.painelExtra, w0 = d.wireExtra, mod = (obj) => d.modelos[OD.modeloDe(obj)];
    d.painelExtra = (obj) => {
      const prev = h0 ? (h0(obj) || '') : '', m = mod(obj); if (!m || !m.ladoL) return prev;
      const esp = obj.ladoL === 'espelhado';
      return prev + '<div class="map-panel-section od-lado-l"><div class="map-panel-section-title">↔️ Lado do "L"</div>'
        + '<label class="map-panel-field" title="As pontas deste L são diferentes: escolha de que lado fica cada uma (o tampo, os pés e o vão trocam de lado)"><span>Lado</span><select id="od-lado-l">'
        + '<option value=""' + (esp ? '' : ' selected') + '>' + m.ladoL.a + '</option><option value="espelhado"' + (esp ? ' selected' : '') + '>' + m.ladoL.b + '</option></select></label></div>';
    };
    d.wireExtra = (panel, obj, ctx, salvar) => {
      if (w0) w0(panel, obj, ctx, salvar);
      const sel = panel.querySelector('#od-lado-l'); if (sel) sel.addEventListener('change', () => salvar({ ladoL: sel.value || undefined }));
    };
  })();
  /* [275ª] Mesa 28: colocar e retirar as 2 tampas dos passa-fios — painel "🔌 Passa-fios" e E/duplo clique na tampa (ou no furo aberto) */
  function gravar28(o, patch) {
    const V = window.View3D, MV = window.MapView, vistos = new Set();
    [V && V._map, MV && MV._map].forEach((map) => { if (!map || vistos.has(map)) return; vistos.add(map); (map.objects || []).forEach((x) => { if (x.id === o.id && x !== o) Object.assign(x, JSON.parse(JSON.stringify(patch))); }); });
    Object.assign(o, JSON.parse(JSON.stringify(patch)));
    try { const eng = V && V._engine, oo = V && V._map && (V._map.objects || []).find((x) => x.id === o.id); if (eng && oo) eng.rebuildObjectIncremental(oo); } catch (e) { console.warn('[mesa 28]', e); }
    try { if (V && V._map && window.DB) DB.saveMap(V._map); } catch (e) { /* ignora */ }
  }
  const semDe = (o) => [0, 1].map((i) => !!(Array.isArray(o.passaFiosSem) && o.passaFiosSem[i]));
  (function () {
    const d = REG.mesa; if (!d) return;
    const h0 = d.painelExtra, w0 = d.wireExtra, eh28 = (obj) => OD.modeloDe(obj) === 'real_mesa28';
    d.painelExtra = (obj) => {
      const prev = h0 ? (h0(obj) || '') : ''; if (!eh28(obj)) return prev; const sem = semDe(obj);
      return prev + '<div class="map-panel-section"><div class="map-panel-section-title">🔌 Passa-fios</div>'
        + '<label class="map-panel-field"><span>Modelo do passa-fios</span><select data-pfm>' + [['aba', 'Com aba Ø 7 cm sobre o tampo'], ['embutido', 'Embutido — rebaixo de 1,9 cm por cima']].map(([v, t]) => '<option value="' + v + '"' + ((obj.passaFiosModelo || 'aba') === v ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label>'   /* [281ª] */
        + ['Tampa do passa-fios da esquerda', 'Tampa do passa-fios da direita'].map((t, i) => '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" data-pf="' + i + '"' + (sem[i] ? '' : ' checked') + ' style="width:auto"><span>' + t + '</span></label>').join('')
        + '<div style="font-size:11px;opacity:.75">No 3D: E ou duplo clique na tampa retira; no furo aberto, coloca de volta.</div></div>';
    };
    d.wireExtra = (panel, obj, ctx, salvar) => {
      if (w0) w0(panel, obj, ctx, salvar); if (!eh28(obj)) return;
      const pfm = panel.querySelector('[data-pfm]'); if (pfm) pfm.addEventListener('change', () => salvar({ passaFiosModelo: pfm.value }));   /* [281ª] */
      panel.querySelectorAll('[data-pf]').forEach((cb) => cb.addEventListener('change', () => { const sem = semDe(obj); sem[+cb.dataset.pf] = !cb.checked; salvar({ passaFiosSem: sem }); }));
    };
  })();
  function ganchoPassaFios() {
    const I = window.Interacao; if (!I || !I.registrar) return false; if (I._pf275) return true; I._pf275 = true;
    I.registrar({ id: 'mesa28-passafios', prioridade: 26, alvo(mi, view) {
      const o = mi.obj; if (!o || o.tipo !== 'mesa' || OD.modeloDe(o) !== 'real_mesa28' || !mi.parte || mi.parte.indexOf('passafio:') !== 0) return null;
      const i = +mi.parte.split(':')[1] ? 1 : 0, sem = semDe(o), lado = i ? 'da direita' : 'da esquerda';
      /* [278ª] "as tampas devem ser objetos do catálogo; assim como se pega peças de dentro do PC e se coloca em outro lugar": E na tampa a
         pega (fica na mão — js/objetos/mao-itens.js); com uma tampa na mão, E perto de um furo aberto encaixa; longe, a deixa no cenário */
      if (window.MaoItens) {
        if (!sem[i]) return { rotulo: 'pegar a tampa do passa-fios ' + lado, executar: () => { sem[i] = true; gravar28(o, { passaFiosSem: sem }); MaoItens.segurar(view || window.View3D, 'tampa-passa-fios', { modelo: 'padrao' }, { desfazer: () => { const s2 = semDe(o); s2[i] = false; gravar28(o, { passaFiosSem: s2 }); } }); } };
        return { rotulo: 'passa-fios ' + lado + ' sem tampa', executar: () => { if (window.Utils && Utils.toast) Utils.toast('Pegue uma tampa de passa-fios (E nela) e, com ela na mão, aperte E perto do furo para encaixá-la.', { duration: 2400 }); } };
      }
      return { rotulo: (sem[i] ? 'colocar' : 'retirar') + ' a tampa do passa-fios ' + lado, executar: () => { sem[i] = !sem[i]; gravar28(o, { passaFiosSem: sem }); } };
    } });
    return true;
  }
  if (!ganchoPassaFios()) { document.addEventListener('DOMContentLoaded', ganchoPassaFios); setTimeout(ganchoPassaFios, 1500); }
  window.MobiliarioReal7 = { mesa27, mesa28, mesa29, M27, M28, M29, NUM, LADOS, geoTampaPF, gravar28, semDe };   /* [278ª] + geoTampaPF, gravar28, semDe (tampa avulsa / mão) */
})();
