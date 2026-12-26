/* js/objetos/natal-354.js — [354ª] lote G (2ª parte): ÁRVORE DE NATAL e PISCA-PISCA (window.Natal354) + "Y global" da Medida (Trena).
 *
 * Pedidos (verbatim):
 *  • "Sobre um novo objeto, árvore de natal. Pesquise por modelos, estilos, tamanhos. Também, maneiras otimizadas de renderizar. Deve ser
 *    possível colocar ou retirar os enfeites de natal (estrela, presentinhos e bolas coloridas). Deve ter reais e artificiais (com hastes e
 *    ramos de plástico)."
 *  • "Sobre um novo objeto, pisca pisca. Pesquise sobre modelos, formatos, quantidades de lampadazinhas, estilos. Também, maneiras otimizadas
 *    de renderizar. [...] Como é um cordão de luzes, deve ser possível colocá-lo em lugares, sobre os objetos do cenário. Inclusive sobre o
 *    pinheiro de natal. Deve ter cabo para ligar na luz. Controle com as funcionalidades, coloridos, cor única."
 *  • "Sobre o objeto Medida [...] deve ser possível definir um 'Y global', assim como os outros objetos. Esse valor será o seu novo nível de
 *    'chão'. [...] No final, deve ter algum campo para definir um 'Y global' para o objeto 'Medida'."
 *
 * ÁRVORE (tipo 'arvore-natal'): artificiais (pinheiro de PVC em camadas de galhos — 1,20 / 1,50 / 1,80 / 2,10 m —, nevada e de mesa 60 cm,
 *   no tripé/base de metal) e natural (pinheiro de verdade num vaso com terra, galhos mais irregulares, tronco aparente).
 *   Montagem leve: cada camada de galhos é um cone com a borda recortada (pontas) e as hastes de plástico só no contorno — tudo junta numa
 *   malha por material (as peças do ObjDet já se fundem por material); bolas de 6 cm em baixa resolução (8 × 6), 4 cores = 4 malhas; presentes
 *   e estrela. Total: ~8 chamadas de desenho por árvore com tudo ligado. Enfeites ligam/desligam no painel (estrela, bolas, presentes; cor das
 *   bolas: sortidas ou uma só).
 * PISCA-PISCA (tipo 'pisca-pisca'): fio de 100 lâmpadas (10 m), 50 (5 m), 200 (20 m), cascata (cortina) e mangueira; formato reto, zigue-zague,
 *   em arco (caído entre as pontas) ou em ESPIRAL (enrolado num cone/cilindro — "🎄 Enrolar na árvore de natal mais próxima" põe o fio em
 *   volta da árvore, na altura e no raio dela). Cabo verde do fio + rabicho com o plugue descendo até o chão (para ligar na tomada).
 *   Efeitos: fixo, pisca alternado, sequencial (corre), pulsar, aleatório; Colorido (4 cores) ou Cor única. Desenho barato: as lâmpadas são
 *   esferas de 8 × 6 em 4 grupos (um material por grupo, sem luz: MeshBasic) — o efeito só troca a cor/brilho de 4 materiais, 10 vezes por
 *   segundo (nenhuma luz de verdade, nenhuma geometria refeita).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const TAU = Math.PI * 2, esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const CORES = [0xd62828, 0xf2c14e, 0x1d6fd6, 0x2a9d4a], CORES_PISCA = [0xff3b30, 0xffd60a, 0x0a84ff, 0x30d158];
  function rnd(seed) { let s = seed >>> 0 || 7; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; }
  const hexN = (h, d) => { const m = /^#?([0-9a-f]{6})$/i.exec(String(h || '')); return m ? parseInt(m[1], 16) : d; };

  /* ═════════ ÁRVORE ═════════ */
  /** cone de galhos: anel de "pontas" (raio alterna) — ConeGeometry com os vértices da borda puxados para dentro/fora */
  function coneGalhos(T, r, h, n, seed) {
    const g = new T.ConeGeometry(r, h, n * 2, 1, false), p = g.attributes.position, R = rnd(seed), alt = [];   /* [378ª] com o lado de baixo (sumia olhando de baixo) e um anel a menos: os mesmos triângulos */
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < -h / 2 + 1e-4) { const x = p.getX(i), z = p.getZ(i); if (Math.hypot(x, z) < 1e-6) { p.setY(i, y + h * 0.3); continue; } const a = Math.atan2(z, x), qi = ((Math.round(a / (TAU / (n * 2))) % (n * 2)) + n * 2) % (n * 2), k = alt[qi] || (alt[qi] = (qi % 2 === 0 ? 1.0 : 0.78) * (0.92 + R() * 0.16)); p.setXYZ(i, Math.cos(a) * r * k, y - (k > 0.9 ? 0.04 * h : 0), Math.sin(a) * r * k); } }
    g.computeVertexNormals(); return g;
  }
  function arvore(P, c, s) {
    const { K, T, W, H, obj } = c, o = obj || {}, en = Object.assign({ estrela: true, bolas: true, presentes: true }, o.enfeites354 || {});
    const verde = K.plastico(s.natural ? 0x1f4d2b : (s.cor || 0x2e6b3a), 0.85), verde2 = K.plastico(s.natural ? 0x2d6a3b : 0x3b7f47, 0.85), neve = K.plastico(0xf4f7fa, 0.7);
    const R = W / 2, base = s.vaso ? 0.32 : s.mesa ? 0.06 : 0.14, hCopa = H - base - 0.12;
    /* base: tripé de metal (artificial), vaso com terra (natural) ou pezinho (mesa) */
    if (s.vaso) { P.cil(0.2, 0.15, 0.28, 0, 0.14, 0, K.plastico(0x8a3b23, 0.7), { seg: 16 }); P.cil(0.19, 0.19, 0.02, 0, 0.27, 0, K.plastico(0x3b2a1e, 0.95), { seg: 16 }); P.cil(0.05, 0.06, 0.25, 0, 0.36, 0, K.madeira(0x5a3d26), { seg: 8 }); }
    else if (s.mesa) { P.cil(0.08, 0.09, 0.05, 0, 0.025, 0, K.plastico(0xb22222, 0.5), { seg: 14 }); P.cil(0.012, 0.012, 0.1, 0, 0.08, 0, K.metal(0x3a3b3d, 0.4), { seg: 6 }); }
    else { const pe = K.metal(0x2b2c2e, 0.45); for (let i = 0; i < 3; i++) { const a = i * TAU / 3; P.caixa(0.32, 0.02, 0.025, Math.cos(a) * 0.14, 0.012, Math.sin(a) * 0.14, pe, { ry: -a }); } P.cil(0.018, 0.018, base + 0.25, 0, (base + 0.25) / 2, 0, pe, { seg: 8 }); }
    /* [378ª] o tronco vai até a ponteira: as camadas de galhos de cima não se apoiavam em nada */
    if (s.natural) P.cil(0.008, 0.05, hCopa + 0.05, 0, base + (hCopa + 0.05) / 2, 0, K.madeira(0x5a3d26), { seg: 8 }); else P.cil(s.mesa ? 0.003 : 0.006, s.mesa ? 0.008 : 0.016, hCopa + 0.05, 0, base + (hCopa + 0.05) / 2, 0, K.metal(0x2b2c2e, 0.45), { seg: 6 });
    /* camadas de galhos (de baixo para cima) */
    const nC = s.mesa ? 4 : Math.max(5, Math.round(hCopa / 0.26)), Rr = rnd(354 + nC), pontas = [];
    for (let i = 0; i < nC; i++) {
      const f = i / nC, rC = R * (1 - f * 0.92) * (s.natural ? 0.9 + Rr() * 0.2 : 1), hC = hCopa / nC * 1.75, y = base + hCopa * f + hC / 2 + 0.05;
      const gG = coneGalhos(T, rC, hC, s.natural ? 7 : 9, 31 * i + 7); { const p = gG.attributes.position, ry = i * 0.37, vis = new Set(); for (let k = 0; k < p.count; k++) { const X = p.getX(k), Z = p.getZ(k); if (Math.hypot(X, Z) < rC * 0.9 || p.getY(k) > 0) continue; const c0 = Math.round(Math.atan2(Z, X) * 50); if (vis.has(c0)) continue; vis.add(c0); pontas.push([X * Math.cos(ry) + Z * Math.sin(ry), y + p.getY(k), Z * Math.cos(ry) - X * Math.sin(ry)]); } }   /* [378ª] pontas dos galhos: é nelas que as bolas se penduram */
      P.add(gG, i % 2 ? verde2 : verde, 0, y, 0, { ry: i * 0.37 });
      if (s.nevada) P.add(coneGalhos(T, rC * 0.985, hC * 0.12, 9, 31 * i + 7), neve, 0, y - hC * 0.44, 0, { ry: i * 0.37 });
    }
    P.cil(0.002, 0.012, 0.16, 0, base + hCopa + 0.08, 0, verde, { seg: 6 });   /* ponteira */
    /* bolas coloridas: 4 materiais (cores sortidas) ou um só, espalhadas na superfície do cone, em espiral */
    if (en.bolas) {
      const n = Math.round((s.mesa ? 12 : 26) * hCopa / 1.5) + 6, um = o.corBolas354 ? hexN(o.corBolas354, 0xd62828) : null, mats = (um != null ? [um] : CORES).map((cc) => K.metal ? K.metal(cc, 0.25) : K.plastico(cc, 0.2)), rb = s.mesa ? 0.018 : 0.03;
      for (let i = 0; i < n && pontas.length; i++) { const q = pontas[Math.floor((i + 0.5) / n * pontas.length) % pontas.length]; P.esfera(rb, q[0] * 0.95, q[1] - rb * 0.72, q[2] * 0.95, mats[i % mats.length], { seg: 8, segV: 6 }); }   /* [378ª] uma bola por ponta de galho (eram espalhadas numa espiral e parte flutuava) */
    }
    if (en.estrela) {
      const sh = new T.Shape(), ro = s.mesa ? 0.05 : 0.1, ri = ro * 0.45; for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * TAU / 10, rr = i % 2 ? ri : ro; if (i) sh.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); else sh.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } sh.closePath();
      P.extrudar(sh, 0.02, 0, base + hCopa + 0.12 + ro * 0.8, 0, K.emissor(0xffd34d, 0.9), { curva: 2 });
    }
    if (en.presentes && !s.mesa) {
      const Rp = rnd(77), cores = [[0xc0392b, 0xf1c40f], [0x2563eb, 0xffffff], [0x16a34a, 0xdc2626], [0x7c3aed, 0xfde68a], [0xf59e0b, 0x16a34a]];
      for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + 0.4, d = R * 0.74 + Rp() * R * 0.14, w = 0.16 + Rp() * 0.14, h = 0.1 + Rp() * 0.14, x = Math.cos(a) * d, z = Math.sin(a) * d, [cp, cf] = cores[i];
        P.caixa(w, h, w * (0.8 + Rp() * 0.4), x, h / 2, z, K.plastico(cp, 0.6), { ry: a });
        P.caixa(w + 0.004, h + 0.004, 0.02, x, h / 2, z, K.plastico(cf, 0.4), { ry: a }); P.caixa(0.02, h + 0.004, w + 0.004, x, h / 2, z, K.plastico(cf, 0.4), { ry: a });   /* fita */
        P.toro(0.03, 0.008, x, h + 0.012, z, K.plastico(cf, 0.4), { seg: 10, segT: 5, rx: Math.PI / 2 }); }
    }
  }
  function painelArvore(obj) {
    const en = Object.assign({ estrela: true, bolas: true, presentes: true }, obj.enfeites354 || {});
    const ck = (k, t) => '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" data-en="' + k + '" style="width:auto"' + (en[k] ? ' checked' : '') + '> ' + t + '</label>';
    return '<div class="map-panel-section arv354"><div class="map-panel-section-title">🎄 Enfeites</div>' + ck('estrela', '⭐ Estrela no topo') + ck('bolas', '🔴 Bolas coloridas') + ck('presentes', '🎁 Presentes embaixo')
      + '<label class="map-panel-field"><span>Cor das bolas</span><select data-en="cor"><option value=""' + (!obj.corBolas354 ? ' selected' : '') + '>Sortidas (4 cores)</option><option value="um"' + (obj.corBolas354 ? ' selected' : '') + '>Uma cor só</option></select></label>'
      + (obj.corBolas354 ? '<label class="map-panel-field"><span>Cor</span><input type="color" data-en="corv" value="' + esc(obj.corBolas354) + '"></label>' : '') + '</div>';
  }
  function ligarArvore(panel, obj, ctx, salvar) {
    panel.querySelectorAll('.arv354 [data-en]').forEach((el) => el.addEventListener('change', () => {
      const k = el.dataset.en;
      if (k === 'cor') { salvar({ corBolas354: el.value ? (obj.corBolas354 || '#d62828') : undefined }); return; }
      if (k === 'corv') { salvar({ corBolas354: el.value }); return; }
      salvar({ enfeites354: Object.assign({ estrela: true, bolas: true, presentes: true }, obj.enfeites354 || {}, { [k]: el.checked }) });
    }));
  }

  /* ═════════ PISCA-PISCA ═════════ */
  const PISCAS = new Set();   /* { g, mats[4], modo, cores, ligado, obj } */
  function trajeto(c, s, o) {   /* pontos (x, y, z) do fio, no referencial do objeto */
    const W = c.W, H = c.H, D = c.D, f = o.piscaForma354 || s.forma || 'reto', n = 160, pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      if (f === 'espiral') { const v = Math.max(1, +o.piscaVoltas354 || 6), a = t * v * TAU, rT = (W / 2) * (o.piscaConico354 === false ? 1 : 1 - t * 0.9); pts.push([Math.cos(a) * rT, 0.05 + t * (H - 0.1), Math.sin(a) * rT * (D / W)]); }
      else if (f === 'zigue') { const k = 6, fr = (t * k) % 1, up = Math.floor(t * k) % 2; pts.push([-W / 2 + t * W, H * (up ? 1 - fr : fr) * 0.8 + 0.05, 0]); }
      else if (f === 'arco') pts.push([-W / 2 + t * W, H - Math.sin(t * Math.PI) * H * 0.8, 0]);
      else if (f === 'cascata') pts.push([-W / 2 + t * W, H, 0]);
      else pts.push([-W / 2 + t * W, H / 2, 0]);
    }
    return pts;
  }
  function pisca(P, c, s) {
    const { T, K, obj, H } = c, o = obj || {}, pts = trajeto(c, s, o), N = Math.max(10, Math.min(400, +o.piscaQtd354 || s.n || 100));
    const curva = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(p[0], p[1], p[2]))), L = curva.getLength();
    /* fio (verde de pisca, Ø 4 mm, poucos lados) */
    P.add(!s.mangueira && window.Cabos378 ? Cabos378.tubo(T, curva, Math.min(300, Math.max(40, Math.round(L * 12))), 0.002, 4) /* [378ª] fio no desenho simples dos cabos */ : new T.TubeGeometry(curva, Math.min(300, Math.max(40, Math.round(L * 12))), s.mangueira ? 0.006 : 0.002, s.mangueira ? 6 : 4, false), s.mangueira ? K.vidro ? K.vidro(0xe8f2f6, 0.35) : K.plastico(0xe8f2f6) : K.plastico(0x1f5e2e, 0.6), 0, 0, 0);
    /* rabicho com o plugue: da 1ª ponta até o chão (−elevação do objeto), para ligar na tomada */
    const p0 = pts[0], yChao = -((typeof o.elevacao === 'number') ? o.elevacao : 0);
    const rab = new T.CatmullRomCurve3([new T.Vector3(p0[0], p0[1], p0[2]), new T.Vector3(p0[0] - 0.1, (p0[1] + yChao) / 2, p0[2] + 0.05), new T.Vector3(p0[0] - 0.15, yChao + 0.03, p0[2] + 0.1), new T.Vector3(p0[0] - 0.45, yChao + 0.005, p0[2] + 0.12)]);
    P.add((window.Cabos378 ? Cabos378.tubo(T, rab, 24, 0.0025, 4) : new T.TubeGeometry(rab, 24, 0.0025, 4, false)), K.plastico(0x1f5e2e, 0.6), 0, 0, 0);
    P.caixa(0.03, 0.02, 0.05, p0[0] - 0.47, yChao + 0.012, p0[2] + 0.12, K.plastico(0x1f5e2e, 0.6)); [-1, 1].forEach((k) => P.cilDeitado(0.002, 0.02, 'x', p0[0] - 0.495, yChao + 0.012, p0[2] + 0.12 + k * 0.008, K.metal(0xd4b26a, 0.3)));   /* plugue de 2 pinos */
    /* lâmpadas: 4 grupos (um material sem luz por grupo) */
    const mats = [0, 1, 2, 3].map((i) => new T.MeshBasicMaterial({ color: CORES_PISCA[i] }));
    const r = s.mangueira ? 0.004 : 0.005, geoL = new T.SphereGeometry(r, 8, 6), cascata = s.forma === 'cascata' || o.piscaForma354 === 'cascata';
    const g = c.g, grp = new T.Group(); grp.userData.pisca354 = true;
    const porGrupo = [[], [], [], []];
    for (let i = 0; i < N; i++) {
      const t = (i + 0.5) / N, p = curva.getPointAt(t);
      if (cascata) { const fios = 6, comp = (0.25 + ((i * 37) % 10) / 10 * (H * 0.8)); let ult = 0; for (let k = 1; k <= fios && k * 0.1 < comp; k++) { ult = k * comp / fios; porGrupo[(i + k) % 4].push([p.x, p.y - ult, p.z]); } if (ult) P.caixa(0.0022, ult, 0.0022, p.x, p.y - ult / 2, p.z, K.plastico(0x1f5e2e, 0.6), { semArred: true }); }   /* [378ª] o fio que desce com as lâmpadas (elas flutuavam) */
      else porGrupo[i % 4].push([p.x, p.y, p.z]);
    }
    porGrupo.forEach((L2, gi) => { if (!L2.length) return; const im = new T.InstancedMesh(geoL, mats[gi], L2.length), m4 = new T.Matrix4(); L2.forEach((q, k) => { m4.makeTranslation(q[0], q[1], q[2]); im.setMatrixAt(k, m4); }); im.instanceMatrix.needsUpdate = true; im.frustumCulled = false; grp.add(im); });
    g.add(grp);
    const ent = { g: grp, mats, obj: o, t0: performance.now() * Math.random() }; PISCAS.add(ent); g.userData.pisca354 = ent;
    aplicarCores(ent, 0);
  }
  function aplicarCores(ent, t) {
    const o = ent.obj, lig = o.ligado !== false, modo = o.piscaModo354 || 'pisca', unica = o.piscaCor354 ? hexN(o.piscaCor354, 0xffd60a) : null;
    ent.mats.forEach((m, i) => {
      const base = unica != null ? unica : CORES_PISCA[i]; let k = 1;
      if (!lig) k = 0.12;
      else if (modo === 'pisca') k = (Math.floor(t * 1.5) + i) % 2 ? 1 : 0.15;
      else if (modo === 'sequencial') k = Math.floor(t * 6) % 4 === i ? 1 : 0.18;
      else if (modo === 'pulsar') k = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 3 + i * 0.4));
      else if (modo === 'aleatorio') k = ((Math.floor(t * 4) * 9301 + i * 49297) % 233) / 233 > 0.4 ? 1 : 0.15;
      m.color.setHex(base).multiplyScalar(k);
    });
  }
  let tUlt = 0;
  function animar(engine) {
    if (!PISCAS.size) return; const agora = performance.now(); if (agora - tUlt < 100) return; tUlt = agora;
    PISCAS.forEach((ent) => { let q = ent.g, raiz = null; while (q) { raiz = q; q = q.parent; } if (!raiz || !raiz.isScene) { ent.fora = (ent.fora || 0) + 1; if (!ent.g.parent || ent.fora > 600) PISCAS.delete(ent); return; } ent.fora = 0; aplicarCores(ent, (agora + ent.t0) / 1000); });   /* fora da cena há 60 s (objeto refeito/apagado): sai da lista */
    void engine;
  }
  function painelPisca(obj) {
    const op = (v, t, cur) => '<option value="' + v + '"' + ((cur || '') === v ? ' selected' : '') + '>' + t + '</option>';
    return '<div class="map-panel-section pis354"><div class="map-panel-section-title">✨ Pisca-pisca</div>'
      + '<label class="map-panel-field"><span>Formato do fio</span><select data-p="piscaForma354">' + op('', 'Do modelo', obj.piscaForma354) + op('reto', 'Reto', obj.piscaForma354) + op('zigue', 'Zigue-zague', obj.piscaForma354) + op('arco', 'Em arco (caído)', obj.piscaForma354) + op('espiral', 'Espiral (enrolado)', obj.piscaForma354) + op('cascata', 'Cascata (cortina)', obj.piscaForma354) + '</select></label>'
      + (obj.piscaForma354 === 'espiral' ? '<label class="map-panel-field"><span>Voltas</span><input type="number" data-p="piscaVoltas354" min="1" max="40" step="1" value="' + (+obj.piscaVoltas354 || 6) + '"></label>' : '')
      + '<label class="map-panel-field"><span>Lâmpadas</span><input type="number" data-p="piscaQtd354" min="10" max="400" step="10" value="' + (+obj.piscaQtd354 || '') + '" placeholder="do modelo"></label>'
      + '<label class="map-panel-field"><span>Efeito</span><select data-p="piscaModo354">' + op('pisca', 'Pisca alternado', obj.piscaModo354 || 'pisca') + op('sequencial', 'Sequencial (corre)', obj.piscaModo354) + op('pulsar', 'Pulsar', obj.piscaModo354) + op('aleatorio', 'Aleatório', obj.piscaModo354) + op('fixo', 'Fixo (aceso)', obj.piscaModo354) + '</select></label>'
      + '<label class="map-panel-field"><span>Cores</span><select data-p="cores"><option value=""' + (!obj.piscaCor354 ? ' selected' : '') + '>Colorido (4 cores)</option><option value="u"' + (obj.piscaCor354 ? ' selected' : '') + '>Cor única</option></select></label>'
      + (obj.piscaCor354 ? '<label class="map-panel-field"><span>Cor</span><input type="color" data-p="piscaCor354" value="' + esc(obj.piscaCor354) + '"></label>' : '')
      + '<button type="button" class="btn secondary sm" data-p-arv="1" style="margin:4px 0" title="Põe o fio em espiral em volta da árvore de natal mais próxima (mesma posição, altura e raio)">🎄 Enrolar na árvore de natal mais próxima</button></div>';
  }
  function ligarPisca(panel, obj, ctx, salvar) {
    panel.querySelectorAll('.pis354 [data-p]').forEach((el) => el.addEventListener('change', () => {
      const k = el.dataset.p;
      if (k === 'cores') { salvar({ piscaCor354: el.value ? (obj.piscaCor354 || '#ffd60a') : undefined }); return; }
      if (k === 'ligado') { salvar({ ligado: el.checked }); return; }
      if (k === 'piscaVoltas354' || k === 'piscaQtd354') { const n = parseInt(el.value, 10); salvar({ [k]: Number.isFinite(n) && n > 0 ? n : undefined }); return; }
      salvar({ [k]: el.value || undefined });
    }));
    const b = panel.querySelector('.pis354 [data-p-arv]');
    if (b) b.addEventListener('click', () => {
      const map = (ctx && ctx._map) || (window.MapView && MapView._map); if (!map) return;
      let best = null; (map.objects || []).forEach((a) => { if (a.tipo !== 'arvore-natal') return; const d = Math.hypot(a.x - obj.x, a.y - obj.y); if (!best || d < best.d) best = { a, d }; });
      if (!best) { Utils.toast('Não há árvore de natal neste mapa.', { type: 'warn' }); return; }
      const a = best.a, hA = +a.altura || 1.8, base = (a.modelo === 'natural150') ? 0.32 : 0.14;
      salvar({ x: a.x, y: a.y, piso: a.piso, elevacao: (+a.elevacao || 0) + base, semY0: true, largura: (+a.largura || 1) * 0.92, profundidade: (+a.profundidade || 1) * 0.92, altura: Math.max(0.3, hA - base - 0.2), piscaForma354: 'espiral', piscaVoltas354: Math.max(4, Math.round(hA * 4)) });
      Utils.toast('🎄 Pisca-pisca enrolado na árvore.', { type: 'ok' });
    });
  }

  /* ═════════ Y global da Medida (Trena) ═════════ */
  function secaoMedida() {
    const M = window.MapView, V = window.View3D;
    document.querySelectorAll('.map2d-props-panel[data-panel-type="medida2d"]').forEach((pn) => {
      if (pn.querySelector('.my354')) return; const dono = pn._ctxHist || M, map = (dono && dono._map) || (M && M._map); if (!map) return;
      const m = (map.medidas2d || []).find((x) => String(x.id) === pn.dataset.entityId); if (!m) return;
      const igual = Math.abs((+m.z1 || 0) - (+m.z2 || 0)) < 1e-6, box = document.createElement('div'); box.className = 'map-panel-section my354';
      box.innerHTML = '<div class="map-panel-section-title">↕️ Altura (Y global)</div><label class="map-panel-field" title="O nível de &quot;chão&quot; da medida: as duas pontas ficam nesta altura (no 3D). É o mesmo que, na Trena 3D, ancorar as duas pontas na mesma altura com o Ctrl."><span>Y global (m)</span><input type="number" step="0.01" data-y="1" value="' + (igual ? +(+m.z1 || 0).toFixed(4) : '') + '" placeholder="' + (igual ? '' : 'pontas em alturas diferentes') + '"></label>'
        + (igual ? '' : '<div style="font-size:11px;opacity:.75">Ponta 1: ' + (+m.z1 || 0).toFixed(2) + ' m · Ponta 2: ' + (+m.z2 || 0).toFixed(2) + ' m. Um valor aqui põe as duas na mesma altura.</div>');
      const ref = pn.querySelector('.map-panel-actions'); if (ref) ref.parentNode.insertBefore(box, ref); else pn.appendChild(box);
      box.addEventListener('pointerdown', (e) => e.stopPropagation());
      box.querySelector('[data-y]').addEventListener('change', (e) => {
        const v = parseFloat(String(e.target.value).replace(',', '.')); if (!Number.isFinite(v)) return; const y = Math.max(0, v);
        [M && M._map, V && V._map, V && V._engine && V._engine.mapData].filter(Boolean).forEach((mp) => { const q = (mp.medidas2d || []).find((x) => x.id === m.id); if (q) { q.z1 = y; q.z2 = y; } });
        try { if (M && M._saveMap) M._saveMap('↕️ Y global da medida'); else if (V && V._map && window.DB) DB.saveMap(V._map); } catch (er) { /* ignora */ }
        try { if (V && V._trena3D && V._trena3D._trena3DRebuildLines) V._trena3D._trena3DRebuildLines(); } catch (er) { /* ignora */ }
        if (M) M._redrawDirty = true; Utils.toast('↕️ Medida a ' + y.toFixed(2).replace('.', ',') + ' m do chão.', { type: 'ok', duration: 1500 });
      });
    });
  }

  function registrar() {
    const CC = window.CatalogoCasa, OD = window.ObjDet; if (!CC || !OD) return false; if (OD._natal354) return true; OD._natal354 = true;
    CC.reg('arvore-natal', { rotulo: 'Árvore de natal (pinheiro artificial ou natural)', icone: '🎄', cat: 'casa', semEmpilhar: true, painelExtra: painelArvore, wireExtra: ligarArvore, modelos: {
      pvc180: { rotulo: 'Pinheiro artificial 1,80 m (PVC, ~600 galhos, Ø 1,05 m) no tripé', w: 1.05, d: 1.05, h: 1.8, build: (P, c) => arvore(P, c, {}) },
      pvc150: { rotulo: 'Pinheiro artificial 1,50 m (Ø 0,90 m)', w: 0.9, d: 0.9, h: 1.5, build: (P, c) => arvore(P, c, {}) },
      pvc120: { rotulo: 'Pinheiro artificial 1,20 m (Ø 0,75 m)', w: 0.75, d: 0.75, h: 1.2, build: (P, c) => arvore(P, c, {}) },
      pvc210: { rotulo: 'Pinheiro artificial 2,10 m (Ø 1,25 m)', w: 1.25, d: 1.25, h: 2.1, build: (P, c) => arvore(P, c, {}) },
      nevado180: { rotulo: 'Pinheiro nevado 1,80 m (pontas brancas)', w: 1.05, d: 1.05, h: 1.8, build: (P, c) => arvore(P, c, { nevada: true }) },
      natural150: { rotulo: 'Pinheiro natural 1,50 m no vaso (galhos irregulares, tronco aparente)', w: 0.95, d: 0.95, h: 1.5, build: (P, c) => arvore(P, c, { natural: true, vaso: true }) },
      mesa60: { rotulo: 'Arvorezinha de mesa 60 cm', w: 0.36, d: 0.36, h: 0.6, build: (P, c) => arvore(P, c, { mesa: true }) },
    } });
    CC.reg('pisca-pisca', { rotulo: 'Pisca-pisca (cordão de luzes de natal)', icone: '✨', cat: 'casa', semEmpilhar: true, semProto353: true, naoApoio: true, ligaDesliga: 'Ligado (aceso)', painelExtra: painelPisca, wireExtra: ligarPisca, modelos: {
      fio100: { rotulo: 'Pisca-pisca 100 lâmpadas — 10 m, fio verde (reto)', w: 10, d: 0.05, h: 0.05, build: (P, c) => pisca(P, c, { n: 100 }) },
      fio50: { rotulo: 'Pisca-pisca 50 lâmpadas — 5 m', w: 5, d: 0.05, h: 0.05, build: (P, c) => pisca(P, c, { n: 50 }) },
      fio200: { rotulo: 'Pisca-pisca 200 lâmpadas — 20 m', w: 20, d: 0.05, h: 0.05, build: (P, c) => pisca(P, c, { n: 200 }) },
      arvore: { rotulo: 'Pisca-pisca para árvore — 100 lâmpadas em espiral (1,6 m)', w: 0.95, d: 0.95, h: 1.6, build: (P, c) => pisca(P, c, { n: 100, forma: 'espiral' }) },
      cascata: { rotulo: 'Pisca-pisca cascata (cortina) — 3 m × 0,6 m, 200 lâmpadas', w: 3, d: 0.05, h: 0.6, build: (P, c) => pisca(P, c, { n: 40, forma: 'cascata' }) },
      mangueira: { rotulo: 'Mangueira luminosa — 10 m', w: 10, d: 0.05, h: 0.05, build: (P, c) => pisca(P, c, { n: 240, mangueira: true }) },
    } });
    const E = window.Engine3D;
    if (E && E.prototype && !E.prototype._pisca354) { E.prototype._pisca354 = true; const a0 = E.prototype._updateDoorAnimations; if (a0) E.prototype._updateDoorAnimations = function (dt) { const r = a0.apply(this, arguments); try { animar(this); } catch (e) { /* ignora */ } return r; }; }
    try { if (window.OBJECT3D_PROFILES) { if (OBJECT3D_PROFILES['arvore-natal']) OBJECT3D_PROFILES['arvore-natal'].color = 0x2e6b3a; if (OBJECT3D_PROFILES['pisca-pisca']) OBJECT3D_PROFILES['pisca-pisca'].color = 0x1f5e2e; } } catch (e) { /* ignora */ }
    return true;
  }
  (function tentar(n) { if (!registrar() && n < 80) setTimeout(() => tentar(n + 1), 250); })(0);
  setInterval(() => { try { secaoMedida(); } catch (e) { /* ignora */ } }, 500);
  window.Natal354 = { arvore, pisca, PISCAS, aplicarCores, trajeto };
})();
