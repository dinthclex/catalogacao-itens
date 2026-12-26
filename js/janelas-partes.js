/* ============================================================================================================================================
 * js/janelas-partes.js — [348ª rodada] JANELAS COM PARTES DE TAMANHOS E CARACTERÍSTICAS PRÓPRIAS (window.JanelasPartes348)
 *
 * Pedidos (literais, resumidos): "Sobre uma variação da 'janela 10' [Madeira — 2 vidros fixos com haste central, moldura de 3 relevos]. [...]
 * Atualmente, a 'janela 10' fica com os dois lados com o mesmo tamanho. Nas propriedades, deve ser possível definir tamanhos diferentes para
 * os dois lados (assim como na foto). Também, em vez de vidro em um lado ou no outro lado, ser aquela estrutura de alumínio com frisos. As
 * janelas que tem essa estrutura (com duas partes ou três partes) deve ser possível definir o tamanho de cada parte. Também, características
 * de cada parte como estar coberta com papel [...]. Deve ser uma possibilidade de configuração da 'janela 10', não uma nova janela. [...] As
 * medidas são: 3,5cm de marco e no meio entre as duas partes; na parte maior (de vidro), na parte interna [...] é 122,5cm; na parte menor (de
 * alumínio frisado) [...] é 95,5cm. A altura interna [...] é de 51cm (totalizando 3,5cm + 51cm + 3,5cm = 58cm de altura). O alumínio frisado,
 * tem verticalmente 5,3cm de chapa entre um friso e outro (sem contar o friso). Já o friso tem 1,3cm. [...] Os contornos em madeira têm a
 * espessura da 'janela 10'. Deve ser possível colocar um contorno diferente [...]. Do lado de dentro de uma sala é um jeito (com mais
 * dobras), do lado do corredor, é liso (sem dobras). A peça de madeira que fica no meio é encaixada nas partes horizontais com a ponta de um
 * T em baixo e um T invertido em cima. O formato dos contornos devem 'caber' em 3,5cm [...]. Nas propriedades da janela, deve ser possível
 * definir se as dimensões são para a parte sem contar o contorno (como é atualmente) ou o contorno é que define o limite (este deve ser o
 * padrão)." · "Há uma outra janela semelhante a 'janela 6' [Alumínio — basculante alta] [...] a parte que se pode abrir é maior que a parte
 * que não pode se abrir. Não deve ser implementada uma nova janela com isso, mas sim a possibilidade de colocar tamanhos diferentes nas duas
 * partes e características independentes também (como cobrir de papel)."
 *
 * O que faz:
 *   • JANELA 10 (madeira_3relevos) › "▥ Partes com tamanhos próprios": liga a variação (el.partes348). Cada parte (2 ou 3) tem largura
 *     interna, tipo (vidro ou alumínio frisado) e "coberta com papel". Marco (contorno e peça do meio) de 3,5 cm; medidas pelo CONTORNO
 *     (padrão: a Largura/Altura da janela são de fora a fora; as partes se ajustam proporcionalmente) ou pelo VÃO (Largura/Altura = parte de
 *     dentro; o contorno fica por fora). Contorno de madeira com a espessura da janela 10 (a da parede, mín. 17 cm), e o perfil de cada face:
 *     "com dobras" (3 degraus dentro dos 3,5 cm — lado da sala) ou "liso" (lado do corredor). Peça do meio encaixada com T embaixo e T
 *     invertido em cima. Alumínio frisado: chapa de 5,3 cm entre frisos de 1,3 cm (o friso é uma dobra saliente nas duas faces).
 *   • JANELA 6 (aluminio_basculante): "Parte que abre — largura" (cm de dentro) e "coberta com papel" para a parte que abre e para a fixa.
 * JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.JanelasPartes348) return;
  const PAD = () => ({ modo: 'contorno', marco: 0.035, faceA: 'dobras', faceB: 'liso', partes: [{ larg: 1.225, tipo: 'vidro', papel: false }, { larg: 0.955, tipo: 'frisado', papel: false }] });
  const cfgDe = (el) => { const c = el && el.partes348; if (!c || !Array.isArray(c.partes) || !c.partes.length) return null; return Object.assign(PAD(), c, { partes: c.partes.map((p) => Object.assign({ larg: 0.5, tipo: 'vidro', papel: false }, p)) }); };
  const JF = () => window.JanelasFolhas333;
  function matPapel(T, wf) { return wf ? new T.MeshBasicMaterial({ color: 0x78c8ff, wireframe: true }) : new T.MeshLambertMaterial({ color: 0xf3f0e6, transparent: true, opacity: 0.94, side: T.DoubleSide }); }
  function matAluminio(T, wf) { return wf ? new T.MeshBasicMaterial({ color: 0x78c8ff, wireframe: true }) : new T.MeshStandardMaterial({ color: 0xc9ccd0, roughness: 0.38, metalness: 0.7, side: T.DoubleSide }); }

  /* medidas: largura/altura de FORA (contorno) e das partes (de dentro) */
  function medidas(el, c) {
    const n = c.partes.length, m = c.marco, soma = c.partes.reduce((a, p) => a + Math.max(0.05, +p.larg || 0.05), 0);
    let W, H, wi, hi;
    if (c.modo === 'vao') { wi = Math.max(0.1, +el.largura || soma); hi = Math.max(0.1, +el.altura || 0.51); W = wi + (n + 1) * m; H = hi + 2 * m; }
    else { W = Math.max(0.2, +el.largura || soma + (n + 1) * m); H = Math.max(0.12, +el.altura || 0.58); wi = Math.max(0.05 * n, W - (n + 1) * m); hi = Math.max(0.05, H - 2 * m); }
    const k = wi / soma, larg = c.partes.map((p) => Math.max(0.05, +p.larg || 0.05) * k);
    return { W, H, wi, hi, larg, n, m };
  }

  function construir10(engine, el, mapData) {
    const T = engine.THREE, F0 = JF(), wf = engine.mode === 'wireframe', c = cfgDe(el);
    const { pos, baseY, esp, rotY } = F0.posBase(engine, el, mapData, 1.015);
    const M = medidas(el, c), { W, H, hi, m } = M, jd = Math.max(0.17, esp);
    const cor = F0.corEsquadria ? F0.corEsquadria(el) : 0x7a3f20, mad = F0.materialDe(T, wf, cor, (el.moldura333 && el.moldura333.acabamento) || 'madeira_envernizada');
    const F = F0.fabrica(engine, T, mad), raiz = new T.Group(); raiz.position.set(pos.x, baseY, pos.y); raiz.rotation.y = rotY;
    const yc = H / 2;
    /* marco: contorno (topo, base, laterais) com a espessura da janela 10, e as peças do meio */
    F.caixa(raiz, W, m, jd, 0, H - m / 2, 0); F.caixa(raiz, W, m, jd, 0, m / 2, 0);
    F.caixa(raiz, m, hi, jd, -W / 2 + m / 2, yc, 0); F.caixa(raiz, m, hi, jd, W / 2 - m / 2, yc, 0);
    let x = -W / 2 + m; const centros = [];
    M.larg.forEach((w, i) => {
      centros.push(x + w / 2); x += w;
      if (i < M.n - 1) {   /* peça do meio, encaixada com T embaixo e T invertido em cima */
        const xm = x + m / 2; F.caixa(raiz, m, hi, jd * 0.86, xm, yc, 0);
        [1, -1].forEach((sz) => { F.caixa(raiz, m * 2.2, 0.012, 0.012, xm, m + 0.006, sz * (jd / 2 - 0.004)); F.caixa(raiz, m * 2.2, 0.012, 0.012, xm, H - m - 0.006, sz * (jd / 2 - 0.004)); });
        x += m;
      }
    });
    /* perfil de cada face: "dobras" = 3 degraus dentro dos 3,5 cm; "liso" = uma tábua só */
    const face = (estilo, sz) => {
      const z0 = sz * jd / 2, aneis = estilo === 'dobras' ? [[0, 0.010], [m * 0.32, 0.016], [m * 0.62, 0.021]] : [[0, 0.008]];
      aneis.forEach(([rec, d]) => {
        const b = m - rec;   /* largura do degrau: do recuo até a borda de dentro */
        const contorno = (w, h, cx, cy) => { F.caixa(raiz, w, b, d, cx, cy + h / 2 - b / 2, z0 + sz * d / 2); F.caixa(raiz, w, b, d, cx, cy - h / 2 + b / 2, z0 + sz * d / 2); F.caixa(raiz, b, h - 2 * b, d, cx - w / 2 + b / 2, cy, z0 + sz * d / 2); F.caixa(raiz, b, h - 2 * b, d, cx + w / 2 - b / 2, cy, z0 + sz * d / 2); };
        contorno(W - 2 * rec, H - 2 * rec, 0, yc);
        let xx = -W / 2 + m; M.larg.forEach((w, i) => { xx += w; if (i < M.n - 1) { F.caixa(raiz, m - 2 * Math.min(rec, m * 0.3), hi, d, xx + m / 2, yc, z0 + sz * d / 2); xx += m; } });
      });
    };
    face(c.faceA === 'liso' ? 'liso' : 'dobras', 1); face(c.faceB === 'dobras' ? 'dobras' : 'liso', -1);
    /* as partes */
    const papel = matPapel(T, wf), alu = matAluminio(T, wf), zv = 0;
    c.partes.forEach((p, i) => {
      const w = M.larg[i], cx = centros[i];
      if (p.tipo === 'frisado') {
        /* chapa de 5,3 cm entre frisos de 1,3 cm; o friso é uma dobra (losango) saliente nas duas faces */
        F.caixa(raiz, w, hi, 0.0015, cx, yc, zv, alu);
        const per = 0.053 + 0.013, nF = Math.max(1, Math.floor((hi + 0.053) / per)), sobra = hi - (nF * per - 0.053), y0 = m + sobra / 2 + 0.053;
        const sh = new T.Shape(); sh.moveTo(0, -0.0065); sh.lineTo(0.006, 0); sh.lineTo(0, 0.0065); sh.lineTo(-0.006, 0); sh.closePath();
        const g = new T.ExtrudeGeometry(sh, { depth: w, bevelEnabled: false }); g.rotateY(Math.PI / 2); g.translate(-w / 2, 0, 0);
        for (let k = 0; k < nF; k++) { const yF = y0 + k * per + 0.0065; if (yF > H - m - 0.006) break; const fr = new T.Mesh(g, alu); fr.position.set(cx, yF, zv); raiz.add(fr); }
        [-1, 1].forEach((sz) => { F.caixa(raiz, w, 0.012, 0.012, cx, m + 0.006, zv + sz * 0.008); F.caixa(raiz, w, 0.012, 0.012, cx, H - m - 0.006, zv + sz * 0.008); });   /* baguetes */
      } else {
        F.vidro(raiz, w - 0.004, hi - 0.004, cx, yc, zv);
        [-1, 1].forEach((sz) => { const zb = zv + sz * 0.0075; F.caixa(raiz, w, 0.015, 0.012, cx, H - m - 0.0075, zb); F.caixa(raiz, w, 0.015, 0.012, cx, m + 0.0075, zb); F.caixa(raiz, 0.015, hi, 0.012, cx - w / 2 + 0.0075, yc, zb); F.caixa(raiz, 0.015, hi, 0.012, cx + w / 2 - 0.0075, yc, zb); });
      }
      if (p.papel) F.caixa(raiz, w - 0.03, hi - 0.03, 0.0008, cx, yc, zv + 0.004, papel);   /* papel colado do lado de dentro */
    });
    engine._group.add(raiz); raiz.userData.abertura331 = { kind: 'janela', id: el.id };
    F0.registrarPick(engine, el, raiz, W, H, baseY, pos);
    return raiz;
  }

  function instalarMotor() {
    const E = window.Engine3D; if (!E || !E.prototype || !E.prototype._buildDoorOrWindowMesh || !JF() || !JF().fabrica) return false; if (E.prototype._jp348) return true; E.prototype._jp348 = true;
    const b0 = E.prototype._buildDoorOrWindowMesh;
    E.prototype._buildDoorOrWindowMesh = function (el, kind, mapData) {
      if (kind !== 'janela' || !el || el.tipo !== 'madeira_3relevos' || !cfgDe(el) || !mapData) return b0.apply(this, arguments);
      const g = this._group, antes = g ? g.children.length : 0;
      try { construir10(this, el, mapData); } catch (e) { console.warn('[Janela 10 com partes]', e); return b0.apply(this, arguments); }
      try { this._applyGrupoOpacidadeDestaque && this._applyGrupoOpacidadeDestaque(el, antes, this.mode === 'wireframe'); } catch (e) { /* ignora */ }
    };
    return true;
  }
  /* JANELA 6: largura da parte que abre e papel por parte (dentro do construir da basculante — js/janelas-bascula-mecanismo.js lê el.basc348) */

  /* ── painel de propriedades ── */
  const cm = (v) => +(v * 100).toFixed(1);
  function html10(j) {
    const c = cfgDe(j), on = !!c, C = c || PAD(), M = on ? medidas(j, C) : null;
    let h = '<div class="map-panel-section-title" style="margin-top:6px">▥ Partes com tamanhos próprios</div>'
      + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center" title="Variação da janela: cada parte com a sua largura, vidro ou alumínio frisado, papel; contorno de madeira de 3,5 cm"><input type="checkbox" id="jp348-on" style="width:auto"' + (on ? ' checked' : '') + '><span>Usar partes com tamanhos e tipos próprios</span></label>';
    if (!on) return h;
    const op = (v, t, a) => '<option value="' + v + '"' + (a === v ? ' selected' : '') + '>' + t + '</option>';
    h += '<label class="map-panel-field" title="Contorno: a Largura e a Altura da janela são de fora a fora (as partes se ajustam). Vão: a Largura e a Altura são da parte de dentro; o contorno fica por fora."><span>As medidas da janela são</span><select id="jp348-modo">' + op('contorno', 'até o contorno (de fora a fora)', C.modo) + op('vao', 'da parte de dentro (sem o contorno)', C.modo) + '</select></label>'
      + '<label class="map-panel-field"><span>Marco (contorno e peça do meio, cm)</span><input type="number" id="jp348-marco" min="1" max="15" step="0.1" value="' + cm(C.marco) + '"></label>'
      + '<label class="map-panel-field" title="Perfil do contorno na face da frente"><span>Face da frente</span><select id="jp348-fa">' + op('dobras', 'com dobras (lado da sala)', C.faceA) + op('liso', 'liso (lado do corredor)', C.faceA) + '</select></label>'
      + '<label class="map-panel-field" title="Perfil do contorno na face de trás"><span>Face de trás</span><select id="jp348-fb">' + op('liso', 'liso (lado do corredor)', C.faceB) + op('dobras', 'com dobras (lado da sala)', C.faceB) + '</select></label>';
    C.partes.forEach((p, i) => {
      h += '<div style="border:1px solid var(--border,#3a414b);border-radius:8px;padding:4px 6px;margin:4px 0"><b style="font-size:12px">Parte ' + (i + 1) + '</b> <span style="opacity:.6;font-size:11px">(no desenho: ' + cm(M.larg[i]) + ' cm)</span>'
        + '<label class="map-panel-field"><span>Largura de dentro (cm)</span><input type="number" min="5" max="600" step="0.1" data-jp="larg" data-i="' + i + '" value="' + cm(p.larg) + '"></label>'
        + '<label class="map-panel-field"><span>Tipo</span><select data-jp="tipo" data-i="' + i + '">' + op('vidro', 'vidro', p.tipo) + op('frisado', 'alumínio frisado', p.tipo) + '</select></label>'
        + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" data-jp="papel" data-i="' + i + '" style="width:auto"' + (p.papel ? ' checked' : '') + '><span>Coberta com papel</span></label></div>';
    });
    h += '<div style="display:flex;gap:4px">' + (C.partes.length < 3 ? '<button type="button" class="btn secondary sm" id="jp348-mais" style="flex:1">＋ Parte</button>' : '') + (C.partes.length > 2 ? '<button type="button" class="btn secondary sm" id="jp348-menos" style="flex:1">− Parte</button>' : '') + '<button type="button" class="btn secondary sm" id="jp348-foto" style="flex:1" title="122,5 cm de vidro + 95,5 cm de alumínio frisado, 51 cm de altura de dentro, marco de 3,5 cm (58 cm de altura)">📷 Medidas da foto</button></div>';
    return h;
  }
  function html6(j) {
    const b = j.basc348 || {};
    return '<div class="map-panel-section-title" style="margin-top:6px">▥ Partes (tamanho e papel)</div>'
      + '<label class="map-panel-field" title="Largura de dentro da parte que abre; vazio = como era (52 % do vão)"><span>Parte que abre — largura (cm)</span><input type="number" id="jp348-b-larg" min="10" max="600" step="0.1" value="' + (b.abreLarg ? cm(b.abreLarg) : '') + '" placeholder="automático"></label>'
      + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" id="jp348-b-pa" style="width:auto"' + (b.papelAbre ? ' checked' : '') + '><span>Parte que abre coberta com papel</span></label>'
      + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" id="jp348-b-pf" style="width:auto"' + (b.papelFixa ? ' checked' : '') + '><span>Parte fixa coberta com papel</span></label>';
  }
  function contexto(pn) { return pn.classList.contains('v3d-abertura-props') && window.View3D ? View3D : window.MapView; }
  function salvarJ(pn, j, patch, rot) {
    const ctx = contexto(pn); Object.assign(j, patch);
    try { ctx._saveMap ? ctx._saveMap(rot || '🪟 Janela') : (window.DB && DB.saveMap(ctx._map)); } catch (e) { /* ignora */ }
    try { if (ctx === window.MapView) ctx._redrawDirty = true; else if (ctx._rebuildScene) ctx._rebuildScene(); } catch (e) { /* ignora */ }
  }
  function rodar() {
    document.querySelectorAll('.map2d-props-panel[data-panel-type="janela"]').forEach((pn) => {
      if (!pn.isConnected) return; const ctx = contexto(pn); if (!ctx || !ctx._map) return;
      const j = (ctx._map.janelas || []).find((x) => x && String(x.id) === pn.dataset.entityId); if (!j) return;
      const tipo = j.tipo === 'madeira_3relevos' ? 10 : j.tipo === 'aluminio_basculante' ? 6 : 0; let box = pn.querySelector('.jp348');
      if (!tipo) { if (box) box.remove(); return; }
      const assin = tipo + '|' + JSON.stringify(j.partes348 || null) + '|' + JSON.stringify(j.basc348 || null) + '|' + j.largura;
      if (box && box.dataset.assin === assin) return;
      const ativo = box && box.contains(document.activeElement); if (ativo) return;
      if (box) box.remove(); box = document.createElement('div'); box.className = 'map-panel-section jp348'; box.dataset.assin = assin;
      box.innerHTML = tipo === 10 ? html10(j) : html6(j);
      const ref = pn.querySelector('.jf333') || (pn.querySelector('#janela-cor') && pn.querySelector('#janela-cor').closest('label'));
      if (ref && ref.parentNode) ref.parentNode.insertBefore(box, ref.nextSibling); else pn.appendChild(box);
      box.addEventListener('pointerdown', (e) => e.stopPropagation());
      ligar(box, pn, j, tipo);
    });
  }
  function ligar(box, pn, j, tipo) {
    const num = (e) => { const v = parseFloat(String(e.value).replace(',', '.')); return Number.isFinite(v) ? v : null; };
    if (tipo === 6) {
      const b = () => Object.assign({}, j.basc348 || {});
      box.querySelector('#jp348-b-larg').addEventListener('change', (e) => { const v = num(e.target), o = b(); if (v == null) delete o.abreLarg; else o.abreLarg = Math.max(0.1, v / 100); salvarJ(pn, j, { basc348: o }, '🪟 Parte que abre'); });
      box.querySelector('#jp348-b-pa').addEventListener('change', (e) => { const o = b(); o.papelAbre = e.target.checked; salvarJ(pn, j, { basc348: o }, '🪟 Papel'); });
      box.querySelector('#jp348-b-pf').addEventListener('change', (e) => { const o = b(); o.papelFixa = e.target.checked; salvarJ(pn, j, { basc348: o }, '🪟 Papel'); });
      return;
    }
    const C = () => cfgDe(j) || PAD();
    /* em "até o contorno", mudar a largura de uma parte muda a Largura da janela (as outras partes ficam como estão) */
    const gravar = (c, rot) => { const patch = { partes348: c }; if (c.modo !== 'vao') { const n = c.partes.length; patch.largura = +(c.partes.reduce((a, p) => a + p.larg, 0) + (n + 1) * c.marco).toFixed(4); } else patch.largura = +c.partes.reduce((a, p) => a + p.larg, 0).toFixed(4); salvarJ(pn, j, patch, rot); };
    const on = box.querySelector('#jp348-on'); on.addEventListener('change', () => { if (on.checked) { const c = PAD(); salvarJ(pn, j, { partes348: c, largura: 1.225 + 0.955 + 3 * 0.035, altura: 0.58 }, '🪟 Janela com partes'); } else { const o = Object.assign({}, j); delete o.partes348; salvarJ(pn, j, { partes348: undefined }, '🪟 Janela sem partes'); delete j.partes348; } rodarDepois(); });
    if (!cfgDe(j)) return;
    const sel = (id, f) => { const e = box.querySelector(id); if (e) e.addEventListener('change', () => f(e)); };
    sel('#jp348-modo', (e) => { const c = C(), M = medidas(j, c); c.modo = e.value; const patch = { partes348: c }; if (c.modo === 'vao') { patch.largura = +M.wi.toFixed(4); patch.altura = +M.hi.toFixed(4); } else { patch.largura = +M.W.toFixed(4); patch.altura = +M.H.toFixed(4); } salvarJ(pn, j, patch, '🪟 Medidas da janela'); rodarDepois(); });
    sel('#jp348-marco', (e) => { const v = num(e); if (v == null) return; const c = C(); c.marco = Math.max(0.01, Math.min(0.15, v / 100)); gravar(c, '🪟 Marco'); });
    sel('#jp348-fa', (e) => { const c = C(); c.faceA = e.value; gravar(c, '🪟 Contorno'); });
    sel('#jp348-fb', (e) => { const c = C(); c.faceB = e.value; gravar(c, '🪟 Contorno'); });
    box.querySelectorAll('[data-jp]').forEach((e) => e.addEventListener('change', () => {
      const c = C(), p = c.partes[+e.dataset.i]; if (!p) return; const k = e.dataset.jp;
      if (k === 'larg') { const v = num(e); if (v == null) return; p.larg = Math.max(0.05, v / 100); } else if (k === 'tipo') p.tipo = e.value; else p.papel = e.checked;
      gravar(c, '🪟 Parte ' + (+e.dataset.i + 1));
    }));
    const bt = (id, f) => { const e = box.querySelector(id); if (e) e.addEventListener('click', () => { f(); rodarDepois(); }); };
    bt('#jp348-mais', () => { const c = C(); c.partes.push({ larg: 0.6, tipo: 'vidro', papel: false }); gravar(c, '🪟 Mais uma parte'); });
    bt('#jp348-menos', () => { const c = C(); c.partes.pop(); gravar(c, '🪟 Uma parte a menos'); });
    bt('#jp348-foto', () => { const c = PAD(); c.modo = C().modo; salvarJ(pn, j, { partes348: c, largura: c.modo === 'vao' ? 2.18 : 2.285, altura: c.modo === 'vao' ? 0.51 : 0.58 }, '🪟 Medidas de referência'); });
  }
  const rodarDepois = () => setTimeout(rodar, 50);
  setInterval(() => { try { rodar(); } catch (e) { /* ignora */ } }, 600);
  (function reg(n) { if (window.AoPainel332) AoPainel332(rodar); else if (n < 80) setTimeout(() => reg(n + 1), 250); })(0);
  let k = 0; const iv = setInterval(() => { if (instalarMotor() || ++k > 200) clearInterval(iv); }, 300);
  window.JanelasPartes348 = { cfgDe, medidas, construir10, PAD };
})();
