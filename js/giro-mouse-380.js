/* ============================================================================================================================================
 * js/giro-mouse-380.js — [380ª rodada, V18] O GIRO DA CÂMERA PELO MOUSE, SEM SALTO AO APERTAR ESC (window.GiroMouse380)
 *
 * Pedido (verbatim): "Muitas vezes, no 'Ver em 3D', ao ir movendo a câmera do personagem com o mouse, depois, pressionar o ESC, em vez de ficar no
 * exato apontamento de câmera e permanecer, acaba dando uma saltada para o lado (a direção de apontamento da câmera do personagem) e, depois, volta
 * para a posição de apontamento de quando foi pressionado o ESC. Verifique o que está acontecendo, aplique a correção e informe-me o que houve."
 *
 * CAUSA, reproduzida no Chrome com janela de verdade (mouse e teclado do sistema, não simulados):
 *  1. com o ponteiro preso, o próprio navegador fica com o Esc: a tecla NÃO chega à página. As travas das rodadas 50, 141, 142 e 154 eram ligadas no
 *     Esc e por isso nunca agiam;
 *  2. ao soltar o ponteiro, o navegador devolve o cursor ao lugar do clique que o prendeu, e essa volta chega à página como um movimento de mouse
 *     (exemplo medido: −216, −54 num evento só) ANTES do aviso de que o ponteiro foi solto. O app girava a câmera por ele: era a saltada;
 *  3. a rodada 255 desfazia, ao soltar, todo giro dos últimos 150 ms a 1 s: era a volta. Com poucos quadros por segundo ela desfazia também giro
 *     de verdade (medido: a câmera em 74,9° voltava a 0°);
 *  4. depois de prender o ponteiro, os 3 primeiros movimentos acima de 40 px eram jogados fora. Com poucos quadros por segundo um movimento comum
 *     já passa disso, e a câmera demorava a obedecer.
 *
 * O QUE FAZ: a volta do cursor é previsível. O cursor escondido está em (lugar do clique) + (soma dos movimentos), e a volta mede exatamente o
 * contrário dessa soma. Este módulo acompanha essa posição e reconhece:
 *  • a VOLTA ao soltar: fica em espera por dois quadros; se o ponteiro foi mesmo solto, é descartada; se não foi, era movimento de verdade e vale;
 *  • a RECENTRAGEM do Windows (o Chrome leva o cursor ao centro quando ele chega a 15 % da borda): descartada;
 *  • um PICO isolado, muito maior que os vizinhos: espera os mesmos dois quadros.
 * Cada evento do mouse pode juntar vários movimentos (um por quadro). A lista deles (getCoalescedEvents) permite separar o movimento da mão, que vale
 * na hora, do movimento que o navegador inventou. Nada é desfeito depois: o que girou, girou.
 *
 * JavaScript global puro; funciona em file:///. O teste com navegador de verdade está descrito em assets/docs/rodada-380/.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.GiroMouse380) return;
  const BORDA = 0.15, dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);

  /** estado de uma prisão do ponteiro */
  function novo() { return { t: performance.now(), n: 0, p0: null, livre: [0, 0], win: null, rec: null, espera: [], sinal: 0, ult: [] }; }
  /** o cursor preso começa onde a pessoa clicou; no Windows, se o clique foi na faixa de 15 % da borda, começa no centro */
  function comecar(F, x, y) { F.p0 = [x, y]; F.livre = [0, 0]; const c = centro(); F.win = naBorda(x, y) ? { c: true, x: c[0] - x, y: c[1] - y } : { c: false, x: 0, y: 0 }; }
  const centro = () => [Math.floor(window.innerWidth / 2), Math.floor(window.innerHeight / 2)];
  const naBorda = (x, y) => x < window.innerWidth * BORDA || x > window.innerWidth * (1 - BORDA) || y < window.innerHeight * BORDA || y > window.innerHeight * (1 - BORDA);
  /** soma um movimento de verdade às duas hipóteses: sem recentragem (Linux, Mac) e com ela (Windows) */
  function anda(F, dx, dy) {
    F.livre[0] += dx; F.livre[1] += dy; const w = F.win; w.x += dx; w.y += dy;
    if (naBorda(F.p0[0] + w.x, F.p0[1] + w.y)) { const c = centro(), x = c[0] - F.p0[0], y = c[1] - F.p0[1]; F.rec = { v: [x - w.x, y - w.y], n: F.n + 4 }; w.x = x; w.y = y; w.c = true; }   /* rec: o pico que a recentragem pode produzir nos próximos eventos */
  }
  /** 'mao' (movimento da pessoa), 'volta' (cursor devolvido ao soltar), 'centro' (recentragem) ou 'pico' */
  function tipo(F, dx, dy, dt, sozinho) {
    const m = Math.hypot(dx, dy); if (m < 2) return 'mao'; const folga = (d) => (sozinho ? Math.max(3, d * 0.06) : Math.max(3, d * 0.45));
    const L = [[-F.livre[0], -F.livre[1]], [-F.win.x, -F.win.y]];
    for (const [x, y] of L) { const d = Math.hypot(x, y); if (d >= 2 && (sozinho || d > 24) && dist(dx, dy, x, y) <= folga(d)) return 'volta'; }
    const r = F.rec; if (r && F.n <= r.n) { const d = Math.hypot(r.v[0], r.v[1]), tol = sozinho ? Math.max(6, d * 0.08) : d * 0.3; if (dist(dx, dy, r.v[0], r.v[1]) <= tol || dist(dx, dy, -r.v[0], -r.v[1]) <= tol) return 'centro'; } const c = centro();
    if (F.n <= 3) { const ex = c[0] - F.p0[0], ey = c[1] - F.p0[1], de = Math.hypot(ex, ey); if (de > 24 && dist(dx, dy, ex, ey) <= Math.max(5, de * 0.08)) return 'centro'; }
    /* pico: rápido demais para a mão (9.000 px/s) e bem acima dos vizinhos */
    const med = F.ult.length ? F.ult.reduce((s, v) => s + v, 0) / F.ult.length : 0, teto = Math.max(60, 9 * Math.max(4, Math.min(260, dt))); return m > teto && m > med * 4 ? 'pico' : 'mao';
  }

  let SUB = null;   /* movimentos que o navegador juntou no último pointermove */
  document.addEventListener('pointermove', (e) => { SUB = null; if (!document.pointerLockElement || !e.getCoalescedEvents) return; try { const L = e.getCoalescedEvents(); if (L && L.length > 1) SUB = { t: e.timeStamp, L: L.map((q) => [q.movementX || 0, q.movementY || 0, q.timeStamp]) }; } catch (er) { SUB = null; } }, true);
  function partes(e) { const mx = e.movementX || 0, my = e.movementY || 0, S = SUB; SUB = null; if (S && Math.abs(S.t - e.timeStamp) < 40) { let x = 0, y = 0; S.L.forEach((q) => { x += q[0]; y += q[1]; }); if (Math.abs(x - mx) <= 2 && Math.abs(y - my) <= 2) return { L: S.L, sep: true }; } return { L: [[mx, my, e.timeStamp]], sep: !!S || !!window.PointerEvent }; }

  /** Entra um mousemove com o ponteiro preso; devolve quanto a câmera deve girar agora { dx, dy, nota }. depois(dx, dy): chamado se um movimento em
   *  espera se confirmar como da pessoa. */
  function mover(F, e, depois) {
    if (!F.p0) comecar(F, e.clientX || 0, e.clientY || 0); F.n++; const ag = e.timeStamp || performance.now(), P = partes(e); let dx = 0, dy = 0, nota = '', tA = F.tm || ag - 16; F.tm = ag;
    for (const [x, y, t] of P.L) {
      const dt = Math.max(1, (t || ag) - tA); tA = t || ag; const k = tipo(F, x, y, dt, P.sep && P.L.length > 1 || dt < 40);
      if (k === 'mao') { dx += x; dy += y; anda(F, x, y); const m = Math.hypot(x, y); if (m > 0) { F.ult.push(m); if (F.ult.length > 8) F.ult.shift(); } continue; }
      nota += (nota ? '; ' : '') + k + ' ' + Math.round(x) + ',' + Math.round(y);
      if (k === 'centro') continue;
      F.espera.push([x, y]); esperar(F, depois);
    }
    return { dx, dy, nota };
  }
  function esperar(F, depois) {
    if (F.tq) return; F.tq = true; const s = F.sinal;
    requestAnimationFrame(() => requestAnimationFrame(() => { F.tq = false; if (F.sinal !== s || !document.pointerLockElement) { F.espera.length = 0; return; } const L = F.espera.splice(0); let x = 0, y = 0; L.forEach((q) => { if (Math.hypot(q[0], q[1]) > 250) return; x += q[0]; y += q[1]; anda(F, q[0], q[1]); }); if ((x || y) && depois) depois(x, y); }));
  }
  /** o ponteiro foi solto (ou preso de novo): o que estava em espera não vale */
  function encerrar(F) { if (!F) return 0; const n = F.espera.length; F.espera.length = 0; F.sinal++; return n; }

  window.GiroMouse380 = { novo, comecar, mover, encerrar, tipo, anda, centro };
})();
