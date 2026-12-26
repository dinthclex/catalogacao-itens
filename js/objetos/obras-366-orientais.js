/* js/objetos/obras-366-orientais.js — [366ª, lote 9] OBRAS PERSAS, MOGÓIS, TIMÚRIDAS E OTOMANAS: Taj Mahal, Túmulo de Humayun,
 * Itimad-ud-Daulah ("Baby Taj"), Mesquita do Xá (Isfahan), Praça Registan (Samarcanda) e Mesquita Azul (Istambul).
 * 3 níveis de detalhe cada (js/objetos/obras-366-base.js). Medidas e fontes: nota de pesquisa 245. JavaScript global, sem módulos. */
(function () {
  'use strict';
  const O = window.Obras366; if (!O) return;
  const TAU = Math.PI * 2;
  const duplo = (c, m) => { const k = '_ob366dupla'; if (m[k]) return m[k]; const n = m.clone(); n.side = c.T.DoubleSide; m[k] = n; return n; };

  /* ── iwan / pishtaq com porta no fundo: parede da frente com o arco, nicho de profundidade p e o fundo com porta (nível ≤ 1) ── */
  function pishtaq(Q, m, x, y, z, ry, w, h, p, wa, ha, nv, porta) {
    const T = Q.T, cs = Math.cos(ry), sn = Math.sin(ry), L = (u, v) => [x + u * cs + v * sn, z - u * sn + v * cs], e = 1.2;
    O.paredeVaos(Q, m.moldura, x, y, z, ry, w, h, e, [[0, 0, wa, ha, nv === 0 ? 'persa' : 'ogival']]);
    if (nv === 2) { const [bx, bz] = L(0, -p / 2); Q.caixa(wa, ha, p, bx, y + ha / 2, bz, m.nicho, { ry, semArred: true }); return; }
    const [fx, fz] = L(0, -p); O.paredeVaos(Q, m.nicho, fx, y, fz, ry, wa + 0.4, ha, 0.8, porta ? [[0, 0, Math.min(3.4, wa * 0.36), Math.min(6.5, ha * 0.3), 'persa']] : []);
    [-1, 1].forEach((s) => { const [sx, sz] = L(s * (wa / 2 + (w - wa) / 4), -p / 2); Q.caixa((w - wa) / 2, h, p, sx, y + h / 2, sz, m.cheio || m.moldura, { ry, semArred: true }); });
    const [tx, tz] = L(0, -p / 2); Q.caixa(wa, h - ha * 0.98, p, tx, y + ha * 0.98 + (h - ha * 0.98) / 2, tz, m.cheio || m.moldura, { ry, semArred: true });
    /* meia-abóbada do nicho (com muqarnas no nível 0) */
    const g = new T.CylinderGeometry(wa / 2, wa / 2, p, nv === 0 ? 16 : 8, 1, true, 0, Math.PI); g.rotateZ(Math.PI / 2); g.scale(1, (ha * 0.3) / (wa / 2), 1); O.inverter(g); g.computeVertexNormals();
    Q.add(g, m.nicho, tx, y + ha * 0.7, tz, { ry: ry + Math.PI / 2 });
    if (nv === 0 && m.muqarnas) {
      /* [378ª] "partes voando": os alvéolos (muqarnas) pairavam soltos no nicho. Agora há a semicúpula do fundo e cada fileira está nela */
      const gs = new T.SphereGeometry(1, 14, 6, 0, Math.PI, 0, Math.PI / 2); gs.scale(wa / 2, ha * 0.3, -p * 0.45); gs.computeVertexNormals(); { const [qx, qz] = L(0, -p * 0.55); Q.add(gs, m.muqarnas, qx, y + ha * 0.7, qz, { ry }); }
      for (let f = 0; f < 3; f++) { const nf = 5 + f * 2, k = 0.9 - f * 0.22; for (let i = 0; i < nf; i++) { const a = Math.PI * (i + 0.5) / nf, [cx, cz] = L(Math.cos(a) * wa / 2 * k, -p * (0.55 + 0.45 * Math.sqrt(1 - k * k)) + 0.1); Q.caixa(wa / nf * 0.8 * k, 0.7, 0.7, cx, y + ha * 0.7 + Math.sin(a) * ha * 0.3 * k, cz, m.muqarnas, { ry: ry - (a - Math.PI / 2) * 0.6, semArred: true }); } } }
    if (nv === 0 && m.faixa) { const [bx, bz] = L(0, 0.62); Q.caixa(wa + 2.4, 1.1, 0.06, bx, y + ha + 1.0, bz, m.faixa, { ry, semArred: true }); [-1, 1].forEach((s) => { const [qx, qz] = L(s * (wa / 2 + 1.2), 0.62); Q.caixa(1.1, ha + 1.5, 0.06, qx, y + (ha + 1.5) / 2, qz, m.faixa, { ry, semArred: true }); }); }
  }
  /** nichos cegos em dois andares numa face (arco desenhado em material escuro, 5 cm à frente da parede) */
  function nichos(Q, mat, O0, U, w, h, nv) {
    if (nv === 2) return; const n = [U[2], 0, -U[0]], dois = h > 12;
    const pts = O.arcoPts(w * 0.72, (dois ? h / 2 : h) * 0.78 - w * 0.36, 'persa', nv === 0 ? 8 : 4).map((p) => [p[0], p[1]]);
    (dois ? [0.06, 0.53] : [0.08]).forEach((f) => O.face(Q, mat, [O0[0] + n[0] * 0.06, O0[1] + h * f, O0[2] + n[2] * 0.06], U, [0, 1, 0], pts));
  }


  /* ── corpo com pátio feito de blocos, com aberturas nos eixos (iwans): gaps = { n|s|w|e: [meia largura, prof. do nicho, 'porta'|'fechar'|'sala'|null] }
     n = lado −z do pátio, s = +z, w = −x, e = +x. 'porta': atrás do nicho, um corredor de 4 m até fora; 'portaFora': o nicho é do lado de fora (portal) e o corredor vai do pátio até ele; 'fechar': bloco atrás do nicho;
     'sala': o vão inteiro fica livre (uma sala), fechado só por fora com 2 m de parede e coberto por laje. ── */
  function corpoPatio(Q, mat, X0, X1, Z0, Z1, cx0, cx1, cz0, cz1, H, gaps) {
    const bx = (a0, a1, b0, b1, y0, y1) => { if (a1 - a0 > 0.05 && b1 - b0 > 0.05 && y1 - y0 > 0.05) Q.caixa(a1 - a0, y1 - y0, b1 - b0, (a0 + a1) / 2, (y0 + y1) / 2, (b0 + b1) / 2, mat, { semArred: true }); };
    const mx = (cx0 + cx1) / 2, mz = (cz0 + cz1) / 2;
    const banda = (lado) => { const g = gaps[lado], horiz = lado === 'n' || lado === 's';
      /* faixa: ao longo (u) e através (v, do pátio para fora) */
      const u0 = horiz ? X0 : cz0, u1 = horiz ? X1 : cz1, um = horiz ? mx : mz, vIn = lado === 'n' ? cz0 : lado === 's' ? cz1 : lado === 'w' ? cx0 : cx1, vOut = lado === 'n' ? Z0 : lado === 's' ? Z1 : lado === 'w' ? X0 : X1, sg = Math.sign(vOut - vIn);
      const put = (a0, a1, d0, d1, y0, y1) => { const v0 = vIn + sg * d0, v1 = vIn + sg * d1, b0 = Math.min(v0, v1), b1 = Math.max(v0, v1); if (horiz) bx(a0, a1, b0, b1, y0, y1); else bx(b0, b1, a0, a1, y0, y1); };
      const prof = Math.abs(vOut - vIn);
      if (!g) { put(u0, u1, 0, prof, 0, H); return; }
      const [hw, pn, tipo] = g; put(u0, um - hw, 0, prof, 0, H); put(um + hw, u1, 0, prof, 0, H);
      if (tipo === 'fechar') put(um - hw, um + hw, pn, prof, 0, H);
      else if (tipo === 'porta') { put(um - hw, um - 2, pn, prof, 0, H); put(um + 2, um + hw, pn, prof, 0, H); put(um - 2, um + 2, pn, prof, 7, H); }
      else if (tipo === 'portaFora') { const e = prof - pn; put(um - hw, um - 2, 0, e, 0, H); put(um + 2, um + hw, 0, e, 0, H); put(um - 2, um + 2, 0, e, 7, H); }
      else if (tipo === 'sala') { const pw = g[3] || 6; put(um - hw, um + hw, prof - 2, prof, 0, H); put(um - hw, um + hw, 0, prof, H - 1, H); put(um - hw, um - pw, 0, pn, 0, H - 1); put(um + pw, um + hw, 0, pn, 0, H - 1); }
    };
    ['n', 's', 'w', 'e'].forEach(banda);
  }
  /** arcadas cegas em 2 andares nas faces do pátio, interrompidas nos iwans (gaps) */
  function arcadas(Q, mat, cx0, cx1, cz0, cz1, H, gaps, nv, passo, aw, ah) {
    if (nv === 2) return; const mx = (cx0 + cx1) / 2, mz = (cz0 + cz1) / 2;
    [['n', cz0, 0], ['s', cz1, Math.PI], ['w', cx0, Math.PI / 2], ['e', cx1, -Math.PI / 2]].forEach(([lado, v, r]) => {
      const horiz = lado === 'n' || lado === 's', a0 = horiz ? cx0 : cz0, a1 = horiz ? cx1 : cz1, am = horiz ? mx : mz, g = gaps[lado], segs = g ? [[a0, am - g[0]], [am + g[0], a1]] : [[a0, a1]];
      segs.forEach(([s0, s1]) => { const L = s1 - s0; if (L < 1) return; const c = (s0 + s1) / 2, vs = []; if (nv === 0) for (let i = 0; i < Math.floor(L / passo); i++) { const u = -L / 2 + passo / 2 + i * passo; vs.push([u, 0.4, aw, ah, 'persa'], [u, H / 2 + 0.4, aw, ah * 0.92, 'persa']); }
        const off = 0.45, x = horiz ? c : v + (lado === 'w' ? off : -off), z = horiz ? v + (lado === 'n' ? off : -off) : c; O.paredeVaos(Q, mat, x, 0, z, r, L, H, 0.6, vs); });
    });
  }

  /* ═════════════ MAUSOLÉU MOGOL (hasht bihisht): planta quadrada de cantos chanfrados, 4 pishtaqs, câmara octogonal, cúpula dupla ═════════════
     P: { S lado, ch chanfro, H altura da fachada, hw meia largura do pishtaq, aw/ah arco, p nicho, cH altura da câmara até a nascente da
     cúpula interna, y0 base, zc centro, drum [r,h], cup [r,h,tipo], fin, chh [[x,z,r,h]], m {fachada, moldura, nicho, cheio, interno, piso,
     cupula, faixa, muqarnas, nichoEsc, jali, ouro} } */
  function mausoleu(Q, c, nv, P) {
    const { S, ch, H, hw, aw, ah, p, cH, y0, zc, m } = P, s = S / 2, T = Q.T, seg = nv === 0 ? 32 : nv === 1 ? 16 : 8;
    if (nv === 2) { /* longe: o volume e a cúpula */
      const oct = [[-s + ch, -s], [s - ch, -s], [s, -s + ch], [s, s - ch], [s - ch, s], [-s + ch, s], [-s, s - ch], [-s, -s + ch]].map(([x, z]) => [x, z + zc]);
      O.prisma(Q, m.fachada, oct, y0, y0 + H); [0, 1, 2, 3].forEach((k) => { const a = k * Math.PI / 2, x = Math.sin(a) * (s + 0.3), z = zc + Math.cos(a) * (s + 0.3); Q.caixa(aw, ah, 0.4, x, y0 + ah / 2, z, m.nicho, { ry: a, semArred: true }); });
    } else {
      /* blocos de canto (pentágonos) */
      [[1, 1], [1, -1], [-1, -1], [-1, 1]].forEach(([sx, sz]) => {
        let pts = [[hw, s], [s - ch, s], [s, s - ch], [s, hw], [hw, hw]].map(([x, z]) => [sx * x, zc + sz * z]); if (sx * sz < 0) pts = pts.reverse(); O.prisma(Q, m.fachada, pts, y0, y0 + H);
        /* nichos: chanfro e as duas faces ao lado do pishtaq */
        const A = [sx * (s - ch), zc + sz * s], B = [sx * s, zc + sz * (s - ch)], mid = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], Lc = Math.hypot(B[0] - A[0], B[1] - A[1]); let U = [(B[0] - A[0]) / Lc, 0, (B[1] - A[1]) / Lc]; if (U[2] * sx - U[0] * sz > 0) U = [-U[0], 0, -U[2]];
        nichos(Q, m.nichoEsc, [mid[0], y0, mid[1]], U, Lc, H, nv);
        const wl = s - ch - hw; nichos(Q, m.nichoEsc, [sx * (hw + wl / 2), y0, zc + sz * s], [sz > 0 ? 1 : -1, 0, 0], wl, H, nv); nichos(Q, m.nichoEsc, [sx * s, y0, zc + sz * (hw + wl / 2)], [0, 0, sx > 0 ? -1 : 1], wl, H, nv);
      });
      /* os 4 pishtaqs + passagem até a câmara */
      [0, 1, 2, 3].forEach((k) => { const a = k * Math.PI / 2, fx = Math.sin(a), fz = Math.cos(a);
        pishtaq(Q, m, fx * s, y0, zc + fz * s, a, 2 * hw, H + 2.5, p, aw, ah, nv, true);
        const dz = s - p - hw; if (dz > 0.2) { const cx = fx * (hw + dz / 2), cz = zc + fz * (hw + dz / 2); [-1, 1].forEach((u) => { const ox = Math.cos(a) * u * (hw + 1.7) / 2, oz = -Math.sin(a) * u * (hw + 1.7) / 2; Q.caixa(hw - 1.7, H, dz, cx + ox, y0 + H / 2, cz + oz, m.fachada, { ry: a, semArred: true }); }); Q.caixa(3.4, H - 6.5, dz, cx, y0 + 6.5 + (H - 6.5) / 2, cz, m.fachada, { ry: a, semArred: true }); }
      });
      /* câmara octogonal: cantos, piso, cúpula interna e a laje acima dela */
      const kk = hw * 0.586; [[1, 1], [1, -1], [-1, -1], [-1, 1]].forEach(([sx, sz]) => { let t = [[sx * hw, zc + sz * hw], [sx * (hw - kk), zc + sz * hw], [sx * hw, zc + sz * (hw - kk)]]; if (sx * sz > 0) t = t.reverse(); O.prisma(Q, m.interno, t, y0, y0 + cH); });
      Q.caixa(2 * hw, 0.1, 2 * hw, 0, y0 + 0.05, zc, m.piso, { semArred: true });
      O.cupula(Q, duplo(c, m.interno), 0, y0 + cH, zc, hw, Math.min(hw, H - cH - 1.2), 'hemi', seg, true);
      Q.add(new T.RingGeometry(hw * 0.92, hw * 1.08, 8, 1, Math.PI / 8).rotateX(Math.PI / 2), m.interno, 0, y0 + cH, zc);
      Q.caixa(2 * hw, 1.0, 2 * hw, 0, y0 + H - 0.5, zc, m.fachada, { semArred: true });
      if (nv === 0) {
        /* cenotáfios dentro da tela de jali octogonal; lâmpada pendente */
        const rj = hw * 0.55; for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU, L = 2 * rj * Math.tan(Math.PI / 8); if (i === 0) continue; Q.caixa(L, 2.4, 0.12, Math.sin(a) * rj, y0 + 1.2, zc + Math.cos(a) * rj, m.jali, { ry: a, semArred: true }); }
        (P.cenot || [[0, 0]]).forEach(([dx, dz], i) => { Q.caixa(1.3, 0.55, 2.6, dx, y0 + 0.28, zc + dz, m.moldura, { semArred: true }); Q.caixa(1.0, 0.45, 2.3, dx, y0 + 0.78, zc + dz, m.faixa || m.moldura, { semArred: true }); if (i === 1) Q.caixa(0.3, 0.3, 0.9, dx, y0 + 1.15, zc + dz - 0.4, m.moldura, { semArred: true }); });
        O.cabo(Q, c.K.metal(0x8a6a30, 0.4), [0, y0 + cH + Math.min(hw, H - cH - 1.2) + 0.1, zc], [0, y0 + 5.5, zc], 0.03, 4); Q.esfera(0.45, 0, y0 + 5.2, zc, c.K.emissor(0xffd9a0, 1.4), { seg: 10 });
      }
    }
    /* tambor, cúpula externa, remate e chhatris */
    const [rd, hd] = P.drum, [rc, hc, tc] = P.cup, yT = y0 + H;
    Q.cil(rd, rd, hd, 0, yT + hd / 2, zc, m.fachada, { seg });
    if (nv <= 1 && P.drumAneis) Q.cil(rd + 0.25, rd + 0.25, 0.6, 0, yT + hd - 0.3, zc, m.faixa || m.moldura, { seg });
    O.cupula(Q, m.cupula, 0, yT + hd, zc, rc, hc, tc, seg);
    const yF = yT + hd + hc; if (nv <= 1) { Q.torno([[0.01, 0], [1.6, 0.3], [1.1, 1.4], [0.5, 1.6], [0.6, 2.1], [0.2, 2.4], [0.01, 2.5]], 0, yF - 0.3, zc, m.ouro, { seg: nv === 0 ? 12 : 6 }); Q.cil(0.12, 0.2, P.fin - 2.3, 0, yF + 2.2 + (P.fin - 2.3) / 2, zc, m.ouro, { seg: 6 }); if (nv === 0) Q.toro(0.5, 0.08, 0, yF + P.fin - 0.4, zc, m.ouro, { seg: 12, segT: 4, arco: Math.PI * 1.5, rz: Math.PI * 0.25 }); }
    (P.chh || []).forEach(([x, z, r, h]) => O.chhatri(Q, { fuste: m.chhFuste || m.fachada, cupula: m.chhCupula || m.cupula, ouro: m.ouro }, x, yT, zc + z, r, h, nv));
  }
  /** jardim persa (charbagh): grama em 4 quadras, canais em cruz, tanque central e caminhos */
  function charbagh(Q, c, nv, x0, z0, W, D, opc) {
    opc = opc || {}; const caminho = O.M(c, opc.caminho || 'arenito'), larg = opc.canal || 3;
    Q.caixa(W, 0.3, D, x0, 0.15, z0, caminho, { semArred: true });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => { const w = W / 2 - larg / 2 - 7, d = D / 2 - larg / 2 - 7; Q.caixa(w, 0.15, d, x0 + sx * (w / 2 + larg / 2 + 4), 0.38, z0 + sz * (d / 2 + larg / 2 + 4), O.M(c, 'grama'), { semArred: true });
      if (nv === 0 && opc.arvores) for (let i = 0; i < 6; i++) { const tx = x0 + sx * (larg / 2 + 8 + (i % 3) * (w - 8) / 2.2), tz = z0 + sz * (larg / 2 + 8 + Math.floor(i / 3) * (d - 8) / 1.2); Q.cil(0.25, 0.3, 4, tx, 2.3, tz, c.K.madeira(0x5a3d25), { seg: 5 }); Q.esfera(2.0, tx, 5.5, tz, c.K.planta(0x2f6b2f), { seg: 7, segV: 5 }); } });
    if (nv <= 1) { Q.caixa(larg, 0.12, D - 8, x0, 0.33, z0, O.agua(c), { semArred: true }); Q.caixa(W - 8, 0.12, larg, x0, 0.33, z0 + (opc.zCruz || 0), O.agua(c), { semArred: true }); }
    if (opc.tanque) { const [tx, tz, tw, th] = opc.tanque; Q.caixa(tw + 2, th, tw + 2, tx, th / 2, tz, O.pedra(c, 'marmore', nv), { semArred: true }); Q.caixa(tw, 0.1, tw, tx, th + 0.02, tz, O.agua(c), { semArred: true }); if (nv === 0) for (let i = 0; i < 5; i++) Q.cil(0.06, 0.12, 1.2, tx + (i - 2) * 1.2, th + 0.6, tz, c.K.emissor(0xe8f4ff, 0.6), { seg: 6 }); }
  }

  /* ═════════════ TAJ MAHAL (Agra, 1632–1653) ═════════════
     Plinto de mármore de 95 × 95 m e 6,7 m; mausoléu de 56,6 m de lado (cantos chanfrados), pishtaqs de ~33 m; câmara octogonal com a tela de
     jali e os cenotáfios de Mumtaz Mahal e Shah Jahan (túmulos reais na cripta); cúpula interna a 24,35 m; cúpula externa "cebola" (~18 m de
     diâmetro) sobre tambor; 73 m até o remate; 4 chhatris; 4 minaretes de ~40 m nos cantos do plinto (levemente inclinados para fora);
     mesquita (oeste) e jawab (leste) de arenito vermelho com 3 cúpulas; jardim charbagh com o espelho d'água; incrustações em pietra dura. */
  function mesquitaMogol(Q, c, nv, x, z, ry, arg, marm) {
    const cs = Math.cos(ry), sn = Math.sin(ry), L = (u, v) => [x + u * cs + v * sn, z - u * sn + v * cs], W = 56, D = 23, H = 15;
    const [fx, fz] = L(0, D / 2); O.paredeVaos(Q, arg, fx, 0, fz, ry, W, H, 1.5, nv === 2 ? [] : [[0, 1.5, 9, 10.5, 'persa'], [-17, 1.5, 6, 7.5, 'persa'], [17, 1.5, 6, 7.5, 'persa'], [-25, 1.5, 3.2, 5, 'persa'], [25, 1.5, 3.2, 5, 'persa']]);
    const [bx, bz] = L(0, -1); Q.caixa(W, H, D - 3, bx, H / 2, bz, arg, { ry, semArred: true }); Q.caixa(W + 3, 1.5, D + 3, x, 0.75, z, arg, { ry, semArred: true });
    [[0, 7.2, 8.5], [-17, 5, 6], [17, 5, 6]].forEach(([u, r, h]) => { const [cx, cz] = L(u, -1); Q.cil(r, r, 2.5, cx, H + 1.25, cz, arg, { seg: nv === 0 ? 20 : 10 }); O.cupula(Q, marm, cx, H + 2.5, cz, r * 1.02, h, 'cebola', nv === 0 ? 20 : 10); });
    if (nv <= 1) [[-W / 2, D / 2], [W / 2, D / 2], [-W / 2, -D / 2], [W / 2, -D / 2]].forEach(([u, v]) => { const [cx, cz] = L(u, v); Q.cil(1.4, 1.6, H + 2, cx, (H + 2) / 2, cz, arg, { seg: 8 }); O.chhatri(Q, { fuste: arg, cupula: marm }, cx, H + 2, cz, 1.8, 6, nv); });
  }
  function taj(Q, c, nv) {
    const { K } = c, marm = O.pedra(c, 'marmore', nv), arg = O.M(c, 'arenito'), y0 = 6.7, zc = -70;
    const m = { fachada: marm, moldura: nv === 0 ? O.M(c, 'pietraDura') : marm, nicho: marm, cheio: marm, interno: nv === 0 ? O.M(c, 'pietraDura') : marm, piso: O.M(c, 'pisoMarmore'), cupula: marm, faixa: O.M(c, 'caligrafia'), muqarnas: marm, nichoEsc: K.plastico(0xd8d2c4, 0.5), jali: nv === 0 ? O.M(c, 'jali') : marm, ouro: K.metal(0xc9a24a, 0.3), chhFuste: marm };
    /* terraço de arenito (jilaukhana) com o plinto de mármore no meio */
    Q.caixa(300, 1.5, 110, 0, 0.75, zc, arg, { semArred: true }); Q.caixa(95, y0 - 1.5, 95, 0, 1.5 + (y0 - 1.5) / 2, zc, marm, { semArred: true });
    if (nv === 0) for (let i = 0; i < 18; i++) [-1, 1].forEach((sx) => Q.caixa(3.2, 4.2, 0.1, sx * (4 + i * 2.4), 1.5 + 2.4, zc + 47.56, K.plastico(0xd4cdbd, 0.5), { semArred: true }));
    if (nv <= 1) O.escada(Q, marm, 0, 1.5, zc + 47.5 + 17 * 0.35, Math.PI, 8, 17, (y0 - 1.5) / 17, 0.35);
    mausoleu(Q, c, nv, { S: 56.6, ch: 12, H: 31.5, hw: 9, aw: 10.5, ah: 23, p: 6.5, cH: 16.4, y0, zc, m, drum: [9.2, 7.5], cup: [9.6, 22, 'cebola'], fin: 6, drumAneis: true, cenot: [[0, 0], [2.1, 0]],
      chh: [[-16.5, -16.5, 3.3, 12.5], [16.5, -16.5, 3.3, 12.5], [-16.5, 16.5, 3.3, 12.5], [16.5, 16.5, 3.3, 12.5]] });
    /* minaretes (3 varandas, chhatri no topo), separados do mausoléu */
    [[-41, -41], [41, -41], [-41, 41], [41, 41]].forEach(([x, z]) => O.minarete(Q, { fuste: marm, varanda: marm, grade: marm, cupula: marm, ouro: m.ouro }, x, y0, zc + z, 40, 2.7, [0.34, 0.64, 0.92], 'chhatri', nv));
    mesquitaMogol(Q, c, nv, -118, zc, Math.PI / 2, arg, marm); mesquitaMogol(Q, c, nv, 118, zc, -Math.PI / 2, arg, marm);
    /* jardim com o espelho d'água e o tanque central elevado; portão principal (darwaza) ao sul */
    charbagh(Q, c, nv, 0, 85, 300, 200, { canal: 6, zCruz: 0, tanque: [0, 85, 14, 1.2], arvores: true });
    if (nv <= 1) { pishtaq(Q, { moldura: arg, nicho: arg, cheio: arg, faixa: nv === 0 ? O.M(c, 'caligrafia') : null }, 0, 0, 185, Math.PI, 26, 26, 6, 12, 18, nv, true); Q.caixa(60, 20, 14, 0, 10, 192, arg, { semArred: true }); [-1, 1].forEach((s) => { Q.cil(2, 2, 26, s * 30, 13, 186, arg, { seg: 8 }); O.chhatri(Q, { fuste: arg, cupula: marm }, s * 30, 26, 186, 2.4, 7, nv); }); }
  }
  O.obra('taj-mahal366', { rotulo: 'Taj Mahal (Agra, 1653) — mausoléu de 73 m, cúpula dupla, câmara com jali, 4 minaretes e o jardim', icone: '🕌', estudo: 'taj',
    docs: { r: 'Taj Mahal (Shah Jahan para Mumtaz Mahal; arquiteto-chefe Ustad Ahmad Lahauri), 1632–1653: mármore de Makrana com pietra dura.', u: 'Suba a escada do plinto e entre pelo pishtaq sul: a câmara octogonal com a tela de jali e os cenotáfios, sob a cúpula interna. 🎥 no painel: câmara, plinto e a vista clássica do espelho d\'água.' },
    modelos: { atual: { rotulo: 'Complexo: mausoléu, minaretes, mesquita, jawab, jardim e portão', w: 300, d: 390, h: 73, raio: 120, gerar: taj,
      visitas: [['Câmara dos cenotáfios', [0, 8.4, -62], [0, 9, -76]], ['No plinto (entre os minaretes)', [36, 8.4, -32], [0, 40, -70]], ['Espelho d\'água (vista clássica)', [0, 1.8, 150], [0, 34, -70]]] } } });

  /* ═════════════ TÚMULO DE HUMAYUN (Delhi, 1565–1572) ═════════════
     Primeiro grande mausoléu-jardim mogol (Mirak Mirza Ghiyas e o filho Sayyid Muhammad): terraço abobadado de 8 m de altura e 91 m de
     largura com 56 celas em arcos; mausoléu de 47 m de altura de arenito vermelho com faixas de mármore branco; cúpula dupla (42,5 m) de
     mármore branco com remate de latão de 6 m; chhatris no telhado; charbagh de ~12 ha com canais e portões de 16 m (oeste e sul). */
  function humayun(Q, c, nv) {
    const { K } = c, arg = O.M(c, 'arenito'), painel = nv === 0 ? O.M(c, 'arenitoPainel') : arg, marm = O.pedra(c, 'marmore', nv), y0 = 8, zc = 0;
    /* terraço: núcleo + arcadas (56 celas: 14 por lado) e escadas no meio de cada lado */
    Q.caixa(nv === 2 ? 91 : 85, y0, nv === 2 ? 91 : 85, 0, y0 / 2, zc, arg, { semArred: true });
    if (nv <= 1) [0, 1, 2, 3].forEach((k) => { const a = k * Math.PI / 2, x = Math.sin(a) * 44.6, z = zc + Math.cos(a) * 44.6; const v = []; for (let i = 0; i < 14; i++) { const u = -39 + i * 6; if (Math.abs(u) < 4) continue; v.push([u, 0.8, 3.6, 5.6, 'ogival']); } O.paredeVaos(Q, painel, x, 0, z, a, 91, y0, 1.8, nv === 0 ? v : []);
      if (nv === 0) O.escada(Q, arg, Math.sin(a) * (45.5 + 40 * 0.3), 0, zc + Math.cos(a) * (45.5 + 40 * 0.3), a + Math.PI, 6, 40, y0 / 40, 0.3); });
    Q.caixa(91, 0.3, 91, 0, y0 + 0.15, zc, O.M(c, 'pisoMarmore'), { semArred: true });
    const m = { fachada: arg, moldura: painel, nicho: K.plastico(0x6a2a1c, 0.75), cheio: arg, interno: nv === 0 ? O.M(c, 'reboco') : arg, piso: O.M(c, 'pisoMarmore'), cupula: marm, faixa: marm, muqarnas: nv === 0 ? O.M(c, 'reboco') : arg, nichoEsc: K.plastico(0x7a3524, 0.7), jali: nv === 0 ? O.M(c, 'jali') : marm, ouro: K.metal(0xb8933a, 0.35), chhFuste: arg, chhCupula: marm };
    mausoleu(Q, c, nv, { S: 47, ch: 9, H: 20, hw: 8, aw: 9.5, ah: 15, p: 4.5, cH: 11.5, y0: y0 + 0.3, zc, m, drum: [11.6, 4.2], cup: [12.0, 11.5, 'persa'], fin: 6, drumAneis: true, cenot: [[0, 0]],
      chh: [[-15, -15, 3.2, 9], [15, -15, 3.2, 9], [-15, 15, 3.2, 9], [15, 15, 3.2, 9], [0, -19.5, 2.0, 6.5], [0, 19.5, 2.0, 6.5], [-19.5, 0, 2.0, 6.5], [19.5, 0, 2.0, 6.5]] });
    /* jardim (recorte de 200 × 200 m) e o portão oeste de 16 m */
    charbagh(Q, c, nv, 0, 0, 200, 200, { canal: 2.5, arvores: true });
    if (nv <= 1) { pishtaq(Q, { moldura: painel, nicho: arg, cheio: arg }, -96, 0, 0, -Math.PI / 2, 18, 16, 5, 8, 11, nv, true); Q.caixa(8, 13, 26, -100, 6.5, 0, arg, { semArred: true }); }
  }
  O.obra('humayun366', { rotulo: 'Túmulo de Humayun (Delhi, 1572) — 47 m, terraço de 91 m com 56 celas, cúpula dupla de mármore', icone: '🕌', estudo: 'humayun',
    docs: { r: 'Túmulo de Humayun (Mirak Mirza Ghiyas e Sayyid Muhammad), 1565–1572: o primeiro mausoléu-jardim mogol, modelo do Taj Mahal.', u: 'Suba uma das quatro escadas do terraço (8 m) e entre pelo pishtaq: a câmara octogonal com o cenotáfio. Em volta do terraço, as celas em arco (túmulos da família). 🎥 no painel.' },
    modelos: { atual: { rotulo: 'Mausoléu com o terraço e o jardim (recorte)', w: 200, d: 200, h: 53, raio: 80, gerar: humayun,
      visitas: [['Câmara do cenotáfio', [0, 10, 6], [0, 14, -4]], ['No terraço', [32, 10, 32], [0, 25, 0]], ['Do jardim', [0, 1.8, 95], [0, 22, 0]]] } } });

  /* ═════════════ ITIMAD-UD-DAULAH, o "Baby Taj" (Agra, 1622–1628) ═════════════
     Para Mirza Ghiyas Beg (pai da imperatriz Nur Jahan): mausoléu de ~23 m de lado sobre plinto de arenito de ~50 m e 1 m; 4 torres
     octogonais de ~13 m nos cantos com remate em cúpula; no telhado, um pavilhão quadrado (baradari) de teto curvo (ogiva) com jalis;
     mármore branco com a primeira grande pietra dura da Índia (cornalina, jaspe, lápis-lazúli, ônix, topázio); 3 arcos por face; charbagh. */
  function itimad(Q, c, nv) {
    const { K } = c, pd = nv === 0 ? O.M(c, 'pietraDura') : O.pedra(c, 'marmore', nv), marm = O.pedra(c, 'marmore', nv), arg = O.M(c, 'arenito'), y0 = 1, A = 23, a2 = A / 2, Hc = 10.5;
    Q.caixa(50, y0, 50, 0, y0 / 2, 0, nv === 0 ? O.M(c, 'arenitoPainel') : arg, { semArred: true });
    /* paredes (3 arcos por face; o do meio é porta no norte e no sul, os outros com jali) */
    [0, 1, 2, 3].forEach((k) => { const a = k * Math.PI / 2, x = Math.sin(a) * (a2 - 0.6), z = Math.cos(a) * (a2 - 0.6), porta = k % 2 === 0;
      O.paredeVaos(Q, pd, x, y0, z, a, A - 2.4, Hc, 1.2, nv === 2 ? [] : [[0, 0, 3.6, 5.2, 'persa'], [-6, 0.8, 2.6, 3.8, 'persa'], [6, 0.8, 2.6, 3.8, 'persa']]);
      if (nv === 0) { const pos = porta ? [-6, 6] : [-6, 0, 6]; pos.forEach((u) => { const w = u === 0 ? 3.6 : 2.6, h = u === 0 ? 5.2 + 1.8 : 3.8 + 1.3, cx = x + Math.cos(a) * u, cz = z - Math.sin(a) * u; Q.caixa(w, h, 0.08, cx, y0 + (u === 0 ? 0 : 0.8) + h / 2, cz, O.M(c, 'jali'), { ry: a, semArred: true }); }); }
    });
    Q.caixa(A, 0.8, A, 0, y0 + Hc + 0.4, 0, marm, { semArred: true }); [0, 1, 2, 3].forEach((k) => { const a = k * Math.PI / 2; Q.caixa(A + 2.4, 0.35, 1.4, Math.sin(a) * (a2 + 0.3), y0 + Hc + 0.1, Math.cos(a) * (a2 + 0.3), marm, { ry: a, semArred: true }); });
    /* câmara central com os cenotáfios (piso de mosaico) */
    if (nv <= 1) { Q.caixa(A - 2.4, 0.06, A - 2.4, 0, y0 + 0.03, 0, O.M(c, 'pisoMarmore'), { semArred: true }); [-1, 1].forEach((s) => { Q.caixa(A - 2.4, Hc, 0.8, 0, y0 + Hc / 2, s * 3.8, pd, { semArred: true }); }); }
    if (nv === 0) { [[-0.9, 0], [0.9, 0]].forEach(([dx]) => { Q.caixa(1.1, 0.5, 2.3, dx, y0 + 0.25, 0, K.plastico(0xd8b45a, 0.35), { semArred: true }); Q.caixa(0.8, 0.35, 2.0, dx, y0 + 0.67, 0, K.plastico(0xe2c472, 0.35), { semArred: true }); }); Q.esfera(0.3, 0, y0 + 6, 0, K.emissor(0xffd9a0, 1.2), { seg: 8 }); Q.cil(0.025, 0.025, Hc - 6.2, 0, y0 + 6.2 + (Hc - 6.2) / 2, 0, K.metal(0x8a6a30, 0.4), { seg: 4 }); }
    /* torres octogonais dos cantos */
    [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([sx, sz]) => { const x = sx * (a2 + 0.6), z = sz * (a2 + 0.6), sg = nv === 0 ? 8 : 6; Q.cil(1.6, 1.8, 10.5, x, y0 + 5.25, z, pd, { seg: sg }); if (nv <= 1) Q.cil(2.2, 1.7, 0.5, x, y0 + 10.6, z, marm, { seg: sg }); O.chhatri(Q, { fuste: marm, cupula: marm, ouro: K.metal(0xc9a24a, 0.3) }, x, y0 + 10.8, z, 1.7, 3.6, nv); });
    /* pavilhão do telhado (baradari) com teto curvo de ogiva e jalis */
    const yR = y0 + Hc + 0.8, B = 8.2, hb = 4.2;
    if (nv <= 1) [0, 1, 2, 3].forEach((k) => { const a = k * Math.PI / 2; O.paredeVaos(Q, pd, Math.sin(a) * (B / 2 - 0.3), yR, Math.cos(a) * (B / 2 - 0.3), a, B, hb, 0.6, [[-2.4, 0, 1.8, 2.8, 'persa'], [0, 0, 1.8, 2.8, 'persa'], [2.4, 0, 1.8, 2.8, 'persa']]); if (nv === 0) [-2.4, 0, 2.4].forEach((u) => Q.caixa(1.8, 3.3, 0.06, Math.sin(a) * (B / 2 - 0.3) + Math.cos(a) * u, yR + 1.65, Math.cos(a) * (B / 2 - 0.3) - Math.sin(a) * u, O.M(c, 'jali'), { ry: a, semArred: true })); });
    else Q.caixa(B, hb, B, 0, yR + hb / 2, 0, marm, { semArred: true });
    Q.caixa(B + 1.6, 0.3, B + 1.6, 0, yR + hb + 0.15, 0, marm, { semArred: true });
    Q.torno([[0.01, 3.4], [1.2, 3.2], [3.0, 2.6], [4.9, 1.2], [6.2, 0.4], [6.4, 0]], 0, yR + hb + 0.3, 0, marm, { seg: 4, ry: Math.PI / 4 });
    if (nv <= 1) [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([sx, sz]) => Q.cil(0.12, 0.18, 1.2, sx * 2.6, yR + hb + 3.2, sz * 2.6, K.metal(0xc9a24a, 0.3), { seg: 6 }));
    charbagh(Q, c, nv, 0, 0, 120, 120, { canal: 2, arvores: true });
  }
  O.obra('itimad366', { rotulo: 'Itimad-ud-Daulah, "Baby Taj" (Agra, 1628) — mármore com pietra dura, 4 torres e pavilhão no telhado', icone: '🕌', estudo: 'itimad',
    docs: { r: 'Túmulo de Itimad-ud-Daulah (Nur Jahan para o pai, Mirza Ghiyas Beg), 1622–1628: a primeira grande obra mogol em mármore com pietra dura.', u: 'Entre pelos arcos do norte ou do sul: a câmara dos cenotáfios. Os outros arcos são fechados por jalis (telas de mármore vazado). 🎥 no painel: câmara, telhado (pavilhão) e jardim.' },
    modelos: { atual: { rotulo: 'Mausoléu, plinto e jardim', w: 120, d: 120, h: 21, raio: 40, gerar: itimad,
      visitas: [['Câmara dos cenotáfios', [0, 2.7, -3], [0, 1.5, 1]], ['No telhado', [9, 14.1, 9], [0, 15, 0]], ['Do jardim', [0, 1.8, 50], [0, 9, 0]]] } } });

  /* ═════════════ MESQUITA DO XÁ / DO IMÃ (Isfahan, 1611–1630) ═════════════
     Portal de ~27,5 m na praça Naqsh-e Jahan com 2 minaretes de 33,5 m; o vestíbulo gira ~45° para alinhar a mesquita com Meca; bloco de
     ~100 × 130 m: pátio com espelho d'água, 4 iwans (o do sul ladeado por 2 minaretes) e o santuário com a cúpula dupla de 52 m (~25 m de
     diâmetro; 14 m entre as cascas), mihrab; ~475.000 azulejos haft rangi (sete cores), predominando o azul. */
  function xa(Q, c, nv) {
    const { K } = c, haft = nv === 2 ? K.plastico(0x2f63a8, 0.5) : O.M(c, 'azulejoHaft'), mos = nv === 0 ? O.M(c, 'azulejoMosaico') : haft, cup = nv === 2 ? K.plastico(0x2c8fb0, 0.4) : O.M(c, 'azulejoCupula'), tij = O.M(c, 'tijolo'), ouro = K.metal(0xc9a24a, 0.3);
    const ma = { moldura: haft, nicho: mos, cheio: haft, faixa: nv === 0 ? O.M(c, 'caligrafia') : null, muqarnas: mos }, minm = { fuste: haft, varanda: mos, grade: mos, topo: cup, ouro };
    /* praça (recorte) e o portal com os 2 minaretes */
    Q.caixa(160, 0.2, 30, 0, 0.1, -66, O.M(c, 'calcarioLiso'), { semArred: true });
    const xp = -40, zp = -64, cx = 8, cz = 12, ry = Math.PI / 4; pishtaq(Q, ma, xp, 0, zp, Math.PI, 26, 27.5, 9, 13, 21, nv, true); [-1, 1].forEach((s) => O.minarete(Q, minm, xp + s * 11, 27.5, zp + 2, 33.5 - 27.5 + 6, 1.6, [0.55], 'persa', nv));
    if (nv <= 1) [-1, 1].forEach((s) => Q.cil(1.7, 1.7, 27.5, xp + s * 11, 13.75, zp + 2, haft, { seg: nv === 0 ? 12 : 8 }));
    /* vestíbulo com cúpula (a virada de 45°) */
    Q.cil(9, 9, 14, xp, 7, zp + 16, tij, { seg: nv === 0 ? 16 : 8 }); O.cupula(Q, tij, xp, 14, zp + 16, 9, 6, 'persa', 12);
    if (nv <= 1) { O.tunel(Q, tij, [xp, 0.2, zp + 7], [xp, 0.2, zp + 10], 5, 7, 0.8); O.tunel(Q, tij, [xp + 3, 0.2, zp + 22], [cx - 57.5 * Math.SQRT1_2 - 2, 0.2, cz - 57.5 * Math.SQRT1_2 - 2], 5, 7, 0.8, { matPiso: O.M(c, 'calcarioLiso') }); }
    /* bloco girado 45°: pátio, arcadas de 2 andares, 4 iwans, santuário com a cúpula */
    Q.sub(cx, 0, cz, { ry }, (B) => {
      const W = 100, PW = 70, PD = 62, Hm = 14, cz0 = -PD / 2 - 8, cz1 = PD / 2 - 8, gaps = { n: [10, 8, 'porta'], s: [13, 9, null], w: [9, 8, 'fechar'], e: [9, 8, 'fechar'] };
      corpoPatio(B, tij, -W / 2, W / 2, -57.5, 27.5, -PW / 2, PW / 2, cz0, cz1, Hm, gaps);
      B.caixa(PW, 0.2, PD, 0, 0.1, -8, O.M(c, 'calcarioLiso'), { semArred: true }); B.caixa(22, 0.6, 12, 0, 0.3, -8, O.pedra(c, 'marmore', nv), { semArred: true }); B.caixa(21, 0.1, 11, 0, 0.62, -8, O.agua(c), { semArred: true });
      arcadas(B, haft, -PW / 2, PW / 2, cz0, cz1, Hm, gaps, nv, 6.2, 3.8, 5.2);
      /* iwans: norte (entrada), leste, oeste e o do santuário (sul, mais alto) */
      pishtaq(B, ma, 0, 0, cz0, 0, 20, 21, 8, 11, 16, nv, true); pishtaq(B, ma, -PW / 2, 0, -8, Math.PI / 2, 18, 19, 8, 10, 15, nv, false); pishtaq(B, ma, PW / 2, 0, -8, -Math.PI / 2, 18, 19, 8, 10, 15, nv, false);
      pishtaq(B, ma, 0, 0, cz1, Math.PI, 26, 33, 9, 14, 25, nv, true);
      [-1, 1].forEach((s) => O.minarete(B, minm, s * 15, 0, cz1 + 2, 42, 2.0, [0.88], 'persa', nv));
      /* santuário: sala quadrada, tambor, cúpula dupla (interna mais baixa), mihrab e minbar */
      const zs = cz1 + 9 + 16; [[0, zs - 15, 0], [0, zs + 15, 0], [-15, zs, Math.PI / 2], [15, zs, Math.PI / 2]].forEach(([x, z, r], k) => O.paredeVaos(B, tij, x, 0, z, r, 32, 24, 2, k === 0 && nv <= 1 ? [[0, 0, 3.4, 6.5, 'persa']] : []));
      B.caixa(28, 0.15, 28, 0, 0.08, zs, nv === 0 ? O.M(c, 'tapete') : tij, { semArred: true });
      B.cil(12.5, 12.5, 10, 0, 29, zs, mos, { seg: nv === 0 ? 32 : 16 }); O.cupula(B, cup, 0, 34, zs, 12.6, 18, 'persa', nv === 0 ? 40 : 18);
      if (nv <= 1) { B.caixa(28, 1.2, 28, 0, 24.6, zs, tij, { semArred: true }); O.cupula(B, duplo(c, mos), 0, 24, zs, 13.5, 14, 'persa', 24, true); }
      if (nv === 0) { B.caixa(3.2, 6, 0.6, 0, 3, zs + 13.7, O.M(c, 'azulejoMosaico'), { semArred: true }); B.caixa(1.0, 3.0, 0.92, 0, 1.5, zs + 13.2, O.pedra(c, 'marmore', 0), { semArred: true }); O.escada(B, O.pedra(c, 'marmore', 0), 5, 0, zs + 7, 0, 1.2, 12, 0.3, 0.45); B.cil(0.04, 0.04, 31.9, 0, 21.95, zs, K.metal(0x333333), { seg: 4 }); B.toro(3, 0.12, 0, 6, zs, ouro, { seg: 24, segT: 4, rx: Math.PI / 2 }); B.caixa(6, 0.08, 0.08, 0, 6, zs, ouro, { semArred: true }); B.caixa(0.08, 0.08, 6, 0, 6, zs, ouro, { semArred: true }); }
      if (nv <= 1) B.add(new Q.T.SphereGeometry(1.0, 8, 6), ouro, 0, 52.5, zs);
    });
  }
  O.obra('mesquita-xa366', { rotulo: 'Mesquita do Xá (Isfahan, 1630) — portal de 27,5 m, giro de 45° para Meca, cúpula de 52 m, haft rangi', icone: '🕌', estudo: 'xa',
    docs: { r: 'Mesquita do Xá / do Imã (Shah Abbas I; arquiteto Ali Akbar Isfahani), 1611–1630, na praça Naqsh-e Jahan.', u: 'Entre pelo portal da praça: o vestíbulo gira 45° (a mesquita se alinha a Meca, a praça não). No pátio, o espelho d\'água e os 4 iwans; ao sul, o santuário sob a cúpula. 🎥 no painel.' },
    modelos: { atual: { rotulo: 'Portal, vestíbulo, pátio e santuário', w: 165, d: 175, h: 55, raio: 85, gerar: xa,
      visitas: [['Pátio (espelho d\'água)', [-13.2, 1.8, -9.2], [24.3, 18, 28.3]], ['Sob a cúpula', [36.3, 1.8, 40.3], [51.6, 14, 55.6]], ['Portal na praça', [-40, 2, -100], [-40, 20, -64]]] } } });

  /* ═════════════ PRAÇA REGISTAN (Samarcanda) ═════════════
     Três madraças em volta da praça: Ulugh Beg (oeste, 1417–1420: 56 × 81 m, portal de ~35 m, 4 minaretes de 33 m, pátio de 30 × 40 m,
     50 celas, 4 salas de aula com cúpula), Sher-Dor (leste, 1619–1636: tigres e sóis no tímpano, 2 cúpulas caneladas turquesa) e Tilya-Kori
     (norte, 1646–1660: mesquita de cúpula com o interior dourado). Tijolo com mosaico e banna'i (tijolos vidrados que escrevem nomes). */
  function texTigre(c) {
    return c.K.textura('sherdor366', (g, w, h) => { g.fillStyle = '#1d4f8a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e7d9a8'; g.lineWidth = 3; for (let i = 0; i < 14; i++) { g.beginPath(); g.arc(w / 2, h, 40 + i * 18, Math.PI, 0); g.stroke(); }
      const tigre = (x, s) => { g.save(); g.translate(x, h * 0.62); g.scale(s, 1); g.fillStyle = '#e8a33a'; g.beginPath(); g.ellipse(0, 0, 70, 26, 0, 0, TAU); g.fill(); g.beginPath(); g.arc(70, -16, 20, 0, TAU); g.fill(); g.fillStyle = '#2a2a2a'; for (let i = -50; i < 60; i += 14) g.fillRect(i, -22, 5, 34); g.fillStyle = '#e8a33a'; [-50, -20, 30, 55].forEach((px) => g.fillRect(px, 15, 10, 34)); g.beginPath(); g.moveTo(-70, -5); g.quadraticCurveTo(-110, -60, -90, -70); g.lineWidth = 7; g.strokeStyle = '#e8a33a'; g.stroke();
        g.fillStyle = '#f5d76e'; g.beginPath(); g.arc(80, -70, 26, 0, TAU); g.fill(); g.strokeStyle = '#f5d76e'; g.lineWidth = 3; for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; g.beginPath(); g.moveTo(80 + Math.cos(a) * 30, -70 + Math.sin(a) * 30); g.lineTo(80 + Math.cos(a) * 42, -70 + Math.sin(a) * 42); g.stroke(); } g.fillStyle = '#f3e3c3'; g.beginPath(); g.arc(80, -70, 16, 0, TAU); g.fill(); g.restore(); };
      tigre(w * 0.25, 1); tigre(w * 0.75, -1); g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(w * 0.5, h * 0.8, 20, 12, 0, 0, TAU); g.fill(); }, 512, 256, { roughness: 0.4 });
  }
  function madrasa(Q, c, nv, cx, cz, ry, P) {
    const { K } = c, tij = O.M(c, 'tijolo'), mos = nv === 2 ? K.plastico(0x2b5f9e, 0.5) : O.M(c, 'azulejoMosaico'), ban = nv === 2 ? tij : O.M(c, 'tijoloAzul'), cup = nv === 2 ? K.plastico(0x2fa0b0, 0.4) : O.M(c, 'azulejoCupula');
    Q.sub(cx, 0, cz, { ry }, (B) => {
      const { W, D, H, PW, PD } = P, ma = { moldura: mos, nicho: P.nicho || mos, cheio: ban, faixa: nv === 0 ? O.M(c, 'caligrafia') : null, muqarnas: mos };
      /* fachada em +z (para a praça): corpo com pátio, fachadas com nichos em 2 andares, portal */
      const gaps = { n: [6, 5, 'fechar'], e: [6, 5, 'fechar'], w: P.sala ? [11, 5, 'sala', 6] : [6, 5, 'fechar'], s: [P.portal[0] / 2, 6.4, 'portaFora'] };
      corpoPatio(B, ban, -W / 2, W / 2, -D / 2, D / 2 - 1.2, -PW / 2, PW / 2, -PD / 2, PD / 2, H, gaps);
      B.caixa(PW, 0.2, PD, 0, 0.1, 0, O.M(c, 'calcarioLiso'), { semArred: true });
      if (nv <= 1) { [-1, 1].forEach((s) => { const L = (W - P.portal[0]) / 2, v = []; for (let i = 0; i < Math.floor(L / 5.4); i++) { const u = -L / 2 + 2.7 + i * 5.4; v.push([u, 1, 3.4, 4.4, 'persa'], [u, H / 2 + 0.6, 3.4, 4.4, 'persa']); } O.paredeVaos(B, mos, s * (P.portal[0] / 2 + L / 2), 0, D / 2 - 0.6, 0, L, H, 1.2, nv === 0 ? v : []); });
        /* galerias de celas em volta do pátio (2 andares de arcos) */
        arcadas(B, mos, -PW / 2, PW / 2, -PD / 2, PD / 2, H, Object.assign({}, gaps, { s: [2.4] }), nv, 4.6, 2.6, 3.6);
        [[0, -PD / 2, 0, false], [-PW / 2, 0, Math.PI / 2, !!P.sala], [PW / 2, 0, -Math.PI / 2, false]].forEach(([x, z, r, porta]) => pishtaq(B, ma, x, 0, z, r, 12, H + 3, 5, 7, H - 1, nv, porta)); }
      else O.paredeVaos(B, mos, 0, 0, D / 2 - 0.6, 0, W, H, 1.2, []);
      const [pw, ph] = P.portal; pishtaq(B, ma, 0, 0, D / 2 + 0.4, 0, pw, ph, 8, pw * 0.5, ph * 0.7, nv, true);
      if (P.tigre && nv <= 1) { const g = new Q.T.CircleGeometry(pw * 0.25, nv === 0 ? 24 : 10, 0, Math.PI); B.add(g, nv === 0 ? texTigre(c) : mos, 0, ph * 0.7 * 0.7, D / 2 - 8 + 0.65); }
      /* minaretes */
      (P.min || []).forEach(([x, z, h, r]) => { O.minarete(B, { fuste: ban, varanda: mos, grade: mos, topo: mos }, x, 0, z, h, r, [0.9], 'persa', nv); });
      /* cúpulas */
      (P.cup || []).forEach(([x, z, r, hd, hc, tipo, can]) => { B.cil(r, r, hd, x, H + hd / 2, z, mos, { seg: nv === 0 ? 24 : 10 }); const yb = H + hd; if (can && nv === 0) { const g = new Q.T.LatheGeometry(O.perfilCupula(tipo, r * 1.05, hc, 14).map(([a, b]) => new Q.T.Vector2(a, b)), 48); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const px = p.getX(i), pz = p.getZ(i), a = Math.atan2(pz, px), k = 1 + 0.045 * Math.cos(a * can); p.setX(i, px * k); p.setZ(i, pz * k); } g.computeVertexNormals(); B.add(g, cup, x, yb, z); } else O.cupula(B, cup, x, yb, z, r * 1.05, hc, tipo, nv === 0 ? 24 : 10); });
      if (P.ouroInterno && nv === 0) { const [x, z, r] = P.ouroInterno; O.cupula(B, duplo(c, O.M(c, 'mosaicoOuro')), x, H - 8.5, z, r * 0.95, 7.3, 'persa', 24, true); B.caixa(2 * r - 2, 0.12, 2 * r - 2, x, 0.32, z, O.M(c, 'tapete'), { semArred: true }); B.caixa(0.6, 5, 2.4, x - 10.6, 2.5, z, O.M(c, 'mosaicoOuro'), { semArred: true }); }   /* mihrab na parede oeste (qibla) */
    });
  }
  function registan(Q, c, nv) {
    Q.caixa(240, 0.25, 210, 0, 0.12, 0, O.M(c, 'calcarioLiso'), { semArred: true });
    /* Ulugh Beg (oeste, olha para leste), Sher-Dor (leste, olha para oeste), Tilya-Kori (norte, olha para o sul) */
    madrasa(Q, c, nv, -78, 5, Math.PI / 2, { W: 56, D: 81, H: 17, PW: 30, PD: 40, portal: [34, 35], min: [[-26, 38.5, 33, 2.4], [26, 38.5, 33, 2.4], [-26, -38.5, 33, 2.4], [26, -38.5, 33, 2.4]], cup: [[-19, -31, 5, 2, 5, 'persa'], [19, -31, 5, 2, 5, 'persa'], [-19, 31, 5, 2, 5, 'persa'], [19, 31, 5, 2, 5, 'persa']] });
    madrasa(Q, c, nv, 76, 5, -Math.PI / 2, { W: 56, D: 70, H: 17, PW: 30, PD: 34, portal: [32, 33], tigre: true, min: [[-27, 33, 31, 2.3], [27, 33, 31, 2.3]], cup: [[-18, 26, 6, 7, 10, 'cebola', 14], [18, 26, 6, 7, 10, 'cebola', 14]] });
    madrasa(Q, c, nv, 0, -68, 0, { W: 120, D: 70, H: 14, PW: 60, PD: 40, portal: [30, 30], min: [[-58, 33, 20, 1.8], [58, 33, 20, 1.8]], cup: [[-46.5, 0, 9, 6, 12, 'persa']], ouroInterno: [-46.5, 0, 9], sala: true, nicho: O.M(c, 'mosaicoOuro') });
  }
  O.obra('registan366', { rotulo: 'Praça Registan (Samarcanda) — madraças Ulugh Beg, Sher-Dor e Tilya-Kori, portais de 30–35 m', icone: '🕌', estudo: 'registan',
    docs: { r: 'Registan: Ulugh Beg (1417–1420), Sher-Dor (1619–1636, arquiteto Abdujabor) e Tilya-Kori (1646–1660), o coração da Samarcanda timúrida.', u: 'Ande pela praça entre os três portais. Entre nos pátios (celas em 2 andares e iwans). No Sher-Dor, os tigres caçando corças com o sol de rosto humano; no Tilya-Kori, a mesquita dourada (oeste do pátio). 🎥 no painel.' },
    modelos: { atual: { rotulo: 'Praça com as 3 madraças', w: 240, d: 210, h: 36, raio: 100, gerar: registan,
      visitas: [['Centro da praça', [0, 1.8, 40], [0, 18, -20]], ['Pátio do Ulugh Beg', [-80, 1.8, 18], [-80, 10, -10]], ['Mesquita dourada (Tilya-Kori)', [-37, 1.8, -68], [-57, 6, -68]]] } } });

  /* ═════════════ MESQUITA AZUL / DO SULTÃO AHMED (Istambul, 1609–1616) ═════════════
     Sedefkâr Mehmed Ağa (aluno de Sinan): salão de oração de ~64 × 72 m; cúpula central de 23,5 m de diâmetro a 43 m sobre 4 "pés de elefante"
     (pilares de 5 m), 4 semicúpulas e exedras em cascata; ~260 janelas; mais de 20.000 azulejos de Iznik; 6 minaretes (4 com 3 varandas, 2
     com 2); pátio (avlu) do tamanho do salão, com pórtico de cúpulas pequenas e a fonte de abluções hexagonal no meio. */
  function azul(Q, c, nv) {
    const { K } = c, ped = O.M(c, 'calcario'), chu = nv === 2 ? K.plastico(0x7d858c, 0.5) : O.M(c, 'chumbo'), iz = nv === 0 ? O.M(c, 'iznik') : K.plastico(0xdfe6ee, 0.6), ouro = K.metal(0xc9a24a, 0.3);
    const zc = 22, W = 64, D = 72, Hw = 24, R = 11.75, yD = 31, seg = nv === 0 ? 32 : nv === 1 ? 16 : 8;
    /* paredes com janelas (3 fileiras), o mihrab no fundo (+z) */
    [[0, zc - D / 2, 0, W], [0, zc + D / 2, Math.PI, W], [-W / 2, zc, Math.PI / 2, D], [W / 2, zc, -Math.PI / 2, D]].forEach(([x, z, r, L], k) => { const v = []; if (nv <= 1) for (let i = 0; i < Math.floor(L / 6); i++) { const u = -L / 2 + 3 + i * 6; if (k === 0 && Math.abs(u) < 4) { v.push([u, 0, 3.2, 6, 'ogival']); continue; } v.push([u, 2, 1.6, 2.6, 'ogival'], [u, 9, 1.6, 2.6, 'ogival'], [u, 16, 1.4, 2.2, 'ogival']); } O.paredeVaos(Q, ped, x, 0, z, r, L, Hw, 2.2, v); });
    if (nv === 0) { Q.caixa(W - 4.6, Hw * 0.42, 0.06, 0, Hw * 0.21, zc - D / 2 + 1.16, iz, { semArred: true }); Q.caixa(W - 4.6, 0.1, D - 4.6, 0, 0.05, zc, O.M(c, 'tapete'), { semArred: true }); }
    /* 4 pés de elefante, arcos, anel dos pendentes, tambor com janelas, cúpula central */
    const ip = 12.6; [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([sx, sz]) => Q.cil(2.5, 2.5, yD - 6, sx * ip, (yD - 6) / 2, zc + sz * ip, nv === 0 ? O.M(c, 'iznik') : ped, { seg: nv === 0 ? 16 : 8 }));
    if (nv <= 1) [0, 1, 2, 3].forEach((k) => { const a = k * Math.PI / 2; O.paredeVaos(Q, nv === 0 ? O.M(c, 'afresco') : ped, Math.sin(a) * ip, yD - 9, zc + Math.cos(a) * ip, a, 2 * ip + 5, 9, 2.2, [[0, -0.01, 2 * ip - 5, 7, 'redondo']]); });
    O.prisma(Q, ped, [[-ip - 2.5, zc - ip - 2.5], [ip + 2.5, zc - ip - 2.5], [ip + 2.5, zc + ip + 2.5], [-ip - 2.5, zc + ip + 2.5]], yD - 1, yD, [O.poligono(32, R, 0).map(([x, z]) => [x, z + zc])]);
    Q.add(new Q.T.CylinderGeometry(R + 0.6, R + 0.6, 3.2, seg, 1, true), nv <= 1 ? duplo(c, ped) : ped, 0, yD + 1.6, zc);   /* [378ª] tambor visto também por dentro */ O.cupula(Q, chu, 0, yD + 3.2, zc, R + 0.6, 9.5, 'raso', seg);
    if (nv <= 1) O.cupula(Q, duplo(c, nv === 0 ? O.M(c, 'afresco') : ped), 0, yD + 3.2, zc, R + 0.54, 9.1, 'raso', seg, true);
    if (nv <= 1) Q.cil(0.25, 0.35, 2.2, 0, yD + 13.8, zc, ouro, { seg: 6 });
    /* 4 semicúpulas e as exedras; 4 cúpulas de canto; 4 torres de peso */
    const semi = (x, y, z, r, a, mat, dentro) => { const g = new Q.T.SphereGeometry(r, Math.max(6, seg / 2), Math.max(4, seg / 4), 0, Math.PI, 0, Math.PI / 2); if (dentro) O.inverter(g); Q.add(g, mat, x, y, z, { ry: a }); };
    [0, 1, 2, 3].forEach((k) => { const a = k * Math.PI / 2, dx = Math.sin(a), dz = Math.cos(a); semi(dx * ip, yD - 9, zc + dz * ip, R, a, chu); if (nv <= 1) semi(dx * ip, yD - 9, zc + dz * ip, R - 0.4, a, nv === 0 ? O.M(c, 'afresco') : ped, true);
      if (nv <= 1) [-1, 1].forEach((s) => { const ex = dx * (ip + 5) + Math.cos(a) * s * 9, ez = zc + dz * (ip + 5) - Math.sin(a) * s * 9; semi(ex, Hw - 2, ez, 5.2, a + s * Math.PI / 4, chu); }); });
    /* [378ª] COBERTURA do salão: laje com o recorte em quadrifólio das semicúpulas (o salão estava a céu aberto entre as cúpulas, e as 4 de canto pairavam) */
    { const wL = W / 2 - 1.05, dL = D / 2 - 1.05, m4 = [[-wL, zc - dL], [wL, zc - dL], [wL, zc + dL], [-wL, zc + dL]], fu = [], nq = nv === 0 ? 12 : 6;
      for (let k = 0; k < 4; k++) for (let i = 0; i <= nq; i++) { const a = k * Math.PI / 2, t = a - Math.PI / 2 + Math.PI * i / nq; fu.push([Math.sin(a) * ip + Math.sin(t) * (R - 0.2), zc + Math.cos(a) * ip + Math.cos(t) * (R - 0.2)]); }
      if (nv === 2) Q.caixa(W, 0.6, D, 0, Hw - 0.3, zc, chu, { semArred: true }); else O.prisma(Q, chu, m4, Hw - 0.6, Hw, [fu]); }
    [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([sx, sz]) => { const x = sx * (ip + 10), z = zc + sz * (ip + 10); Q.cil(5.4, 5.4, 1.5, x, Hw + 0.75, z, ped, { seg: 12 }); O.cupula(Q, chu, x, Hw + 1.5, z, 5.4, 4.6, 'hemi', 12);
      Q.cil(1.8, 1.8, yD + 6.5 - Hw, sx * (ip + 2.5), (yD + 6.5 + Hw) / 2, zc + sz * (ip + 2.5), ped, { seg: 8 }); O.cupula(Q, chu, sx * (ip + 2.5), yD + 6.5, zc + sz * (ip + 2.5), 1.9, 2.6, 'persa', 8); });
    /* interior: mihrab, minbar, lustres baixos */
    if (nv === 0) { Q.caixa(3.4, 7, 0.4, 0, 3.5, zc + D / 2 - 1.3, O.pedra(c, 'marmore', 0), { semArred: true }); Q.caixa(2.4, 5.5, 0.42, 0, 3.0, zc + D / 2 - 1.32, K.plastico(0x5a5045, 0.6), { semArred: true }); O.escada(Q, O.pedra(c, 'marmore', 0), 7, 0, zc + D / 2 - 14, 0, 1.3, 14, 0.42, 0.62); Q.cil(0.5, 0.8, 3, 7, 8.4, zc + D / 2 - 4.8, O.pedra(c, 'marmore', 0), { seg: 8 }); Q.caixa(1.3, 5.88, 1.1, 7, 2.94, zc + D / 2 - 4.8, O.pedra(c, 'marmore', 0), { semArred: true }); [[-0.5, -0.42], [0.5, -0.42], [0.5, 0.42], [-0.5, 0.42]].forEach(([dx, dz]) => Q.cil(0.07, 0.07, 1.1, 7 + dx, 6.42, zc + D / 2 - 4.8 + dz, O.pedra(c, 'marmore', 0), { seg: 6 }));   /* [378ª] púlpito do minbar: o coruchéu pairava 1 m acima da escada */
      Q.toro(9, 0.12, 0, 5, zc, ouro, { seg: 32, segT: 4, rx: Math.PI / 2 }); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; Q.esfera(0.22, Math.cos(a) * 9, 4.8, zc + Math.sin(a) * 9, K.emissor(0xffe2a8, 1.3), { seg: 6 }); } for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; O.cabo(Q, K.metal(0x333333), [Math.cos(a) * 9, 5, zc + Math.sin(a) * 9], [Math.cos(a) * 2, yD + 12.35, zc + Math.sin(a) * 2], 0.02, 3); } }
    /* pátio (avlu): pórtico com cúpulas pequenas e a fonte de abluções; portal de entrada */
    const za = zc - D / 2 - 32, Wa = 64;
    [[0, za - 32, 0], [-Wa / 2, za, Math.PI / 2], [Wa / 2, za, -Math.PI / 2]].forEach(([x, z, r]) => O.paredeVaos(Q, ped, x, 0, z, r, 64, 9, 1.4, r === 0 ? [[0, 0, 4, 7, 'ogival']] : []));
    if (nv <= 1) { const n = nv === 0 ? 8 : 4; [[0, za - 28.5, Wa - 8, 0], [0, za + 28.5, Wa - 8, 0], [-Wa / 2 + 3.5, za, 0, 57], [Wa / 2 - 3.5, za, 0, 57]].forEach(([x, z, lx, lz]) => { for (let i = 0; i < n; i++) { const t = (i + 0.5) / n - 0.5, px = x + lx * t, pz = z + lz * t; Q.cil(0.35, 0.35, 6, px + (lz ? 3 * Math.sign(-x) : 0), 3, pz + (lx ? 3 * Math.sign(za - z) : 0), O.pedra(c, 'marmore', nv), { seg: 8 }); Q.cil(3.4, 3.4, 1.0, px, 7.5, pz, ped, { seg: 8 }); O.cupula(Q, chu, px, 8, pz, 3.2, 2.6, 'hemi', nv === 0 ? 12 : 6); } }); }
    Q.caixa(Wa, 0.2, 64, 0, 0.1, za, O.pedra(c, 'marmore', nv), { semArred: true });
    if (nv <= 1) { [-1, 1].forEach((s) => { Q.caixa(Wa - 1, 1.05, 7, 0, 6.52, za + s * 28.5, ped, { semArred: true }); Q.caixa(7, 1.05, 50, s * (Wa / 2 - 3.5), 6.52, za, ped, { semArred: true }); }); }   /* [378ª] a laje do pórtico: as cúpulas pequenas ficavam 1 m acima das colunas, soltas */
    if (nv <= 1) { Q.cil(3.6, 3.6, 1.0, 0, 0.5, za, O.pedra(c, 'marmore', nv), { seg: 6 }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; Q.cil(0.22, 0.22, 3.6, Math.cos(a) * 3.2, 2.8, za + Math.sin(a) * 3.2, O.pedra(c, 'marmore', nv), { seg: 6 }); } Q.cil(4.4, 4.0, 0.5, 0, 4.85, za, chu, { seg: 6 }); O.cupula(Q, chu, 0, 5.1, za, 3.6, 2.2, 'persa', 6); }
    /* 6 minaretes "lápis" (4 com 3 varandas nos cantos do salão; 2 com 2 varandas nos cantos de fora do pátio) */
    const mm = { fuste: ped, varanda: ped, grade: ped, topo: chu, ouro };
    [[-W / 2 - 2.5, zc - D / 2 - 2.5], [W / 2 + 2.5, zc - D / 2 - 2.5], [-W / 2 - 2.5, zc + D / 2 + 2.5], [W / 2 + 2.5, zc + D / 2 + 2.5]].forEach(([x, z]) => O.minarete(Q, mm, x, 0, z, 64, 2.2, [0.55, 0.72, 0.89], 'lapis', nv));
    [[-Wa / 2 - 2.5, za - 34.5], [Wa / 2 + 2.5, za - 34.5]].forEach(([x, z]) => O.minarete(Q, mm, x, 0, z, 58, 2.0, [0.62, 0.84], 'lapis', nv));
  }
  O.obra('mesquita-azul366', { rotulo: 'Mesquita Azul (Istambul, 1616) — cúpula de 23,5 m a 43 m, 4 pés de elefante, 6 minaretes, azulejos de Iznik', icone: '🕌', estudo: 'azul',
    docs: { r: 'Mesquita do Sultão Ahmed (Sedefkâr Mehmed Ağa), 1609–1616: cascata de cúpulas, 260 janelas e mais de 20.000 azulejos de Iznik.', u: 'Entre pelo portal do pátio (avlu), passe pela fonte de abluções e entre no salão: os 4 pilares "pés de elefante", as semicúpulas, o mihrab e o minbar. 🎥 no painel.' },
    modelos: { atual: { rotulo: 'Salão de oração, pátio e 6 minaretes', w: 72, d: 150, h: 66, raio: 70, gerar: azul,
      visitas: [['Sob a cúpula central', [0, 1.7, -2], [0, 30, 22]], ['Pátio (fonte)', [-20, 1.7, -72], [0, 12, -46]], ['Vista da praça', [-70, 6, -110], [0, 30, -10]]] } } });
})();
