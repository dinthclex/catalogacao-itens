/* =====================================================================================================================
 * js/bezier-editor.js — [289ª rodada, 25/10/2026] JANELA "✏️ CURVA BÉZIER" (pontos de controle arrastáveis).
 *
 * Pedido (Cúpula de fechamento): "Deve haver um controle mais detalhado da curvatura em uma janela à parte, com pontos de controle de
 * Bézier. Isso também para os objetos 'Cobertura' que são curvas."
 *   • Curva Bézier cúbica normalizada: P0 = (0, 0) e P3 = (1, 0) são os pés do arco (fixos); P1 e P2 são os pontos de controle, arrastáveis
 *     com o mouse/dedo (ou digitados). x de 0 a 1 = de um pé ao outro; y em frações da flecha (altura do arco).
 *   • A linha tracejada "flecha" marca o ponto mais alto da curva: no 3D a curva é reescalada para esse ponto ficar exatamente na altura do
 *     objeto (a forma muda, a altura não).
 *   • "Simétrica" (padrão): P2 espelha P1. "↺ Padrão" volta aos pontos equivalentes à barra Curvatura do painel.
 *   • O 3D atualiza ao soltar o ponto (e a cada ~0,2 s enquanto arrasta). Esc ou "Fechar" fecham.
 * Uso: BezierEditor289.abrir({ titulo, valor: {x1,y1,x2,y2} | null, padrao: {x1,y1,x2,y2}, rotulos: {base, topo}, aoMudar(v), aoFechar() })
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const YMAX = 2, cl = (v, a, b) => Math.max(a, Math.min(b, v)), r2 = (v) => Math.round(v * 100) / 100;
  let aberto = null;
  const bez = (v, t) => { const u = 1 - t; return [3 * u * u * t * v.x1 + 3 * u * t * t * v.x2 + t * t * t, 3 * u * u * t * v.y1 + 3 * u * t * t * v.y2]; };
  const pico = (v) => { let pk = 0; for (let i = 0; i <= 64; i++) pk = Math.max(pk, bez(v, i / 64)[1]); return pk; };

  function fechar() { if (!aberto) return; const a = aberto; aberto = null; try { a.el.remove(); document.removeEventListener('keydown', a.tecla, true); } catch (e) { /* ignora */ } try { if (a.pend) a.o.aoMudar(a.pend); } catch (e) { /* ignora */ } try { a.o.aoFechar && a.o.aoFechar(); } catch (e) { /* ignora */ } }

  function abrir(o) {
    fechar();
    const pad = Object.assign({ x1: 0.25, y1: 4 / 3, x2: 0.75, y2: 4 / 3 }, o.padrao || {});
    const v = Object.assign({}, pad, o.valor || {}); let sim = Math.abs(v.x1 - (1 - v.x2)) < 0.005 && Math.abs(v.y1 - v.y2) < 0.005;
    const rot = Object.assign({ base: 'pés', topo: 'flecha' }, o.rotulos || {});
    const el = document.createElement('div'); el.id = 'bez289';
    el.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:100000;width:min(520px,94vw);background:#1f2937;color:#e5e7eb;border:1px solid #374151;border-radius:10px;box-shadow:0 12px 40px rgba(0,0,0,.5);font:13px system-ui,sans-serif;user-select:none';
    el.innerHTML = '<div data-b="cab" style="display:flex;align-items:center;gap:8px;padding:8px 10px;border-bottom:1px solid #374151;cursor:move"><b style="flex:1">✏️ ' + String(o.titulo || 'Curva Bézier').replace(/</g, '&lt;') + '</b><button type="button" data-b="x" class="btn sm secondary" title="Fechar (Esc)">✕</button></div>'
      + '<div style="padding:8px 10px"><canvas data-b="cv" style="width:100%;height:auto;display:block;background:#111827;border-radius:6px;touch-action:none;cursor:crosshair"></canvas>'
      + '<div style="font-size:11px;opacity:.75;margin:4px 0 6px">Arraste os pontos de controle (●). Os pés do arco (■) ficam parados. A linha tracejada é o ponto mais alto: no 3D ele fica na altura do objeto.</div>'
      + '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;align-items:end">' + ['x1', 'y1', 'x2', 'y2'].map((k) => '<label style="display:flex;flex-direction:column;gap:2px;font-size:11px">' + (k[0] === 'x' ? 'P' + k[1] + ' x (0–1)' : 'P' + k[1] + ' y (0–' + YMAX + ')') + '<input type="number" step="0.01" data-k="' + k + '" style="width:100%"></label>').join('') + '</div>'
      + '<div style="display:flex;gap:8px;align-items:center;margin-top:8px"><label style="display:flex;gap:4px;align-items:center;flex:1"><input type="checkbox" data-b="sim"' + (sim ? ' checked' : '') + '> Simétrica (P2 espelha P1)</label><button type="button" class="btn sm secondary" data-b="pad" title="Volta aos pontos da barra Curvatura do painel">↺ Padrão</button><button type="button" class="btn sm" data-b="ok">Fechar</button></div></div>';
    document.body.appendChild(el);
    const cv = el.querySelector('[data-b="cv"]'), g = cv.getContext('2d'), dpr = Math.min(2, window.devicePixelRatio || 1), CW = 480, CH = 280, M = 26;
    cv.width = CW * dpr; cv.height = CH * dpr; cv.style.aspectRatio = CW + ' / ' + CH;
    const X = (x) => M + x * (CW - 2 * M), Y = (y) => CH - M - y / YMAX * (CH - 2 * M);
    const inv = (px, py) => [(px - M) / (CW - 2 * M), (CH - M - py) / (CH - 2 * M) * YMAX];
    const st = { el, o, pend: null, tecla: null };
    function desenhar() {
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, CW, CH);
      g.strokeStyle = 'rgba(255,255,255,.07)'; g.lineWidth = 1;
      for (let i = 0; i <= 10; i++) { g.beginPath(); g.moveTo(X(i / 10), Y(0)); g.lineTo(X(i / 10), Y(YMAX)); g.stroke(); }
      for (let y = 0; y <= YMAX + 1e-9; y += 0.25) { g.beginPath(); g.moveTo(X(0), Y(y)); g.lineTo(X(1), Y(y)); g.stroke(); }
      g.strokeStyle = '#6b7280'; g.beginPath(); g.moveTo(X(0) - 8, Y(0)); g.lineTo(X(1) + 8, Y(0)); g.stroke();
      const pk = pico(v); g.setLineDash([5, 4]); g.strokeStyle = '#fbbf24'; g.beginPath(); g.moveTo(X(0), Y(pk)); g.lineTo(X(1), Y(pk)); g.stroke(); g.setLineDash([]);
      g.fillStyle = '#fbbf24'; g.font = '11px sans-serif'; g.textAlign = 'right'; g.fillText(rot.topo, X(1), Y(pk) - 4);
      g.fillStyle = '#9ca3af'; g.textAlign = 'center'; g.fillText(rot.base, X(0.5), CH - 8);
      /* polígono de controle */
      g.strokeStyle = 'rgba(147,197,253,.6)'; g.beginPath(); g.moveTo(X(0), Y(0)); g.lineTo(X(v.x1), Y(v.y1)); g.moveTo(X(1), Y(0)); g.lineTo(X(v.x2), Y(v.y2)); g.stroke();
      /* curva */
      g.strokeStyle = '#34d399'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i <= 96; i++) { const [x, y] = bez(v, i / 96); i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)); } g.stroke(); g.lineWidth = 1;
      g.fillStyle = '#e5e7eb'; [[0, 0], [1, 0]].forEach(([x, y]) => g.fillRect(X(x) - 4, Y(y) - 4, 8, 8));
      [['1', v.x1, v.y1], ['2', v.x2, v.y2]].forEach(([n, x, y]) => { g.beginPath(); g.arc(X(x), Y(y), arr && arr.k === n ? 9 : 7, 0, Math.PI * 2); g.fillStyle = arr && arr.k === n ? '#f472b6' : '#60a5fa'; g.fill(); g.strokeStyle = '#0b1220'; g.lineWidth = 2; g.stroke(); g.lineWidth = 1; g.fillStyle = '#e5e7eb'; g.textAlign = 'left'; g.fillText('P' + n, X(x) + 10, Y(y) - 8); });
      el.querySelectorAll('[data-k]').forEach((inp) => { if (document.activeElement !== inp) inp.value = r2(v[inp.dataset.k]); });
    }
    let arr = null, tUlt = 0;
    const enviar = (agora) => { const val = { x1: r2(v.x1), y1: r2(v.y1), x2: r2(v.x2), y2: r2(v.y2) }; st.pend = val; const t = performance.now(); if (agora || t - tUlt > 200) { tUlt = t; st.pend = null; try { o.aoMudar && o.aoMudar(val); } catch (e) { console.warn('[Bézier 289]', e); } } };
    const pos = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * CW, (e.clientY - r.top) / r.height * CH]; };
    const aplicar = (k, x, y) => { x = cl(x, 0, 1); y = cl(y, 0, YMAX); if (k === '1') { v.x1 = x; v.y1 = y; if (sim) { v.x2 = 1 - x; v.y2 = y; } } else { v.x2 = x; v.y2 = y; if (sim) { v.x1 = 1 - x; v.y1 = y; } } };
    cv.addEventListener('pointerdown', (e) => { const [px, py] = pos(e); const d1 = Math.hypot(px - X(v.x1), py - Y(v.y1)), d2 = Math.hypot(px - X(v.x2), py - Y(v.y2)); const k = d1 <= d2 ? '1' : '2'; if (Math.min(d1, d2) > 22) return; arr = { k }; cv.setPointerCapture(e.pointerId); desenhar(); e.preventDefault(); });
    cv.addEventListener('pointermove', (e) => { const [px, py] = pos(e); if (!arr) { const perto = Math.min(Math.hypot(px - X(v.x1), py - Y(v.y1)), Math.hypot(px - X(v.x2), py - Y(v.y2))) <= 22; cv.style.cursor = perto ? 'grab' : 'crosshair'; return; } const [x, y] = inv(px, py); aplicar(arr.k, x, y); desenhar(); enviar(false); });
    const soltar = () => { if (!arr) return; arr = null; desenhar(); enviar(true); };
    cv.addEventListener('pointerup', soltar); cv.addEventListener('pointercancel', soltar);
    el.querySelectorAll('[data-k]').forEach((inp) => inp.addEventListener('change', () => { const k = inp.dataset.k, val = parseFloat(inp.value); if (!Number.isFinite(val)) return; const n = k[1], x = k[0] === 'x' ? val : v['x' + n], y = k[0] === 'y' ? val : v['y' + n]; aplicar(n, x, y); desenhar(); enviar(true); }));
    el.querySelector('[data-b="sim"]').addEventListener('change', (e) => { sim = e.target.checked; if (sim) { v.x2 = 1 - v.x1; v.y2 = v.y1; desenhar(); enviar(true); } });
    el.querySelector('[data-b="pad"]')._fab375 = () => sim && ['x1', 'y1', 'x2', 'y2'].every((k) => Math.abs(v[k] - pad[k]) < 0.005);   /* [375ª B] */
    el.querySelector('[data-b="pad"]').addEventListener('click', () => { Object.assign(v, pad); sim = true; el.querySelector('[data-b="sim"]').checked = true; desenhar(); enviar(true); });
    el.querySelector('[data-b="x"]').addEventListener('click', fechar); el.querySelector('[data-b="ok"]').addEventListener('click', fechar);
    /* arrastar a janela pelo cabeçalho */
    const cab = el.querySelector('[data-b="cab"]'); let mv = null;
    cab.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; const r = el.getBoundingClientRect(); mv = { dx: e.clientX - r.left, dy: e.clientY - r.top }; cab.setPointerCapture(e.pointerId); });
    cab.addEventListener('pointermove', (e) => { if (!mv) return; el.style.transform = 'none'; el.style.left = cl(e.clientX - mv.dx, 0, window.innerWidth - 60) + 'px'; el.style.top = cl(e.clientY - mv.dy, 0, window.innerHeight - 40) + 'px'; });
    cab.addEventListener('pointerup', () => { mv = null; });
    st.tecla = (e) => { if (e.key === 'Escape' && aberto === st) { e.stopPropagation(); e.preventDefault(); fechar(); } };
    document.addEventListener('keydown', st.tecla, true);
    aberto = st; desenhar();
    return { fechar, valor: () => Object.assign({}, v) };
  }
  window.BezierEditor289 = { abrir, fechar, aberto: () => !!aberto };
})();
