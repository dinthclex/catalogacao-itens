/* js/config-atreladas-355.js — [355ª] Configurações (3D e 2D): lista das opções que mudaram JUNTO (window.ConfigAtreladas355).
 *
 * Pedido (verbatim): "As desligar e ligar uma opção, outras opções, que estão atreladas, são desligadas ou ligadas juntamente. Deve aparecer a
 * lista de opções que foram desligadas ou ligadas."
 *
 * Como funciona (genérico, vale para qualquer opção atual ou futura): ao abrir a janela de configurações, guarda o valor de cada campo
 * (id "mc-…"). Quando um campo muda, espera o app terminar de aplicar (0,4 s) e compara de novo: os OUTROS campos que mudaram aparecem num
 * cartão "🔗 Ao mudar «X», também mudaram:" com "antes → depois" de cada um (clicar num item rola até o campo). O cartão some sozinho em
 * 10 s (para enquanto o mouse estiver em cima) ou no ✕.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const raizDe = (el) => (el && el.closest && el.closest('.modal-sheet, .modal, [role="dialog"], .mc-modal')) || document.body;
  const campos = (raiz) => [...raiz.querySelectorAll('input[id^="mc-"], select[id^="mc-"], textarea[id^="mc-"]')].filter((x) => x.type !== 'button' && x.type !== 'file');
  const valor = (x) => (x.type === 'checkbox' || x.type === 'radio') ? (x.checked ? 'ligado' : 'desligado') : x.tagName === 'SELECT' ? ((x.selectedOptions[0] && x.selectedOptions[0].textContent.trim()) || x.value) : String(x.value);
  function rotulo(x) {
    const lb = x.closest('label'); let t = '';
    if (lb) { const tt = lb.querySelector('.t'); t = tt ? tt.textContent : lb.textContent; }
    if (!t && x.id) { const l2 = document.querySelector('label[for="' + x.id + '"]'); if (l2) t = l2.textContent; }
    t = String(t || x.title || x.id).replace(/\s+/g, ' ').trim(); return t.length > 70 ? t.slice(0, 68) + '…' : t;
  }
  const fotos = new WeakMap();
  function foto(raiz) { const m = new Map(); campos(raiz).forEach((x) => m.set(x.id, valor(x))); fotos.set(raiz, m); return m; }
  let cartao = null, tSome = 0;
  function mostrar(origem, lista) {
    if (cartao) cartao.remove();
    cartao = document.createElement('div'); cartao.className = 'cfgatr355';
    cartao.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:100000;width:min(420px,calc(100vw - 32px));max-height:50vh;overflow:auto;background:var(--panel-bg,#1f2430);color:var(--text,#e5e7eb);border:1px solid var(--accent,#2563eb);border-radius:10px;box-shadow:0 10px 28px rgba(0,0,0,.45);font:12.5px system-ui,sans-serif;padding:8px 10px';
    cartao.innerHTML = '<div style="display:flex;gap:6px;align-items:flex-start"><b style="flex:1">🔗 Ao mudar «' + esc(origem) + '», também mudaram:</b><button type="button" data-x style="background:transparent;border:0;color:inherit;cursor:pointer">✕</button></div>'
      + '<ul style="margin:6px 0 0;padding-left:18px">' + lista.map((it) => '<li data-id="' + esc(it.id) + '" style="cursor:pointer;margin:2px 0"><b>' + esc(it.rot) + '</b>: ' + esc(it.a) + ' → <b>' + esc(it.d) + '</b></li>').join('') + '</ul>';
    document.body.appendChild(cartao);
    cartao.querySelector('[data-x]').onclick = () => { cartao.remove(); cartao = null; };
    cartao.addEventListener('click', (e) => { const li = e.target.closest('li[data-id]'); if (!li) return; const x = document.getElementById(li.dataset.id); if (x) { try { if (window.Blindagem378) Blindagem378.rolarAte(x); else x.scrollIntoView({ block: 'center' }); x.focus({ preventScroll: true }); } catch (er) { /* ignora */ } } });
    let em = false; cartao.addEventListener('mouseenter', () => { em = true; }); cartao.addEventListener('mouseleave', () => { em = false; tSome = performance.now() + 4000; });
    tSome = performance.now() + 10000; const c = cartao;
    const iv = setInterval(() => { if (!c.isConnected) { clearInterval(iv); return; } if (!em && performance.now() > tSome) { c.remove(); if (cartao === c) cartao = null; clearInterval(iv); } }, 500);
  }
  document.addEventListener('focusin', (e) => { const x = e.target; if (!x || !x.id || x.id.indexOf('mc-') !== 0) return; const r = raizDe(x); if (!fotos.has(r)) foto(r); }, true);
  document.addEventListener('pointerdown', (e) => { const x = e.target && e.target.closest && e.target.closest('label, input, select'); if (!x) return; const r = raizDe(x); if (r !== document.body && !fotos.has(r) && r.querySelector('[id^="mc-"]')) foto(r); }, true);
  document.addEventListener('change', (e) => {
    const x = e.target; if (!x || !x.id || x.id.indexOf('mc-') !== 0) return;
    const r = raizDe(x), antes = fotos.get(r); if (!antes) { setTimeout(() => foto(r), 450); return; }
    const origem = rotulo(x);
    setTimeout(() => {
      const depois = foto(r), lista = [];
      depois.forEach((v, id) => { if (id === x.id || !antes.has(id) || antes.get(id) === v) return; const el = document.getElementById(id); lista.push({ id, rot: el ? rotulo(el) : id, a: antes.get(id), d: v }); });
      if (lista.length) mostrar(origem, lista);
    }, 400);
  }, true);
  window.ConfigAtreladas355 = { foto, mostrar };
})();
