/* js/botoes-flutuantes-362.js — [362ª, lote A] BOTÕES FLUTUANTES DO CANTO QUE NÃO SE SOBREPÕEM E PODEM SER REPOSICIONADOS
 * (🎒 Mochila, 🐞 Debug, 🗺️ Minimapa do Ver em 3D e ⇕ Telas do app) — window.Flutuantes362.
 *
 * Pedidos (verbatim):
 *  • "Há dois botões que ficam no canto inferior esquerdo da tela: 'Mochila', 'Debug' e 'Minimapa'. Estruture o app para que, ao se colocar mais
 *    botões desse tipo, não fiquem um em cima do outro (acabando por não se poder clicar no botão que ficar em baixo). Por exemplo, o novo botão
 *    'Telas do app' acabou por ficar em baixo do botão de 'Debug'. Todos esses botões devem poder ser reposicionados na tela. O botão 'Telas do
 *    app' deve poder ser reposicionado pelas 'configurações do app', por um botão para reposicionar. Quando clicado, é possível definir a posição
 *    do botão na tela. Um botão de confirmação deve ficar aparecendo enquanto se reposiciona e, também, outro botão de cancelar. Os demais botões
 *    ('Mochila', 'Debug' e 'Minimapa') devem poder ser reposicionados com a mesma sistemática pelas 'configurações 3D'."
 *  • "Deve ser possível reposicionar os botões 'Mochila (inventário)', 'Debug' e 'Minimapa' [...] mantendo o botão pressionado por algum tempo
 *    (mesma sistemática dos demais botões). [...] nas 'configurações 3D' [...] clicar em um botão, neste momento a tela das 'configurações 3D'
 *    fica ocultada, depois, pode se posicionar o botão, depois de posicionado o botão na nova posição, deve se clicar em um botão de confirmação
 *    que fica ativo desde que se clicou no botão da janela das 'configurações 3D' para poder reposicioná-lo."
 *
 * Como funciona
 *  • REGISTRO (Flutuantes362.registrar({ id, nome, onde })): cada botão flutuante entra numa lista. A cada 0,3 s (e ao redimensionar a janela) os
 *    visíveis são arrumados: os que têm posição escolhida ficam nela; os outros ficam onde o próprio módulo os põe e, se encostarem num já
 *    arrumado, deslizam para a direita até achar espaço livre (fila no canto) — um botão novo nunca mais cai em cima de outro.
 *  • A posição vale por CSS com !important (position:fixed + variáveis --fl362-x/--fl362-y): o código de cada botão pode continuar mexendo no
 *    style.left/bottom dele que não muda nada.
 *  • SEGURAR E ARRASTAR: segurar o botão pelo tempo de "Segurar para soltar o botão" das Configurações 3D (o mesmo dos outros botões; padrão
 *    3 s, a animação começa depois do atraso de 0,4 s) solta o botão para arrastar; ao soltar, a posição é gravada (o clique não dispara).
 *  • REPOSICIONAR PELAS CONFIGURAÇÕES: "📍 Reposicionar" esconde a tela de configurações e mostra a faixa "✓ Confirmar · ✕ Cancelar · ↺ Padrão"
 *    (ativa desde o início); arraste o botão ou toque onde ele deve ficar; confirmar grava, cancelar devolve a posição de antes; a tela de
 *    configurações volta.
 * Posições por aparelho (localStorage 'flut362', frações da tela). JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  if (window.Flutuantes362) return;
  const LS = 'flut362';
  const cfg = () => (window.MapConfig && MapConfig._cache) || {};
  const toast = (m, t) => { try { Utils.toast(m, { type: t || 'info', duration: 3200 }); } catch (e) { /* ignora */ } };
  const ler = () => { try { return JSON.parse(localStorage.getItem(LS) || '{}') || {}; } catch (e) { return {}; } };
  const gravar = (o) => { try { localStorage.setItem(LS, JSON.stringify(o)); } catch (e) { /* ignora */ } };
  let POS = ler();
  /* [375ª H] "deve ser por grupo. Para não acontecer de, ao destacá-lo, ele ficar solto em qualquer lugar." — segurar e arrastar agora só troca a
     ORDEM dentro da coluna do canto (vaga verde no lugar do botão, contorno azul nos outros); fora da coluna ele volta. Pôr num ponto livre da
     tela continua possível, mas só pelo "📍 Reposicionar" das Configurações. A animação ao segurar é a mesma dos outros botões. */
  const LS_ORD = 'ordemFlut375'; let ORDEM = []; try { ORDEM = JSON.parse(localStorage.getItem(LS_ORD) || '[]') || []; } catch (e) { ORDEM = []; }
  const gravarOrdem = (o) => { ORDEM = o; try { localStorage.setItem(LS_ORD, JSON.stringify(o)); } catch (e) { /* ignora */ } };
  const posOrd = (id) => { const i = ORDEM.indexOf(id); return i < 0 ? 100 + REG.findIndex((d) => d.id === id) : i; };
  const porGrupo = () => !(window.SegurarTudo365 && SegurarTudo365.modo() === 'solto');
  const REG = [];
  function registrar(d) { if (!d || !d.id || REG.some((x) => x.id === d.id)) return; REG.push(Object.assign({ onde: '3d' }, d)); }
  /* [364ª A] de baixo para cima: 🐞 Debug, 🎒 Mochila, 🗺️ Minimapa, ⇕ Telas (pedido: "'Telas do app', 'Exibir o Minimapa', 'Mochila' e 'Debug'") */
  registrar({ id: 'v3d-trena3d-debug-botao-tela', nome: '🐞 Debug', onde: '3d' });
  registrar({ id: 'inv281b', nome: '🎒 Mochila (inventário)', onde: '3d' });
  registrar({ id: 'v3d-minimapa-botao339', nome: '🗺️ Minimapa', onde: '3d' });
  registrar({ id: 'sh361-btn', nome: '⇕ Telas do app', onde: 'app' });
  /* [364ª, lote A] "a 'pílula' [do gravador de passos] não deve ficar na frente do botão 'Telas do app'. Esse controle deve existir para todo o
     app (de um botão não ficar em cima do outro)." — a pílula entra na fila dos botões do canto; e uma varredura (1,2 s) registra sozinha
     qualquer botão FIXO pequeno que apareça no canto de baixo (esquerdo ou direito) e ainda não esteja na lista, para nenhum botão novo cair
     em cima de outro. */
  registrar({ id: 'step-rec', nome: '⏺ Pílula do gravador de passos', onde: 'app' });
  function descobrir() {
    for (const el of document.body ? document.body.children : []) {
      if (!el.id || REG.some((d) => d.id === el.id) || /^(fl362|toast|modal)/i.test(el.id)) continue;
      const cs = getComputedStyle(el); if (cs.position !== 'fixed' || cs.display === 'none' || cs.visibility === 'hidden') continue;
      const r = el.getBoundingClientRect(); if (!r.width || r.width > 220 || r.height > 70 || r.bottom < window.innerHeight - 150 || r.left > 140) continue;
      if (!(el.tagName === 'BUTTON' || el.getAttribute('role') === 'button' || el.querySelector('button'))) continue;
      registrar({ id: el.id, nome: (el.title || el.textContent || el.id).trim().slice(0, 40), onde: 'app', auto: true });
    }
  }
  setInterval(() => { try { descobrir(); } catch (e) { /* ignora */ } }, 1200);

  const st = document.createElement('style'); st.id = 'flut362-css';
  st.textContent = '.fl362{position:fixed!important;left:var(--fl362-x)!important;top:var(--fl362-y)!important;right:auto!important;bottom:auto!important;margin:0!important;transform:none!important}'
    + '.fl362-seg{animation:fl362anel var(--fl362-t,2.6s) linear forwards}@keyframes fl362anel{from{box-shadow:0 0 0 0 rgba(34,211,238,.9)}to{box-shadow:0 0 0 7px rgba(34,211,238,.95)}}'
    + '.fl362-arr{cursor:grabbing!important;opacity:.92;box-shadow:0 10px 24px rgba(0,0,0,.55),0 0 0 2px #22d3ee!important;z-index:2147483600!important}'
    + '#fl362-capa{position:fixed;inset:0;z-index:2147483500;background:rgba(2,6,23,.18);cursor:crosshair;touch-action:none}'
    + '#fl362-faixa{position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:2147483650;display:flex;gap:8px;align-items:center;flex-wrap:wrap;justify-content:center;max-width:94vw;background:#0f172a;color:#e2e8f0;border:1px solid #22d3ee;border-radius:12px;padding:8px 12px;font:13px system-ui,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.55)}'
    + '#fl362-faixa button{cursor:pointer;border-radius:8px;padding:5px 12px;border:1px solid #334155;background:#1e293b;color:#e2e8f0;font:inherit;transition:background .15s,transform .08s}#fl362-faixa button:hover{background:#334155}#fl362-faixa button:active{transform:scale(.96)}'
    + '#fl362-faixa [data-f="ok"]{background:#15803d;border-color:#22c55e;color:#fff;font-weight:600}#fl362-faixa [data-f="ok"]:hover{background:#16a34a}'
    + '.fl362-alvo{z-index:2147483600!important;outline:2px dashed #22d3ee!important;outline-offset:3px}';
  (document.head || document.documentElement).appendChild(st);

  const visivel = (el) => !!(el && el.isConnected && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden' && getComputedStyle(el).display !== 'none');
  const clampXY = (x, y, w, h) => [Math.max(2, Math.min(window.innerWidth - w - 2, x)), Math.max(2, Math.min(window.innerHeight - h - 2, y))];
  /* [366ª] "Os botões devem ficar nas suas posições, sem precisar ficar 'reconstruindo a tela' a todo momento" — este laço (0,3 s) tirava e
     recolocava a classe fl362 e regravava as variáveis em todo botão a cada volta (≈20 mudanças de DOM por segundo, cada uma forçando o
     navegador a recalcular a página). Agora só escreve o que mudou e o "lugar natural" fica guardado até a tela/botão mudarem. */
  const setVar = (el, k, v) => { if (el.style.getPropertyValue(k) !== v) el.style.setProperty(k, v); };
  function aplicarPx(el, x, y) {
    if (!el.classList.contains('fl362')) el.classList.add('fl362'); setVar(el, '--fl362-x', Math.round(x) + 'px'); setVar(el, '--fl362-y', Math.round(y) + 'px');
    /* ancestral com transform/filter muda a referência do position:fixed: corrige pela diferença */
    const r = el.getBoundingClientRect(), dx = r.left - x, dy = r.top - y;
    if (Math.abs(dx) > 1.5 || Math.abs(dy) > 1.5) { setVar(el, '--fl362-x', Math.round(x - dx) + 'px'); setVar(el, '--fl362-y', Math.round(y - dy) + 'px'); }
  }
  function natural(el) {
    const s = el.style, chave = innerWidth + 'x' + innerHeight + '|' + el.offsetWidth + 'x' + el.offsetHeight + '|' + s.left + ',' + s.right + ',' + s.top + ',' + s.bottom + '|' + el.className.replace(/\bfl362\S*/g, '') + '|' + (el.parentElement ? el.parentElement.tagName : '');
    if (el._fl362nat && el._fl362nat.k === chave) return el._fl362nat.r;
    const tinha = el.classList.contains('fl362'); if (tinha) el.classList.remove('fl362'); const b = el.getBoundingClientRect(); if (tinha) el.classList.add('fl362');
    const r = { left: b.left, top: b.top, right: b.right, bottom: b.bottom, width: b.width, height: b.height }; el._fl362nat = { k: chave, r }; return r;
  }
  const cruza = (a, b, m) => a.x < b.x + b.w + m && a.x + a.w + m > b.x && a.y < b.y + b.h + m && a.y + a.h + m > b.y;
  let G = null;   /* arraste em andamento */
  let MODO = null;   /* reposicionar pelas configurações */
  function arrumar() {
    if (G && G.fase === 'arr') return;
    const vis = REG.map((d) => ({ d, el: document.getElementById(d.id) })).filter((x) => visivel(x.el)).sort((a, b) => posOrd(a.d.id) - posOrd(b.d.id));
    const postos = [];
    vis.filter((x) => POS[x.d.id]).forEach((x) => { const p = POS[x.d.id], r = x.el.getBoundingClientRect(); const [X, Y] = clampXY(p.fx * window.innerWidth, p.fy * window.innerHeight, r.width, r.height); if (!(MODO && MODO.id === x.d.id)) aplicarPx(x.el, X, Y); postos.push({ x: X, y: Y, w: r.width, h: r.height }); });
    /* [363ª] "Reposicione verticalmente os botões 'Mochila', 'Debug', 'Minimapa' e o botão das telas. Deixe-os enfileirados verticalmente." —
       os que não têm posição escolhida formam UMA COLUNA no canto inferior esquerdo, na ordem do registro (🎒 embaixo, 🐞, 🗺️, ⇕ em cima),
       a partir do lugar natural do primeiro; se a coluna chegar ao topo, começa outra ao lado. Nunca um em cima do outro. */
    const livres = vis.filter((x) => !POS[x.d.id] && !(MODO && MODO.id === x.d.id)).map((x) => ({ x, r: natural(x.el) }));
    if (livres.length) {
      /* [364ª, lote A] "Coloque os botões 'Telas do app', 'Exibir o Minimapa', 'Mochila' e 'Debug' com a mesma distância vertical um em relação ao
       outro. Coloque-os um pouco mais para cima" — passo fixo (a maior altura + 10 px, centros à mesma distância) e a coluna começa 16 px mais alta. */
      const base = livres[0].r, x0 = Math.max(6, Math.min(...livres.map((q) => q.r.left))), hMax = Math.max(...livres.map((q) => q.r.height)), PASSO = hMax + 10; let colX = x0, yFundo = Math.min(base.bottom, window.innerHeight - 8) - 16 - (hMax - base.height) / 2, larg = 0;
      livres.forEach(({ x, r }) => {
        const box = { x: colX, y: yFundo - hMax / 2 - r.height / 2, w: r.width, h: r.height }; let n = 0;
        while (postos.some((p) => cruza(box, p, 4)) && n++ < 40) { const p = postos.find((q) => cruza(box, q, 4)); box.y = p.y - box.h - 10; if (box.y < 8) { colX += larg + 8; larg = 0; box.x = colX; box.y = base.bottom - box.h; } }
        if (Math.abs(box.x - r.left) < 1 && Math.abs(box.y - r.top) < 1) { if (x.el.classList.contains('fl362')) x.el.classList.remove('fl362'); }
        else aplicarPx(x.el, box.x, box.y);
        postos.push(box); yFundo = Math.min(yFundo - PASSO, box.y + box.h / 2 + hMax / 2 - PASSO); larg = Math.max(larg, box.w);
      });
    }
  }
  setInterval(arrumar, 300); window.addEventListener('resize', () => setTimeout(arrumar, 50));

  /* ── segurar e arrastar ── */
  const segurarSeg = () => { const v = cfg().segurarSeg347; return v == null || v === '' || !isFinite(+v) ? 3 : Math.max(0, +v); };
  const atraso = () => { const v = cfg().segurarAtraso350; return v == null || v === '' || !isFinite(+v) ? 0.4 : Math.max(0, Math.min(5, +v)); };
  const regDe = (t) => { if (!t || !t.closest) return null; for (const d of REG) { const el = document.getElementById(d.id); if (el && (el === t || el.contains(t))) return { d, el }; } return null; };
  function iniciarArraste(el, d, e) {
    if (G && G.anel) G.anel.parar();
    const r = el.getBoundingClientRect(); G = { fase: 'arr', el, d, ox: e.clientX - r.left, oy: e.clientY - r.top, w: r.width, h: r.height, pid: e.pointerId, x0: r.left, y0: r.top, pos0: POS[d.id] ? Object.assign({}, POS[d.id]) : null };
    el.classList.remove('fl362-seg'); el.classList.add('fl362-arr'); aplicarPx(el, r.left, r.top);
    if (!MODO && porGrupo()) {
      const outros = REG.map((q) => document.getElementById(q.id)).filter((x) => x && x !== el && visivel(x) && !POS[x.id]); const v = document.createElement('div'); v.className = 'sa347-vaga'; Object.assign(v.style, { position: 'fixed', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', zIndex: 2147483500, pointerEvents: 'none' }); document.body.appendChild(v);
      outros.forEach((x) => x.classList.add('sa375-azul')); G.grupo = { v, outros };
      try { CarimboArraste374.mostrar({ nome: d.nome, soltar: 'na coluna dos botões do canto: troca a ordem (fora dela ele volta)', origem: () => { fimGrupo(); delete POS[d.id]; gravar(POS); gravarOrdem([]); }, cancelar: () => fimGrupo() }); } catch (er) { /* ignora */ }
    }
    try { navigator.vibrate && navigator.vibrate(20); } catch (er) { /* ignora */ }
  }
  function fimGrupo() { if (!G || !G.grupo) return; const S = G; G = null; S.el.classList.remove('fl362-arr'); S.grupo.v.remove(); S.grupo.outros.forEach((x) => x.classList.remove('sa375-azul')); try { CarimboArraste374.esconder(); } catch (e) { /* ignora */ } if (S.pos0) aplicarPx(S.el, S.x0, S.y0); setTimeout(arrumar, 10); }
  function soltarNoGrupo() {
    const S = G, r = S.el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, R = S.grupo.outros.map((x) => ({ id: x.id, q: x.getBoundingClientRect() })), v = S.grupo.v.getBoundingClientRect();
    const xs = R.map((o) => o.q).concat(v), esq = Math.min(...xs.map((o) => o.left)) - 50, dir = Math.max(...xs.map((o) => o.right)) + 50, top = Math.min(...xs.map((o) => o.top)) - 70, bot = Math.max(...xs.map((o) => o.bottom)) + 50;
    if (R.length && cx >= esq && cx <= dir && cy >= top && cy <= bot) { const L = R.concat({ id: S.el.id, q: { top: cy, bottom: cy } }).sort((a, b) => (b.q.top + b.q.bottom) - (a.q.top + a.q.bottom)).map((o) => o.id); delete POS[S.d.id]; gravar(POS); const o0 = ORDEM.slice(); gravarOrdem(L); try { History.push({ label: '🧲 ordem dos botões do canto', undo: () => { gravarOrdem(o0); arrumar(); }, redo: () => { gravarOrdem(L); arrumar(); } }); } catch (e) { /* ignora */ } }
    fimGrupo();
  }
  document.addEventListener('keydown', (e) => { if (!G || G.fase !== 'arr' || !G.grupo) return; if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fimGrupo(); } else if (window.CarimboArraste374 && CarimboArraste374.ehTeclaO(e)) { e.preventDefault(); e.stopPropagation(); delete POS[G.d.id]; gravar(POS); fimGrupo(); gravarOrdem([]); } }, true);
  document.addEventListener('pointerdown', (e) => {
    if (MODO) return; if (e.button !== 0 && e.pointerType !== 'touch') return; const h = regDe(e.target); if (!h) return; const s = segurarSeg(); if (!s) return;
    const x0 = e.clientX, y0 = e.clientY, el = h.el; const ac = Math.min(atraso(), s);
    G = { fase: 'seg', el, d: h.d, x0, y0, pid: e.pointerId };
    G.tA = setTimeout(() => { if (!G || G.fase !== 'seg') return; try { G.anel = SegurarArrastar347.anel(el, (s - ac) * 1000); } catch (er) { /* ignora */ } }, ac * 1000);
    G.tS = setTimeout(() => { if (!G || G.fase !== 'seg') return; iniciarArraste(el, h.d, { clientX: x0, clientY: y0, pointerId: e.pointerId }); toast('Arraste o botão "' + h.d.nome + '" para o lugar novo e solte.'); }, s * 1000);
  }, true);
  function cancelarSeg() { if (!G || G.fase !== 'seg') return; clearTimeout(G.tA); clearTimeout(G.tS); if (G.anel) G.anel.parar(); G = null; }
  document.addEventListener('pointermove', (e) => {
    if (!G) return;
    if (G.fase === 'seg') { if (Math.hypot(e.clientX - G.x0, e.clientY - G.y0) > 8) cancelarSeg(); return; }
    if (G.fase === 'arr') { e.preventDefault(); const [X, Y] = clampXY(e.clientX - G.ox, e.clientY - G.oy, G.w, G.h); aplicarPx(G.el, X, Y); if (G.grupo) try { CarimboArraste374.sob(e.clientX, e.clientY); } catch (er) { /* ignora */ } }
  }, true);
  function soltar(e) {
    if (!G) return; if (G.fase === 'seg') { cancelarSeg(); return; }
    if (G.grupo) { let z = null; try { z = e && CarimboArraste374.sob(e.clientX, e.clientY, false); } catch (er) { /* ignora */ } if (z === 'origem') { delete POS[G.d.id]; gravar(POS); gravarOrdem([]); } if (z === 'origem' || z === 'cancelar') fimGrupo(); else soltarNoGrupo(); const eng = (ev) => { ev.stopPropagation(); ev.preventDefault(); }; document.addEventListener('click', eng, { capture: true, once: true }); setTimeout(() => document.removeEventListener('click', eng, true), 400); if (e) e.stopPropagation(); return; }
    const { el, d } = G; el.classList.remove('fl362-arr'); const r = el.getBoundingClientRect(); G = null;
    if (MODO) { MODO.fx = r.left / window.innerWidth; MODO.fy = r.top / window.innerHeight; aplicarPx(el, r.left, r.top); }
    else { POS[d.id] = { fx: r.left / window.innerWidth, fy: r.top / window.innerHeight }; gravar(POS); toast('📍 Posição de "' + d.nome + '" gravada (Configurações › ↺ Padrão volta para o canto).', 'ok'); }
    const engole = (ev) => { if (ev.target && ev.target.closest && ev.target.closest('#fl362-faixa')) return; ev.stopPropagation(); ev.preventDefault(); }; document.addEventListener('click', engole, { capture: true, once: true }); setTimeout(() => document.removeEventListener('click', engole, true), 400);
    if (e) { e.stopPropagation(); }
  }
  document.addEventListener('pointerup', soltar, true); document.addEventListener('pointercancel', () => { if (G && G.fase === 'seg') cancelarSeg(); else soltar(null); }, true);
  window.addEventListener('blur', cancelarSeg);
  document.addEventListener('contextmenu', (e) => { if (G) e.preventDefault(); }, true);

  /* ── reposicionar pelas configurações ── */
  function topoDe(el) { let x = el; while (x && x.parentElement && x.parentElement !== document.body) x = x.parentElement; return x && x.parentElement === document.body ? x : null; }
  function reposicionar(id, origemBtn) {
    const d = REG.find((x) => x.id === id), el = document.getElementById(id);
    if (!d) return false;
    if (!visivel(el)) { toast('O botão "' + (d ? d.nome : id) + '" não está na tela agora' + (d.onde === '3d' ? ' (abra o Ver em 3D e ligue o recurso dele).' : '.'), 'warn'); return false; }
    sair(false);
    const esconder = origemBtn ? [topoDe(origemBtn)].concat([...document.querySelectorAll('.modal-backdrop')].filter((m) => origemBtn && m.contains(origemBtn))).filter(Boolean) : [];
    const ocultos = [...new Set(esconder)].map((x) => [x, x.style.visibility]); ocultos.forEach(([x]) => { x.style.visibility = 'hidden'; });
    const r = el.getBoundingClientRect();
    MODO = { id, d, el, antes: POS[id] ? Object.assign({}, POS[id]) : null, fx: r.left / window.innerWidth, fy: r.top / window.innerHeight, ocultos };
    el.classList.add('fl362-alvo'); aplicarPx(el, r.left, r.top);
    const capa = document.createElement('div'); capa.id = 'fl362-capa'; document.body.appendChild(capa);
    const fx = document.createElement('div'); fx.id = 'fl362-faixa';
    fx.innerHTML = '<span>📍 <b>' + d.nome + '</b>: arraste o botão ou toque onde ele deve ficar.</span><button type="button" data-f="ok">✓ Confirmar posição</button><button type="button" data-f="cancel">✕ Cancelar</button><button type="button" data-f="padrao" title="Volta ao canto de fábrica (arrumado com os outros)">↺ Posição padrão</button>';
    document.body.appendChild(fx);
    fx.addEventListener('pointerdown', (e) => e.stopPropagation(), true);
    fx.addEventListener('click', (e) => { const b = e.target.closest('[data-f]'); if (!b) return; e.stopPropagation(); const f = b.dataset.f;
      if (f === 'ok') { POS[id] = { fx: MODO.fx, fy: MODO.fy }; gravar(POS); toast('📍 Posição de "' + d.nome + '" gravada.', 'ok'); sair(true); }
      else if (f === 'cancel') { sair(true); }
      else if (f === 'padrao') { delete POS[id]; gravar(POS); MODO.antes = null; el.classList.remove('fl362'); toast('↺ "' + d.nome + '" voltou ao canto de fábrica.', 'ok'); sair(true); } });
    capa.addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation(); const rr = el.getBoundingClientRect();
      const [X, Y] = clampXY(e.clientX - rr.width / 2, e.clientY - rr.height / 2, rr.width, rr.height); aplicarPx(el, X, Y); MODO.fx = X / window.innerWidth; MODO.fy = Y / window.innerHeight;
      iniciarArraste(el, d, { clientX: e.clientX, clientY: e.clientY, pointerId: e.pointerId });
    });
    el._fl362Down = (e) => { if (!MODO) return; e.preventDefault(); e.stopPropagation(); iniciarArraste(el, d, e); };
    el.addEventListener('pointerdown', el._fl362Down, true);
    return true;
  }
  function sair(restaurarTela) {
    if (!MODO) return; const { el, ocultos, antes, id } = MODO;
    if (el) { el.classList.remove('fl362-alvo'); if (el._fl362Down) el.removeEventListener('pointerdown', el._fl362Down, true); el._fl362Down = null; }
    if (POS[id] == null && antes) { /* cancelado: nada gravado — segue o padrão */ }
    ['fl362-capa', 'fl362-faixa'].forEach((k) => { const x = document.getElementById(k); if (x) x.remove(); });
    if (restaurarTela !== false) (ocultos || []).forEach(([x, v]) => { x.style.visibility = v || ''; });
    MODO = null; setTimeout(arrumar, 30);
  }
  /* [365ª] "Tendo já destacado o botão de sua última posição de origem e se pressionar o ESC, então, deve ser cancelado o reposicionamento do
     botão fazendo com que ele volte para a última posição de origem dele." */
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !G) return; e.stopPropagation(); e.preventDefault();
    if (G.fase === 'seg') { cancelarSeg(); return; }
    const S = G; G = null; S.el.classList.remove('fl362-arr'); S.el.style.transition = 'left .2s ease, top .2s ease'; aplicarPx(S.el, S.x0, S.y0);
    setTimeout(() => { S.el.style.transition = ''; if (S.pos0) POS[S.d.id] = S.pos0; else delete POS[S.d.id]; }, 230);
    const engole = (ev) => { ev.stopPropagation(); ev.preventDefault(); }; document.addEventListener('click', engole, { capture: true, once: true }); setTimeout(() => document.removeEventListener('click', engole, true), 600);
    toast('↩️ Reposicionamento cancelado: "' + S.d.nome + '" voltou para onde estava.');
  }, true);
  document.addEventListener('keydown', (e) => { if (MODO && e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); sair(true); } }, true);

  /* ── nas configurações ── */
  function linhaHtml(d) {
    return '<div class="fl362-linha" style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:4px 0"><span style="flex:1;min-width:150px">' + d.nome + (POS[d.id] ? ' <small style="opacity:.7">(posição escolhida)</small>' : ' <small style="opacity:.7">(canto de fábrica)</small>') + '</span>'
      + '<button type="button" class="btn secondary sm" data-fl362rep="' + d.id + '" title="Esconde esta tela e deixa escolher a posição do botão; confirme com ✓">📍 Reposicionar</button>'
      + '<button type="button" class="btn secondary sm" data-fl362pad="' + d.id + '" title="Volta ao canto de fábrica">↺ Padrão</button></div>';
  }
  document.addEventListener('click', (e) => {
    const r = e.target.closest && e.target.closest('[data-fl362rep]'); if (r) { e.stopPropagation(); e.preventDefault(); reposicionar(r.dataset.fl362rep, r); return; }
    const p = e.target.closest && e.target.closest('[data-fl362pad]'); if (p) { e.stopPropagation(); e.preventDefault(); delete POS[p.dataset.fl362pad]; gravar(POS); const el = document.getElementById(p.dataset.fl362pad); if (el) el.classList.remove('fl362'); arrumar(); const ln = p.closest('.fl362-linha'), d = REG.find((x) => x.id === p.dataset.fl362pad); if (ln && d) ln.outerHTML = linhaHtml(d); toast('↺ Voltou ao canto de fábrica.', 'ok'); }
  }, true);
  setInterval(() => {
    /* Configurações do app › "⇕ Cabeçalho e rodapé do app" */
    const s1 = document.getElementById('st-sh361');
    if (s1 && !s1.querySelector('[data-fl362rep="sh361-btn"]')) { const div = document.createElement('div'); div.innerHTML = '<div style="margin-top:6px;font-weight:600">Posição do botão ⇕ na tela</div>' + linhaHtml(REG.find((x) => x.id === 'sh361-btn')) + '<div class="d" style="font-size:12px;opacity:.75">Também dá para segurar o próprio botão (o tempo de "Segurar para soltar o botão" das Configurações 3D) e arrastá-lo.</div>'; s1.appendChild(div); }
    /* Configurações 3D: uma seção para os botões do canto do Ver em 3D */
    document.querySelectorAll('.mapconfig-sheet:not(.mapconfig-sheet--2d)').forEach((sh) => {
      if (sh.querySelector('#mc-flut362')) return; const secs = sh.querySelectorAll('.mapconfig-section'); const ref = secs[secs.length - 1]; if (!ref) return;
      const d = document.createElement('div'); d.className = 'mapconfig-section'; d.id = 'mc-flut362';
      d.innerHTML = '<h4>📍 Botões do canto do Ver em 3D (Mochila, Debug, Minimapa)</h4><div class="d" style="font-size:12px;opacity:.8;margin-bottom:4px">Ficam em fila no canto inferior esquerdo, sem um cobrir o outro. Para mudar: "📍 Reposicionar" (esta tela some; arraste o botão e confirme) ou segure o próprio botão e arraste.</div>'
        + REG.filter((x) => x.onde === '3d').map(linhaHtml).join('');
      ref.parentNode.insertBefore(d, ref.nextSibling);
    });
  }, 700);

  window.Flutuantes362 = { registrar, REG, arrumar, reposicionar, sair, pos: () => Object.assign({}, POS), _modo: () => MODO };
})();
