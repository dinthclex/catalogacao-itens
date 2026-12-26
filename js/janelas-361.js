/* js/janelas-361.js — [361ª, lote D] JANELAS: VIDRO TROCÁVEL EM TODAS, FOLHA FIXA ↔ QUE ABRE, VENEZIANA DA JANELA 13 (FUNDO OPCIONAL E ALETAS),
 * GRADE ONDE FALTAVA E O EDITOR DAS FOLHAS DA JANELA 16 (window.Janelas361).
 *
 * Pedidos (verbatim):
 *  • "Sobre o objeto Janela, deve ser possível trocar o vidro (liso, fosco, canelado) de todas as janelas. Deve ser possível transformar uma folha
 *    que não abre em uma folha que abre e vice versa."
 *  • "Sobre o objeto janela 13, a folha preta atrás deve ser opcional, por padrão desativada. Deve se ter um controle das aletas da veneziana, o seu
 *    ângulo, dimensões e formatos."
 *  • "Sobre o objeto Janela 16, ao mudar as alturas das folhas as demais devem ser ajustadas. [...] quando há 3 folhas, ao ajustar a folha de cima e
 *    depois na sequência a folha de baixo, a do meio é que deve ser ajustada; [...] ao ajustar a folha de cima e depois na sequência a folha do
 *    meio, a de baixo é que deve ser ajustada. [...] Interprete, implemente e explique-me qual é essa lógica. Faça uma sistemática interativa e
 *    intuitiva [...] clicar e arrastar tendo uma representação na janela de propriedades. Deve-se poder destacar essa representação em uma janela
 *    à parte, clicar e arrastar nela, poder aumentar o tamanho da janela, dar snap em múltiplos de valores. [...] ao clicar e arrastar a haste
 *    entre duas folhas, apenas as duas folhas envolvidas terem suas altura alteradas, sem mexer na outra até que se atinja o limite. [...] setas
 *    do teclado e aqueles botões de incremento e decremento [...] botão de restaurar [...] Um botão para deixar uniforme [...] As alterações dos
 *    ajustes devem ser de imediato, não apenas quando o campo perde o foco."
 *  • "Ao ativar a opção 'Grade de proteção' (na janela de propriedades do objeto janela), nada aconteceu (a grade não apareceu)."
 *
 * A LÓGICA DAS FOLHAS (Janela 16): "ajusta a que NÃO está entre as duas últimas alteradas". A soma das alturas é fixa (a altura útil da janela);
 * quem compensa é a folha que você não mexeu por último: mexeu na de cima e depois na de baixo → a do meio compensa; na de cima e depois na do
 * meio → a de baixo. Na 1ª mexida (sem histórico) compensa a vizinha do meio (ou a de cima, se mexeu na do meio). Se a que compensa chega ao
 * mínimo (5 cm), o resto sai da outra. Com 2 folhas, compensa sempre a outra. Arrastando a HASTE entre duas folhas, só essas duas mudam.
 *
 * O QUE HOUVE COM A GRADE: as Janelas 13 a 17 têm construtores próprios (359ª/360ª) que não chamavam a grade (as outras 15 desenhavam). Agora
 * desenham (Janelas 13–16 e a nova, em js/janelas-359.js; Janela 17 aqui).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const MV = () => window.MapView, V3 = () => window.View3D, J59 = () => window.Janelas359, JF = () => window.JanelasFolhas333;
  const num = (v, d) => (v !== '' && v != null && Number.isFinite(+v) ? +v : d), cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const vg = (v) => String(+(+v).toFixed(1)).replace('.', ',');
  const VIDROS = [['', 'O do modelo'], ['liso', 'Liso (transparente)'], ['fosco', 'Fosco'], ['canelado', 'Canelado']];
  const FIXOS_VIDRO = { aluminio_canelado359: 1, aluminio_liso359: 1, aluminio_transp361: 1 };

  /* ═════════════ vidro trocável (pós-montagem, em qualquer tipo) ═════════════ */
  const _tex = {};
  function texCan(T) { if (_tex.c) return _tex.c; const cv = document.createElement('canvas'); cv.width = 64; cv.height = 8; const g = cv.getContext('2d'); for (let x = 0; x < 64; x++) { const v = Math.round(200 + 55 * Math.cos((x / 64) * Math.PI * 8)); g.fillStyle = 'rgb(' + v + ',' + v + ',' + Math.min(255, v + 6) + ')'; g.fillRect(x, 0, 1, 8); } const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; _tex.c = t; return t; }
  function ehVidro(m) {
    const mt = m.material; if (!m.isMesh || !mt || Array.isArray(mt) || !mt.transparent || mt.opacity == null || mt.opacity < 0.05 || (mt.color && mt.color.getHex && mt.color.getHex() === 0xf2ede0)) return false;   /* vidro = transparente e fino (o papel cobrindo não) */
    if (!m.geometry) return false; if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); const s = m.geometry.boundingBox.getSize(new (m.geometry.boundingBox.min.constructor)());
    const d = [s.x * Math.abs(m.scale.x), s.y * Math.abs(m.scale.y), s.z * Math.abs(m.scale.z)].sort((a, b) => a - b); return d[0] < 0.025 && d[1] > 0.08;
  }
  function trocarVidro(engine, el, raizes) {
    const tipo = el.vidro361; if (!tipo || engine.mode === 'wireframe') return 0; const T = engine.THREE; let n = 0;
    raizes.forEach((r) => r.traverse((m) => {
      if (!ehVidro(m)) return; const bb = m.geometry.boundingBox, w = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) * Math.abs(m.scale.x || 1);
      let mat;
      if (tipo === 'liso') mat = new T.MeshStandardMaterial({ color: 0xcfe6ef, transparent: true, opacity: 0.3, roughness: 0.05, metalness: 0.1, side: T.DoubleSide, depthWrite: false });
      else if (tipo === 'fosco') mat = new T.MeshStandardMaterial({ color: 0xe6edf0, transparent: true, opacity: 0.86, roughness: 1, metalness: 0, side: T.DoubleSide, depthWrite: false });
      else { const tx = texCan(T).clone(); tx.needsUpdate = true; tx.repeat.set(Math.max(1, w / 0.08), 1); mat = new T.MeshStandardMaterial({ color: 0xdfe9ee, map: tx, transparent: true, opacity: 0.78, roughness: 0.25, metalness: 0.05, side: T.DoubleSide, depthWrite: false }); }
      m.material = mat; m.userData.vidro361 = tipo; n++;
    }));
    return n;
  }
  /* ═════════════ gancho no motor: vidro, folhas fixas, grade da Janela 17 ═════════════ */
  function instalar() {
    const E = window.Engine3D; if (!E || !E.prototype || !E.prototype._buildDoorOrWindowMesh || !JF()) return false; if (E.prototype._j361) return true; E.prototype._j361 = true;
    const b0 = E.prototype._buildDoorOrWindowMesh;
    E.prototype._buildDoorOrWindowMesh = function (el, kind, mapData) {
      if (kind !== 'janela' || !el || !this._group) return b0.apply(this, arguments);
      const antes = this._group.children.length, r = b0.apply(this, arguments);
      try {
        const novos = this._group.children.slice(antes);
        if (el.vidro361) trocarVidro(this, el, novos);
        const rt = this._jf333 && this._jf333.get(el.id);
        if (rt && Array.isArray(el.fixas361) && el.fixas361.length) rt.folhas.forEach((fo, i) => { if (el.fixas361.indexOf(i) >= 0) { fo.max = 0; fo.fixa361 = true; } });
        if (el.grade && el.tipo === 'bandeiras_ac360') {
          const raiz = novos.find((n) => n.userData && n.userData.abertura331 && n.userData.abertura331.id === el.id); const tp = (window.WINDOW_TYPES || {})[el.tipo] || {}, pr = tp.preset || {};
          if (raiz && !raiz.userData.grade361) { raiz.userData.grade361 = true; const W = +el.largura || pr.largura || 1.975, H = +el.altura || pr.altura || 0.89, par = el.parentWallId ? (mapData.walls || []).find((w) => w.id === el.parentWallId) : null, esp = Math.max(0.05, (par && +par.espessura) || 0.15);
            const G = JF().grade(this, el, raiz, W, H, esp, rt ? rt.folhas : [], 0); const pk = (this.pickables || []).find((p) => p && p.type === 'janela' && p.ref === el); if (pk && G) G.traverse((m) => { if (m.isMesh) { m.userData.pick = pk; this._pickMeshes.push(m); } }); }
        }
      } catch (e) { console.warn('[Janelas 361]', e); }
      return r;
    };
    return true;
  }
  (function tentar(n) { if (!instalar() && n < 160) setTimeout(() => tentar(n + 1), 250); })(0);

  /* ═════════════ salvar e refazer ═════════════ */
  function copias(id) { const out = new Set(); [MV() && MV()._map, V3() && V3()._map, V3() && V3()._engine && V3()._engine.mapData].forEach((m) => { const j = m && (m.janelas || []).find((x) => x && x.id === id); if (j) out.add(j); }); return [...out]; }
  const ctxDe = (pn) => (pn._ctxHist || (pn.classList.contains('v3d-abertura-props') && V3()) || MV());
  let tRef = 0;
  function salvar(j, patch, rotulo, ctx, lento) {
    copias(j.id).concat([j]).forEach((x) => Object.keys(patch).forEach((k) => { if (patch[k] == null) delete x[k]; else x[k] = JSON.parse(JSON.stringify(patch[k])); }));
    const refaz = () => { try { ctx && ctx._saveMap && ctx._saveMap(rotulo); } catch (e) { /* ignora */ } try { if (MV()) MV()._redrawDirty = true; } catch (e) { /* ignora */ }
      try { const E = V3() && V3()._engine; const je = E && ((E.mapData && E.mapData.janelas) || []).find((x) => x.id === j.id); if (je && E.rebuildAberturaIncremental) E.rebuildAberturaIncremental('janela', je, [je.parentWallId]); } catch (e) { /* ignora */ } };
    clearTimeout(tRef); if (lento) tRef = setTimeout(refaz, 140); else refaz();
  }

  /* ═════════════ painel: vidro, folhas que abrem, aletas ═════════════ */
  function htmlSecao(j) {
    const op = (v, t, a) => '<option value="' + v + '"' + (a === v ? ' selected' : '') + '>' + t + '</option>';
    let h = '<div class="map-panel-section-title">🪟 Vidro e folhas</div>'
      + '<label class="map-panel-field" title="Troca o vidro de todas as folhas e partes fixas desta janela (todos os tipos)"><span>Vidro</span><select class="j361-vidro">' + VIDROS.map(([v, t]) => op(v, t, j.vidro361 || '')).join('') + '</select></label>';
    if (FIXOS_VIDRO[j.tipo]) h += '<label class="map-panel-field" title="O vidro fixo vira uma folha maxim-ar (caixilho próprio, eixo em cima; E / duplo clique abre e fecha)"><span>O vidro abre (maxim-ar)</span><input type="checkbox" class="j361-abre"' + (j.abre361 ? ' checked' : '') + '></label>';
    else if (j.tipo === 'aluminio_vertical359' && J59()) { const c = J59().cfgV(j); h += '<div style="font-size:12px;margin:2px 0">Folhas que abrem (maxim-ar):</div><div style="display:flex;gap:8px;flex-wrap:wrap">' + Array.from({ length: c.folhas }, (_, i) => '<label style="font-size:12px"><input type="checkbox" class="j361-va" data-i="' + i + '"' + (c.abre[i] ? ' checked' : '') + '> ' + J59().nomeFolhaV(c.folhas, i) + '</label>').join('') + '</div>'; }
    else { const nomes = JF() && JF().nomesFolhas ? (JF().nomesFolhas(j) || []) : []; if (nomes.length) { const fx = Array.isArray(j.fixas361) ? j.fixas361 : []; h += '<div style="font-size:12px;margin:2px 0" title="Desmarcada = a folha fica fixa (não abre com E nem pelo controle)">Folhas que abrem:</div><div style="display:flex;gap:8px;flex-wrap:wrap">' + nomes.map((nm, i) => '<label style="font-size:12px"><input type="checkbox" class="j361-fx" data-i="' + i + '"' + (fx.indexOf(i) < 0 ? ' checked' : '') + '> ' + esc(nm) + '</label>').join('') + '</div>'; } }
    if (j.tipo === 'aluminio_veneziana359' && J59()) {
      const A = J59().cfgAletas(j);
      h += '<div class="map-panel-section-title" style="margin-top:6px">🎚 Veneziana (aletas)</div>'
        + '<label class="map-panel-field"><span>Folha escura atrás das aletas</span><input type="checkbox" class="j361-fundo"' + (j.fundo361 ? ' checked' : '') + '></label>'
        + '<label class="map-panel-field"><span>Quantidade de aletas</span><input type="number" class="j361-al" data-k="n" min="3" max="60" step="1" value="' + A.n + '"></label>'
        + '<label class="map-panel-field" title="0° = deitadas (abertas), 90° = em pé (fechadas)"><span>Ângulo (°)</span><input type="range" class="j361-al" data-k="ang" min="-80" max="80" step="1" value="' + A.ang + '" style="flex:1"><b class="j361-alv">' + A.ang + '°</b></label>'
        + '<label class="map-panel-field" title="Vazio = automática (cabe no passo)"><span>Largura da aleta (cm)</span><input type="number" class="j361-al" data-k="larg" min="0.8" max="12" step="0.1" value="' + (A.larg != null ? +(A.larg * 100).toFixed(1) : '') + '" placeholder="auto"></label>'
        + '<label class="map-panel-field"><span>Espessura (mm)</span><input type="number" class="j361-al" data-k="esp" min="0.8" max="10" step="0.1" value="' + +(A.esp * 1000).toFixed(1) + '"></label>'
        + '<label class="map-panel-field"><span>Formato</span><select class="j361-al" data-k="formato">' + op('reta', 'Reta (chapa)', A.formato) + op('v', 'Em V (chapa vincada no meio)', A.formato) + op('z', 'Em Z (com abas)', A.formato) + op('curva', 'Curva (meia-cana)', A.formato) + '</select></label>'
        /* [363ª D] mais controles das aletas */
        + '<div class="j363-dob' + (A.formato === 'reta' || A.formato === 'v' ? '' : ' pvi363-off') + '" title="As dobras valem para as aletas retas e em V">'
        + '<label class="map-panel-field" title="Aba dobrada ao longo da borda da aleta (frente = lado de fora)"><span>Dobra na borda</span><select class="j361-al" data-k="dobra">' + op('nenhuma', 'Sem dobra', A.dobra) + op('frente', 'Na borda da frente (fora)', A.dobra) + op('tras', 'Na borda de trás (dentro)', A.dobra) + op('ambas', 'Nas duas bordas', A.dobra) + '</select></label>'
        + '<div class="' + (A.dobra === 'nenhuma' ? 'pvi363-off' : '') + '" style="display:flex;gap:6px;flex-wrap:wrap"><label class="map-panel-field" style="flex:1 1 40%"><span>Dobra para</span><select class="j361-al" data-k="dobraLado">' + op('baixo', 'Baixo', A.dobraLado) + op('cima', 'Cima', A.dobraLado) + '</select></label>'
        + '<label class="map-panel-field" style="flex:1 1 40%"><span>Largura da dobra (mm)</span><input type="number" class="j361-al" data-k="dobraLarg" min="1" max="50" step="0.5" value="' + +(A.dobraLarg * 1000).toFixed(1) + '"></label>'
        + '<label class="map-panel-field" style="flex:1 1 40%" title="0° = continua reta, 90° = em ângulo reto, 180° = dobrada sobre a aleta"><span>Ângulo da dobra (°)</span><input type="number" class="j361-al" data-k="dobraAng" min="0" max="180" step="1" value="' + A.dobraAng + '"></label></div></div>'
        + '<label class="map-panel-field" title="Desloca todas as aletas para dentro (+) ou para fora (−), em cm"><span>Deslocamento (cm, + para dentro)</span><input type="number" class="j361-al" data-k="desloc" min="-10" max="10" step="0.1" value="' + +(A.desloc * 100).toFixed(1) + '"></label>'
        + '<label class="map-panel-field" title="Espaço livre em cima e embaixo antes da primeira e da última aleta"><span>Margem em cima/embaixo (cm)</span><input type="number" class="j361-al" data-k="margem" min="0" max="20" step="0.1" value="' + +(A.margem * 100).toFixed(1) + '"></label>'
        + '<label class="map-panel-field"><span>Cor das aletas</span><input type="color" class="j361-al" data-k="cor" value="' + (A.cor || '#e2ddcf') + '"></label>';
    }
    return h;
  }
  function ligar(box, pn, j) {
    const ctx = ctxDe(pn), q = (s) => box.querySelector(s);
    ['pointerdown', 'mousedown', 'keydown'].forEach((t) => box.addEventListener(t, (e) => e.stopPropagation()));
    q('.j361-vidro')?.addEventListener('change', (e) => salvar(j, { vidro361: e.target.value || null }, '🪟 Vidro da janela', ctx));
    q('.j361-abre')?.addEventListener('change', (e) => salvar(j, { abre361: e.target.checked || null, folhas333: null }, '🪟 Vidro que abre', ctx));
    box.querySelectorAll('.j361-va').forEach((cb) => cb.addEventListener('change', () => { const c = J59().cfgV(j), a = c.abre.slice(); a[+cb.dataset.i] = cb.checked; salvar(j, { vert359: Object.assign({}, c, { abre: a }), folhas333: null }, '🪟 Folha que abre', ctx); }));
    box.querySelectorAll('.j361-fx').forEach((cb) => cb.addEventListener('change', () => { const fx = new Set(Array.isArray(j.fixas361) ? j.fixas361 : []); if (cb.checked) fx.delete(+cb.dataset.i); else fx.add(+cb.dataset.i); salvar(j, { fixas361: fx.size ? [...fx].sort() : null, folhas333: null }, '🪟 Folha fixa/que abre', ctx); }));
    q('.j361-fundo')?.addEventListener('change', (e) => salvar(j, { fundo361: e.target.checked || null }, '🎚 Fundo da veneziana', ctx));
    box.querySelectorAll('.j361-al').forEach((inp) => inp.addEventListener(inp.type === 'range' ? 'input' : 'change', () => {
      const k = inp.dataset.k, a = Object.assign({}, j.aletas361 || {}); let v = inp.value;
      if (k === 'formato' || k === 'dobra' || k === 'dobraLado' || k === 'cor') a[k] = v; else if (k === 'dobraLarg') a.dobraLarg = num(String(v).replace(',', '.'), 6) / 1000; else if (k === 'desloc' || k === 'margem') a[k] = num(String(v).replace(',', '.'), 0) / 100; else if (k === 'larg') { if (v === '') delete a.larg; else a.larg = num(String(v).replace(',', '.'), 3) / 100; } else if (k === 'esp') a.esp = num(String(v).replace(',', '.'), 1.5) / 1000; else a[k] = num(String(v).replace(',', '.'), 0);
      if (k === 'ang') { const b = box.querySelector('.j361-alv'); if (b) b.textContent = a.ang + '°'; }
      salvar(j, { aletas361: a }, '🎚 Aletas da veneziana', ctx, inp.type === 'range');
    }));
  }
  function painel() {
    document.querySelectorAll('.map2d-props-panel[data-panel-type="janela"]').forEach((pn) => {
      if (!pn.isConnected) return; const ctx = ctxDe(pn); if (!ctx || !ctx._map) return;
      const j = (ctx._map.janelas || []).find((x) => x && String(x.id) === pn.dataset.entityId); if (!j) return;
      const assin = JSON.stringify([j.id, j.tipo, j.vidro361 || '', j.abre361 || 0, j.fixas361 || [], j.fundo361 || 0, j.aletas361 || {}, j.tipo === 'aluminio_vertical359' && J59() ? J59().cfgV(j).abre.concat([J59().cfgV(j).folhas]) : 0, JF() && JF().nomesFolhas ? (JF().nomesFolhas(j) || []).length : 0]);
      let box = pn.querySelector('.j361'); if (box && box.dataset.assin === assin) { janela16(pn, j, ctx); return; } if (box && box.contains(document.activeElement) && /^(INPUT|SELECT)$/.test(document.activeElement.tagName)) return;
      if (box) box.remove(); box = document.createElement('div'); box.className = 'map-panel-section j361'; box.dataset.assin = assin; box.style.margin = '6px 0 0'; box.innerHTML = htmlSecao(j);
      const ref = pn.querySelector('.jv359') || (pn.querySelector('#janela-cor') && pn.querySelector('#janela-cor').closest('label')); if (ref && ref.parentNode) ref.parentNode.insertBefore(box, ref.nextSibling); else pn.appendChild(box);
      ligar(box, pn, j); janela16(pn, j, ctx);
    });
  }
  setInterval(() => { try { painel(); } catch (e) { /* ignora */ } }, 450); (function reg(n) { if (window.AoPainel332) AoPainel332(painel); else if (n < 80) setTimeout(() => reg(n + 1), 250); })(0);

  /* ═════════════ Janela 16: editor das alturas das folhas ═════════════ */
  const HIST = new Map();   /* id → últimas folhas mexidas (mais recente primeiro) */
  const MIN = 0.05, BORDA = 0.04, TRAV = 0.03;
  let SNAP = 0.01; try { SNAP = +(localStorage.getItem('j16.snap') || 0.01) || 0.01; } catch (e) { /* ignora */ }
  const util = (j, c) => Math.max(0.1, (+j.altura || 1.6) - 2 * BORDA - (c.folhas - 1) * TRAV);
  function alturasM(j) { const c = J59().cfgV(j), fr = J59().fracoes(c), U = util(j, c); return { c, U, h: fr.map((f) => f * U) }; }
  /** "ajusta a que NÃO está entre as duas últimas alteradas" */
  function compensar(id, n, k, v, h, U) {
    const hs = h.slice(); const prev = (HIST.get(id) || []).filter((x) => x !== k && x < n);
    let ordem;
    if (n === 2) ordem = [1 - k];
    else { const ult = prev[0]; let c1 = [0, 1, 2].find((x) => x !== k && x !== ult); if (ult == null) c1 = k === 1 ? 2 : 1; ordem = [c1].concat([0, 1, 2].filter((x) => x !== k && x !== c1)); }
    const somaOutros = (excl) => hs.reduce((s, x, i) => (i === k || excl.indexOf(i) >= 0 ? s : s + x), 0);
    v = cl(v, MIN, U - MIN * (n - 1)); hs[k] = v; let falta = U - v - somaOutros(ordem);   /* o que as folhas de compensação devem somar */
    ordem.forEach((i, idx) => { const resto = ordem.slice(idx + 1).reduce((s, x) => s + hs[x], 0); const alvo = idx === ordem.length - 1 ? falta : cl(falta - resto, MIN, falta - MIN * (ordem.length - idx - 1)); hs[i] = Math.max(MIN, alvo); falta -= hs[i]; });
    const tot = hs.reduce((a, b) => a + b, 0); if (Math.abs(tot - U) > 1e-6) { const i = ordem[ordem.length - 1]; hs[i] = Math.max(MIN, hs[i] + U - tot); }
    HIST.set(id, [k].concat(prev).slice(0, 3));
    return hs;
  }
  function gravarAlturas(j, hs, ctx, lento) { const c = J59().cfgV(j), U = hs.reduce((a, b) => a + b, 0), al = c.alturas.slice(); hs.forEach((h, i) => { al[i] = +(h / U).toFixed(6); }); salvar(j, { vert359: Object.assign({}, c, { alturas: al }) }, '🪟 Alturas das folhas', ctx, lento); }
  const snapV = (v) => Math.round(v / SNAP) * SNAP;
  function desenho(box, j, Wpx, Hpx, drag) {
    const { c, U, h } = alturasM(j), n = c.folhas, H = +j.altura || 1.6, k = (Hpx - 20) / H, W = Math.min(Wpx - 90, (+j.largura || 1) * k), x0 = 40, y0 = 10;
    let s = '<svg class="j16-svg" viewBox="0 0 ' + Wpx + ' ' + Hpx + '" width="100%" height="' + Hpx + '" style="display:block;touch-action:none;user-select:none;background:rgba(127,127,127,.08);border-radius:6px">';
    s += '<rect x="' + x0 + '" y="' + y0 + '" width="' + W + '" height="' + H * k + '" fill="#e5e7eb" stroke="#94a3b8"/>';
    let y = H - BORDA; const cores = ['#7dd3fc', '#a5b4fc', '#86efac'];
    for (let i = 0; i < n; i++) { const yt = y - h[i]; s += '<rect x="' + (x0 + BORDA * k) + '" y="' + (y0 + (H - y) * k) + '" width="' + (W - 2 * BORDA * k) + '" height="' + h[i] * k + '" fill="' + cores[i] + '" fill-opacity=".55" stroke="#0f172a" stroke-opacity=".4"/><text x="' + (x0 + W / 2) + '" y="' + (y0 + (H - (y - h[i] / 2)) * k + 4) + '" font-size="12" font-weight="700" fill="#0f172a" text-anchor="middle">' + vg(h[i] * 100) + ' cm' + (c.abre[i] ? ' ↗' : '') + '</text>'; y = yt;
      if (i < n - 1) { const yh = y0 + (H - y) * k + TRAV * k / 2; s += '<rect class="j16-haste" data-i="' + i + '" x="' + (x0 - 6) + '" y="' + (yh - 7) + '" width="' + (W + 12) + '" height="14" fill="' + (drag && drag.i === i ? '#facc15' : '#475569') + '" fill-opacity="' + (drag && drag.i === i ? 0.9 : 0.55) + '" rx="4" style="cursor:ns-resize"><title>Arraste: só as duas folhas vizinhas mudam (snap ' + vg(SNAP * 100) + ' cm)</title></rect>'; y -= TRAV; } }
    s += '<text x="6" y="' + (y0 + 12) + '" font-size="10" fill="currentColor">topo</text><text x="6" y="' + (Hpx - 6) + '" font-size="10" fill="currentColor">base</text><text x="' + (x0 + W + 8) + '" y="' + (Hpx / 2) + '" font-size="10" fill="currentColor">útil ' + vg(U * 100) + ' cm</text></svg>';
    return s;
  }
  function htmlEditor(j, naJanela) {
    const { c, h } = alturasM(j);
    return '<div class="j16" data-j="' + esc(j.id) + '"' + (naJanela ? ' data-jan="1"' : '') + '><div class="j16-des"></div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:4px 0">' + h.map((v, i) => '<label style="font-size:12px;display:flex;gap:3px;align-items:center">' + J59().nomeFolhaV(c.folhas, i).replace('Folha ', '') + ' <input type="number" class="j16-h" data-i="' + i + '" step="' + SNAP * 100 + '" min="5" value="' + +(v * 100).toFixed(1) + '" style="width:70px"> cm</label>').join('') + '</div>'
      + '<div style="display:flex;gap:4px;flex-wrap:wrap;align-items:center"><button type="button" class="btn secondary sm" data-j16="rest" title="As alturas das folhas voltam ao padrão (a janela não muda)">↺ Restaurar</button><button type="button" class="btn secondary sm" data-j16="unif" title="Mesma altura para todas as folhas">＝ Uniforme</button>'
      + (naJanela ? '' : '<button type="button" class="btn secondary sm" data-j16="dest" title="Abrir este desenho numa janela à parte, redimensionável">⧉ Destacar</button>')
      + '<label style="font-size:11.5px">snap <select class="j16-snap">' + [0.005, 0.01, 0.02, 0.05, 0.1].map((v) => '<option value="' + v + '"' + (Math.abs(v - SNAP) < 1e-9 ? ' selected' : '') + '>' + vg(v * 100) + ' cm</option>').join('') + '</select></label></div>'
      + '<div style="font-size:10.5px;opacity:.7;margin-top:3px">Mexendo num campo, compensa a folha que não está entre as duas últimas mexidas. Arrastando a haste, só as duas vizinhas mudam.</div></div>';
  }
  function redesenhar(ed) { const j = acharJ(ed.dataset.j); if (!j) return; const d = ed.querySelector('.j16-des'); const Wpx = Math.max(200, d.clientWidth || 260), Hpx = ed.dataset.jan ? Math.max(160, (ed.clientHeight || 320) - 90) : 190; d.innerHTML = desenho(ed, j, Wpx, Hpx, ed._drag); const { h } = alturasM(j); ed.querySelectorAll('.j16-h').forEach((inp) => { if (document.activeElement !== inp) inp.value = +(h[+inp.dataset.i] * 100).toFixed(1); }); }
  function acharJ(id) { for (const C of [V3(), MV()]) { const m = C && C._map; const x = m && (m.janelas || []).find((q) => String(q.id) === String(id)); if (x) return x; } return null; }
  function ligarEditor(ed, ctx) {
    if (ed._l361) return; ed._l361 = true; const id = ed.dataset.j;
    ['pointerdown', 'mousedown', 'keydown', 'wheel'].forEach((t) => ed.addEventListener(t, (e) => e.stopPropagation()));
    ed.addEventListener('input', (e) => { const inp = e.target.closest('.j16-h'); if (!inp) return; const j = acharJ(id); if (!j) return; const v = parseFloat(String(inp.value).replace(',', '.')) / 100; if (!Number.isFinite(v)) return; const { c, U, h } = alturasM(j); const hs = compensar(id, c.folhas, +inp.dataset.i, v, h, U); gravarAlturas(j, hs, ctx, true); document.querySelectorAll('.j16[data-j="' + id + '"]').forEach(redesenhar); });
    ed.addEventListener('click', (e) => { const b = e.target.closest('[data-j16]'); if (!b) return; const j = acharJ(id); if (!j) return; const { c, U } = alturasM(j); const n = c.folhas;
      if (b.dataset.j16 === 'unif') gravarAlturas(j, Array.from({ length: n }, () => U / n), ctx);
      else if (b.dataset.j16 === 'rest') { const fr = J59().fracoes(J59().cfgV({ vert359: { folhas: n } })); gravarAlturas(j, fr.map((f) => f * U), ctx); HIST.delete(id); }
      else if (b.dataset.j16 === 'dest') abrirJanela16(id, ctx);
      document.querySelectorAll('.j16[data-j="' + id + '"]').forEach(redesenhar); });
    ed.querySelector('.j16-snap')?.addEventListener('change', (e) => { SNAP = +e.target.value; try { localStorage.setItem('j16.snap', String(SNAP)); } catch (er) { /* ignora */ } ed.querySelectorAll('.j16-h').forEach((x) => { x.step = SNAP * 100; }); redesenhar(ed); });
    const des = ed.querySelector('.j16-des');
    des.addEventListener('pointerdown', (ev) => {
      const hs = ev.target.closest('.j16-haste'); if (!hs) return; ev.preventDefault(); try { des.setPointerCapture(ev.pointerId); } catch (er) { /* ignora */ }
      const j = acharJ(id); const i = +hs.dataset.i, sv = des.querySelector('svg'), vb = sv.viewBox.baseVal, H = +j.altura || 1.6, k = (vb.height - 20) / H;
      const r0 = sv.getBoundingClientRect(), y0 = ev.clientY, base = alturasM(j).h.slice(), d = ed._drag = { i };
      const mv = (e2) => { const dy = -(e2.clientY - y0) * vb.height / r0.height / k; const tot = base[i] + base[i + 1]; let hi = snapV(base[i] + dy); hi = cl(hi, MIN, tot - MIN); const hs2 = base.slice(); hs2[i] = hi; hs2[i + 1] = tot - hi; gravarAlturas(acharJ(id), hs2, ctx, true); document.querySelectorAll('.j16[data-j="' + id + '"]').forEach((x) => { if (x !== ed) redesenhar(x); }); redesenhar(ed); };
      const up = () => { des.removeEventListener('pointermove', mv); des.removeEventListener('pointerup', up); ed._drag = null; redesenhar(ed); };
      des.addEventListener('pointermove', mv); des.addEventListener('pointerup', up); void d;
    });
    redesenhar(ed);
  }
  function janela16(pn, j, ctx) {
    const box = pn.querySelector('.jv359'); if (!box || j.tipo !== 'aluminio_vertical359' || !J59()) return;
    box.querySelectorAll('.jv359-h').forEach((x) => { const lb = x.closest('label'); if (lb) lb.style.display = 'none'; });   /* os campos antigos dão lugar ao editor */
    const c = J59().cfgV(j); let ed = box.querySelector('.j16'); if (c.folhas < 2) { if (ed) ed.remove(); return; }
    if (ed && ed.dataset.j === String(j.id) && ed.dataset.n === String(c.folhas)) return; if (ed) ed.remove();
    const tmp = document.createElement('div'); tmp.innerHTML = htmlEditor(j, false); ed = tmp.firstChild; ed.dataset.n = String(c.folhas);
    const t = box.querySelector('.map-panel-section-title'); if (t) t.insertAdjacentElement('afterend', ed); else box.prepend(ed); ligarEditor(ed, ctx);
  }
  let JAN = null;
  function abrirJanela16(id, ctx) {
    if (JAN && JAN.isConnected) JAN.remove(); const j = acharJ(id); if (!j) return;
    JAN = document.createElement('div'); JAN.id = 'j16-jan'; JAN.style.cssText = 'position:fixed;left:calc(50% - 200px);top:90px;width:400px;height:520px;min-width:260px;min-height:300px;resize:both;overflow:hidden;z-index:2147482500;background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:12px;box-shadow:0 16px 40px rgba(0,0,0,.55);display:flex;flex-direction:column;font:13px system-ui,sans-serif';
    JAN.innerHTML = '<div data-cab style="display:flex;align-items:center;gap:6px;padding:7px 10px;border-bottom:1px solid #1e293b;cursor:move"><b style="flex:1">🪟 Folhas — ' + esc(j.nome || j.id) + '</b><button type="button" class="icon-btn sm" data-x>✕</button></div><div data-corpo style="flex:1;padding:6px 10px;overflow:hidden;display:flex;flex-direction:column"></div>';
    document.body.appendChild(JAN); const corpo = JAN.querySelector('[data-corpo]'); corpo.innerHTML = htmlEditor(j, true); const ed = corpo.firstChild; ed.style.cssText = 'flex:1;display:flex;flex-direction:column'; ed.querySelector('.j16-des').style.flex = '1';
    ligarEditor(ed, ctx); JAN.querySelector('[data-x]').addEventListener('click', () => { JAN.remove(); JAN = null; });
    const cab = JAN.querySelector('[data-cab]'); cab.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; const r = JAN.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY; const mv = (ev) => { JAN.style.left = Math.max(0, r.left + ev.clientX - x0) + 'px'; JAN.style.top = Math.max(0, r.top + ev.clientY - y0) + 'px'; }; const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); }; addEventListener('pointermove', mv); addEventListener('pointerup', up); });
    try { new ResizeObserver(() => { if (ed.isConnected && !ed._drag) redesenhar(ed); }).observe(JAN); } catch (e) { /* ignora */ }
  }

  window.Janelas361 = { trocarVidro, ehVidro, compensar, alturasM, HIST, abrirJanela16, VIDROS };
})();
