/* =====================================================================================================================
 * js/mapa2d-utilidades.js — [255ª] utilidades do mapa 2D (window.Mapa2DDuplicados, window.Mapa2DNomes, window.Mapa2DRodapeDelta).
 *
 * 1) DUPLICADOS (cabeçalho do 2D, linha das ferramentas gerais, ao lado do 🧲): pedido verbatim — "deve haver uma nova opção no cabeçalho da
 *    grade do mapa 2D. Um botão para remover objetos duplicados, ou seja, com as mesmas exatas posições. Esta opção deve ter uma subopção de
 *    controle para definir se deve ser aplicado ao 'mesmo objeto, posição e forma' (mesmas exatas posições) ou simplesmente se estiver um
 *    dentro do outro em quaisquer uma de suas partes entre os objetos considerados. Por padrão, deve ficar selecionado os objetos sobrepostos
 *    na mesma exata posição. Outra opção que trabalha em conjunto é uma para aplicar a seleção feita ou ao mapa inteiro. Além do botão de
 *    remover objetos duplicados, deve ter um botão para identificar objetos duplicados."
 *      • ⧉🔍 Identificar (#tbm-dup-identificar): seleciona os duplicados (os que seriam removidos) e diz quantos/em quantos grupos.
 *      • ⧉🗑️ Remover (#tbm-dup-remover): remove-os de uma vez (Ctrl+Z desfaz).
 *      • ▾ (#tbm-dup-opcoes): Critério — "Mesmo objeto, posição e forma" (padrão) | "Sobrepostos (um dentro do outro)" (+ "só do mesmo tipo",
 *        padrão ligado); Aplicar a — "Mapa inteiro" (padrão) | "Seleção feita". Guardado em MapConfig (duplicados2DCriterio/Escopo/MesmoTipo).
 *    Vale para objetos, paredes, portas, janelas, textos, medidas da Trena e traços guia; compara só elementos do mesmo tipo de elemento, no
 *    mesmo andar e em camadas visíveis (camada bloqueada fica de fora). Em cada grupo fica o PRIMEIRO (o mais antigo na lista do mapa).
 *    Sobrepostos: as pegadas (caixas giradas) precisam se cruzar de verdade (encostar não conta) e, quando os dois têm altura, as faixas de
 *    altura também precisam se cruzar.
 * 2) NOMES (Configurações 2D › 🗺️ Mapa 2D › "Mostrar o nome dos objetos na grade"): desenhado por Desenho2DExtra.
 * 3) RODAPÉ: ΔX/ΔZ (chão) e ΔY (altura) [286ª] desde que a seleção atual foi feita, na unidade escolhida no rodapé (chamado por MapView._updateBottombarMapa).
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const MV = () => window.MapView;
  const cfg = () => (window.MapConfig && MapConfig._cache) || {};
  const toast = (t, o) => { try { Utils.toast(t, o || {}); } catch (e) { /* ignora */ } };
  const KINDS = [['object', 'objects'], ['wall', 'walls'], ['porta', 'portas'], ['janela', 'janelas'], ['text', 'textos'], ['medida2d', 'medidas2d'], ['traco2d', 'tracos2d']];
  const r4 = (v) => Math.round((+v || 0) * 1e4);
  const angN = (a) => { const t = Math.PI * 2; let x = ((+a || 0) % t + t) % t; if (x > t - 1e-4) x = 0; return Math.round(x * 1e4); };

  /* ─────────────────── geometria ─────────────────── */
  function posPortaJanela(map, el) { try { if (el.parentWallId && window.Mapping && Mapping.resolveDoorWindowPos) return Mapping.resolveDoorWindowPos(map, el); } catch (e) { /* ignora */ } return { x: +el.x || 0, y: +el.y || 0, angulo: +el.angulo || 0 }; }
  /** Pegada (retângulo girado) de um elemento: { cx, cy, hw, hd, a } em metros. */
  function pegada(map, kind, el) {
    if (kind === 'object') { const w = el.raio ? el.raio * 2 : (+el.largura || 0.5), d = el.raio ? el.raio * 2 : (+el.profundidade || +el.largura || 0.5); return { cx: +el.x || 0, cy: +el.y || 0, hw: w / 2, hd: d / 2, a: +el.angulo || 0 }; }
    if (kind === 'wall' || kind === 'medida2d' || kind === 'traco2d') {
      const dx = el.x2 - el.x1, dy = el.y2 - el.y1, L = Math.hypot(dx, dy), e = kind === 'wall' ? Math.max(0.02, +el.espessura || 0.12) : 0.02;
      return { cx: (el.x1 + el.x2) / 2, cy: (el.y1 + el.y2) / 2, hw: L / 2, hd: e / 2, a: Math.atan2(dy, dx) };
    }
    if (kind === 'porta' || kind === 'janela') { const p = posPortaJanela(map, el); return { cx: p.x, cy: p.y, hw: (+el.largura || 0.8) / 2, hd: 0.08, a: (+p.angulo || 0) + (+el.anguloExtra || 0) }; }
    return { cx: +el.x || 0, cy: +el.y || 0, hw: 0.1, hd: 0.1, a: 0 };
  }
  function cantos(p) { const c = Math.cos(p.a), s = Math.sin(p.a); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [p.cx + u * p.hw * c - v * p.hd * s, p.cy + u * p.hw * s + v * p.hd * c]); }
  /** Teste SAT entre dois retângulos girados — true só com penetração real (> 0,1 mm). */
  function sobrepoe(pa, pb) {
    const A = cantos(pa), B = cantos(pb), eixos = [];
    [pa, pb].forEach((p) => { eixos.push([Math.cos(p.a), Math.sin(p.a)], [-Math.sin(p.a), Math.cos(p.a)]); });
    for (const [ex, ey] of eixos) {
      let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
      A.forEach(([x, y]) => { const d = x * ex + y * ey; a0 = Math.min(a0, d); a1 = Math.max(a1, d); });
      B.forEach(([x, y]) => { const d = x * ex + y * ey; b0 = Math.min(b0, d); b1 = Math.max(b1, d); });
      if (Math.min(a1, b1) - Math.max(a0, b0) <= 1e-4) return false;
    }
    return true;
  }
  function faixaAltura(el) { const h = +el.altura; if (!(h > 0)) return null; const e = +el.elevacao || 0; return [e, e + h]; }

  /** Assinatura "mesmo objeto, posição e forma" (arredondada a 0,1 mm / 0,0001 rad). */
  function assinatura(map, kind, el) {
    if (kind === 'object') {
      const pts = Array.isArray(el.pontos) ? el.pontos.map((q) => r4(q.x != null ? q.x : q[0]) + ',' + r4(q.y != null ? q.y : q[1])).join(';') : '';
      return ['o', el.tipo || '', el.modelo || '', el.forma || '', el.lados || '', r4(el.x), r4(el.y), angN(el.angulo), r4(el.largura), r4(el.profundidade), r4(el.altura), r4(el.raio), r4(el.elevacao), el.piso || 0, pts].join('|');
    }
    if (kind === 'wall' || kind === 'medida2d' || kind === 'traco2d') {
      const a = r4(el.x1) + ',' + r4(el.y1), b = r4(el.x2) + ',' + r4(el.y2), ends = a < b ? a + '/' + b : b + '/' + a;
      return [kind, ends, kind === 'wall' ? r4(el.espessura) + '|' + r4(el.altura) : (el.modo || ''), el.piso || 0].join('|');
    }
    if (kind === 'porta' || kind === 'janela') { const p = posPortaJanela(map, el); return [kind, el.tipo || '', r4(p.x), r4(p.y), angN((+p.angulo || 0) + (+el.anguloExtra || 0)), r4(el.largura), r4(el.altura), el.piso || 0].join('|'); }
    if (kind === 'text') return ['t', r4(el.x), r4(el.y), el.content != null ? el.content : (el.texto || ''), el.piso || 0].join('|');
    return null;
  }

  /* ─────────────────── busca de duplicados ─────────────────── */
  /** { remover: [{kind, id}], grupos: n, considerados: n } */
  function encontrar(M, opts) {
    const map = M._map; if (!map) return { remover: [], grupos: 0, considerados: 0 };
    const R = M._renderer, criterio = opts.criterio || 'exato', mesmoTipo = opts.mesmoTipo !== false, escopo = opts.escopoKeys || null;
    const visivel = (el) => (!R || !R._layerVisible || R._layerVisible(el.layerId)) && el.visibility !== false;
    const travado = (el) => { try { return !!(M._elLayerLocked && M._elLayerLocked(el.layerId)); } catch (e) { return false; } };
    const remover = []; let grupos = 0, considerados = 0;
    KINDS.forEach(([kind, arrNome]) => {
      const arr = map[arrNome] || [];
      const cand = arr.filter((el) => el && el.id != null && (!escopo || escopo.has(kind + ':' + el.id)) && visivel(el));
      considerados += cand.length;
      if (cand.length < 2) return;
      if (criterio === 'exato') {
        const vistos = new Map(), contados = new Set();
        cand.forEach((el) => { const s = assinatura(map, kind, el); if (s == null) return; if (vistos.has(s)) { if (!travado(el)) remover.push({ kind, id: el.id }); if (!contados.has(s)) { contados.add(s); grupos++; } } else vistos.set(s, el); });
        return;
      }
      /* sobrepostos: guloso na ordem do mapa, grade espacial de 2 m para não comparar todos com todos */
      const CEL = 2, grade = new Map(), chave = (i, j) => i + ',' + j, gruposDe = new Set();
      cand.forEach((el) => {
        const p = pegada(map, kind, el), ext = Math.abs(p.hw * Math.cos(p.a)) + Math.abs(p.hd * Math.sin(p.a)), eyt = Math.abs(p.hw * Math.sin(p.a)) + Math.abs(p.hd * Math.cos(p.a));
        const i0 = Math.floor((p.cx - ext) / CEL), i1 = Math.floor((p.cx + ext) / CEL), j0 = Math.floor((p.cy - eyt) / CEL), j1 = Math.floor((p.cy + eyt) / CEL);
        let colide = null; const testados = new Set();
        for (let i = i0; i <= i1 && !colide; i++) for (let j = j0; j <= j1 && !colide; j++) {
          (grade.get(chave(i, j)) || []).forEach((k) => {
            if (colide || testados.has(k)) return; testados.add(k);
            if ((k.el.piso || 0) !== (el.piso || 0)) return;
            if (mesmoTipo && kind === 'object' && (k.el.tipo || '') !== (el.tipo || '')) return;
            const fa = faixaAltura(k.el), fb = faixaAltura(el); if (fa && fb && Math.min(fa[1], fb[1]) - Math.max(fa[0], fb[0]) <= 1e-4) return;
            if (sobrepoe(k.p, p)) colide = k;
          });
        }
        if (colide) { if (!travado(el)) remover.push({ kind, id: el.id }); gruposDe.add(colide.el.id); return; }
        const reg = { el, p }; for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const c = chave(i, j); if (!grade.has(c)) grade.set(c, []); grade.get(c).push(reg); }
      });
      grupos += gruposDe.size;
    });
    return { remover, grupos, considerados };
  }

  /* [347ª] "No mapa 2D, ao clicar no botão 'Identificar objetos duplicados' [...] em cima de cada objeto duplicado deve aparecer algum
   * identificador. Também, se for mais de uma cópia, por exemplo 3 portas exatamente no mesmo lugar, deve aparecer algum identificador
   * numérico, para destacar isso." — antes o Identificar só selecionava (o contorno da seleção não diz quantas peças estão empilhadas). Agora
   * cada grupo ganha um selo "⧉ ×N" (N = quantas peças iguais/sobrepostas há ali, contando o original) em cima dele, na grade; ×3 ou mais em
   * vermelho. O selo acompanha zoom e arraste da vista; some ao remover os duplicados, ao trocar de mapa, com Esc ou no ✕ da faixa. */
  let marcas = null;
  function gruposDe(M, o) {
    const map = M._map, R = M._renderer, out = [];
    const visivel = (el) => (!R || !R._layerVisible || R._layerVisible(el.layerId)) && el.visibility !== false;
    const escopo = o.escopo === 'selecao' && D.ultimaIdent && D.ultimaIdent.escopo ? D.ultimaIdent.escopo : null;
    KINDS.forEach(([kind, arrNome]) => {
      const cand = (map[arrNome] || []).filter((el) => el && el.id != null && (!escopo || escopo.has(kind + ':' + el.id)) && visivel(el)); if (cand.length < 2) return;
      if (o.criterio === 'exato') { const g = new Map(); cand.forEach((el) => { const s = assinatura(map, kind, el); if (s == null) return; if (!g.has(s)) g.set(s, []); g.get(s).push(el); }); g.forEach((L) => { if (L.length > 1) out.push({ kind, L }); }); return; }
      const P = cand.map((el) => pegada(map, kind, el)), pai = cand.map((_, i) => i), raiz = (i) => { while (pai[i] !== i) { pai[i] = pai[pai[i]]; i = pai[i]; } return i; };
      const CEL = 2, grade = new Map();
      cand.forEach((el, i) => { const p = P[i], k = Math.floor(p.cx / CEL) + ',' + Math.floor(p.cy / CEL); if (!grade.has(k)) grade.set(k, []); grade.get(k).push(i); });
      cand.forEach((el, i) => { const p = P[i], ci = Math.floor(p.cx / CEL), cj = Math.floor(p.cy / CEL);
        for (let a = ci - 1; a <= ci + 1; a++) for (let b = cj - 1; b <= cj + 1; b++) (grade.get(a + ',' + b) || []).forEach((j) => { if (j <= i) return; const e2 = cand[j];
          if ((e2.piso || 0) !== (el.piso || 0)) return; if (o.mesmoTipo && kind === 'object' && (e2.tipo || '') !== (el.tipo || '')) return;
          const fa = faixaAltura(el), fb = faixaAltura(e2); if (fa && fb && Math.min(fa[1], fb[1]) - Math.max(fa[0], fb[0]) <= 1e-4) return;
          if (sobrepoe(p, P[j])) pai[raiz(j)] = raiz(i); }); });
      const g = new Map(); cand.forEach((el, i) => { const r = raiz(i); if (!g.has(r)) g.set(r, []); g.get(r).push(el); }); g.forEach((L) => { if (L.length > 1) out.push({ kind, L }); });
    });
    return out.map((G) => { let x = 0, y = 0; G.L.forEach((el) => { const p = pegada(map, G.kind, el); x += p.cx; y += p.cy; }); return { kind: G.kind, n: G.L.length, x: x / G.L.length, y: y / G.L.length, nome: G.L[0].nome || G.L[0].tipo || G.kind }; });
  }
  function limparMarcas() { if (!marcas) return; marcas.host.remove(); marcas.faixa.remove(); cancelAnimationFrame(marcas.raf); document.removeEventListener('keydown', marcas.esc, true); marcas = null; }
  function marcarGrupos(M, o) {
    limparMarcas(); const G = gruposDe(M, o); if (!G.length || !M._renderer) return;
    const cv = M._renderer.canvas || (M._container && M._container.querySelector('canvas')); if (!cv || !cv.parentNode) return;
    const pai = cv.parentNode; if (getComputedStyle(pai).position === 'static') pai.style.position = 'relative';
    const host = document.createElement('div'); host.className = 'dup347'; host.style.cssText = 'position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:6';
    const LIM = 600, els = G.slice(0, LIM).map((g) => { const e = document.createElement('div'); const forte = g.n >= 3;
      e.style.cssText = 'position:absolute;transform:translate(-50%,-115%);padding:1px 6px;border-radius:9px;font:700 11px/1.35 system-ui,sans-serif;white-space:nowrap;box-shadow:0 1px 4px rgba(0,0,0,.45);border:1.5px solid #fff;color:#fff;background:' + (forte ? '#d63c3c' : '#c77dff');
      e.textContent = '⧉ ×' + g.n; e.title = g.n + ' peças (' + g.kind + ') no mesmo lugar: ' + g.nome; host.appendChild(e); return e; });
    pai.appendChild(host);
    const faixa = document.createElement('div'); faixa.className = 'dup347-faixa';
    faixa.style.cssText = 'position:absolute;left:50%;top:6px;transform:translateX(-50%);z-index:7;background:rgba(20,22,30,.9);color:#fff;border:1px solid #c77dff;border-radius:8px;padding:3px 8px;font:12px system-ui,sans-serif;pointer-events:auto';
    const n3 = G.filter((g) => g.n >= 3).length;
    faixa.innerHTML = '⧉ ' + G.length + ' grupo(s) de duplicados marcados' + (n3 ? ' · <b style="color:#ff8a8a">' + n3 + ' com 3 ou mais</b>' : '') + (G.length > LIM ? ' (mostrando ' + LIM + ')' : '') + ' <button type="button" style="margin-left:6px;border:0;background:transparent;color:#fff;cursor:pointer" title="Tirar as marcas (Esc)">✕</button>';
    faixa.querySelector('button').addEventListener('click', limparMarcas); pai.appendChild(faixa);
    const mapId = M._map.id;
    const esc = (e) => { if (e.key === 'Escape') limparMarcas(); };
    document.addEventListener('keydown', esc, true);
    const passo = () => {
      if (!marcas) return; if (!M._map || M._map.id !== mapId || !host.isConnected) { limparMarcas(); return; }
      const R = M._renderer, kx = cv.clientWidth / (cv.width || 1), ky = cv.clientHeight / (cv.height || 1), ox = cv.offsetLeft, oy = cv.offsetTop;
      G.slice(0, LIM).forEach((g, i) => { const p = R.worldToScreen(g.x, g.y); const e = els[i]; e.style.left = (ox + p.x * kx) + 'px'; e.style.top = (oy + p.y * ky) + 'px'; });
      marcas.raf = requestAnimationFrame(passo);
    };
    marcas = { host, faixa, esc, raf: 0, grupos: G }; passo();
  }
  const D = {
    ultimaIdent: null,
    opcoes() { const c = cfg(); return { criterio: c.duplicados2DCriterio === 'sobrepostos' ? 'sobrepostos' : 'exato', escopo: c.duplicados2DEscopo === 'selecao' ? 'selecao' : 'mapa', mesmoTipo: c.duplicados2DMesmoTipo !== false }; },
    /** Conjunto de chaves do escopo "Seleção feita" (lembra a seleção de antes do Identificar, para o Remover logo depois). */
    _escopo(M, o) {
      if (o.escopo !== 'selecao') return null;
      const sel = M._toolSelection || new Set(), u = this.ultimaIdent;
      if (u && M._map && u.mapId === M._map.id && u.escopo && sel.size === u.sel.size && [...sel].every((k) => u.sel.has(k))) return u.escopo;
      return new Set(sel);
    },
    encontrar(M, o) { o = Object.assign(this.opcoes(), o || {}); const escopoKeys = this._escopo(M, o); if (o.escopo === 'selecao' && (!escopoKeys || !escopoKeys.size)) return { semSelecao: true, remover: [], grupos: 0, considerados: 0 }; return Object.assign(encontrar(M, { criterio: o.criterio, mesmoTipo: o.mesmoTipo, escopoKeys }), { escopoKeys }); },
    _rotulo(o) { return (o.criterio === 'exato' ? 'mesma posição e forma' : 'sobrepostos') + (o.escopo === 'selecao' ? ', na seleção' : ', no mapa inteiro'); },
    identificar(M) {
      M = M || MV(); if (!M || !M._map) return null; const o = this.opcoes(), r = this.encontrar(M, o);
      if (r.semSelecao) { toast('⧉ Nada selecionado — selecione a área/objetos ou escolha "Mapa inteiro" nas opções (▾).', { type: 'warn', duration: 3500 }); return r; }
      if (!r.remover.length) { toast(`⧉ Nenhum duplicado encontrado (${this._rotulo(o)}).`, { type: 'ok', duration: 3000 }); return r; }
      if (!['select', 'lasso', 'ellipse', 'move-selected'].includes(M._ptool)) { try { M._setPTool('select'); } catch (e) { /* ignora */ } }
      M._selectionRegions = []; M._toolSelection = new Set(r.remover.map((x) => x.kind + ':' + x.id));
      this.ultimaIdent = { mapId: M._map.id, sel: new Set(M._toolSelection), escopo: r.escopoKeys || null };
      M._redrawDirty = true; try { M._updateToolCtx(); } catch (e) { /* ignora */ }
      try { marcarGrupos(M, o); } catch (e) { console.warn('[347ª] marcas dos duplicados', e); }
      toast(`⧉ ${r.remover.length} duplicado${r.remover.length === 1 ? '' : 's'} encontrado${r.remover.length === 1 ? '' : 's'} em ${r.grupos} grupo${r.grupos === 1 ? '' : 's'} (${this._rotulo(o)}) — ficaram selecionados (o original de cada grupo não). Use ⧉🗑️ para remover.`, { type: 'warn', duration: 5000 });
      return r;
    },
    async remover(M) {
      M = M || MV(); if (!M || !M._map) return null; const o = this.opcoes(), r = this.encontrar(M, o);
      if (r.semSelecao) { toast('⧉ Nada selecionado — selecione a área/objetos ou escolha "Mapa inteiro" nas opções (▾).', { type: 'warn', duration: 3500 }); return r; }
      if (!r.remover.length) { toast(`⧉ Nenhum duplicado para remover (${this._rotulo(o)}).`, { type: 'ok', duration: 3000 }); return r; }
      const map = M._map, mapId = map.id, antes = (window.MapaSnap341 ? MapaSnap341.instantaneo(map) : JSON.parse(JSON.stringify(map))), ids = new Map();
      r.remover.forEach((x) => { if (!ids.has(x.kind)) ids.set(x.kind, new Set()); ids.get(x.kind).add(x.id); });
      KINDS.forEach(([kind, arrNome]) => { const s = ids.get(kind); if (s && Array.isArray(map[arrNome])) map[arrNome] = map[arrNome].filter((el) => !s.has(el.id)); });
      try { if (M._formaDraft && M._formaDraft.reedit && ids.get('object') && ids.get('object').has(M._formaDraft.reedit.id)) M._formaDraft = null; } catch (e) { /* ignora */ }
      try { Mapping.recalcBounds(map); } catch (e) { /* ignora */ }
      M._selectionRegions = []; M._toolSelection = new Set(); this.ultimaIdent = null;
      limparMarcas();
      try { M._closePanel && M._closePanel(); } catch (e) { /* ignora */ }
      await M._saveMap('remover duplicados');
      try { M._externoMudou && M._externoMudou(); } catch (e) { /* ignora */ }
      M._redrawDirty = true; try { M._updateToolCtx(); } catch (e) { /* ignora */ }
      const depois = (window.MapaSnap341 ? MapaSnap341.instantaneo(map) : JSON.parse(JSON.stringify(map)));
      if (window.History) History.push({ label: `⧉ Remover ${r.remover.length} duplicado(s)`, undo: async () => { await DB.saveMap(antes); await M._reloadMapIfShowing(mapId); }, redo: async () => { await DB.saveMap(depois); await M._reloadMapIfShowing(mapId); } });
      toast(`🗑️ ${r.remover.length} duplicado${r.remover.length === 1 ? '' : 's'} removido${r.remover.length === 1 ? '' : 's'} (${this._rotulo(o)}). Ctrl+Z desfaz.`, { type: 'ok', duration: 3500 });
      return r;
    },
    /* ── popover de opções ── */
    abrirOpcoes(btn) {
      const ja = document.getElementById('tbm-dup-pop'); if (ja) { ja.remove(); return; }
      const o = this.opcoes(), pop = document.createElement('div'); pop.id = 'tbm-dup-pop';
      Object.assign(pop.style, { position: 'fixed', zIndex: 10050, background: 'var(--bg-elev, #1b1f27)', color: 'var(--text, #e5e7eb)', border: '1px solid rgba(148,163,184,.35)', borderRadius: '8px', padding: '8px 10px', boxShadow: '0 8px 24px rgba(0,0,0,.45)', font: '12px system-ui,sans-serif', maxWidth: '320px' });
      const rad = (nome, v, atual, txt, tit) => `<label style="display:flex;gap:6px;align-items:flex-start;margin:3px 0;cursor:pointer" title="${tit}"><input type="radio" name="${nome}" value="${v}"${atual === v ? ' checked' : ''} style="margin-top:2px"><span>${txt}</span></label>`;
      pop.innerHTML = '<b style="display:block;margin-bottom:4px">⧉ Duplicados — critério</b>'
        + rad('dupcrit', 'exato', o.criterio, 'Mesmo objeto, posição e forma (padrão)', 'Mesmo tipo de objeto, nas mesmas exatas coordenadas, rotação e medidas (um em cima do outro, idênticos)')
        + rad('dupcrit', 'sobrepostos', o.criterio, 'Sobrepostos (um dentro do outro em qualquer parte)', 'Basta as pegadas se cruzarem (encostar não conta); com altura nos dois, as alturas também precisam se cruzar')
        + `<label style="display:flex;gap:6px;align-items:center;margin:2px 0 6px 20px;cursor:pointer" title="No critério Sobrepostos, compara só objetos do mesmo tipo (ex.: mesa com mesa). Desmarcado: qualquer objeto sobre outro conta (cuidado: uma cadeira sob a mesa também)."><input type="checkbox" id="tbm-dup-mesmotipo"${o.mesmoTipo ? ' checked' : ''}><span>só objetos do mesmo tipo</span></label>`
        + '<b style="display:block;margin:6px 0 4px">Aplicar a</b>'
        + rad('dupesc', 'mapa', o.escopo, 'Mapa inteiro (padrão)', 'Todas as camadas visíveis do mapa (camadas bloqueadas ficam de fora)')
        + rad('dupesc', 'selecao', o.escopo, 'Seleção feita', 'Só os elementos selecionados agora na grade');
      document.body.appendChild(pop);
      const r = btn.getBoundingClientRect(); pop.style.left = Math.max(4, Math.min(window.innerWidth - 330, r.left - 120)) + 'px'; pop.style.top = (r.bottom + 6) + 'px';
      const salvar = (p) => { try { MapConfig.set(p); } catch (e) { /* ignora */ } };
      pop.querySelectorAll('input[name=dupcrit]').forEach((i) => { i.onchange = () => salvar({ duplicados2DCriterio: i.value }); });
      pop.querySelectorAll('input[name=dupesc]').forEach((i) => { i.onchange = () => salvar({ duplicados2DEscopo: i.value }); });
      pop.querySelector('#tbm-dup-mesmotipo').onchange = (e) => salvar({ duplicados2DMesmoTipo: e.target.checked });
      const fora = (ev) => { if (!pop.contains(ev.target) && ev.target !== btn && !btn.contains(ev.target)) { pop.remove(); document.removeEventListener('pointerdown', fora, true); } };
      setTimeout(() => document.addEventListener('pointerdown', fora, true), 0);
    },
  };
  D.assinatura = assinatura; D.marcas = () => marcas; D.limparMarcas = limparMarcas; D.gruposDe = gruposDe;   /* [259ª] usada pelo Assador para achar a mesma peça assada duas vezes (cópia exata) */
  window.Mapa2DDuplicados = D;
  document.addEventListener('click', (e) => {
    const t = e.target && e.target.closest ? e.target.closest('#tbm-dup-identificar,#tbm-dup-remover,#tbm-dup-opcoes') : null; if (!t) return;
    const M = MV(); if (!M || !M._map) return;
    if (t.id === 'tbm-dup-identificar') D.identificar(M); else if (t.id === 'tbm-dup-remover') D.remover(M); else D.abrirOpcoes(t);
  });

  /* ─────────────────── nomes dos objetos na grade ─────────────────── */
  const larg = new Map();
  window.Mapa2DNomes = {
    desenhar(ctx, R) {
      if (!cfg().mapa2DMostrarNomesObjetos) return; const M = MV(), map = R && R.mapData; if (!map || !M || R !== M._renderer) return;
      const z = (R.view && R.view.zoom) || 1, W = ctx.canvas.width, H = ctx.canvas.height; let n = 0;
      ctx.save(); ctx.font = '600 11px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const objs = map.objects || [];
      for (let i = 0; i < objs.length && n < 1500; i++) {
        const o = objs[i]; if (!o || !o.nome) continue;
        if (R._layerVisible && !R._layerVisible(o.layerId)) continue; if (R._pisoVisible && !R._pisoVisible(o)) continue;
        const tam = Math.max(o.raio ? o.raio * 2 : (+o.largura || 0.5), o.raio ? o.raio * 2 : (+o.profundidade || 0.5)) * z; if (tam < 22) continue;
        const s = R.worldToScreen(+o.x || 0, +o.y || 0); if (s.x < -100 || s.y < -20 || s.x > W + 100 || s.y > H + 20) continue;
        let txt = String(o.nome); const max = Math.max(48, Math.min(260, tam * 1.3));
        let w = larg.get(txt); if (w == null) { w = ctx.measureText(txt).width; if (larg.size > 5000) larg.clear(); larg.set(txt, w); }
        if (w > max) { while (txt.length > 2 && ctx.measureText(txt + '…').width > max) txt = txt.slice(0, -1); txt += '…'; w = ctx.measureText(txt).width; }
        ctx.fillStyle = 'rgba(10,12,16,.72)'; ctx.fillRect(s.x - w / 2 - 4, s.y - 8, w + 8, 16);
        ctx.fillStyle = '#f1f5f9'; ctx.fillText(txt, s.x, s.y + 0.5); n++;
      }
      ctx.restore();
    },
  };
  (window.Desenho2DExtra = window.Desenho2DExtra || []).push((ctx, R) => window.Mapa2DNomes.desenhar(ctx, R));

  /* ─────────────────── rodapé: ΔX / ΔY da seleção ─────────────────── */
  /** Ponto de referência (média dos centros) das chaves selecionadas. */
  const cacheIdx = new Map();   /* kind → { arr, len, m } — refeito só quando o array do mapa muda (o arraste muda x/y no próprio objeto) */
  function centroChaves(M, keys) {
    const map = M._map; if (!map || !keys.length) return null;
    const arrDe = (kind) => { const nome = { object: 'objects', wall: 'walls', porta: 'portas', janela: 'janelas', text: 'textos', medida2d: 'medidas2d', traco2d: 'tracos2d', itemPin: 'itens', fotoPin: 'fotos' }[kind]; const arr = map[nome] || []; const c = cacheIdx.get(kind); if (c && c.arr === arr && c.len === arr.length) return c.g; const m = new Map(); arr.forEach((el, i) => { if (el && el.id != null) m.set(String(el.id), i); });
      /* [354ª] "Sobre o objeto Texto, não aparece os deltas para ele, no rodapé" — o índice guardava o OBJETO; quem troca o objeto por uma cópia
         no mesmo lugar do array (o Texto, ao ser movido/refeito) deixava o rodapé lendo a cópia velha (Δ = 0). Agora guarda a POSIÇÃO no array
         e confere o id na leitura. */
      const g = { get: (id) => { const i = m.get(String(id)); const el = i != null ? arr[i] : null; if (el && String(el.id) === String(id)) return el; const k = arr.findIndex((x) => x && String(x.id) === String(id)); if (k >= 0) m.set(String(id), k); return k >= 0 ? arr[k] : undefined; } };
      cacheIdx.set(kind, { arr, len: arr.length, m, g }); return g; };
    let sx = 0, sy = 0, n = 0, sh = 0, nh = 0;
    const aP = +map.alturaPiso || 2.8;
    keys.forEach((k) => { const i = k.indexOf(':'), kind = k.slice(0, i), id = k.slice(i + 1);
      if (kind === 'forma') { const d = M._formaDraft; if (!d || !d.reedit || String(d.reedit.id) !== id) return; const ps = d.textoBase && M._texto3dDraftPose ? M._texto3dDraftPose(d) : null, q = ps || d;
        if (Number.isFinite(+q.x) && Number.isFinite(+q.y)) { sx += +q.x; sy += +q.y; n++; const hEl = +(d.elevacao != null ? d.elevacao : (d.reedit.ref && d.reedit.ref.elevacao)) || 0; sh += hEl + (+(d.reedit.ref && d.reedit.ref.piso) || 0) * aP; nh++; } return; }
      const el = arrDe(kind).get(id); if (!el) return;
      /* [286ª] altura (Y do 3D) de cada elemento: objeto = elevação; parede, porta e janela = elevação da base; + andar × altura do andar */
      const hEl = kind === 'object' ? +el.elevacao || 0 : (kind === 'wall' || kind === 'porta' || kind === 'janela') ? +el.elevacaoBase || 0 : null;
      if (hEl != null) { sh += hEl + (+el.piso || 0) * aP; nh++; }
      if (el.x1 != null && el.x2 != null) { sx += (el.x1 + el.x2) / 2; sy += (el.y1 + el.y2) / 2; n++; return; }
      if (kind === 'porta' || kind === 'janela') { const p = posPortaJanela(map, el); sx += p.x; sy += p.y; n++; return; }
      if (Number.isFinite(+el.x) && Number.isFinite(+el.y)) { sx += +el.x; sy += +el.y; n++; } });
    return n ? { x: sx / n, y: sy / n, h: nh ? sh / nh : 0 } : null;
  }
  function chavesSelecao(M) {
    if (M._toolSelection && M._toolSelection.size) return [...M._toolSelection];
    /* [354ª] Texto (e as outras formas) selecionado fica em "reedição" com o gizmo: o objeto sai do array do mapa até o gizmo fechar — o rodapé
       não o achava e escondia o Δ. Agora a chave 'forma:<id>' lê a posição do rascunho (a origem do Texto, como ele será gravado). */
    if (M._formaDraft && M._formaDraft.reedit && M._formaDraft.reedit.id != null) return ['forma:' + M._formaDraft.reedit.id];
    const k = M._selectedObjectId ? 'object:' + M._selectedObjectId : M._selectedWallId ? 'wall:' + M._selectedWallId : M._selectedTextId ? 'text:' + M._selectedTextId : M._selectedDoorId ? 'porta:' + M._selectedDoorId : M._selectedWindowId ? 'janela:' + M._selectedWindowId : null;
    return k ? [k] : [];
  }
  /** [332ª] "Tipo · nome" da seleção (para o rodapé) */
  function descreverSel(M, keys) {
    if (!keys || !keys.length) return ''; if (keys.length > 1) return keys.length + ' selecionados';
    const k = keys[0], i = k.indexOf(':'), kind = k.slice(0, i), id = k.slice(i + 1), m = M._map || {};
    const L = { object: 'objects', wall: 'walls', porta: 'portas', janela: 'janelas', text: 'textos', medida2d: 'medidas2d', traco2d: 'tracos2d' }[kind];
    if (kind === 'forma' && M._formaDraft && M._formaDraft.reedit && M._formaDraft.reedit.ref) return descreverSel(M, ['object:' + id]) || (M._formaDraft.reedit.ref.tipo === 'texto3d' ? 'Texto' : 'Forma');
    const el = L ? (m[L] || []).find((x) => x && x.id === id) : null; if (!el) return '';
    let tipo = { wall: 'Parede', porta: 'Porta', janela: 'Janela', text: 'Texto', medida2d: 'Medida', traco2d: 'Traço guia' }[kind] || '';
    if (kind === 'object') { const R = window.ObjDet && ObjDet.REG && ObjDet.REG[el.tipo]; tipo = (R && R.rotulo) || (window.Mapping && Mapping._labelForObjectType ? Mapping._labelForObjectType(el.tipo) : '') || el.tipo || 'Objeto'; tipo = String(tipo).split(/ [—(]/)[0]; }
    if (kind === 'porta' && window.DOOR_TYPES && DOOR_TYPES[el.tipo]) tipo = String(DOOR_TYPES[el.tipo].label || 'Porta').split(' — ')[0];
    const nome = el.nome || (kind === 'text' ? String(el.content || '').slice(0, 30) : '');
    return tipo + (nome ? ' · ' + nome : '');
  }
  const sigDe = (keys) => (keys.length > 1500 ? keys.length + '|' + keys[0] + '|' + keys[keys.length - 1] : keys.slice().sort().join('\n'));
  const RD = {
    base: null, _t: 0,
    /** Chamado por MapView._selecionarAposArraste: a base do Δ é a posição de ANTES do arraste que selecionou. */
    fixarBase(keys, centro) { if (!keys || !centro) return; this.base = { sig: sigDe([...keys]), x: centro.x, y: centro.y, h: +centro.h || 0 }; },
    centro(M, keys) { return centroChaves(M, keys); },
    atualizar(M, root) {
      if (!M || !root || !M._map) return;
      let el = root.querySelector('#bbm-sel-delta');
      if (!el) { const ref = root.querySelector('#bbm-coords-readout'); if (!ref) return; el = document.createElement('span'); el.id = 'bbm-sel-delta'; el.className = 'bbm-field bbm-sel-delta hidden'; el.title = 'Variação de posição (X, Z e altura Y) da seleção desde que ela foi selecionada — na unidade escolhida à esquerda'; ref.insertAdjacentElement('afterend', el); }
      const keys = M._navMode ? [] : chavesSelecao(M); if (!keys.length) { el.classList.add('hidden'); const et0 = root.querySelector('#bbm-sel-tipo'); if (et0) et0.classList.add('hidden'); this.base = null; return; }
      const sig = sigDe(keys), c = centroChaves(M, keys);
      if (!c) { el.classList.add('hidden'); return; }
      if (!this.base || this.base.sig !== sig) this.base = { sig, x: c.x, y: c.y, h: c.h };
      if (this.base.h == null) this.base.h = c.h;
      /* [260ª] Pedido: "os valores de delta X e delta Y de deslocamento de um objeto ou grupo de objetos deve ser até o limite de snap do
         mapa. Não deve ser arredondado para apenas 2 casas decimais, como está sendo feito, atualmente." — as casas decimais agora vêm do
         passo de snap em vigor (🧲 da grade ou, com ele desligado, o limite do mapa = passo da grade de pontos no zoom máximo). */
      const passo = this.passoSnap(M), lim = passo > 0 ? passo / 2 : 5e-7;
      /* [286ª] "Deve ser delta X e delta Z, pois o Y é a altura no 3D" + "deve aparecer delta Y (que é a altura)": o eixo vertical da planta é o Z do
         3D; ΔY = variação da altura (elevação) — PageUp/PageDown sobem/descem a seleção (js/altura-y.js). */
      const dx = c.x - this.base.x, dz = c.y - this.base.y, dh = (+c.h || 0) - (+this.base.h || 0), f = (v) => { const a = Math.abs(v) < lim ? 0 : v; return (a > 0 ? '+' : a < 0 ? '−' : '') + this.formatar(M, Math.abs(a), passo); };
      el.title = 'Variação de posição da seleção desde que ela foi selecionada: X e Z no chão (a planta) e Y = altura (PageUp/PageDown sobem e descem; Shift = 10×) — na unidade escolhida à esquerda, com a precisão do snap em vigor (' + this.formatar(M, passo, passo) + ')';
      el.textContent = `ΔX: ${f(dx)} ΔZ: ${f(dz)} ΔY: ${f(dh)}`; el.classList.remove('hidden');
      /* [332ª] "ao clicar em um objeto na grade do mapa 2D, os deltas aparecem de imediato no rodapé. Deve aparecer também o tipo de objeto
         selecionado (por exemplo, mesa, parede, viga, monitor, etc) e o seu nome." — logo antes dos Δ: "Tipo · nome" (1 elemento) ou
         "N selecionados" */
      let et = root.querySelector('#bbm-sel-tipo');
      if (!et) { et = document.createElement('span'); et.id = 'bbm-sel-tipo'; et.className = 'bbm-field bbm-sel-tipo'; et.style.cssText = 'max-width:320px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600'; el.parentNode.insertBefore(et, el); }
      const tx = descreverSel(M, keys); et.textContent = tx; et.title = tx; et.classList.toggle('hidden', !tx);
    },
  };
  /** [260ª] precisão = limite de snap do mapa (passo da grade de pontos no zoom máximo, ou o valor fixo de Configurações 2D › 🧲 Snap da
   *  grade 2D › "Snap padrão no zoom máximo"); se o 🧲 da grade estiver num passo ainda mais fino, vale ele. Sem nenhum, 0,1 mm. */
  RD.passoSnap = function (M) {
    let lim = 0, g = 0;
    try { lim = M._renderer && M._renderer.passoZoomMax ? +M._renderer.passoZoomMax() || 0 : 0; } catch (e) { lim = 0; }
    if (!(lim > 0)) { try { lim = M._renderer && M._renderer._gridDotStepAtMaxZoomMeters ? +M._renderer._gridDotStepAtMaxZoomMeters() || 0 : 0; } catch (e) { lim = 0; } }
    if (M._gridSnap && M._gridSnapMeters > 0) g = +M._gridSnapMeters;
    const p = lim > 0 && g > 0 ? Math.min(lim, g) : (lim || g);
    return p > 0 ? p : 0.0001;
  };
  /** [260ª] casas decimais para representar exatamente múltiplos de `passo` numa unidade (passo já convertido); máx. 6. */
  RD.casas = function (passoUn) { if (!(passoUn > 0)) return 2; for (let k = 0; k <= 6; k++) { const q = passoUn * Math.pow(10, k); if (Math.abs(q - Math.round(q)) < 1e-6 * Math.max(1, q)) return k; } return 6; };
  /** [260ª] comprimento formatado na unidade do rodapé com as casas do passo de snap (cm abaixo de 1 m, m acima; polegadas; pixels). */
  RD.formatar = function (M, m, passo) {
    const u = M._displayUnit;
    if (u === 'pixels') return M._formatLength ? M._formatLength(m) : Math.round(m) + 'px';
    if (u === 'polegadas') { const k = Math.ceil(-Math.log10(passo * 39.3701) - 1e-9); return (m * 39.3701).toFixed(Math.max(2, Math.min(6, k))) + 'pol'; }   /* passo em polegadas não é exato: casas pela ordem de grandeza */
    if ((Math.abs(m) < 1 && u !== 'metros') || u === 'centimetros') return (m * 100).toFixed(this.casas(passo * 100)) + 'cm';   /* [366ª] só cm / só m */
    return m.toFixed(this.casas(passo)) + 'm';
  };
  window.Mapa2DRodapeDelta = RD;
})();
