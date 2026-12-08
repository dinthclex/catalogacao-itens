/* =====================================================================================================================
 * js/mover-tudo-junto.js — [313ª rodada, 31/10/2026] "✥ MOVER TUDO JUNTO": FAIXA DE AVISO (2D e 3D), SELEÇÃO IMEDIATA E MOVER NO 3D
 * (window.MoverTudoJunto).
 *
 * Pedidos (313ª, resumo do que foi pedido sobre "Mover tudo junto"):
 *  • ao marcar a opção numa aba/pasta, todos os objetos de todas as subpastas e camadas dela ficam SELECIONADOS NA HORA (antes só no 1º
 *    arraste) → `selecionar(no)` (chamado pela caixa "✥ Mover tudo junto" das configurações da aba/pasta);
 *  • no "Ver em 3D", com a opção ativa: botões na tela (cima, baixo, direita, esquerda, frente, trás), campos com os valores atuais e com
 *    os deslocamentos desde o início do movimento, e NADA editável no 3D enquanto ela estiver ativa → painel `.mtjPainel3D` e trava do 3D
 *    (Modo Edição desligado, ferramentas da barra, clique de edição, Alt+arrastar e colocar objetos bloqueados);
 *  • uma faixa logo abaixo do cabeçalho, no 2D e no 3D, avisando do modo, com um botão para desativar que espelha a opção nas propriedades
 *    da aba/pasta onde ela foi ativada → `.mtjFaixa` (o botão desliga a MESMA opção `no.moverJunto`; a janela de configurações aberta é
 *    redesenhada com a caixa desmarcada).
 *
 * Movimento no 3D: a referência é o centro da caixa (X/Z) e a base (Y) de tudo o que está na aba/pasta. "Frente/trás/direita/esquerda"
 * seguem a câmera, presas ao eixo do mapa mais próximo (o rótulo mostra o eixo). "Cima/baixo" sobem a elevação dos objetos e a base das
 * paredes/portas/janelas. O mesmo deslocamento vale no mapa do 3D e no do 2D (mesmos ids), grava como o 2D e entra no Ctrl+Z.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const T = () => window.LayerTree, MV = () => window.MapView, V3 = () => window.View3D;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = (t, ty) => { try { Utils.toast(t, { type: ty || 'ok' }); } catch (e) { /* ignora */ } };
  const num = (v) => { const n = parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) ? n : null; };
  /* [325ª] "Os deltas, que aparecem na faixa, devem ter a precisão do snap (limite do mapa ou o snap definido) de modo que qualquer movida
     seja mostrada." — as casas decimais seguem o passo do snap/das setas (ou o necessário para o valor, até 6 casas = 1 µm, o limite que o
     mapa guarda com folga), nunca menos de 3 */
  const casas = (v) => { for (let k = 3; k <= 6; k++) if (Math.abs(+v.toFixed(k) - v) < 5e-10) return k; return 6; };
  const casasSnap = () => { let p = 0; try { p = +(localStorage.getItem('moverTudoJunto.passo') || 0); } catch (e) { p = 0; } const c = (window.MapConfig && MapConfig._cache) || {}; const g = +c.objetoSnapGradeTam || 0; const ps = [p, c.objetoSnapGrade ? g : 0].filter((x) => x > 0); return ps.length ? Math.max(...ps.map((x) => casas(x))) : 3; };
  const fmt = (v, s) => { const a = Math.abs(v) < 5e-10 ? 0 : v, k = Math.max(casasSnap(), casas(a)); return (s && a > 0 ? '+' : '') + a.toFixed(k).replace('.', ','); };
  const r9 = (v) => +(+v).toFixed(9);   /* sem resíduo de ponto flutuante (0,1 + 0,2) */
  const COLS = ['walls', 'objects', 'textos', 'portas', 'janelas', 'medidas2d', 'tracos2d'];
  const LS_PASSO = 'moverTudoJunto.passo';

  /* ═════════ onde está a opção ligada ═════════ */
  /** mapa de referência das camadas/pastas: o do 2D (onde a opção é marcada); sem ele, o do 3D */
  function mapaArvore() { const mv = MV(), v = V3(); if (mv && mv._map) return mv._map; return v && v._map ? v._map : null; }
  /* [328ª] "Deve ser possível mover tudo junto na camada também. A mesma sistemática do 'Mover tudo junto', a faixa amarela com os deltas,
     tudo travado, só para mover em X, Y e Z, funcionando tanto no 2D quanto no 3D." — uma CAMADA também pode ter a opção (l.moverJunto);
     ela entra aqui como um nó de mentira { id, nome, tipo: 'camada' } e LayerTree.camadasDe(mapa, idDaCamada) devolve só ela */
  const noCamada = (l) => ({ id: l.id, nome: l.nome, tipo: 'camada', moverJunto: true, camada328: true });
  function noDe(m, id) { const n = m && T().no(m, id); if (n) return n; const l = m && T().camada(m, id); return l ? Object.assign(noCamada(l), { moverJunto: !!l.moverJunto }) : null; }
  function ativos(m) { return ((m && m.camadasNos) || []).filter((n) => n && n.moverJunto).concat(((m && m.layers) || []).filter((l) => l && l.moverJunto).map(noCamada)); }
  const qualDe = (n) => (n.tipo === 'aba' ? 'aba' : n.tipo === 'camada' ? 'camada' : 'pasta');
  function visivel(el) { return !!(el && el.isConnected && el.offsetParent !== null && el.getClientRects().length); }
  function em3D() { const v = V3(); return !!(v && v._map && v._engine && visivel(document.getElementById('v3d-canvas'))); }
  function em2D() { const mv = MV(), cv = mv && mv._renderer && mv._renderer.canvas; return !!(mv && mv._map && visivel(cv)); }

  /** elementos (de um mapa) que estão nas camadas da aba/pasta `noId` (camadas tiradas da árvore do mapa `mArv`) */
  function elementos(m, mArv, noId) {
    const ids = new Set(T().camadasDe(mArv, noId).map((l) => l.id)), out = [];
    COLS.forEach((c) => (m[c] || []).forEach((e) => { if (e && ids.has(e.layerId)) out.push([c, e]); }));
    return out;
  }
  /** referência: centro da caixa (X = x do mapa, Z = y do mapa) e base (Y) */
  function referencia(m, mArv, noId) {
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity, y = Infinity, n = 0;
    const add = (x, z) => { if (!Number.isFinite(x) || !Number.isFinite(z)) return; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); };
    elementos(m, mArv, noId).forEach(([c, e]) => {
      n++;
      if (c === 'walls' || c === 'medidas2d' || c === 'tracos2d') { add(+e.x1, +e.y1); add(+e.x2, +e.y2); }
      else if (!((c === 'portas' || c === 'janelas') && e.parentWallId)) add(+e.x, +e.y);
      if (c === 'objects') y = Math.min(y, +e.elevacao || 0);
      else if (c === 'walls' || c === 'portas' || c === 'janelas') y = Math.min(y, +e.elevacaoBase || 0);
    });
    if (!Number.isFinite(x0)) return { x: 0, y: 0, z: 0, n };
    return { x: (x0 + x1) / 2, y: Number.isFinite(y) ? y : 0, z: (z0 + z1) / 2, n };
  }

  /** desloca tudo da aba/pasta: dx (X), dv (vertical), dz (Z = y do mapa) — num mapa só */
  function deslocarMapa(m, mArv, noId, dx, dv, dz) {
    let n = 0;
    elementos(m, mArv, noId).forEach(([c, e]) => {
      n++;
      if (c === 'walls' || c === 'medidas2d' || c === 'tracos2d') { e.x1 = r9(e.x1 + dx); e.x2 = r9(e.x2 + dx); e.y1 = r9(e.y1 + dz); e.y2 = r9(e.y2 + dz); }
      else if ((c === 'portas' || c === 'janelas') && e.parentWallId) { /* presa à parede: vai junto com ela */ }
      else {
        e.x = r9((+e.x || 0) + dx); e.y = r9((+e.y || 0) + dz);
        if (e.reticuloMetrico && e.reticuloOrigemX != null) { e.reticuloOrigemX = r9(e.reticuloOrigemX + dx); e.reticuloOrigemY = r9(e.reticuloOrigemY + dz); }
      }
      if (dv) {
        if (c === 'objects') { e.elevacao = +(((+e.elevacao || 0) + dv).toFixed(6)); e._elevAuto = false; }
        else if (c === 'walls' || c === 'portas' || c === 'janelas') { const b = +(((+e.elevacaoBase || 0) + dv).toFixed(6)); if (Math.abs(b) < 1e-9) delete e.elevacaoBase; else e.elevacaoBase = b; }
      }
    });
    try { if (window.Mapping && Mapping.recalcBounds) Mapping.recalcBounds(m); } catch (e) { /* ignora */ }
    return n;
  }

  /* [337ª] "Na janela 'Mover tudo junto' (aberta pelas configurações da aba/pasta), adicione 'girar tudo junto', além do mover." — gira tudo da aba/pasta
   *  em volta do centro da caixa (a mesma referência do mover): pontas das paredes, medidas e traços giram como pontos; objetos, textos e portas/janelas
   *  soltas giram a posição e somam o ângulo (pisos, guarda-corpos e contornos guardam os pontos no próprio objeto, então vão junto); portas e janelas
   *  presas à parede seguem a parede. Ângulo positivo = horário na planta (o mesmo sentido do giro dos objetos). */
  function girarMapa(m, mArv, noId, ang, cx, cz) {
    const c = Math.cos(ang), s = Math.sin(ang); let n = 0;
    const rot = (x, z) => { const dx = (+x || 0) - cx, dz = (+z || 0) - cz; return [r9(cx + dx * c - dz * s), r9(cz + dx * s + dz * c)]; };
    const somaAng = (e) => { let a = (+e.angulo || 0) + ang; a = Math.atan2(Math.sin(a), Math.cos(a)); e.angulo = Math.abs(a) < 1e-12 ? 0 : +a.toFixed(12); };
    elementos(m, mArv, noId).forEach(([col, e]) => {
      n++;
      if (col === 'walls' || col === 'medidas2d' || col === 'tracos2d') { const a = rot(e.x1, e.y1), b = rot(e.x2, e.y2); e.x1 = a[0]; e.y1 = a[1]; e.x2 = b[0]; e.y2 = b[1]; }
      else if ((col === 'portas' || col === 'janelas') && e.parentWallId) { /* presa à parede: vai junto com ela */ }
      else {
        const p = rot(e.x, e.y); e.x = p[0]; e.y = p[1]; somaAng(e);
        if (e.reticuloMetrico && e.reticuloOrigemX != null) { const q = rot(e.reticuloOrigemX, e.reticuloOrigemY); e.reticuloOrigemX = q[0]; e.reticuloOrigemY = q[1]; }
      }
    });
    try { if (window.Mapping && Mapping.recalcBounds) Mapping.recalcBounds(m); } catch (e) { /* ignora */ }
    return n;
  }
  function aplicarGiro(noId, ang, cx, cz) {
    const mv = MV(), v = V3(), mArv = mapaArvore(); if (!mArv) return 0;
    const m2 = mv && mv._map, m3 = v && v._map && (!m2 || v._map.id === m2.id) ? v._map : null;
    let n = 0;
    if (m2) n = girarMapa(m2, mArv, noId, ang, cx, cz);
    if (m3 && m3 !== m2) { const n3 = girarMapa(m3, mArv, noId, ang, cx, cz); if (!m2) n = n3; }
    try { if (m2) { mv._redrawDirty = true; if (mv._saveMap) mv._saveMap('girar tudo junto'); } else if (m3) DB.saveMap(m3); } catch (e) { console.warn('[MoverTudoJunto] gravar giro', e); }
    if (m3 && v._rebuildScene) { clearTimeout(refazerT); refazerT = setTimeout(() => { try { v._rebuildScene(); } catch (e) { console.warn('[MoverTudoJunto] refazer 3D', e); } }, 90); }
    return n;
  }
  /** gira tudo da aba/pasta/camada `noId` em `graus` (horário na planta) em volta do centro da caixa; com Ctrl+Z */
  function girar(noId, graus) {
    const g = num(graus); if (!g) return 0;
    const mArv = mapaArvore(), no = mArv && noDe(mArv, noId); if (!no) return 0;
    if (T().camadasDe(mArv, noId).some((l) => l.bloqueada)) { toast('🔒 Há camadas bloqueadas em "' + no.nome + '" — desbloqueie para girar tudo junto.', 'warn'); return 0; }
    const r = referencia(mArv, mArv, noId), ang = g * Math.PI / 180;
    const n = aplicarGiro(noId, ang, r.x, r.z);
    if (!n) { toast('Não há elementos em "' + no.nome + '" para girar.', 'warn'); return 0; }
    girado[chave(noId)] = ((girado[chave(noId)] || 0) + g) % 360;
    try { if (window.History && typeof History.push === 'function') History.push({ label: '⟳ Girar tudo junto ' + fmtG(g) + ': "' + no.nome + '"', undo: async () => { aplicarGiro(noId, -ang, r.x, r.z); girado[chave(noId)] = ((girado[chave(noId)] || 0) - g) % 360; atualizar(true); }, redo: async () => { aplicarGiro(noId, ang, r.x, r.z); girado[chave(noId)] = ((girado[chave(noId)] || 0) + g) % 360; atualizar(true); } }); } catch (e) { /* ignora */ }
    atualizar(true);
    return n;
  }
  const girado = {};
  const fmtG = (g) => (g > 0 ? '+' : '') + String(+(+g).toFixed(3)).replace('.', ',') + '°';
  const LS_GIRO = 'moverTudoJunto.giro';
  function passoGiro() { let p = 90; try { p = num(localStorage.getItem(LS_GIRO)) || 90; } catch (e) { /* ignora */ } return Math.max(0.001, Math.min(360, p)); }
  /** controles de giro (faixa do 2D e painel do 3D): campo do ângulo + ⟲ / ⟳ */
  function htmlGiro(id) {
    return '<span class="mtjGiro" title="Girar tudo junto em volta do centro da caixa (o mesmo ponto de referência do mover). ⟳ = horário na planta, ⟲ = anti-horário. Shift = um décimo do ângulo. Ctrl+Z desfaz.">⟳ Girar <input type="text" inputmode="decimal" data-giro-passo="' + esc(id) + '" value="' + String(passoGiro()).replace('.', ',') + '">° '
      + '<button type="button" data-girar="' + esc(id) + '" data-s="-1" title="Girar anti-horário">⟲</button><button type="button" data-girar="' + esc(id) + '" data-s="1" title="Girar horário">⟳</button>'
      + '<span class="mtjGirado" data-girado="' + esc(id) + '" title="Quanto já foi girado nesta sessão">' + fmtG(girado[chave(id)] || 0) + '</span></span>';
  }
  function ligarGiro(raiz) {
    raiz.querySelectorAll('[data-giro-passo]').forEach((i) => {
      ['keydown', 'keyup', 'keypress'].forEach((t) => i.addEventListener(t, (e) => { e.stopPropagation(); if (t === 'keydown' && e.key === 'Enter') i.blur(); }));
      i.onchange = () => { const p = num(i.value); if (p && p > 0) { try { localStorage.setItem(LS_GIRO, String(p)); } catch (e) { /* ignora */ } } raiz.querySelectorAll('[data-giro-passo]').forEach((j) => { j.value = String(passoGiro()).replace('.', ','); }); };
    });
    raiz.querySelectorAll('[data-girar]').forEach((b) => { b.onclick = (e) => { const inp = raiz.querySelector('[data-giro-passo="' + CSS.escape(b.dataset.girar) + '"]'); if (inp) inp.onchange(); girar(b.dataset.girar, passoGiro() * (+b.dataset.s || 1) * (e.shiftKey ? 0.1 : 1)); }; });
  }
  function atualizarGirado(raiz) { raiz.querySelectorAll('[data-girado]').forEach((sp) => { sp.textContent = fmtG(girado[chave(sp.dataset.girado)] || 0); }); }

  let refazerT = 0;
  /** aplica nos dois mapas (2D e 3D, mesmos ids), grava como o 2D e refaz a cena 3D */
  function aplicar(noId, dx, dv, dz) {
    const mv = MV(), v = V3(), mArv = mapaArvore(); if (!mArv) return 0;
    const m2 = mv && mv._map, m3 = v && v._map && (!m2 || v._map.id === m2.id) ? v._map : null;
    let n = 0;
    if (m2) n = deslocarMapa(m2, mArv, noId, dx, dv, dz);
    if (m3 && m3 !== m2) { const n3 = deslocarMapa(m3, mArv, noId, dx, dv, dz); if (!m2) n = n3; }
    try { if (m2) { mv._redrawDirty = true; if (mv._saveMap) mv._saveMap('mover tudo junto (3D)'); } else if (m3) DB.saveMap(m3); } catch (e) { console.warn('[MoverTudoJunto] gravar', e); }
    if (m3 && v._rebuildScene) { clearTimeout(refazerT); refazerT = setTimeout(() => { try { v._rebuildScene(); } catch (e) { console.warn('[MoverTudoJunto] refazer 3D', e); } }, 90); }
    return n;
  }
  /** deslocamento com histórico (Ctrl+Z desfaz) */
  function deslocar(noId, dx, dv, dz, rotulo) {
    if (!dx && !dv && !dz) return 0;
    const mArv = mapaArvore(), no = mArv && noDe(mArv, noId); if (!no) return 0;
    if (T().camadasDe(mArv, noId).some((l) => l.bloqueada)) { toast('🔒 Há camadas bloqueadas em "' + no.nome + '" — desbloqueie para mover tudo junto.', 'warn'); return 0; }
    const n = aplicar(noId, dx, dv, dz);
    if (!n) { toast('Não há elementos em "' + no.nome + '" para mover.', 'warn'); return 0; }
    try {
      if (window.History && typeof History.push === 'function') History.push({ label: rotulo || ('Mover tudo junto: "' + no.nome + '"'), undo: async () => { aplicar(noId, -dx, -dv, -dz); atualizar(true); }, redo: async () => { aplicar(noId, dx, dv, dz); atualizar(true); } });
    } catch (e) { /* ignora */ }
    atualizar(true);
    return n;
  }

  /* ═════════ seleção imediata no 2D ═════════ */
  function selecionar(no) {
    const mv = MV(); if (!mv || !mv._map || !no || !mv._moverJuntoRefs) return 0;
    try {
      const { chaves } = mv._moverJuntoRefs(no);
      try { if (mv._formaDraft && mv._finalizeFormaDraft) mv._finalizeFormaDraft(); } catch (e) { /* ignora */ }
      try { if (mv._closePanel && mv._panelEl) mv._closePanel(); } catch (e) { /* ignora */ }
      mv._selectedObjectId = null; mv._selectedTextId = null;
      mv._selectionRegions = []; mv._selBase304 = null; mv._toolSelection = new Set(chaves);
      mv._selT295 = performance.now();
      try { mv._updateToolCtx && mv._updateToolCtx(); } catch (e) { /* ignora */ }
      mv._redrawDirty = true;
      return chaves.length;
    } catch (e) { console.warn('[MoverTudoJunto] selecionar', e); return 0; }
  }
  function limparSelecao() { const mv = MV(); if (!mv) return; try { mv._toolSelection = new Set(); mv._selectionRegions = []; mv._updateToolCtx && mv._updateToolCtx(); mv._redrawDirty = true; } catch (e) { /* ignora */ } }

  /** liga/desliga a opção (a mesma caixa das configurações da aba/pasta) */
  function definir(noId, ligado) {
    const mv = MV(), v = V3(), m2 = mv && mv._map, m3 = v && v._map;
    const muda = (m) => { const n = m && (T().no(m, noId) || T().camada(m, noId)); if (n) { if (ligado) n.moverJunto = true; else delete n.moverJunto; } return n; };   /* [328ª] aba/pasta OU camada */
    const n2 = m2 && noDe(m2, noId), nome = ((n2 || (m3 && noDe(m3, noId))) || {}).nome || '';
    if (m2 && n2 && mv._camadasAplicar) mv._camadasAplicar('"Mover tudo junto" ' + (ligado ? 'ligado' : 'desligado') + ' em "' + nome + '"', () => { muda(m2); return true; });
    else if (m2) { muda(m2); try { mv._saveMap && mv._saveMap('mover tudo junto'); } catch (e) { /* ignora */ } }
    if (m3 && m3 !== m2) { muda(m3); if (!m2) { try { DB.saveMap(m3); } catch (e) { /* ignora */ } } }
    const GLS = window.GroupLayerSettings; try { if (GLS && GLS._st && GLS._st.id === noId && GLS._el) GLS.desenhar(); } catch (e) { /* ignora */ }
    document.querySelectorAll('[data-mtj328]').forEach((c) => { if (c.dataset.mtj328 === noId) c.checked = !!ligado; });   /* [328ª] caixas da camada abertas acompanham */
    aoMudar(noId, ligado);
  }
  /** chamado quando a opção muda (pela caixa das configurações ou pela faixa) */
  function aoMudar(noId, ligado) {
    const mArv = mapaArvore(), no = mArv && noDe(mArv, noId);
    if (ligado && no) { const k = chave(noId); inicio[k] = Object.assign({}, referencia(mArv, mArv, noId)); const n = selecionar(no); if (n) toast('✥ Mover tudo junto em "' + no.nome + '": ' + n + ' elemento(s) selecionado(s) — arraste no mapa (ou use as setas) para mover tudo.'); }
    else if (!ligado) { delete inicio[chave(noId)]; if (!ativos(mArv).length) limparSelecao(); }
    try { window.Camadas284 && Camadas284.decorar && Camadas284.decorar(); } catch (e) { /* ignora */ }
    atualizar(true);
  }

  /* ═════════ início do movimento (para os deltas) ═════════ */
  const inicio = {};
  const chave = (noId) => { const m = mapaArvore(); return (m ? m.id : '?') + '|' + noId; };
  function inicioDe(noId) { const k = chave(noId); if (!inicio[k]) { const m = mapaArvore(); inicio[k] = referencia(m, m, noId); } return inicio[k]; }

  /* ═════════ CSS ═════════ */
  function css() {
    if (document.getElementById('mtj-css')) return; const s = document.createElement('style'); s.id = 'mtj-css';
    s.textContent = [
      '.mtjFaixa{position:fixed;left:0;right:0;z-index:950;display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;padding:5px 12px;background:repeating-linear-gradient(135deg,rgba(245,158,11,.95) 0 14px,rgba(217,119,6,.95) 14px 28px);color:#1c1917;font:600 12.5px/1.3 system-ui,sans-serif;box-shadow:0 2px 8px rgba(0,0,0,.35);pointer-events:auto}',
      '.mtjFaixa .mtjTxt{flex:1 1 320px;min-width:0}',
      '.mtjFaixa .mtjDelta{font:600 12px/1.3 ui-monospace,monospace;background:rgba(255,255,255,.55);border-radius:4px;padding:1px 6px;white-space:nowrap}',
      '.mtjFaixa button{border:0;border-radius:5px;padding:4px 10px;font:700 12px system-ui,sans-serif;background:#1c1917;color:#fde68a;cursor:pointer}',
      '.mtjFaixa button:hover{background:#000}',
      '.mtjPainel3D{position:fixed;z-index:10440;width:280px;max-width:calc(100vw - 32px);background:rgba(17,24,39,.94);color:#e5e7eb;border:2px solid #f59e0b;border-radius:10px;box-shadow:0 6px 24px rgba(0,0,0,.45);font:12.5px/1.35 system-ui,sans-serif}',
      '.mtjPainel3D .mtjCab{display:flex;align-items:center;gap:6px;padding:6px 10px;background:rgba(245,158,11,.18);border-bottom:1px solid rgba(245,158,11,.4);border-radius:8px 8px 0 0;cursor:move;font-weight:700}',
      '.mtjPainel3D .mtjCorpo{padding:8px 10px;display:flex;flex-direction:column;gap:7px}',
      '.mtjPainel3D .mtjSetas{display:grid;grid-template-columns:repeat(3,1fr);gap:4px}',
      '.mtjPainel3D .mtjSetas button{padding:6px 2px;border-radius:6px;border:1px solid #475569;background:#1f2937;color:#f8fafc;font:600 12px system-ui,sans-serif;cursor:pointer;line-height:1.15}',
      '.mtjPainel3D .mtjSetas button small{display:block;font-weight:400;font-size:10.5px;color:#fbbf24}',
      '.mtjPainel3D .mtjSetas button:hover{background:#334155;border-color:#f59e0b}',
      '.mtjPainel3D .mtjGrade{display:grid;grid-template-columns:auto 1fr 1fr 1fr;gap:4px 5px;align-items:center}',
      '.mtjPainel3D .mtjGrade b{font-size:11px;color:#cbd5e1;text-align:center}',
      '.mtjPainel3D input{width:100%;box-sizing:border-box;background:#0f172a;color:#f8fafc;border:1px solid #475569;border-radius:4px;padding:3px 4px;font:12px ui-monospace,monospace;text-align:right}',
      '.mtjPainel3D input:focus{outline:2px solid #f59e0b;outline-offset:0}',
      '.mtjPainel3D .mtjLinha{display:flex;align-items:center;gap:6px}',
      '.mtjPainel3D .mtjLinha input{width:70px}',
      '.mtjPainel3D .mtjNota{font-size:11px;color:#94a3b8}',
      '.mtjPainel3D .mtjBtn{border:1px solid #475569;background:#1f2937;color:#f8fafc;border-radius:5px;padding:3px 8px;cursor:pointer;font-size:12px}',
      '.mtjPainel3D .mtjBtn:hover{border-color:#f59e0b}',
      '.mtjGiro{display:inline-flex;align-items:center;gap:4px;white-space:nowrap}',
      '.mtjGiro input{width:52px!important;text-align:right;font:12px ui-monospace,monospace;border-radius:4px;padding:2px 4px;border:1px solid rgba(0,0,0,.35)}',
      '.mtjFaixa .mtjGiro button{padding:3px 8px;font-size:14px;line-height:1}',
      '.mtjPainel3D .mtjGiro button{border:1px solid #475569;background:#1f2937;color:#f8fafc;border-radius:5px;padding:3px 9px;cursor:pointer;font-size:14px}',
      '.mtjGirado{font:600 11.5px ui-monospace,monospace;opacity:.85}',   /* [337ª] girar tudo junto */
    ].join('\n');
    document.head.appendChild(s);
  }

  /* ═════════ faixa logo abaixo do cabeçalho ═════════ */
  let faixa = null, faixaSig = '';
  function topoCabecalho() {
    const cands = [];
    if (em3D()) { const v = V3(); const c = (v._container && v._container.querySelector('.camera-topbar')) || document.querySelector('.camera-topbar'); if (visivel(c)) cands.push(c); }
    const mv = MV(); if (mv && mv._topbarMapaEl && visivel(mv._topbarMapaEl)) cands.push(mv._topbarMapaEl);
    const tb = document.querySelector('.topbar'); if (visivel(tb)) cands.push(tb);
    let y = 0; cands.forEach((c) => { const r = c.getBoundingClientRect(); if (r.bottom > y && r.top < window.innerHeight * 0.4) y = r.bottom; });
    return Math.round(y);
  }
  function desenharFaixa(lista, mArv) {
    css();
    if (!faixa || !faixa.isConnected) { faixa = document.createElement('div'); faixa.className = 'mtjFaixa'; faixa.setAttribute('role', 'status'); document.body.appendChild(faixa); faixaSig = ''; }
    const sig = lista.map((n) => n.id + ':' + n.nome).join('|') + (em3D() ? '#3d' : '#2d');
    if (sig !== faixaSig) {
      faixaSig = sig;
      faixa.innerHTML = lista.map((n) => {
        const qual = qualDe(n), cs = T().camadasDe(mArv, n.id).length;
        return '<span class="mtjTxt">✥ <b>Mover tudo junto</b> ligado na ' + qual + ' "' + esc(n.nome) + '" — ' + (qual === 'camada' ? '' : cs + ' camada(s), ') + '<span data-n="' + esc(n.id) + '">…</span> elemento(s): '
          + (em3D() ? 'mova pelo painel ✥; nada mais é editável no 3D.' : 'arrastar no mapa (ou as setas) move tudo; nada é editado sozinho.')
          + '</span><span class="mtjDelta" data-d="' + esc(n.id) + '" title="Deslocamento desde que a opção foi ligada (ou desde que o mapa foi aberto)">Δ —</span>'
          + htmlGiro(n.id)
          + '<button type="button" data-desligar="' + esc(n.id) + '" title="Desliga &quot;✥ Mover tudo junto&quot; da ' + qual + ' &quot;' + esc(n.nome) + '&quot; — é a mesma opção das configurações (⚙️) dela, que fica desmarcada">⏹ Desativar</button>';
      }).join('');
      faixa.querySelectorAll('[data-desligar]').forEach((b) => { b.onclick = () => definir(b.dataset.desligar, false); });
      ligarGiro(faixa);
    }
    atualizarGirado(faixa);
    faixa.style.top = topoCabecalho() + 'px';
    lista.forEach((n) => {
      const r = referencia(mArv, mArv, n.id), i0 = inicioDe(n.id);
      const sn = faixa.querySelector('[data-n="' + CSS.escape(n.id) + '"]'); if (sn) sn.textContent = String(r.n);
      const sd = faixa.querySelector('[data-d="' + CSS.escape(n.id) + '"]'); if (sd) sd.textContent = 'Δ X ' + fmt(r.x - i0.x, 1) + ' · Y ' + fmt(r.y - i0.y, 1) + ' · Z ' + fmt(r.z - i0.z, 1) + ' m';
    });
  }
  function tirarFaixa() { if (faixa) { faixa.remove(); faixa = null; faixaSig = ''; } }

  /* ═════════ painel do 3D ═════════ */
  let painel = null, painelNo = null;
  function eixosCamera() {
    const v = V3(), eng = v && v._engine, cam = eng && (eng.camera3 || eng.camera); let fx = 0, fz = -1;   /* a câmera do motor é camera3 */
    try { const d = new v._engine.THREE.Vector3(); cam.getWorldDirection(d); if (Math.abs(d.x) > Math.abs(d.z)) { fx = Math.sign(d.x) || 1; fz = 0; } else { fx = 0; fz = Math.sign(d.z) || -1; } } catch (e) { /* câmera ainda não pronta */ }
    return { f: [fx, fz], r: [-fz, fx] };   /* direita = frente girada 90° (Y para cima) */
  }
  const nomeEixo = (v) => (v[0] ? (v[0] > 0 ? '+X' : '−X') : (v[1] > 0 ? '+Z' : '−Z'));
  function passo() { let p = 0.1; try { p = num(localStorage.getItem(LS_PASSO)) || 0.1; } catch (e) { /* ignora */ } return Math.max(0.001, Math.min(100, p)); }
  function montarPainel(no) {
    css();
    painel = document.createElement('div'); painel.className = 'mtjPainel3D'; painelNo = no.id;
    painel.innerHTML = '<div class="mtjCab" title="Arraste para mudar o painel de lugar">✥ Mover tudo junto <span style="font-weight:400;opacity:.85" data-nome></span></div>'
      + '<div class="mtjCorpo">'
      + '<div class="mtjLinha"><span>Passo</span><input type="text" data-passo inputmode="decimal" title="Quanto cada botão desloca, em metros"> <span>m</span><span class="mtjNota" style="margin-left:auto">Shift = ×10</span></div>'
      + '<div class="mtjSetas">'
      + '<button type="button" data-mv="cima" title="Sobe tudo (elevação dos objetos e base das paredes/portas/janelas)">⬆ Cima<small>+Y</small></button>'
      + '<button type="button" data-mv="frente">⏫ Frente<small data-ax="frente"></small></button>'
      + '<button type="button" data-mv="baixo" title="Desce tudo">⬇ Baixo<small>−Y</small></button>'
      + '<button type="button" data-mv="esquerda">⬅ Esquerda<small data-ax="esquerda"></small></button>'
      + '<button type="button" data-mv="tras">⏬ Trás<small data-ax="tras"></small></button>'
      + '<button type="button" data-mv="direita">➡ Direita<small data-ax="direita"></small></button>'
      + '</div>'
      + '<div class="mtjLinha mtjLinhaGiro">' + htmlGiro(no.id) + '</div>'
      + '<div class="mtjGrade"><span></span><b>X</b><b>Y</b><b>Z</b>'
      + '<span title="Centro da caixa (X, Z) e base (Y) de tudo o que está na aba/pasta — digite um valor para levar tudo até ele">Atual</span><input data-v="x"><input data-v="y"><input data-v="z">'
      + '<span title="Quanto já foi deslocado desde que a opção foi ligada (ou desde que o mapa foi aberto) — digite para definir o deslocamento total">Δ início</span><input data-d="x"><input data-d="y"><input data-d="z">'
      + '</div>'
      + '<div class="mtjLinha"><button type="button" class="mtjBtn" data-a="voltar" title="Leva tudo de volta para onde estava quando a opção foi ligada">↺ Voltar ao início</button><button type="button" class="mtjBtn" data-a="desligar" style="margin-left:auto" title="Desliga a opção (a mesma caixa das configurações da aba/pasta)">⏹ Desativar</button></div>'
      + '<div class="mtjNota">Frente/trás/esquerda/direita seguem a câmera (no eixo do mapa mais próximo). Ctrl+Z desfaz cada passo. Enquanto ligado, nada mais é editável no 3D.</div>'
      + '</div>';
    document.body.appendChild(painel);
    const ip = painel.querySelector('[data-passo]'); ip.value = String(passo()).replace('.', ',');
    ip.onchange = () => { const p = num(ip.value); if (p && p > 0) { try { localStorage.setItem(LS_PASSO, String(p)); } catch (e) { /* ignora */ } } ip.value = String(passo()).replace('.', ','); };
    painel.querySelectorAll('[data-mv]').forEach((b) => {
      b.addEventListener('click', (e) => {
        const p = passo() * (e.shiftKey ? 10 : 1), ax = eixosCamera(), k = b.dataset.mv; let dx = 0, dv = 0, dz = 0;
        if (k === 'cima') dv = p; else if (k === 'baixo') dv = -p;
        else { const v = k === 'frente' ? ax.f : k === 'tras' ? [-ax.f[0], -ax.f[1]] : k === 'direita' ? ax.r : [-ax.r[0], -ax.r[1]]; dx = v[0] * p; dz = v[1] * p; }
        deslocar(painelNo, dx, dv, dz, '✥ Mover tudo junto (3D): ' + b.textContent.replace(/[+−][XYZ]$/, '').trim());
      });
    });
    const campo = (inp, eixo, delta) => {
      inp.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') inp.blur(); });
      inp.addEventListener('keyup', (e) => e.stopPropagation()); inp.addEventListener('keypress', (e) => e.stopPropagation());
      inp.addEventListener('focus', () => { inp._editando = true; try { document.exitPointerLock && document.exitPointerLock(); } catch (e) { /* ignora */ } });
      inp.addEventListener('blur', () => { inp._editando = false; atualizarPainel(true); });
      inp.addEventListener('change', () => {
        const val = num(inp.value), m = mapaArvore(); if (val == null || !m) { atualizarPainel(true); return; }
        const r = referencia(m, m, painelNo), i0 = inicioDe(painelNo), atual = delta ? r[eixo] - i0[eixo] : r[eixo], d = val - atual;
        if (Math.abs(d) < 1e-9) return;
        deslocar(painelNo, eixo === 'x' ? d : 0, eixo === 'y' ? d : 0, eixo === 'z' ? d : 0, '✥ Mover tudo junto (3D): ' + eixo.toUpperCase() + (delta ? ' (Δ)' : '') + ' = ' + val);
      });
    };
    ligarGiro(painel);
    painel.querySelectorAll('[data-v]').forEach((i) => campo(i, i.dataset.v, false));
    painel.querySelectorAll('[data-d]').forEach((i) => campo(i, i.dataset.d, true));
    painel.querySelector('[data-a="voltar"]').onclick = () => { const m = mapaArvore(); if (!m) return; const r = referencia(m, m, painelNo), i0 = inicioDe(painelNo); deslocar(painelNo, i0.x - r.x, i0.y - r.y, i0.z - r.z, '✥ Mover tudo junto (3D): voltar ao início'); };
    painel.querySelector('[data-a="desligar"]').onclick = () => definir(painelNo, false);
    /* não deixa o clique no painel chegar ao 3D (pointer lock / seleção) */
    ['pointerdown', 'mousedown', 'click', 'dblclick', 'wheel', 'contextmenu'].forEach((t) => painel.addEventListener(t, (e) => e.stopPropagation()));
    try { if (window.JanelaArrastavel) JanelaArrastavel.ligar(painel, painel.querySelector('.mtjCab'), { aoMover: () => { painel._movido = true; } }); } catch (e) { /* ignora */ }
    posicionarPainel(true);
  }
  function posicionarPainel(forcar) {
    if (!painel || (!forcar && painel._movido)) return;
    const fb = faixa && faixa.isConnected ? faixa.getBoundingClientRect().bottom : topoCabecalho();
    if (!painel.style.left || forcar) { painel.style.left = '12px'; }
    painel.style.top = Math.round(fb + 8) + 'px';
  }
  function atualizarPainel(forcarCampos) {
    if (!painel) return; const m = mapaArvore(), no = m && noDe(m, painelNo); if (!no) return;
    atualizarGirado(painel);
    const sn = painel.querySelector('[data-nome]'); if (sn) sn.textContent = '— ' + qualDe(no) + ' "' + no.nome + '"';
    const ax = eixosCamera(), tx = { frente: ax.f, tras: [-ax.f[0], -ax.f[1]], direita: ax.r, esquerda: [-ax.r[0], -ax.r[1]] };
    painel.querySelectorAll('[data-ax]').forEach((s) => { s.textContent = nomeEixo(tx[s.dataset.ax]); });
    const r = referencia(m, m, painelNo), i0 = inicioDe(painelNo);
    const pôr = (inp, v, s) => { if (inp && !inp._editando && (forcarCampos || document.activeElement !== inp)) inp.value = fmt(v, s); };
    ['x', 'y', 'z'].forEach((e) => { pôr(painel.querySelector('[data-v="' + e + '"]'), r[e], false); pôr(painel.querySelector('[data-d="' + e + '"]'), r[e] - i0[e], true); });
  }
  function tirarPainel() { if (painel) { painel.remove(); painel = null; painelNo = null; } }

  /* ═════════ trava do 3D (nada editável enquanto ligado) ═════════ */
  let travado = false;
  const bloqueado = () => travado;
  function avisoTrava() { const t = performance.now(); if (t - (avisoTrava.t || 0) < 1500) return; avisoTrava.t = t; toast('✥ "Mover tudo junto" está ligado: nada é editável no 3D. Use o painel ✥ ou desative na faixa de cima.', 'warn'); }
  function instalarTrava() {
    const v = V3(); if (!v || v._mtjTrava) return; v._mtjTrava = true;
    const emb = (nome, devolve) => { const f = v[nome]; if (typeof f !== 'function') return; v[nome] = function () { if (bloqueado()) { avisoTrava(); return devolve; } return f.apply(this, arguments); }; };
    emb('_cliqueEdicao3D'); emb('_placeWithBuildTool'); emb('_paintTijoloClick');
    const sel0 = v._selectBuildTool;
    if (typeof sel0 === 'function') v._selectBuildTool = function (tool) { if (bloqueado() && tool) { avisoTrava(); return; } return sel0.apply(this, arguments); };
    /* Alt+arrastar objeto e o botão de Modo Edição: pegos antes de tudo, na captura da janela */
    window.addEventListener('mousedown', (e) => { if (!bloqueado()) return; const c = document.getElementById('v3d-canvas'); if (e.altKey && c && e.target === c) { e.stopImmediatePropagation(); e.preventDefault(); avisoTrava(); } }, true);
    window.addEventListener('click', (e) => { if (!bloqueado()) return; const b = e.target && e.target.closest && e.target.closest('#v3d-modelar-toggle'); if (b) { e.stopImmediatePropagation(); e.preventDefault(); avisoTrava(); } }, true);
    window.addEventListener('keydown', (e) => { if (!bloqueado() || !em3D()) return; if ((e.key === 'Delete' || e.key === 'Backspace') && !(document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName))) { e.stopImmediatePropagation(); e.preventDefault(); avisoTrava(); } }, true);
  }
  function travar(sim) {
    const v = V3(); if (!v) return; instalarTrava();
    if (sim && !travado) {
      travado = true; v._mtjEdicaoAntes = !!v._modelarObjetosHabilitado;
      try { if (v._buildTool) { v._buildTool = null; v._wallChainStart = null; v._renderHotbar && v._renderHotbar(); } } catch (e) { /* ignora */ }
      v._modelarObjetosHabilitado = false; try { v._syncModelarToggleUI3D && v._syncModelarToggleUI3D(); } catch (e) { /* ignora */ }
      const b = document.getElementById('v3d-modelar-toggle'); if (b) { b._mtjTitulo = b.title; b.title = '✥ "Mover tudo junto" ligado: o 3D fica só para olhar/andar (desative na faixa de cima para editar)'; b.style.opacity = '.55'; }
      try { v._closeCard3D && v._closeCard3D(); } catch (e) { /* ignora */ }
    } else if (!sim && travado) {
      travado = false;
      if (v._mtjEdicaoAntes) { v._modelarObjetosHabilitado = true; try { v._syncModelarToggleUI3D && v._syncModelarToggleUI3D(); } catch (e) { /* ignora */ } }
      const b = document.getElementById('v3d-modelar-toggle'); if (b) { if (b._mtjTitulo != null) b.title = b._mtjTitulo; b.style.opacity = ''; }
    }
  }

  /* ═════════ vigia: liga/desliga faixa, painel e trava ═════════ */
  function atualizar(forcarCampos) {
    try {
      const mArv = mapaArvore(), lista = ativos(mArv), tela = em3D() || em2D();
      if (!lista.length || !tela) { tirarFaixa(); tirarPainel(); travar(false); return; }
      desenharFaixa(lista, mArv);
      if (em3D()) {
        travar(true);
        const alvo = lista.find((n) => n.id === painelNo) || lista[0];
        if (!painel || !painel.isConnected || painelNo !== alvo.id) { tirarPainel(); montarPainel(alvo); }
        posicionarPainel(false); atualizarPainel(forcarCampos);
      } else { tirarPainel(); travar(false); }
    } catch (e) { console.warn('[MoverTudoJunto]', e); }
  }
  /* ═════════ [328ª] a caixa "✥ Mover tudo junto" nas Propriedades da CAMADA e na edição da sub-camada (configurações da aba/pasta) ═════════ */
  const CAIXA_TIT = 'Com isto ligado, clicar e arrastar no mapa (ou as setas) move TODOS os elementos desta camada juntos — paredes, objetos, textos, portas, janelas, medidas e traços —, sem editar um elemento só. No Ver em 3D aparece o painel ✥ (X, Y, Z) e nada mais é editável. A faixa amarela mostra os deltas e tem o botão para desativar.';
  function caixaCamada(id, liga, lid) { return '<label class="map-panel-field" title="' + esc(CAIXA_TIT) + '"><span>✥ Mover tudo junto (esta camada)</span><input type="checkbox" id="' + id + '" data-mtj328="' + esc(lid) + '"' + (liga ? ' checked' : '') + '></label>'; }
  function instalarCaixas() {
    const mv = MV(); if (!mv || typeof mv._openLayerPropertiesPanelImpl !== 'function') { setTimeout(instalarCaixas, 600); return; }
    if (mv._mtj328) return; mv._mtj328 = true;
    const o0 = mv._openLayerPropertiesPanelImpl;
    mv._openLayerPropertiesPanelImpl = function (layerId) {
      const r = o0.apply(this, arguments);
      try {
        const bd = this._layerPropsModalEl, b = bd && bd.querySelector('#layerprops-bloqueada'), l = this._map && T().camada(this._map, layerId);
        if (b && l && !bd.querySelector('#layerprops-junto328')) {
          b.closest('label').insertAdjacentHTML('afterend', caixaCamada('layerprops-junto328', !!l.moverJunto, layerId));
          bd.querySelector('#layerprops-junto328').onchange = (e) => definir(layerId, !!e.target.checked);
        }
      } catch (e) { console.warn('[MoverTudoJunto] propriedades da camada', e); }
      return r;
    };
    const GLS = window.GroupLayerSettings;
    if (GLS && typeof GLS.desenhar === 'function' && !GLS._mtj328) {
      GLS._mtj328 = true; const d0 = GLS.desenhar;
      GLS.desenhar = function () {
        const r = d0.apply(this, arguments);
        try {
          const st = this._st, el = this._el, m = st && st.mv && st.mv._map, b = el && el.querySelector('#gls-c-bloq'), l = m && st.sel && T().camada(m, st.sel);
          if (b && l && !el.querySelector('#gls-c-junto328')) { const id = l.id; b.closest('label').insertAdjacentHTML('afterend', caixaCamada('gls-c-junto328', !!l.moverJunto, id)); el.querySelector('#gls-c-junto328').onchange = (e) => definir(id, !!e.target.checked); }
        } catch (e) { console.warn('[MoverTudoJunto] sub-camada', e); }
        return r;
      };
    }
  }
  instalarCaixas();
  setInterval(() => atualizar(false), 500);
  window.addEventListener('resize', () => { if (faixa) faixa.style.top = topoCabecalho() + 'px'; posicionarPainel(false); });

  window.MoverTudoJunto = { ativos, referencia, deslocar, aplicar, girar, girarMapa, htmlGiro, ligarGiro, atualizarGirado, selecionar, definir, aoMudar, atualizar, eixosCamera, inicioDe, _estado: () => ({ travado, painelNo, inicio }) };
})();
