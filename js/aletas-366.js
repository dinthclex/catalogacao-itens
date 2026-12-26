/* js/aletas-366.js — [366ª, lote 6] ALETAS DE VENEZIANA COM DOBRAS (PERFIS) + JANELA NOVA DAS FOTOS (window.Aletas366)
 *
 * Pedido: "Nova Janela com veneziana: as aletas têm uma dobra na frente e uma dobra atrás, conforme as fotos; pesquise os tipos de aletas;
 * todas as janelas com veneziana ganham as opções de aletas; controles de inclinação, espaçamento vertical e inclinações/dimensões das dobras."
 *
 * TIPOS DE ALETA (nota de pesquisa 242 — catálogos de esquadrias de alumínio, venezianas industriais e brises; PBQP-H FAD 012):
 *  • Reta (lâmina plana): chapa inclinada, sem dobras. A mais simples; deixa ver através quando a inclinação é pequena.
 *  • Dobrada / perfil "Z" (a das fotos): lâmina inclinada para fora com uma DOBRA NA FRENTE virada para baixo (a "pingadeira": a água
 *    escorre e pinga longe da parede, e de frente se vê só uma faixa lisa, a face da dobra) e uma DOBRA ATRÁS virada para cima (a "calha":
 *    segura a água que entra e tapa a visão de quem olha de fora — é o que torna a veneziana "indevassável").
 *  • Com pingadeira (só a dobra da frente) e com calha (só a dobra de trás).
 *  • Em V / chevron (indevassável): duas meias lâminas com a crista no meio; o ar passa fazendo um "S" e não se vê através.
 *  • Curva / aerofólio (brise): lâmina em arco, mais rígida e com menos ruído de vento.
 *  Medidas comuns em janelas residenciais de alumínio: lâmina de 4 a 8 cm, chapa de 1 a 1,5 mm, passo de 3 a 6 cm, inclinação de
 *  30° a 45°, dobras de 0,6 a 1,5 cm. Nas fotos: 6 aletas num vão de ≈ 33 cm (passo ≈ 5,5 cm), dobra da frente ≈ 1,2 cm em pé.
 *
 * COMO FUNCIONA: o perfil é uma polilinha (z, y) com espessura (a chapa) extrudada ao longo da largura; todas as aletas de uma parte da
 * janela viram UMA malha só (geometria juntada à mão), então 60 aletas dobradas custam uma chamada de desenho.
 * Configuração em el.aletas366 = { perfil, ang (°), passo (m) | n, larg, esp, dF, aF, dT, aT (°), desloc, margem }:
 *   perfil 'modelo' = as aletas originais do modelo; aF/aT = inclinação da dobra a partir da vertical (+ = para fora na da frente,
 *   + = para dentro na de trás).
 * Vale para: Janela 13 (aluminio_veneziana359), Janela veneziana azul (janela_veneziana_azul362) e a nova "Janela de alumínio com veneziana
 * de aletas dobradas" (aluminio_veneziana366, a das fotos).
 */
(function () {
  'use strict';
  const num = (v, d) => { const n = parseFloat(v); return Number.isFinite(n) ? n : d; };
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const PERFIS = [
    ['modelo', 'Do modelo (como era)'],
    ['dobrada', 'Dobrada — frente p/ baixo e trás p/ cima (perfil Z, fotos)'],
    ['reta', 'Reta (lâmina plana)'],
    ['pingadeira', 'Com pingadeira (só a dobra da frente)'],
    ['calha', 'Com calha (só a dobra de trás)'],
    ['chevron', 'Em V / chevron (indevassável)'],
    ['curva', 'Curva / aerofólio (brise)'],
  ];
  const ROT = Object.fromEntries(PERFIS);
  const TIPOS_JANELA = { aluminio_veneziana359: 1, janela_veneziana_azul362: 1, aluminio_veneziana366: 1 };
  const NOVA = {
    aluminio_veneziana366: { label: 'Alumínio — veneziana de aletas dobradas (dobra na frente e atrás), 80 × 40 cm', color: '#bfe3ff', frameColor: '#cfd0cc', material: 'fixa', preset: { largura: 0.80, altura: 0.40, alturaPeitoril: 1.80 } },
  };

  /** padrões por tipo: a nova já nasce "dobrada" (fotos); as outras ficam como eram até o usuário escolher outro perfil */
  function cfg(el, base) {
    const a = (el && el.aletas366) || {}, b = base || {}, nova = el && el.tipo === 'aluminio_veneziana366';
    const perfil = ROT[a.perfil] ? a.perfil : (nova ? 'dobrada' : 'modelo');
    return {
      perfil,
      ang: cl(num(a.ang, num(b.ang, nova ? 32 : 40)), -80, 80),
      passo: a.passo != null && a.passo !== '' ? cl(num(a.passo, 0.05), 0.01, 0.3) : null,
      n: cl(Math.round(num(a.n, num(b.n, 6))), 2, 80),
      larg: a.larg != null && a.larg !== '' ? cl(num(a.larg, 0.06), 0.01, 0.25) : (b.larg != null ? b.larg : null),
      esp: cl(num(a.esp, num(b.esp, 0.0012)), 0.0006, 0.01),
      dF: cl(num(a.dF, 0.012), 0, 0.08), aF: cl(num(a.aF, 0), -80, 80),
      dT: cl(num(a.dT, 0.010), 0, 0.08), aT: cl(num(a.aT, 0), -80, 80),
      desloc: cl(num(a.desloc, num(b.desloc, 0)), -0.1, 0.1),
      margem: cl(num(a.margem, num(b.margem, 0)), 0, 0.2),
    };
  }
  const ativo = (el) => !!el && TIPOS_JANELA[el.tipo] && cfg(el).perfil !== 'modelo';

  /** polilinha do perfil em (u = profundidade, + = para dentro; v = altura), centrada na lâmina */
  function perfil(C, L) {
    const a = C.ang * Math.PI / 180, cz = Math.cos(a) * L / 2, cy = Math.sin(a) * L / 2;
    const fr = [-cz, -cy], tr = [cz, cy];   /* frente (fora) mais baixa: a água escorre para fora */
    const dobraF = (p) => { const k = C.aF * Math.PI / 180; return [p[0] - Math.sin(k) * C.dF, p[1] - Math.cos(k) * C.dF]; };
    const dobraT = (p) => { const k = C.aT * Math.PI / 180; return [p[0] + Math.sin(k) * C.dT, p[1] + Math.cos(k) * C.dT]; };
    switch (C.perfil) {
      case 'reta': return [fr, tr];
      case 'pingadeira': return C.dF > 0 ? [dobraF(fr), fr, tr] : [fr, tr];
      case 'calha': return C.dT > 0 ? [fr, tr, dobraT(tr)] : [fr, tr];
      case 'chevron': { const h = Math.abs(cy) * 0.9 + L * 0.12; return [[-cz, -cy * 0.2], [0, h * 0.5], [cz, -cy * 0.2]]; }
      case 'curva': { const pts = [], s = L * 0.12; for (let i = 0; i <= 10; i++) { const t = i / 10 * 2 - 1; pts.push([t * cz, t * cy + s * (1 - t * t)]); } return pts; }
      default: { const p = [fr, tr]; if (C.dF > 0) p.unshift(dobraF(fr)); if (C.dT > 0) p.push(dobraT(tr)); return p; }   /* dobrada */
    }
  }
  /** contorno fechado de uma polilinha com espessura e (meia-espessura para cada lado, cantos em meia-esquadria limitada) */
  function contorno(T, pts, e) {
    const n = pts.length, h = e / 2, esq = [], dir = [];
    const nor = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l]; };
    for (let i = 0; i < n; i++) {
      const n0 = i > 0 ? nor(pts[i - 1], pts[i]) : null, n1 = i < n - 1 ? nor(pts[i], pts[i + 1]) : null;
      let m = n0 && n1 ? [n0[0] + n1[0], n0[1] + n1[1]] : (n0 || n1); const ml = Math.hypot(m[0], m[1]) || 1; m = [m[0] / ml, m[1] / ml];
      const cosm = n0 && n1 ? Math.max(0.35, m[0] * n1[0] + m[1] * n1[1]) : 1, k = h / cosm;
      esq.push([pts[i][0] + m[0] * k, pts[i][1] + m[1] * k]); dir.push([pts[i][0] - m[0] * k, pts[i][1] - m[1] * k]);
    }
    const s = new T.Shape(); const todos = esq.concat(dir.reverse()); s.moveTo(todos[0][0], todos[0][1]); for (let i = 1; i < todos.length; i++) s.lineTo(todos[i][0], todos[i][1]); s.closePath();
    return s;
  }
  const _cache = new Map();
  /** geometria de UMA aleta (perfil extrudado ao longo de x, centrado), em cache pela forma */
  function geoAleta(T, C, L, w, sinalFora) {
    const chave = [C.perfil, C.ang, L, w, C.esp, C.dF, C.aF, C.dT, C.aT, sinalFora].map((v) => (typeof v === 'number' ? v.toFixed(5) : v)).join('|');
    if (_cache.has(chave)) return _cache.get(chave);
    const g0 = new T.ExtrudeGeometry(contorno(T, perfil(C, L), C.esp), { depth: w, bevelEnabled: false, curveSegments: 4 });
    const g = g0.index ? g0.toNonIndexed() : g0; if (g !== g0) g0.dispose();
    const p = g.attributes.position.array, nr = g.attributes.normal.array;
    /* (u, v, depth) → (x, y, z): y = v, z = −u·sinal (u + = para dentro; sinal −1 = o "fora" é −z, como na Janela 13), x = ±(depth − w/2):
       as duas trocas são rotações de 90° em y (determinante +1), então as faces não se invertem */
    for (let i = 0; i < p.length; i += 3) {
      const u = p[i], v = p[i + 1], d = p[i + 2];
      if (sinalFora > 0) { p[i] = d - w / 2; p[i + 1] = v; p[i + 2] = -u; const nu = nr[i], nd = nr[i + 2]; nr[i] = nd; nr[i + 2] = -nu; }
      else { p[i] = w / 2 - d; p[i + 1] = v; p[i + 2] = u; const nu = nr[i], nd = nr[i + 2]; nr[i] = -nd; nr[i + 2] = nu; }
    }
    g.attributes.position.needsUpdate = true; g.computeBoundingBox(); g.computeBoundingSphere();
    if (_cache.size > 60) { const k0 = _cache.keys().next().value; _cache.delete(k0); }
    _cache.set(chave, g); return g;
  }
  /** junta n cópias (y0 + passo·(i+0.5), z0) numa geometria só */
  function juntar(T, g, ys, z0) {
    const p = g.attributes.position.array, nr = g.attributes.normal.array, uv = g.attributes.uv && g.attributes.uv.array, k = p.length;
    const P = new Float32Array(k * ys.length), N = new Float32Array(k * ys.length), U = uv ? new Float32Array(uv.length * ys.length) : null;
    ys.forEach((y, j) => { const o = j * k; for (let i = 0; i < k; i += 3) { P[o + i] = p[i]; P[o + i + 1] = p[i + 1] + y; P[o + i + 2] = p[i + 2] + z0; } N.set(nr, o); if (U) U.set(uv, j * uv.length); });
    const out = new T.BufferGeometry(); out.setAttribute('position', new T.BufferAttribute(P, 3)); out.setAttribute('normal', new T.BufferAttribute(N, 3)); if (U) out.setAttribute('uv', new T.BufferAttribute(U, 2));
    out.computeBoundingBox(); out.computeBoundingSphere(); return out;
  }
  /**
   * Monta as aletas de um vão: pai (grupo), w = largura da aleta, hl = altura útil, yBase = y de baixo do vão, zc = centro em z.
   * base = padrões do modelo (n, ang, larg, esp...). sinalFora: −1 (o "fora" é −z) ou +1. Devolve { malha, n, passo, larg }.
   */
  function montar(T, pai, el, mat, o) {
    const C = cfg(el, o.base); if (C.perfil === 'modelo') C.perfil = 'dobrada';
    const hl = Math.max(0.02, o.hl - 2 * C.margem), n = C.passo ? Math.max(1, Math.floor(hl / C.passo + 1e-6)) : C.n, passo = C.passo || hl / n;
    const larg = C.larg != null ? C.larg : Math.min(o.prof != null ? o.prof : 0.06, passo * 1.45);
    const ys = []; const y0 = o.yBase + C.margem + (hl - n * passo) / 2; for (let i = 0; i < n; i++) ys.push(y0 + passo * (i + 0.5));
    const sinal = o.sinalFora || -1, g = juntar(T, geoAleta(T, C, larg, o.w, sinal), ys, (o.zc || 0) + C.desloc * -sinal);
    const m = new T.Mesh(g, mat); m.name = 'aletas366'; m.userData.aletas366 = { n, passo, larg, perfil: C.perfil }; pai.add(m);
    return { malha: m, n, passo, larg };
  }

  /* ═════════════ a janela nova (fotos): contorno de fora, contorno de dentro em degrau, 6 aletas dobradas ═════════════ */
  function construirNova(engine, el, mapData) {
    const JF = window.JanelasFolhas333, T = engine.THREE, wf = engine.mode === 'wireframe';
    const { pos, baseY, esp, rotY } = JF.posBase(engine, el, mapData, 1);
    const tp = NOVA[el.tipo], W = Math.max(0.2, +el.largura || tp.preset.largura), H = Math.max(0.15, +el.altura || tp.preset.altura);
    const cor = JF.corEsquadria(el), mat = JF.materialDe(T, wf, cor, 'aluminio');
    const matE = wf ? mat : new T.MeshStandardMaterial({ color: new T.Color(cor).multiplyScalar(0.84), roughness: 0.5, metalness: 0.45 });
    const matA = wf ? mat : new T.MeshStandardMaterial({ color: new T.Color(cor).multiplyScalar(1.02), roughness: 0.42, metalness: 0.35, side: T.DoubleSide });
    const raiz = new T.Group(); raiz.position.set(pos.x, baseY, pos.y); raiz.rotation.y = rotY;
    const F = JF.fabrica(engine, T, mat), d0 = Math.min(esp, 0.06), zF = d0 / 2;
    const anel = (w, h, b, d, zFrente, m) => F.anel(raiz, w, h, d, b, 0, H / 2, zFrente - d / 2, m);
    const b1 = 0.022, b2 = 0.012, b3 = 0.008;                       /* contorno de fora, degrau, trilho onde as aletas encaixam */
    anel(W, H, b1, d0, zF);
    const w2 = W - 2 * b1, h2 = H - 2 * b1; anel(w2, h2, b2, d0 - 0.008, zF - 0.004, matE);
    const w3 = w2 - 2 * b2, h3 = h2 - 2 * b2; anel(w3, h3, b3, d0 - 0.02, zF - 0.012, mat);
    const wl = w3 - 2 * b3, hl = h3 - 2 * b3;
    montar(T, raiz, el, matA, { w: wl + 0.002, hl, yBase: H / 2 - hl / 2, zc: 0, prof: Math.min(d0 * 0.9, 0.07), sinalFora: -1, base: { n: 6, ang: 32 } });
    if (el.grade) { try { JF.grade(engine, el, raiz, W, H, esp, [], 0); } catch (e) { /* ignora */ } }
    engine._group.add(raiz); raiz.userData.abertura331 = { kind: 'janela', id: el.id };
    JF.registrarPick(engine, el, raiz, W, H, baseY, pos);
    try { JF.desviarEntreFaces && JF.desviarEntreFaces(engine, el, mapData, [raiz]); } catch (e) { /* ignora */ }
    return raiz;
  }

  /* ═════════════ painel (todas as janelas com veneziana) ═════════════ */
  function copias(id) { const out = []; [window.MapView && MapView._map, window.View3D && View3D._map, window.View3D && View3D._engine && View3D._engine.mapData].forEach((m) => { const x = m && (m.janelas || []).find((q) => q && q.id === id); if (x && !out.includes(x)) out.push(x); }); return out; }
  function reconstruir(j) { try { const E = window.View3D && View3D._engine, je = E && ((E.mapData && E.mapData.janelas) || []).find((q) => q.id === j.id); if (je && E.rebuildAberturaIncremental) E.rebuildAberturaIncremental('janela', je, [je.parentWallId]); } catch (e) { /* ignora */ } }
  function base359(j) { try { const A = window.Janelas359 && Janelas359.cfgAletas(j); return A ? { n: A.n, ang: A.ang, larg: A.larg, esp: A.esp, desloc: A.desloc, margem: A.margem } : {}; } catch (e) { return {}; } }
  function painel() {
    document.querySelectorAll('.map2d-props-panel[data-panel-type="janela"]').forEach((pn) => {
      if (!pn.isConnected) return; const ctx = pn.classList.contains('v3d-abertura-props') && window.View3D ? View3D : window.MapView; if (!ctx || !ctx._map) return;
      const j = (ctx._map.janelas || []).find((x) => x && String(x.id) === pn.dataset.entityId); let box = pn.querySelector('.al366');
      if (!j || !TIPOS_JANELA[j.tipo]) { if (box) box.remove(); return; }
      const assin = JSON.stringify([j.id, j.tipo, j.aletas366 || {}]); if (box && box.dataset.assin === assin) return; if (box && box.contains(document.activeElement)) return; if (box) box.remove();
      const C = cfg(j, j.tipo === 'aluminio_veneziana359' ? base359(j) : {}), on = C.perfil !== 'modelo', cm = (v) => +(v * 100).toFixed(2);
      const op = (v, t) => '<option value="' + v + '"' + (C.perfil === v ? ' selected' : '') + '>' + t + '</option>';
      const campo = (r, k, v, a, t) => '<label class="map-panel-field"' + (t ? ' title="' + t + '"' : '') + '><span>' + r + '</span><input type="number" data-al366="' + k + '" value="' + v + '"' + a + '></label>';
      const temF = /dobrada|pingadeira/.test(C.perfil), temT = /dobrada|calha/.test(C.perfil);
      box = document.createElement('div'); box.className = 'map-panel-section al366'; box.dataset.assin = assin;
      box.innerHTML = '<div class="map-panel-section-title">🎚 Perfil das aletas (dobras)</div>'
        + '<label class="map-panel-field" title="Tipos de aleta: reta, dobrada em Z (fotos), com pingadeira, com calha, em V (indevassável), curva (brise)"><span>Perfil</span><select data-al366="perfil">'
        + PERFIS.filter((p) => p[0] !== 'modelo' || j.tipo !== 'aluminio_veneziana366').map((p) => op(p[0], p[1])).join('') + '</select></label>'
        + (on ? (campo('Inclinação da aleta (°)', 'ang', C.ang, ' min="-80" max="80" step="1"', '0° = deitada; + = a frente (lado de fora) mais baixa')
          + campo('Espaçamento vertical (cm)', 'passo', C.passo ? cm(C.passo) : '', ' min="1" max="30" step="0.1" placeholder="auto (pela quantidade)"', 'Distância de uma aleta à outra (passo). Vazio = usa a quantidade')
          + (C.passo ? '' : campo('Quantidade de aletas', 'n', C.n, ' min="2" max="80" step="1"'))
          + campo('Largura da lâmina (cm)', 'larg', C.larg != null ? cm(C.larg) : '', ' min="1" max="25" step="0.1" placeholder="auto"')
          + campo('Espessura da chapa (mm)', 'esp', +(C.esp * 1000).toFixed(2), ' min="0.6" max="10" step="0.1"')
          + (temF ? campo('Dobra da frente — tamanho (cm)', 'dF', cm(C.dF), ' min="0" max="8" step="0.1"', 'A dobra de fora, virada para baixo (pingadeira)') + campo('Dobra da frente — inclinação (°)', 'aF', C.aF, ' min="-80" max="80" step="1"', '0° = em pé (vertical); + = abre para fora; − = volta para dentro') : '')
          + (temT ? campo('Dobra de trás — tamanho (cm)', 'dT', cm(C.dT), ' min="0" max="8" step="0.1"', 'A dobra de dentro, virada para cima (calha)') + campo('Dobra de trás — inclinação (°)', 'aT', C.aT, ' min="-80" max="80" step="1"', '0° = em pé (vertical); + = abre para dentro; − = volta para fora') : '')
          + campo('Deslocamento (cm, + para dentro)', 'desloc', cm(C.desloc), ' min="-10" max="10" step="0.1"')
          + campo('Margem em cima/embaixo (cm)', 'margem', cm(C.margem), ' min="0" max="20" step="0.1"')
          + '<div style="font-size:11px;opacity:.75;margin-top:2px">Aletas no 3D: ' + (C.passo ? 'passo de ' + cm(C.passo) + ' cm' : C.n + ' aletas') + '.</div>')
          : '<div style="font-size:11px;opacity:.75">Escolha um perfil para ganhar os controles de inclinação, espaçamento e dobras.</div>');
      const ref = pn.querySelector('.jan362') || pn.querySelector('.j361') || (pn.querySelector('#janela-cor') && pn.querySelector('#janela-cor').closest('label'));
      if (ref && ref.parentNode) ref.parentNode.insertBefore(box, ref.nextSibling); else pn.appendChild(box);
      box.addEventListener('pointerdown', (e) => e.stopPropagation());
      box.addEventListener('change', (e) => {
        const k = e.target.dataset.al366; if (!k) return; const a = Object.assign({}, j.aletas366 || {});
        if (k === 'perfil') { a.perfil = e.target.value; if (a.perfil !== 'modelo' && j.tipo === 'aluminio_veneziana359' && a.ang == null) Object.assign(a, { ang: C.ang, n: C.n }); }
        else {
          const raw = String(e.target.value).trim().replace(',', '.'); if (raw === '' && (k === 'passo' || k === 'larg')) a[k] = null;
          else { const v = parseFloat(raw); if (!Number.isFinite(v)) return; a[k] = /^(passo|larg|dF|dT|desloc|margem)$/.test(k) ? v / 100 : k === 'esp' ? v / 1000 : v; }
        }
        copias(j.id).concat([j]).forEach((x) => { x.aletas366 = JSON.parse(JSON.stringify(a)); });
        try { ctx._saveMap && ctx._saveMap('🎚 Aletas da veneziana'); } catch (er) { /* ignora */ } if (ctx === window.MapView) ctx._redrawDirty = true;
        reconstruir(j); queueMicrotask(painel);
      });
    });
  }

  function instalar() {
    const WT = window.WINDOW_TYPES, E = window.Engine3D, JF = window.JanelasFolhas333; if (!WT || !E || !E.prototype || !E.prototype._buildDoorOrWindowMesh || !JF || !JF.registrarPick) return false; if (E.prototype._al366) return true; E.prototype._al366 = true;
    Object.keys(NOVA).forEach((k) => { if (!WT[k]) WT[k] = NOVA[k]; });
    const b0 = E.prototype._buildDoorOrWindowMesh;
    E.prototype._buildDoorOrWindowMesh = function (el, kind, mapData) {
      if (kind !== 'janela' || !el || !NOVA[el.tipo] || !mapData || (this._moldeGeoAjustada && this._moldeGeoAjustada('janela', 1, 1, 1))) return b0.apply(this, arguments);
      const g = this._group, antes = g ? g.children.length : 0; if (this._jf333) this._jf333.delete(el.id);
      try { construirNova(this, el, mapData); } catch (e) { console.warn('[Aletas 366]', e); return b0.apply(this, arguments); }
      try { this._applyGrupoOpacidadeDestaque && this._applyGrupoOpacidadeDestaque(el, antes, this.mode === 'wireframe'); } catch (e) { /* ignora */ }
    };
    return true;
  }
  (function tentar(n) { if (!instalar() && n < 120) setTimeout(() => tentar(n + 1), 250); })(0);
  setInterval(() => { try { painel(); } catch (e) { /* ignora */ } }, 600); (function reg(n) { if (window.AoPainel332) AoPainel332(painel); else if (n < 80) setTimeout(() => reg(n + 1), 250); })(0);
  window.Aletas366 = { PERFIS, cfg, ativo, perfil, montar, geoAleta, construirNova, NOVA, painel };
})();
