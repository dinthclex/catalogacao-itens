/* =====================================================================================================================
 * js/objetos/od-estradas.js — [230ª rodada, 12/10/2026] ESTRADAS EM TRAÇADO LIVRE (tipo 'estrada', window.Estradas).
 *
 * Rua, avenida e rodovias desenhadas por pontos (Bézier + arcos com Shift — ver js/objetos/od-tracado.js), com greide (curvas verticais),
 * viadutos que passam por cima de vias, ferrovias e objetos (subida automática) e pilares automáticos (opcionais).
 *   • Seção: rua 13 m (2 × 3,5 m + calçadas de 3 m), avenida 23 m (2 × 2 faixas + canteiro de 2 m + calçadas de 3,5 m), rodovia de pista
 *     simples 12,2 m (2 × 3,6 m + acostamentos de 2,5 m) e rodovia duplicada 23 m (2 × 2 faixas + canteiro com barreira).
 *   • Tabuleiro elevado (greide > 0,5 m): laje de 1,1 m, barreiras tipo New Jersey de 0,87 m nas bordas, encontros nas pontas.
 *   • Abaixo do chão (greide < −1,5 m): túnel com paredes, teto (gabarito de 5,5 m) e emboques.
 *   • Pilares: Tracado.pilares (vão de 30 m); pista larga = 2 colunas com travessa.
 * TRÂNSITO: carro com "Dirigir sozinho" posto sobre uma estrada segue a faixa da direita (sentido pelo rumo do carro), freia nas curvas
 *   (v ≤ √(2,2·R)), mantém distância do carro da frente, passa para a estrada seguinte quando as pontas se encontram (≤ 5 m) e faz o retorno
 *   no fim. Sobe/desce os viadutos (elevação e arfagem do carro). O carro que você dirige também sobe no tabuleiro (ODPredio.pisoCarro).
 * [247ª] PLANTA DE PLANEJAMENTO (obj.obra, ver od-tracado.js › obraDe): pronta (asfalto) → base → terraplenagem → guia tracejada; túneis
 *   revestidos por anéis (tuneladora) e pilares nascendo no relevo. Construída pela Construtora viária (js/objetos/od-construtora-viaria.js).
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet || !window.Tracado) return;
  const OD = window.ObjDet, TR = window.Tracado, cl = (v, a, b) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2;
  /* seção transversal: faixas de rolamento (pista), calçadas/acostamentos e canteiro */
  const SECOES = {
    rua: { rotulo: 'Rua de mão dupla (13 m)', W: 13, pista: [-3.5, 3.5], calcada: 3, faixas: [1.75], vmax: 40 / 3.6, linhas: [{ o: 0, cor: '#facc15', duplo: true }], bordas: true },
    avenida: { rotulo: 'Avenida (23 m, canteiro central)', W: 23, pista: [-8, 8], canteiro: 1, calcada: 3.5, faixas: [2.75, 6.25], vmax: 60 / 3.6, linhas: [{ o: 4.5, cor: '#ffffff', tracejada: true }, { o: -4.5, cor: '#ffffff', tracejada: true }], bordas: true },
    rodovia: { rotulo: 'Rodovia de pista simples (12,2 m)', W: 12.2, pista: [-6.1, 6.1], acost: 2.5, faixas: [1.8], vmax: 80 / 3.6, linhas: [{ o: 0, cor: '#facc15', tracejada: true }, { o: 3.6, cor: '#ffffff' }, { o: -3.6, cor: '#ffffff' }] },
    rodovia_dupla: { rotulo: 'Rodovia duplicada (23 m, 2 × 2 faixas)', W: 23, pista: [-11.5, 11.5], canteiro: 1.5, barreira: true, acost: 2.5, faixas: [3.25, 6.75], vmax: 100 / 3.6, linhas: [{ o: 5, cor: '#ffffff', tracejada: true }, { o: -5, cor: '#ffffff', tracejada: true }, { o: 8.5, cor: '#ffffff' }, { o: -8.5, cor: '#ffffff' }, { o: 1.7, cor: '#facc15' }, { o: -1.7, cor: '#facc15' }] },
  };
  const secao = (o) => SECOES[OD.modeloDe(o)] || SECOES.rua;
  const larguraDe = (o) => (o.tipo === 'ferrovia' ? 5 : secao(o).W);

  /* ─────────────────────────── textura do asfalto com a sinalização (u ao longo, v através) ─────────────────────────── */
  function texPista(K, modelo) {
    const S = SECOES[modelo] || SECOES.rua, [a, b] = S.pista, larg = b - a;
    /* [366ª] "textura borrada de perto, mesmo com anisotrópico 16x": era 256 × 256 px para a LARGURA INTEIRA da pista (23 m → 9 cm por pixel: a
       faixa de 15 cm tinha 1,6 px) e o filtro anisotrópico ficava em 4. Como as engines fazem (sinalização em alta resolução no sentido
       transversal + mipmaps + anisotrópico no máximo + o detalhe do grão num ladrilho que repete — o AsfaltoHiFi): 512 × 1024 px (≈ 2 cm/px na
       largura, ≈ 2,3 cm/px no comprimento), anisotrópico no máximo da placa de vídeo. */
    return K.textura('estradaTex_' + modelo + '@366', (g, w, h) => {
      g.fillStyle = '#3a3d41'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 1800 * 8; i++) { const v = 48 + Math.random() * 30 | 0; g.fillStyle = 'rgba(' + v + ',' + v + ',' + (v + 3) + ',.5)'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
      const yDe = (o) => (1 - (o - a) / larg) * h, lw = Math.max(2, h * 0.15 / larg);
      (S.linhas || []).forEach((L) => {
        g.fillStyle = L.cor; const y = yDe(L.o);
        if (L.duplo) { g.fillRect(0, y - lw * 1.6, w, lw); g.fillRect(0, y + lw * 0.6, w, lw); }
        else if (L.tracejada) { for (let x = 0; x < w; x += w / 2) g.fillRect(x, y - lw / 2, w / 4, lw); }
        else g.fillRect(0, y - lw / 2, w, lw);
      });
      if (S.bordas) { g.fillStyle = '#e5e7eb'; g.fillRect(0, yDe(a + 0.15) - lw / 2, w, lw); g.fillRect(0, yDe(b - 0.15) - lw / 2, w, lw); }
    }, 512, 1024, { roughness: 0.95 });
  }
  /** [366ª] material da superfície da pista com "polygon offset" (puxa a pista para a frente no teste de profundidade): o asfalto fica a 3 cm do
   *  chão e o acostamento a 2,5 cm; de longe (voo livre, curvas vistas do alto) esses centímetros somem na precisão do Z-buffer e as superfícies
   *  piscavam (z-fighting). É a técnica padrão das engines para estradas e decalques. Um clone por material e por motor. */
  function comOffset366(c, mat, f) {
    if (!mat || mat.wireframe) return mat; const E = c.engine || window, C = E._poly366 || (E._poly366 = new Map()), k = mat.uuid + '|' + f; if (C.has(k)) return C.get(k);
    const m = mat.userData && mat.userData.asfaltoTex ? mat : mat.clone(); m.polygonOffset = true; m.polygonOffsetFactor = -f; m.polygonOffsetUnits = -f;
    if (m !== mat) m.userData = Object.assign({}, mat.userData, { odCompartilhado: true }); C.set(k, m); return m;
  }
  function anisoMax366(c, tex) { try { if (tex && c.engine && c.engine.renderer) { const a = Math.min(16, c.engine.renderer.capabilities.getMaxAnisotropy() || 8); if (tex.anisotropy !== a) { tex.anisotropy = a; tex.needsUpdate = true; } } } catch (e) { /* ignora */ } }

  /* ─────────────────────────── 3D ─────────────────────────── */
  function construirEstrada(P, c) {
    const { T, K, obj } = c, modelo = OD.modeloDe(obj), S = secao(obj), A = TR.amostrar(obj, 1), todos = A.pts, wf = K.wf;
    const W = S.W, [pa, pb] = S.pista, eleva = (p) => p.alt > 0.5;   /* [247ª] altura sobre o chão real (relevo) */
    /* [247ª] planta de planejamento: só a parte pronta é via de verdade; terraplenagem e base em andamento; o resto é guia tracejada */
    const ob = TR.obraDe ? TR.obraDe(obj, A.L) : null, entre = (a, b) => todos.filter((p) => p.s >= a - 1e-6 && p.s <= b + 1e-6);
    const pts = ob ? entre(0, ob.asf) : todos, ateTerra = ob ? entre(0, ob.terra) : todos;
    let asf0 = wf ? K.plastico() : texPista(K, modelo); if (!wf && window.AsfaltoHiFi && AsfaltoHiFi.aplicar) { try { asf0 = AsfaltoHiFi.aplicar(asf0, c, { chave: 'estrada_' + modelo }); } catch (e) { /* ignora */ } }   /* [247ª] asfalto realista (js/objetos/asfalto-hifi.js) */
    if (!wf && asf0 && asf0.map) anisoMax366(c, asf0.map);
    const asf = wf ? asf0 : comOffset366(c, asf0, 2), conc = K.pintado(0xa8a29e), calc = K.pintado(0xb8b2a7), meio = wf ? K.pintado(0x9ca3af) : comOffset366(c, K.pintado(0x9ca3af), 1), grama = K.pintado(0x4d7c0f);
    const dy = 0.03;   /* sobre o chão, sem disputar com ele */
    if (pts.length > 1) {
      /* pista (uma faixa varrida com a textura da sinalização) */
      P.add(TR.varrer(T, pts, [[pb, dy], [pa, dy]], { uvU: 12 }), asf, 0, 0, 0);
      /* canteiro central / barreira */
      if (S.canteiro) { const cw = S.canteiro; P.add(TR.varrer(T, pts, [[cw, dy], [cw, 0.18], [-cw, 0.18], [-cw, dy]], {}), S.barreira ? conc : grama, 0, 0, 0); }
      /* calçadas (com meio-fio) ou acostamentos */
      if (S.calcada) [-1, 1].forEach((sg) => { const i0 = sg > 0 ? pb : pa, i1 = sg * (W / 2); const perf = sg > 0 ? [[i1, 0.15], [i0, 0.15], [i0, dy]] : [[i0, dy], [i0, 0.15], [i1, 0.15]]; P.add(TR.varrer(T, pts, perf, {}), calc, 0, 0, 0); });
      else if (S.acost) [-1, 1].forEach((sg) => { const i0 = sg > 0 ? pb : pa, i1 = sg * (W / 2); P.add(TR.varrer(T, pts, sg > 0 ? [[i1, dy - 0.005], [i0, dy - 0.005]] : [[i0, dy - 0.005], [i1, dy - 0.005]], {}), meio, 0, 0, 0); });
    }
    /* tabuleiro elevado: laje (até a frente da terraplenagem/pontes), barreiras New Jersey (só no trecho pronto) e encontros */
    TR.trechos(ateTerra, eleva).forEach((t) => {
      /* [250ª] "não está se podendo ver a ponte das estradas por baixo": o perfil da laje estava no sentido inverso (faces viradas para
       * dentro, descartadas de baixo e dos lados). Agora: lateral esquerda → fundo → lateral direita, com os cantos duplicados (arestas vivas). */
      P.add(TR.varrer(T, t, [[-W / 2, 0], [-W / 2, -1.1], [-W / 2, -1.1], [W / 2, -1.1], [W / 2, -1.1], [W / 2, 0]], { fechadoPerfil: false }), conc, 0, 0, 0);
      [t[0], t[t.length - 1]].forEach((p) => { const prof = Math.max(0.6, p.alt); P.caixa(1.2, prof, W + 1, p.x, p.y - prof / 2 - 0.05, p.z, conc, { ry: Math.atan2(-p.tz, p.tx) }); });   /* [247ª] encontro atravessado na via (antes ficava ao comprido) */
    });
    TR.trechos(pts, eleva).forEach((t) => {
      [-1, 1].forEach((sg) => { const e = sg * W / 2, i = sg * (W / 2 - 0.4); P.add(TR.varrer(T, t, sg > 0 ? [[e, 0], [e, 0.87], [i + sg * 0.25, 0.87], [i, 0.25], [i, dy]] : [[i, dy], [i, 0.25], [i + sg * 0.25, 0.87], [e, 0.87], [e, 0]], {}), conc, 0, 0, 0); });
    });
    /* pilares (2 colunas em pista larga) com travessa — nascem no chão do relevo (yBase) */
    TR.pilares(obj, { esp: 1.1 }).filter((pl) => !ob || pl.s <= ob.terra).forEach((pl) => {
      const ry = Math.atan2(-pl.tz, pl.tx), y0 = pl.yBase || 0, h = Math.max(0.5, pl.yTopo - y0), nx = -pl.tz, nz = pl.tx, cols = W > 15 ? [-W / 4, W / 4] : [0];
      cols.forEach((off) => P.cil(0.55, 0.65, h, pl.x + nx * off, y0 + h / 2, pl.z + nz * off, conc, { seg: 16 }));
      P.caixa(1.6, 1.0, W * 0.9, pl.x, pl.yTopo - 0.5, pl.z, conc, { ry: ry + 0 });
    });
    /* [247ª] túneis (subsolo e montanha): anéis de concreto (aduelas) até onde a tuneladora já chegou, pórticos nas bocas */
    if (TR.tunel3D) TR.tunel3D(P, c, obj, { A, meia: W / 2 + 0.6, c: 2.0, ate: ob ? Math.max(ob.terra, ob.tunel) : Infinity });
    if (ob) {
      /* base (brita graduada compactada) e terraplenagem (solo exposto, um pouco mais larga) */
      const base = entre(ob.asf, ob.base), terra = entre(ob.base, ob.terra), elev = (lst, d) => lst.map((p) => Object.assign({}, p, { y: p.y + d }));
      if (base.length > 1) P.add(TR.varrer(T, elev(base, 0.02), [[W / 2, 0], [-W / 2, 0]], { uvU: 6 }), wf ? K.plastico() : K.textura('estrada_brita', (g, w, h) => { g.fillStyle = '#857f76'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2200; i++) { const v = 95 + Math.random() * 70 | 0; g.fillStyle = 'rgb(' + v + ',' + (v - 3) + ',' + (v - 8) + ')'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }, 128, 128, { roughness: 0.98 }), 0, 0, 0);
      if (terra.length > 1) P.add(TR.varrer(T, elev(terra, 0.012), [[W / 2 + 1, 0], [-W / 2 - 1, 0]], { uvU: 6 }), wf ? K.plastico() : K.textura('estrada_terra', (g, w, h) => { g.fillStyle = '#8a6a4a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 1600; i++) { const v = Math.random(); g.fillStyle = v < 0.5 ? 'rgba(110,80,52,.6)' : 'rgba(150,115,80,.5)'; g.fillRect(Math.random() * w, Math.random() * h, 3, 2); } g.strokeStyle = 'rgba(60,40,25,.35)'; for (let x = 0; x < w; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 6, h); g.stroke(); } }, 128, 128, { roughness: 1 }), 0, 0, 0);
      if (TR.guia3D) TR.guia3D(P, c, obj, ob.terra, W / 2, A);
    }
  }

  /* ─────────────────────────── 2D ─────────────────────────── */
  function draw2D(renderer, ctx, obj) {
    const S = secao(obj), z = renderer.view.zoom;
    TR.desenharBanda2D(renderer, ctx, obj, S.W, '#4b5058', (pts) => {
      const linha = (off, cor, dash, lw) => { ctx.beginPath(); pts.forEach((p, i) => { const x = (p.x - p.tz * off) * z, y = (p.z + p.tx * off) * z; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }); ctx.setLineDash(dash || []); ctx.strokeStyle = cor; ctx.lineWidth = lw || 1; ctx.stroke(); ctx.setLineDash([]); };
      if (S.calcada) [-1, 1].forEach((sg) => { const a = sg > 0 ? S.pista[1] : S.pista[0], b = sg * S.W / 2; ctx.beginPath(); pts.forEach((p, i) => { const x = (p.x - p.tz * a) * z, y = (p.z + p.tx * a) * z; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }); for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; ctx.lineTo((p.x - p.tz * b) * z, (p.z + p.tx * b) * z); } ctx.closePath(); ctx.fillStyle = '#a8a29e'; ctx.fill(); });
      if (S.canteiro) { const cw = S.canteiro; ctx.beginPath(); pts.forEach((p, i) => { const x = (p.x - p.tz * cw) * z, y = (p.z + p.tx * cw) * z; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }); for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; ctx.lineTo((p.x + p.tz * cw) * z, (p.z - p.tx * cw) * z); } ctx.closePath(); ctx.fillStyle = S.barreira ? '#a8a29e' : '#4d7c0f'; ctx.fill(); }
      (S.linhas || []).forEach((L) => { if (L.duplo) { linha(L.o - 0.12, L.cor, null, Math.max(1, 0.12 * z)); linha(L.o + 0.12, L.cor, null, Math.max(1, 0.12 * z)); } else linha(L.o, L.cor, L.tracejada ? [Math.max(3, 4 * z), Math.max(3, 4 * z)] : null, Math.max(1, 0.15 * z)); });
    });
  }

  /* ─────────────────────────── trânsito nas estradas ─────────────────────────── */
  const _ia = new Map();   /* id do carro → { est, s, dir, v } */
  const mapa = () => (window.View3D && View3D._map) || null;
  const mundoDir = (o, tx, tz) => { const a = o.angulo || 0; return { x: tx * Math.cos(a) - tz * Math.sin(a), z: tx * Math.sin(a) + tz * Math.cos(a) }; };
  function pontaMundo(est, fim) { const A = TR.amostrar(est, 1), p = TR.noS(A, fim ? A.L : 0); return TR.paraMundo(est, p.x, p.z); }
  function quadroEstradas(dt, view, eng) {
    const m = mapa(); if (!m || !eng) return; const ests = (window.Desempenho ? Desempenho.porTipo(m, 'estrada') : (m.objects || []).filter((o) => o.tipo === 'estrada'));   /* [241ª] índice por tipo */ if (!ests.length) { _ia.clear(); return; }
    dt = Math.min(dt || 0.016, 0.1);
    const outros = window.ODTransito && ODTransito.ia ? ODTransito.ia : new Map();
    const carros = (window.Desempenho ? Desempenho.porTipo(m, 'carro').concat(Desempenho.porTipo(m, 'onibus')) : (m.objects || [])).filter((o) => (o.tipo === 'carro' || o.tipo === 'onibus') && o.veiculo && o.veiculo.autonomo);
    const cp = eng.camera3 ? eng.camera3.getWorldPosition(new eng.THREE.Vector3()) : null;
    carros.forEach((o) => {
      if (view && view._carroControlado === o) return;
      let ia = _ia.get(o.id);
      if (ia && !ests.includes(ia.est)) { _ia.delete(o.id); ia = null; }
      if (!ia) {
        const oi = outros.get && outros.get(o.id); if (oi && oi.s) return;   /* já está no trânsito das ruas (grafo viário) */
        let best = null; ests.forEach((e) => { const r = TR.maisProximoMundo(e, o.x, o.y); if (r && r.d <= larguraDe(e) / 2 + 0.5 && Math.abs(r.yMundo - (+o.elevacao || 0)) < 2.5 && (!best || r.d < best.r.d)) best = { e, r }; });
        if (!best) return;
        const t = mundoDir(best.e, best.r.tx, best.r.tz), a = o.angulo || 0, dir = Math.cos(a) * t.x + Math.sin(a) * t.z >= 0 ? 1 : -1;
        ia = { est: best.e, s: best.r.s, dir, v: +o._velocidade || 0 }; _ia.set(o.id, ia);
      }
      if (cp && Math.hypot(o.x - cp.x, o.y - cp.z) > 450) return;   /* hibernando */
      const e = ia.est, A = TR.amostrar(e, 1), S = secao(e), p = TR.noS(A, ia.s);
      let vmax = Math.min(S.vmax, Math.sqrt(2.2 * Math.max(8, p.R)));
      const pf = TR.noS(A, ia.s + ia.dir * 25); vmax = Math.min(vmax, Math.sqrt(2.2 * Math.max(8, pf.R)) + 1.5);   /* olha a curva à frente */
      _ia.forEach((q, id) => { if (id === o.id || q.est !== e || q.dir !== ia.dir) return; const gap = (q.s - ia.s) * ia.dir; if (gap > 0 && gap < 35) vmax = Math.min(vmax, Math.sqrt(2 * 4.5 * Math.max(0, gap - 7))); });
      ia.v = ia.v < vmax ? Math.min(vmax, ia.v + 2.4 * dt) : Math.max(vmax, ia.v - 7 * dt);
      ia.s += ia.dir * ia.v * dt;
      if (!A.fechado && (ia.s > A.L || ia.s < 0)) {
        const fim = ia.s > A.L, pw = pontaMundo(e, fim); let prox = null;
        ests.forEach((e2) => { if (e2 === e) return; [false, true].forEach((f2) => { const q = pontaMundo(e2, f2); if (Math.hypot(q.x - pw.x, q.z - pw.z) < 5) prox = { e2, f2 }; }); });
        if (prox) { const A2 = TR.amostrar(prox.e2, 1); ia.est = prox.e2; ia.s = prox.f2 ? A2.L : 0; ia.dir = prox.f2 ? -1 : 1; }
        else { ia.dir = -ia.dir; ia.s = cl(ia.s, 0, A.L); }
      }
      const q = TR.noS(TR.amostrar(ia.est, 1), ia.s), t = mundoDir(ia.est, q.tx * ia.dir, q.tz * ia.dir), n = { x: -t.z, z: t.x }, off = secao(ia.est).faixas[secao(ia.est).faixas.length - 1 > 0 ? 0 : 0];
      const w = TR.paraMundo(ia.est, q.x, q.z), x = w.x + n.x * off, z = w.z + n.z * off;
      const ang = Math.atan2(t.z, t.x), dA = ((ang - (o.angulo || 0) + Math.PI * 3) % TAU) - Math.PI;
      o.x = x; o.y = z; o.angulo = (o.angulo || 0) + dA; o._velocidade = ia.v; o._direcao = cl(dA / Math.max(dt, 1e-3) * 0.25, -0.5, 0.5);
      const yEl = q.y + (+ia.est.elevacao || 0); o.elevacao = Math.abs(yEl) > 0.05 ? +yEl.toFixed(3) : 0; o._arfagem = Math.atan(q.rampa * ia.dir); o._noPredio = Math.abs(yEl) > 0.05;
    });
  }

  /* ─────────────────────────── painel ─────────────────────────── */
  function painel(obj) { return TR.painelHtml(obj); }
  function wire(panel, obj, ctx, salvar) { TR.ligarPainel(panel, obj, salvar); }

  /* ─────────────────────────── registro ─────────────────────────── */
  function garantirCategoria() { const C = window.ObjCategorias; if (!C || !C.CATEGORIAS || C.CATEGORIAS.some((x) => x.id === 'cidade')) return; const i = C.CATEGORIAS.findIndex((x) => x.id === 'outros'); C.CATEGORIAS.splice(i < 0 ? C.CATEGORIAS.length : i, 0, { id: 'cidade', label: 'Objetos da cidade', cor: '#f97316', icone: '🏙️' }); }
  garantirCategoria();
  const ICONE = '<path d="M4 21c3-6 5-9 8-12s6-5 8-6"/><path d="M7 21c2-4 4-7 7-10s5-4 7-5" stroke-dasharray="2 2"/>';
  if (window.InfraTipos && InfraTipos.registrar) InfraTipos.registrar('estrada', { rotulo: 'Estrada em traçado livre (curvas, viadutos, túneis)', categoria: 'cidade', especial: true, perfil: { w: 60, d: 14, h: 1.2, y0: 0, color: 0x3a3d41 }, icone: ICONE, build: () => true });
  if (window.ObjCategorias && ObjCategorias.definir) ObjCategorias.definir('estrada', 'cidade');
  const modelos = {}; Object.keys(SECOES).forEach((k) => { modelos[k] = { rotulo: SECOES[k].rotulo + ' — traçado livre com curvas, greide, viadutos e pilares', info: 'Desenhe o traçado no painel (✏️ Desenhar traçado); Shift = arco', w: 60, d: SECOES[k].W + 2, h: 1.2, build: construirEstrada, colisores: () => [] }; });
  OD.registrar('estrada', { rotulo: 'Estrada (traçado livre)', padrao: 'rua', naoApoio: true, semEmpilhar: true, painelExtra: painel, wireExtra: wire, modelos });
  if (window.ObjectTypes && ObjectTypes.register) ObjectTypes.register('estrada', Object.assign({}, ObjectTypes.get('estrada') || {}, { semCaixa2D: true, matchesDraw2D: (o) => o.tipo === 'estrada', draw2D }));   /* [230ª] MESCLA com o registro do ObjDet (register substitui) */
  if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro) EnvironmentTimeSystem.porQuadro.push(quadroEstradas);
  window.Estradas = { SECOES, secao, larguraDe, construirEstrada, draw2D, quadroEstradas, ia: _ia };
})();
