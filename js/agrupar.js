/* =====================================================================================================================
 * js/agrupar.js — [286ª rodada, 24/10/2026] AGRUPAR / DESAGRUPAR OBJETOS ("objeto agrupado").
 *
 * Pedido: "Deve ser possível agrupá-los para que façam parte de um 'objeto agrupado'. O 'agrupar' e o 'desagrupar' deve ser uma operação
 * bastante simples."
 *   • Mapa 2D, ferramenta Selecionar / Laço / Elipse: com 2 ou mais objetos selecionados aparece "🔗 Agrupar" na barra da ferramenta (ou
 *     Ctrl+G); com algum objeto agrupado na seleção, "⛓ Desagrupar" (ou Ctrl+Shift+G). Ctrl+Z desfaz os dois.
 *   • Um grupo se comporta como um objeto só: clicar em qualquer membro seleciona o grupo inteiro (Alt + clique pega só aquele membro),
 *     arrastar/setas/copiar/colar levam todos juntos e o contorno tracejado do grupo aparece em volta deles.
 *   • Usa o grupo que o app já tinha (`obj.grupoId`, o "ligar objetos" do Modelador — Mapping.linkObjects/unlinkObject/groupMembers): o
 *     arraste no 2D e o Modelador 3D já tratavam os membros juntos; agora há um jeito direto de criar e desfazer.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const MV = window.MapView; if (!MV) return;
  const toast = (m, t) => { try { Utils.toast(m, { type: t || 'ok' }); } catch (e) { /* ignora */ } };
  const novoId = () => 'grp_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  let altNoClique = false;
  document.addEventListener('pointerdown', (e) => { altNoClique = !!e.altKey; }, true);

  /* [287ª] NOME DO GRUPO — "Deve ser possível acessar e editar o nome do grupo. Deve estar sujeito ao sistema de não repetição de nomes."
     map.grupos287 = { [grupoId]: { nome } }. Os nomes de grupo entram na lista de nomes da cena (Mapping._allSceneNames), então nem um grupo
     nem um objeto pode repetir o nome do outro (o sufixo .001, .002… é acrescentado como nos objetos). */
  const GN = {
    nome(m, g) { const r = m && m.grupos287 && m.grupos287[g]; return (r && r.nome) || 'Grupo'; },
    unico(m, desejado, gAtual) {
      const d = String(desejado || '').trim() || 'Grupo', atual = gAtual && m.grupos287 && m.grupos287[gAtual] && m.grupos287[gAtual].nome;
      if (atual === d) return d;
      const usados = new Set((window.Mapping && Mapping._allSceneNames ? Mapping._allSceneNames(m) : []).filter((n) => n !== atual));
      if (!usados.has(d)) return d;
      const mm = d.match(/^(.*)\.(\d+)$/), base = mm ? mm[1] : d; let n = mm ? +mm[2] + 1 : 1, nome;
      do { nome = base + '.' + String(n).padStart(3, '0'); n++; } while (usados.has(nome));
      return nome;
    },
    definir(m, g, nome) { m.grupos287 = m.grupos287 || {}; const final = this.unico(m, nome, g); m.grupos287[g] = Object.assign({}, m.grupos287[g] || {}, { nome: final }); return final; },
    membros(m, g) { return todosEls(m).filter((o) => o.grupoId === g); },
    limpar(m) { if (!m || !m.grupos287) return; const vivos = new Set(todosEls(m).map((o) => o.grupoId).filter(Boolean)); Object.keys(m.grupos287).forEach((g) => { if (!vivos.has(g)) delete m.grupos287[g]; }); },
  };
  (function nomesNaCena() {
    const M = window.Mapping; if (!M || !M._allSceneNames || M._allSceneNames._g287) { if (!M) setTimeout(nomesNaCena, 300); return; }
    const a0 = M._allSceneNames; M._allSceneNames = function (map) { const r = a0.apply(this, arguments); try { if (map && map.grupos287) Object.values(map.grupos287).forEach((x) => { if (x && x.nome) r.push(x.nome); }); } catch (e) { /* ignora */ } return r; }; M._allSceneNames._g287 = true;
  })();

  /* [326ª] "Ao selecionar mais de um elemento, deve aparecer o botão 'agrupar', no cabeçalho da grade do mapa 2D, quando as ferramentas de
     seleção estão ativas. Fiz um teste, coloquei um parede encima da outra e um vão entre elas. Neste vão coloquei um peitoril. Depois
     selecionei os 3 objetos, porém o botão 'agrupar' não apareceu. Usei o atalho CTRL+G, porém apareceu a mensagem 'Selecione dois ou mais
     objetos para agrupar', sendo que [...] tinha o texto '3 selecionados...'." — CAUSA: o grupo só contava OBJETOS (chaves "object:"); as
     paredes da seleção ("wall:") ficavam de fora. Agora entram objetos, paredes, portas e janelas (o mesmo grupoId em cada um). */
  const TIPOS_EL = [['object', 'objects'], ['wall', 'walls'], ['porta', 'portas'], ['janela', 'janelas']];
  function todosEls(m) { return TIPOS_EL.flatMap(([, c]) => ((m && m[c]) || [])); }
  /** elementos da seleção atual: [{ kind, el }] */
  function elsSelecionados(M) {
    const m = M._map; if (!m) return [];
    const ids = {}; TIPOS_EL.forEach(([k]) => { ids[k] = new Set(); });
    if (M._toolSelection && M._toolSelection.size) M._toolSelection.forEach((key) => { const i = String(key).indexOf(':'); if (i < 0) return; const k = key.slice(0, i); if (ids[k]) ids[k].add(key.slice(i + 1)); });
    else if (M._selectedObjectId) ids.object.add(String(M._selectedObjectId));
    return TIPOS_EL.flatMap(([k, c]) => ((m[c]) || []).filter((o) => ids[k].has(String(o.id))).map((el) => ({ kind: k, el })));
  }
  const chaveDe = (m, el) => { for (const [k, c] of TIPOS_EL) if ((m[c] || []).includes(el)) return k + ':' + el.id; return 'object:' + el.id; };
  /** objetos da seleção atual (chaves "object:id" ou o objeto do painel) */
  function objsSelecionados(M) {
    const m = M._map; if (!m) return [];
    const ids = new Set();
    if (M._toolSelection && M._toolSelection.size) M._toolSelection.forEach((k) => { if (k.indexOf('object:') === 0) ids.add(k.slice(7)); });
    else if (M._selectedObjectId) ids.add(String(M._selectedObjectId));
    return (m.objects || []).filter((o) => ids.has(String(o.id)));
  }
  function aplicarGrupos(M, mudancas, rotulo) {
    const aplicar = (campo) => { mudancas.forEach((c) => { const v = c[campo]; if (v == null) delete c.o.grupoId; else c.o.grupoId = v; }); M._redrawDirty = true; try { M._saveMap(rotulo); } catch (e) { /* ignora */ } try { M._updateToolCtx && M._updateToolCtx(); } catch (e) { /* ignora */ } };
    aplicar('depois');
    try { if (window.History && History.push) History.push({ label: rotulo, undo: () => aplicar('antes'), redo: () => aplicar('depois') }); } catch (e) { /* ignora */ }
  }
  MV.agruparSelecao286 = function () {
    const objs = elsSelecionados(this).map((q) => q.el); if (objs.length < 2) { toast('Selecione 2 ou mais elementos para agrupar.', 'warn'); return false; }
    { const gs = new Set(objs.map((o) => o.grupoId || '∅')); if (gs.size === 1 && !gs.has('∅')) { toast('🔗 Estes elementos já formam um grupo.', 'warn'); return false; } }   /* [289ª] Ctrl+G com o grupo já formado: nada a fazer */
    const g = novoId(), m = this._map;
    /* membros de grupos que já existiam entram também (o grupo novo engloba os antigos inteiros) */
    const antigos = new Set(objs.map((o) => o.grupoId).filter(Boolean)), todos = new Set(objs);
    todosEls(m).forEach((o) => { if (o.grupoId && antigos.has(o.grupoId)) todos.add(o); });
    const nomeG = GN.definir(m, g, 'Grupo');   /* [287ª] Grupo, Grupo.001, … (sem repetir nenhum nome da cena) */
    aplicarGrupos(this, [...todos].map((o) => ({ o, antes: o.grupoId || null, depois: g })), 'Agrupar ' + todos.size + ' elementos');
    this._toolSelection = new Set([...todos].map((o) => chaveDe(m, o)));
    toast('🔗 "' + nomeG + '": ' + todos.size + ' elementos agrupados — clicar em qualquer um seleciona o grupo (Alt + clique = só um); Ctrl+Shift+G desagrupa.');
    return true;
  };
  MV.desagruparSelecao286 = function () {
    const objs = elsSelecionados(this).map((q) => q.el), m = this._map, gs = new Set(objs.map((o) => o.grupoId).filter(Boolean));
    if (!gs.size) { toast('Nenhum elemento agrupado na seleção.', 'warn'); return false; }
    const membros = todosEls(m).filter((o) => o.grupoId && gs.has(o.grupoId));
    aplicarGrupos(this, membros.map((o) => ({ o, antes: o.grupoId, depois: null })), 'Desagrupar ' + membros.length + ' elementos');
    toast('⛓ ' + gs.size + ' grupo(s) desfeito(s) — ' + membros.length + ' objetos soltos.');
    return true;
  };

  /* barra da ferramenta de seleção: botões + seleção do grupo inteiro ao clicar num membro */
  const u0 = MV._updateToolCtx;
  if (typeof u0 === 'function') MV._updateToolCtx = function () {
    const r = u0.apply(this, arguments);
    try {
      if (!this._map || this._navMode || !/^(select|lasso|ellipse)$/.test(this._ptool || '')) return r;
      /* expande para o grupo inteiro (Alt + clique = só o membro) */
      if (!altNoClique && this._toolSelection && this._toolSelection.size) {
        const objs = elsSelecionados(this).map((q) => q.el), gs = new Set(objs.map((o) => o.grupoId).filter(Boolean));
        if (gs.size) { let mudou = false; todosEls(this._map).forEach((o) => { if (o.grupoId && gs.has(o.grupoId)) { const k = chaveDe(this._map, o); if (!this._toolSelection.has(k)) { this._toolSelection.add(k); mudou = true; } } }); if (mudou) { this._redrawDirty = true; return this._updateToolCtx.apply(this, arguments); } }
      }
      const el = document.getElementById('map-toolctx'); if (!el || el.querySelector('#toolctx-agrupar286')) return r;
      const objs = elsSelecionados(this).map((q) => q.el), temGrupo = objs.some((o) => o.grupoId);
      if (objs.length < 2 && !temGrupo) return r;
      /* [289ª] "Ao agrupar objetos e, depois, selecionar eles, não deve aparecer o botão 'Agrupar' [...] Só deve aparecer se, dentre os objetos
         selecionados, algum ainda não faz parte do grupo" (como Fundir/Desfundir): todos do MESMO grupo → só Desagrupar e o nome */
      const gsSel = new Set(objs.map((o) => o.grupoId || '∅')), jaAgrupados = gsSel.size === 1 && !gsSel.has('∅');
      const html = (objs.length >= 2 && !jaAgrupados ? '<button class="icon-btn" id="toolctx-agrupar286" title="Agrupar os objetos selecionados num objeto agrupado (Ctrl+G). Clicar em qualquer membro seleciona o grupo; Alt + clique pega só um">🔗 Agrupar</button>' : '<span id="toolctx-agrupar286" hidden></span>')
        + (temGrupo ? '<button class="icon-btn" id="toolctx-desagrupar286" title="Desfaz o(s) grupo(s) da seleção (Ctrl+Shift+G) — os objetos ficam soltos, no mesmo lugar">⛓ Desagrupar</button>' : '')
        /* [287ª] nome do grupo (um só grupo na seleção): editável, sem repetir nomes */
        + (() => { const gs = [...new Set(objs.map((o) => o.grupoId).filter(Boolean))]; if (gs.length !== 1) return ''; const nm = GN.nome(this._map, gs[0]); return '<label class="icon-btn" style="display:inline-flex;align-items:center;gap:4px" title="Nome do grupo (não repete o nome de nenhum objeto ou grupo do mapa: se existir, ganha .001, .002…)">🔗 <input type="text" id="toolctx-grupo-nome287" value="' + nm.replace(/"/g, '&quot;') + '" style="width:120px;font-size:12px"></label>'; })();
      el.insertAdjacentHTML('beforeend', html);
      el.querySelector('button#toolctx-agrupar286')?.addEventListener('click', () => this.agruparSelecao286());
      el.querySelector('#toolctx-desagrupar286')?.addEventListener('click', () => this.desagruparSelecao286());
      el.querySelector('#toolctx-grupo-nome287')?.addEventListener('change', (e) => { const g = [...new Set(elsSelecionados(this).map((q) => q.el.grupoId).filter(Boolean))][0]; if (!g) return; const antes = GN.nome(this._map, g), final = GN.definir(this._map, g, e.target.value); e.target.value = final; this._redrawDirty = true; this._saveMap('nome do grupo'); if (final !== String(e.target.value).trim() || final !== antes) toast('🔗 Grupo: "' + final + '"' + (final !== String(e.target.value).trim() ? ' (o nome pedido já existia — sufixo ajustado)' : '')); try { History.push({ label: 'renomear grupo', undo: () => { this._map.grupos287[g].nome = antes; this._saveMap(); this._updateToolCtx(); }, redo: () => { this._map.grupos287[g].nome = final; this._saveMap(); this._updateToolCtx(); } }); } catch (er) { /* ignora */ } });
    } catch (e) { console.warn('[Agrupar 286]', e); }
    return r;
  };
  document.addEventListener('keydown', (e) => {
    if (!(e.ctrlKey || e.metaKey) || (e.key || '').toLowerCase() !== 'g') return;
    const M = window.MapView, c = document.getElementById('map-canvas'); if (!M || !M._map || M._navMode || !c || c.offsetParent === null) return;
    const t = e.target; if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    e.preventDefault(); e.stopPropagation();
    if (e.shiftKey) M.desagruparSelecao286(); else M.agruparSelecao286();
  }, true);

  /* contorno tracejado em volta de cada grupo que tenha algum membro selecionado */
  (window.Desenho2DExtra = window.Desenho2DExtra || []).push((ctx, R) => {
    const M = window.MapView, m = R && (R.mapData || R._map); if (!M || !m || !M._toolSelection || !M._toolSelection.size) return;
    const gs = new Set(); elsSelecionados(M).forEach((q) => { if (q.el.grupoId) gs.add(q.el.grupoId); }); if (!gs.size) return;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.setLineDash([6, 4]); ctx.strokeStyle = '#a78bfa'; ctx.lineWidth = 1.5;
    gs.forEach((g) => {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      (m.objects || []).forEach((o) => { if (o.grupoId !== g) return; const r = Math.max(+o.largura || 0.4, +o.profundidade || 0.4) / 2 + 0.05; x0 = Math.min(x0, o.x - r); x1 = Math.max(x1, o.x + r); y0 = Math.min(y0, o.y - r); y1 = Math.max(y1, o.y + r); });
      (m.walls || []).forEach((w) => { if (w.grupoId !== g) return; const r = (+w.espessura || 0.12) / 2 + 0.05; [[w.x1, w.y1], [w.x2, w.y2]].forEach(([x, y]) => { x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); y0 = Math.min(y0, y - r); y1 = Math.max(y1, y + r); }); });   /* [326ª] */
      [...(m.portas || []), ...(m.janelas || [])].forEach((d) => { if (d.grupoId !== g || d.x == null) return; const r = (+d.largura || 0.8) / 2 + 0.05; x0 = Math.min(x0, d.x - r); x1 = Math.max(x1, d.x + r); y0 = Math.min(y0, d.y - r); y1 = Math.max(y1, d.y + r); });
      if (!Number.isFinite(x0)) return; const a = R.worldToScreen(x0, y0), b = R.worldToScreen(x1, y1);
      const sx = Math.min(a.x, b.x) - 4, sy = Math.min(a.y, b.y) - 4, w = Math.abs(b.x - a.x) + 8, h = Math.abs(b.y - a.y) + 8;
      ctx.strokeRect(sx, sy, w, h); ctx.setLineDash([]); ctx.fillStyle = '#a78bfa'; ctx.font = '600 11px system-ui,sans-serif'; ctx.fillText('🔗 ' + GN.nome(m, g), sx, sy - 4); ctx.setLineDash([6, 4]);
    });
    ctx.restore();
  });
  window.Agrupar286 = { objsSelecionados, elsSelecionados, GN, altNoClique: () => altNoClique };
  window.GruposNome287 = GN;
})();
