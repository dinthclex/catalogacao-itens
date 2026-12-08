/* js/core/LabelManager.js — [161ª rodada, 05/10/2026] Etiquetas autoadesivas no 3D (window.LabelManager).
 *
 * Pedido (prompt 14): "colar Etiquetas (códigos de barras, identificadores de patrimônio ou avisos técnicos) sobre qualquer superfície do cenário
 * (Paredes, Racks, PCs, Eletrocalhas) [...] Abordagem A (Textura Projetada): THREE.DecalGeometry projeta a imagem da etiqueta sobre a malha de
 * destino pelo clique do Raycaster — parece colada, acompanha as dobras sem relevo. Abordagem B (Texto de Debug): THREE.CSS2DRenderer, etiquetas
 * flutuantes de texto HTML presas à coordenada 3D, visíveis só com isDebugMode [...] salvar as coordenadas espaciais das etiquetas [...] ao
 * remover, geometry.dispose() e material.dispose()".
 *
 * COMO FOI FEITO (o three.global.js do app não traz os addons DecalGeometry/CSS2DRenderer — mesmo método, código próprio):
 *   A) DECALQUE: uma "caixa projetora" (largura × altura × 10 cm de profundidade) é posicionada no ponto do clique, com o eixo Z ao longo da
 *      normal da face atingida. Cada triângulo das malhas do objeto de destino é levado para o espaço da caixa e RECORTADO pelos 6 planos da caixa
 *      (Sutherland–Hodgman); os pedaços que sobram viram a geometria da etiqueta, com UV = posição dentro da caixa (x/largura + ½, y/altura + ½).
 *      Assim a etiqueta "dobra" junto com a superfície (quina de rack, curva de eletroduto). Triângulos virados para trás são descartados.
 *      Material com polygonOffset (sem "z-fighting") e depthWrite desligado. Se o destino for uma malha instanciada (pool de InstancedMesh), cai
 *      num quadrado plano na face clicada.
 *   B) TEXTO: elementos HTML num contêiner por cima do canvas, reposicionados a cada quadro pela projeção do ponto 3D (o que o CSS2DRenderer faz);
 *      só aparecem com o modo debug (InfraDebug) ligado e somem atrás da câmera.
 *   - A etiqueta guarda o ponto e a normal no referencial do OBJETO (não do mundo): se o objeto for movido/girado, ela vai junto.
 *   - Modelos: Patrimônio (Code 128 + número de 10 dígitos, 50 × 25 mm — padrão de etiquetas patrimoniais), Aviso técnico (amarelo, 100 × 50 mm),
 *     Identificação (cabo/porta, 40 × 15 mm) e Personalizada.
 *
 * DADOS: map.etiquetas = [{ id, modo:'decal'|'texto', modelo, texto, codigo, w, h (m), rot (rad), alvo:{ tipo:'obj'|'mundo', id }, p:[x,y,z], n:[x,y,z] }]
 */
(function () {
  'use strict';
  const UI = () => window.InfraUI, IT = () => window.InfraTipos;

  // ───────────────────────── Code 128 (subconjunto B) ─────────────────────────
  // larguras de barra/espaço de cada símbolo (0–106); cada símbolo soma 11 módulos (o de parada, 13)
  const C128 = ('212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 ' +
    '221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 ' +
    '231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 ' +
    '314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 ' +
    '111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 ' +
    '114131 311141 411131 211412 211214 211232 2331112').split(' ');
  /** Módulos (1 = barra, 0 = espaço) do texto em Code 128-B, com dígito verificador (soma ponderada módulo 103). */
  function code128(txt) {
    const vals = [104]; String(txt).split('').forEach((ch) => { const c = ch.charCodeAt(0); vals.push(c >= 32 && c <= 126 ? c - 32 : 0); });
    let soma = vals[0]; for (let i = 1; i < vals.length; i++) soma += vals[i] * i;
    vals.push(soma % 103); vals.push(106);
    const mods = [];
    vals.forEach((v) => { C128[v].split('').forEach((w, i) => { for (let k = 0; k < +w; k++) mods.push(i % 2 === 0 ? 1 : 0); }); });
    return mods;
  }

  // ───────────────────────── textura da etiqueta ─────────────────────────
  const MODELOS = {
    patrimonio: { rotulo: 'Patrimônio (código de barras)', w: 0.05, h: 0.025 },
    aviso: { rotulo: 'Aviso técnico (amarelo)', w: 0.1, h: 0.05 },
    ident: { rotulo: 'Identificação (cabo/porta)', w: 0.04, h: 0.015 },
    livre: { rotulo: 'Personalizada', w: 0.08, h: 0.04 },
  };
  function canvasEtiqueta(e) {
    const px = 8000, W = Math.round(Math.min(1024, Math.max(256, e.w * px))), H = Math.round(Math.max(48, W * e.h / e.w));
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
    const r = Math.min(W, H) * 0.08; g.beginPath(); g.moveTo(r, 0); g.arcTo(W, 0, W, H, r); g.arcTo(W, H, 0, H, r); g.arcTo(0, H, 0, 0, r); g.arcTo(0, 0, W, 0, r); g.closePath(); g.clip();
    if (e.modelo === 'patrimonio') {
      const grad = g.createLinearGradient(0, 0, W, H); grad.addColorStop(0, '#e9ecef'); grad.addColorStop(0.5, '#c9ced6'); grad.addColorStop(1, '#e3e6ea'); g.fillStyle = grad; g.fillRect(0, 0, W, H);   // alumínio
      g.fillStyle = '#111'; g.font = 'bold ' + Math.round(H * 0.13) + 'px sans-serif'; g.textAlign = 'center'; g.fillText((e.texto || 'PATRIMÔNIO').toUpperCase(), W / 2, H * 0.16);
      const mods = code128(e.codigo || '0000000000'), quiet = 10, mw = Math.max(1, Math.floor((W * 0.9) / (mods.length + quiet * 2))), x0 = Math.round((W - mw * mods.length) / 2);
      g.fillStyle = '#ffffff'; g.fillRect(x0 - quiet * mw, H * 0.22, (mods.length + quiet * 2) * mw, H * 0.56);
      g.fillStyle = '#000'; mods.forEach((m, i) => { if (m) g.fillRect(x0 + i * mw, H * 0.25, mw, H * 0.48); });
      g.font = Math.round(H * 0.14) + 'px monospace'; g.fillText(e.codigo || '', W / 2, H * 0.93);
    } else if (e.modelo === 'aviso') {
      g.fillStyle = '#ffd400'; g.fillRect(0, 0, W, H); g.strokeStyle = '#111'; g.lineWidth = H * 0.06; g.strokeRect(H * 0.05, H * 0.05, W - H * 0.1, H - H * 0.1);
      g.fillStyle = '#111'; g.textAlign = 'center'; g.font = 'bold ' + Math.round(H * 0.24) + 'px sans-serif'; g.fillText('⚠ ATENÇÃO', W / 2, H * 0.36);
      linhas(g, e.texto || 'Aviso técnico', W / 2, H * 0.58, W * 0.86, Math.round(H * 0.15), 2);
    } else if (e.modelo === 'ident') {
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H); g.fillStyle = '#1a1a1a'; g.textAlign = 'center'; g.textBaseline = 'middle';
      let fs = Math.round(H * 0.6); g.font = 'bold ' + fs + 'px monospace'; while (g.measureText(e.texto || '').width > W * 0.92 && fs > 8) { fs--; g.font = 'bold ' + fs + 'px monospace'; } g.fillText(e.texto || 'ID', W / 2, H / 2);
    } else {
      g.fillStyle = e.cor || '#ffffff'; g.fillRect(0, 0, W, H); g.fillStyle = e.corTexto || '#111'; g.textAlign = 'center';
      linhas(g, e.texto || 'Etiqueta', W / 2, H * 0.38, W * 0.9, Math.round(H * 0.22), 3);
    }
    return cv;
  }
  function linhas(g, txt, x, y, larg, fs, max) {
    g.font = 'bold ' + fs + 'px sans-serif'; g.textBaseline = 'middle'; const pal = String(txt).split(/\s+/); let l = '', n = 0;
    pal.forEach((w) => { const t = l ? l + ' ' + w : w; if (g.measureText(t).width > larg && l) { if (n < max) g.fillText(l, x, y + n * fs * 1.15); n++; l = w; } else l = t; });
    if (l && n < max) g.fillText(l, x, y + n * fs * 1.15);
  }

  // ───────────────────────── recorte (decalque) ─────────────────────────
  /** Base ortonormal da caixa projetora: Z = normal, X = horizontal na superfície (girado por `rot`). */
  function baseProjetor(T, p, n, rot) {
    const Z = new T.Vector3(n[0], n[1], n[2]).normalize();
    const up = Math.abs(Z.y) > 0.92 ? new T.Vector3(0, 0, -1) : new T.Vector3(0, 1, 0);
    const X = new T.Vector3().crossVectors(up, Z).normalize(), Y = new T.Vector3().crossVectors(Z, X).normalize();
    if (rot) { X.applyAxisAngle(Z, rot); Y.applyAxisAngle(Z, rot); }
    const M = new T.Matrix4().makeBasis(X, Y, Z).setPosition(p[0], p[1], p[2]);
    return { M, Mi: M.clone().invert(), Z };
  }
  /** Recorta um polígono (lista de Vector3 no espaço do projetor) pelo plano eixo·sinal ≤ lim. */
  function recortar(poly, eixo, sinal, lim) {
    const out = [], dentro = (v) => sinal * v[eixo] <= lim;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length], ia = dentro(a), ib = dentro(b);
      if (ia) out.push(a);
      if (ia !== ib) { const t = (lim - sinal * a[eixo]) / (sinal * (b[eixo] - a[eixo])); out.push(a.clone().lerp(b, t)); }
    }
    return out;
  }
  /** Geometria do decalque sobre as malhas `alvos` (equivalente ao DecalGeometry): null se nada caiu dentro da caixa. */
  function geometriaDecalque(T, alvos, e, p, n) {
    const { M, Mi } = baseProjetor(T, p, n, e.rot || 0), hw = e.w / 2, hh = e.h / 2, hd = 0.05;
    const pos = [], uv = [], v = [new T.Vector3(), new T.Vector3(), new T.Vector3()], caixa = new T.Box3(new T.Vector3(-hw, -hh, -hd), new T.Vector3(hw, hh, hd));
    const caixaMundo = caixa.clone().applyMatrix4(M);
    alvos.forEach((m) => {
      if (!m.geometry || !m.geometry.attributes || !m.geometry.attributes.position || m.isInstancedMesh) return;
      m.updateMatrixWorld(true);
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      if (!m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld).intersectsBox(caixaMundo)) return;
      const A = m.geometry.attributes.position, I = m.geometry.index, mat = new T.Matrix4().multiplyMatrices(Mi, m.matrixWorld), nTri = I ? I.count / 3 : A.count / 3;
      for (let t = 0; t < nTri; t++) {
        for (let k = 0; k < 3; k++) { const idx = I ? I.getX(t * 3 + k) : t * 3 + k; v[k].fromBufferAttribute(A, idx).applyMatrix4(mat); }
        // rejeição rápida: triângulo inteiro de um lado de algum plano da caixa
        if ((v[0].x > hw && v[1].x > hw && v[2].x > hw) || (v[0].x < -hw && v[1].x < -hw && v[2].x < -hw) || (v[0].y > hh && v[1].y > hh && v[2].y > hh) || (v[0].y < -hh && v[1].y < -hh && v[2].y < -hh) || (v[0].z > hd && v[1].z > hd && v[2].z > hd) || (v[0].z < -hd && v[1].z < -hd && v[2].z < -hd)) continue;
        // face virada para trás (em relação à direção de projeção) não recebe a etiqueta
        const nz = new T.Vector3().subVectors(v[1], v[0]).cross(new T.Vector3().subVectors(v[2], v[0])).normalize().z;
        if (Math.abs(nz) < 0.15) continue;
        let poly = (nz > 0 ? [v[0], v[1], v[2]] : [v[0], v[2], v[1]]).map((x) => x.clone());   // malhas DoubleSide: aceita as duas faces
        poly = recortar(poly, 'x', 1, hw); poly = recortar(poly, 'x', -1, hw); poly = recortar(poly, 'y', 1, hh); poly = recortar(poly, 'y', -1, hh); poly = recortar(poly, 'z', 1, hd); poly = recortar(poly, 'z', -1, hd);
        for (let i = 1; i + 1 < poly.length; i++) [poly[0], poly[i], poly[i + 1]].forEach((q) => { pos.push(q.x, q.y, q.z); uv.push(q.x / e.w + 0.5, q.y / e.h + 0.5); });
      }
    });
    if (!pos.length) return null;
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.applyMatrix4(new T.Matrix4().makeTranslation(0, 0, 0.0012).premultiply(M));   // 1,2 mm para fora da superfície + polygonOffset
    g.computeVertexNormals(); return g;
  }
  /** Fallback: quadrado plano na face clicada. */
  function geometriaPlana(T, e, p, n) { const { M } = baseProjetor(T, p, n, e.rot || 0); const g = new T.PlaneGeometry(e.w, e.h); g.applyMatrix4(new T.Matrix4().makeTranslation(0, 0, 0.0015).premultiply(M)); return g; }

  // ───────────────────────── referencial do objeto (a etiqueta acompanha o objeto) ─────────────────────────
  function quadroObjeto(o, map) { const alt = (map && map.alturaPiso) || 2.8, a = window.objAnguloToRotY ? objAnguloToRotY(o.angulo) : -(o.angulo || 0); return { x: +o.x || 0, y: (o.piso || 0) * alt + (+o.elevacao || 0), z: +o.y || 0, c: Math.cos(a), s: Math.sin(a) }; }
  function paraLocal(o, map, p, n) { const q = quadroObjeto(o, map), dx = p[0] - q.x, dz = p[2] - q.z; return { p: [dx * q.c - dz * q.s, p[1] - q.y, dx * q.s + dz * q.c], n: [n[0] * q.c - n[2] * q.s, n[1], n[0] * q.s + n[2] * q.c] }; }
  function paraMundo(o, map, p, n) { const q = quadroObjeto(o, map); return { p: [q.x + p[0] * q.c + p[2] * q.s, q.y + p[1], q.z - p[0] * q.s + p[2] * q.c], n: [n[0] * q.c + n[2] * q.s, n[1], -n[0] * q.s + n[2] * q.c] }; }

  // ───────────────────────── gerenciador ─────────────────────────
  const LabelManager = {
    MODELOS, code128, canvasEtiqueta,
    _modoColar: null,   // etiqueta-modelo esperando o clique no 3D
    lista(map) { map = map || (window.View3D && View3D._map) || (window.MapView && MapView._map); if (!map) return []; if (!Array.isArray(map.etiquetas)) map.etiquetas = []; return map.etiquetas; },
    _gravarLista(map) { const l = this.lista(map); IT().mapas().forEach((m) => { if (m.id === map.id) m.etiquetas = l; }); IT().salvar(map); },
    proximoCodigo(map) { const n = this.lista(map).filter((e) => e.modelo === 'patrimonio').map((e) => +e.codigo || 0); return String((n.length ? Math.max(...n) : 2026000000) + 1).padStart(10, '0'); },
    /** Ponto e normal no mundo de uma etiqueta salva. */
    mundoDe(e, map) { if (e.alvo && e.alvo.tipo === 'obj') { const o = (map.objects || []).find((x) => x.id === e.alvo.id); if (!o) return null; return paraMundo(o, map, e.p, e.n); } return { p: e.p, n: e.n }; },

    // ─────────── colar ───────────
    /** Liga o modo "colar": o próximo clique no 3D cola a etiqueta `modeloEtq` na superfície atingida. */
    iniciarColar(modeloEtq) {
      this._modoColar = Object.assign({ modo: 'decal', modelo: 'patrimonio', rot: 0 }, modeloEtq || {});
      const md = MODELOS[this._modoColar.modelo] || MODELOS.livre; if (!this._modoColar.w) this._modoColar.w = md.w; if (!this._modoColar.h) this._modoColar.h = md.h;
      UI().toast('🏷️ Clique na superfície onde a etiqueta será colada (Esc cancela).', 'ok', 3000);
      this._ganchoClique();
    },
    cancelarColar() { this._modoColar = null; },
    _ganchoClique() {
      const v = window.View3D, c = v && v._container; if (!c || c._lmGancho) return; c._lmGancho = true;
      const pega = (ev) => {
        if (!this._modoColar || !v._engine || !v._engine._ready) return;
        if (ev.target && ev.target.closest && ev.target.closest('button,input,select,.pc-flutuante,.hud3d,.v3d-toolbar')) return;
        ev.preventDefault(); ev.stopPropagation(); ev.stopImmediatePropagation && ev.stopImmediatePropagation();
        const r = this._raio(v, ev); const e = this._modoColar; this._modoColar = null;
        if (!r) { UI().toast('Nenhuma superfície sob a mira — tente de novo pelo painel 🏷️ Etiquetas.', 'error'); return; }
        this.colar(e, r);
      };
      c.addEventListener('pointerdown', (ev) => { if (this._modoColar) this._engolir = performance.now(); pega(ev); }, true);
      ['mousedown', 'mouseup', 'pointerup', 'click', 'dblclick'].forEach((tp) => c.addEventListener(tp, (ev) => { if (this._engolir && performance.now() - this._engolir < 600) { ev.preventDefault(); ev.stopPropagation(); if (ev.stopImmediatePropagation) ev.stopImmediatePropagation(); } }, true));
      document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && this._modoColar) { this._modoColar = null; UI().toast('Colagem cancelada.'); } }, true);
    },
    /** Raio do clique (centro da mira com o ponteiro travado; senão, a posição do mouse) → { ponto, normal, alvoId, malha }. */
    _raio(view, ev) {
      const eng = view._engine, T = eng.THREE; let ray = null;
      if (!document.pointerLockElement && ev && eng.rayFromScreenPoint && eng.renderer) { const rc = eng.renderer.domElement.getBoundingClientRect(); ray = eng.rayFromScreenPoint(((ev.clientX - rc.left) / rc.width) * 2 - 1, -((ev.clientY - rc.top) / rc.height) * 2 + 1); }
      if (!ray) ray = eng.centerRay(view._camera);
      const rc = new T.Raycaster(new T.Vector3(ray.origin.x, ray.origin.y, ray.origin.z), new T.Vector3(ray.dir.x, ray.dir.y, ray.dir.z).normalize(), 0.01, 60);
      const hits = rc.intersectObjects(eng._group.children, true).filter((h) => h.object.visible !== false && h.face && !(h.object.userData && h.object.userData.semPick) && !(h.object.material && h.object.material.transparent && h.object.material.opacity < 0.3));
      const h = hits[0]; if (!h) return null;
      const nrm = h.face.normal.clone().transformDirection(h.object.matrixWorld).normalize();
      if (nrm.dot(rc.ray.direction) > 0) nrm.negate();   // normal virada para a câmera
      const pk = h.object.userData && h.object.userData.pick;
      return { ponto: [h.point.x, h.point.y, h.point.z], normal: [nrm.x, nrm.y, nrm.z], alvoId: pk && pk.ref && pk.type === 'object' ? pk.ref.id : null, malha: h.object };
    },
    /** Cria a etiqueta (dados) e desenha. */
    colar(modeloEtq, r) {
      const v = window.View3D, map = v && v._map; if (!map) return null;
      const e = { id: 'etq_' + Math.random().toString(36).slice(2, 9), modo: modeloEtq.modo || 'decal', modelo: modeloEtq.modelo || 'patrimonio', texto: modeloEtq.texto || '', codigo: modeloEtq.codigo || '', w: +modeloEtq.w || 0.05, h: +modeloEtq.h || 0.025, rot: +modeloEtq.rot || 0, cor: modeloEtq.cor, corTexto: modeloEtq.corTexto };
      if (e.modelo === 'patrimonio' && !e.codigo) e.codigo = this.proximoCodigo(map);
      const o = r.alvoId && (map.objects || []).find((x) => x.id === r.alvoId);
      if (o) { const l = paraLocal(o, map, r.ponto, r.normal); e.alvo = { tipo: 'obj', id: o.id }; e.p = l.p; e.n = l.n; e.alvoNome = o.nome || o.tipo; }
      else { e.alvo = { tipo: 'mundo' }; e.p = r.ponto; e.n = r.normal; e.alvoNome = 'superfície'; }
      e.p = e.p.map((x) => Math.round(x * 10000) / 10000); e.n = e.n.map((x) => Math.round(x * 10000) / 10000);
      this.lista(map).push(e); this._gravarLista(map);
      this.desenhar(v._engine, map, e, r.malha);
      UI().toast('🏷️ Etiqueta colada em ' + e.alvoNome + '.');
      if (window.LabelUI && LabelUI.aberto()) LabelUI.render();
      return e;
    },
    remover(id) {
      const v = window.View3D, map = (v && v._map) || (window.MapView && MapView._map); if (!map) return;
      const l = this.lista(map), i = l.findIndex((e) => e.id === id); if (i < 0) return; l.splice(i, 1); this._gravarLista(map);
      const eng = v && v._engine; if (eng && eng._etq) { const d = eng._etq.get(id); if (d) { this._descartar(d); eng._etq.delete(id); } }
    },
    _descartar(d) { if (d.mesh) { if (d.mesh.parent) d.mesh.parent.remove(d.mesh); d.mesh.geometry.dispose(); d.mesh.material.dispose(); } if (d.tex) d.tex.dispose(); if (d.div) d.div.remove(); },
    _grupo(eng) { if (!eng._etqGrupo || eng._etqGrupo.parent !== eng.scene) { eng._etqGrupo = new eng.THREE.Group(); eng._etqGrupo.name = 'etiquetas'; eng.scene.add(eng._etqGrupo); } if (!eng._etq) eng._etq = new Map(); return eng._etqGrupo; },
    _sig(e, map) { const o = e.alvo && e.alvo.tipo === 'obj' ? (map.objects || []).find((x) => x.id === e.alvo.id) : null; return o ? [o.x, o.y, o.angulo, o.elevacao, o.piso, o.altura, o.largura].join('|') : 'mundo'; },
    /** Desenha (ou redesenha) uma etiqueta. */
    desenhar(eng, map, e, malhaClicada) {
      if (!eng || !eng._ready) return; const T = eng.THREE, g = this._grupo(eng);
      const ant = eng._etq.get(e.id); if (ant) this._descartar(ant);
      const w = this.mundoDe(e, map); if (!w) { eng._etq.delete(e.id); return; }
      const d = { sig: this._sig(e, map), e };
      if (e.modo === 'texto') {
        d.div = document.createElement('div'); d.div.className = 'etq-texto'; d.div.textContent = (e.modelo === 'patrimonio' ? '🏷️ ' + (e.codigo || '') : '') + (e.texto ? ' ' + e.texto : '');
        d.div.style.cssText = 'position:absolute;left:0;top:0;transform:translate(-50%,-100%);background:rgba(15,23,42,.88);color:#e2e8f0;border:1px solid #38bdf8;border-radius:5px;padding:2px 6px;font:11px system-ui;white-space:nowrap;pointer-events:none;z-index:30;display:none';
        const host = window.View3D && View3D._container; if (host) host.appendChild(d.div);
        d.p = w.p;
      } else {
        // alvos: as malhas do objeto (pelo pick); sem objeto, a malha clicada ou a que o raio encontrar
        let alvos = [];
        if (e.alvo && e.alvo.tipo === 'obj') alvos = (eng._pickMeshes || []).filter((m) => m.userData && m.userData.pick && m.userData.pick.ref && m.userData.pick.ref.id === e.alvo.id);
        if (!alvos.length) { if (malhaClicada) alvos = [malhaClicada]; else { const rc = new T.Raycaster(new T.Vector3(w.p[0] + w.n[0] * 0.05, w.p[1] + w.n[1] * 0.05, w.p[2] + w.n[2] * 0.05), new T.Vector3(-w.n[0], -w.n[1], -w.n[2]), 0, 0.2); const h = rc.intersectObjects(eng._group.children, true)[0]; if (h) alvos = [h.object]; } }
        d.tex = new T.CanvasTexture(canvasEtiqueta(e)); if (T.SRGBColorSpace) d.tex.colorSpace = T.SRGBColorSpace; d.tex.anisotropy = 4;
        const mat = new T.MeshLambertMaterial({ map: d.tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, side: T.DoubleSide });
        const geo = geometriaDecalque(T, alvos, e, w.p, w.n) || geometriaPlana(T, e, w.p, w.n);
        d.mesh = new T.Mesh(geo, mat); d.mesh.renderOrder = 3; d.mesh.userData.semPick = true; d.mesh.userData.skip2D = true; d.mesh.raycast = () => {};
        d.mesh.userData.etiquetaId = e.id; g.add(d.mesh);
      }
      eng._etq.set(e.id, d);
    },
    /** Desenha todas as etiquetas do mapa (ao abrir o 3D). */
    desenharTodas(eng, map) { this._grupo(eng); (eng._etq || new Map()).forEach((d) => this._descartar(d)); eng._etq = new Map(); this.lista(map).forEach((e) => this.desenhar(eng, map, e)); eng._etqMapa = map.id; },
    /** Passo (~2×/s): primeira montagem e redesenho das que tiveram o objeto movido/girado ou refeito. */
    passo() {
      const v = window.View3D, eng = v && v._engine, map = v && v._map; if (!eng || !eng._ready || !map || !v._running) return;
      if (eng._etqMapa !== map.id) { this.desenharTodas(eng, map); return; }
      const l = this.lista(map);
      l.forEach((e) => {
        const d = eng._etq.get(e.id);
        const malhaSumiu = d && d.mesh && e.alvo && e.alvo.tipo === 'obj' && !(eng._pickMeshes || []).some((m) => m.userData && m.userData.pick && m.userData.pick.ref && m.userData.pick.ref.id === e.alvo.id && m.parent);
        if (!d || d.sig !== this._sig(e, map) || (malhaSumiu && !d._esperando)) { if (malhaSumiu && d) { d._esperando = true; return; } this.desenhar(eng, map, e); }
        else if (d._esperando && !malhaSumiu) this.desenhar(eng, map, e);
      });
      eng._etq.forEach((d, id) => { if (!l.some((e) => e.id === id)) { this._descartar(d); eng._etq.delete(id); } });
    },
    /** Por quadro: posiciona as etiquetas de texto (modo debug). */
    quadro(view, eng) {
      if (!eng._etq || !eng._etq.size) return; const dbg = IT().debug(), cam = eng.camera3, T = eng.THREE; if (!cam) return;
      const cv = eng.renderer && eng.renderer.domElement, host = view._container; if (!cv || !host) return;
      const rc = ((window.View3D && View3D._caixaImagem3D329 && View3D._caixaImagem3D329(cv)) || cv.getBoundingClientRect()), rh = host.getBoundingClientRect(), v3 =   /* [329ª] caixa real da imagem */ this._v3 || (this._v3 = new T.Vector3());
      eng._etq.forEach((d) => {
        if (!d.div) return; if (!dbg) { if (d.div.style.display !== 'none') d.div.style.display = 'none'; return; }
        v3.set(d.p[0], d.p[1], d.p[2]).project(cam);
        if (v3.z > 1 || v3.z < -1 || Math.abs(v3.x) > 1.1 || Math.abs(v3.y) > 1.1) { d.div.style.display = 'none'; return; }
        d.div.style.display = 'block';
        d.div.style.left = (rc.left - rh.left + (v3.x + 1) / 2 * rc.width) + 'px'; d.div.style.top = (rc.top - rh.top + (1 - v3.y) / 2 * rc.height) + 'px';
      });
    },
  };
  window.LabelManager = LabelManager;
  if (window.TimeManager) TimeManager.on('onTick', () => { try { LabelManager.passo(); } catch (e) { console.warn('[Etiquetas]', e); } });
  if (window.EnvironmentTimeSystem) EnvironmentTimeSystem.porQuadro.push((dt, view, eng) => LabelManager.quadro(view, eng));

  // ───────────────────────── painel "🏷️ Etiquetas" ─────────────────────────
  const LabelUI = {
    _modelo: { modelo: 'patrimonio', modo: 'decal', texto: 'PATRIMÔNIO', codigo: '' },
    aberto() { return !!document.getElementById('etq-painel'); },
    abrir() { this._p = UI().painel('etq-painel', '🏷️ Etiquetas autoadesivas', { largura: 420 }); this.render(); },
    render() {
      const p = this._p; if (!p || !this.aberto()) return; const esc = UI().esc, m = this._modelo, map = (window.View3D && View3D._map) || (window.MapView && MapView._map), l = LabelManager.lista(map);
      const md = MODELOS[m.modelo] || MODELOS.livre;
      p.corpo.innerHTML = `<div class="pcb-sec">Nova etiqueta</div>
        <label class="pcb-slot"><span>Modelo</span><select id="etq-mod">${Object.keys(MODELOS).map((k) => `<option value="${k}"${k === m.modelo ? ' selected' : ''}>${MODELOS[k].rotulo}</option>`).join('')}</select><i></i></label>
        <label class="pcb-slot" title="Decalque: textura projetada, colada na superfície. Texto: rótulo HTML flutuante, visível só no modo debug."><span>Tipo</span><select id="etq-modo"><option value="decal"${m.modo === 'decal' ? ' selected' : ''}>A — Decalque (colada na superfície)</option><option value="texto"${m.modo === 'texto' ? ' selected' : ''}>B — Texto flutuante (só no debug)</option></select><i></i></label>
        <label class="pcb-slot"><span>${m.modelo === 'patrimonio' ? 'Título' : 'Texto'}</span><input id="etq-txt" value="${esc(m.texto || '')}" maxlength="60"><i></i></label>
        ${m.modelo === 'patrimonio' ? `<label class="pcb-slot" title="10 dígitos; vazio = próximo número livre"><span>Nº patrimônio</span><input id="etq-cod" value="${esc(m.codigo || '')}" placeholder="${LabelManager.proximoCodigo(map)}" maxlength="20"><i></i></label>` : ''}
        <label class="pcb-slot"><span>Tamanho (mm)</span><span style="display:flex;gap:4px"><input id="etq-w" type="number" min="10" max="400" value="${Math.round((m.w || md.w) * 1000)}"><input id="etq-h" type="number" min="8" max="300" value="${Math.round((m.h || md.h) * 1000)}"></span><i></i></label>
        <canvas id="etq-prev" height="70" style="background:#556"></canvas>
        <div class="infra-lin"><button type="button" class="btn sm" id="etq-colar">🏷️ Colar no 3D (clique na superfície)</button><label><input type="checkbox" id="etq-dbg" ${IT().debug() ? 'checked' : ''}> Modo debug (mostra as de texto)</label></div>
        <div class="pcb-sec">Etiquetas neste mapa (${l.length})</div>
        ${l.length ? '<table>' + l.map((e) => `<tr><td>${e.modo === 'texto' ? '💬' : '🏷️'} ${esc(MODELOS[e.modelo] ? MODELOS[e.modelo].rotulo.split(' (')[0] : e.modelo)}</td><td>${esc(e.codigo || e.texto || '')}</td><td>${esc(e.alvoNome || '')}</td><td><button type="button" class="btn sm secondary" data-etq-rm="${e.id}">Remover</button></td></tr>`).join('') + '</table>' : '<div class="pcb-msg" style="color:var(--text-dim)">Nenhuma ainda.</div>'}`;
      const q = (s) => p.corpo.querySelector(s);
      const prev = () => { const cvp = q('#etq-prev'), e = Object.assign({}, this._modelo, { w: (+q('#etq-w').value || 50) / 1000, h: (+q('#etq-h').value || 25) / 1000, codigo: this._modelo.codigo || LabelManager.proximoCodigo(map) }), c = canvasEtiqueta(e), g = cvp.getContext('2d'); cvp.width = cvp.clientWidth || 380; cvp.height = 70; const k = Math.min((cvp.width - 10) / c.width, 60 / c.height); g.drawImage(c, (cvp.width - c.width * k) / 2, 5, c.width * k, c.height * k); };
      q('#etq-mod').onchange = (e) => { this._modelo = { modelo: e.target.value, modo: this._modelo.modo, texto: e.target.value === 'patrimonio' ? 'PATRIMÔNIO' : e.target.value === 'aviso' ? 'Não desligar — equipamento crítico' : e.target.value === 'ident' ? 'SW01-P24' : 'Etiqueta' }; this.render(); };
      q('#etq-modo').onchange = (e) => { this._modelo.modo = e.target.value; };
      q('#etq-txt').oninput = (e) => { this._modelo.texto = e.target.value; prev(); };
      if (q('#etq-cod')) q('#etq-cod').oninput = (e) => { this._modelo.codigo = e.target.value.replace(/[^\x20-\x7e]/g, ''); prev(); };
      ['#etq-w', '#etq-h'].forEach((s) => { q(s).onchange = () => { this._modelo.w = (+q('#etq-w').value || 50) / 1000; this._modelo.h = (+q('#etq-h').value || 25) / 1000; prev(); }; });
      q('#etq-colar').onclick = () => { if (!(window.View3D && View3D._engine && View3D._running)) { UI().toast('Abra o "Ver em 3D" para colar a etiqueta.', 'error'); return; } LabelManager.iniciarColar(Object.assign({}, this._modelo, { w: (+q('#etq-w').value || 50) / 1000, h: (+q('#etq-h').value || 25) / 1000 })); };
      q('#etq-dbg').onchange = () => { if (window.InfraDebug) InfraDebug.alternar(); };
      p.corpo.querySelectorAll('[data-etq-rm]').forEach((b) => { b.onclick = () => { LabelManager.remover(b.getAttribute('data-etq-rm')); this.render(); }; });
      setTimeout(prev, 0);
    },
  };
  window.LabelUI = LabelUI;
  document.addEventListener('click', (e) => { const b = e.target && e.target.closest && e.target.closest('#v3d-etiquetas'); if (b) { e.stopPropagation(); LabelUI.abrir(); } }, true);
})();
