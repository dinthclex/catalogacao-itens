/* js/ajustes-377.js — [377ª rodada, lote 1] FECHAR A NOTIFICAÇÃO ARRASTANDO COM O DEDO (window.Ajustes377)
 *
 * Pedido (verbatim): "Sobre as notificações, na versão de celular, deve ser possível colocar o dedo e arrastar para cima ou para o lado para que a
 * notificação seja fechada, além do botão de fechar ('x')."
 *
 * Em tela de toque a notificação passa a receber o dedo (antes o toque atravessava e movia o mapa que está atrás). Ela acompanha o dedo; solta
 * depois de um pedaço do caminho, ou num gesto rápido, sai pelo lado em que ia; senão, volta para o lugar. Um toque sem arrastar continua valendo
 * para o que está atrás dela. JavaScript global puro; funciona em file:///. */
(function () {
  'use strict';
  if (window.Ajustes377) return;
  const css = document.createElement('style'); css.id = 'ajustes377-css';
  css.textContent = '@media (any-pointer:coarse){#toast-host .toast:not(.notif374-saindo){pointer-events:auto;touch-action:none;-webkit-user-select:none;user-select:none}}.toast.toast--arrasto377{transition:none!important}';
  (document.head || document.documentElement).appendChild(css);
  let g = null;
  const botao = (e) => e.target.closest && e.target.closest('button,a,input,select');
  function comecar(e) {
    if (e.pointerType === 'mouse' || g) return; const el = e.target.closest && e.target.closest('#toast-host .toast'); if (!el || el.classList.contains('notif374-saindo') || botao(e)) return;
    g = { el, id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), eixo: null, dx: 0, dy: 0 }; try { el.setPointerCapture(e.pointerId); } catch (er) { /* ignora */ }
  }
  function mover(e) {
    if (!g || e.pointerId !== g.id) return; const dx = e.clientX - g.x, dy = e.clientY - g.y;
    if (!g.eixo) { if (Math.hypot(dx, dy) < 8) return; g.eixo = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'; g.el.classList.add('toast--arrasto377'); g.base = getComputedStyle(g.el).transform; if (g.base === 'none') g.base = ''; }
    g.dx = g.eixo === 'x' ? dx : 0; g.dy = g.eixo === 'y' ? (dy < 0 ? dy : dy * 0.2) : 0;   /* para baixo só cede um pouco */
    const w = g.el.offsetWidth || 200; g.el.style.transform = 'translate(' + g.dx + 'px,' + g.dy + 'px) ' + g.base; g.el.style.opacity = String(Math.max(0.25, 1 - Math.max(Math.abs(g.dx) / w, -g.dy / 90) * 0.8));
  }
  function soltar(e) {
    if (!g || (e.pointerId != null && e.pointerId !== g.id)) return; const q = g; g = null; const el = q.el;
    if (!q.eixo) { if (e.type === 'pointerup') { el.style.pointerEvents = 'none'; const b = document.elementFromPoint(e.clientX, e.clientY); el.style.pointerEvents = ''; if (b && b !== document.body && b !== document.documentElement) b.click(); } return; }
    const dt = Math.max(1, performance.now() - q.t), v = Math.abs(q.eixo === 'x' ? q.dx : q.dy) / dt, w = el.offsetWidth || 200;
    const fecha = e.type !== 'pointercancel' && (q.eixo === 'x' ? Math.abs(q.dx) > Math.min(110, w * 0.35) || (v > 0.45 && Math.abs(q.dx) > 24) : q.dy < -34 || (v > 0.45 && q.dy < -14));
    if (!fecha) { el.classList.remove('toast--arrasto377'); el.style.transform = ''; el.style.opacity = ''; return; }
    const fim = q.eixo === 'x' ? 'translate(' + (q.dx > 0 ? innerWidth : -innerWidth) + 'px,0)' : 'translate(0,-' + (el.getBoundingClientRect().bottom + 20) + 'px)';
    let a = null; try { a = el.animate([{ transform: el.style.transform, opacity: el.style.opacity }, { transform: fim + ' ' + q.base, opacity: 0 }], { duration: 170, easing: 'ease-in', fill: 'forwards' }); } catch (er) { a = null; }
    /* o ✕ dela cuida do resto (tempo, repetidas e a lista do sininho); a cópia que voa até o sino não aparece: ela já saiu com o dedo */
    let fim1 = false; const fim2 = () => { if (fim1) return; fim1 = true; el.dataset.arrastada377 = '1'; el.style.opacity = '0'; const x = el.querySelector('.toast-fechar'); if (x) x.click(); else el.remove(); };
    if (a) a.onfinish = fim2; setTimeout(fim2, 260);
  }
  document.addEventListener('pointerdown', comecar, true); document.addEventListener('pointermove', mover, { capture: true, passive: true }); document.addEventListener('pointerup', soltar, true); document.addEventListener('pointercancel', soltar, true);
  window.Ajustes377 = { arrastando: () => !!g };
})();
