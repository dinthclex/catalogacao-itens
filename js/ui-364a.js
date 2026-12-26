/* ui-364a.js — 364ª rodada, lote A (v1211): arrumação da tela.
 *
 * Pedidos (verbatim, trechos):
 *  - "Quando uma janela assumir o foco, deve ficar acima do cabeçalho e do rodapé também."
 *  - "Nas 'configurações 2D', na seção '📋 Tabela', o título da seção e o seu conteúdo estão colados um no outro [...] Verifique ostras
 *    situações semelhantes em toda a janela de 'configurações 2D'." (e o mesmo nas configurações 3D)
 *  - Faces das paredes e "🧱 Paredes no 3D" dentro da seção "Parede"; a ordem das seções igual à dos botões do índice (2D: a
 *    "📖 Documentação do app" é a 1ª).
 *  - "Nas 'configurações 3D', organize os botões para que não haja scroll horizontal."
 *  - "Ao se clicar no botão 'Por botão... (texto, 1/2/4 células)', abre-se uma janela [...] mesmo clicando nela (fora da janela de
 *    'configurações 2D'), não deve fechar a janela de 'configurações 2D'."
 *  - "Sobre os botões 'Mostrar o cabeçalho do app' e 'Mostrar o rodapé do app', [...] nem o cabeçalho nem o rodapé apareçam, mesmo ao se
 *    pressionar o ESC. Esses botões não devem ser exclusivos do 'Ver em 3D'."
 */
(function () {
  'use strict';
  if (window.UI364A) return;

  /* ── 1) títulos e descrições colados: a descrição (.d) vai para a linha de baixo ── */
  const css = document.createElement('style'); css.id = 'ui364a-css';
  css.textContent = '.radio-opt .t + .d,.check-opt .t + .d,.mapconfig-sheet label .t + .d,.mapconfig-sheet .t + .d,.settings-section label .t + .d{display:block}'
    + '.mapconfig-sheet .mc364-sub{margin:12px 0 4px;padding:8px 0 0;border-top:1px dashed rgba(148,163,184,.35)}'
    + '.mapconfig-sheet .mc364-sub > h4{font-size:13px;margin:0 0 6px;opacity:.95}'
    + '.mapconfig-sheet .mc364-quebra{flex-wrap:wrap!important;overflow-x:visible!important;row-gap:6px}'
    + '.sh361-oc.sh364-baixo{z-index:960!important}';
  (document.head || document.documentElement).appendChild(css);

  /* ── 2) seções das Configurações 2D e 3D ── */
  const tituloSec = (s) => { const h = s.querySelector(':scope > h4, :scope > h3'); return String((h || s).textContent || '').replace(/\s+/g, ' ').trim(); };
  function folhas() { return [...document.querySelectorAll('.mapconfig-sheet')].filter((s) => s.isConnected && s.offsetParent !== null); }
  function secParede(sh) { return [...sh.querySelectorAll(':scope > .mapconfig-section')].find((s) => /^Parede\b/.test(tituloSec(s))); }
  /* põe a seção `s` dentro de "Parede" como um título (sub-seção); o botão do índice dela some (o da Parede leva até lá) */
  function paraParede(sh, s, par) {
    if (!s || !par || s.parentElement === par) return;
    s.classList.remove('mapconfig-section'); s.classList.add('mc364-sub'); s.dataset.mc364 = 'parede'; par.appendChild(s);
    const t = sh.querySelector('.mapconfig-toc [data-toc-sec="' + CSS.escape(s.id || '-') + '"]'); if (t) t.style.display = 'none';
  }
  function arrumar(sh) {
    const is2D = sh.classList.contains('mapconfig-sheet--2d'), par = secParede(sh);
    if (is2D) {
      /* Documentação do app: a 1ª seção (o 1º botão do índice) */
      const doc = sh.querySelector('#mc-sec-docapp'), primeira = sh.querySelector(':scope > .mapconfig-section');
      if (doc && primeira && primeira !== doc && doc.parentElement === sh) sh.insertBefore(doc, primeira);
      /* "Mostrar face A e face B de TODAS as paredes" (estava em Escavações/Grade): vai para "Parede" */
      if (par && !par.querySelector('#mc364-faces2d')) {
        const inp = sh.querySelector('[data-c360="facesAB2DTodas360"]'), lab = inp && inp.closest('label');
        if (lab) { const d = document.createElement('div'); d.id = 'mc364-faces2d'; d.className = 'mc364-sub'; d.innerHTML = '<h4>🅰️🅱️ Faces das paredes</h4>'; par.appendChild(d); d.appendChild(lab); }
      }
    } else if (par) {
      paraParede(sh, sh.querySelector('#mc-ab359'), par);
      paraParede(sh, sh.querySelector('#mc-sec-paredes3d288'), par);
    }
    sh.querySelectorAll('.mapconfig-toc [data-toc-sec]').forEach((w) => { const el = document.getElementById(w.dataset.tocSec); if (el && el.classList.contains('mc364-sub') && w.style.display !== 'none') w.style.display = 'none'; });
    sh.querySelectorAll('.mapconfig-toc button').forEach((b) => { if (/^🧱 Paredes no 3D$|^🅰️🅱️ Face A e face B/.test((b.textContent || '').trim()) && sh.querySelector('.mc364-sub') && b.parentElement.style.display !== 'none') b.parentElement.style.display = 'none'; });
    /* sem rolagem horizontal: linhas de botões que passam da largura quebram linha */
    if (sh.scrollWidth > sh.clientWidth + 2) {
      const W = sh.clientWidth; [...sh.querySelectorAll('div, header')].forEach((el) => {
        if (el.classList.contains('mc364-quebra') || el.scrollWidth <= el.clientWidth + 2 && el.getBoundingClientRect().right <= sh.getBoundingClientRect().right + 1) return;
        const cs = getComputedStyle(el); if (cs.display === 'flex' && cs.flexDirection.indexOf('row') === 0 && el.querySelector(':scope > button, :scope > div > button')) el.classList.add('mc364-quebra');
      });
      void W;
    }
  }
  setInterval(() => { folhas().forEach((sh) => { try { arrumar(sh); } catch (e) { /* ignora */ } }); }, 500);

  /* ── 3) janelas que nasceram das Configurações (ex.: "Por botão…"): clicar nelas não fecha as Configurações ── */
  function filhaNoPonto(x, y) {
    return [...document.querySelectorAll('[data-de-config]')].find((j) => { if (!j.isConnected || j.offsetParent === null && getComputedStyle(j).position !== 'fixed') return false; const r = j.getBoundingClientRect(); return r.width && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; });
  }
  ['pointerdown', 'mousedown', 'click'].forEach((tipo) => document.addEventListener(tipo, (e) => {
    const t = e.target; if (!t || !t.classList || !t.classList.contains('modal-backdrop') || !t.querySelector('.mapconfig-sheet')) return;
    const j = filhaNoPonto(e.clientX, e.clientY); if (!j) return;
    e.stopImmediatePropagation(); e.preventDefault();
    if (tipo === 'pointerdown') { try { if (window.Janelas351) Janelas351.porCima(j); else j.style.zIndex = String(Math.min(2147483600, (parseInt(getComputedStyle(t).zIndex, 10) || 0) + 1)); } catch (er) { /* ignora */ } }
  }, true));

  /* ── 4) janela em foco acima do cabeçalho e do rodapé (também os ocultos que aparecem pela borda) ── */
  let focada = null;
  const ehJanela = (el) => { const cs = getComputedStyle(el); if (cs.position !== 'fixed' && cs.position !== 'absolute') return false; const r = el.getBoundingClientRect(); return r.width >= 140 && r.height >= 80 && !(r.width >= innerWidth * 0.95 && r.height >= innerHeight * 0.9); };
  function janelaDe(el) { let x = el, ult = null; while (x && x !== document.body && x.nodeType === 1) { if (x.classList.contains('sh361-oc')) return null; if (x.id === 'classic-shell') break; try { if (ehJanela(x)) ult = x; } catch (e) { /* ignora */ } x = x.parentElement; } return ult; }
  const cruza = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  function aplicarFoco() {
    const oc = [...document.querySelectorAll('.sh361-oc')]; if (!oc.length) return;
    const fr = focada && focada.isConnected && getComputedStyle(focada).display !== 'none' ? focada.getBoundingClientRect() : null;
    oc.forEach((h) => { let r = h.getBoundingClientRect(); if (!h.classList.contains('sh361-ver')) { const alt = +h.dataset.sh361h || r.height; r = h.classList.contains('sh361-top') ? { left: 0, right: innerWidth, top: 0, bottom: alt } : { left: 0, right: innerWidth, top: innerHeight - alt, bottom: innerHeight }; } h.classList.toggle('sh364-baixo', !!(fr && fr.width && cruza(fr, r))); });
  }
  document.addEventListener('pointerdown', (e) => {
    const t = e.target; if (!t || t.nodeType !== 1) return;
    if (t.closest('.sh361-oc')) { focada = null; aplicarFoco(); return; }   /* clicou no cabeçalho/rodapé: ele volta para a frente */
    const j = janelaDe(t); if (j) { focada = j; aplicarFoco(); }
  }, true);
  setInterval(aplicarFoco, 400);

  /* ── 5) ESC (e o Pointer Lock / tela cheia que ele solta) não revela o cabeçalho/rodapé ocultos ── */
  let calaAte = 0;
  const calar = (ms) => { calaAte = Math.max(calaAte, performance.now() + (ms || 700)); };
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { calar(900); document.querySelectorAll('.sh361-oc.sh361-ver').forEach((h) => { if (!h.contains(document.activeElement)) h.classList.remove('sh361-ver'); }); } }, true);
  document.addEventListener('pointerlockchange', () => calar(900));
  document.addEventListener('fullscreenchange', () => calar(900));
  window.addEventListener('resize', () => calar(500));
  /* o mousemove que revela pela borda (shell-ocultar-361.js) pergunta UI364A.calado() antes de revelar */
  const calado = () => !!document.pointerLockElement || performance.now() < calaAte;

  window.UI364A = { calado, arrumar, aplicarFoco, filhaNoPonto };
})();
