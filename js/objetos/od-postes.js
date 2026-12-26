/* =====================================================================================================================
 * [191ª] POSTES de iluminação — modernos (190ª) + CLÁSSICOS e ORNAMENTADOS, com VIDROS removíveis e efeito de VIDRO QUEBRADO.
 *
 * Pedido verbatim: "Além das que você já fez, faça mais variações. Por exemplo, luminária de rua clássica. E, também,
 * ornamentada. Deve ser possível retirar os seus vidros e adicionar um efeito de vidro quebrado."
 *
 * • Modelos (campo "Modelo"): braço reto com pétala, braço curvo LED, duplo LED, jardim com globo (190ª) e, novos:
 *   colonial de rua (lanterna quadrada), colonial de jardim (1,76 m), vitoriano de ferro fundido (2,98 m, com travessa de escada,
 *   caneluras e volutas), vitoriano duplo (2 lanternas a 82 cm), republicano de praça (3 globos em braços de voluta) e
 *   decorativo de 2 lanternas (2,53 m, braços a 1,10 m).
 * • Bloco "🪟 Vidros" no painel (modelos que têm vidro): Inteiros · Retirados (a lâmpada fica à mostra) · Quebrados (trincas
 *   radiais, pedaços faltando — o vidro tem furos de verdade, transparência por alphaTest — e cacos no chão em volta da base).
 *   Grava obj.vidros = 'inteiro' | 'sem' | 'quebrado'.
 * • Luz: uma PointLight por poste (média das lanternas), mesma regra do poste antigo (sempre, até o limite de luzes do motor).
 * Medidas: assets/pesquisas/pesquisa-objetos-detalhados.md (seção 6).
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const { registrar, canvasTex } = window.ObjDet;
  const TAU = Math.PI * 2;

  // ─────────────────────────── utilidades ───────────────────────────
  /** Número pseudoaleatório determinístico (mesmo objeto → mesmos cacos e trincas a cada redesenho). */
  function semente(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 100000) / 100000; }; }
  const estadoVidro = (c) => (c.m.vidro ? (c.obj.vidros === 'sem' || c.obj.vidros === 'quebrado' ? c.obj.vidros : 'inteiro') : 'inteiro');

  /** Textura de vidro QUEBRADO (canvas com alfa): trincas radiais + anéis a partir do ponto de impacto, e pedaços faltando (alfa 0). */
  function texQuebrado(T, variante, leitoso) {
    const chave = 'vidroQuebrado' + variante + (leitoso ? 'L' : '');
    return canvasTex(T, chave, 256, 256, (g, w, h) => {
      const r = semente(chave); g.clearRect(0, 0, w, h);
      g.fillStyle = leitoso ? 'rgba(250,244,228,0.9)' : 'rgba(205,225,235,0.32)'; g.fillRect(0, 0, w, h);
      const cx = w * (0.3 + r() * 0.4), cy = h * (0.3 + r() * 0.4), n = 9 + (r() * 5 | 0), ang = [];
      for (let i = 0; i < n; i++) ang.push(i / n * TAU + r() * 0.5);
      /* pedaços que caíram: "fatias" entre duas trincas, de um anel até a borda */
      g.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < n; i++) if (r() < 0.45) {
        const a1 = ang[i], a2 = ang[(i + 1) % n] + (i === n - 1 ? TAU : 0), r1 = 12 + r() * 40, r2 = 90 + r() * 120;
        g.beginPath(); g.moveTo(cx + Math.cos(a1) * r1, cy + Math.sin(a1) * r1); g.lineTo(cx + Math.cos(a1) * r2, cy + Math.sin(a1) * r2);
        g.lineTo(cx + Math.cos((a1 + a2) / 2) * r2 * 1.1, cy + Math.sin((a1 + a2) / 2) * r2 * 1.1); g.lineTo(cx + Math.cos(a2) * r2, cy + Math.sin(a2) * r2); g.lineTo(cx + Math.cos(a2) * r1, cy + Math.sin(a2) * r1); g.closePath(); g.fill();
      }
      g.beginPath(); g.arc(cx, cy, 6 + r() * 8, 0, TAU); g.fill();   /* furo do impacto */
      g.globalCompositeOperation = 'source-over';
      /* trincas radiais (com zigue-zague) e concêntricas */
      g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 1.4;
      ang.forEach((a) => { g.beginPath(); g.moveTo(cx, cy); let x = cx, y = cy; for (let k = 0; k < 9; k++) { const rr = 16 + k * 26; x = cx + Math.cos(a + (r() - 0.5) * 0.25) * rr; y = cy + Math.sin(a + (r() - 0.5) * 0.25) * rr; g.lineTo(x, y); } g.stroke(); });
      for (let k = 1; k < 4; k++) { const rr = 20 + k * 30 + r() * 10; g.beginPath(); for (let i = 0; i <= n; i++) { const a = ang[i % n]; const p = [cx + Math.cos(a) * rr * (0.9 + r() * 0.2), cy + Math.sin(a) * rr * (0.9 + r() * 0.2)]; if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); } g.lineWidth = 0.9; g.stroke(); }
    });
  }
  /** Material do vidro conforme o estado: null (retirado), quebrado (textura com furos) ou inteiro (claro, pontilhado ou leitoso aceso). */
  function matVidro(c, tipo) {
    const { K, engine, T } = c, est = estadoVidro(c); if (est === 'sem') return null;
    const leitoso = tipo === 'leitoso';
    if (K.wf) return K.plastico();
    if (est === 'quebrado') {
      const v = (semente(String(c.obj.id || 'x'))() * 3) | 0, C = engine._odMats, k = 'vq' + v + (leitoso ? 'L' : '');
      if (!C.has(k)) { const m = new T.MeshStandardMaterial({ map: texQuebrado(T, v, leitoso), transparent: true, alphaTest: 0.04, depthWrite: false, side: T.DoubleSide, roughness: 0.08, metalness: 0.1, emissive: leitoso ? 0xffe9c0 : 0x000000, emissiveIntensity: leitoso ? 0.35 : 0 }); m.userData.odCompartilhado = true; C.set(k, m); }
      return C.get(k);
    }
    if (leitoso) return window.ObjDetLuz ? window.ObjDetLuz.matLuz(c, 0xfff1d6, 0.55, 0.9) : K.emissor(0xfff1d6, 0.6);
    if (tipo === 'pontilhado') { const C = engine._odMats, k = 'vpont'; if (!C.has(k)) { const t = canvasTex(T, 'vidroPont', 64, 64, (g, w, h) => { g.fillStyle = 'rgba(240,236,220,0.55)'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,0.9)'; for (let y = 2; y < h; y += 6) for (let x = 2 + (y / 6 % 2) * 3; x < w; x += 6) g.fillRect(x, y, 2, 2); }); const m = new T.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, side: T.DoubleSide, roughness: 0.3, emissive: 0xffe2a8, emissiveIntensity: 0.25 }); m.userData.odCompartilhado = true; C.set(k, m); } return C.get(k); }
    const C = engine._odMats; if (!C.has('vclaroDS')) { const m = new T.MeshStandardMaterial({ color: 0xf3ead2, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.22, depthWrite: false, side: T.DoubleSide }); m.userData.odCompartilhado = true; C.set('vclaroDS', m); }
    return C.get('vclaroDS');   /* vidro claro dos dois lados (painéis inclinados das lanternas) */
  }
  /** Quadrilátero (a, b, c, d em sentido anti-horário visto de fora) com UV 0..1 — painéis de vidro inclinados das lanternas. */
  function quad(P, mat, a, b, cc, d, opc) {
    const T = P.T, g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute([...a, ...b, ...cc, ...a, ...cc, ...d], 3));
    g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2)); g.computeVertexNormals();
    P.add(g, mat, 0, 0, 0, opc || {});
  }
  /** Cacos de vidro no chão em volta da base (só com vidros quebrados). */
  function cacos(P, c, raio, n) {
    if (estadoVidro(c) !== 'quebrado') return;
    const r = semente('cacos' + (c.obj.id || 'x')), m = c.K.vidro(0xd7e6ee, 0.55);
    for (let i = 0; i < n; i++) {
      const a = r() * TAU, d = raio * (0.3 + r()), x = Math.cos(a) * d, z = Math.sin(a) * d, s = 0.012 + r() * 0.035, b = r() * TAU, y = 0.002 + r() * 0.002;
      quad(P, m, [x + Math.cos(b) * s, y, z + Math.sin(b) * s], [x + Math.cos(b + 2.2) * s * 0.7, y, z + Math.sin(b + 2.2) * s * 0.7], [x + Math.cos(b + 3.6) * s * 0.9, y, z + Math.sin(b + 3.6) * s * 0.9], [x + Math.cos(b + 5) * s * 0.5, y, z + Math.sin(b + 5) * s * 0.5]);
    }
  }
  /** Lâmpada à mostra dentro da lanterna/globo (bulbo E27 ou vela E14 do catálogo de lâmpadas da 189ª). */
  function lampada(P, c, x, y, z, s, id) {
    const L = window.ObjDetLuz; if (!L) { P.esfera(0.03, x, y + 0.06 * s, z, c.K.emissor(0xffe0a0, 1.2)); return; }
    const lamp = L.LAMP[id || 'inc_a60']; L.desenharLampada(P, c, { id: id || 'inc_a60', L: lamp, K: lamp.K, m: { base: lamp.base } }, x, y, z, s);
  }

  /** LANTERNA com n faces (4 = colonial quadrada, 6 = vitoriana sextavada): largura embaixo wb, em cima wt, altura hl.
   *  (x, y, z) = centro da base. Devolve o ponto da luz. */
  function lanterna(P, c, x, y, z, s) {
    const { K } = c, n = s.n || 4, wb = s.wb, wt = s.wt, hl = s.hl, ferro = s.ferro, rot = Math.PI / n, vid = matVidro(c, s.vidro || 'claro');
    const R = (w) => w / 2 / Math.cos(Math.PI / n);   /* raio do polígono pela largura (entre faces) */
    const pt = (i, w, yy) => { const a = i / n * TAU + rot; return [x + Math.cos(a) * R(w), yy, z + Math.sin(a) * R(w)]; };
    const yb = y + 0.05, yt = y + 0.05 + hl;
    P.torno([[0.02, y - 0.06], [R(wb) * 0.55, y - 0.02], [R(wb) * 1.05, y + 0.03], [R(wb) * 1.05, yb], [0, y + 0.012]], x, 0, z, ferro, { seg: n, ry: rot, tinta: true });   /* fundo (bacia) — [378ª] fechado por dentro: o bocal da lâmpada fica apoiado nele */
    for (let i = 0; i < n; i++) {
      const a = pt(i, wb, yb), b = pt(i + 1, wb, yb), cc = pt(i + 1, wt, yt), d = pt(i, wt, yt);
      P.tubo([a, d], 0.008, ferro, { seg: 5 });                                                   /* montante */
      if (vid) quad(P, vid, a, b, cc, d);   /* vidro (face voltada para fora) */
      if (s.travessa) { const m0 = [(a[0] + d[0]) / 2, (a[1] + d[1]) / 2, (a[2] + d[2]) / 2], m1 = [(b[0] + cc[0]) / 2, (b[1] + cc[1]) / 2, (b[2] + cc[2]) / 2]; P.tubo([m0, m1], 0.004, ferro, { seg: 4 }); }
    }
    for (let i = 0; i < n; i++) { P.tubo([pt(i, wb, yb), pt(i + 1, wb, yb)], 0.009, ferro, { seg: 5 }); P.tubo([pt(i, wt, yt), pt(i + 1, wt, yt)], 0.009, ferro, { seg: 5 }); }
    /* telhado (pirâmide de n faces com aba), coroa e remate */
    const rt = R(wt) * 1.25, ht = s.ht || hl * 0.45, T = P.T;
    P.add(new T.ConeGeometry(rt, ht, n, 1, false), s.cobre ? K.metal(0xb87333, 0.4) : ferro, x, yt + ht / 2 + 0.01, z, { ry: rot, tinta: !s.cobre });
    P.cil(rt * 1.02, rt * 1.02, 0.012, x, yt + 0.006, z, ferro, { seg: n, ry: rot });
    P.torno([[0.035, 0], [0.04, 0.03], [0.02, 0.05], [0.028, 0.07], [0.012, 0.1], [0, 0.14]], x, yt + ht - 0.01, z, s.cobre ? K.metal(0xb87333, 0.4) : ferro, { seg: 12 });
    /* [367ª] coroa: as volutas nasciam fora do telhado (no meio da face a pirâmide é mais estreita) e ficavam voando; agora nascem por dentro */
    if (s.coroa) for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * TAU + rot, p = [x + Math.cos(a) * wt * 0.48, yt + 0.03, z + Math.sin(a) * wt * 0.48]; P.tubo([p, [x + Math.cos(a) * wt * 0.78, p[1] + 0.08, z + Math.sin(a) * wt * 0.78], [x + Math.cos(a) * wt * 0.62, p[1] + 0.12, z + Math.sin(a) * wt * 0.62]], 0.005, ferro, { curvo: true, seg: 4 }); }
    /* lâmpada à mostra: vela (E14) nas lanternas antigas, bulbo nas demais */
    lampada(P, c, x, y + 0.05, z, 1, s.vela ? 'inc_vela' : 'inc_a60');
    P.cil(0.018, 0.018, 0.04, x, y + 0.03, z, c.K.plastico(0x2b2c2e), { seg: 10 });
    return [x, y + 0.05 + hl * 0.4, z];
  }
  /** Voluta em "S" (ferro forjado) entre dois pontos, no plano x-y local, com espiral nas pontas. */
  function voluta(P, mat, x0, y0, x1, y1, r, z) {
    const pts = []; const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, k = Math.sign(x1 - x0) || 1;
    for (let i = 0; i <= 10; i++) { const a = Math.PI * 1.5 * (1 - i / 10); pts.push([x0 + Math.cos(a) * 0.04 * (1 - i / 14) * k, y0 + 0.04 + Math.sin(a) * 0.04 * (1 - i / 14), z]); }
    pts.push([mx - k * 0.05, my + 0.02, z], [mx + k * 0.05, my - 0.02, z]);
    for (let i = 0; i <= 10; i++) { const a = Math.PI * 0.5 + Math.PI * 1.5 * (i / 10); pts.push([x1 + Math.cos(a) * 0.04 * (0.3 + i / 14) * k, y1 - 0.04 + Math.sin(a) * 0.04 * (0.3 + i / 14), z]); }
    P.tubo(pts, r, mat, { curvo: true, seg: 6 });
  }

  // ─────────────────────────── modelos ───────────────────────────
  function moderno(P, c, s) {
    const { K, H } = c, mt = K.pintado(c.cor || 0x494e57), r0 = s.jardim ? 0.05 : 0.09, r1 = s.jardim ? 0.04 : 0.055;
    P.cil(r1, r0, H, 0, H / 2, 0, mt, { seg: 16, tinta: true });
    P.cil(r0 * 2.2, r0 * 2.4, 0.04, 0, 0.02, 0, K.pintado(0x3a3e45), { seg: 8 });
    if (!s.jardim) { P.caixa(0.08, 0.18, 0.01, 0, 0.6, r0 * 0.95, K.pintado(0x3a3e45)); P.cil(r0 * 1.02, r0 * 1.02, 0.01, 0, 2.4, 0, mt, { seg: 16 }); }
    const luzes = [];
    if (s.jardim) {
      P.cil(0.06, 0.05, 0.08, 0, H - 0.34, 0, K.pintado(0x2a2d31), { seg: 16 });
      const v = matVidro(c, 'leitoso'); if (v) P.esfera(0.15, 0, H - 0.15, 0, v, { seg: 24, segV: 16 });
      if (estadoVidro(c) !== 'inteiro') lampada(P, c, 0, H - 0.3, 0, 1, 'inc_a60');
      P.cil(0.04, 0.05, 0.03, 0, H, 0, K.pintado(0x2a2d31)); cacos(P, c, 0.6, 14);
      luzes.push([0, H - 0.15, 0]); return luzes;
    }
    const braco = s.braco || 1.2, lados = s.duplo ? [-1, 1] : [1];
    lados.forEach((k) => {
      let ponta;
      if (s.curvo) { P.tubo([[0, H - 0.6, 0], [k * 0.1, H - 0.05, 0], [k * braco * 0.45, H + 0.18, 0], [k * braco, H + 0.12, 0]], 0.035, mt, { curvo: true, seg: 10 }); ponta = [k * braco, H + 0.1]; }
      else { P.cilDeitado(0.03, braco, 'x', k * braco / 2, H - 0.05, 0, mt, { seg: 10 }); P.tubo([[0, H - 0.4, 0], [k * braco * 0.45, H - 0.06, 0]], 0.012, mt, { seg: 6 }); ponta = [k * braco, H - 0.05]; }
      const [px, py] = ponta;
      if (s.led) {
        P.caixa(0.62, 0.07, 0.26, px + k * 0.25, py - 0.01, 0, K.pintado(0x5b626b), { r: 0.04, chanfro: 0.02 });
        for (let i = 0; i < 6; i++) P.caixa(0.5, 0.025, 0.006, px + k * 0.25, py + 0.03, -0.09 + i * 0.036, K.pintado(0x4d545c));
        P.caixa(0.5, 0.008, 0.2, px + k * 0.27, py - 0.048, 0, c.luz(0xf6f8ff, 1.2), { r: 0.02 });
        luzes.push([px + k * 0.27, py - 0.25, 0]);
      } else {   /* pétala: refletor + refrator de vidro (o vidro pode sair/quebrar) + lâmpada de vapor de sódio */
        /* [367ª] "a lâmpada está voando e faltando faces em alguns ângulos; deve ficar presa ao braço horizontal": o corpo ficava 15 cm além
           da ponta do braço (vão de 9 cm) e o refletor era um torno com o perfil de cima para baixo (faces viradas para DENTRO: por fora
           ele sumia) e aberto em cima; o refrator era meia calota sem o fundo. Agora: o braço segue até o centro da luminária, um colar
           (pescoço) liga o braço ao refletor, o refletor tem casca externa pintada (faces para fora) e interna de alumínio (faces para
           dentro), fechada em cima, e o refrator é a calota inteira de baixo. */
        const cx = px + k * 0.12, topo = py - 0.03, hR = 0.2, cy = topo - hR, rB = 0.28 * 0.64;
        P.cilDeitado(0.03, 0.16, 'x', px + k * 0.08, py, 0, mt, { seg: 10 });                                      /* braço até o centro */
        P.cil(0.042, 0.05, 0.035, cx, topo + 0.0175, 0, K.pintado(0x6a7079), { seg: 16 });                            /* colar de fixação */
        P.torno([[rB, 0], [rB * 0.98, 0.04], [0.13, 0.15], [0.06, hR - 0.004], [0.0, hR]], cx, cy, 0, K.pintado(0x6a7079), { seg: 20 });   /* casca externa */
        P.torno([[0.0, hR - 0.008], [0.055, hR - 0.011], [0.122, 0.148], [rB * 0.95, 0.035], [rB * 0.95, 0.002]], cx, cy, 0, K.metal(0xd5d9de, 0.25), { seg: 20 });   /* refletor de alumínio (por dentro) */
        const est = estadoVidro(c);
        if (est === 'inteiro') P.esfera(rB * 0.97, cx, cy + 0.002, 0, c.luz(0xffcf8c, 1.1, 0.92), { seg: 18, segV: 8, theta0: Math.PI / 2, thetaL: Math.PI / 2, sy: 0.8 });
        else { if (est === 'quebrado') P.esfera(rB * 0.97, cx, cy + 0.002, 0, matVidro(c, 'claro'), { seg: 18, segV: 8, theta0: Math.PI / 2, thetaL: Math.PI / 2, sy: 0.8 }); lampada(P, c, cx, topo - 0.012, 0, -1, 'inc_a60'); }
        luzes.push([cx, cy - 0.08, 0]);
      }
    });
    if (!s.led) cacos(P, c, 1.0, 16);
    return luzes;
  }
  function colonial(P, c, s) {
    const { K, H } = c, ferro = K.pintado(c.cor || 0x1d1e20), lw = s.lanterna, hl = lw * 1.25;
    const hp = H - hl - 0.25;   /* altura da coluna até a lanterna */
    P.caixa(s.base, 0.06, s.base, 0, 0.03, 0, ferro, { tinta: true }); P.caixa(s.base * 0.8, 0.08, s.base * 0.8, 0, 0.1, 0, ferro, { r: 0.008, tinta: true });   /* base em degraus */
    P.caixa(s.base * 0.55, 0.3, s.base * 0.55, 0, 0.29, 0, ferro, { r: 0.006, tinta: true });
    P.caixa(0.06, hp - 0.44, 0.06, 0, 0.44 + (hp - 0.44) / 2, 0, ferro, { r: 0.006, tinta: true });                         /* coluna quadrada */
    [0.46, hp - 0.12].forEach((y) => P.caixa(0.09, 0.03, 0.09, 0, y, 0, ferro, { r: 0.006 }));                                /* anéis */
    P.torno([[0.035, hp - 0.1], [0.06, hp - 0.04], [lw * 0.35, hp]], 0, 0, 0, ferro, { seg: 4, ry: Math.PI / 4 });           /* capitel */
    const luz = lanterna(P, c, 0, hp + 0.03, 0, { n: 4, wb: lw * 0.72, wt: lw, hl, ferro, vidro: 'pontilhado', travessa: true, vela: false });
    cacos(P, c, 0.5, 12); return [luz];
  }
  function vitoriano(P, c, s) {
    const { K, H } = c, ferro = K.pintado(c.cor || 0x16171a), rb = s.duplo ? 0.17 : 0.2;
    /* base de ferro fundido octogonal, ornamentada */
    P.torno([[rb, 0], [rb, 0.06], [rb * 0.88, 0.09], [rb * 0.88, 0.32], [rb * 0.72, 0.4], [rb * 0.66, 0.6], [rb * 0.5, 0.7], [rb * 0.62, 0.76], [rb * 0.42, 0.84], [rb * 0.4, 0.95], [0.065, 1.05]], 0, 0, 0, ferro, { seg: 8, ry: Math.PI / 8, tinta: true });
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + Math.PI / 8; P.caixa(0.06, 0.16, 0.012, Math.cos(a) * rb * 0.86, 0.2, Math.sin(a) * rb * 0.86, ferro, { ry: -a + Math.PI / 2, r: 0.004 }); }   /* almofadas em relevo */
    const yTopo = H - (s.duplo ? 0.85 : 0.72);
    P.cil(0.05, 0.06, yTopo - 1.05, 0, 1.05 + (yTopo - 1.05) / 2, 0, ferro, { seg: 16, tinta: true });                         /* fuste */
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; P.caixa(0.012, yTopo - 1.25, 0.012, Math.cos(a) * 0.052, 1.15 + (yTopo - 1.25) / 2, Math.sin(a) * 0.052, ferro); }   /* caneluras */
    [1.1, 1.5, yTopo - 0.05].forEach((y, i) => P.torno([[0.05, y - 0.03], [0.075, y - 0.012], [0.08, y], [0.075, y + 0.012], [0.05, y + 0.03]], 0, 0, 0, ferro, { seg: 16 }));   /* colares */
    /* travessa de escada (para o acendedor apoiar a escada) com bolas nas pontas */
    const yE = yTopo - 0.12; P.cilDeitado(0.012, 0.56, 'x', 0, yE, 0, ferro, { seg: 8 }); [-1, 1].forEach((k) => P.esfera(0.025, k * 0.29, yE, 0, ferro, { seg: 10, segV: 8 }));
    const luzes = [];
    if (s.duplo) {   /* braço em T com volutas, 2 lanternas a 82 cm */
      const yb = yTopo + 0.15, dx = 0.41; P.cilDeitado(0.02, dx * 2 + 0.05, 'x', 0, yb, 0, ferro, { seg: 10 });
      [-1, 1].forEach((k) => { voluta(P, ferro, 0, yTopo - 0.3, k * (dx - 0.06), yb - 0.02, 0.008, 0); luzes.push(lanterna(P, c, k * dx, yb + 0.02, 0, { n: 6, wb: 0.2, wt: 0.27, hl: 0.34, ht: 0.16, ferro, vidro: 'claro', coroa: true, vela: true, cobre: s.cobre })); });
      P.torno([[0.03, yb], [0.05, yb + 0.05], [0.02, yb + 0.12], [0, yb + 0.22]], 0, 0, 0, ferro, { seg: 12 });   /* remate central */
    } else {
      P.torno([[0.06, yTopo], [0.1, yTopo + 0.04], [0.12, yTopo + 0.06], [0.04, yTopo + 0.09]], 0, 0, 0, ferro, { seg: 12 });   /* suporte da lanterna */
      [-1, 1].forEach((k) => voluta(P, ferro, 0, yTopo - 0.25, k * 0.12, yTopo + 0.05, 0.007, 0));
      luzes.push(lanterna(P, c, 0, yTopo + 0.08, 0, { n: 6, wb: 0.24, wt: 0.33, hl: 0.4, ht: 0.18, ferro, vidro: 'claro', coroa: true, vela: true, cobre: s.cobre }));
    }
    cacos(P, c, 0.7, 18); return luzes;
  }
  function republicano(P, c) {
    const { K, H } = c, ferro = K.pintado(c.cor || 0x24392f);   /* verde-colonial de praça */
    P.torno([[0.24, 0], [0.24, 0.08], [0.2, 0.12], [0.2, 0.42], [0.15, 0.5], [0.13, 0.75], [0.09, 0.85], [0.07, 1.0]], 0, 0, 0, ferro, { seg: 24, tinta: true });
    const yT = H - 0.75; P.cil(0.055, 0.07, yT - 1.0, 0, 1.0 + (yT - 1.0) / 2, 0, ferro, { seg: 20, tinta: true });
    [1.05, 2.0, yT].forEach((y) => P.toro(0.072, 0.014, 0, y, 0, ferro, { rx: Math.PI / 2, seg: 20 }));
    const luzes = [], vid = matVidro(c, 'leitoso'), est = estadoVidro(c);
    for (let i = 0; i < 3; i++) {   /* 3 braços em voluta a 120°, globos de 30 cm */
      const a = i / 3 * TAU + Math.PI / 2, cs = Math.cos(a), sn = Math.sin(a), R = 0.55, gx = cs * R, gz = sn * R, gy = yT + 0.38;
      P.tubo([[0, yT - 0.15, 0], [cs * 0.12, yT + 0.02, sn * 0.12], [cs * 0.35, yT + 0.12, sn * 0.35], [cs * 0.5, yT + 0.1, sn * 0.5], [gx, yT + 0.18, gz]], 0.018, ferro, { curvo: true, seg: 8 });
      P.tubo(Array.from({ length: 7 }, (_, j) => { const t = j / 6; return [cs * (0.12 + t * 0.23), yT + 0.02 - Math.sin(t * Math.PI) * 0.12 + t * 0.1, sn * (0.12 + t * 0.23)]; }), 0.008, ferro, { curvo: true, seg: 6 });   /* [378ª] voluta de baixo: eram 9 contas soltas no ar; agora é um ferro só, preso nas duas pontas do braço */
      P.torno([[0.02, yT + 0.18], [0.07, yT + 0.2], [0.075, yT + 0.24], [0.06, yT + 0.25]], gx, 0, gz, ferro, { seg: 16 });   /* galeria do globo */
      if (vid) P.esfera(0.15, gx, gy, gz, vid, { seg: 24, segV: 16, theta0: 0.3, thetaL: Math.PI - 0.3 });
      if (est !== 'inteiro') lampada(P, c, gx, yT + 0.25, gz, 1, 'inc_a60');
      P.torno([[0.05, gy + 0.14], [0.06, gy + 0.16], [0.02, gy + 0.2], [0, gy + 0.26]], gx, 0, gz, ferro, { seg: 12 });   /* remate */
      luzes.push([gx, gy, gz]);
    }
    P.torno([[0.07, yT], [0.09, yT + 0.1], [0.05, yT + 0.3], [0.03, yT + 0.5], [0, yT + 0.7]], 0, 0, 0, ferro, { seg: 16 });   /* pináculo central */
    cacos(P, c, 1.0, 22); return luzes;
  }
  function decorativo2(P, c) {
    const { K, H } = c, al = K.pintado(c.cor || 0x2b2c2e), dx = 0.55;
    P.caixa(0.22, 0.04, 0.22, 0, 0.02, 0, al, { tinta: true }); P.torno([[0.1, 0.04], [0.1, 0.12], [0.07, 0.2], [0.05, 0.35]], 0, 0, 0, al, { seg: 4, ry: Math.PI / 4 });
    const yT = H - 0.55; P.cil(0.04, 0.045, yT - 0.35, 0, 0.35 + (yT - 0.35) / 2, 0, al, { seg: 14, tinta: true });
    P.cilDeitado(0.018, dx * 2, 'x', 0, yT, 0, al, { seg: 10 });
    const luzes = [];
    [-1, 1].forEach((k) => { voluta(P, al, 0, yT - 0.32, k * (dx - 0.1), yT - 0.02, 0.007, 0); P.cil(0.012, 0.012, 0.1, k * dx, yT - 0.05, 0, al, { seg: 8 }); luzes.push(lanterna(P, c, k * dx, yT - 0.52, 0, { n: 4, wb: 0.22, wt: 0.17, hl: 0.3, ht: 0.12, ferro: al, vidro: 'claro', vela: false })); });
    cacos(P, c, 0.8, 14); return luzes;
  }

  /* ═══════════ [214ª] LUMINÁRIAS DE RUA RETRÔ (mais modelos) ═══════════
     Pedido verbatim: "É para ter diversas luminárias de rua retro, onde estão? Se não existirem, pesquisa, busque medidas, referências,
     tipos e formatos e implemente-as." Os modelos retrô já existiam (colonial, vitoriano, republicano, decorativo), mas só eram escolhidos
     no painel DEPOIS de colocar o poste (que nascia "reto"); agora o modelo também é escolhido na barra da ferramenta Objetos antes de
     colocar (mapview.js, _objectsToolctxHtml) e há 6 modelos novos (medidas: pesquisa seção 27):
       • cajado (Bishop's crook) 4,3 m — braço em gancho e lanterna pendente (spec. Current/Holophane AA-07: braço ≈ 1,47 m × 0,47 m);
       • globo "Washington" 4 m — globo acrílico Ø 42 cm, conjunto de 1,08 m (spec. Montgomery County: 16,5" × 42,5"), verde federal;
       • bolota (acorn) 4 m — difusor em bolota Ø 40 × 66 cm (26"), coroa e remate;
       • candelabro parisiense Napoleão III 4,3 m — base 40 × 40 cm, lanterna de 4 faces (fundição Claude Lefebvre, início do séc. XX);
       • colonial duplo 2 m — 2 lanternas sextavadas em braço de 1,0 m, base 15 × 15 cm (Fundição Vesuvio);
       • lampião a gás (reprodução) 3,2 m — coluna afunilada, travessa de apoio da escada, lanterna afunilada e chaminé. */
  function baseFundida(P, ferro, r, h, seg) { P.torno([[r, 0], [r, 0.05], [r * 0.85, 0.09], [r * 0.85, h * 0.45], [r * 0.7, h * 0.55], [r * 0.62, h * 0.8], [r * 0.45, h * 0.9], [r * 0.5, h * 0.95], [r * 0.3, h]], 0, 0, 0, ferro, { seg: seg || 12, ry: Math.PI / (seg || 12), tinta: true }); }
  function fusteCanelado(P, ferro, y0, y1, r) { P.cil(r * 0.85, r, y1 - y0, 0, (y0 + y1) / 2, 0, ferro, { seg: 16, tinta: true }); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; P.caixa(0.01, (y1 - y0) * 0.9, 0.01, Math.cos(a) * r * 0.95, (y0 + y1) / 2, Math.sin(a) * r * 0.95, ferro); } }
  function cajado(P, c) {
    const { K, H } = c, ferro = K.pintado(c.cor || 0x1b1d20); baseFundida(P, ferro, 0.2, 0.9);
    const yT = H - 0.55; fusteCanelado(P, ferro, 0.9, yT, 0.06);
    /* gancho: sobe, faz a curva e desce — alcance 0,6 m */
    const pts = []; for (let i = 0; i <= 16; i++) { const a = Math.PI - i / 16 * Math.PI; pts.push([0.3 + Math.cos(a) * 0.3, yT + 0.2 + Math.sin(a) * 0.32, 0]); }
    P.tubo([[0, yT - 0.05, 0], [0, yT + 0.2, 0]].concat(pts).concat([[0.6, yT + 0.05, 0]]), 0.024, ferro, { curvo: true, seg: 8 });
    voluta(P, ferro, 0.04, yT - 0.2, 0.4, yT + 0.3, 0.007, 0);   /* voluta de reforço dentro do gancho */
    P.cil(0.006, 0.006, 0.12, 0.6, yT - 0.02, 0, K.metal(0x55585c), { seg: 6 });   /* pendural */
    const luz = lanterna(P, c, 0.6, yT - 0.62, 0, { n: 4, wb: 0.22, wt: 0.32, hl: 0.42, ht: 0.16, ferro, vidro: 'claro', coroa: true, vela: true });
    cacos(P, c, 0.8, 14); return [luz];
  }
  function globoWashington(P, c, s) {
    const { K, H } = c, ferro = K.pintado(c.cor || 0x1f3b2d), vid = matVidro(c, 'leitoso'), est = estadoVidro(c); baseFundida(P, ferro, 0.22, 0.95, 16);
    const yF = H - 1.08; fusteCanelado(P, ferro, 0.95, yF, 0.065);
    P.torno([[0.07, yF], [0.09, yF + 0.06], [0.06, yF + 0.12], [0.1, yF + 0.2], [0.12, yF + 0.24]], 0, 0, 0, ferro, { seg: 16 });   /* encaixe (slip fitter) e galeria */
    const r = s && s.bolota ? 0.2 : 0.21, gy = yF + 0.24 - (s && s.bolota ? 0 : 0.037);   /* [378ª] o globo pousa no anel da galeria (sobravam 3,8 cm de ar) */
    if (vid) { if (s && s.bolota) P.torno([[0.12, 0], [0.18, 0.06], [0.2, 0.18], [0.19, 0.34], [0.15, 0.48], [0.1, 0.58], [0.09, 0.64]], 0, gy, 0, vid, { seg: 28 }); else P.esfera(r, 0, gy + r, 0, vid, { seg: 28, segV: 18, theta0: 0.25, thetaL: Math.PI - 0.35 }); }
    if (est !== 'inteiro') lampada(P, c, 0, gy + 0.05, 0, 1.2, 'inc_a60');
    const yC = s && s.bolota ? gy + 0.64 : gy + 2 * r - 0.04;
    P.torno([[0.09, yC], [0.13, yC + 0.03], [0.1, yC + 0.08], [0.05, yC + 0.12], [0.028, yC + 0.122]], 0, 0, 0, ferro, { seg: 16 });   /* coroa (fecha no remate) */
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; P.tubo([[Math.cos(a) * 0.11, yC + 0.03, Math.sin(a) * 0.11], [Math.cos(a) * 0.14, yC + 0.1, Math.sin(a) * 0.14], [Math.cos(a) * 0.06, yC + 0.16, Math.sin(a) * 0.06]], 0.006, ferro, { curvo: true, seg: 4 }); }   /* pétalas da coroa */
    P.torno([[0.03, yC + 0.12], [0.04, yC + 0.16], [0.015, yC + 0.22], [0, yC + 0.3]], 0, 0, 0, ferro, { seg: 12 });   /* remate */
    cacos(P, c, 0.8, 14); return [[0, s && s.bolota ? gy + 0.3 : gy + r, 0]];
  }
  function napoleao(P, c) {
    const { K, H } = c, ferro = K.pintado(c.cor || 0x1e2621);
    P.caixa(0.4, 0.08, 0.4, 0, 0.04, 0, ferro, { tinta: true }); P.caixa(0.34, 0.5, 0.34, 0, 0.33, 0, ferro, { r: 0.01, tinta: true });   /* pedestal quadrado 40 × 40 cm */
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; P.caixa(0.2, 0.3, 0.012, Math.cos(a) * 0.172, 0.33, Math.sin(a) * 0.172, ferro, { ry: -a + Math.PI / 2, r: 0.004 }); }   /* almofadas */
    P.torno([[0.17, 0.58], [0.2, 0.62], [0.15, 0.7], [0.12, 0.85], [0.09, 1.0], [0.11, 1.05], [0.07, 1.15]], 0, 0, 0, ferro, { seg: 4, ry: Math.PI / 4, tinta: true });
    const yT = H - 0.95; fusteCanelado(P, ferro, 1.15, yT, 0.07);
    P.cilDeitado(0.012, 0.6, 'x', 0, yT - 0.15, 0, ferro, { seg: 8 }); [-1, 1].forEach((k) => P.esfera(0.026, k * 0.31, yT - 0.15, 0, ferro, { seg: 10, segV: 8 }));   /* travessa de escada */
    [-1, 1].forEach((k) => voluta(P, ferro, 0, yT - 0.4, k * 0.16, yT + 0.06, 0.008, 0));
    P.torno([[0.07, yT], [0.12, yT + 0.05], [0.16, yT + 0.08]], 0, 0, 0, ferro, { seg: 4, ry: Math.PI / 4 });
    const luz = lanterna(P, c, 0, yT + 0.1, 0, { n: 4, wb: 0.3, wt: 0.44, hl: 0.55, ht: 0.22, ferro, vidro: 'claro', coroa: true, vela: true, travessa: true });
    cacos(P, c, 0.9, 18); return [luz];
  }
  function colonialDuplo(P, c) {
    const { K, H } = c, ferro = K.pintado(c.cor || 0x16171a), dx = 0.5;
    P.caixa(0.15, 0.05, 0.15, 0, 0.025, 0, ferro, { tinta: true }); P.caixa(0.11, 0.25, 0.11, 0, 0.17, 0, ferro, { r: 0.006, tinta: true });
    const yT = H - 0.5; P.caixa(0.05, yT - 0.3, 0.05, 0, 0.3 + (yT - 0.3) / 2, 0, ferro, { r: 0.005, tinta: true });
    P.cilDeitado(0.015, dx * 2, 'x', 0, yT, 0, ferro, { seg: 8 });
    const luzes = []; [-1, 1].forEach((k) => { voluta(P, ferro, 0, yT - 0.28, k * (dx - 0.08), yT - 0.02, 0.006, 0); luzes.push(lanterna(P, c, k * dx, yT + 0.02, 0, { n: 6, wb: 0.16, wt: 0.22, hl: 0.28, ht: 0.12, ferro, vidro: 'pontilhado', vela: false })); });
    P.torno([[0.025, yT], [0.04, yT + 0.04], [0.015, yT + 0.1], [0, yT + 0.16]], 0, 0, 0, ferro, { seg: 10 });
    cacos(P, c, 0.6, 10); return luzes;
  }
  function lampiaoGas(P, c) {
    const { K, H } = c, ferro = K.pintado(c.cor || 0x202326); baseFundida(P, ferro, 0.18, 0.7, 8);
    const yT = H - 0.75; P.cil(0.045, 0.075, yT - 0.7, 0, 0.7 + (yT - 0.7) / 2, 0, ferro, { seg: 16, tinta: true });   /* coluna afunilada */
    P.cilDeitado(0.011, 0.52, 'x', 0, yT - 0.18, 0, ferro, { seg: 8 }); [-1, 1].forEach((k) => P.esfera(0.022, k * 0.27, yT - 0.18, 0, ferro, { seg: 10, segV: 8 }));   /* apoio da escada do acendedor */
    P.torno([[0.045, yT - 0.05], [0.09, yT + 0.02], [0.12, yT + 0.05]], 0, 0, 0, ferro, { seg: 4, ry: Math.PI / 4 });
    const luz = lanterna(P, c, 0, yT + 0.06, 0, { n: 4, wb: 0.24, wt: 0.38, hl: 0.48, ht: 0.18, ferro, vidro: 'claro', vela: true });
    P.cil(0.03, 0.04, 0.12, 0, yT + 0.06 + 0.05 + 0.48 + 0.2, 0, ferro, { seg: 10 });   /* chaminé */
    cacos(P, c, 0.7, 12); return [luz];
  }

  // ─────────────────────────── luz, painel e registro ───────────────────────────
  function luzPoste(g, c) {
    const eng = c.engine, T = c.T, E = window.Engine3D || {}; if (c.wf || !c.luzes || !c.luzes.length || !window.ObjDetLuz) return;
    if (c.obj.ligado === false) return;   /* [367ª] "Luz acesa/apagada" no painel */
    const max = typeof eng._maxLuzesReais === 'function' ? eng._maxLuzesReais() : 24; if ((eng._dynamicLights || []).filter((l) => !(l.userData && l.userData.ownerObjId === c.obj.id)).length >= max) return;
    const p = c.luzes.reduce((a, q) => [a[0] + q[0] / c.luzes.length, a[1] + q[1] / c.luzes.length, a[2] + q[2] / c.luzes.length], [0, 0, 0]);
    const luz = new T.PointLight(c.m.corLuz || 0xffcf8c, (E.LUZ_POSTE_INTENSITY || 1.4) * (c.luzes.length > 1 ? 1.3 : 1) * (c.m.forca || 1), (E.LUZ_POSTE_DISTANCE || 9) * (c.m.alcance || 1), 2);
    const v = new T.Vector3(p[0], p[1], p[2]); g.updateMatrixWorld(true); g.localToWorld(v); luz.position.copy(v); luz.userData.ownerObjId = c.obj.id;
    window.ObjDetLuz.luzPonto(eng, luz);
  }
  const comLuz = (fn) => (P, c) => { c.luz = (hex, int, op) => (window.ObjDetLuz ? window.ObjDetLuz.matLuz(c, hex, int, op) : c.K.emissor(hex, int)); c.luzes = fn(P, c); };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  /* [367ª] "Todos os 'Poste de iluminação pública' devem ter controle nas propriedades para ligar/desligar a luz": bloco "💡 Luz" em todos
     os modelos (obj.ligado = false apaga: sem luz na cena e lâmpada/vidro sem brilho — ObjDetLuz.matLuz já entende obj.ligado). */
  function painelExtra(obj) {
    const d = window.ObjDet.REG.poste, m = d && d.modelos[window.ObjDet.modeloDe(obj)]; if (!m) return '';
    const luz = '<div class="map-panel-section od-luz367"><div class="map-panel-section-title">💡 Luz</div><label class="map-panel-field"><span>Luz do poste</span><select id="obj-od-ligado367">'
      + '<option value="1"' + (obj.ligado !== false ? ' selected' : '') + '>Acesa</option><option value="0"' + (obj.ligado === false ? ' selected' : '') + '>Apagada</option></select></label></div>';
    if (!m.vidro) return luz;
    const v = obj.vidros === 'sem' || obj.vidros === 'quebrado' ? obj.vidros : 'inteiro';
    const ops = [['inteiro', 'Inteiros'], ['sem', 'Retirados (lâmpada à mostra)'], ['quebrado', 'Quebrados (trincas, furos e cacos no chão)']].map(([k, r]) => '<option value="' + k + '"' + (k === v ? ' selected' : '') + '>' + esc(r) + '</option>').join('');
    return luz + '<div class="map-panel-section od-vidros"><div class="map-panel-section-title">🪟 Vidros</div><label class="map-panel-field"><span>Estado dos vidros</span><select id="obj-od-vidros">' + ops + '</select></label></div>';
  }
  function wireExtra(panel, obj, ctx, salvarCampo) {
    const s = panel.querySelector('#obj-od-vidros'); if (s) s.addEventListener('change', () => salvarCampo({ vidros: s.value }));
    const l = panel.querySelector('#obj-od-ligado367'); if (l) l.addEventListener('change', () => salvarCampo({ ligado: l.value === '1' }));
  }

  const M = (rot, w, h, fn, ex) => Object.assign({ rotulo: rot, w, d: w, h, build: comLuz(fn), depois: luzPoste }, ex || {});
  registrar('poste', { naoApoio: true /* [196ª] não serve de apoio */, manterForma: true, padrao: 'reto', painelExtra, wireExtra, modelos: {
    reto: M('Poste 4,5 m com braço reto e pétala (vapor de sódio)', 0.18, 4.5, (P, c) => moderno(P, c, { braco: 0.9 }), { vidro: true }),
    curvo_led: M('Poste 8 m com braço curvo e luminária LED', 0.18, 8, (P, c) => moderno(P, c, { curvo: true, led: true, braco: 1.6 }), { corLuz: 0xf3f6ff, alcance: 1.4 }),
    duplo_led: M('Poste 8 m duplo (2 braços, LED) — canteiro central', 0.18, 8, (P, c) => moderno(P, c, { curvo: true, led: true, duplo: true, braco: 1.5 }), { corLuz: 0xf3f6ff, alcance: 1.5 }),
    jardim: M('Poste de jardim 3 m com globo', 0.3, 3, (P, c) => moderno(P, c, { jardim: true }), { corLuz: 0xffe2b0, alcance: 0.7, vidro: true }),
    colonial_rua: M('Poste colonial de rua 3,5 m — lanterna quadrada de 40 cm (vidro pontilhado)', 0.3, 3.5, (P, c) => colonial(P, c, { lanterna: 0.4, base: 0.3 }), { corLuz: 0xffd9a0, alcance: 0.85, vidro: true, info: 'Coluna quadrada de aço, base em degraus, capitel; lâmpada E27' }),
    colonial_jardim: M('Poste colonial de jardim 1,76 m — lanterna de 27 cm', 0.15, 1.76, (P, c) => colonial(P, c, { lanterna: 0.27, base: 0.15 }), { corLuz: 0xffd9a0, alcance: 0.55, forca: 0.6, vidro: true, info: 'Base de 15 × 15 cm' }),
    vitoriano: M('Poste vitoriano de ferro fundido 2,98 m — ornamentado', 0.4, 2.98, (P, c) => vitoriano(P, c, {}), { corLuz: 0xffd28f, alcance: 0.8, vidro: true, info: 'Base octogonal em relevo, fuste com caneluras e colares, travessa de escada, volutas e lanterna sextavada com coroa' }),
    vitoriano_cobre: M('Poste vitoriano ornamentado com lanterna de cobre', 0.4, 2.98, (P, c) => vitoriano(P, c, { cobre: true }), { corLuz: 0xffd28f, alcance: 0.8, vidro: true }),
    vitoriano_duplo: M('Poste vitoriano duplo 2,9 m — 2 lanternas a 82 cm', 0.34, 2.9, (P, c) => vitoriano(P, c, { duplo: true }), { corLuz: 0xffd28f, alcance: 0.9, vidro: true }),
    republicano: M('Poste ornamental de praça 4 m — 3 globos em braços de voluta', 0.48, 4.0, republicano, { corLuz: 0xffe2b0, alcance: 1.0, vidro: true, info: 'Ferro fundido verde-colonial, globos leitosos de 30 cm' }),
    cajado_bishop: M('Retrô — Poste cajado (Bishop\'s crook) 4,3 m, lanterna pendente', 0.4, 4.3, cajado, { corLuz: 0xffd28f, alcance: 0.9, vidro: true, info: 'Braço em gancho com voluta de reforço e lanterna de 4 faces pendurada a 0,6 m da coluna' }),
    globo_washington: M('Retrô — Poste com globo "Washington" 4 m (globo Ø 42 cm)', 0.44, 4.0, (P, c) => globoWashington(P, c, {}), { corLuz: 0xffe2b0, alcance: 1.0, vidro: true, info: 'Globo acrílico leitoso, coroa de pétalas e remate; verde federal' }),
    bolota_acorn: M('Retrô — Poste com luminária bolota (acorn) 4 m — Ø 40 × 66 cm', 0.44, 4.0, (P, c) => globoWashington(P, c, { bolota: true }), { corLuz: 0xffe2b0, alcance: 1.0, vidro: true }),
    napoleao_iii: M('Retrô — Candelabro parisiense Napoleão III 4,3 m (base 40 × 40 cm)', 0.4, 4.3, napoleao, { corLuz: 0xffd28f, alcance: 1.0, vidro: true, info: 'Pedestal quadrado com almofadas, fuste canelado, travessa de escada e lanterna de 4 faces com coroa' }),
    colonial_duplo: M('Retrô — Poste colonial duplo 2 m (2 lanternas sextavadas, braço de 1 m)', 0.15, 2.0, colonialDuplo, { corLuz: 0xffd9a0, alcance: 0.6, forca: 0.7, vidro: true }),
    lampiao_gas: M('Retrô — Lampião a gás (reprodução) 3,2 m', 0.36, 3.2, lampiaoGas, { corLuz: 0xffc978, alcance: 0.8, vidro: true, info: 'Coluna afunilada, apoio da escada do acendedor, lanterna afunilada com chaminé' }),
    decorativo_2: M('Poste decorativo 2,53 m — 2 lanternas penduradas (braços a 1,10 m)', 0.22, 2.53, decorativo2, { corLuz: 0xffd9a0, alcance: 0.75, vidro: true, info: 'Alumínio fundido, base de 22 × 22 cm' }),
  } });
})();
