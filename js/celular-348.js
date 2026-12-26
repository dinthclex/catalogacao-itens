/* ============================================================================================================================================
 * js/celular-348.js — [348ª rodada] CELULAR (E PC): 3D SEM BOTÕES AMONTOADOS, MODO E "VER EM 3D" SEMPRE À VISTA, PINÇA NO MODO DESENHO COM
 * TRAVA, "ℹ️" NO LUGAR DO F8 E O LAYOUT "SIMPLES" DO MAPA 2D (window.Celular348)
 *
 * Pedidos (literais, resumidos): "Na versão para celular, no 'Ver em 3D', reorganize os botões ou monte uma outra sistemática de usabilidade
 * dos botões de rodapé, pois ficam amontoados e em cima dos botões de navegação. [...] Possivelmente um botão que se recolhe [...] que não
 * polua a tela com botões além dos de navegação" · "no mapa 2D, o botão que controla 'Modo Navegação' e 'Modo Desenho' deve ficar mais
 * evidente (mais à esquerda ou em outra linha), pois se o nome do mapa for muito extenso, acaba jogando o botão para fora da área de tela
 * visível do celular. O botão do 'Ver em 3D' acontece a mesma coisa. O que você implementar para o celular replique para a versão de pc." ·
 * "no 'Modo Desenho', deve ser possível além de selecionar poder aplicar zoom com a pinça de dedos [...] Um botão de travar para pinça pode
 * aparecer flutuando em algum canto na tela" · "como não tem o botão de teclado F8, não é possível controlar se as informações aparecem ou não
 * na tela. Implemente algum jeito intuitivo" · "monte uma forma de layout diferente para o mapa 2D, trocável nas 'configurações 2D' [...] o
 * atual (que deve ser o padrão) e este novo layout. Ainda sim, modifique o layout atual para melhor experiência [...] priorizando tirar uma
 * foto e vincular a uma posição no mapa [...] e fazer um mapa simples colocando paredes, pilares etc."
 *
 * Pesquisa (nota 163): apps de planta no celular (magicplan, RoomSketcher, Floorplanner, Magical Floor Planner) usam poucas ferramentas grandes
 * numa barra inferior (zona do polegar), "+" para inserir, barra/folha contextual para o item selecionado e o resto num "⋯ Mais"; jogos no
 * celular deixam só os controles de movimento fixos e recolhem o resto num botão.
 *
 * O que faz:
 *   1. VER EM 3D, tela estreita/toque: a barra de ferramentas do rodapé (🎯, parede, porta…) fica recolhida num botão "🧰" no meio de baixo
 *      (entre o joystick e os botões E/Pular); tocar abre a barra por cima dele (rolável) e escolher uma ferramenta a recolhe de novo.
 *   2. "ℹ️" (canto de cima à esquerda do 3D, só no toque): mostra/esconde as informações da tela (o mesmo do F8); segurar abre a escolha
 *      das informações. No celular as informações começam escondidas (tela limpa).
 *   3. CABEÇALHO DO MAPA 2D (celular e PC): "🧭 Modo Navegação/✏️ Modo Desenho" e "🧊 Ver em 3D" vêm logo depois do "← Voltar", antes do
 *      nome do mapa; o nome do mapa é cortado com "…" (o nome inteiro no title) — nunca empurra os botões para fora da tela.
 *   4. PINÇA NO MODO DESENHO (toque): o 1º dedo é segurado por 120 ms; se o 2º dedo chega, vira pinça (zoom ancorado no meio dos dedos +
 *      arrastar) e a ferramenta não recebe nada; senão o toque segue para a ferramenta normalmente. Um 2º dedo no meio de um gesto também
 *      vira pinça (o gesto da ferramenta é cancelado). Botão flutuante "✌️/🔒" (canto de baixo à esquerda do 2D): trava a pinça (para telas
 *      com toque falso: o 2º dedo é ignorado).
 *   5. LAYOUT "SIMPLES" DO MAPA 2D (Configurações 2D › 📱 Layout do Mapa 2D: "Completo (atual, padrão)" ou "Simples (celular/mapeamento)"):
 *      some a 2ª/3ª linha do cabeçalho e a barra lateral de ferramentas; uma barra grande embaixo traz o essencial — 🖐️ Mover, 🖱️ Selecionar,
 *      🧱 Parede, 🚪 Porta, 🪟 Janela, 🪑 Objetos (pilar, mesa…), 📷 Foto, ↶ Desfazer — e "⋯ Mais" abre as janelas (Ferramentas,
 *      Camadas, Histórico, Cores), o snap, as Configurações e o Ver em 3D. Escolher uma ferramenta já passa para o Modo Desenho.
 * JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.Celular348) return;
  const cfg = () => (window.MapConfig && MapConfig._cache) || {};
  const toque = () => (window.matchMedia && matchMedia('(pointer: coarse)').matches) || ('ontouchstart' in window && navigator.maxTouchPoints > 0);
  const estreita = () => window.innerWidth <= 820;
  const celular = () => toque() && estreita();
  const css = document.createElement('style');
  css.textContent = `
    body.cel348-3d .v3d-hotbar:not(.cel348-aberta){display:none!important}
    body.cel348-3d .v3d-hotbar.cel348-aberta{position:absolute!important;left:50%!important;transform:translateX(-50%)!important;bottom:84px!important;max-width:calc(100vw - 24px)!important;overflow-x:auto!important;flex-wrap:nowrap!important;z-index:60!important;background:rgba(15,18,24,.92);border-radius:14px;padding:6px!important;box-shadow:0 8px 20px rgba(0,0,0,.5)}
    .cel348-bt{position:absolute;z-index:61;width:52px;height:52px;border-radius:50%;border:1px solid rgba(255,255,255,.25);background:rgba(20,24,32,.82);color:#fff;font-size:24px;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 12px rgba(0,0,0,.4);touch-action:manipulation}
    .cel348-bt.on{background:var(--accent,#4f8cff)}
    .cel348-info{width:40px;height:40px;font-size:19px}
    #tbm-map-nome{max-width:clamp(110px,34vw,360px);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:0 1 auto;min-width:60px}
    #map-navtoggle{font-weight:700}
    .cel348-trava{position:absolute;left:10px;bottom:56px;z-index:40;width:44px;height:44px;font-size:20px}
    body.l2d-simples348 .tbm-row1, body.l2d-simples348 .tbm-row2, body.l2d-simples348 #tbm-row1, body.l2d-simples348 #tbm-row2, body.l2d-simples348 #map-toolsidebar{display:none!important}
    .l2d348-doca{position:absolute;left:0;right:0;bottom:0;z-index:45;display:flex;gap:6px;overflow-x:auto;padding:8px 10px calc(8px + env(safe-area-inset-bottom));background:linear-gradient(to top,rgba(12,15,20,.96),rgba(12,15,20,.86));border-top:1px solid rgba(255,255,255,.1)}
    .l2d348-doca button{flex:0 0 auto;min-width:64px;height:58px;border-radius:12px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.05);color:inherit;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font-size:11px}
    .l2d348-doca button .ic{font-size:22px;line-height:1}.l2d348-doca button.ativo{background:var(--accent,#4f8cff);color:#fff}
    .l2d348-mais{position:absolute;right:8px;bottom:80px;z-index:46;min-width:230px;max-width:calc(100vw - 16px);background:var(--bg-elev,#1b1f27);border:1px solid rgba(255,255,255,.15);border-radius:14px;padding:8px;box-shadow:0 10px 26px rgba(0,0,0,.5);display:grid;grid-template-columns:1fr 1fr;gap:6px}
    .l2d348-mais button{min-height:46px;border-radius:10px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.04);color:inherit;text-align:left;padding:4px 8px}`;
  (document.head || document.documentElement).appendChild(css);

  /* ── 1 e 2: Ver em 3D ── */
  function ver3d() {
    const V = window.View3D, c = V && V._container; const ativo = !!(c && c.isConnected && c.querySelector('#v3d-hotbar'));
    document.body.classList.toggle('cel348-3d', ativo && celular());
    /* [374ª D] CORRIGIDO — "voltei para a representação de PC [...] o botão 'I' (que serve para servir como o F8 do PC) continuar aparecendo": com o
       3D aberto e a tela deixando de ser de celular, os botões ℹ️ e 🧰 de dentro do 3D ficavam (a condição só os tirava fora do 3D) */
    if (!ativo || !celular()) { document.querySelectorAll('.cel348-bt').forEach((b) => b.remove()); const hb0 = c && c.querySelector('#v3d-hotbar.cel348-aberta'); if (hb0) hb0.classList.remove('cel348-aberta'); return; }
    const wrap = c.querySelector('.view3d-wrap') || c, hb = c.querySelector('#v3d-hotbar');
    if (!wrap.querySelector('.cel348-ferr')) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'cel348-bt cel348-ferr'; b.textContent = '🧰'; b.title = 'Ferramentas do rodapé (toque para abrir/recolher)';
      b.style.cssText = 'left:50%;transform:translateX(-50%);bottom:18px'; wrap.appendChild(b);
      b.addEventListener('click', (e) => { e.stopPropagation(); const ab = !hb.classList.contains('cel348-aberta'); hb.classList.toggle('cel348-aberta', ab); b.classList.toggle('on', ab); });
      hb.addEventListener('click', (e) => { if (e.target.closest('.v3d-hotbar-slot')) setTimeout(() => { hb.classList.remove('cel348-aberta'); b.classList.remove('on'); }, 120); });
    }
    if (!wrap.querySelector('.cel348-info')) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'cel348-bt cel348-info'; b.textContent = 'ℹ️'; b.title = 'Mostrar/esconder as informações da tela (como o F8). Segure para escolher quais.';
      b.style.cssText = 'left:10px;top:64px'; wrap.appendChild(b); let seg = null, longo = false;
      b.addEventListener('pointerdown', () => { longo = false; seg = setTimeout(() => { longo = true; try { window.Hud3D && Hud3D.abrirPainel(); } catch (e) { /* ignora */ } }, 650); });
      ['pointerup', 'pointercancel', 'pointerleave'].forEach((t) => b.addEventListener(t, () => clearTimeout(seg)));
      b.addEventListener('click', (e) => { e.stopPropagation(); if (longo) return; try { window.Hud3D && Hud3D.alternarTudo(); } catch (er) { /* ignora */ } });
      /* tela limpa no celular: as informações começam escondidas (só na 1ª vez; depois vale a escolha) */
      try { const H = window.Hud3D; if (H && H.st && !H.st.tudoOculto && !localStorage.getItem('cel348hud')) { localStorage.setItem('cel348hud', '1'); H.alternarTudo(); } } catch (e) { /* ignora */ }
    }
  }

  /* ── 3: cabeçalho do 2D ── */
  function cabecalho() {
    const row = document.querySelector('#tbm-row0, .tbm-row0'); if (!row) return;
    const volta = row.querySelector('#tbm-voltar-planta'), nav = row.querySelector('#map-navtoggle'), v3 = row.querySelector('#tbm-view3d-btn'), nome = row.querySelector('#tbm-map-nome');
    /* [351ª] pedido: "o botão de 'configurações 2D' deve ficar do lado esquerdo do 'Ver em 3D', ficando botão 'Voltar', botão 'Modo
       Navegação'/'Modo Desenho', botão 'configurações 2D', botão 'Ver em 3D', botão de posição do personagem, botão do nome do mapa. O nome fica
       no último mesmo, pois pode ser muito extenso" */
    const cfg2 = row.querySelector('#map-config') || document.getElementById('map-config'), sinc = row.querySelector('#tbm-sinc333') || document.getElementById('tbm-sinc333');
    if (!nav || !nome) return;
    /* [368ª] a ordem é uma regra só (js/cabecalho-estavel-357.js): a gravada pela pessoa, senão a de fábrica — sem disputa com outros módulos */
    void volta; void cfg2; void sinc; void v3;
    try { if (window.CabecalhoEstavel357 && CabecalhoEstavel357.ordenar) CabecalhoEstavel357.ordenar(row); } catch (e) { /* ignora */ }
    if (nome.title !== nome.textContent.trim()) nome.title = nome.textContent.trim();
  }

  /* ── 4: pinça no Modo Desenho ── */
  let travada = false; try { travada = localStorage.getItem('cel348trava') === '1'; } catch (e) { /* ignora */ }
  const P = { ptrs: new Map(), buf: null, pinca: false, d0: 0, m0: null, tm: 0, fwd: new Set() };
  const MV = () => window.MapView;
  const canvasDo = () => { const M = MV(); return M && M._renderer && M._renderer.canvas; };
  function sint(tipo, base, alvo) {
    const ev = new PointerEvent(tipo, { bubbles: true, cancelable: true, composed: true, clientX: base.clientX, clientY: base.clientY, screenX: base.screenX, screenY: base.screenY, pointerId: base.pointerId, pointerType: 'touch', isPrimary: base.isPrimary !== false, button: tipo === 'pointermove' ? -1 : 0, buttons: tipo === 'pointerup' || tipo === 'pointercancel' ? 0 : 1, width: base.width || 1, height: base.height || 1, pressure: tipo === 'pointerup' ? 0 : 0.5 });
    ev._sint348 = true; (alvo || canvasDo()).dispatchEvent(ev);
  }
  function soltarBuffer() { const B = P.buf; if (!B) return; P.buf = null; clearTimeout(P.tm); P.fwd.add(B.down.pointerId); sint('pointerdown', B.down, B.alvo); if (B.move) sint('pointermove', B.move, B.alvo); }
  function zoomPinca() {
    const M = MV(), R = M && M._renderer, cv = R && R.canvas; if (!cv) return; const pts = [...P.ptrs.values()]; if (pts.length < 2) return;
    const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y), mx = (pts[0].x + pts[1].x) / 2, my = (pts[0].y + pts[1].y) / 2, rc = cv.getBoundingClientRect();
    const sx = (mx - rc.left) * (cv.width / rc.width), sy = (my - rc.top) * (cv.height / rc.height), v = R.view;
    if (P.d0 > 0 && d > 0) {
      const w0 = R.screenToWorld(sx, sy); v.zoom = Math.max(1e-6, Math.min(1e6, v.zoom * (d / P.d0)));
      const w1 = R.screenToWorld(sx, sy); v.cx += w0.x - w1.x; v.cy += w0.y - w1.y;
      if (P.m0) { const a = R.screenToWorld((P.m0.x - rc.left) * (cv.width / rc.width), (P.m0.y - rc.top) * (cv.height / rc.height)), b = R.screenToWorld(sx, sy); v.cx += a.x - b.x; v.cy += a.y - b.y; }   /* arrastar com os dois dedos */
      try { M._syncZoomSliderPosition && M._syncZoomSliderPosition(); } catch (e) { /* ignora */ } M._redrawDirty = true;
    }
    P.d0 = d; P.m0 = { x: mx, y: my };
  }
  function ligado() { const M = MV(); return !!(M && !M._navMode); }
  window.addEventListener('pointerdown', (e) => {
    if (e._sint348 || e.pointerType !== 'touch' || e.target !== canvasDo() || !ligado()) return;
    P.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (travada) { if (P.ptrs.size > 1) { e.stopImmediatePropagation(); e.preventDefault(); } return; }
    if (P.ptrs.size === 1) {   /* 1º dedo: segura 120 ms */
      e.stopImmediatePropagation(); P.pinca = false;
      P.buf = { down: { clientX: e.clientX, clientY: e.clientY, screenX: e.screenX, screenY: e.screenY, pointerId: e.pointerId, isPrimary: e.isPrimary, width: e.width, height: e.height }, alvo: e.target, move: null };
      P.tm = setTimeout(soltarBuffer, 120); return;
    }
    /* 2º dedo: pinça */
    e.stopImmediatePropagation(); e.preventDefault();
    if (P.buf) { clearTimeout(P.tm); P.buf = null; }
    P.fwd.forEach((id) => { const q = P.ptrs.get(id); if (q) sint('pointercancel', { clientX: q.x, clientY: q.y, pointerId: id }); }); P.fwd.clear();
    P.pinca = true; P.d0 = 0; P.m0 = null; zoomPinca();
  }, true);
  window.addEventListener('pointermove', (e) => {
    if (e._sint348 || e.pointerType !== 'touch' || !P.ptrs.has(e.pointerId)) return;
    P.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (P.pinca) { e.stopImmediatePropagation(); e.preventDefault(); zoomPinca(); return; }
    if (travada && P.ptrs.size > 1 && !P.fwd.has(e.pointerId) && e.pointerId !== [...P.ptrs.keys()][0]) { e.stopImmediatePropagation(); return; }
    if (P.buf && P.buf.down.pointerId === e.pointerId) { e.stopImmediatePropagation(); P.buf.move = { clientX: e.clientX, clientY: e.clientY, screenX: e.screenX, screenY: e.screenY, pointerId: e.pointerId }; if (Math.hypot(e.clientX - P.buf.down.clientX, e.clientY - P.buf.down.clientY) > 14) soltarBuffer(); }
  }, true);
  const fim = (e) => {
    if (e._sint348 || e.pointerType !== 'touch' || !P.ptrs.has(e.pointerId)) return;
    if (P.buf && P.buf.down.pointerId === e.pointerId) soltarBuffer();   /* toque rápido: entrega o "down" antes deste "up" */
    const eraPinca = P.pinca; P.ptrs.delete(e.pointerId); P.fwd.delete(e.pointerId);
    if (eraPinca) { e.stopImmediatePropagation(); e.preventDefault(); if (P.ptrs.size < 2) { P.d0 = 0; P.m0 = null; } if (!P.ptrs.size) P.pinca = false; }
  };
  window.addEventListener('pointerup', fim, true); window.addEventListener('pointercancel', fim, true);
  function botaoTrava() {
    const M = MV(), cv = canvasDo(), pai = cv && cv.parentElement; const mostrar = !!(M && pai && toque() && !M._navMode && cv.isConnected);
    let b = document.querySelector('.cel348-trava'); if (!mostrar) { if (b) b.remove(); return; }
    if (!b || b.parentElement !== pai) { if (b) b.remove(); b = document.createElement('button'); b.type = 'button'; b.className = 'cel348-bt cel348-trava'; pai.appendChild(b); b.addEventListener('click', (e) => { e.stopPropagation(); travada = !travada; try { localStorage.setItem('cel348trava', travada ? '1' : '0'); } catch (er) { /* ignora */ } pintar(b); try { Utils.toast(travada ? '🔒 Pinça travada: o 2º dedo é ignorado (só selecionar/desenhar).' : '✌️ Pinça liberada: dois dedos aproximam/afastam e arrastam o mapa.', { duration: 2200 }); } catch (er) { /* ignora */ } }); }
    pintar(b);
  }
  const pintar = (b) => { b.textContent = travada ? '🔒' : '✌️'; b.classList.toggle('on', travada); b.title = travada ? 'Pinça travada (toque para liberar o zoom com dois dedos)' : 'Pinça liberada (toque para travar — para telas que confundem um toque com dois dedos)'; };

  /* ── 5: layout "Simples" do 2D ── */
  const simples = () => cfg().layout2D348 === 'simples';
  const DOCA = [['hand', '🖐️', 'Mover'], ['select', '🖱️', 'Selecionar'], ['parede', '🧱', 'Parede'], ['porta', '🚪', 'Porta'], ['janela', '🪟', 'Janela'], ['objects', '🪑', 'Objetos'], ['@foto', '📷', 'Foto'], ['@desfazer', '↶', 'Desfazer'], ['@mais', '⋯', 'Mais']];
  function ferramenta(id) {
    const M = MV(); if (!M) return;
    if (id === '@foto') { try { App.navigate('capturar'); } catch (e) { /* ignora */ } return; }
    if (id === '@desfazer') { const b = [...document.querySelectorAll('button')].find((x) => /desfazer/i.test(x.title || '') && x.getClientRects().length); if (b) b.click(); else document.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true, bubbles: true })); return; }
    if (id === '@mais') { mais(); return; }
    if (M._navMode) M._toggleNavMode();
    const b = document.getElementById('ptool-' + id); if (b) b.click(); else if (M._setPTool) M._setPTool(id);
  }
  function mais() {
    let m = document.querySelector('.l2d348-mais'); if (m) { m.remove(); return; }
    const host = canvasDo() && canvasDo().parentElement; if (!host) return;
    m = document.createElement('div'); m.className = 'l2d348-mais';
    const itens = [['map-layers', '🗂️ Camadas'], ['tbm-toolsidebar', '🧰 Todas as ferramentas'], ['tbm-history', '🕘 Histórico'], ['map-cores', '🎨 Cores'], ['tbm-gridsnap', '🧲 Snap da grade'], ['map-config', '⚙️ Configurações 2D'], ['tbm-view3d-btn', '🧊 Ver em 3D'], ['tbm-search2d', '🔍 Buscar']];
    m.innerHTML = itens.map(([id, t]) => '<button type="button" data-id="' + id + '">' + t + '</button>').join('') + '<button type="button" data-id="@layout">📐 Layout completo</button>';
    host.appendChild(m);
    m.addEventListener('click', (e) => {
      const b = e.target.closest('[data-id]'); if (!b) return; m.remove(); const id = b.dataset.id;
      if (id === '@layout') { try { MapConfig.set({ layout2D348: 'completo' }); } catch (er) { /* ignora */ } return; }
      if (id === 'tbm-toolsidebar') { document.body.classList.add('l2d348-verferr'); const M = MV(); if (M) { M._toolsidebarVisible = true; const tb = document.getElementById('map-toolsidebar'); if (tb) { tb.classList.remove('map2d-toolsidebar-hidden'); tb.style.setProperty('display', 'flex', 'important'); } } return; }
      const alvo = document.getElementById(id); if (alvo) alvo.click();
    });
  }
  function layout() {
    const M = MV(), cv = canvasDo(), host = cv && cv.parentElement, on = !!(simples() && M && host && cv.isConnected && document.body.classList.contains('view-mapa'));
    document.body.classList.toggle('l2d-simples348', on);
    let d = document.querySelector('.l2d348-doca');
    if (!on) { if (d) d.remove(); const mm = document.querySelector('.l2d348-mais'); if (mm) mm.remove(); return; }
    if (!d || d.parentElement !== host) {
      if (d) d.remove(); d = document.createElement('div'); d.className = 'l2d348-doca'; host.appendChild(d);
      d.innerHTML = DOCA.map(([id, ic, t]) => '<button type="button" data-f="' + id + '"><span class="ic">' + ic + '</span>' + t + '</button>').join('');
      d.addEventListener('click', (e) => { const b = e.target.closest('[data-f]'); if (b) ferramenta(b.dataset.f); });
      d.addEventListener('pointerdown', (e) => e.stopPropagation());
    }
    const atual = M._navMode ? null : M._ptool; d.querySelectorAll('[data-f]').forEach((b) => b.classList.toggle('ativo', b.dataset.f === atual));
  }
  /* Configurações 2D › 📱 Layout do Mapa 2D */
  function opcao() {
    const sh = document.querySelector('.mapconfig-sheet--2d'); if (!sh || sh.querySelector('#mc-layout348')) return;
    const ref = sh.querySelector('#mc-janelas348') || sh.querySelector('.mapconfig-section'); if (!ref) return;
    const s = document.createElement('div'); s.className = 'mapconfig-section'; s.id = 'mc-layout348';
    const v = simples() ? 'simples' : 'completo';
    s.innerHTML = '<h4>📱 Layout do Mapa 2D</h4><span class="d" style="display:block;margin-bottom:6px">O "Simples" deixa só o essencial numa barra grande embaixo (mover, selecionar, parede, porta, janela, objetos, foto, desfazer) e o resto em "⋯ Mais" — bom no celular e para mapear ambientes. O "Completo" é o de sempre.</span>'
      + '<label class="radio-opt"><input type="radio" name="mc-layout348" value="completo"' + (v === 'completo' ? ' checked' : '') + '><span><span class="t">Completo (padrão)</span></span></label>'
      + '<label class="radio-opt"><input type="radio" name="mc-layout348" value="simples"' + (v === 'simples' ? ' checked' : '') + '><span><span class="t">Simples (celular / mapeamento)</span></span></label>';
    ref.parentNode.insertBefore(s, ref);
    s.addEventListener('change', (e) => { const r = e.target.closest('input[name="mc-layout348"]'); if (r) try { MapConfig.set({ layout2D348: r.value }); } catch (er) { /* ignora */ } });
  }
  setInterval(() => { try { ver3d(); cabecalho(); botaoTrava(); layout(); opcao(); } catch (e) { /* ignora */ } }, 500);
  window.Celular348 = { celular, toque, ver3d, cabecalho, layout, ferramenta, get travada() { return travada; }, set travada(v) { travada = !!v; }, _P: P };
})();
