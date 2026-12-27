/* js/janela-firme-380.js — [380ª rodada, O33] NENHUMA JANELA SALTA AO SER ARRASTADA (window.JanelaFirme380)
 *
 * Pedido (verbatim): "Sobre os objetos 'Robô', no 'Ver em 3D', no 'Modo Edição', ao interagir 'E', depois clicar na janela para movê-la, a janela acabou dando uma saltada para o
 * lado, depois, voltou para o lugar. Certifique-se de que, ao clicar na barra de título para mover uma janela, não ocorra essa mudança repentina de posição da janela. É como se
 * ela pula-se ou estivesse com a posição em outro lugar, antes do clique para o arraste. Verifique se isso é um problema da sistemática de movimentação das janelas para evitar que
 * ocorra com outras janelas do app."
 *
 * CAUSA. Era da sistemática. O app tem umas vinte janelas com arraste próprio, e várias nascem centradas (left: 50% e transform: translate) ou presas à direita (right). Ao clicar no
 * título, o código tirava o transform ou o right, mas só escrevia a posição nova no primeiro movimento do mouse. Entre uma coisa e outra a janela aparecia meia largura para o lado.
 *
 * O QUE FAZ. Ouve o clique antes de qualquer janela (fase de captura) e, se foi numa barra de arrastar, escreve a posição que a janela tem naquele instante em left e top, em px,
 * sem transform, right, bottom nem animação. Nada muda na tela, e o arraste de cada uma parte do lugar certo. Durante o arraste confere: se o código da janela a pôs fora do cursor
 * (posição medida em relação a outra caixa), corrige a diferença. Vale para as janelas que já existem e para as que forem feitas.
 * JavaScript global puro; funciona em file:///. */
(function () {
  'use strict';
  if (window.JanelaFirme380) return;
  const PEGA = '[data-cab],[data-arrasta],[data-arrastar],.cab,.janela-cab', FORA = 'button,input,select,textarea,a,label,[contenteditable="true"],[data-sem-arrastar],[draggable="true"]';
  const N = { arrastes: 0, saltos: 0, corrigidos: 0, ultima: null };
  const cursorDeMover = (el) => /^(move|grab|grabbing|all-scroll)$/.test(getComputedStyle(el).cursor);
  /** a barra em que se clicou e a janela dela; null quando o clique não é de arrastar janela */
  function achar(alvo) {
    if (!alvo || !alvo.closest || alvo.closest(FORA) || alvo.closest('[data-mover380],.eL357 header')) return null; let cab = alvo.closest(PEGA); if (!cab && !cursorDeMover(alvo)) return null;
    for (let e = cab || alvo; e && e !== document.body && e !== document.documentElement; e = e.parentElement) {
      if (e.tagName === 'CANVAS' || e.namespaceURI === 'http://www.w3.org/2000/svg') return null; const p = getComputedStyle(e).position; if (p !== 'fixed' && p !== 'absolute') continue;
      const r = e.getBoundingClientRect(); if (r.width < 110 || r.height < 40) continue; if (r.width > innerWidth * 0.985 && r.height > innerHeight * 0.9) return null;   /* fundo de tela cheia não é janela */
      return { cab: cab || alvo, el: e, r };
    }
    return null;
  }
  const px = (v) => Math.round(v * 100) / 100 + 'px';
  /** escreve o lugar atual em left/top (px): a janela não se mexe nem um ponto */
  function firmar(el, r0) {
    const s = el.style, cs = getComputedStyle(el); s.transition = 'none'; if (cs.animationName !== 'none') s.animation = 'none';
    if (cs.transform !== 'none') s.transform = 'none'; if (cs.translate && cs.translate !== 'none') s.translate = 'none'; if (cs.margin !== '0px') s.margin = '0'; s.right = 'auto'; s.bottom = 'auto';
    if (!parseFloat(s.left) && s.left !== '0px') s.left = px(r0.left); if (!parseFloat(s.top) && s.top !== '0px') s.top = px(r0.top); if (/%|calc|vw|vh/.test(s.left)) s.left = px(r0.left); if (/%|calc|vw|vh/.test(s.top)) s.top = px(r0.top);
    /* duas passadas: a largura pode depender do left, e o left vale em relação à caixa que contém a janela, que nem sempre é a tela */
    for (let i = 0; i < 2; i++) {
      let r = el.getBoundingClientRect(); if (Math.abs(r.width - r0.width) > 0.6) { s.width = px((parseFloat(getComputedStyle(el).width) || r.width) + r0.width - r.width); r = el.getBoundingClientRect(); }
      const dx = r0.left - r.left, dy = r0.top - r.top; if (Math.abs(dx) < 0.05 && Math.abs(dy) < 0.05) break; s.left = px((parseFloat(s.left) || 0) + dx); s.top = px((parseFloat(s.top) || 0) + dy);
    }
  }
  let A = null;
  window.addEventListener('pointerdown', (e) => {
    A = null; if (e.button !== 0 || e.isPrimary === false) return; let j = null; try { j = achar(e.target); } catch (er) { return; } if (!j) return;
    const s = j.el.style; A = { el: j.el, r0: j.r, x: e.clientX, y: e.clientY, id: e.pointerId, alvo: e.target, trans: s.transition, anim: s.animation, cx: 0, cy: 0, moveu: false }; N.arrastes++;
    try { firmar(j.el, j.r); } catch (er) { A = null; }
  }, true);
  /** depois do código da janela: ela está debaixo do cursor? (só enquanto cabe inteira na tela; perto da borda, quem manda é o limite de cada janela) */
  function conferir(e) {
    if (!A || e.pointerId !== A.id || !A.el.isConnected) return; const dx = e.clientX - A.x, dy = e.clientY - A.y; if (!A.moveu && Math.hypot(dx, dy) < 1) return; const r = A.el.getBoundingClientRect(), qx = A.r0.left + dx, qy = A.r0.top + dy;
    const parada = Math.abs(r.left - A.r0.left) < 0.6 && Math.abs(r.top - A.r0.top) < 0.6;
    if (!A.moveu && parada) { if (Math.hypot(dx, dy) > 16) assumir(e); return; }   /* o arraste desta janela ainda não começou (algumas esperam alguns pontos); passados 16, ninguém cuida dela: a sistemática de baixo assume */
    A.moveu = true; if (qx < 0 || qy < 0 || qx + r.width > innerWidth || qy + r.height > innerHeight) return; const ex = qx - r.left, ey = qy - r.top;
    if (Math.abs(ex) < 2 && Math.abs(ey) < 2) return;
    if (!A.contou) { A.contou = true; N.saltos++; N.ultima = A.el.id || A.el.className || A.el.tagName; } A.el.style.left = px((parseFloat(A.el.style.left) || 0) + ex); A.el.style.top = px((parseFloat(A.el.style.top) || 0) + ey); N.corrigidos++;
  }
  window.addEventListener('pointermove', (e) => { if (A) queueMicrotask(() => conferir(e)); });
  const fim = (e) => { if (!A || (e.pointerId != null && e.pointerId !== A.id)) return; const a = A; A = null; a.el.style.transition = a.trans; };
  window.addEventListener('pointerup', fim); window.addEventListener('pointercancel', fim);

  /* ── [380ª, O12] TODA JANELA COM TÍTULO SE MOVE ──
   * Pedido (verbatim): "As janelas do modo estudo devem poder ser movidas."
   * CAUSA: cada família de estudos fez a própria janela. A de medidas e laboratório (js/objetos/estudo-lab-357.js, a mais usada) ocupava a tela inteira, sem arraste; outras tinham
   * título sem arraste nenhum. Aqui, janela que tem título e botão de fechar, mas não se move sozinha, passa a se mover. A que ocupa a tela toda encolhe ao ser puxada (como uma
   * janela maximizada do Windows) e ganha a alça de tamanho no canto; dois cliques no título alternam entre a tela toda e o tamanho de janela. */
  const FECHA = /^(✕|×|✖|✖️|❌|Fechar)$/; let B = null; const MAX = new WeakMap();
  const temFechar = (c) => [...c.querySelectorAll('button')].some((b) => FECHA.test(b.textContent.trim()) || /^fechar/i.test(b.title || b.getAttribute('aria-label') || ''));
  function tituloDe(alvo) {
    if (!alvo || !alvo.closest || alvo.closest(FORA + ',canvas,svg,[data-sem-mover]')) return null; let W = alvo; const via = [];
    for (; W && W !== document.body && W !== document.documentElement; W = W.parentElement) { via.push(W); const p = getComputedStyle(W).position; if (p !== 'fixed' && p !== 'absolute') continue; const r = W.getBoundingClientRect(); if (r.width >= 220 && r.height >= 110) break; }
    if (!W || W === document.body || W === document.documentElement) return null; let el = W, r = W.getBoundingClientRect(), solto = false;
    if (r.width > innerWidth * 0.985 && r.height > innerHeight * 0.96) { el = via.filter((e) => { const q = e.getBoundingClientRect(); return e !== W && q.height >= 110 && q.width >= 220 && (q.width < innerWidth * 0.97 || q.height < innerHeight * 0.9); }).pop(); if (!el) return null; r = el.getBoundingClientRect(); solto = true; }   /* cartão no meio de um fundo escuro */
    /* a faixa do título: um cabeçalho, ou o primeiro pedaço da janela, com o botão de fechar */
    let cab = null; for (const e of via) { if (e === el) break; const q = e.getBoundingClientRect(); if (q.top - r.top < 26 && q.height <= 110 && q.width > r.width * 0.4 && temFechar(e)) { cab = e; break; } }
    if (!cab || (window.JanelaArrastavel && el.dataset && el.dataset.fixa)) return null; return { cab, el, r, solto };
  }
  const cheia = (r) => innerWidth > 760 && r.width > innerWidth * 0.9 && r.height > innerHeight * 0.88;
  /** a janela que ocupa a tela vira uma janela de tamanho médio debaixo do cursor */
  function encolher(j, x, y) {
    const s = j.el.style, w = Math.round(Math.min(1180, Math.max(420, innerWidth * 0.72))), h = Math.round(Math.max(300, innerHeight * 0.8)); if (!MAX.has(j.el)) MAX.set(j.el, s.cssText); const fx = (x - j.r.left) / j.r.width;
    s.transition = 'none'; s.transform = 'none'; s.right = 'auto'; s.bottom = 'auto'; s.margin = '0'; s.maxWidth = 'none'; s.maxHeight = 'none'; s.width = w + 'px'; s.height = h + 'px'; s.left = Math.round(x - fx * w) + 'px'; s.top = Math.round(Math.max(0, y - Math.min(y - j.r.top, 24))) + 'px'; s.resize = 'both'; s.overflow = 'hidden'; s.minWidth = '380px'; s.minHeight = '240px';
    j.r = j.el.getBoundingClientRect(); window.dispatchEvent(new Event('resize'));
  }
  function encher(el) { const c = MAX.get(el); if (c == null) return; const z = el.style.zIndex; el.style.cssText = c; if (z) el.style.zIndex = z; MAX.delete(el); window.dispatchEvent(new Event('resize')); }
  window.addEventListener('pointerdown', (e) => { B = null; if (A || e.button !== 0 || e.isPrimary === false) return; let j = null; try { j = tituloDe(e.target); } catch (er) { return; } if (j) B = Object.assign(j, { x: e.clientX, y: e.clientY, id: e.pointerId, nosso: false }); }, true);
  window.addEventListener('pointermove', (e) => {
    if (!B || e.pointerId !== B.id) return; if (!B.el.isConnected || !(e.buttons & 1)) { B = null; return; } let dx = e.clientX - B.x, dy = e.clientY - B.y;
    if (!B.nosso) {
      if (Math.hypot(dx, dy) < 6) return; const q = B.el.getBoundingClientRect(); if (Math.abs(q.left - B.r.left) > 0.6 || Math.abs(q.top - B.r.top) > 0.6) { B = null; return; }   /* ela tem o próprio arraste */
      B.nosso = true; N.movidas = (N.movidas || 0) + 1; limparSelecao(); if (B.solto) { const t = (getComputedStyle(B.el).translate || 'none').split(' ').map(parseFloat); B.tx = t[0] || 0; B.ty = t[1] || 0; } else if (cheia(B.r)) { encolher(B, B.x, B.y); } else firmar(B.el, B.r);
      B.l0 = parseFloat(B.el.style.left) || 0; B.t0 = parseFloat(B.el.style.top) || 0; document.documentElement.classList.add('movendo380');
    }
    dx = Math.max(90 - B.r.right, Math.min(innerWidth - 60 - B.r.left, dx)); dy = Math.max(-B.r.top, Math.min(innerHeight - 36 - B.r.top, dy));   /* o título nunca sai da tela */
    if (B.solto) B.el.style.translate = px(B.tx + dx) + ' ' + px(B.ty + dy); else { B.el.style.left = px(B.l0 + dx); B.el.style.top = px(B.t0 + dy); } e.preventDefault();
  });
  function assumir(e) { let j = null; try { j = tituloDe(A.alvo); } catch (er) { return; } if (!j || j.el !== A.el || getComputedStyle(j.el).position !== 'fixed') { A = null; return; } B = Object.assign(j, { x: A.x, y: A.y, id: A.id, nosso: false }); A = null; void e; }
  const fimB = () => { if (B && B.nosso) { document.documentElement.classList.remove('movendo380'); const engole = (ev) => { ev.stopPropagation(); ev.preventDefault(); }; window.addEventListener('click', engole, true); setTimeout(() => window.removeEventListener('click', engole, true), 40); } B = null; };
  window.addEventListener('pointerup', fimB, true); window.addEventListener('pointercancel', fimB, true);
  window.addEventListener('dblclick', (e) => { let j = null; try { j = tituloDe(e.target); } catch (er) { return; } if (!j || j.solto) return; if (MAX.has(j.el)) encher(j.el); else if (cheia(j.r)) { encolher(j, innerWidth / 2, j.r.top + 20); const q = j.el.getBoundingClientRect(); j.el.style.left = Math.round((innerWidth - q.width) / 2) + 'px'; j.el.style.top = Math.round((innerHeight - q.height) / 2) + 'px'; } });
  { const st = document.createElement('style'); st.textContent = 'html.movendo380,html.movendo380 *{cursor:move!important}.eL357 header{cursor:move}'; document.head.appendChild(st); }

  /* ── [380ª, A7] NADA SE SELECIONA AO ARRASTAR ──
   * Pedido (verbatim): "Na sistemática de clicar em um botão, manter pressionado por algum tempo até destacá-lo, enquanto se está arrastando, a seleção acaba ficando ativo. Deste
   * modo, os itens e textos acabam por ir sendo selecionados. Isso não deve acontecer."
   * CAUSA: para o navegador, apertar o botão do mouse e andar é "selecionar texto", mesmo quando o aperto começou num botão. A contagem dos 3 s termina ao andar 8 px, mas o aperto
   * continua, e tudo por onde o cursor passava ficava azul. Agora, do aperto num botão (ou na barra de uma janela) até soltar, nenhuma seleção começa; a que já existia sai quando
   * o botão se destaca. Selecionar texto com o mouse, começando no próprio texto, continua como sempre. */
  const BOT = 'button,select,.btn,[role="button"],[role="tab"],[role="menuitem"],summary,[data-sem-selecao]'; let preso = false;
  document.addEventListener('pointerdown', (e) => { const t = e.target; preso = !!(t && t.closest && !t.closest('input,textarea,[contenteditable="true"]') && (t.closest(BOT) || A || B)); }, true);
  document.addEventListener('selectstart', (e) => { if (preso) e.preventDefault(); }, true);
  const solta = () => { preso = false; }; window.addEventListener('pointerup', solta, true); window.addEventListener('pointercancel', solta, true); window.addEventListener('blur', solta);
  function limparSelecao() { try { const q = getSelection(); if (q && !q.isCollapsed) q.removeAllRanges(); } catch (e) { /* sem seleção */ } }
  window.JanelaFirme380 = { numeros: N, achar, firmar, tituloDe, limparSelecao, preso: () => preso };
})();
