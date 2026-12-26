/* js/hud-metricas.js — [346ª rodada] HUD DE PERFORMANCE CONFIGURÁVEL E MAIS ROBUSTO + FAIXA DE INFORMAÇÕES DO "VER EM 3D"
 * (window.HudMetricas346).
 *
 * Pedidos (verbatim):
 *  • "Coloque no 'Ver em 3D' como opção a faixa de informações igual à da extensão ('14 fps · resolução 50 % · 22.942 triângulos · 23
 *    chamadas'), com a seleção interativa das informações que vão aparecer."
 *  • "O HUD de performance (Configurações do app › Mapa, 3D e aparelho › 📊 HUD de performance, e o botão do rodapé do 2D) deve ser
 *    pesquisado e ficar robusto. Deve dar para selecionar as informações, a ordem delas e o estilo de forma interativa."
 *
 * Causa: o HUD (js/perf.js) mostrava sempre as mesmas 3 linhas (FPS / CPU~ / RAM), sem escolha; o FPS era uma média de 500 ms (esconde
 * engasgos); quando a aba perdia o foco o requestAnimationFrame para e o HUD congelava no último valor; se o elemento saía da página (troca
 * de tela que apaga o contêiner) ele sumia até recarregar.
 *
 * O que faz (pesquisa: assets/pesquisas/…-346b):
 *  • REGISTRO DE MÉTRICAS (o mesmo para o HUD e para a faixa): FPS, tempo do quadro (média), FPS dos 1 % mais lentos ("1 % low", como nos
 *    medidores de jogos), pior quadro dos últimos 2 s, CPU~, RAM (heap JS), resolução (% dos pixels), pixels desenhados, triângulos,
 *    chamadas de desenho, objetos desenhados, geometrias/texturas na GPU, shaders, tempo de GPU, distância de renderização, estado da
 *    adaptação, tarefas longas (> 50 ms) nos últimos 10 s e a tela atual.
 *  • HUD: escolher as informações, a ordem (arrastar ⠿ ou ↑↓) e o estilo (tamanho da letra, cor, fundo, em coluna ou em linha) —
 *    em Configurações do app › 📊 (botão "⚙ Informações, ordem e estilo…") ou com duplo clique no próprio HUD.
 *  • ROBUSTO: tempos de cada quadro guardados num anel (120 quadros); um vigia de 1 s atualiza o HUD mesmo com a aba sem foco (rAF parado),
 *    devolve o HUD à página se ele sumir e reinicia o relógio dele se parar; cada métrica é calculada isolada (uma falha não apaga as outras).
 *  • FAIXA DE INFORMAÇÕES do Ver em 3D (Configurações 3D › "Faixa de informações", padrão desligada): uma linha "14 fps · resolução 50 % ·
 *    22.942 triângulos · 23 chamadas" no canto do 3D; clique nela para escolher as informações e a ordem.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const cfg = () => (window.MapConfig && MapConfig._cache) || {};
  const setCfg = (o) => { try { MapConfig.set(o); } catch (e) { /* ignora */ } };
  const P = () => (typeof Perf !== 'undefined' ? Perf : null);
  const nf = (n) => Math.round(n).toLocaleString('pt-BR');
  /* ── tempos de quadro (anel) ── */
  const anel = new Float32Array(240); let an = 0, aq = 0, tUlt = 0;
  function marcarQuadro(t) { if (tUlt) { const dt = t - tUlt; if (dt > 0 && dt < 5000) { anel[an] = dt; an = (an + 1) % anel.length; aq = Math.min(aq + 1, anel.length); } } tUlt = t; }
  function tempos(n) { const k = Math.min(n || 120, aq), r = []; for (let i = 0; i < k; i++) r.push(anel[(an - 1 - i + anel.length) % anel.length]); return r; }
  const longas = [];
  try { new PerformanceObserver((l) => l.getEntries().forEach((e) => longas.push(performance.now()))).observe({ type: 'longtask', buffered: false }); } catch (e) { /* navegador sem longtask */ }
  /* ── contexto: motor 3D visível? ── */
  function motor() {
    const V = window.View3D, E = V && V._engine; if (!E || !E.renderer) return null;
    const c = V._container; if (c && (!c.isConnected || c.offsetParent === null)) return null; return E;
  }
  const info3 = (E) => { const q = window.PainelQuadro && PainelQuadro.ult; const g = E.getRenderInfo ? E.getRenderInfo() : {}; return { tri: q && q.tri ? q.tri : g.triangles || 0, dc: q && q.dc ? q.dc : g.drawCalls || 0, des: g.desenhados }; };
  const ad = (E) => E && E._estadoAdaptativo;
  /* id, nome (lista), rótulo curto (HUD), valor → { h: texto do HUD, f: texto da faixa } ou null (indisponível agora) */
  const M = [
    { id: 'fps', nome: 'FPS (quadros por segundo)', fn: () => { const p = P(); const v = p ? p._fps : 0; return { h: '<b>' + v + '</b>', f: v + ' fps', r: 'FPS' }; } },
    { id: 'ms', nome: 'Tempo do quadro (média)', fn: () => { const t = tempos(60); if (!t.length) return null; const m = t.reduce((a, b) => a + b, 0) / t.length; return { r: 'Quadro', h: '<b>' + m.toFixed(1) + '</b> ms', f: m.toFixed(1) + ' ms/quadro' }; } },
    { id: 'low1', nome: 'FPS dos 1 % quadros mais lentos (1 % low)', fn: () => { const t = tempos(240).sort((a, b) => b - a); if (t.length < 20) return null; const k = Math.max(1, Math.round(t.length / 100)); const m = t.slice(0, k).reduce((a, b) => a + b, 0) / k; const v = Math.round(1000 / m); return { r: '1% low', h: '<b>' + v + '</b> fps', f: '1% low ' + v + ' fps' }; } },
    { id: 'pior', nome: 'Pior quadro (últimos 2 s)', fn: () => { const t = tempos(120); if (!t.length) return null; let s = 0, w = 0; for (const x of t) { s += x; if (x > w) w = x; if (s > 2000) break; } return { r: 'Pior', h: '<b style="color:' + (w > 100 ? '#ef5a5a' : w > 40 ? '#e8b339' : 'inherit') + '">' + Math.round(w) + '</b> ms', f: 'pior ' + Math.round(w) + ' ms' }; } },
    { id: 'cpu', nome: 'CPU (estimativa pelo tempo de trabalho do quadro)', fn: () => { const p = P(); const v = p ? p._cpuPct : 0; const c = v > 80 ? '#ef5a5a' : v > 50 ? '#e8b339' : '#3ecf8e'; return { r: 'CPU', h: '<b style="color:' + c + '">' + v + '%</b>', f: 'CPU ' + v + ' %' }; } },
    { id: 'ram', nome: 'RAM (memória JavaScript)', fn: () => { const N3 = window.Navegador375 && Navegador375.ram && Navegador375.ram(); if (N3) return { r: 'RAM', h: '<b title="' + N3.dica + '">' + N3.texto + '</b>', f: 'RAM ' + N3.texto }; const m = performance.memory; if (!m) return { r: 'RAM', h: 'indisponível', f: 'RAM —' }; return { r: 'RAM', h: '<b' + (m.estimado ? ' title="Estimativa: este navegador não informa a memória; soma do que o app sabe que guarda">≈ ' : '>') + (m.usedJSHeapSize / 1048576).toFixed(0) + ' / ' + (m.jsHeapSizeLimit / 1048576).toFixed(0) + ' MB</b>', f: (m.usedJSHeapSize / 1048576).toFixed(0) + ' MB' }; } },
    { id: 'res', nome: 'Resolução (% dos pixels, 3D)', fn: () => { const E = motor(); if (!E) return null; const e = E._escalaAdaptativa || 1; const v = Math.round(e * 100); return { r: 'Resolução', h: '<b>' + v + ' %</b>', f: 'resolução ' + v + ' %' }; } },
    { id: 'px', nome: 'Pixels desenhados (3D)', fn: () => { const E = motor(); if (!E || !E.renderer.getDrawingBufferSize || !window.THREE && !E.THREE) return null; const T = E.THREE || window.THREE; const v = E.renderer.getDrawingBufferSize(new T.Vector2()); return { r: 'Pixels', h: '<b>' + v.x + '×' + v.y + '</b>', f: v.x + '×' + v.y + ' px' }; } },
    { id: 'tri', nome: 'Triângulos no quadro (3D)', fn: () => { const E = motor(); if (!E) return null; const v = info3(E).tri; return { r: 'Triâng.', h: '<b>' + nf(v) + '</b>', f: nf(v) + ' triângulos' }; } },
    { id: 'calls', nome: 'Chamadas de desenho (3D)', fn: () => { const E = motor(); if (!E) return null; const v = info3(E).dc; return { r: 'Chamadas', h: '<b>' + nf(v) + '</b>', f: nf(v) + ' chamadas' }; } },
    { id: 'obj', nome: 'Objetos desenhados (3D)', fn: () => { const E = motor(); if (!E) return null; const v = info3(E).des; if (v == null) return null; return { r: 'Objetos', h: '<b>' + nf(v) + '</b>', f: nf(v) + ' objetos' }; } },
    { id: 'mem', nome: 'Geometrias / texturas na GPU (3D)', fn: () => { const E = motor(); const m = E && E.renderer.info && E.renderer.info.memory; if (!m) return null; return { r: 'GPU mem', h: '<b>' + nf(m.geometries) + '</b> geo · <b>' + nf(m.textures) + '</b> tex', f: nf(m.geometries) + ' geometrias · ' + nf(m.textures) + ' texturas' }; } },
    { id: 'prog', nome: 'Shaders compilados (3D)', fn: () => { const E = motor(); const p = E && E.renderer.info && E.renderer.info.programs; if (!p) return null; return { r: 'Shaders', h: '<b>' + p.length + '</b>', f: p.length + ' shaders' }; } },
    { id: 'gpu', nome: 'Tempo de GPU (quando o navegador mede)', fn: () => { const g = window.PainelQuadro && PainelQuadro.gpu; if (!motor() || !g || g.ms == null) return null; return { r: 'GPU', h: '<b>' + (+g.ms).toFixed(1) + '</b> ms', f: 'GPU ' + (+g.ms).toFixed(1) + ' ms' }; } },
    { id: 'dist', nome: 'Distância de renderização (3D)', fn: () => { const E = motor(); if (!E || !E._renderDistance) return null; const v = Math.round(E._renderDistance()); return { r: 'Distância', h: '<b>' + v + ' m</b>', f: 'distância ' + v + ' m' }; } },
    { id: 'adapt', nome: 'Estado da adaptação (campos adaptativos)', fn: () => { const a = ad(motor()); if (!a) return null; const t = a.gargalo === 'esgotado' ? 'no limite' : a.gargalo === 'ajustando' ? 'ajustando' + (a.ultimo ? ' (' + a.ultimo + ')' : '') : 'ok'; return { r: 'Adapt.', h: '<b>' + t + '</b> · alvo ' + a.alvo, f: 'adaptação ' + t }; } },
    { id: 'longas', nome: 'Tarefas longas (> 50 ms) nos últimos 10 s', fn: () => { const t = performance.now(); while (longas.length && longas[0] < t - 10000) longas.shift(); const v = longas.length; return { r: 'Travadas', h: '<b style="color:' + (v > 3 ? '#ef5a5a' : v ? '#e8b339' : 'inherit') + '">' + v + '</b> /10 s', f: v + ' travadas/10 s' }; } },
    { id: 'tela', nome: 'Tela atual', fn: () => { const t = motor() ? 'Ver em 3D' : (window.MapView && MapView._renderer && document.querySelector('.map2d-wrap, #map-canvas')) ? 'Mapa 2D' : (document.body.dataset.screen || '—'); return { r: 'Tela', h: '<b>' + t + '</b>', f: t }; } },
  ];
  const porId = {}; M.forEach((m) => { porId[m.id] = m; });
  const HUD_PAD = ['fps', 'cpu', 'ram'], FAIXA_PAD = ['fps', 'res', 'tri', 'calls'];
  const hudSel = () => (Array.isArray(cfg().hudMetricas346) && cfg().hudMetricas346.length ? cfg().hudMetricas346 : HUD_PAD).filter((id) => porId[id]);
  const hudOrdem = () => (Array.isArray(cfg().hudOrdem346) ? cfg().hudOrdem346 : hudSel());
  const faixaSel = () => (Array.isArray(cfg().faixaMetricas346) && cfg().faixaMetricas346.length ? cfg().faixaMetricas346 : FAIXA_PAD).filter((id) => porId[id]);
  const faixaOrdem = () => (Array.isArray(cfg().faixaOrdem346) ? cfg().faixaOrdem346 : faixaSel());
  const estilo = () => Object.assign({ fonte: 11, cor: '#baffce', fundo: 0.82, linha: false }, cfg().hudEstilo346 || {});
  function valores(ids) { return ids.map((id) => { try { const v = porId[id].fn(); return v ? Object.assign({ id }, v) : null; } catch (e) { return null; } }).filter(Boolean); }

  /* ── HUD ── */
  let hudUlt = 0;
  function renderHud() {
    const p = P(); if (!p || !p._hudEl || !p.enabled) return; hudUlt = performance.now();
    const s = estilo(), el = p._hudEl, vs = valores(hudSel());
    el.style.fontSize = Math.max(8, Math.min(22, +s.fonte || 11)) + 'px'; el.style.color = s.cor || '#baffce'; el.style.background = 'rgba(10,12,16,' + Math.max(0, Math.min(1, +s.fundo)) + ')';
    el.style.whiteSpace = s.linha ? 'nowrap' : ''; el.title = 'HUD de performance — duplo clique: escolher informações, ordem e estilo; arraste para mover';
    el.innerHTML = s.linha ? vs.map((v) => (v.r ? v.r + ' ' : '') + v.h).join(' <span style="opacity:.5">·</span> ') : vs.map((v) => '<div>' + (v.r ? v.r + ': ' : '') + v.h + '</div>').join('') || '<div style="opacity:.6">(nenhuma informação escolhida)</div>';
  }
  function instalarPerf() {
    const p = P(); if (!p || p._hud346) return !!(p && p._hud346); p._hud346 = true;
    const ms0 = p.markFrameStart; p.markFrameStart = function () { marcarQuadro(performance.now()); return ms0.apply(this, arguments); };
    const r0 = p._render; p._render = function () { p._pintou375 = performance.now(); try { renderHud(); } catch (e) { try { r0.apply(this, arguments); } catch (er) { /* ignora */ } } };
    const t0 = p._tick; p._tick = function (t) { p._tickVivo346 = performance.now(); return t0.apply(this, arguments); };
    /* vigia: aba sem foco (rAF parado), HUD fora da página, relógio parado */
    setInterval(() => {
      try {
        if (!p.enabled || !p._hudEl) return;
        if (!p._hudEl.isConnected) document.body.appendChild(p._hudEl);
        if (performance.now() - (p._tickVivo346 || 0) > 3000 && !document.hidden) { p._tickVivo346 = performance.now(); requestAnimationFrame((tt) => p._tick(tt)); }
        if (performance.now() - hudUlt > 1500) renderHud();
      } catch (e) { /* ignora */ }
    }, 1000);
    try { p._hudEl && p._hudEl.addEventListener('dblclick', (e) => { e.preventDefault(); abrirConfigHud(); }); } catch (e) { /* ignora */ }
    return true;
  }
  function abrirConfigHud() {
    const LO = window.ListaOrdenavel346; if (!LO) return;
    const j = LO.janela('📊 HUD de performance', 340), s = estilo();
    j.corpo.innerHTML = '<div style="font-size:12px;opacity:.8;margin-bottom:4px">Marque as informações, arraste ⠿ para a ordem. Muda na hora.</div><div class="h346-lista"></div>'
      + '<fieldset style="margin-top:8px;border:1px solid var(--border,#2a303a);border-radius:8px;padding:6px 8px"><legend style="font-size:12px">Estilo</legend>'
      + '<label style="display:flex;justify-content:space-between;gap:8px;margin:3px 0">Tamanho da letra <input type="range" min="8" max="22" step="1" data-k="fonte" value="' + s.fonte + '"></label>'
      + '<label style="display:flex;justify-content:space-between;gap:8px;margin:3px 0">Fundo (opacidade) <input type="range" min="0" max="1" step="0.05" data-k="fundo" value="' + s.fundo + '"></label>'
      + '<label style="display:flex;justify-content:space-between;gap:8px;margin:3px 0">Cor do texto <input type="color" data-k="cor" value="' + s.cor + '"></label>'
      + '<label style="display:flex;gap:6px;margin:3px 0"><input type="checkbox" data-k="linha"' + (s.linha ? ' checked' : '') + '> Em uma linha só (em vez de coluna)</label>'
      + '<button type="button" class="btn secondary sm" data-a="pad" data-pad375="hud" style="margin-top:4px">Voltar ao padrão</button></fieldset>';
    const todos = M.map((m) => ({ id: m.id, nome: m.nome }));
    const ordem = hudOrdem().concat(M.map((m) => m.id).filter((id) => hudOrdem().indexOf(id) < 0));
    LO.montar(j.corpo.querySelector('.h346-lista'), { itens: todos, ordem, ativos: hudSel(), aoMudar: (r) => { setCfg({ hudMetricas346: r.ativos, hudOrdem346: r.ordem }); setTimeout(renderHud, 30); } });
    j.corpo.querySelectorAll('[data-k]').forEach((i) => i.addEventListener('input', () => { const n = estilo(); n[i.dataset.k] = i.type === 'checkbox' ? i.checked : i.type === 'range' ? +i.value : i.value; setCfg({ hudEstilo346: n }); setTimeout(renderHud, 30); }));
    j.corpo.querySelector('[data-a="pad"]').addEventListener('click', () => { setCfg({ hudMetricas346: null, hudOrdem346: null, hudEstilo346: null }); j.fechar(); setTimeout(() => { renderHud(); abrirConfigHud(); }, 60); });
    const p = P(); if (p && !p.enabled) { const a = document.createElement('div'); a.style.cssText = 'margin-top:8px;font-size:12px;color:#e8b339'; a.textContent = 'O HUD está desligado — ligue em "Mostrar HUD" ou no botão 📊 do rodapé do mapa para ver as mudanças.'; j.corpo.appendChild(a); }
  }
  /* botão nas Configurações do app › 📊 HUD de performance */
  setInterval(() => {
    const cb = document.getElementById('st-hud'); if (!cb || document.getElementById('st-hud-cfg346')) return;
    const lab = cb.closest('label'); const b = document.createElement('button'); b.type = 'button'; b.id = 'st-hud-cfg346'; b.className = 'btn secondary sm'; b.style.marginTop = '6px';
    b.textContent = '⚙ Informações, ordem e estilo…'; b.title = 'Escolher o que o HUD mostra (FPS, 1 % low, pior quadro, triângulos, chamadas, tarefas longas…), a ordem e o estilo. Também abre com duplo clique no HUD.';
    b.addEventListener('click', abrirConfigHud); lab.parentNode.insertBefore(b, lab.nextSibling);
  }, 900);

  /* ── FAIXA DE INFORMAÇÕES DO VER EM 3D ── */
  let faixa = null;
  const faixaOn = () => cfg().faixa3D346 === true;
  function posFaixa() {
    const E = motor(); if (!faixa) return; if (!E || !faixaOn()) { faixa.style.display = 'none'; return; }
    const V = window.View3D, cands = [E.canvas, V && V._container && V._container.querySelector('#v3d-canvas'), E.renderer.domElement, V && V._container].filter(Boolean); let r = { width: 0 }; for (const cv of cands) { const q = cv.getBoundingClientRect && cv.getBoundingClientRect(); if (q && q.width > 0 && q.height > 0) { r = q; break; } } if (!r.width) { faixa.style.display = 'none'; return; }
    faixa.style.display = ''; const pos = cfg().faixaPos346 || 'baixo-esq';
    const fw = faixa.offsetWidth, fh = faixa.offsetHeight;
    const x = /esq/.test(pos) ? r.left + 8 : /dir/.test(pos) ? r.right - fw - 8 : r.left + (r.width - fw) / 2;
    const y = /alto/.test(pos) ? r.top + 8 : r.bottom - fh - 52;
    faixa.style.left = Math.round(Math.max(0, x)) + 'px'; faixa.style.top = Math.round(Math.max(0, y)) + 'px';
  }
  function renderFaixa() {
    if (!faixaOn()) { if (faixa) faixa.style.display = 'none'; return; }
    if (!motor()) { if (faixa) faixa.style.display = 'none'; return; }
    if (!faixa || !faixa.isConnected) {
      faixa = document.createElement('div'); faixa.className = 'faixa346';
      faixa.style.cssText = 'position:fixed;z-index:2147483640;pointer-events:auto;cursor:pointer;font:12px/1.3 system-ui,sans-serif;color:#e8f1ff;background:rgba(10,14,20,.62);border:1px solid rgba(255,255,255,.12);border-radius:7px;padding:3px 9px;white-space:nowrap;font-variant-numeric:tabular-nums;user-select:none';
      faixa.title = 'Faixa de informações — clique para escolher o que aparece e a ordem';
      faixa.addEventListener('click', abrirConfigFaixa); ['mousedown', 'pointerdown'].forEach((t) => faixa.addEventListener(t, (e) => e.stopPropagation()));
      document.body.appendChild(faixa);
    }
    faixa.textContent = valores(faixaSel()).map((v) => v.f).join(' · ') || '(clique para escolher as informações)';
    posFaixa();
  }
  function abrirConfigFaixa() {
    const LO = window.ListaOrdenavel346; if (!LO) return;
    const j = LO.janela('📏 Faixa de informações do 3D', 330);
    const pos = cfg().faixaPos346 || 'baixo-esq';
    j.corpo.innerHTML = '<div style="font-size:12px;opacity:.8;margin-bottom:4px">Marque o que aparece na faixa e arraste ⠿ para a ordem.</div><div class="f346-lista"></div>'
      + '<label style="display:flex;justify-content:space-between;gap:8px;margin-top:8px">Posição <select data-k="pos">' + [['baixo-esq', 'Embaixo, à esquerda'], ['baixo', 'Embaixo, no meio'], ['baixo-dir', 'Embaixo, à direita'], ['alto-esq', 'No alto, à esquerda'], ['alto', 'No alto, no meio'], ['alto-dir', 'No alto, à direita']].map(([v, t]) => '<option value="' + v + '"' + (v === pos ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label>'
      + '<label style="display:flex;gap:6px;margin-top:6px"><input type="checkbox" data-k="on" checked> Mostrar a faixa</label>';
    const ordem = faixaOrdem().concat(M.map((m) => m.id).filter((id) => faixaOrdem().indexOf(id) < 0));
    LO.montar(j.corpo.querySelector('.f346-lista'), { itens: M.map((m) => ({ id: m.id, nome: m.nome })), ordem, ativos: faixaSel(), aoMudar: (r) => { setCfg({ faixaMetricas346: r.ativos, faixaOrdem346: r.ordem }); setTimeout(renderFaixa, 30); } });
    j.corpo.querySelector('[data-k="pos"]').addEventListener('change', (e) => { setCfg({ faixaPos346: e.target.value }); setTimeout(renderFaixa, 30); });
    j.corpo.querySelector('[data-k="on"]').addEventListener('change', (e) => { setCfg({ faixa3D346: e.target.checked }); const c = document.getElementById('mc-faixa346'); if (c) c.checked = e.target.checked; setTimeout(renderFaixa, 30); });
  }
  /* rAF dos quadros do 3D também alimenta o anel quando o HUD está desligado (para a faixa) */
  /* [378ª] só com a faixa ligada e o 3D na tela */
  const quadros = () => { const p = P(); if (!(p && p.enabled)) marcarQuadro(performance.now()); };
  if (window.Repouso378) Repouso378.laco('faixa do 3D', quadros, () => faixaOn() && !!motor()); else (function volta() { quadros(); requestAnimationFrame(volta); })();
  setInterval(() => { try { renderFaixa(); } catch (e) { /* ignora */ } }, 500);
  window.addEventListener('resize', () => { try { posFaixa(); } catch (e) { /* ignora */ } });
  /* opção nas Configurações 3D (logo depois do selo da resolução) */
  setInterval(() => {
    const ref = document.getElementById('mc-selo-sem-adapt346'); if (!ref || document.getElementById('mc-faixa346')) return;
    const l = document.createElement('label'); l.className = 'radio-opt'; l.style.marginTop = '8px';
    l.innerHTML = '<input type="checkbox" id="mc-faixa346"' + (faixaOn() ? ' checked' : '') + '><span><span class="t">📏 Faixa de informações (fps · resolução · triângulos · chamadas)</span><br><span class="d">Uma linha no canto do 3D, igual à da extensão. Clique nela (ou em "Escolher…") para escolher as informações, a ordem e a posição.</span> <button type="button" class="btn secondary sm" id="mc-faixa-cfg346" style="margin-top:3px">Escolher…</button></span>';
    const lab = ref.closest('label'); lab.parentNode.insertBefore(l, lab.nextSibling);
    l.querySelector('input').addEventListener('change', (e) => { setCfg({ faixa3D346: e.target.checked }); setTimeout(renderFaixa, 30); });
    l.querySelector('#mc-faixa-cfg346').addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); abrirConfigFaixa(); });
  }, 900);
  /* [375ª B] já está de fábrica? → o botão ↺ fica esmaecido (js/fabrica-375.js) */
  (window.FABRICA375 = window.FABRICA375 || []).push(['[data-pad375="hud"]', () => { const e = estilo(), p = { fonte: 11, cor: '#baffce', fundo: 0.82, linha: false }; return JSON.stringify(hudSel()) === JSON.stringify(HUD_PAD) && Object.keys(p).every((k) => String(e[k]) === String(p[k])); }]);
  window.HudMetricas346 = { METRICAS: M, valores, tempos, abrirConfigHud, abrirConfigFaixa, renderHud, renderFaixa };
  let n = 0; const iv = setInterval(() => { if (instalarPerf() || ++n > 150) clearInterval(iv); }, 200);
})();
