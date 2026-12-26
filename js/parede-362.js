/* js/parede-362.js — [362ª, lote B] PAREDE: DIVIDIR NO PONTO CLICADO (2D e 3D), VÉRTICES EDITÁVEIS NA JANELA, ALTURA NAS DUAS PONTAS (ATÉ 0),
 * CAMPOS SEMPRE IGUAIS AO MODELO E O DESENHO DESTACADO QUE ACOMPANHA O CTRL+Z (window.Parede362).
 *
 * Pedidos (verbatim):
 *  • "ao estar selecionada a ferramenta Parede (na janela 'Ferramentas'), no cabeçalho da grade do mapa 2D, deve aparecer uma ferramenta para
 *    dividir a parede no ponto em que se clicar nela. O resultado é duas paredes com vértices coincidentes no ponto em que se clicou para
 *    dividi-las. Ao ativar esta opção o clique deixa de servir para adicionar parede e passa a servir para dividir paredes já presentes no
 *    cenário do mapa 2D."
 *  • "Na janela de propriedades, deve ser possível editar diretamente os valores dos vértices. Em dois vértices verticais, deve ser possível chegar
 *    até 0, ou seja, um em cima do outro. [...] Somente tem o campo 'Altura no fim, ponta 2 (m)', deve ter para as duas pontas."
 *  • "Verifique se os campos estão sendo atualizados corretamente e o valor que aparece no campo é conforme o modelo exibido no 3D."
 *  • "Ao destacar a representação da parede o desenho deve sempre representar o 3D reciprocamente. [...] desloquei um vértice e, depois, apertei
 *    CTRL+Z. O 3D voltou [...], porém a representação no desenho não atualizou."
 *
 * Como funciona
 *  • ✂️ DIVIDIR (cabeçalho da grade, com a ferramenta Parede): liga o modo; cada clique numa parede a divide ali (encaixe de 1 cm ao longo da
 *    parede; com o snap da grade ligado, o ponto encaixa também). As duas metades ficam com tudo da original (espessura, materiais, faces,
 *    camada, nome + "(2)"); o topo inclinado e as bases das pontas são interpolados no ponto; aberturas, portas e janelas vão para a metade em
 *    que estão. Ctrl+Z desfaz. Esc ou o mesmo botão desliga. No 3D (Modo Edição) o mesmo vale pela barra "🧱 Parede" (js/ferramentas-3d-362.js).
 *  • VÉRTICES: seção "📍 Vértices" com X e Y das duas pontas (m) e, em "📐 Topo inclinado", a "Altura no início, ponta 1" junto da do fim. As
 *    duas alturas aceitam 0 (o topo encosta na base: triângulo). Como em todo o app "altura 0" era lido como "sem altura → 2,6 m", a ponta 1 com
 *    0 guarda 1 mm (aparece 0).
 *  • CAMPOS: a cada 0,3 s os campos da janela que não estão em edição são conferidos com a parede (Altura, alturas das pontas, bases, vértices)
 *    — depois de ⇆ Inverter, de arrastar no desenho, de mexer no 3D ou de Ctrl+Z, o número mostrado é o do modelo.
 *  • DESENHO DESTACADO: o editor do perfil (no painel e na janela ⧉) se redesenha quando a parede muda por qualquer caminho (inclusive Ctrl+Z).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const MV = () => window.MapView, V3 = () => window.View3D;
  const toast = (m, t) => { try { Utils.toast(m, { type: t || 'info', duration: 2600 }); } catch (e) { /* ignora */ } };
  const num = (v, d) => (v != null && v !== '' && Number.isFinite(+v) ? +v : d);
  const vg = (v) => String(+(+v).toFixed(4)).replace('.', ',');
  const lerNum = (s) => { const t = String(s == null ? '' : s).replace(',', '.').trim(); if (t === '') return null; const v = parseFloat(t); return Number.isFinite(v) ? v : NaN; };
  const temFim = (w) => w && w.alturaFim359 != null && w.alturaFim359 !== '' && Number.isFinite(+w.alturaFim359);
  const H_MIN = 0.001;
  const mostraH = (h) => (+h <= 0.0015 ? '0' : vg(+h));
  const uid = (p) => (window.Utils && Utils.uid ? Utils.uid(p) : p + '_' + Math.random().toString(36).slice(2, 9));
  const clone = (o) => JSON.parse(JSON.stringify(o));
  function mapasCom(id) { const out = []; [MV() && MV()._map, V3() && V3()._map, V3() && V3()._engine && V3()._engine.mapData].forEach((m) => { if (m && out.indexOf(m) < 0 && (m.walls || []).some((w) => String(w.id) === String(id))) out.push(m); }); return out; }
  const acharEm = (m, id) => m && (m.walls || []).find((w) => String(w.id) === String(id));

  /* ═════════ gravação com histórico (fotos das paredes envolvidas + portas/janelas delas) ═════════ */
  function foto(m, ids) { const S = new Set(ids.map(String)); return { walls: (m.walls || []).filter((w) => S.has(String(w.id))).map(clone), pj: ['portas', 'janelas'].map((c) => (m[c] || []).filter((d) => d && S.has(String(d.parentWallId))).map((d) => [c, String(d.id), clone(d)])) }; }
  function aplicarFoto(m, f, ids) {
    const S = new Set(ids.map(String));
    m.walls = (m.walls || []).filter((w) => !S.has(String(w.id))).concat(f.walls.map(clone));
    f.pj.forEach((L) => L.forEach(([c, id, d]) => { const a = m[c] || (m[c] = []); const i = a.findIndex((x) => String(x.id) === id); if (i >= 0) a[i] = clone(d); else a.push(clone(d)); }));
  }
  async function depoisDeMudar(rotulo) {
    const M = MV(), V = V3();
    try { if (M && M._map) { M._redrawDirty = true; await M._saveMap(rotulo); } } catch (e) { /* ignora */ }
    try { if (V && V._engine && V._container && V._container.isConnected && V._map) { if (!(M && M._map === V._map)) await DB.saveMap(V._map); if (V._afterMapMutated) await V._afterMapMutated(); else if (V._rebuildScene) V._rebuildScene(); } } catch (e) { /* ignora */ }
  }
  function comHistorico(m, idsAntes, idsDepois, rotulo, fn) {
    const todos = [...new Set(idsAntes.concat(idsDepois).map(String))], antes = foto(m, todos);
    const r = fn(); if (r === false) return false;
    const ids2 = [...new Set(todos.concat((r && r.novos) || []).map(String))], depois = foto(m, ids2);
    const mapa = () => (MV() && MV()._map && MV()._map.id === m.id ? MV()._map : (V3() && V3()._map && V3()._map.id === m.id ? V3()._map : m));
    try { if (window.History && History.push) History.push({ label: rotulo, undo: async () => { aplicarFoto(mapa(), antes, ids2); await depoisDeMudar(rotulo + ' (desfeito)'); }, redo: async () => { aplicarFoto(mapa(), depois, ids2); await depoisDeMudar(rotulo); } }); } catch (e) { /* ignora */ }
    depoisDeMudar(rotulo); return r;
  }

  /* ═════════ dividir ═════════ */
  /** divide a parede `w` do mapa `m` a `t` metros da ponta 1; devolve a parede nova (ponta 1 = ponto da divisão) */
  function dividirEm(m, w, t) {
    const L = Math.hypot(w.x2 - w.x1, w.y2 - w.y1); if (!(L > 0.02)) return null;
    if (Math.abs(+w.curvatura || +w.flecha || +w.arco || 0) > 1e-6) { toast('✂️ Parede curva: ainda não dá para dividir (deixe a curvatura em 0 primeiro).', 'warn'); return null; }
    t = Math.max(0.01, Math.min(L - 0.01, Math.round(t * 100) / 100)); const u = t / L;
    const px = +(w.x1 + (w.x2 - w.x1) * u).toFixed(6), py = +(w.y1 + (w.y2 - w.y1) * u).toFixed(6);
    const h0 = num(w.height, 2.6), h1 = temFim(w) ? Math.max(0, +w.alturaFim359) : h0, hP = +(h0 + (h1 - h0) * u).toFixed(4);
    const b0 = num(w.baseIni360, 0), b1 = num(w.baseFim360, 0), bP = +(b0 + (b1 - b0) * u).toFixed(4);
    const px375 = window.Paredes359 && Paredes359.temExtras375 && Paredes359.temExtras375(w) ? { topo: Paredes359.linha375(w, 'topo'), base: Paredes359.linha375(w, 'base') } : null;   /* [375ª] vértices a mais: cada metade fica com os seus */
    const n = clone(w); n.id = uid('wall'); n.x1 = px; n.y1 = py; n.criadoEm = new Date().toISOString();
    if (w.nome) n.nome = w.nome + ' (2)';
    w.x2 = px; w.y2 = py;
    /* topo e base interpolados no ponto */
    if (temFim(w)) { w.alturaFim359 = hP; n.height = Math.max(H_MIN, hP); n.alturaFim359 = h1; if (Math.abs(hP - h0) < 1e-6) delete w.alturaFim359; if (Math.abs(h1 - n.height) < 1e-6) delete n.alturaFim359; }
    if (b0 || b1) { if (Math.abs(bP) < 1e-7) { delete w.baseFim360; delete n.baseIni360; } else { w.baseFim360 = bP; n.baseIni360 = bP; } }
    if (px375) {
      const vT = +Paredes359.em375(px375.topo, t).toFixed(4), vB = +Paredes359.em375(px375.base, t).toFixed(4), meio = (P, a, b, d) => P.slice(1, -1).filter((q) => q[0] > a + 1e-3 && q[0] < b - 1e-3).map((q) => [+(q[0] - d).toFixed(4), q[1]]);
      [[w, 0, t, 0], [n, t, L, t]].forEach(([x, a, b, d]) => { const p = {}, T = meio(px375.topo, a, b, d), B = meio(px375.base, a, b, d); if (T.length) p.topo = T; if (B.length) p.base = B; if (T.length || B.length) x.perfil375 = p; else delete x.perfil375; });
      if (Math.abs(vT - h0) < 1e-6) delete w.alturaFim359; else w.alturaFim359 = vT; n.height = Math.max(H_MIN, vT); if (Math.abs(h1 - n.height) < 1e-6) delete n.alturaFim359; else n.alturaFim359 = h1;
      if (vB) { w.baseFim360 = vB; n.baseIni360 = vB; } else { delete w.baseFim360; delete n.baseIni360; }
    }
    if (w.faces375) { n.faces375 = Object.assign({}, w.faces375, { c1: 0 }); w.faces375 = Object.assign({}, w.faces375, { c2: 0 }); }
    /* aberturas pela posição do centro */
    if (Array.isArray(w.aberturas359)) { const A = w.aberturas359.filter((a) => num(a.t, 0) <= t), B = w.aberturas359.filter((a) => num(a.t, 0) > t).map((a) => Object.assign({}, a, { t: +(num(a.t, 0) - t).toFixed(4) })); if (A.length) w.aberturas359 = A; else delete w.aberturas359; if (B.length) n.aberturas359 = B; else delete n.aberturas359; }
    /* ligações por vértice: a ponta 2 da original passa para a nova; no ponto da divisão as duas ficam soltas (coincidentes) */
    ['separa326', 'uniao326', 'ligaAresta288'].forEach((c) => { const o = w[c]; if (!o || typeof o !== 'object') { delete n[c]; return; } const a = Object.assign({}, o), b = {}; if ('1' in a) { b['1'] = a['1']; delete a['1']; } if (Object.keys(a).length) w[c] = a; else delete w[c]; if (Object.keys(b).length) n[c] = b; else delete n[c]; });
    if (Array.isArray(w.desligada288) && w.desligada288.length === 2) { n.desligada288 = [false, w.desligada288[1]]; w.desligada288 = [w.desligada288[0], false]; }
    delete n.patrimonio; delete n.grupoId; delete n.fusaoId;
    const i = m.walls.indexOf(w); m.walls.splice(i + 1, 0, n);
    /* portas/janelas vão para a metade em que estão */
    ['portas', 'janelas'].forEach((c) => (m[c] || []).forEach((d) => { if (!d || String(d.parentWallId) !== String(w.id)) return; const pos = num(d.posAoLongoDaParede, 0); if (pos > t) { d.parentWallId = n.id; d.posAoLongoDaParede = +(pos - t).toFixed(4); } }));
    return n;
  }
  function dividir(m, idParede, t, rotulo) {
    const w = acharEm(m, idParede); if (!w) return null; let nova = null;
    comHistorico(m, [w.id], [], rotulo || '✂️ Dividir parede', () => { nova = dividirEm(m, w, t); if (!nova) return false; return { novos: [nova.id] }; });
    return nova;
  }
  /** parede mais perto do ponto (x, y) do mapa (até `tol` m), na camada visível; devolve { w, t, d } */
  function paredeSob(m, x, y, tol, filtro) {
    let best = null;
    (m.walls || []).forEach((w) => { if (!w || (filtro && !filtro(w))) return; const dx = w.x2 - w.x1, dy = w.y2 - w.y1, L2 = dx * dx + dy * dy; if (L2 < 1e-8) return;
      const tt = Math.max(0, Math.min(1, ((x - w.x1) * dx + (y - w.y1) * dy) / L2)), qx = w.x1 + dx * tt, qy = w.y1 + dy * tt, d = Math.hypot(x - qx, y - qy), lim = Math.max(tol, num(w.espessura, 0.12) / 2 + 0.02);
      if (d <= lim && (!best || d < best.d)) best = { w, t: tt * Math.sqrt(L2), d }; });
    return best;
  }

  /* ─── 2D: botão no cabeçalho da grade + clique ─── */
  const D = { ativo: false };
  function botao2D() {
    const M = MV(); if (!M) return; const el = document.getElementById('map-toolctx'); if (!el) return;
    if (M._ptool !== 'parede' || M._navMode) { if (D.ativo) desligar(); return; }
    let b = el.querySelector('#toolctx-dividir362');
    try { if (window.FerrCab365 && FerrCab365.estado().acao) { if (b) b.remove(); return; } } catch (e) { /* ignora */ }   /* [365ª] um botão de ação da janela Ferramentas está na linha 3 */
    if (!b) { b = document.createElement('button'); b.type = 'button'; b.className = 'icon-btn'; b.id = 'toolctx-dividir362'; b.textContent = '✂️ Dividir parede'; b.addEventListener('click', (e) => { e.stopPropagation(); D.ativo ? desligar() : ligar(); }); el.appendChild(b); }
    b.classList.toggle('active', D.ativo); b.setAttribute('aria-pressed', D.ativo ? 'true' : 'false');
    b.title = D.ativo ? 'Dividindo: clique numa parede para cortá-la ali (as duas partes ficam com as pontas coincidentes). Clique aqui ou Esc para voltar a desenhar paredes.' : 'Dividir parede: o clique passa a cortar a parede no ponto clicado (em vez de desenhar uma parede nova)';
  }
  function ligar() { D.ativo = true; const M = MV(); try { if (M) { M._paredeStart = null; M._redrawDirty = true; } } catch (e) { /* ignora */ } toast('✂️ Dividir parede: clique numa parede para cortá-la no ponto. Esc volta a desenhar.'); botao2D(); }
  function desligar() { D.ativo = false; D.hover = null; botao2D(); try { MV()._redrawDirty = true; } catch (e) { /* ignora */ } }
  function pontoMundo(M, e) { const cv = M._renderer && M._renderer.canvas; if (!cv) return null; const r = cv.getBoundingClientRect(); const sx = (e.clientX - r.left) * (cv.width / r.width), sy = (e.clientY - r.top) * (cv.height / r.height); return M._screenToWorldRaw ? M._screenToWorldRaw(sx, sy) : M._renderer.screenToWorld(sx, sy); }
  function filtroVisivel(M) { return (w) => { try { if (M._renderer && M._renderer._layerVisible && !M._renderer._layerVisible(w.layerId)) return false; if (M._elLayerLocked && M._elLayerLocked(w.layerId)) return false; } catch (e) { /* ignora */ } return true; }; }
  document.addEventListener('pointerdown', (e) => {
    if (!D.ativo || e.button !== 0) return; const M = MV(); const cv = M && M._renderer && M._renderer.canvas; if (!cv || e.target !== cv) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const p = pontoMundo(M, e); if (!p) return; const z = (M._renderer.view && M._renderer.view.zoom) || 50;
    const hit = paredeSob(M._map, p.x, p.y, 10 / z, filtroVisivel(M)); if (!hit) { toast('✂️ Nenhuma parede ali — clique em cima da linha da parede.', 'warn'); return; }
    let t = hit.t; try { if (M._gridSnap && M._gridSnapMeters > 0) { const L = Math.hypot(hit.w.x2 - hit.w.x1, hit.w.y2 - hit.w.y1), st = M._gridSnapMeters; const ux = (hit.w.x2 - hit.w.x1) / L, uy = (hit.w.y2 - hit.w.y1) / L; const sx = Math.round((hit.w.x1 + ux * t) / st) * st, sy = Math.round((hit.w.y1 + uy * t) / st) * st; t = (sx - hit.w.x1) * ux + (sy - hit.w.y1) * uy; } } catch (er) { /* ignora */ }
    const nova = dividir(M._map, hit.w.id, t); if (nova) toast('✂️ Parede dividida a ' + vg(Math.round(t * 100) / 100) + ' m da ponta 1 (Ctrl+Z desfaz).', 'ok');
  }, true);
  ['pointerup', 'click', 'mouseup'].forEach((ev) => document.addEventListener(ev, (e) => { if (!D.ativo) return; const M = MV(); const cv = M && M._renderer && M._renderer.canvas; if (cv && e.target === cv) { e.stopImmediatePropagation(); } }, true));
  document.addEventListener('pointermove', (e) => { if (!D.ativo) return; const M = MV(); const cv = M && M._renderer && M._renderer.canvas; if (!cv || e.target !== cv) return; const p = pontoMundo(M, e); if (!p) return; const z = (M._renderer.view && M._renderer.view.zoom) || 50; const h = paredeSob(M._map, p.x, p.y, 10 / z, filtroVisivel(M)); D.hover = h ? { id: h.w.id, t: h.t } : null; cv.style.cursor = h ? 'crosshair' : 'not-allowed'; M._redrawDirty = true; }, true);
  document.addEventListener('keydown', (e) => { if (D.ativo && e.key === 'Escape') { desligar(); } }, true);
  /* marca do ponto de corte sob o cursor */
  function marcaHover(R) {
    const h = D.hover; if (!D.ativo || !h || !R || !R.ctx || !R.mapData) return; const w = acharEm(R.mapData, h.id); if (!w) return;
    const L = Math.hypot(w.x2 - w.x1, w.y2 - w.y1) || 1, ux = (w.x2 - w.x1) / L, uy = (w.y2 - w.y1) / L, x = w.x1 + ux * h.t, y = w.y1 + uy * h.t;
    try { const s = R.worldToScreen(x, y), e = num(w.espessura, 0.12) * R.view.zoom / 2 + 10, ctx = R.ctx; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 3; ctx.setLineDash([5, 3]); ctx.beginPath(); ctx.moveTo(s.x - uy * e, s.y + ux * e); ctx.lineTo(s.x + uy * e, s.y - ux * e); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = '#f43f5e'; ctx.beginPath(); ctx.arc(s.x, s.y, 4, 0, Math.PI * 2); ctx.fill(); ctx.font = '600 11px system-ui'; ctx.fillText('✂ ' + vg(Math.round(h.t * 100) / 100) + ' m', s.x + 8, s.y - 8); ctx.restore(); } catch (er) { /* ignora */ }
  }
  (function gancho(k) {
    const M = MV(), R2 = window.Map2DRenderer; if (!M || !M._updateToolCtx || !R2 || !R2.prototype || !R2.prototype._renderFrame) { if (k < 200) setTimeout(() => gancho(k + 1), 300); return; }
    if (M._updateToolCtx._d362) return; const u0 = M._updateToolCtx; M._updateToolCtx = function () { const r = u0.apply(this, arguments); try { botao2D(); } catch (e) { /* ignora */ } return r; }; M._updateToolCtx._d362 = true;
    if (!R2.prototype._d362) { R2.prototype._d362 = true; const r0 = R2.prototype._renderFrame; R2.prototype._renderFrame = function () { const r = r0.apply(this, arguments); try { marcaHover(this); } catch (e) { /* ignora */ } return r; }; }
  })(0);
  setInterval(botao2D, 700);

  /* ═════════ janela de propriedades: vértices, altura das duas pontas, sincronia ═════════ */
  function paineis() { const out = []; [MV(), V3()].forEach((M) => { const pn = M && M._wallPanelEl; if (pn && pn.isConnected && M._map) { const w = acharEm(M._map, pn.dataset.entityId); if (w) out.push({ M, pn, w }); } }); return out; }
  function gravarCampos(M, w, rotulo, fn) {
    const m = M._map; comHistorico(m, [w.id], [], rotulo, () => { fn(w); mapasCom(w.id).forEach((mm) => { if (mm === m) return; const x = acharEm(mm, w.id); if (x) { Object.keys(x).forEach((k) => { if (!(k in w)) delete x[k]; }); Object.assign(x, clone(w)); } }); return {}; });
    try { if (window.ParedePerfil361) ParedePerfil361.atualizarTodos(); } catch (e) { /* ignora */ }
  }
  function secaoVertices(M, pn, w) {
    if (pn.querySelector('.par362-vert')) return;
    const d = document.createElement('div'); d.className = 'map-panel-section par362-vert'; d.style.margin = '6px 0 0';
    d.innerHTML = '<div class="map-panel-section-title">📍 Vértices da parede (planta, m)</div><div style="display:grid;grid-template-columns:auto 1fr 1fr;gap:3px 6px;align-items:center;font-size:12px">'
      + '<span></span><b style="font-size:11px;opacity:.8">X</b><b style="font-size:11px;opacity:.8">Y</b>'
      + '<span>Ponta 1</span><input type="text" inputmode="decimal" data-v362="x1"><input type="text" inputmode="decimal" data-v362="y1">'
      + '<span>Ponta 2</span><input type="text" inputmode="decimal" data-v362="x2"><input type="text" inputmode="decimal" data-v362="y2"></div>'
      + '<div style="font-size:11px;opacity:.7;margin-top:2px">Portas e janelas presas continuam na mesma distância da ponta 1.</div>';
    const ref = pn.querySelector('.par359') || pn.querySelector('#wall-sec-mat') || pn.querySelector('.map-panel-actions');
    if (ref && ref.parentNode) ref.parentNode.insertBefore(d, ref); else pn.appendChild(d);
    d.addEventListener('pointerdown', (e) => e.stopPropagation());
    d.querySelectorAll('[data-v362]').forEach((inp) => inp.addEventListener('change', () => { const v = lerNum(inp.value); const ww = acharEm(M._map, pn.dataset.entityId); if (!ww || v == null || !Number.isFinite(v)) { sincronizar(true); return; } const k = inp.dataset.v362; if (Math.abs(+ww[k] - v) < 1e-7) return; gravarCampos(M, ww, '📍 Vértice da parede', (x) => { x[k] = +v.toFixed(6); }); }));
    sincronizar(true);
  }
  function campoInicio(M, pn, w) {
    const box = pn.querySelector('.par359'); if (!box || box.querySelector('.par362-ini')) return;
    const fim = box.querySelector('.par359-fim'), lbFim = fim && fim.closest('label'); if (!lbFim) return;
    const lb = document.createElement('label'); lb.className = 'map-panel-field'; lb.title = 'A altura da parede na ponta 1 (a mesma do campo "Altura" acima). Aceita 0: o topo encosta na base (triângulo).';
    lb.innerHTML = '<span>Altura no início, ponta 1 (m)</span><input type="text" inputmode="decimal" class="par362-ini">'; lbFim.parentNode.insertBefore(lb, lbFim);
    lb.querySelector('input').addEventListener('change', (e) => { const v = lerNum(e.target.value); const ww = acharEm(M._map, pn.dataset.entityId); if (!ww || v == null || !Number.isFinite(v)) { sincronizar(true); return; } const h = Math.max(H_MIN, Math.max(num(ww.baseIni360, 0), +v.toFixed(4))); gravarCampos(M, ww, '📐 Altura na ponta 1', (x) => { x.height = h; }); });
    try { lbFim.title = 'A altura na ponta 2. Vazio = topo reto (igual à ponta 1). 0 = o topo encosta na base (triângulo).'; } catch (e) { /* ignora */ }
  }
  function sincronizar(forcar) {
    paineis().forEach(({ pn, w }) => {
      const set = (el, v) => { if (!el || document.activeElement === el) return; if (el.value !== v) el.value = v; };
      set(pn.querySelector('#wall-alt'), String(+(+num(w.height, 2.6) <= 0.0015 ? 0 : +num(w.height, 2.6).toFixed(4))));
      set(pn.querySelector('.par362-ini'), mostraH(num(w.height, 2.6)));
      set(pn.querySelector('.par359-fim'), temFim(w) ? mostraH(+w.alturaFim359) : '');
      set(pn.querySelector('.par360-b0'), vg(num(w.baseIni360, 0))); set(pn.querySelector('.par360-b1'), vg(num(w.baseFim360, 0)));
      pn.querySelectorAll('[data-v362]').forEach((el) => set(el, vg(+w[el.dataset.v362] || 0)));
      const fim = pn.querySelector('.par359-fim'); if (fim) fim.placeholder = mostraH(num(w.height, 2.6));
    });
    void forcar;
  }
  /* "Altura (m)" aceita 0 (vira 1 mm) — antes o mínimo era 5 cm */
  document.addEventListener('change', (e) => {
    const el = e.target; if (!el || el.id !== 'wall-alt') return; const pn = el.closest('.map2d-props-panel'); if (!pn) return;
    const v = lerNum(el.value); if (v == null || !Number.isFinite(v) || v >= 0.05) return;
    e.stopImmediatePropagation(); const P = paineis().find((x) => x.pn === pn); if (!P) return; const h = Math.max(H_MIN, Math.max(num(P.w.baseIni360, 0), v));
    gravarCampos(P.M, P.w, '📐 Altura da parede', (x) => { x.height = h; });
  }, true);
  function aoPainel() { paineis().forEach(({ M, pn, w }) => { if (w.divisoria) return; secaoVertices(M, pn, w); campoInicio(M, pn, w); const a = pn.querySelector('#wall-alt'); if (a && a.min !== '0') { a.min = '0'; a.step = '0.01'; } }); }
  (function reg(n) { if (window.AoPainel332) AoPainel332(aoPainel); else if (n < 80) setTimeout(() => reg(n + 1), 250); })(0);
  setInterval(() => { try { aoPainel(); sincronizar(false); } catch (e) { /* ignora */ } }, 300);

  /* ═════════ desenho do perfil (painel e janela destacada) acompanha a parede por qualquer caminho (Ctrl+Z incluso) ═════════ */
  const assin = (w) => w ? [w.x1, w.y1, w.x2, w.y2, w.height, w.alturaFim359, w.baseIni360, w.baseFim360, JSON.stringify(w.aberturas359 || null), w.guias361, JSON.stringify(w.perfil375 || null)].join('|') : '';
  setInterval(() => {
    const P = window.ParedePerfil361; if (!P || !P.achar) return; let mudou = false;
    document.querySelectorAll('.pp361').forEach((b) => { if (b._drag) return; const s = assin(P.achar(b.dataset.w)); if (b._s362 !== s) { if (b._s362 !== undefined) mudou = true; b._s362 = s; } });
    if (mudou) { try { P.atualizarTodos(); } catch (e) { /* ignora */ } }
  }, 250);
  /* o Ctrl+Z/Ctrl+Y também redesenha na hora (sem esperar a conferência) */
  (function hist(k) { const H = window.History; if (!H || !H.undo) { if (k < 100) setTimeout(() => hist(k + 1), 300); return; } if (H._p362) return; H._p362 = true; ['undo', 'redo'].forEach((f) => { const f0 = H[f]; if (typeof f0 !== 'function') return; H[f] = function () { const r = f0.apply(this, arguments); const t = () => { try { if (window.ParedePerfil361) ParedePerfil361.atualizarTodos(); sincronizar(true); } catch (e) { /* ignora */ } }; Promise.resolve(r).then(() => { t(); setTimeout(t, 120); }); return r; }; }); })(0);

  window.Parede362 = { dividir, dividirEm, paredeSob, D, ligar, desligar, sincronizar, H_MIN };
})();
