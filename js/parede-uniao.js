/* =====================================================================================================================
 * js/parede-uniao.js — [326ª rodada, 03/11/2026] PAREDES: QUANDO DUAS PONTAS NO MESMO LUGAR ESTÃO UNIDAS (window.ParedeUniao326)
 *
 * Pedido verbatim: "Sobre o objeto parede, no mapa 2D, coloquei uma parede em uma camada. Em outra camada, coloquei uma outra parede nas mesmas
 * coordenadas x e z para os dois vértices, porém a altura era bem menor e, olhando pelo 3D, ficavam uma em cima da outra com um vão no meio das
 * duas. Ao copiar e colar acaba indo as duas em vez de uma só. Não une seus vértices, eles só eram correspondentes em x e z. Mesmo posicionando
 * paredes em camadas distintas, por conta de seus vértices corresponderem em x e z, estão se unindo. Não deveria ser assim. Mesmo que seja na
 * mesma camada, a janela de pergunta se deseja unir as paredes deve aparecer. Deve ser possível deixar uma parede do lado da outra com os
 * vértices correspondentes, porém sem estarem conectados. Deve ter algum jeito de desunir vértices de paredes que estão unidos."
 *
 * CAUSA: a "cadeia" de paredes (MapView._connectedWallIds — usada no clique, no arraste, na seleção e, por isso, no copiar/colar) e o fechamento
 * dos cantos (2D e 3D) ligavam QUALQUER par de pontas com o mesmo x/z, sem olhar camada, andar nem altura.
 * AGORA duas pontas no mesmo lugar só ficam unidas quando:
 *   • as duas paredes estão na MESMA camada e no MESMO andar, e as faixas de altura (base … base + altura) se encostam ou se cruzam; ou
 *   • o usuário uniu de propósito (janela "Unir os vértices?" → Unir), mesmo em camadas/alturas diferentes (w.uniao326 = { 0|1: [ids] });
 * e nunca quando o usuário escolheu "Não unir" ou "✂ Desunir" (w.separa326 = { 0|1: [ids] }) ou desconectou a ponta (w.desligada288).
 *   • Parede nova (ferramenta Parede) ou colada com uma ponta em cima do vértice de outra da mesma camada/altura: a janela "Unir os vértices?"
 *     aparece (a continuação do próprio traço, ponta com ponta da parede que acabou de ser desenhada, não pergunta).
 *   • Cabeçalho da grade do 2D (ferramenta Selecionar, parede selecionada): "✂ Desunir vértices" e "🔗 Unir vértices".
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const MV = window.MapView; if (!MV) return;
  const K = (x, y) => (+x).toFixed(4) + ',' + (+y).toFixed(4);
  const pts = (w) => [[w.x1, w.y1], [w.x2, w.y2]];
  const desl = (w, k) => !!(w && w.desligada288 && w.desligada288[k]);
  const aresta = (w, k) => (w && w.ligaAresta288 && w.ligaAresta288[k]) || null;
  const toast = (m, t) => { try { Utils.toast(m, { type: t || 'ok', duration: 3200 }); } catch (e) { /* ignora */ } };
  const nomeW = (w) => (w && (w.nome || ('Parede ' + String(w.id).slice(-4)))) || 'parede';
  const altPiso = () => (MV._map && +MV._map.alturaPiso) || 2.8;
  const lista = (w, campo, k) => { const r = w && w[campo] && w[campo][k]; return Array.isArray(r) ? r : []; };

  function faixa(w, aP) { const b = (w.piso || 0) * aP + (+w.elevacaoBase || 0); return [b, b + (+w.height || 2.6)]; }
  /** mesma camada, mesmo andar e alturas que se encostam/cruzam */
  function compativeis(a, b, aP) {
    if ((a.layerId || null) !== (b.layerId || null)) return false;
    if ((a.piso || 0) !== (b.piso || 0)) return false;
    const A = faixa(a, aP || altPiso()), B = faixa(b, aP || altPiso());
    return Math.min(A[1], B[1]) - Math.max(A[0], B[0]) > -0.005;
  }
  /* [360ª] "elas não devem se conectar expontaneamente, nem ao carregar o mapa, nem no copiar colar [...] Só deve haver união pelos vértices,
     caso se defina isso." — com map.uniaoExplicita360 (posto na 1ª abertura, guardando as uniões que já existiam como uniões gravadas), duas
     pontas no mesmo lugar só ficam unidas com a união GRAVADA (w.uniao326): Unir / continuação do traço da ferramenta Parede / retângulo. */
  const explicita = () => !!(MV._map && MV._map.uniaoExplicita360);
  const separadas = (a, ka, b, kb) => lista(a, 'separa326', ka).includes(b.id) || (kb != null && lista(b, 'separa326', kb).includes(a.id));
  const forcadas = (a, ka, b, kb) => lista(a, 'uniao326', ka).includes(b.id) || (kb != null && lista(b, 'uniao326', kb).includes(a.id));
  /** a ponta `ka` de `a` está unida à ponta `kb` de `b` (as duas no mesmo lugar)? */
  function unidas(a, ka, b, kb, aP) {
    if (!a || !b || a === b) return false;
    if (desl(a, ka) || (kb != null && desl(b, kb))) return false;
    if (separadas(a, ka, b, kb)) return false;
    return forcadas(a, ka, b, kb) || (!explicita() && compativeis(a, b, aP));
  }
  /** a ponta encosta na parede `o` (no corpo ou na ponta) e as duas podem se unir — para fechar o canto */
  function podeFecharCom(w, k, o, aP) {
    if (desl(w, k)) return false;
    const l = aresta(w, k); if (l && l.wallId === o.id) return true;
    const ko = pts(o).findIndex(([x, y]) => K(x, y) === K(...pts(w)[k]));
    if (ko >= 0) return unidas(w, k, o, ko, aP);
    if (lista(w, 'separa326', k).includes(o.id)) return false;
    return lista(w, 'uniao326', k).includes(o.id) || (!explicita() && compativeis(w, o, aP));
  }

  /* ─────────────── cadeia: substitui a da 288ª (vértices coincidentes + ligações de aresta) ─────────────── */
  MV._connectedWallIds = function (startId, _idx) {
    const walls = (this._map && this._map.walls) || [], aP = altPiso();
    let byPoint = _idx && _idx.byPoint326, byId = _idx && _idx.byId326, adj = _idx && _idx.adj326;
    if (!byPoint) {
      byPoint = new Map(); byId = new Map(walls.map((w) => [w.id, w])); adj = new Map();
      walls.forEach((w) => pts(w).forEach(([x, y], k) => { const kk = K(x, y); if (!byPoint.has(kk)) byPoint.set(kk, []); byPoint.get(kk).push({ w, k }); }));
      const liga = (a, b) => { if (!adj.has(a)) adj.set(a, new Set()); if (!adj.has(b)) adj.set(b, new Set()); adj.get(a).add(b); adj.get(b).add(a); };
      walls.forEach((w) => [0, 1].forEach((k) => { const l = aresta(w, k); if (l && byId.has(l.wallId) && !desl(w, k)) liga(w.id, l.wallId); }));
      if (_idx) { _idx.byPoint326 = byPoint; _idx.byId326 = byId; _idx.adj326 = adj; }
    }
    const vis = new Set(), st = [startId];
    while (st.length) {
      const id = st.pop(); if (vis.has(id)) continue; vis.add(id); const w = byId.get(id); if (!w) continue;
      pts(w).forEach(([x, y], k) => { (byPoint.get(K(x, y)) || []).forEach((q) => { if (!vis.has(q.w.id) && unidas(w, k, q.w, q.k, aP)) st.push(q.w.id); }); });
      (adj.get(id) || []).forEach((o) => { if (!vis.has(o)) st.push(o); });
    }
    return [...vis];
  };

  /* ─────────────── cantos (2D e 3D): a ponta só "encosta" numa parede com que pode se unir ─────────────── */
  const perto = (px, py, w, tol) => { const dx = w.x2 - w.x1, dy = w.y2 - w.y1, l2 = dx * dx + dy * dy || 1e-12, t = Math.max(0, Math.min(1, ((px - w.x1) * dx + (py - w.y1) * dy) / l2)); return Math.hypot(w.x1 + dx * t - px, w.y1 + dy * t - py) <= tol; };
  function refiltrar(walls, get, set) {
    const aP = altPiso();
    (walls || []).forEach((w) => {
      const v = get(w); if (!v || !(v[0] || v[1])) return;
      const r = v.slice();
      [0, 1].forEach((k) => {
        if (!r[k]) return; const [px, py] = pts(w)[k];
        r[k] = walls.some((o) => o !== w && perto(px, py, o, Math.max(0.01, Math.max(+w.espessura || 0.12, +o.espessura || 0.12) / 2 + 0.005)) && podeFecharCom(w, k, o, aP));
      });
      if (r[0] !== v[0] || r[1] !== v[1]) set(w, r);
    });
  }
  const pc0 = MV._wallPontasConectadas284;
  if (typeof pc0 === 'function') MV._wallPontasConectadas284 = function (walls) {
    const out = pc0.apply(this, arguments); if (!out || (walls || []).length > 4000) return out;
    if (this._pc326 && this._pc326.src === out) return this._pc326.out;
    const o2 = new Map(out); refiltrar(walls, (w) => o2.get(w), (w, r) => o2.set(w, r)); this._pc326 = { src: out, out: o2 }; return o2;
  };
  (function motor() {
    const E = window.Engine3D; if (!E || !E.prototype || !E.prototype._pontasConectadas287) { setTimeout(motor, 400); return; } if (E.prototype._pontasConectadas287._p326) return;
    const e0 = E.prototype._pontasConectadas287;
    E.prototype._pontasConectadas287 = function (walls) { const out = e0.apply(this, arguments); try { if (out && out.get && (walls || []).length <= 4000) refiltrar(walls, (w) => out.get(w.id), (w, r) => out.set(w.id, r)); } catch (e) { /* ignora */ } return out; };
    E.prototype._pontasConectadas287._p326 = true; E.prototype._pontasConectadas287._p288 = e0._p288;
  })();

  /* ─────────────── gravar a escolha (com Ctrl+Z) ─────────────── */
  const foto = (w) => ({ w, s: w.separa326 ? JSON.parse(JSON.stringify(w.separa326)) : undefined, u: w.uniao326 ? JSON.parse(JSON.stringify(w.uniao326)) : undefined, d: w.desligada288 ? w.desligada288.slice() : undefined, l: w.ligaAresta288 ? JSON.parse(JSON.stringify(w.ligaAresta288)) : undefined });
  function restaurar(L) { L.forEach((q) => { [['separa326', 's'], ['uniao326', 'u'], ['desligada288', 'd'], ['ligaAresta288', 'l']].forEach(([c, k]) => { if (q[k] === undefined) delete q.w[c]; else q.w[c] = JSON.parse(JSON.stringify(q[k])); }); }); }
  function comHistorico(M, paredes, rotulo, fazer) {
    const antes = paredes.map(foto); fazer(); const depois = paredes.map(foto);
    const aplicar = (L) => { restaurar(L); M._pc326 = null; M._pc284 = null; M._redrawDirty = true; try { M._saveMap(rotulo); } catch (e) { /* ignora */ } };
    try { if (window.History && History.push) History.push({ label: rotulo, undo: () => aplicar(antes), redo: () => aplicar(depois) }); } catch (e) { /* ignora */ }
    aplicar(depois);
  }
  const addLista = (w, campo, k, id) => { const o = Object.assign({}, w[campo] || {}); const l = (o[k] || []).filter((x) => x !== id); l.push(id); o[k] = l; w[campo] = o; };
  const tirarLista = (w, campo, k, id) => { if (!w[campo] || !w[campo][k]) return; const o = Object.assign({}, w[campo]); o[k] = o[k].filter((x) => x !== id); if (!o[k].length) delete o[k]; if (Object.keys(o).length) w[campo] = o; else delete w[campo]; };
  /** separar (true) ou unir (false) a ponta ka de a com a ponta kb de b */
  function marcar(a, ka, b, kb, separar) {
    if (separar) { addLista(a, 'separa326', ka, b.id); addLista(b, 'separa326', kb, a.id); tirarLista(a, 'uniao326', ka, b.id); tirarLista(b, 'uniao326', kb, a.id); }
    else {
      tirarLista(a, 'separa326', ka, b.id); tirarLista(b, 'separa326', kb, a.id);
      if (explicita() || !compativeis(a, b)) { addLista(a, 'uniao326', ka, b.id); addLista(b, 'uniao326', kb, a.id); }
      [[a, ka], [b, kb]].forEach(([w, k]) => { if (w.desligada288 && w.desligada288[k]) { const D = w.desligada288.slice(); D[k] = false; if (D.some(Boolean)) w.desligada288 = D; else delete w.desligada288; } });
    }
  }
  /** usado pela 288ª ao soltar a ponta em cima de um vértice e escolher "Unir": vale mesmo entre camadas/alturas diferentes */
  function forcar(a, ka, b, kb) { marcar(a, ka, b, kb, false); }

  /** pontas das paredes `novas` que caíram em cima do vértice de outra parede (fora das novas e do traço que continua) */
  function coincidencias(M, novas, ignorar) {
    const set = new Set(novas.map((w) => w.id)), out = [];
    novas.forEach((w) => pts(w).forEach(([x, y], k) => {
      ((M._map && M._map.walls) || []).forEach((o) => { if (set.has(o.id) || o.visibility === false) return; pts(o).forEach(([ox, oy], ko) => { if (K(ox, oy) !== K(x, y)) return; if (ignorar && ignorar(w, k, o, ko)) return; out.push({ w, k, o, ko }); }); });
    }));
    return out;
  }
  /** pergunta (só para os pares que se uniriam sozinhos: mesma camada/andar/altura) */
  function perguntar(M, pares, origem) {
    const conf = window.ParedeVinculos288 && ParedeVinculos288.confirmar;
    const unem = pares.filter((p) => compativeis(p.w, p.o)), outras = pares.length - unem.length;
    if (outras && !unem.length) toast('🧱 Ponta em cima do vértice de parede de outra camada/andar/altura: ficam soltas (não unidas). Para unir, arraste a ponta até o vértice e escolha "Unir".');
    if (!unem.length || !conf) return;
    const nomes = [...new Set(unem.map((p) => nomeW(p.o)))].slice(0, 3).join(', ');
    /* enquanto a janela está aberta, as pontas ficam soltas (a escolha só confirma) */
    unem.forEach((p) => marcar(p.w, p.k, p.o, p.ko, true)); M._redrawDirty = true;
    conf('Unir os vértices?', unem.length + ' ponta(s) ' + origem + ' caíram em cima de vértice(s) de ' + nomes + '. Unidas, as paredes formam uma cadeia (clicar, arrastar e copiar levam as duas) e o canto fecha conforme a junção. Sem unir, ficam lado a lado, no mesmo lugar, mas soltas.', 'Unir', 'Não unir', (ok) => {
      const envolvidas = [...new Set(unem.flatMap((p) => [p.w, p.o]))];
      unem.forEach((p) => marcar(p.w, p.k, p.o, p.ko, false));   /* volta ao estado de antes da janela, para o Ctrl+Z gravar a escolha */
      comHistorico(M, envolvidas, ok ? 'Unir vértices das paredes' : 'Deixar paredes soltas', () => unem.forEach((p) => marcar(p.w, p.k, p.o, p.ko, !ok)));
      toast(ok ? '🔗 Vértices unidos.' : '⛓ Paredes lado a lado, soltas (sem união).');
    });
  }

  /* ferramenta Parede: parede nova com ponta em cima de outra */
  const c0 = MV._onCanvasClick;
  MV._onCanvasClick = async function (e) {
    if (this._ptool !== 'parede' || !this._map) return c0.apply(this, arguments);
    if (!this._paredeStart) this._ult326 = null;   /* traço novo: não continua o anterior */
    const n0 = (this._map.walls || []).length, ult = this._ult326 && (this._map.walls || []).find((w) => w.id === this._ult326);
    const r = await c0.apply(this, arguments);
    try {
      const L = this._map.walls || [];
      if (L.length > n0) {
        const novas = L.slice(n0), w = novas[0];
        /* continuação do traço: a ponta 1 da nova encosta na ponta 2 da que acabou de ser desenhada (não pergunta) */
        const ign = (nw, k, o, ko) => !!(ult && o === ult && k === 0 && ko === 1 && nw === w);
        const pares = coincidencias(this, novas, ign); if (pares.length) perguntar(this, pares, 'da parede nova');
        this._ult326 = novas[novas.length - 1].id;
      }
      if (!this._paredeStart) this._ult326 = null;
    } catch (er) { console.warn('[Parede 326] nova', er); }
    return r;
  };
  /* colar: paredes coladas em cima de vértices de outras */
  const cp0 = MV._clipboardPaste;
  if (typeof cp0 === 'function') MV._clipboardPaste = async function () {
    const antes = new Set(((this._map && this._map.walls) || []).map((w) => w.id));
    const r = await cp0.apply(this, arguments);
    try { const novas = ((this._map && this._map.walls) || []).filter((w) => !antes.has(w.id)); if (novas.length) { const pares = coincidencias(this, novas); if (pares.length) perguntar(this, pares, 'das paredes coladas'); } } catch (er) { console.warn('[Parede 326] colar', er); }
    return r;
  };

  /* ─────────────── ✂ Desunir / 🔗 Unir (cabeçalho da grade, parede selecionada) ─────────────── */
  const paredesSel = (M) => (window.ParedePontas284 ? ParedePontas284.selecionadas(M) : []);
  function parceiros(M, w) {
    const out = [], aP = altPiso();
    pts(w).forEach(([x, y], k) => ((M._map && M._map.walls) || []).forEach((o) => { if (o === w) return; pts(o).forEach(([ox, oy], ko) => { if (K(ox, oy) === K(x, y)) out.push({ w, k, o, ko, unida: unidas(w, k, o, ko, aP) }); }); }));
    return out;
  }
  MV.desunirParedes326 = function () {
    const sel = paredesSel(this); if (!sel.length) { toast('Selecione a parede.', 'warn'); return; }
    const pares = sel.flatMap((w) => parceiros(this, w)).filter((p) => p.unida), arestas = sel.filter((w) => w.ligaAresta288);
    if (!pares.length && !arestas.length) { toast('As pontas desta parede já estão soltas.', 'warn'); return; }
    const env = [...new Set(pares.flatMap((p) => [p.w, p.o]).concat(arestas))];
    comHistorico(this, env, 'Desunir vértices das paredes', () => { pares.forEach((p) => marcar(p.w, p.k, p.o, p.ko, true)); arestas.forEach((w) => { delete w.ligaAresta288; }); });
    toast('✂ ' + (pares.length + arestas.length) + ' união(ões) desfeita(s): as paredes continuam no mesmo lugar, soltas.');
    try { this._updateToolCtx(); } catch (e) { /* ignora */ }
  };
  MV.unirParedes326 = function () {
    const sel = paredesSel(this); if (!sel.length) { toast('Selecione a parede.', 'warn'); return; }
    const pares = sel.flatMap((w) => parceiros(this, w)).filter((p) => !p.unida);
    if (!pares.length) { toast('Não há vértice solto em cima de outro vértice nesta parede.', 'warn'); return; }
    comHistorico(this, [...new Set(pares.flatMap((p) => [p.w, p.o]))], 'Unir vértices das paredes', () => pares.forEach((p) => marcar(p.w, p.k, p.o, p.ko, false)));
    toast('🔗 ' + pares.length + ' vértice(s) unido(s).');
    try { this._updateToolCtx(); } catch (e) { /* ignora */ }
  };
  const u0 = MV._updateToolCtx;
  if (typeof u0 === 'function') MV._updateToolCtx = function () {
    const r = u0.apply(this, arguments);
    try {
      const el = document.getElementById('map-toolctx'); if (!el || this._navMode || this._ptool !== 'select' || el.querySelector('.uniao326')) return r;
      const sel = paredesSel(this); if (!sel.length) return r;
      const ps = sel.flatMap((w) => parceiros(this, w)), temUnida = ps.some((p) => p.unida) || sel.some((w) => w.ligaAresta288), temSolta = ps.some((p) => !p.unida);
      if (!temUnida && !temSolta) return r;
      /* perto do começo da barra (a barra rola na horizontal e o fim dela fica escondido em telas estreitas) */
      (el.querySelector('.map2d-toolctx-label') || { insertAdjacentHTML: (a, h) => el.insertAdjacentHTML('beforeend', h) }).insertAdjacentHTML('afterend', '<span class="uniao326" style="display:inline-flex;gap:2px;align-items:center;margin-left:6px;padding-left:6px;border-left:1px solid var(--border,#3a4250)">'
        + (temUnida ? '<button type="button" class="icon-btn" data-un326="d" title="Desfaz a união das pontas da parede selecionada com as outras (as paredes ficam no mesmo lugar, soltas: clicar, arrastar e copiar levam só uma). Ctrl+Z desfaz.">✂ Desunir vértices</button>' : '')
        + (temSolta ? '<button type="button" class="icon-btn" data-un326="u" title="Une as pontas da parede selecionada que estão em cima do vértice de outra parede (mesmo de outra camada ou altura)">🔗 Unir vértices</button>' : '') + '</span>');
      el.querySelectorAll('[data-un326]').forEach((b) => b.addEventListener('click', () => { if (b.dataset.un326 === 'd') this.desunirParedes326(); else this.unirParedes326(); }));
    } catch (e) { console.warn('[Parede 326] cabeçalho', e); }
    return r;
  };

  window.ParedeUniao326 = { compativeis, unidas, podeFecharCom, forcar, marcar, coincidencias, parceiros };
})();
