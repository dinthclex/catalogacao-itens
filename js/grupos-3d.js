/* =====================================================================================================================
 * js/grupos-3d.js — [287ª rodada, 25/10/2026] GRUPOS NO 3D (e coerência na janela de propriedades do 2D).
 *
 * Pedido: "A sistemática de grupos deve ser aplicada no 3D, também. Segurar o Alt deve selecionar apenas o objeto apontado. Se o Alt não estiver
 * pressionado, o grupo é selecionado. As coisas devem ser coerentes, apenas coisas que afetam o grupo todo devem ficar habilitadas para
 * alteração. As demais devem ficar esmaecidas e desabilitadas. No 3D, o destaque deve ser como no 2D: cor e os objetos do grupo em destaque.
 * Deve haver um jeito para quando são muitos objetos pertencentes a um grupo. Isto deve ser otimizado."
 *   • Mirar num objeto agrupado (sem Alt): TODOS os membros ganham o destaque roxo do grupo (o mesmo do 2D) — caixas finas de cada membro
 *     numa ÚNICA malha de linhas (1 chamada de desenho para o grupo inteiro), montadas pelos dados (posição, medidas, giro, andar), sem
 *     percorrer as malhas; refeitas só quando o grupo ou a posição dos membros muda. Com mais de 4000 membros, as caixas dos 4000 primeiros
 *     + a caixa do grupo inteiro.
 *   • Clique no Modo Edição sem Alt: cartão do GRUPO — nome (editável, sem repetir nomes), quantidade, e só o que vale para o grupo todo:
 *     mover (ΔX, ΔZ, ΔY), girar em volta do centro, desagrupar, excluir. Os botões de um objeto só (Modelar, Propriedades, Scripts,
 *     Especificações) aparecem esmaecidos e desativados ("segure Alt e clique no objeto"). Com Alt: o cartão de sempre, só daquele objeto.
 *   • 2D: a janela de propriedades de um membro aberta pela seleção do grupo mostra o cabeçalho do grupo e deixa os campos esmaecidos até
 *     "✎ Editar só este objeto" (ou abrir com Alt + clique).
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const COR = 0xa78bfa, LIM = 4000;
  const toast = (m, t) => { try { Utils.toast(m, { type: t || 'ok' }); } catch (e) { /* ignora */ } };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const GN = () => window.GruposNome287;
  let alt = false;
  window.addEventListener('keydown', (e) => { if (e.key === 'Alt') alt = true; }, true);
  window.addEventListener('keyup', (e) => { if (e.key === 'Alt') alt = false; }, true);
  window.addEventListener('blur', () => { alt = false; });
  document.addEventListener('pointerdown', (e) => { alt = !!e.altKey; }, true);

  /* ─────────────── destaque do grupo no 3D (uma malha de linhas para todos os membros) ─────────────── */
  function geometriaGrupo(T, mapa, g) {
    const membros = ((mapa && mapa.objects) || []).filter((o) => o.grupoId === g && o.visibility !== false), aP = +mapa.alturaPiso || 2.8;
    const n = Math.min(LIM, membros.length), pos = new Float32Array((n + (membros.length > LIM ? 1 : 0)) * 72); let k = 0;
    let X0 = Infinity, X1 = -Infinity, Y0 = Infinity, Y1 = -Infinity, Z0 = Infinity, Z1 = -Infinity;
    const caixa = (cs, y0, y1) => {   /* cs = 4 cantos (x, z) da pegada; 12 arestas */
      const P = (i, y) => [cs[i][0], y, cs[i][1]], E = [];
      for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; E.push([P(i, y0), P(j, y0)], [P(i, y1), P(j, y1)], [P(i, y0), P(i, y1)]); }
      E.forEach(([a, b]) => { pos[k++] = a[0]; pos[k++] = a[1]; pos[k++] = a[2]; pos[k++] = b[0]; pos[k++] = b[1]; pos[k++] = b[2]; });
    };
    membros.forEach((o, i) => {
      const w = Math.max(0.05, +o.largura || +o.raio * 2 || 0.4) / 2 + 0.02, d = Math.max(0.05, +o.profundidade || +o.raio * 2 || 0.4) / 2 + 0.02, h = Math.max(0.05, +o.altura || 0.5) + 0.02;
      const y0 = (+o.piso || 0) * aP + (+o.elevacao || 0) - 0.01, a = +o.angulo || 0, c = Math.cos(a), s = Math.sin(a);
      const cs = [[-w, -d], [w, -d], [w, d], [-w, d]].map(([lx, lz]) => [o.x + lx * c - lz * s, o.y + lx * s + lz * c]);
      cs.forEach(([x, z]) => { X0 = Math.min(X0, x); X1 = Math.max(X1, x); Z0 = Math.min(Z0, z); Z1 = Math.max(Z1, z); }); Y0 = Math.min(Y0, y0); Y1 = Math.max(Y1, y0 + h);
      if (i < LIM) caixa(cs, y0, y0 + h);
    });
    if (membros.length > LIM && Number.isFinite(X0)) caixa([[X0, Z0], [X1, Z0], [X1, Z1], [X0, Z1]], Y0, Y1);
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos.subarray(0, k), 3)); geo.computeBoundingSphere();
    return { geo, n: membros.length };
  }
  function assinatura(mapa, g) { let s = 0, n = 0; ((mapa && mapa.objects) || []).forEach((o) => { if (o.grupoId !== g) return; n++; s += (o.x * 3.1 + o.y * 7.3 + (+o.elevacao || 0) * 11 + (+o.angulo || 0) * 13 + (+o.largura || 0) + (+o.profundidade || 0) + (+o.altura || 0)) % 1e6; }); return g + ':' + n + ':' + s.toFixed(3); }
  function mostrarGrupo(eng, g, forte) {
    const T = eng && eng.THREE; if (!T || !eng.scene) return;
    let L = eng._grupo287;
    if (!g) { if (L) L.visible = false; return; }
    const mapa = eng.mapData, sig = assinatura(mapa, g);
    if (!L) { L = new T.LineSegments(new T.BufferGeometry(), new T.LineBasicMaterial({ color: COR, transparent: true, opacity: 0.9, depthTest: false, depthWrite: false })); L.renderOrder = 9998; L.frustumCulled = false; L.userData.semPick = true; L.name = 'grupo287'; eng._grupo287 = L; }
    if (L.parent !== eng.scene) eng.scene.add(L);
    if (L.userData.sig !== sig) { const r = geometriaGrupo(T, mapa, g); L.geometry.dispose(); L.geometry = r.geo; L.userData.sig = sig; L.userData.n = r.n; }
    L.material.opacity = forte ? 1 : 0.7; L.visible = true;
  }
  function instalarMotor() {
    const E = window.Engine3D; if (!E || !E.prototype || !E.prototype._updateHoverHighlight || E.prototype._updateHoverHighlight._g287) return !!(E && E.prototype._updateHoverHighlight && E.prototype._updateHoverHighlight._g287);
    const u0 = E.prototype._updateHoverHighlight;
    E.prototype._updateHoverHighlight = function () {
      const r = u0.apply(this, arguments);
      try {
        const hit = this._miraAtual, gSel = this._grupoSel287;
        const gHover = !alt && !(window.CTMontar377 && CTMontar377.modo3D()) && hit && hit.type === 'object' && hit.ref && hit.ref.grupoId ? hit.ref.grupoId : null;
        mostrarGrupo(this, gSel || gHover, !!gSel);
      } catch (e) { /* ignora */ }
      return r;
    };
    E.prototype._updateHoverHighlight._g287 = true; return true;
  }

  /* ─────────────── cartão do grupo (Modo Edição, clique sem Alt) ─────────────── */
  function operar(V, g, rotulo, fn) {
    const m = V._map, membros = GN().membros(m, g), antes = membros.map((o) => ({ o, x: o.x, y: o.y, e: o.elevacao, a: o.angulo }));
    fn(membros);
    const depois = membros.map((o) => ({ o, x: o.x, y: o.y, e: o.elevacao, a: o.angulo }));
    const aplicar = (lst) => { lst.forEach((s) => { s.o.x = s.x; s.o.y = s.y; if (s.e === undefined) delete s.o.elevacao; else s.o.elevacao = s.e; if (s.a === undefined) delete s.o.angulo; else s.o.angulo = s.a; }); return V._afterMapMutated && V._afterMapMutated(); };
    aplicar(depois);
    try { History.push({ label: rotulo, undo: () => aplicar(antes), redo: () => aplicar(depois) }); } catch (e) { /* ignora */ }
  }
  function cartaoGrupo(V, g) {
    document.exitPointerLock && document.exitPointerLock();
    const m = V._map, membros = GN().membros(m, g); if (!membros.length) return false;
    const old = document.getElementById('grupo287-card'); if (old) old.remove();
    V._engine._grupoSel287 = g;
    const c = document.createElement('div'); c.id = 'grupo287-card';
    c.style.cssText = 'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:60;min-width:290px;max-width:min(380px,92vw);background:var(--bg-elev,#1b1f27);color:var(--text,#e5e7eb);border:2px solid #a78bfa;border-radius:14px;padding:12px;box-shadow:0 10px 30px rgba(0,0,0,.5);font-size:13px';
    const des = (rot, tit) => '<button type="button" class="btn secondary block sm" disabled style="opacity:.45;margin-top:6px;cursor:not-allowed" title="' + esc(tit) + '">' + rot + '</button>';
    const tit1 = 'Vale para um objeto só — segure Alt e clique no objeto para editá-lo sozinho';
    c.innerHTML = '<div style="display:flex;align-items:center;gap:6px;margin-bottom:6px"><b style="font-size:15px">🔗</b><input type="text" data-nome value="' + esc(GN().nome(m, g)) + '" title="Nome do grupo (não repete nomes do mapa)" style="flex:1;font-weight:700"><span style="opacity:.7;white-space:nowrap">' + membros.length + ' objetos</span></div>'
      + '<div style="font-size:11.5px;opacity:.75;margin-bottom:6px">Só o que vale para o grupo inteiro está ativo. <b>Alt + clique</b> num objeto edita só ele.</div>'
      + '<details data-mover><summary class="btn secondary block sm" style="list-style:none;cursor:pointer">📐 Mover o grupo</summary><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:4px;margin-top:6px"><label>ΔX (m)<input type="number" step="0.01" value="0" data-dx style="width:100%"></label><label>ΔZ (m)<input type="number" step="0.01" value="0" data-dz style="width:100%"></label><label>ΔY (m)<input type="number" step="0.01" value="0" data-dy style="width:100%"></label></div><button type="button" class="btn sm block" data-aplicar-mover style="margin-top:4px">Aplicar</button></details>'
      + '<details data-girar style="margin-top:6px"><summary class="btn secondary block sm" style="list-style:none;cursor:pointer">🔄 Girar o grupo</summary><div style="display:flex;gap:6px;align-items:center;margin-top:6px"><label style="flex:1">Ângulo (°, em volta do centro)<input type="number" step="1" value="90" data-ang style="width:100%"></label><button type="button" class="btn sm" data-aplicar-girar>Aplicar</button></div></details>'
      + '<button type="button" class="btn secondary block sm" data-desagrupar style="margin-top:6px">⛓ Desagrupar</button>'
      + des('🔧 Modelar em 3D', tit1) + des('📐 Propriedades de um objeto', tit1) + des('📜 Scripts', tit1) + des('📋 Especificações', tit1)
      + '<button type="button" class="btn danger block sm" data-excluir style="margin-top:6px">🗑️ Excluir o grupo (' + membros.length + ')</button>'
      + '<button type="button" class="btn block sm" data-fechar style="margin-top:6px">Fechar</button>';
    (V._container || document.body).appendChild(c);
    const fechar = () => { c.remove(); if (V._engine) { V._engine._grupoSel287 = null; V._engine._hoverForcar = true; } };
    ['pointerdown', 'mousedown', 'wheel', 'keydown'].forEach((ev) => c.addEventListener(ev, (e) => e.stopPropagation()));
    c.querySelector('[data-fechar]').onclick = fechar;
    c.querySelector('[data-nome]').addEventListener('change', (e) => { const f = GN().definir(m, g, e.target.value); if (f !== e.target.value.trim()) toast('🔗 O nome pedido já existia — ficou "' + f + '".'); e.target.value = f; try { DB.saveMap(m); } catch (er) { /* ignora */ } });
    c.querySelector('[data-aplicar-mover]').onclick = () => { const dx = +c.querySelector('[data-dx]').value || 0, dz = +c.querySelector('[data-dz]').value || 0, dy = +c.querySelector('[data-dy]').value || 0; if (!dx && !dz && !dy) return; operar(V, g, 'mover o grupo', (L) => L.forEach((o) => { o.x += dx; o.y += dz; if (dy) o.elevacao = +((+o.elevacao || 0) + dy).toFixed(6); })); toast('📐 Grupo movido.'); };
    c.querySelector('[data-aplicar-girar]').onclick = () => {
      const a = (+c.querySelector('[data-ang]').value || 0) * Math.PI / 180; if (!a) return;
      operar(V, g, 'girar o grupo', (L) => { const cx = L.reduce((s, o) => s + o.x, 0) / L.length, cy = L.reduce((s, o) => s + o.y, 0) / L.length, co = Math.cos(a), si = Math.sin(a); L.forEach((o) => { const dx = o.x - cx, dy = o.y - cy; o.x = cx + dx * co - dy * si; o.y = cy + dx * si + dy * co; o.angulo = (+o.angulo || 0) + a; }); });
      toast('🔄 Grupo girado.');
    };
    c.querySelector('[data-desagrupar]').onclick = async () => {
      const L = GN().membros(m, g); L.forEach((o) => delete o.grupoId); GN().limpar(m); fechar(); await (V._afterMapMutated && V._afterMapMutated());
      try { History.push({ label: 'desagrupar', undo: () => { L.forEach((o) => { o.grupoId = g; }); return V._afterMapMutated(); }, redo: () => { L.forEach((o) => delete o.grupoId); return V._afterMapMutated(); } }); } catch (e) { /* ignora */ }
      toast('⛓ Grupo desfeito — ' + L.length + ' objetos soltos.');
    };
    const ex = c.querySelector('[data-excluir]'); let armado = false;
    ex.onclick = async () => {
      if (!armado) { armado = true; ex.textContent = '⚠️ Clique de novo para excluir os ' + membros.length + ' objetos'; setTimeout(() => { armado = false; ex.textContent = '🗑️ Excluir o grupo (' + membros.length + ')'; }, 3000); return; }
      const L = GN().membros(m, g), idx = L.map((o) => m.objects.indexOf(o)); m.objects = m.objects.filter((o) => o.grupoId !== g); fechar(); await (V._afterMapMutated && V._afterMapMutated());
      try { History.push({ label: 'excluir grupo', recuperados: L.length, undo: () => { L.forEach((o, i) => m.objects.splice(Math.min(idx[i], m.objects.length), 0, o)); return V._afterMapMutated(); }, redo: () => { m.objects = m.objects.filter((o) => o.grupoId !== g); return V._afterMapMutated(); } }); } catch (e) { /* ignora */ }
      toast('🗑️ ' + L.length + ' objetos excluídos (Ctrl+Z recupera).');
    };
    return true;
  }
  function instalarView() {
    const V = window.View3D; if (!V || typeof V._tryPick !== 'function' || V._tryPick._g287) return !!(V && V._tryPick && V._tryPick._g287);
    const t0 = V._tryPick;
    V._tryPick = function (hit, opts) {
      try { if (opts && opts.modoEdicao && hit && hit.type === 'object' && hit.ref && hit.ref.grupoId && !alt && GN()) { if (cartaoGrupo(this, hit.ref.grupoId)) return; } } catch (e) { console.warn('[Grupos 3D]', e); }
      return t0.apply(this, arguments);
    };
    V._tryPick._g287 = true; return true;
  }

  /* ─────────────── 2D: janela de propriedades de um membro aberta pela seleção do grupo ─────────────── */
  function instalarPainel2D() {
    const MV = window.MapView; if (!MV || typeof MV._openObjectPanel !== 'function' || MV._openObjectPanel._g287) return !!(MV && MV._openObjectPanel && MV._openObjectPanel._g287);
    const p0 = MV._openObjectPanel;
    MV._openObjectPanel = function (obj) {
      const r = p0.apply(this, arguments);
      const depois = (panel) => {
        try {
          panel = panel || this._panelEl; if (!panel || !obj || !obj.grupoId || !GN() || (window.Agrupar286 && Agrupar286.altNoClique())) return;
          const sel = this._toolSelection, membros = GN().membros(this._map, obj.grupoId); if (!sel || membros.filter((o) => sel.has('object:' + o.id)).length < 2) return;
          if (panel.querySelector('.grupo287-cab')) return;
          const cab = document.createElement('div'); cab.className = 'grupo287-cab';
          cab.style.cssText = 'border:1px solid #a78bfa;border-radius:10px;padding:6px 8px;margin:4px 0 8px;background:rgba(167,139,250,.10);font-size:12.5px';
          cab.innerHTML = '<div style="display:flex;align-items:center;gap:6px"><b>🔗</b><input type="text" value="' + esc(GN().nome(this._map, obj.grupoId)) + '" style="flex:1;font-weight:600" title="Nome do grupo (não repete nomes)"><span style="opacity:.7">' + membros.length + ' obj.</span></div><div style="margin-top:4px;opacity:.8">O grupo está selecionado: arrastar, setas e PageUp/PageDown movem todos. Os campos abaixo são de <b>' + esc(obj.nome || obj.tipo) + '</b> só.</div><button type="button" class="btn sm secondary" style="margin-top:4px">✎ Editar só este objeto</button>';
          const head = panel.querySelector('.map-panel-head'); if (head && head.nextSibling) head.parentNode.insertBefore(cab, head.nextSibling); else panel.prepend(cab);
          const resto = Array.from(cab.parentNode.children).filter((el) => el !== cab && !el.classList.contains('map-panel-head'));
          resto.forEach((el) => { el.dataset.grupo287 = '1'; el.style.opacity = '.45'; el.style.pointerEvents = 'none'; el.title = el.title || 'Esmaecido: o grupo está selecionado — clique em "✎ Editar só este objeto" (ou Alt + clique no objeto)'; });
          cab.querySelector('input').addEventListener('change', (e) => { const f = GN().definir(this._map, obj.grupoId, e.target.value); e.target.value = f; this._redrawDirty = true; this._saveMap('nome do grupo'); });
          cab.querySelector('button').addEventListener('click', () => { resto.forEach((el) => { el.style.opacity = ''; el.style.pointerEvents = ''; delete el.dataset.grupo287; }); cab.querySelector('button').remove(); });
        } catch (e) { /* ignora */ }
      };
      if (r && typeof r.then === 'function') r.then(depois); else depois(r);
      return r;
    };
    MV._openObjectPanel._g287 = true; return true;
  }
  const tentar = () => { const a = instalarMotor(), b = instalarView(), c = instalarPainel2D(); return a && b && c; };
  if (!tentar()) { const t = setInterval(() => { if (tentar()) clearInterval(t); }, 300); setTimeout(() => clearInterval(t), 30000); }
  window.Grupos3D287 = { mostrarGrupo, cartaoGrupo, geometriaGrupo };
})();
