/* =====================================================================================================================
 * js/objecttypes/escada-madeira-364h.js — [364ª rodada, lote H, 13/12/2026] ESCADAS DE MADEIRA (window.EscadaMadeira364).
 *
 * Pedido (verbatim): "Sobre um novo objeto, escada de madeira. O objeto escada ja existe, mas deve ter tipos à parte de madeira, um tipo deve
 * ser com duas laterais de madeira e tábuas para os degraus, deve ter todas as configurações de propriedades do objeto Escada. Pesquise sobre
 * tipos, modelos, formatos, medidas, documentações. Depois, implemente tipos variados como tipos à parte do objeto Escada no catálogo de objetos."
 *
 * Como ficou: a escada de madeira É uma Escada (tipo 'escada'), com obj.escadaMadeira364 = tipo construtivo — então largura, profundidade,
 * altura, degraus, curva em leque, patamar, guias e o caminhar sobre os degraus valem igual. No catálogo há uma entrada para cada tipo
 * ("Escada de madeira — …"): ao colocar, nasce uma Escada com o tipo de madeira já escolhido. Nas propriedades da escada, a seção
 * "🪵 Escada de madeira" troca o tipo (ou volta para alvenaria/concreto), a espécie da madeira, a espessura das tábuas, a altura dos banzos e
 * o balanço do degrau (bocel da tábua). Pesquisa: assets/pesquisas/escadas-madeira-marco-metais-364.md (nota 233).
 *   Tipos (medidas de referência: tábuas de 3,2–4 cm, banzos de 4–5 × 25–30 cm, balanço do degrau 2–3 cm, NBR 9050/9077: espelho 16–18 cm,
 *   pisada 28–32 cm, fórmula de Blondel 63 ≤ 2e + p ≤ 64 cm):
 *     banzos_tabuas  — duas laterais (banzos/longarinas) e tábuas encaixadas, degraus vazados (sem espelho) — o pedido;
 *     banzos_fechada — banzos, tábuas e espelhos (fechada);
 *     cremalheira    — banzos recortados em dente de serra (cavalete), com 3 longarinas, tábuas por cima com balanço e espelhos;
 *     viga_central   — uma viga central (espinha) com os degraus em balanço sobre mãos-francesas;
 *     passo_alternado — "escada japonesa"/de passo alternado: meio degrau de cada lado, para espaços curtos (sótão, mezanino);
 *     blocos         — degraus maciços de madeira (blocos/dormentes) empilhados.
 * Curva em leque e patamar: cada degrau vira uma tábua com o contorno do degrau, apoiada num pontalete (os banzos só existem nos lances retos).
 * JavaScript global puro; file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const TIPOS = {
    banzos_tabuas: { rot: 'Banzos laterais e tábuas (degraus vazados)', ic: '🪜' },
    banzos_fechada: { rot: 'Banzos, tábuas e espelhos (fechada)', ic: '🪜' },
    cremalheira: { rot: 'Cremalheira (banzos recortados em dente de serra)', ic: '🪜' },
    viga_central: { rot: 'Viga central (espinha) com degraus em balanço', ic: '🪜' },
    passo_alternado: { rot: 'Passo alternado ("japonesa", para sótão)', ic: '🪜' },
    blocos: { rot: 'Degraus maciços (blocos de madeira)', ic: '🪜' },
  };
  const MADEIRAS = {
    pinus: { rot: 'Pinus (claro)', cor: '#d8b77a', veio: '#b48c4e' },
    eucalipto: { rot: 'Eucalipto tratado', cor: '#b9825a', veio: '#8f5c38' },
    cumaru: { rot: 'Cumaru', cor: '#9a6a3a', veio: '#6e4520' },
    ipe: { rot: 'Ipê', cor: '#6b4423', veio: '#4a2c14' },
    jatoba: { rot: 'Jatobá', cor: '#8b3a1e', veio: '#5e2410' },
    carvalho: { rot: 'Carvalho', cor: '#b08a5a', veio: '#86653c' },
    peroba: { rot: 'Peroba-rosa', cor: '#b27a5a', veio: '#8a5638' },
  };
  /* medidas e variações de mercado de cada tipo (para a entrada do catálogo) */
  const PRESETS = {
    banzos_tabuas: { largura: 0.8, profundidade: 2.5, altura: 2.7, escadaDegraus: 15 },
    banzos_fechada: { largura: 0.9, profundidade: 3.0, altura: 2.8, escadaDegraus: 16 },
    cremalheira: { largura: 1.0, profundidade: 3.2, altura: 2.88, escadaDegraus: 16 },
    viga_central: { largura: 0.9, profundidade: 3.0, altura: 2.8, escadaDegraus: 16 },
    passo_alternado: { largura: 0.6, profundidade: 1.4, altura: 2.6, escadaDegraus: 13 },
    blocos: { largura: 1.0, profundidade: 1.2, altura: 0.72, escadaDegraus: 4 },
  };
  const ehMadeira = (o) => !!(o && o.tipo === 'escada' && TIPOS[o.escadaMadeira364]);
  const num = (v, d) => (Number.isFinite(+v) && v !== '' && v != null ? +v : d);
  const cfg = (o) => ({ tipo: o.escadaMadeira364, mad: MADEIRAS[o.escadaMadeiraEsp364] ? o.escadaMadeiraEsp364 : 'cumaru', tt: Math.max(0.015, Math.min(0.08, num(o.escadaTabua364, 3.2) / 100)), hb: Math.max(0.12, Math.min(0.45, num(o.escadaBanzo364, 25) / 100)), nariz: Math.max(0, Math.min(0.06, num(o.escadaNariz364, 2.5) / 100)), tb: 0.045 });

  /* ─────────────── textura de madeira (veios) ─────────────── */
  const _tex = {};
  function texMadeira(T, k, longo) {
    const ch = k + (longo ? 'L' : 'C'); if (_tex[ch]) return _tex[ch];
    const M = MADEIRAS[k] || MADEIRAS.cumaru, cv = document.createElement('canvas'); cv.width = 256; cv.height = 64; const g = cv.getContext('2d');
    g.fillStyle = M.cor; g.fillRect(0, 0, 256, 64);
    let s = 7; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let i = 0; i < 26; i++) { const y0 = rnd() * 64, a = 1 + rnd() * 3, f = 0.01 + rnd() * 0.03; g.strokeStyle = M.veio; g.globalAlpha = 0.18 + rnd() * 0.3; g.lineWidth = 0.6 + rnd() * 1.6; g.beginPath(); for (let x = 0; x <= 256; x += 8) { const y = y0 + Math.sin(x * f + i) * a; if (x) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke(); }
    g.globalAlpha = 0.25; for (let i = 0; i < 3; i++) { const x = rnd() * 256, y = rnd() * 64; g.fillStyle = M.veio; g.beginPath(); g.ellipse(x, y, 6 + rnd() * 6, 2 + rnd() * 2, 0, 0, Math.PI * 2); g.fill(); }
    g.globalAlpha = 1;
    const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; if (!longo) t.rotation = 0;
    return (_tex[ch] = t);
  }
  const _mat = {};
  function matMadeira(T, k) { if (_mat[k]) return _mat[k]; const m = new T.MeshStandardMaterial({ color: 0xffffff, map: texMadeira(T, k, true), roughness: 0.72, metalness: 0 }); m.userData = { manterTextura: true }; return (_mat[k] = m); }
  /** UV em metros (1 repetição a cada 1,2 m ao longo do maior lado) para caixas e extrusões */
  function uvMetros(geo) {
    const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv; if (!uv || !n) return geo;
    for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      if (ay >= ax && ay >= Math.abs(n.getZ(i))) uv.setXY(i, x / 1.2, z / 0.3); else if (ax >= Math.abs(n.getZ(i))) uv.setXY(i, z / 1.2, y / 0.3); else uv.setXY(i, x / 1.2, y / 0.3); }
    uv.needsUpdate = true; return geo;
  }

  /* ─────────────── peças (coordenadas locais: x = largura, y = altura, z = sentido da subida; degrau i em z ∈ [−P/2 + d·i, −P/2 + d·(i+1)]) ─────────────── */
  function caixa(T, out, w, h, d, x, y, z) { if (w <= 0 || h <= 0 || d <= 0) return; const g = uvMetros(new T.BoxGeometry(w, h, d)); g.translate(x, y, z); out.push(g); }
  /** longarina (polígono no plano z-y) extrudada em x de x0 a x0 + esp */
  function longarina(T, out, pts, x0, esp) {
    const sh = new T.Shape(); pts.forEach(([z, y], i) => { if (i) sh.lineTo(z, y); else sh.moveTo(z, y); });
    const g = new T.ExtrudeGeometry(sh, { depth: esp, bevelEnabled: false }); g.rotateY(-Math.PI / 2);   /* (u, v, w) → x = −w, y = v, z = u */
    g.translate(x0 + esp, 0, 0); g.computeVertexNormals(); out.push(uvMetros(g.toNonIndexed ? g.toNonIndexed() : g));
  }
  /** banzo reto: faixa de altura hv paralela à linha dos narizes, cortada no chão e no topo */
  function ptsBanzo(P, H, h, s, hv, folga) {
    const f = (z) => h + (z + P / 2) * s + folga, zT = Math.min(P / 2, (H + folga - h) / s - P / 2), g = (z) => f(z) - hv;
    const zB = (hv - h - folga) / s - P / 2, pts = [[-P / 2, 0], [-P / 2, Math.min(f(-P / 2), H)], [zT, Math.min(H + folga, f(zT))], [P / 2, H + folga], [P / 2, Math.max(0, g(P / 2))]];
    if (zB > -P / 2) pts.push([zB, 0]); else pts.push([-P / 2, Math.max(0, g(-P / 2))]);
    return pts;
  }
  /** cremalheira: dente de serra (a tábua de espessura tt apoia por cima), fundo paralelo à linha dos degraus */
  function ptsCremalheira(P, H, n, d, h, s, hv, tt) {
    const pts = [[-P / 2, 0]];
    for (let i = 0; i < n; i++) { const z0 = -P / 2 + d * i, y = h * (i + 1) - tt; pts.push([z0, y]); pts.push([z0 + d, y]); }
    pts.push([P / 2, Math.max(0, H - tt - hv * 0.6)]);
    const zB = -P / 2 + Math.max(0, (hv - h) / s); if (zB > -P / 2 + 1e-4) pts.push([zB, 0]);
    return pts;
  }
  function geometria(T, o) {
    const EM = window.EscadaModelos, c = cfg(o), out = [];
    const L = Math.max(0.3, +o.largura || 1), P = Math.max(0.3, +o.profundidade || 3), H = Math.max(0.1, +o.altura || +o.alturaEscada || 2), n = Math.max(1, Math.round(o.escadaDegraus) || 11);
    const d = P / n, h = H / n, s = h / d, tt = c.tt, tb = c.tb, nz = c.nariz;
    const especial = EM && EM.especial && EM.especial(o);
    if (especial) {   /* curva/patamar: uma tábua por degrau (contorno do degrau) + pontalete */
      const ds = (EM.degrausGerais ? EM.degrausGerais(o) : EM.degrausCurva(o)) || [];
      ds.forEach((dg) => { const sh = new T.Shape(); dg.poly.forEach(([x, z], i) => { if (i) sh.lineTo(x, -z); else sh.moveTo(x, -z); });
        const g = new T.ExtrudeGeometry(sh, { depth: tt, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(0, dg.topo - tt, 0); g.computeVertexNormals(); out.push(uvMetros(g.toNonIndexed()));
        let cx = 0, cz = 0; dg.poly.forEach(([x, z]) => { cx += x; cz += z; }); cx /= dg.poly.length; cz /= dg.poly.length; caixa(T, out, 0.07, dg.topo - tt, 0.07, cx, (dg.topo - tt) / 2, cz); });
      return out;
    }
    const hv = c.hb / Math.cos(Math.atan(s)), x0 = -L / 2, x1 = L / 2;
    const degrau = (i, xa, xb, comNariz) => { const z0 = -P / 2 + d * i - (comNariz ? nz : 0); caixa(T, out, xb - xa, tt, d + (comNariz ? nz : 0), (xa + xb) / 2, h * (i + 1) - tt / 2, z0 + (d + (comNariz ? nz : 0)) / 2); };
    const espelho = (i, xa, xb) => { const e = 0.018, y0 = h * i, y1 = h * (i + 1) - tt; caixa(T, out, xb - xa, y1 - y0, e, (xa + xb) / 2, (y0 + y1) / 2, -P / 2 + d * i + e / 2); };
    switch (c.tipo) {
      case 'banzos_tabuas': case 'banzos_fechada': case 'passo_alternado': {
        longarina(T, out, ptsBanzo(P, H, h, s, hv, 0.05), x0, tb); longarina(T, out, ptsBanzo(P, H, h, s, hv, 0.05), x1 - tb, tb);
        for (let i = 0; i < n; i++) {
          if (c.tipo === 'passo_alternado') { if (i % 2 === 0) degrau(i, x0 + tb, 0.03, true); else degrau(i, -0.03, x1 - tb, true); continue; }
          degrau(i, x0 + tb - 0.012, x1 - tb + 0.012, true);   /* tábua encaixada 12 mm em cada banzo */
          if (c.tipo === 'banzos_fechada') espelho(i, x0 + tb, x1 - tb);
        }
        break;
      }
      case 'cremalheira': {
        const pts = ptsCremalheira(P, H, n, d, h, s, hv, tt);
        [x0 + 0.02, -tb / 2, x1 - tb - 0.02].forEach((xa) => longarina(T, out, pts, xa, tb));
        for (let i = 0; i < n; i++) { degrau(i, x0, x1, true); espelho(i, x0 + 0.02, x1 - 0.02); }
        break;
      }
      case 'viga_central': {
        const bw = 0.12; longarina(T, out, ptsBanzo(P, H, h, s, hv * 1.2, -tt - 0.03), -bw / 2, bw);
        for (let i = 0; i < n; i++) { degrau(i, x0, x1, true); const zc = -P / 2 + d * (i + 0.5); caixa(T, out, L * 0.55, 0.05, 0.06, 0, h * (i + 1) - tt - 0.025, zc); }   /* mão-francesa / travessa sob o degrau */
        break;
      }
      case 'blocos': default: {
        for (let i = 0; i < n; i++) { const top = h * (i + 1); caixa(T, out, L, top, d, 0, top / 2, -P / 2 + d * (i + 0.5)); caixa(T, out, L + 0.004, 0.004, 0.004, 0, top - 0.002, -P / 2 + d * i); }   /* bloco + friso do nariz */
      }
    }
    return out;
  }
  function juntar(T, geos) {
    const OD = window.ObjDet; if (OD && OD.juntar) { try { return OD.juntar(T, geos.map((g) => ({ geo: g, m: new T.Matrix4() }))); } catch (e) { /* segue */ } }
    const BU = T.BufferGeometryUtils || (window.THREE && window.THREE.BufferGeometryUtils); if (BU && BU.mergeGeometries) return BU.mergeGeometries(geos.map((g) => (g.index ? g.toNonIndexed() : g)));
    return null;
  }
  /** malha da escada de madeira (no lugar do sólido de concreto) */
  function construir(engine, obj, perfil, baseY, wireframe, colWireframe) {
    const T = engine.THREE, c = cfg(obj), geos = geometria(T, obj), rotY = (typeof objAnguloToRotY === 'function') ? objAnguloToRotY(obj.angulo) : -(obj.angulo || 0);
    const mat = wireframe ? new T.MeshBasicMaterial({ color: colWireframe, wireframe: true }) : matMadeira(T, c.mad);
    const meshes = [], g = juntar(T, geos);
    const add = (geo) => { const m = new T.Mesh(geo, mat); m.position.set(obj.x, baseY, obj.y); m.rotation.y = rotY; m.castShadow = true; m.receiveShadow = true; meshes.push(m); };
    if (g) add(g); else geos.forEach(add);
    meshes.forEach((m) => engine._group.add(m));
    const L = Math.max(0.3, +obj.largura || 1), P = Math.max(0.3, +obj.profundidade || 3), H = Math.max(0.1, +obj.altura || +obj.alturaEscada || 2);
    const pos = { x: obj.x, y: baseY + H / 2, z: obj.y }, pick = { id: obj.id, type: 'object', pos, center: pos, radius: Math.max(L, P) * 0.6, ref: obj, obb: { half: { x: L / 2, y: H / 2, z: P / 2 }, rotY, shape: 'box', segments: 14 } };
    engine.pickables.push(pick); meshes.forEach((m) => { m.userData.pick = pick; engine._pickMeshes.push(m); });
  }

  /* ─────────────── painel ─────────────── */
  function painelHtml(o) {
    const c = ehMadeira(o) ? cfg(o) : null, op = (v, t, s) => '<option value="' + v + '"' + (s ? ' selected' : '') + '>' + t + '</option>';
    let h = '<div class="map-panel-section" id="escmad364"><div class="map-panel-section-title">🪵 Escada de madeira</div>'
      + '<label class="map-panel-field"><span>Construção</span><select id="escmad-tipo">' + op('', 'Alvenaria/concreto (escada comum)', !c) + Object.keys(TIPOS).map((k) => op(k, 'Madeira — ' + TIPOS[k].rot, c && c.tipo === k)).join('') + '</select></label>';
    if (c) h += '<label class="map-panel-field"><span>Madeira</span><select id="escmad-mad">' + Object.keys(MADEIRAS).map((k) => op(k, MADEIRAS[k].rot, c.mad === k)).join('') + '</select></label>'
      + '<label class="map-panel-field"><span>Espessura das tábuas (cm)</span><input type="number" id="escmad-tt" min="1.5" max="8" step="0.1" value="' + Math.round(c.tt * 1000) / 10 + '"></label>'
      + (/banzos|cremalheira|viga|passo/.test(c.tipo) ? '<label class="map-panel-field"><span>Altura do banzo/viga (cm)</span><input type="number" id="escmad-hb" min="12" max="45" step="1" value="' + Math.round(c.hb * 100) + '"></label>' : '')
      + (c.tipo !== 'blocos' ? '<label class="map-panel-field"><span>Balanço do degrau (bocel, cm)</span><input type="number" id="escmad-nz" min="0" max="6" step="0.5" value="' + Math.round(c.nariz * 1000) / 10 + '"></label>' : '')
      + '<div style="font-size:11px;opacity:.75">Todas as outras propriedades da Escada (medidas, degraus, curva, patamar) continuam valendo. Referência: espelho 16–18 cm, pisada 28–32 cm, 63 ≤ 2e + p ≤ 64 cm.</div>';
    return h + '</div>';
  }
  function wire(panel, o, salvar) {
    const q = (s) => panel.querySelector(s), sv = (p) => { if (salvar) salvar(p); };
    q('#escmad-tipo')?.addEventListener('change', (e) => sv({ escadaMadeira364: e.target.value || undefined }));
    q('#escmad-mad')?.addEventListener('change', (e) => sv({ escadaMadeiraEsp364: e.target.value }));
    q('#escmad-tt')?.addEventListener('change', (e) => sv({ escadaTabua364: num(String(e.target.value).replace(',', '.'), 3.2) }));
    q('#escmad-hb')?.addEventListener('change', (e) => sv({ escadaBanzo364: num(String(e.target.value).replace(',', '.'), 25) }));
    q('#escmad-nz')?.addEventListener('change', (e) => sv({ escadaNariz364: num(String(e.target.value).replace(',', '.'), 2.5) }));
  }

  /* ─────────────── instalação: malha, painel, catálogo ─────────────── */
  function instalar() {
    const OT = window.ObjectTypes; if (!OT || !OT.get || !window.Mapping || !window.Icons || !Icons.MAP_OBJECT_EXTRAS) return false;
    const def = OT.get('escada'); if (!def || !def.buildMesh3D) return false; if (def._mad364) return true; def._mad364 = true;
    const b0 = def.buildMesh3D, p0 = def.panelHtml, w0 = def.wirePanel;
    def.buildMesh3D = function (engine, obj, perfil, baseY, wf, cw) { if (ehMadeira(obj)) { try { return construir(engine, obj, perfil, baseY, wf, cw); } catch (e) { console.warn('[364H] escada de madeira', e); } } return b0.apply(this, arguments); };
    def.panelHtml = function (obj, ctx) { return painelHtml(obj) + (p0 ? (p0.call(this, obj, ctx) || '') : ''); };
    def.wirePanel = function (panel, obj, ctx, salvar) { if (w0) w0.call(this, panel, obj, ctx, salvar); wire(panel, obj, salvar); };
    /* entradas do catálogo: uma por tipo (nascem como Escada com o tipo de madeira) */
    const svg = '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="#8b5a2b" stroke-width="2"><path d="M5 21 L19 3"/><path d="M9 21 L23 3" opacity=".5"/><path d="M7 17h5M10 13h5M13 9h5M16 5h4"/></svg>';
    Object.keys(TIPOS).forEach((k) => { const key = 'escada-madeira-' + k.replace(/_/g, '-'); if (!Icons.MAP_OBJECT_EXTRAS[key]) Icons.MAP_OBJECT_EXTRAS[key] = { label: 'Escada de madeira — ' + TIPOS[k].rot, svg }; });
    const M = window.Mapping, add0 = M.addObject;
    if (!M._mad364) { M._mad364 = true;
      const deChave = (t) => { const m = /^escada-madeira-(.+)$/.exec(String(t || '')); if (!m) return null; const k = m[1].replace(/-/g, '_'); return TIPOS[k] ? k : null; };
      M.addObject = function (map, x, y, tipo, extra) { const k = deChave(tipo); if (!k) return add0.apply(this, arguments); const ex = Object.assign({}, PRESETS[k], { alturaEscada: PRESETS[k].altura, escadaMadeira364: k, escadaMadeiraEsp364: k === 'banzos_tabuas' ? 'pinus' : k === 'blocos' ? 'eucalipto' : 'cumaru' }, extra || {}); const o = add0.call(this, map, x, y, 'escada', ex); try { if (o) ['largura', 'profundidade', 'altura', 'alturaEscada', 'escadaDegraus'].forEach((q) => { if (!(extra && extra[q] != null) && ex[q] != null) o[q] = ex[q]; }); } catch (e) { /* ignora */ } return o; };   /* outros ganchos do addObject aplicam o tamanho padrão da Escada: o do tipo de madeira vale */
      const ens0 = M.ensureNewFields; if (ens0) M.ensureNewFields = function (map) { try { (map && map.objects || []).forEach((o) => { const k = deChave(o && o.tipo); if (k) { o.tipo = 'escada'; o.escadaMadeira364 = k; } }); } catch (e) { /* ignora */ } return ens0.apply(this, arguments); };
    }
    return true;
  }
  if (!instalar()) { let n = 0; const t = setInterval(() => { if (instalar() || ++n > 120) clearInterval(t); }, 250); }
  window.EscadaMadeira364 = { TIPOS, MADEIRAS, PRESETS, ehMadeira, cfg, geometria };
})();
