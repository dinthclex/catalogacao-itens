/* =====================================================================================================================
 * js/pc/pc-memorias-detalhadas.js — [297ª rodada, 28/10/2026] PENTES DE MEMÓRIA DETALHADOS (window.PCMemorias)
 *
 * Pedido (verbatim): "Detalhe mais as RAM. Pesquise formatos, medidas, saliências, detalhes e documentação das versões DDR, DDR2, DDR3, DDR4 e
 * antes desta tecnologia. Implemente os múltiplos contatos e rasgo no meio da placa característico das versões, as células de memória soldadas em
 * cada placa, lado única e lado duplo etc."
 *
 * Medidas (JEDEC / Wikipedia "DIMM"; ver assets/pesquisas/bancada-pc-conectores-memorias-crt.md):
 *   geração   pinos  por lado  passo     altura    tensão   entalhe (chave) — contado em contatos da ponta do pino 1
 *   SIMM 30   30     30*       2,54 mm   16,5 mm   5 V      canto chanfrado + 2 furos laterais (88,9 mm de comprimento)
 *   SIMM 72   72     72*       1,27 mm   25,4 mm   5 V      entalhe no meio + canto chanfrado + 2 furos (107,95 mm)
 *   SDRAM     168    84        1,27 mm   31,75 mm  3,3 V    DOIS entalhes (entre os contatos 10–11 e 40–41: tensão e tipo de buffer)
 *   DDR       184    92        1,27 mm   31,75 mm  2,5 V    1 entalhe (52–53)
 *   DDR2      240    120       1,00 mm   30,00 mm  1,8 V    1 entalhe (64–65)
 *   DDR3      240    120       1,00 mm   30,00 mm  1,5 V    1 entalhe (48–49) — mesmo nº de pinos do DDR2, chave em outro lugar
 *   DDR4      288    144       0,85 mm   31,25 mm  1,2 V    1 entalhe perto do centro; borda dos contatos CURVA (o meio desce ~0,5 mm)
 *   DDR5      288    144       0,85 mm   31,25 mm  1,1 V    1 entalhe perto do centro, em outro ponto; PMIC (regulador) soldado no pente
 *   DDR5 SO-  262    131       0,50 mm   30,00 mm  1,1 V    o pente curto dos notebooks e mini PCs: 69,6 mm de comprimento ([378ª])
 *   DIMM
 *   (* SIMM: os contatos dos dois lados são o mesmo sinal — "single in-line")
 * O pente: placa de circuito (1,27 mm) com o contorno de verdade (entalhe da chave, chanfros de baixo, recortes das travas nas pontas), os
 * contatos dourados contados um a um (textura com cada dedo), os chips de memória (TSOP-II com as perninhas nos SDRAM/DDR; FBGA sem pernas
 * do DDR2 em diante; SOJ nos SIMM) num lado só ou nos dois (obj: it.lados; padrão pela capacidade), o EEPROM do SPD, o PMIC no DDR5, a fileira
 * de resistores/capacitores e a etiqueta. Marcas fictícias.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const MM = 0.001;
  /* comprimento (mm), altura, espessura da placa, contatos por lado, passo, entalhes (índice do contato depois do qual vem o vão), altura dos contatos */
  const GEN = {
    SIMM30: { C: 88.9, H: 16.5, porLado: 30, passo: 2.54, ent: [], canto: true, furos: true, contato: 3.2, chip: 'soj', ouro: false, v: '5 V' },
    SIMM72: { C: 107.95, H: 25.4, porLado: 72, passo: 1.27, ent: [36], canto: true, furos: true, contato: 3.2, chip: 'soj', ouro: false, v: '5 V' },
    SDRAM: { C: 133.35, H: 31.75, porLado: 84, passo: 1.27, ent: [10, 40], travas: 'meia', contato: 3.6, chip: 'tsop', ouro: true, v: '3,3 V' },
    DDR: { C: 133.35, H: 31.75, porLado: 92, passo: 1.27, ent: [52], travas: 'meia', contato: 3.6, chip: 'tsop', ouro: true, v: '2,5 V' },
    DDR2: { C: 133.35, H: 30.0, porLado: 120, passo: 1.0, ent: [64], travas: 'quadrada', contato: 3.2, chip: 'fbga', ouro: true, v: '1,8 V' },
    DDR3: { C: 133.35, H: 30.0, porLado: 120, passo: 1.0, ent: [48], travas: 'quadrada', contato: 3.2, chip: 'fbga', ouro: true, v: '1,5 V' },
    DDR4: { C: 133.35, H: 31.25, porLado: 144, passo: 0.85, ent: [72], desloc: -1.6, curva: 0.5, travas: 'quadrada', contato: 3.3, chip: 'fbga', ouro: true, v: '1,2 V' },
    DDR5: { C: 133.35, H: 31.25, porLado: 144, passo: 0.85, ent: [72], desloc: 0.9, curva: 0.5, travas: 'quadrada', contato: 3.3, chip: 'fbga', ouro: true, pmic: true, v: '1,1 V' },
  };
  GEN['DDR5 SO-DIMM'] = { C: 69.6, H: 30.0, porLado: 131, passo: 0.5, ent: [77], travas: 'meia', contato: 2.6, chip: 'fbga', ouro: true, pmic: true, v: '1,1 V', chips: 4 };   /* [378ª] */
  const ESP = 1.27;   /* espessura da placa (mm) */
  const _tx = {}, _mt = {};
  function tex(T, chave, w, h, desenhar) { if (_tx[chave] && _tx[chave]._T === T) return _tx[chave]; const cv = document.createElement('canvas'); cv.width = w; cv.height = h; desenhar(cv.getContext('2d'), w, h); const t = new T.CanvasTexture(cv); if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.userData = { compartilhado: true }; t._T = T; _tx[chave] = t; return t; }
  function mat(T, chave, criar) { if (_mt[chave] && _mt[chave]._T === T) return _mt[chave]; const m = criar(); m.userData.compartilhado = true; m._T = T; _mt[chave] = m; return m; }
  const geracao = (it) => GEN[it && it.forma === 'sodimm' ? 'DDR5 SO-DIMM' : it && it.tipo] || GEN.DDR4;
  /** posição (mm, a partir do centro do pente; + = lado do último contato) de cada entalhe */
  function entalhes(G) {
    const vao = 2.0, n = G.porLado, larg = (n - 1) * G.passo + G.ent.length * vao, ini = -larg / 2;
    return G.ent.map((k, i) => ini + (k - 0.5) * G.passo + i * vao + vao / 2 + (G.desloc || 0));
  }
  /** x (mm, do centro) de cada contato */
  function contatos(G) {
    const vao = 2.0, n = G.porLado, larg = (n - 1) * G.passo + G.ent.length * vao, ini = -larg / 2, xs = []; let extra = 0;
    for (let i = 0; i < n; i++) { if (G.ent.indexOf(i) >= 0) extra += vao; xs.push(ini + i * G.passo + extra + (G.desloc || 0)); }
    return xs;
  }
  /** lados com chips: it.lados (1|2) ou pela capacidade */
  function ladosDe(it) {
    if (it.lados === 1 || it.lados === 2) return it.lados;
    const gb = +it.gb || 1, lim = { SIMM30: 0.004, SIMM72: 0.016, SDRAM: 0.25, DDR: 1, DDR2: 2, DDR3: 8, DDR4: 16, DDR5: 32 }[it.tipo] || 16;
    return gb >= lim ? 2 : 1;
  }

  /** contorno da placa (Shape no plano u = comprimento, v = altura; v = 0 é a borda dos contatos) */
  function contorno(T, G) {
    const C = G.C, H = G.H, s = new T.Shape(), ch = 1.0, ents = entalhes(G), sag = G.curva || 0;
    const fundo = (u) => (sag ? -sag * Math.max(0, 1 - Math.pow(Math.abs(u) / (C / 2 - 8), 4)) : 0);   /* DDR4/DDR5: o meio da borda desce */
    const u0 = G.canto ? -C / 2 + 5 : -C / 2 + ch;
    if (G.canto) s.moveTo(u0, 0); else { s.moveTo(-C / 2, ch); s.lineTo(u0, 0); }
    const pts = []; for (let u = u0; u <= C / 2 - ch; u += 2) pts.push(u); pts.push(C / 2 - ch);
    let pend = ents.slice().sort((a, b) => a - b);
    pts.forEach((u) => {
      while (pend.length && pend[0] - 1.0 <= u) { const e = pend.shift(), d = G.canto ? 3.0 : 3.8; s.lineTo(e - 1.0, fundo(e - 1.0)); s.lineTo(e - 1.0, d - 1.0); s.absarc(e, d - 1.0, 1.0, Math.PI, 0, true); s.lineTo(e + 1.0, fundo(e + 1.0)); }
      s.lineTo(u, fundo(u));
    });
    s.lineTo(C / 2, ch);
    /* recortes das travas nas pontas (meia-lua nas SDRAM/DDR; retangular com o fundo redondo nas DDR2+) */
    const yT = G.travas === 'meia' ? H * 0.55 : H * 0.5, rT = G.travas ? 1.6 : 0;
    if (rT) { s.lineTo(C / 2, yT - rT); if (G.travas === 'meia') s.absarc(C / 2, yT, rT, -Math.PI / 2, Math.PI / 2, true); else { s.lineTo(C / 2 - 2.6, yT - rT); s.absarc(C / 2 - 2.6, yT, rT, -Math.PI / 2, Math.PI / 2, true); s.lineTo(C / 2, yT + rT); } }
    s.lineTo(C / 2, H - 0.6); s.lineTo(C / 2 - 0.6, H); s.lineTo(-C / 2 + 0.6, H); s.lineTo(-C / 2, H - 0.6);
    if (rT) { s.lineTo(-C / 2, yT + rT); if (G.travas === 'meia') s.absarc(-C / 2, yT, rT, Math.PI / 2, -Math.PI / 2, true); else { s.lineTo(-C / 2 + 2.6, yT + rT); s.absarc(-C / 2 + 2.6, yT, rT, Math.PI / 2, -Math.PI / 2, true); s.lineTo(-C / 2, yT - rT); } }
    if (G.canto) s.lineTo(-C / 2, 5);   /* SIMM: canto chanfrado (o pente só entra de um jeito); o closePath volta ao começo da borda */
    s.closePath();
    if (G.furos) [-1, 1].forEach((k) => { const f = new T.Path(); f.absarc(k * (C / 2 - 6.35), H * 0.45, 1.6, 0, Math.PI * 2, true); s.holes.push(f); });   /* furos das molas do soquete SIMM */
    return s;
  }
  /** textura dos dedos de contato (dourados ou estanhados) — um a um, com os vãos dos entalhes transparentes */
  function texContatos(T, G, chave) {
    return tex(T, 'memc_' + chave, 2048, 64, (c, w, h) => {
      c.clearRect(0, 0, w, h); const k = w / G.C, xs = contatos(G), lw = G.passo * 0.62 * k, ouro = G.ouro;
      c.fillStyle = '#0f4d2a'; c.fillRect(0, 0, w, h);
      entalhes(G).forEach((e) => c.clearRect((e + G.C / 2 - 1.05) * k, 0, 2.1 * k, h));
      xs.forEach((x) => { const px = (x + G.C / 2) * k; const gr = c.createLinearGradient(px - lw / 2, 0, px + lw / 2, 0); gr.addColorStop(0, ouro ? '#a8842c' : '#9ea3a8'); gr.addColorStop(0.45, ouro ? '#f3d27a' : '#e2e5e8'); gr.addColorStop(1, ouro ? '#b48d2f' : '#a5aaaf'); c.fillStyle = gr; c.fillRect(px - lw / 2, 2, lw, h - 2); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(px - lw / 2, h * 0.08, lw, 1.5); });
    });
  }
  /** superfície da placa: trilhas, ilhas dos resistores, serigrafia */
  function texPlaca(T, G, it, lado) {
    return tex(T, 'memp_' + it.id + '_' + lado, 1024, 256, (c, w, h) => {
      const verde = it.tipo === 'DDR5' ? '#1c2a3d' : it.tipo === 'SIMM30' || it.tipo === 'SIMM72' ? '#1f5a35' : '#155c34';
      c.fillStyle = verde; c.fillRect(0, 0, w, h);
      c.strokeStyle = 'rgba(160,220,170,.18)'; c.lineWidth = 1.2;
      for (let i = 0; i < 70; i++) { const x = (i * 97) % w, y0 = h * 0.88; c.beginPath(); c.moveTo(x, y0); c.lineTo(x + ((i * 13) % 20) - 10, h * 0.62); c.lineTo(x + ((i * 7) % 30) - 15, h * 0.2); c.stroke(); }
      c.fillStyle = 'rgba(230,220,180,.55)'; for (let i = 0; i < 46; i++) { const x = 30 + i * (w - 60) / 45; c.fillRect(x, h * 0.74, 5, 3); c.fillRect(x, h * 0.74 + 6, 5, 3); }   /* ilhas */
      c.fillStyle = 'rgba(255,255,255,.55)'; c.font = 'bold 14px Arial'; c.fillText(lado === 0 ? (it.tipo + ' ' + (it.mts ? it.mts + ' MT/s' : '') + '  ' + (GEN[it.tipo] || {}).v) : 'Lote ' + String(it.id).length * 137, 14, h * 0.18);
      c.fillText(lado === 0 ? '▲ 1' : '', w - 40, h * 0.86);
    });
  }
  function pernas(T) { return mat(T, 'mem_pernas', () => new T.MeshLambertMaterial({ color: 0xc9cdd2 })); }
  /** junta caixas (cada uma com posição) numa geometria só — evita centenas de malhas por pente */
  function juntarCaixas(T, lista) {
    const pos = [], nor = [], uv = [];
    lista.forEach(([w, h, d, x, y, z]) => { const g = new T.BoxGeometry(w, h, d).toNonIndexed(); g.translate(x, y, z); const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); uv.push(u.getX(i), u.getY(i)); } g.dispose(); });
    if (!pos.length) return null; const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); b.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); b.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); b.computeBoundingSphere(); return b;
  }

  /**
   * Base do pente no referencial do pc-3d: borda dos contatos em x = 0 (entra no slot), a placa sobe para −x, o comprimento em y e a espessura
   * em z. opc.semChips: o pente com dissipador (as marcas) não mostra os chips.
   */
  function base(T, mk, it, g, H, opc) {
    opc = opc || {}; const G = geracao(it), C = G.C * MM, Hh = G.H * MM, e = ESP * MM;
    const corPcb = it.pcb != null ? it.pcb : (it.tipo === 'DDR5' ? 0x1c2a3d : 0x155c34);
    /* placa recortada (contorno de verdade), extrudada na espessura e girada para o referencial do pente */
    const geo = new T.ExtrudeGeometry(contorno(T, G), { depth: ESP, bevelEnabled: false, curveSegments: 6 }); geo.translate(0, 0, -ESP / 2); geo.scale(MM, MM, MM); geo.rotateZ(Math.PI / 2);
    const pcb = new T.Mesh(geo, mk(corPcb)); g.add(pcb);
    /* faces da placa com trilhas/serigrafia (os dois lados) */
    const hC = G.contato * MM;
    [0, 1].forEach((lado) => { const k = lado ? -1 : 1, pl = new T.Mesh(new T.PlaneGeometry(C - 1.6 * MM, Hh - hC - 1.4 * MM), new T.MeshLambertMaterial({ map: texPlaca(T, G, it, lado) })); pl.rotation.z = Math.PI / 2; if (lado) pl.rotation.y = Math.PI; pl.position.set(-(hC + (Hh - hC - 1.4 * MM) / 2 + 0.2 * MM), 0, k * (e / 2 + 0.03 * MM)); g.add(pl); });
    /* contatos dos dois lados (cada dedo desenhado; vãos dos entalhes transparentes) */
    const tc = texContatos(T, G, it.forma === 'sodimm' ? 'DDR5S' : it.tipo), mc = new T.MeshPhongMaterial({ map: tc, alphaTest: 0.5, transparent: false, specular: G.ouro ? 0xffe9a8 : 0xffffff, shininess: 70, side: T.DoubleSide });
    [-1, 1].forEach((k) => { const pl = new T.Mesh(new T.PlaneGeometry(C, hC), mc); pl.rotation.z = Math.PI / 2; if (k < 0) pl.rotation.y = Math.PI; pl.position.set(-hC / 2 - (G.curva ? 0 : 0), 0, k * (e / 2 + 0.04 * MM)); g.add(pl); });
    if (opc.semChips) return G;
    /* chips de memória: lado de cima (z+) e, nos pentes de dupla face, também o de baixo */
    const nLados = ladosDe(it), n = it.chips || G.chips || (G.chip === 'soj' ? (it.tipo === 'SIMM30' ? 3 : 8) : 8), ecc = !!it.ecc, nT = n + (ecc ? 1 : 0);
    const dims = G.chip === 'tsop' ? [22.2, 10.2, 1.0] : it.tipo === 'SIMM30' ? [8.5, 17.1, 2.6] : it.tipo === 'SIMM72' ? [9.5, 10.5, 2.6] : (it.tipo === 'DDR2' ? [11.5, 10.0, 1.1] : [10.5, 9.0, 1.1]);
    const yC = -(hC + 2.0 * MM + dims[0] * MM / 2 + (G.chip === 'tsop' ? 0 : 1.5 * MM)), corpo = [], leads = [];
    const largura = (C - 14 * MM), passoC = nT > 1 ? largura / (nT - 1) : 0;
    const fz = (k) => k * (e / 2 + dims[2] * MM / 2);
    for (let lado = 0; lado < nLados; lado++) {
      const k = lado ? -1 : 1;
      for (let i = 0; i < nT; i++) {
        let y = -largura / 2 + i * passoC; if (G.pmic && Math.abs(y) < 9 * MM) y += (y < 0 ? -7 : 7) * MM;   /* DDR5: o PMIC fica no meio */
        corpo.push([dims[0] * MM, dims[1] * MM, dims[2] * MM, yC, y, fz(k)]);
        /* perninhas nos lados compridos do chip (TSOP-II: 2 × 13 visíveis; SOJ: em "J", 2 × 10) */
        if (G.chip === 'tsop' || G.chip === 'soj') { const nP = G.chip === 'tsop' ? 13 : 10, aoLongoX = dims[0] >= dims[1];
          for (let j = 0; j < nP; j++) { if (aoLongoX) { const xx = yC - dims[0] * MM / 2 + (j + 0.5) * dims[0] * MM / nP; [-1, 1].forEach((s2) => leads.push([0.35 * MM, 0.9 * MM, 0.25 * MM, xx, y + s2 * (dims[1] * MM / 2 + 0.35 * MM), k * (e / 2 + 0.12 * MM)])); }
            else { const yy = y - dims[1] * MM / 2 + (j + 0.5) * dims[1] * MM / nP; [-1, 1].forEach((s2) => leads.push([0.9 * MM, 0.45 * MM, 0.6 * MM, yC + s2 * (dims[0] * MM / 2 + 0.3 * MM), yy, k * (e / 2 + 0.3 * MM)])); } } }
      }
    }
    const gC = juntarCaixas(T, corpo); if (gC) { const m = new T.Mesh(gC, mat(T, 'mem_chip', () => new T.MeshPhongMaterial({ color: 0x17181b, specular: 0x333333, shininess: 25 }))); g.add(m); }
    const gL = juntarCaixas(T, leads); if (gL) g.add(new T.Mesh(gL, pernas(T)));
    /* marcação dos chips (lote + ponto do pino 1) */
    const mk1 = tex(T, 'mem_chip_txt_' + G.chip, 128, 128, (c, w, h) => { c.fillStyle = '#17181b'; c.fillRect(0, 0, w, h); c.fillStyle = '#9ca3af'; c.font = 'bold 15px Arial'; c.save(); c.translate(w / 2, h / 2); c.rotate(-Math.PI / 2); c.textAlign = 'center'; c.fillText('VX' + (G.chip === 'fbga' ? '4G08' : '64D4'), 0, -6); c.font = '12px Arial'; c.fillText('29' + (G.chip === 'tsop' ? '06' : '41') + ' K', 0, 12); c.restore(); c.beginPath(); c.arc(16, h - 16, 5, 0, 7); c.fillStyle = '#2c2e33'; c.fill(); });
    const mtxt = mat(T, 'mem_chip_txt_m_' + G.chip, () => new T.MeshLambertMaterial({ map: mk1 }));
    for (let lado = 0; lado < nLados; lado++) { const k = lado ? -1 : 1; for (let i = 0; i < nT; i++) { let y = -largura / 2 + i * passoC; if (G.pmic && Math.abs(y) < 9 * MM) y += (y < 0 ? -7 : 7) * MM; const pl = new T.Mesh(new T.PlaneGeometry(dims[1] * MM * 0.9, dims[0] * MM * 0.92), mtxt); pl.rotation.z = Math.PI / 2; if (k < 0) pl.rotation.y = Math.PI; pl.position.set(yC, y, k * (e / 2 + dims[2] * MM + 0.02 * MM)); g.add(pl); } }
    /* EEPROM do SPD (8 pinos), PMIC (DDR5) e a fileira de resistores/capacitores */
    const peq = [];
    if (!/^SIMM/.test(it.tipo)) peq.push([3.0 * MM, 4.9 * MM, 1.0 * MM, -(hC + 4.5 * MM), C / 2 - 12 * MM, e / 2 + 0.5 * MM]);
    if (G.pmic) peq.push([5.0 * MM, 5.0 * MM, 0.9 * MM, -(hC + 9 * MM), 0, e / 2 + 0.45 * MM]);
    for (let i = 0; i < 34; i++) peq.push([1.0 * MM, 0.5 * MM, 0.45 * MM, -(hC + 1.8 * MM), -C / 2 + 8 * MM + i * (C - 16 * MM) / 33, e / 2 + 0.22 * MM]);
    const gp = juntarCaixas(T, peq); if (gp) g.add(new T.Mesh(gp, mat(T, 'mem_peq', () => new T.MeshLambertMaterial({ color: 0x3b2f22 }))));
    /* etiqueta (capacidade, geração, velocidade) */
    const et = tex(T, 'mem_et_' + it.id, 256, 64, (c, w, h) => { c.fillStyle = '#f4f4ef'; c.fillRect(0, 0, w, h); c.fillStyle = '#1d4ed8'; c.font = 'bold 18px Arial'; c.fillText(it.marca || 'MEMÓRIA', 8, 20); c.fillStyle = '#111'; c.font = '15px Arial'; c.fillText((it.gb >= 1 ? it.gb + 'GB' : Math.round(it.gb * 1024) + 'MB') + ' ' + it.tipo + (it.mts ? '-' + it.mts : '') + '  ' + (nLados === 2 ? '2Rx8' : '1Rx8'), 8, 44); c.fillStyle = '#111'; for (let x = 176; x < 250; x += 3) c.fillRect(x, 30, (x * 7) % 3 ? 1 : 2, 26); });
    const pe = new T.Mesh(new T.PlaneGeometry(Math.min(0.045, C * 0.4), 0.0085), new T.MeshLambertMaterial({ map: et })); pe.rotation.z = Math.PI / 2; const sobreChip = G.chip !== 'fbga';   /* SDRAM/DDR/SIMM: chips altos — a etiqueta vai colada sobre eles */
    pe.position.set(sobreChip ? yC : -(Hh - 6.0 * MM), sobreChip ? -largura / 2 + passoC * 1.5 : -C * 0.22, sobreChip ? e / 2 + dims[2] * MM + 0.06 * MM : e / 2 + 0.06 * MM); if (sobreChip) pe.scale.set(0.5, 0.9, 1); g.add(pe);
    return G;
  }
  /** pente completo (sem marca): base + dissipador simples nos de luz RGB */
  function construir(T, mk, it, g, H) {
    const G = base(T, mk, it, g, H);
    if (it.rgb) {
      const h = G.H * MM, C = G.C * MM;
      [-1, 1].forEach((k) => { const d = new T.Mesh(new T.BoxGeometry(h * 0.86, C - 2 * MM, 1.0 * MM), mk(0x2a2d33)); d.position.set(-h * 0.5 - 1 * MM, 0, k * (ESP * MM / 2 + 2.2 * MM)); g.add(d); });
      const lz = new T.Mesh(new T.BoxGeometry(4 * MM, C - 8 * MM, 6.4 * MM), mk(0xf2f2f2, { emissive: 0x000000 })); lz.position.set(-h - 2 * MM, 0, 0); lz.userData.pcLed = 'rgb'; g.add(lz);
    }
    return G;
  }
  window.PCMemorias = { GEN, base, construir, entalhes, contatos, ladosDe, geracao };
})();
