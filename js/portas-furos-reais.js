/* =====================================================================================================================
 * js/portas-furos-reais.js — [341ª rodada, 11/11/2026] FUROS DE VERDADE NA FOLHA DA PORTA (window.PortasFuros341)
 *
 * Pedido (verbatim): "Sobre as portas ficarem sem a maçaneta e sem o trinco (deve haver as duas opções separadamente), a abertura feita na
 * madeira por dentro e os dois furos (um do eixo da maçaneta e outro para a passagem do trinco) devem ser modelados e existir de verdade.
 * Olhando o contorno da porta, a abertura para o trinco também deve estar ali. Deve ser possível olhar pelos buracos (quando está sem
 * maçaneta ou sem trinco)."
 *
 * Antes (334ª) "Sem maçaneta" + "Furo do trinco" só desenhava discos escuros por cima da folha. Agora, quando a porta está SEM MAÇANETA e/ou
 * SEM TRINCO (duas caixas separadas na janela da porta), a folha é refeita na faixa da fechadura com a furação de uma fechadura de embutir
 * (a mais comum nas portas de madeira daqui; máquina de 55 mm):
 *   • furo do eixo (Ø 22 mm) atravessando as duas faces, a 55 mm da borda e a 1,00 m do piso;
 *   • caixa da fechadura (mortise) escavada no miolo: 75 mm de fundo a partir da borda, 170 mm de altura, 16 mm de espessura (centrada);
 *   • rebaixo da testa na borda: 24 mm × 200 mm × 3 mm — é a "abertura do trinco" que se vê olhando o contorno da porta.
 * Com trinco: a caixa de aço da fechadura fica dentro do mortise (com o furo quadrado do cubo, de 8 mm — dá para ver através quando não há
 * maçaneta), a testa no rebaixo com a janela do trinco e a lingueta saindo 12 mm. Sem trinco: a fechadura foi retirada — o mortise fica vazio
 * e a borda mostra a fenda e o rebaixo; sem maçaneta também, o furo do eixo é passante (vê-se o outro lado).
 * As peças da folha que caem na faixa da fechadura (núcleo, perfis, fitas de borda — caixas ou extrusões retangulares) são recortadas: o resto
 * da peça vira caixas e a faixa recebe a furação em fatias (face / meio / miolo). Sem CSG, sem dependências; JavaScript global; file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const D0 = { eixoR: 0.011, maq: 0.055, morF: 0.075, morH: 0.17, morE: 0.016, testaW: 0.024, testaH: 0.20, testaP: 0.003, cuboR: 0.004, ling: 0.012 };

  /** opções efetivas (compatível com a 334ª: Maçaneta "Sem maçaneta" + "Furo do trinco") */
  function opcoes(el) {
    if (!el) return { semMac: false, semTri: false };
    const semMac = !!el.semMacaneta341 || el.macaneta334 === 'nenhuma';
    const semTri = !!el.semTrinco341 || (el.macaneta334 === 'nenhuma' && !!el.furoTrinco334 && el.semTrinco341 !== false);
    return { semMac, semTri };
  }

  /* ─────────── geometria: retângulos em fatias ─────────── */
  function boxGeo(T, x0, x1, y0, y1, z0, z1) { const g = new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return g; }
  function quadComFuro(T, x0, x1, y0, y1, z0, z1, cx, cy, r) {
    const sh = new T.Shape(); sh.moveTo(x0, y0); sh.lineTo(x1, y0); sh.lineTo(x1, y1); sh.lineTo(x0, y1); sh.lineTo(x0, y0);
    const h = new T.Path(); h.absarc(cx, cy, r, 0, Math.PI * 2, true); sh.holes.push(h);
    const g = new T.ExtrudeGeometry(sh, { depth: z1 - z0, bevelEnabled: false, curveSegments: 20 }); g.translate(0, 0, z0); return g;
  }
  /** junta geometrias (sem índice) numa só: posição, normal e uv */
  function juntar(T, gs) {
    const ps = [], ns = [], us = [];
    gs.forEach((g0) => { const g = g0.index ? g0.toNonIndexed() : g0; const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
      for (let i = 0; i < p.count; i++) { ps.push(p.getX(i), p.getY(i), p.getZ(i)); if (n) ns.push(n.getX(i), n.getY(i), n.getZ(i)); else ns.push(0, 0, 1); if (u) us.push(u.getX(i), u.getY(i)); else us.push(0, 0); }
      if (g !== g0) g.dispose(); g0.dispose(); });
    const out = new T.BufferGeometry(); out.setAttribute('position', new T.Float32BufferAttribute(ps, 3)); out.setAttribute('normal', new T.Float32BufferAttribute(ns, 3)); out.setAttribute('uv', new T.Float32BufferAttribute(us, 2));
    out.computeBoundingBox(); out.computeBoundingSphere(); return out;
  }
  const cortaR = (r, q) => { const a = { x0: Math.max(r.x0, q.x0), x1: Math.min(r.x1, q.x1), y0: Math.max(r.y0, q.y0), y1: Math.min(r.y1, q.y1) }; return (a.x1 - a.x0 > 1e-5 && a.y1 - a.y0 > 1e-5) ? a : null; };
  const dentro = (cx, cy, r) => cx > r.x0 + 1e-6 && cx < r.x1 - 1e-6 && cy > r.y0 + 1e-6 && cy < r.y1 - 1e-6;
  /** retângulo Q menos os vazios (retângulos) e, opcionalmente, um círculo — em caixas (compressão de coordenadas) */
  function regiaoMenos(T, Q, vazios, circ, z0, z1, out) {
    const xs = new Set([Q.x0, Q.x1]), ys = new Set([Q.y0, Q.y1]); let cq = null;
    vazios.forEach((v) => { xs.add(v.x0); xs.add(v.x1); ys.add(v.y0); ys.add(v.y1); });
    if (circ) { cq = cortaR({ x0: circ.x - circ.r, x1: circ.x + circ.r, y0: circ.y - circ.r, y1: circ.y + circ.r }, Q); if (cq) { xs.add(cq.x0); xs.add(cq.x1); ys.add(cq.y0); ys.add(cq.y1); } }
    const X = [...xs].filter((v) => v >= Q.x0 && v <= Q.x1).sort((a, b) => a - b), Y = [...ys].filter((v) => v >= Q.y0 && v <= Q.y1).sort((a, b) => a - b);
    for (let j = 0; j < Y.length - 1; j++) {
      let ini = null;
      const fecha = (i) => { if (ini != null) { out.push(boxGeo(T, X[ini], X[i], Y[j], Y[j + 1], z0, z1)); ini = null; } };
      for (let i = 0; i < X.length - 1; i++) {
        const mx = (X[i] + X[i + 1]) / 2, my = (Y[j] + Y[j + 1]) / 2, c = { x0: X[i], x1: X[i + 1], y0: Y[j], y1: Y[j + 1] };
        const vazio = vazios.some((v) => mx > v.x0 && mx < v.x1 && my > v.y0 && my < v.y1);
        const noCirc = cq && mx > cq.x0 && mx < cq.x1 && my > cq.y0 && my < cq.y1;
        if (vazio) { fecha(i); continue; }
        if (noCirc) { fecha(i); const cheio = Math.abs(c.x0 - (circ.x - circ.r)) < 1e-6 && Math.abs(c.x1 - (circ.x + circ.r)) < 1e-6 && Math.abs(c.y0 - (circ.y - circ.r)) < 1e-6 && Math.abs(c.y1 - (circ.y + circ.r)) < 1e-6;
          if (cheio) out.push(quadComFuro(T, c.x0, c.x1, c.y0, c.y1, z0, z1, circ.x, circ.y, circ.r));   /* pedaço do círculo cortado por outra peça: fica aberto (furo quadrado de poucos mm) */
          continue; }
        if (ini == null) ini = i;
      }
      fecha(X.length - 1);
    }
  }

  /* ─────────── referencial da folha ─────────── */
  function caixas(T, folha) {
    folha.updateWorldMatrix(true, true); const inv = new T.Matrix4().copy(folha.matrixWorld).invert(), M = new T.Matrix4(), out = [];
    folha.traverse((m) => { if (!m.isMesh || !m.geometry || !m.visible || m.userData.mac334 || m.userData.furo341) return; if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); M.multiplyMatrices(inv, m.matrixWorld); out.push({ m, M: M.clone(), bb: m.geometry.boundingBox.clone().applyMatrix4(M) }); });
    return out;
  }
  /** a matriz da peça (no referencial da folha) é só translação? devolve o deslocamento */
  function soTranslacao(M) { const e = M.elements; const id = Math.abs(e[0] - 1) < 1e-6 && Math.abs(e[5] - 1) < 1e-6 && Math.abs(e[10] - 1) < 1e-6 && Math.abs(e[1]) + Math.abs(e[2]) + Math.abs(e[4]) + Math.abs(e[6]) + Math.abs(e[8]) + Math.abs(e[9]) < 1e-6; return id ? { x: e[12], y: e[13], z: e[14] } : null; }
  /** extrusão de contorno retangular? devolve { buracos (Paths no referencial da folha) } ou null */
  function extrusaoRet(T, geo, off) {
    const pr = geo.parameters; if (!pr || !pr.shapes) return null; const shs = Array.isArray(pr.shapes) ? pr.shapes : [pr.shapes]; if (shs.length !== 1) return null;
    if (pr.options && pr.options.bevelEnabled) return null;
    const sh = shs[0], pts = sh.getPoints(4); let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    pts.forEach((p) => { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); });
    const ok = pts.every((p) => Math.min(Math.abs(p.x - x0), Math.abs(p.x - x1)) < 1e-4 || Math.min(Math.abs(p.y - y0), Math.abs(p.y - y1)) < 1e-4); if (!ok) return null;
    return { buracos: (sh.holes || []).map((h) => h.getPoints(18).map((p) => ({ x: p.x + off.x, y: p.y + off.y }))) };
  }
  const bbPts = (pts) => pts.reduce((a, p) => ({ x0: Math.min(a.x0, p.x), x1: Math.max(a.x1, p.x), y0: Math.min(a.y0, p.y), y1: Math.max(a.y1, p.y) }), { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity });

  /** refaz a folha com a furação. Devolve o nº de peças recortadas. */
  function aplicar(engine, el, folha, rt, baseYPorta, op375, segunda) {   /* [375ª F] op375 = furos só desta folha; segunda = a 2ª folha (dobradiça do outro lado) */
    const op = op375 || opcoes(el); if (!op.semMac && !op.semTri) return 0;
    const T = engine.THREE; if (!T || !folha || folha.userData.furos341) return 0;
    const cx = caixas(T, folha); if (!cx.length) return 0;
    const tot = new T.Box3(); cx.forEach((c) => tot.union(c.bb));
    const painel = cx.reduce((a, c) => { const s = c.bb.getSize(new T.Vector3()); const ar = s.x * s.y; return ar > a.ar ? { ar, c } : a; }, { ar: 0, c: null }).c; if (!painel) return 0;
    /* [359ª] lado e borda pelo painel principal (peças que passam da folha — trancas, perfis do batente que giram junto — empurravam a borda para fora) */
    const pb = painel.bb, W = pb.max.x - pb.min.x, centrada = Math.abs(Math.abs(pb.min.x) - Math.abs(pb.max.x)) < 0.05 * W;
    const hinge = centrada ? (el.abertura === 'esquerda' ? -1 : 1) * (segunda ? -1 : 1) : (Math.abs(pb.min.x) < Math.abs(pb.max.x) ? -1 : 1);
    const pW = folha.localToWorld(new T.Vector3(0, 0, 0)); const yH = folha.worldToLocal(new T.Vector3(pW.x, baseYPorta + 1.0, pW.z)).y;
    let xBm = null;   /* [375ª F] com o miolo de aletas, o maior painel termina no montante: a borda da folha é a do montante */
    cx.forEach((c) => { const l = c.bb.max.x - c.bb.min.x, x = hinge > 0 ? c.bb.min.x : c.bb.max.x, p = hinge > 0 ? pb.min.x : pb.max.x, fora = (p - x) * hinge; if (c.m.geometry.type === 'BoxGeometry' && l > 0.03 && c.bb.min.y < yH - 0.12 && c.bb.max.y > yH + 0.12 && c.bb.max.z - c.bb.min.z > 0.012 && fora > 0.012 && fora < 0.15) xBm = x; });
    const xB = xBm != null ? xBm : hinge > 0 ? pb.min.x : pb.max.x, xBt = hinge > 0 ? Math.max(tot.min.x, xB - 0.004) : Math.min(tot.max.x, xB + 0.004), s = -hinge;   /* s = sentido do trinco (para fora da borda) */
    /* [375ª F] montante estreito (veneziana, vidro): a fechadura cabe no montante — máquina e caixa menores, sem aparecer no meio das aletas */
    let lMont = Infinity; cx.forEach((c) => { const l = c.bb.max.x - c.bb.min.x; if (l > 0.03 && c.m.geometry.type === 'BoxGeometry' && c.bb.max.z - c.bb.min.z > 0.012 && c.bb.min.y < yH - 0.12 && c.bb.max.y > yH + 0.12 && Math.abs((s > 0 ? c.bb.max.x : c.bb.min.x) - xB) < 0.006) lMont = Math.min(lMont, l); });
    const estreito = lMont < 0.095, D = estreito ? Object.assign({}, D0, { maq: lMont * 0.5, morF: lMont - 0.006 }) : D0;
    const zc = (painel.bb.min.z + painel.bb.max.z) / 2, esp = painel.bb.max.z - painel.bb.min.z;
    const mE = Math.min(D.morE, esp * 0.46) / 2, tE = Math.min(D.testaW, esp * 0.7) / 2;
    const xE = xBt, xH = xE - s * D.maq;   /* eixo a 55 mm da borda de fora (fita de borda incluída) */
    const R = (a, b, y0, y1) => ({ x0: Math.min(a, b), x1: Math.max(a, b), y0, y1 });
    const faixa = R(xE, xE - s * (D.morF + 0.02), yH - D.testaH / 2 - 0.01, yH + D.testaH / 2 + 0.01);
    const mort = R(xE + s * 0.01, xE - s * D.morF, yH - D.morH / 2, yH + D.morH / 2);
    const testa = R(xE + s * 0.01, xE - s * D.testaP, yH - D.testaH / 2, yH + D.testaH / 2);
    const circ = { x: xH, y: yH, r: D.eixoR };
    const fatias = [[-Infinity, zc - tE, 0], [zc - tE, zc - mE, 1], [zc - mE, zc + mE, 2], [zc + mE, zc + tE, 1], [zc + tE, Infinity, 0]];
    let n = 0;
    cx.forEach(({ m, M, bb }) => {
      const Q = cortaR({ x0: bb.min.x, x1: bb.max.x, y0: bb.min.y, y1: bb.max.y }, faixa); if (!Q) return;
      if (Array.isArray(m.material)) return; const off = soTranslacao(M); if (!off) return;
      const g = m.geometry, ehBox = g.type === 'BoxGeometry', ex = !ehBox && g.type === 'ExtrudeGeometry' ? extrusaoRet(T, g, off) : null; if (!ehBox && !ex) return;
      /* alguma furação atinge esta peça? */
      const zz0 = bb.min.z, zz1 = bb.max.z, cR = { x0: circ.x - circ.r, x1: circ.x + circ.r, y0: circ.y - circ.r, y1: circ.y + circ.r };
      const pegaZ = (a, b) => zz1 > a + 1e-6 && zz0 < b - 1e-6;
      let atinge = !!cortaR(Q, cR) || (pegaZ(zc - tE, zc + tE) && !!cortaR(Q, testa)) || (pegaZ(zc - mE, zc + mE) && !!cortaR(Q, mort));
      if (ex && ex.buracos.length) { const furoNaFaixa = ex.buracos.some((h) => !!cortaR(bbPts(h), faixa)); if (furoNaFaixa) { const eixoNoFuro = ex.buracos.some((h) => dentro(circ.x, circ.y, bbPts(h))); if (pegaZ(zc - tE, zc + tE) || !eixoNoFuro) return; atinge = false; } }
      if (!atinge) return;
      const peças = [], B = { x0: bb.min.x, x1: bb.max.x, y0: bb.min.y, y1: bb.max.y };
      /* o resto da peça (fora da faixa) */
      if (ehBox) regiaoMenos(T, B, [Q], null, zz0, zz1, peças);
      else {
        const sh = new T.Shape(), q = Q;   /* contorno com o entalhe da faixa (a faixa encosta na borda) */
        const pts = [[B.x0, B.y0], [B.x1, B.y0], [B.x1, B.y1], [B.x0, B.y1]];
        const ent = s > 0 ? [[B.x1, q.y1], [q.x0, q.y1], [q.x0, q.y0], [B.x1, q.y0]] : [[B.x0, q.y0], [q.x1, q.y0], [q.x1, q.y1], [B.x0, q.y1]];
        /* [359ª] "Sobre a porta 9, ao deixar 'Sem maçaneta', a porta ficou sem uma parte de baixo." — com o trinco à direita (s > 0) o contorno
           pulava o canto de baixo à direita (pts[1]): ia de (x0, y0) direto a (x1, y da faixa) e cortava um triângulo da folha embaixo. */
        const poly = s > 0 ? [pts[0], pts[1], ent[3], ent[2], ent[1], ent[0], pts[2], pts[3]] : [pts[0], pts[1], pts[2], pts[3], ent[3], ent[2], ent[1], ent[0]];
        poly.forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y))); sh.closePath();
        ex.buracos.forEach((h) => { const p = new T.Path(); h.forEach((pt, i) => (i ? p.lineTo(pt.x, pt.y) : p.moveTo(pt.x, pt.y))); sh.holes.push(p); });
        const ge = new T.ExtrudeGeometry(sh, { depth: zz1 - zz0, bevelEnabled: false, curveSegments: 18 }); ge.translate(0, 0, zz0); peças.push(ge);
      }
      /* a faixa, em fatias */
      fatias.forEach(([a, b, k]) => {
        const z0 = Math.max(a, zz0), z1 = Math.min(b, zz1); if (z1 - z0 < 1e-6) return;
        const vaz = []; if (k >= 1) { const t = cortaR(testa, Q); if (t) vaz.push(t); } if (k === 2) { const mo = cortaR(mort, Q); if (mo) vaz.push(mo); }
        regiaoMenos(T, Q, vaz, circ, z0, z1, peças);
      });
      if (!peças.length) return;
      const nova = juntar(T, peças); nova.translate(-off.x, -off.y, -off.z); nova.computeBoundingBox(); nova.computeBoundingSphere();
      const velha = m.geometry; m.geometry = nova; try { velha.dispose(); } catch (e) { /* ignora */ }
      m.userData.furado341 = true; n++;
    });
    /* ferragens: com trinco, a fechadura volta para dentro do mortise */
    const wf = engine.mode === 'wireframe';
    const aco = wf ? new T.MeshBasicMaterial({ color: 0x78c8ff, wireframe: true }) : new T.MeshStandardMaterial({ color: 0x8e949b, roughness: 0.45, metalness: 0.8 });
    const latao = wf ? aco : new T.MeshStandardMaterial({ color: hexNum(el.corMacaneta334, 0xc9cdd2), roughness: 0.3, metalness: 0.85 });
    const add = (geo, mt) => { const k = new T.Mesh(geo, mt); k.userData.mac334 = true; k.userData.furo341 = true; if (folha.userData && folha.userData.pick) k.userData.pick = folha.userData.pick; folha.add(k); return k; };
    if (!n) {   /* [375ª F] folha que não é de caixas (chapa fundida, vidro): a abertura aparece como marca escura do tamanho dos furos */
      const esc = new T.MeshStandardMaterial({ color: 0x0b0b0c, roughness: 0.95 }), z = [painel.bb.min.z - 0.0008, painel.bb.max.z + 0.0008];
      if (op.semMac) z.forEach((zz) => { const k = add(new T.CylinderGeometry(D.eixoR, D.eixoR, 0.0012, 18), esc); k.rotation.x = Math.PI / 2; k.position.set(xH, yH, zz); });
      if (op.semTri) { const k = add(new T.BoxGeometry(0.0012, D.testaH, 2 * tE), esc); k.position.set(xE + s * 0.0006, yH, zc); }
      folha.userData.furos341 = { semMac: op.semMac, semTri: op.semTri, xH, yH, xE, s, pecas: 0 }; return 0;
    }
    if (!op.semTri) {
      const cx0 = xE - s * (D.testaP + 0.003), cx1 = xE - s * (D.morF - 0.004), e2 = mE - 0.0008;
      /* caixa da fechadura com o furo do cubo (quadrado de 8 mm) no eixo */
      const cubo = { x: xH, y: yH, r: D.cuboR }, pc = [];
      regiaoMenos(T, R(cx0, cx1, yH - D.morH / 2 + 0.003, yH + D.morH / 2 - 0.003), [R(xH - D.cuboR, xH + D.cuboR, yH - D.cuboR, yH + D.cuboR)], null, zc - e2, zc + e2, pc);
      add(juntar(T, pc), aco);
      /* testa (chapa no rebaixo) com a janela do trinco */
      const tx0 = xE - s * D.testaP, tx1 = xE - s * 0.0002, jw = 0.028, jz = Math.min(0.0065, tE - 0.004), pt = [];
      [[yH - D.testaH / 2, yH - jw / 2, zc - tE + 0.0005, zc + tE - 0.0005], [yH + jw / 2, yH + D.testaH / 2, zc - tE + 0.0005, zc + tE - 0.0005], [yH - jw / 2, yH + jw / 2, zc - tE + 0.0005, zc - jz], [yH - jw / 2, yH + jw / 2, zc + jz, zc + tE - 0.0005]]
        .forEach(([y0, y1, z0, z1]) => pt.push(boxGeo(T, Math.min(tx0, tx1), Math.max(tx0, tx1), y0, y1, z0, z1)));
      add(juntar(T, pt), latao);
      /* lingueta saindo 12 mm (chanfrada: mais curta de um lado) */
      const lg = new T.Shape(), L = D.ling, a0 = xE - s * D.testaP, a1 = xE + s * L, h2 = jw / 2 - 0.002;
      lg.moveTo(0, -h2); lg.lineTo(L + D.testaP, -h2); lg.lineTo(L + D.testaP, h2 * 0.1); lg.lineTo(D.testaP + L * 0.25, h2); lg.lineTo(0, h2); lg.closePath();
      const gl = new T.ExtrudeGeometry(lg, { depth: 2 * jz - 0.001, bevelEnabled: false }); gl.translate(0, 0, -(2 * jz - 0.001) / 2);
      const kl = add(gl, latao); kl.position.set(a0, yH, zc); if (s < 0) kl.rotation.y = Math.PI; void a1;
    }
    folha.userData.furos341 = { semMac: op.semMac, semTri: op.semTri, xH, yH, xE, s, pecas: n };
    return n;
  }
  function hexNum(h, d) { if (typeof h === 'number') return h; const m = /^#?([0-9a-f]{6})$/i.exec(String(h || '')); return m ? parseInt(m[1], 16) : d; }

  window.PortasFuros341 = { aplicar, opcoes, medidas: D0 };
})();
