/* js/texturas-360.js — [360ª, lote C] TEXTURAS: ROLADA ("CABELO DE ANJO"), TRAVERTINO E PROJETADA; CLAREAR/ESCURECER, AÇÃO DO TEMPO E
 * TINTA SOBRE A TEXTURA (PISOS, PAREDES, PILARES, VIGAS); AJUSTE DA TEXTURA NAS 6 FACES DA PAREDE (window.Texturas360).
 *
 * Pedidos (verbatim, resumidos):
 *  • "Nova textura para as paredes, Textura rolada (ou textura de rolo, rolo 'cabelo de anjo'). Foto: 'textura cabelo de anjo.jpg'. E as
 *    variações: Textura rolada [...] Efeito travertino [...] Textura projetada (acabamento travertino/amassado)".
 *  • "Sobre todas as texturas, deve ser possível configurar as texturas. Por exemplo, configurar o tamanho [...] Escurecimento, clareamento,
 *    ação do tempo e outros efeitos. Implemente de algum jeito que seja otimizado e já esteja preparado para não ter que processar em tempo de
 *    execução."
 *  • "Os controles de textura devem aparecer não somente para a face A, mas também para a face B e as outras 4 faces. Organize de algum jeito
 *    para que a janela de propriedades não fique com poluição visual".
 *  • "Deve ser possível pintar com tinta os pisos, parede, pilares, vigas. Como já existe o efeito de relevo nas texturas, isso é preservado, só
 *    que sendo possível colocar uma tinta por toda a superfície."
 *
 * COMO FUNCIONA
 *  • As 3 texturas novas são um MAPA DE ALTURA tileável (ruído de valor em 4 oitavas, gerado UMA vez e guardado): a rolada é o relevo cru
 *    (picos e vales do rolo), o travertino corta os picos num platô (a desempenadeira "quebra as pontas") e a projetada tem respingos
 *    maiores e mais lisos. Do mesmo mapa saem a cor (sombreado de uma luz rasante + o fundo dos vales mais escuro) e o relevo (bumpMap) —
 *    funcionam na face A, na face B, nas outras faces e na escada.
 *  • Clarear/escurecer, ação do tempo e tinta: NENHUMA textura nova é gerada por objeto. Um único trecho de shader (o mesmo programa para todos
 *    os materiais que usam, chave 't360') faz, no pixel: tinta = mistura da cor da tinta com a cor da textura (a cobertura), mantendo a
 *    variação de claro/escuro do desenho e o relevo (o bumpMap não é tocado); tom = multiplicação; ação do tempo = uma textura de sujeira
 *    PRÉ-GERADA (256 px, uma só para o app inteiro) projetada pela posição no mundo (escorrimentos na vertical das paredes, manchas no chão).
 *    Só os materiais de quem usa a opção são clonados (os outros não mudam nada).
 *  • Ajuste por face da parede: chips A · B · Topo · Base · Ponta 1 · Ponta 2 — só a face escolhida mostra os campos (escala, deslocar, girar,
 *    clarear/escurecer, ação do tempo); um ponto nos chips marca as faces que têm ajuste.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const num = (v, d) => (v !== '' && v != null && Number.isFinite(+v) ? +v : d), cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ═════════════ mapa de altura tileável ═════════════ */
  function ruido(N, seed, oitavas, f0) {
    let s = seed >>> 0 || 1; const rnd = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; };
    const H = new Float32Array(N * N);
    for (let o = 0; o < oitavas; o++) {
      const P = f0 << o, amp = Math.pow(0.55, o), L = new Float32Array(P * P); for (let i = 0; i < L.length; i++) L[i] = rnd();
      for (let y = 0; y < N; y++) { const gy = y / N * P, y0 = Math.floor(gy), ty = gy - y0, sy = ty * ty * (3 - 2 * ty), y1 = (y0 + 1) % P;
        for (let x = 0; x < N; x++) { const gx = x / N * P, x0 = Math.floor(gx), tx = gx - x0, sx = tx * tx * (3 - 2 * tx), x1 = (x0 + 1) % P;
          const a = L[y0 * P + x0], b = L[y0 * P + x1], c = L[y1 * P + x0], d = L[y1 * P + x1]; H[y * N + x] += amp * ((a + (b - a) * sx) + ((c + (d - c) * sx) - (a + (b - a) * sx)) * sy); } }
    }
    let mn = Infinity, mx = -Infinity; for (let i = 0; i < H.length; i++) { mn = Math.min(mn, H[i]); mx = Math.max(mx, H[i]); } for (let i = 0; i < H.length; i++) H[i] = (H[i] - mn) / (mx - mn || 1);
    return H;
  }
  /* O relevo das três: as linhas de nível (isolinhas) de um ruído suave formam uma REDE de sulcos finos e curvos — exatamente o desenho das
     fendas entre os "grumos" que o rolo deixa; entre as fendas ficam as ilhas (os grumos). rolada: ilhas com o topo áspero (ruído fino);
     travertino: as mesmas ilhas com o topo achatado e fendas mais finas (a desempenadeira); projetada: respingos maiores e mais lisos. */
  const REL = {
    rolada: { rot: 'Textura rolada (rolo "cabelo de anjo")', m: 0.24, cor: 0xe2aa90, seed: 7, f0: 16, oit: 2, larg: [0.86, 0.97], aspero: 0.22, plato: 1 },
    travertino: { rot: 'Textura rolada com efeito travertino (pontas achatadas)', m: 0.28, cor: 0xe8d8c2, seed: 11, f0: 10, oit: 2, larg: [0.88, 0.98], aspero: 0.05, plato: 0.6 },
    projetada: { rot: 'Textura projetada (jateada e alisada — travertino/amassado)', m: 0.30, cor: 0xece2d2, seed: 23, f0: 8, oit: 3, larg: [0.80, 0.95], aspero: 0.08, plato: 0.75 },
  };
  const _alt = {};
  function altura(k) {
    if (_alt[k]) return _alt[k]; const D = REL[k], N = 256, A = ruido(N, D.seed, D.oit, D.f0), B = ruido(N, D.seed * 7 + 3, 2, 48), H = new Float32Array(N * N);
    for (let i = 0; i < H.length; i++) { const crista = 1 - Math.abs(2 * A[i] - 1), t = cl((crista - D.larg[0]) / (D.larg[1] - D.larg[0]), 0, 1), fenda = t * t * (3 - 2 * t);
      const topo = Math.min(D.plato, 0.55 + 0.45 * B[i]) / D.plato; H[i] = cl((1 - fenda) * (1 - D.aspero + D.aspero * topo), 0, 1); }
    _alt[k] = { N, H }; return _alt[k];
  }
  function desenharCor(k, g, N) {
    const A = altura(k), M = A.N, id = g.createImageData(N, N), d = id.data, h = (x, y) => A.H[((y + M) % M) * M + ((x + M) % M)];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const xx = Math.floor(x * M / N), yy = Math.floor(y * M / N), v = h(xx, yy), dx = h(xx + 1, yy) - h(xx - 1, yy), dy = h(xx, yy + 1) - h(xx, yy - 1);
      const luz = cl(0.86 + (-dx - dy) * 1.8, 0.45, 1.12), fundo = 0.62 + 0.38 * v, c = Math.round(cl(236 * luz * fundo, 0, 255)), i = (y * N + x) * 4;
      d[i] = c; d[i + 1] = Math.round(c * 0.985); d[i + 2] = Math.round(c * 0.965); d[i + 3] = 255;
    }
    g.putImageData(id, 0, 0);
  }
  const _bump = {};
  function bumpTex(T, k) {
    if (_bump[k]) return _bump[k]; const A = altura(k), N = A.N, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'), id = g.createImageData(N, N);
    for (let i = 0; i < N * N; i++) { const v = Math.round(A.H[i] * 255); id.data[i * 4] = id.data[i * 4 + 1] = id.data[i * 4 + 2] = v; id.data[i * 4 + 3] = 255; }
    g.putImageData(id, 0, 0); const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; _bump[k] = t; return t;
  }
  function registrarParede() {
    const PF = window.ParedeFaces326; if (!PF || !PF.TEX359 || !PF.MATS) return false; if (PF.TEX359.rolada) return true;
    Object.keys(REL).forEach((k) => { const D = REL[k]; PF.TEX359[k] = { m: D.m, brilho: 3, relevo360: true, f: (g, N) => desenharCor(k, g, N), bumpTex: (T) => bumpTex(T, k), bumpScale: k === 'projetada' ? 1.6 : 2.4 }; PF.MATS.push([k, D.rot]); if (PF.COR_PAD) PF.COR_PAD[k] = D.cor; });
    return true;
  }

  /* ═════════════ ajuste no shader: tinta, tom, ação do tempo ═════════════ */
  let _suj = null;
  function sujeira(T) {   /* pré-gerada uma vez: manchas grandes + respingos (1 = limpo, 0 = sujo) */
    if (_suj) return _suj; const N = 256, H = ruido(N, 91, 5, 4), cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'), id = g.createImageData(N, N);
    for (let i = 0; i < N * N; i++) { const v = Math.round(255 * cl(1 - Math.pow(H[i], 2.2) * 0.85, 0, 1)); id.data[i * 4] = id.data[i * 4 + 1] = id.data[i * 4 + 2] = v; id.data[i * 4 + 3] = 255; }
    g.putImageData(id, 0, 0); _suj = new T.CanvasTexture(cv); _suj.wrapS = _suj.wrapT = T.RepeatWrapping; return _suj;
  }
  function lumMedia(tex) {
    try { if (!tex || !tex.image) return 0.6; if (tex.userData && tex.userData.lum360 != null) return tex.userData.lum360; const c = document.createElement('canvas'); c.width = c.height = 8; const g = c.getContext('2d'); g.drawImage(tex.image, 0, 0, 8, 8); const d = g.getImageData(0, 0, 8, 8).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255; const l = s / 64; tex.userData = Object.assign({}, tex.userData || {}, { lum360: l }); return l; } catch (e) { return 0.6; }
  }
  const ativo = (c) => !!c && ((c.tinta && c.tinta.on) || (num(c.tom, 0) !== 0) || num(c.tempo, 0) > 0);
  /** material novo (clone) com o ajuste; o mapa e o relevo continuam os mesmos */
  function ajustarMaterial(T, mat0, c) {
    if (!mat0 || !ativo(c) || mat0.isMeshBasicMaterial || mat0.isShaderMaterial) return mat0;
    const m = mat0.clone(); m.userData = Object.assign({}, mat0.userData || {}, { t360: true, chaveAssador: 't360:' + JSON.stringify([c.tinta && c.tinta.on ? [c.tinta.cor, c.tinta.cob, c.tinta.acab] : 0, c.tom || 0, c.tempo || 0]) + ((mat0.userData && mat0.userData.chaveAssador) || '') }); const tin = c.tinta && c.tinta.on ? c.tinta : null;
    const cor = tin ? new T.Color(tin.cor || '#ffffff') : new T.Color(1, 1, 1), cob = tin ? cl(num(tin.cob, 100), 0, 100) / 100 : 0, tom = 1 + cl(num(c.tom, 0), -80, 80) / 100, tempo = cl(num(c.tempo, 0), 0, 100) / 100;
    if (tin) { const ac = tin.acab || 'fosco';
      if (m.isMeshStandardMaterial) m.roughness = ac === 'brilhante' ? 0.22 : ac === 'acetinado' ? 0.5 : 0.92;
      else if (m.isMeshPhongMaterial) { m.shininess = ac === 'brilhante' ? 90 : ac === 'acetinado' ? 30 : 4; m.specular = new T.Color(ac === 'fosco' ? 0x0a0a0a : 0x333333); } }
    const lum = m.map ? lumMedia(m.map) : 0.7, U = { u360Tinta: { value: new T.Vector4(cor.r, cor.g, cor.b, cob) }, u360Tom: { value: tom }, u360Tempo: { value: tempo }, u360Lum: { value: Math.max(0.05, lum) }, u360Suj: { value: sujeira(T) } };
    const ob0 = mat0.onBeforeCompile, temOb = ob0 && ob0 !== T.Material.prototype.onBeforeCompile, ck0 = temOb && mat0.customProgramCacheKey ? mat0.customProgramCacheKey() : (temOb ? ob0.toString() : '');
    m.onBeforeCompile = (sh, r) => {
      if (temOb) { try { ob0.call(m, sh, r); } catch (e) { /* ignora */ } }   /* encadeia o shader que o material já tinha (granilite, ação do tempo dos pisos industriais…) */
      Object.assign(sh.uniforms, U);
      sh.vertexShader = 'varying vec3 vW360;\nvarying vec3 vN360;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vW360 = (modelMatrix * vec4(transformed, 1.0)).xyz; vN360 = normalize(mat3(modelMatrix) * objectNormal);');
      sh.fragmentShader = 'uniform vec4 u360Tinta;\nuniform float u360Tom;\nuniform float u360Tempo;\nuniform float u360Lum;\nuniform sampler2D u360Suj;\nvarying vec3 vW360;\nvarying vec3 vN360;\n'
        + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n'
        + '  { float l360 = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));\n'
        + '    diffuseColor.rgb = mix(diffuseColor.rgb, u360Tinta.rgb * clamp(0.78 + 0.22 * l360 / u360Lum, 0.0, 1.25), u360Tinta.a);\n'
        + '    diffuseColor.rgb *= u360Tom;\n'
        + '    if (u360Tempo > 0.0) { vec3 n = abs(vN360); vec2 p = n.y > 0.6 ? vW360.xz * 0.45 : (n.x > n.z ? vec2(vW360.z * 0.45, vW360.y * 0.12) : vec2(vW360.x * 0.45, vW360.y * 0.12));\n'
        + '      float s = texture2D(u360Suj, p).r * texture2D(u360Suj, p * 3.7 + 0.31).r; float pe = n.y > 0.6 ? 1.0 : mix(0.75, 1.0, smoothstep(0.0, 1.2, fract(vW360.y / 2.8) * 2.8));\n'
        + '      diffuseColor.rgb *= mix(1.0, mix(0.55, 1.0, s) * pe, u360Tempo); } }');
    };
    m.customProgramCacheKey = () => ck0 + '|t360'; m.needsUpdate = true; return m;
  }
  function cfgObj(o) { return o && o.tex360 ? o.tex360 : null; }

  /* ═════════════ ganchos 3D ═════════════ */
  function ganchoPiso() {
    const PC = window.PisoCustom; if (!PC || typeof PC.materialPadrao !== 'function' || !PC._tex354) return false; if (PC._t360) return true; PC._t360 = true;
    const m0 = PC.materialPadrao; PC.materialPadrao = function (engine, obj, THREE) { const m = m0.apply(this, arguments); try { const c = cfgObj(obj); if (ativo(c) && THREE && m && !Array.isArray(m)) return ajustarMaterial(THREE, m, c); } catch (e) { console.warn('[Texturas360] piso', e); } return m; };
    return true;
  }
  const TIPOS_OBJ = ['pilar', 'viga', 'teto', 'piso', 'viga-calha', 'viga-parapeito'];
  function ganchoObjetos() {
    const OT = window.ObjectTypes; if (!OT || !OT.get) return false; let ok = 0;
    TIPOS_OBJ.forEach((tipo) => { const d = OT.get(tipo); if (!d || typeof d.buildMesh3D !== 'function') return; ok++; if (d.buildMesh3D._t360) return; const b0 = d.buildMesh3D;
      d.buildMesh3D = function (engine, obj) { const g = engine && engine._group, n0 = g ? g.children.length : 0; const r = b0.apply(this, arguments);
        try { const c = cfgObj(obj); if (g && ativo(c) && engine.mode !== 'wireframe') { const T = engine.THREE, cache = new Map(); for (let i = n0; i < g.children.length; i++) g.children[i].traverse((x) => { if (!x.isMesh || !x.material || (x.material.userData && x.material.userData.t360)) return; const sw = (mt) => { if (!mt || mt.transparent) return mt; let k = cache.get(mt); if (!k) { k = ajustarMaterial(T, mt, c); cache.set(mt, k); } return k; }; x.material = Array.isArray(x.material) ? x.material.map(sw) : sw(x.material); }); } } catch (e) { console.warn('[Texturas360]', tipo, e); }
        return r; };
      d.buildMesh3D._t360 = true; });
    return ok >= 2;
  }
  /* parede: ajuste por face (escala/deslocar/girar/tom/tempo) + tinta (faces escolhidas) — chamado por engine3d.js depois do material */
  const FACES = [['A', 'A', 0], ['B', 'B', 1], ['topo', 'Topo', 2], ['base', 'Base', 3], ['cab1', 'Ponta 1', 4], ['cab2', 'Ponta 2', 5]];
  function cfgFace(w, f) { const F = (w.texFaces360 && w.texFaces360[f]) || {}, t = w.tinta360 && w.tinta360.on && (w.tinta360.faces || { A: true, B: true, topo: true, base: true, cab1: true, cab2: true })[f] ? w.tinta360 : null; return Object.assign({}, F, { tinta: t }); }
  function aplicarParede(T, w, mesh) {
    const geo = mesh.geometry; if (!geo || !geo.groups || geo.groups.length < 6) return;
    const arr = Array.isArray(mesh.material) ? mesh.material.slice() : [0, 1, 2, 3, 4, 5].map(() => mesh.material); let mudou = false;
    FACES.forEach(([f, , gi]) => {
      const c = cfgFace(w, f), tr = num(c.escala, 1) !== 1 || num(c.offX, 0) || num(c.offY, 0) || num(c.giro, 0); if (!tr && !ativo(c)) return;
      let m = arr[gi]; if (!m) return; m = ativo(c) ? ajustarMaterial(T, m, c) : m.clone();
      if (tr && m.map) { ['map', 'bumpMap'].forEach((k) => { if (!m[k]) return; const t = m[k].clone(); t.needsUpdate = true; const e = Math.max(0.05, num(c.escala, 1)); t.repeat.set(t.repeat.x / e, t.repeat.y / e); t.offset.set(t.offset.x + num(c.offX, 0) / 100, t.offset.y + num(c.offY, 0) / 100); t.rotation = num(c.giro, 0) * Math.PI / 180; m[k] = t; }); }
      arr[gi] = m; mudou = true;
    });
    if (mudou) mesh.material = arr;
  }

  /* ═════════════ painéis ═════════════ */
  function mapas() { return [window.MapView && MapView._map, window.View3D && View3D._map, window.View3D && View3D._engine && View3D._engine.mapData].filter(Boolean); }
  function gravarObj(id, patch) {
    const vistos = new Set(); mapas().forEach((m) => (m.objects || []).forEach((o) => { if (o.id === id && !vistos.has(o)) { vistos.add(o); Object.keys(patch).forEach((k) => { if (patch[k] === undefined) delete o[k]; else o[k] = JSON.parse(JSON.stringify(patch[k])); }); } }));
    try { const M = window.MapView; if (M && M._map) { M._saveMap && M._saveMap('🎨 Tinta e acabamento'); M._redrawDirty = true; } else if (window.DB && window.View3D && View3D._map) DB.saveMap(View3D._map); } catch (e) { /* ignora */ }
    try { const V = window.View3D, E = V && V._engine; if (E && E._ready) { const o = (E.mapData.objects || []).find((x) => x.id === id); if (o && E.rebuildObjectIncremental) E.rebuildObjectIncremental(o); } } catch (e) { /* ignora */ }
  }
  function gravarParede(id, patch) {
    const vistos = new Set(); mapas().forEach((m) => (m.walls || []).forEach((w) => { if (w.id === id && !vistos.has(w)) { vistos.add(w); Object.keys(patch).forEach((k) => { if (patch[k] == null) delete w[k]; else w[k] = JSON.parse(JSON.stringify(patch[k])); }); } }));
    try { const M = window.MapView; if (M && M._map) { M._saveMap && M._saveMap('🎨 Textura/tinta da parede'); M._redrawDirty = true; } else if (window.DB && window.View3D && View3D._map) DB.saveMap(View3D._map); } catch (e) { /* ignora */ }
    try { const V = window.View3D; if (V && V._engine && V._container && V._container.isConnected && V._rebuildScene) V._rebuildScene(); } catch (e) { /* ignora */ }
  }
  const comHist = (rot, antes, depois, ap) => { try { if (window.History && History.push) History.push({ label: rot, undo: () => ap(antes), redo: () => ap(depois) }); } catch (e) { /* ignora */ } ap(depois); };
  function htmlTinta(t, comFaces) {
    t = t || {}; const F = t.faces || { A: true, B: true, topo: true, base: true, cab1: true, cab2: true };
    return '<label style="display:flex;gap:6px;align-items:center;font-size:12px"><input type="checkbox" data-t360="on"' + (t.on ? ' checked' : '') + '> 🎨 Pintar com tinta (o relevo continua)</label>'
      + (t.on ? '<div style="display:grid;grid-template-columns:auto 1fr 1fr;gap:4px;align-items:end"><label class="map-panel-field"><span>Cor</span><input type="color" data-t360="cor" value="' + esc(t.cor || '#f2efe6') + '"></label>'
        + '<label class="map-panel-field" title="Quanto a tinta cobre o desenho de baixo (100 % = cor uniforme; menos = o desenho aparece, como uma demão fina)"><span>Cobertura (%)</span><input type="number" min="0" max="100" step="5" data-t360="cob" value="' + num(t.cob, 100) + '"></label>'
        + '<label class="map-panel-field"><span>Acabamento</span><select data-t360="acab">' + [['fosco', 'Fosco'], ['acetinado', 'Acetinado'], ['brilhante', 'Brilhante']].map(([k, r]) => '<option value="' + k + '"' + ((t.acab || 'fosco') === k ? ' selected' : '') + '>' + r + '</option>').join('') + '</select></label></div>'
        + (comFaces ? '<div style="display:flex;flex-wrap:wrap;gap:3px 9px;font-size:11.5px">' + FACES.map(([k, r]) => '<label><input type="checkbox" data-t360f="' + k + '" style="width:auto"' + (F[k] !== false ? ' checked' : '') + '> ' + r + '</label>').join('') + '</div>' : '') : '');
  }
  const campoN = (rot, k, v, tit, ex) => '<label class="map-panel-field" style="flex:1;min-width:76px" title="' + esc(tit) + '"><span>' + rot + '</span><input type="number" data-a360="' + k + '" value="' + (v == null ? '' : v) + '"' + (ex || '') + '></label>';
  function painelObj() {
    document.querySelectorAll('.map2d-props-panel[data-panel-type="object"]').forEach((pn) => {
      if (!pn.isConnected) return; const ctx = pn.classList.contains('v3d-obj-props') || pn.closest('.view3d-wrap') ? (window.View3D || window.MapView) : window.MapView, m = ctx && ctx._map; if (!m) return;
      const o = (m.objects || []).find((x) => x && String(x.id) === pn.dataset.entityId); if (!o || TIPOS_OBJ.indexOf(o.tipo) < 0) return;
      const c = o.tex360 || {}, assin = JSON.stringify([o.id, c]); let box = pn.querySelector('.t360'); if (box && box.dataset.assin === assin) return; if (box && box.contains(document.activeElement)) return; if (box) box.remove();
      box = document.createElement('details'); box.className = 'map-panel-section t360'; box.dataset.assin = assin; box.style.cssText = 'margin:6px 0;border-left:3px solid #f59e0b;padding-left:6px'; if (ativo(c)) box.open = true;
      box.innerHTML = '<summary class="map-panel-section-title" style="cursor:pointer">🎨 Tinta e acabamento' + (ativo(c) ? ' ●' : '') + '</summary>' + htmlTinta(c.tinta, false)
        + '<div style="display:flex;gap:6px;flex-wrap:wrap">' + campoN('Clarear/escurecer (%)', 'tom', c.tom, '+ clareia, − escurece (−80 a +80)', ' step="5" min="-80" max="80"') + campoN('Ação do tempo (%)', 'tempo', c.tempo, 'Sujeira, manchas e escorrimentos (textura pré-gerada, projetada pela posição)', ' step="5" min="0" max="100"') + '</div>';
      const ref = pn.querySelector('.tex354') || pn.querySelector('.revestPainel'); if (ref) ref.after(box); else pn.appendChild(box);
      box.addEventListener('pointerdown', (e) => e.stopPropagation());
      box.addEventListener('change', (e) => { const el = e.target, o2 = (m.objects || []).find((x) => x.id === o.id) || o, antes = o2.tex360 ? JSON.parse(JSON.stringify(o2.tex360)) : undefined, nv = JSON.parse(JSON.stringify(o2.tex360 || {}));
        if (el.dataset.t360) { const t = nv.tinta || {}; t[el.dataset.t360] = el.type === 'checkbox' ? el.checked : el.dataset.t360 === 'cob' ? num(el.value, 100) : el.value; nv.tinta = t; }
        if (el.dataset.a360) { const v = parseFloat(String(el.value).replace(',', '.')); if (Number.isFinite(v)) nv[el.dataset.a360] = v; else delete nv[el.dataset.a360]; }
        comHist('🎨 Tinta e acabamento', antes, Object.keys(nv).length ? nv : undefined, (v) => gravarObj(o.id, { tex360: v })); });
    });
  }
  let faceSel = 'A';
  function painelParede() {
    [window.MapView, window.View3D].forEach((M) => {
      const pn = M && M._wallPanelEl; if (!pn || !pn.isConnected || !M._map) return; const w = (M._map.walls || []).find((x) => String(x.id) === pn.dataset.entityId); if (!w) return;
      const assin = JSON.stringify([w.id, w.texFaces360 || null, w.tinta360 || null, faceSel]); let box = pn.querySelector('.tp360'); if (box && box.dataset.assin === assin) return; if (box && box.contains(document.activeElement)) return;
      const aberto = box ? box.open : !!(w.texFaces360 || (w.tinta360 && w.tinta360.on)); if (box) box.remove();
      const F = w.texFaces360 || {}, c = F[faceSel] || {}, temAj = (f) => { const x = F[f]; return !!x && Object.keys(x).some((k) => num(x[k], 0) !== (k === 'escala' ? 1 : 0)); };
      box = document.createElement('details'); box.className = 'map-panel-section tp360'; box.dataset.assin = assin; box.open = aberto; box.style.cssText = 'margin:6px 0;border-left:3px solid #f59e0b;padding-left:6px';
      box.innerHTML = '<summary class="map-panel-section-title" style="cursor:pointer">🧭 Ajuste da textura e 🎨 tinta (6 faces)</summary>'
        + '<div style="display:flex;flex-wrap:wrap;gap:3px;margin:3px 0" title="Escolha a face; o ponto marca as faces que têm ajuste">' + FACES.map(([k, r]) => '<button type="button" class="btn sm ' + (k === faceSel ? 'primary' : 'secondary') + '" data-fs360="' + k + '" style="padding:1px 7px">' + r + (temAj(k) ? ' •' : '') + '</button>').join('') + '</div>'
        + '<div style="display:flex;gap:6px;flex-wrap:wrap">' + campoN('Escala', 'escala', c.escala, '1 = o tamanho real do desenho; 2 = o dobro', ' step="0.05" min="0.05"') + campoN('Deslocar ↔ (%)', 'offX', c.offX, '% de uma peça do desenho', ' step="5"') + campoN('Deslocar ↕ (%)', 'offY', c.offY, '% de uma peça do desenho', ' step="5"') + '</div>'
        + '<div style="display:flex;gap:6px;flex-wrap:wrap">' + campoN('Girar (°)', 'giro', c.giro, 'Gira o desenho nesta face', ' step="1"') + campoN('Clarear/escurecer (%)', 'tom', c.tom, '+ clareia, − escurece', ' step="5" min="-80" max="80"') + campoN('Ação do tempo (%)', 'tempo', c.tempo, 'Sujeira e escorrimentos', ' step="5" min="0" max="100"') + '</div>'
        + '<div style="border-top:1px dashed rgba(148,163,184,.3);margin-top:4px;padding-top:4px">' + htmlTinta(w.tinta360, true) + '</div>';
      const ref = pn.querySelector('#faceb326') || pn.querySelector('#wall-mat') && pn.querySelector('#wall-mat').closest('label'); if (ref) ref.after(box); else pn.appendChild(box);
      box.addEventListener('pointerdown', (e) => e.stopPropagation());
      box.addEventListener('click', (e) => { const b = e.target.closest('[data-fs360]'); if (!b) return; e.preventDefault(); faceSel = b.dataset.fs360; painelParede(); });
      box.addEventListener('change', (e) => { const el = e.target, w2 = (M._map.walls || []).find((x) => x.id === w.id) || w, antes = { texFaces360: w2.texFaces360 ? JSON.parse(JSON.stringify(w2.texFaces360)) : null, tinta360: w2.tinta360 ? JSON.parse(JSON.stringify(w2.tinta360)) : null }, nv = JSON.parse(JSON.stringify(antes));
        if (el.dataset.a360) { const f = Object.assign({}, (nv.texFaces360 || {})[faceSel] || {}), v = parseFloat(String(el.value).replace(',', '.')); if (Number.isFinite(v)) f[el.dataset.a360] = v; else delete f[el.dataset.a360]; nv.texFaces360 = Object.assign({}, nv.texFaces360 || {}, { [faceSel]: f }); if (!Object.keys(f).length) delete nv.texFaces360[faceSel]; if (!Object.keys(nv.texFaces360).length) nv.texFaces360 = null; }
        if (el.dataset.t360) { const t = nv.tinta360 || {}; t[el.dataset.t360] = el.type === 'checkbox' ? el.checked : el.dataset.t360 === 'cob' ? num(el.value, 100) : el.value; nv.tinta360 = t; }
        if (el.dataset.t360f) { const t = nv.tinta360 || {}; t.faces = Object.assign({ A: true, B: true, topo: true, base: true, cab1: true, cab2: true }, t.faces || {}, { [el.dataset.t360f]: el.checked }); nv.tinta360 = t; }
        comHist('🎨 Textura/tinta da parede', antes, nv, (v) => gravarParede(w.id, v)); });
    });
  }

  (function tentar(n) { const r = [registrarParede(), ganchoPiso(), ganchoObjetos()]; if (r.some((x) => !x) && n < 200) setTimeout(() => tentar(n + 1), 300); })(0);
  setInterval(() => { try { painelObj(); painelParede(); } catch (e) { /* ignora */ } }, 500);
  window.Texturas360 = { REL, altura, bumpTex, ajustarMaterial, aplicarParede, sujeira, ativo, FACES };
})();
