/* ============================================================================================================================================
 * js/organizar-352.js — [352ª rodada] ORGANIZAR: CABEÇALHO ENXUTO + BOTÃO LATERAL, GRADE POR PADRÃO E ARRASTAR/PINÇA NO CELULAR (window.Organizar352)
 *
 * Pedidos literais:
 *  • "No 'Organizar' ('Mapa' (botão de rodapé do app)->'Organizar'), todos os botões do meio do cabeçalho devem ir para um botão lateral,
 *    como o botão que tem em 'Mapa'->'Fotos'. Ficando o título 'Organizar', o número de mapas listados, logo ao lado e, o botão de fechar,
 *    na extrema direita. Apenas o botão 'Caber todos na tela sem sobrepor (tetris)' deve permanecer no cabeçalho."
 *  • "O padrão do app deve ser o 'Grade' (não o 'Cartões'). Na versão de celular, a sistemática de clicar e arrastar deve ser aprimorada,
 *    pois não está sendo possível arrastar e dar zoom (com a pinça de dedos). Um botão de dois estados deve travar isso."
 *
 * Causa (celular): o arrasto da grade só começava no FUNDO (um dedo em cima de um cartão-mapa — quase a tela toda — não arrastava), só
 * existia o zoom da roda do mouse (nenhuma pinça) e o navegador ainda tentava rolar/ampliar a página por baixo (sem touch-action).
 *
 * O que faz:
 *  • Cabeçalho: 🗂️ Organizar · nº de mapas · 🧩 (tetris) · ✖️ na extrema direita. Os outros botões (modo Cartões/Grade, ferramentas de
 *    seleção, Mesclar, Bolinhas, Abrir em 2D/3D, Snap, empilhar, zoom e limites) vão para a GAVETA LATERAL (setinha ◀ no meio da borda
 *    direita, o mesmo botão de Mapa › Fotos) — os mesmos botões (mesmos ids), então tudo continua funcionando igual.
 *  • Abre na GRADE (o botão Grade já nasce marcado).
 *  • Toque (celular/tablet), com o cadeado 🔓 aberto (padrão): 1 dedo arrasta a grade em qualquer lugar (também em cima de um cartão —
 *    tocar sem arrastar continua sendo um toque/clique normal); 2 dedos = pinça (zoom ancorado entre os dedos) + arrastar. Os cartões
 *    continuam se movendo pela alcinha ✥. 🔒 fechado: a vista fica travada (sem arrastar nem pinça) e o toque vai para os cartões
 *    (mover o cartão pelo fundo, como no mouse). O botão fica no canto da grade e o estado fica guardado neste aparelho.
 * JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.Organizar352) return;
  const CHAVE_TRAVA = 'organizar352Trava';
  const lerTrava = () => { try { return localStorage.getItem(CHAVE_TRAVA) === '1'; } catch (e) { return false; } };
  const gravarTrava = (v) => { try { localStorage.setItem(CHAVE_TRAVA, v ? '1' : '0'); } catch (e) { /* ignora */ } };
  const CSS = `.organize-overlay .organize-header{flex-wrap:nowrap}
  .organize-overlay .organize-header .organize-header-actions{margin-left:auto}
  .organize-header .org352-tetris{flex:none}
  .org352-toggle{position:absolute;top:50%;right:0;transform:translateY(-50%);z-index:40;background:rgba(20,22,26,.45);border:1px solid rgba(255,255,255,.16);border-right:none;border-radius:10px 0 0 10px;color:rgba(255,255,255,.85);width:24px;height:52px;display:flex;align-items:center;justify-content:center;font-size:14px;cursor:pointer;padding:0;transition:right .2s ease}
  .org352-toggle.open{right:min(300px,86vw)}
  .org352-gaveta{position:absolute;top:50%;right:0;transform:translate(100%,-50%);z-index:39;width:min(300px,86vw);max-height:calc(100% - 90px);overflow:auto;background:rgba(20,22,26,.94);border:1px solid rgba(255,255,255,.16);border-radius:10px 0 0 10px;padding:8px;box-shadow:-2px 0 12px rgba(0,0,0,.45);transition:transform .2s ease}
  .org352-gaveta.open{transform:translate(0,-50%)}
  .org352-gaveta .organize-header-controls{display:flex;flex-direction:column;align-items:stretch;gap:8px}
  .org352-gaveta .organize-header-controls > *{flex-wrap:wrap}
  .org352-gaveta .organize-toolset,.org352-gaveta .organize-viewmode-group,.org352-gaveta .organize-autolayout-group,.org352-gaveta .organize-zoom-group{display:flex;gap:4px;flex-wrap:wrap;align-items:center}
  .org352-gaveta .org352-tit{font:600 11.5px system-ui,sans-serif;color:#aab3c2;margin:2px 0 -2px}
  #organize-grid-viewport{touch-action:none}
  .org352-trava{position:absolute;left:10px;bottom:12px;z-index:38;border-radius:10px;border:1px solid rgba(255,255,255,.2);background:rgba(20,22,26,.8);color:#e8eaed;font:13px system-ui,sans-serif;padding:7px 10px;cursor:pointer}
  .org352-trava.on{background:#b45309;border-color:#f59e0b}`;
  function css() { if (document.getElementById('org352-css')) return; const s = document.createElement('style'); s.id = 'org352-css'; s.textContent = CSS; document.head.appendChild(s); }

  function reorganizar(OV) {
    const el = OV._overlayEl; if (!el || el._org352) return; el._org352 = true; css();
    const head = el.querySelector('.organize-header'), ctr = el.querySelector('.organize-header-controls'), act = el.querySelector('.organize-header-actions'), tet = el.querySelector('#organize-layout-tetris');
    if (!head || !ctr) return;
    /* 🧩 fica no cabeçalho (antes do ✖️) */
    if (tet) { tet.classList.add('org352-tetris'); head.insertBefore(tet, act || null); }
    /* o resto vai para a gaveta lateral */
    const tog = document.createElement('button'); tog.type = 'button'; tog.className = 'org352-toggle'; tog.textContent = '◀'; tog.title = 'Mais ferramentas (modo Cartões/Grade, seleção, mesclar, bolinhas, 2D/3D, snap, empilhar, zoom)';
    const gav = document.createElement('div'); gav.className = 'org352-gaveta'; gav.setAttribute('role', 'toolbar');
    const tit = document.createElement('div'); tit.className = 'org352-tit'; tit.textContent = 'Ferramentas do Organizar'; gav.appendChild(tit); gav.appendChild(ctr);
    el.style.position = el.style.position || ''; el.appendChild(tog); el.appendChild(gav);
    const abrir = (v) => { gav.classList.toggle('open', v); tog.classList.toggle('open', v); tog.textContent = v ? '▶' : '◀'; };
    tog.addEventListener('click', (e) => { e.stopPropagation(); abrir(!gav.classList.contains('open')); });
    ['pointerdown', 'mousedown', 'wheel'].forEach((ev) => gav.addEventListener(ev, (e) => e.stopPropagation()));
    /* Grade marcada desde o início (o padrão do código já é 'grid') */
    try { if (OV._viewMode !== 'cards') OV._setViewMode('grid'); } catch (e) { /* ignora */ }
    toque(OV);
  }

  /* toque: 1 dedo arrasta (inclusive sobre cartões), 2 dedos = pinça; cadeado trava */
  function toque(OV) {
    const el = OV._overlayEl, vp = el && el.querySelector('#organize-grid-viewport'); if (!vp || vp._org352) return; vp._org352 = true;
    const host = vp.parentNode || el; if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
    const bt = document.createElement('button'); bt.type = 'button'; bt.className = 'org352-trava';
    const pintar = () => { const t = lerTrava(); bt.classList.toggle('on', t); bt.textContent = t ? '🔒 Vista travada' : '🔓 Arrastar e pinça'; bt.title = t ? 'Vista TRAVADA: arrastar e pinça não mexem na grade (o toque vai para os cartões). Toque para destravar.' : 'Arrastar com 1 dedo e pinça com 2 dedos movem/ampliam a grade. Toque para TRAVAR a vista.'; };
    bt.addEventListener('click', (e) => { e.stopPropagation(); gravarTrava(!lerTrava()); pintar(); });
    ['pointerdown', 'mousedown'].forEach((ev) => bt.addEventListener(ev, (e) => e.stopPropagation()));
    pintar(); host.appendChild(bt);
    const P = new Map(); let g = null;   /* gesto: { tipo:'pan'|'pinca', ... } */
    const rect = () => vp.getBoundingClientRect();
    const iniciarPinca = () => {
      const [a, b] = [...P.values()], r = rect(), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, z0 = OV._gridZoom || 1;
      g = { tipo: 'pinca', d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, z0, cx: (mx - r.left - OV._gridPan.x) / z0, cy: (my - r.top - OV._gridPan.y) / z0 };
    };
    vp.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'touch' || OV._viewMode !== 'grid' || lerTrava()) return;
      if (e.target.closest('.organize-grid-card-draghandle,.organize-map-drag-handle,button,input,select,textarea,a,.org352-trava')) return;   /* alcinha ✥ e controles: como sempre */
      e.stopPropagation();   /* fase de captura: o cartão não começa o arrasto dele */
      P.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY });
      try { vp.setPointerCapture(e.pointerId); } catch (er) { /* ignora */ }
      if (P.size === 1) g = { tipo: 'pan', x0: e.clientX, y0: e.clientY, pan0: { x: OV._gridPan.x, y: OV._gridPan.y }, moveu: false };
      else if (P.size === 2) iniciarPinca();
    }, true);
    vp.addEventListener('pointermove', (e) => {
      if (!P.has(e.pointerId) || !g) return; const p = P.get(e.pointerId); p.x = e.clientX; p.y = e.clientY; e.preventDefault(); e.stopPropagation();
      if (g.tipo === 'pan' && P.size === 1) { const dx = e.clientX - g.x0, dy = e.clientY - g.y0; if (!g.moveu && Math.hypot(dx, dy) < 6) return; g.moveu = true; OV._gridPan.x = g.pan0.x + dx; OV._gridPan.y = g.pan0.y + dy; OV._applyGridTransform(); }
      else if (g.tipo === 'pinca' && P.size >= 2) {
        const [a, b] = [...P.values()], r = rect(), d = Math.hypot(a.x - b.x, a.y - b.y) || 1, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
        const z = Math.max(OV._GRID_ZOOM_MIN || 0.02, Math.min(OV._GRID_ZOOM_MAX || 50, g.z0 * d / g.d0));
        OV._gridZoom = z; OV._gridPan.x = (mx - r.left) - g.cx * z; OV._gridPan.y = (my - r.top) - g.cy * z; OV._applyGridTransform();
      }
    }, true);
    const fim = (e) => {
      if (!P.has(e.pointerId)) return; P.delete(e.pointerId);
      if (g && g.tipo === 'pan' && g.moveu) { /* arrastou: o clique que viria depois não abre nada */ const engolir = (ev) => { ev.stopPropagation(); ev.preventDefault(); }; vp.addEventListener('click', engolir, { capture: true, once: true }); setTimeout(() => vp.removeEventListener('click', engolir, true), 400); }
      if (P.size === 1) { const [q] = [...P.values()]; g = { tipo: 'pan', x0: q.x, y0: q.y, pan0: { x: OV._gridPan.x, y: OV._gridPan.y }, moveu: true }; } else if (!P.size) g = null;
    };
    vp.addEventListener('pointerup', fim, true); vp.addEventListener('pointercancel', fim, true);
  }

  function instalar() {
    const OV = window.OrganizeView; if (!OV || OV._org352 || typeof OV._buildOverlay !== 'function') return !!(OV && OV._org352); OV._org352 = true;
    const b0 = OV._buildOverlay; OV._buildOverlay = function () { const r = b0.apply(this, arguments); try { reorganizar(this); } catch (e) { console.warn('[352ª] organizar:', e); } return r; };
    if (OV._viewMode !== 'grid') OV._viewMode = 'grid';
    return true;
  }
  if (!instalar()) { let n = 0; const iv = setInterval(() => { if (instalar() || ++n > 100) clearInterval(iv); }, 150); }
  window.Organizar352 = { reorganizar, lerTrava, gravarTrava };
})();
