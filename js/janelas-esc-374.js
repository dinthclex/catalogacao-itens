/* ============================================================================================================================================
 * js/janelas-esc-374.js — [374ª rodada, lote D] ESC FECHA A JANELA TEMPORÁRIA DE CIMA; PAINÉIS PERSISTENTES FICAM (window.JanelasEsc374)
 *
 * Pedido (verbatim): "O ESC deve servir para fechar janelas, inclusive de 'configurações' e propriedades. Sobre as janelas fixas de interface
 * como a 'Ferramentas' e 'Camadas' dentre outras, deve haver a separação entre Painéis Persistentes (Dockados) e Janelas Temporárias / Modais."
 *
 * As duas classes de janela (a mesma divisão usada em editores como Blender, VS Code e Figma — painéis "dockados" × diálogos/modais):
 *   • PAINÉIS PERSISTENTES (dockados): ficam abertos enquanto se trabalha e não são fechados pelo Esc — 🧰 Ferramentas e 🗂️ Camadas do mapa 2D,
 *     painel lateral (+) do Ver em 3D, ↶ Histórico, minimapa, janela Objetos (catálogo), HUD. Fecham pelo ✕ deles.
 *   • JANELAS TEMPORÁRIAS / MODAIS: aparecem para uma tarefa e somem — ⚙️ Configurações (do app, 2D e 3D), 📝 Propriedades de um objeto,
 *     🔔 Notificações, modos estudo, explicações (📘/🎞️), simulador do corte, menus e escolhas. O Esc fecha A DE CIMA (uma por vez).
 * Cada janela reconhecida recebe data-janela374="persistente" | "temporaria" (visível no inspetor; módulos novos podem marcar as próprias).
 * Regras: um Esc = uma janela; se outro módulo já tratou o Esc (fechou a própria janela, cancelou um arraste ou um desenho), nada mais fecha;
 * Esc num campo de texto primeiro só tira o foco do campo. Desligável: Configurações do app › 🖥️ Layout do app ("Esc fecha a janela de cima").
 * JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.JanelasEsc374) return;
  const LS = 'esc374';
  const ligado = () => { try { return localStorage.getItem(LS) !== '0'; } catch (e) { return true; } };
  /* painéis persistentes (o Esc não fecha) */
  const PERSISTENTES = ['#map-toolsidebar', '.map-layers-panel', '.map-obj-picker-panel', '#v3d-objcat-panel', '.history-widget', '#map-minimap3d', '#hud-perf', '.dbm-panel', '[data-janela374="persistente"]'];
  /** [378ª] menus que somem ao clicar fora: o Esc faz o mesmo caminho (o módulo dono limpa o próprio estado); se ainda assim ficar, sai da página */
  function FORA378(el) { ['pointerdown', 'mousedown'].forEach((t) => document.body.dispatchEvent(new (window.PointerEvent && t === 'pointerdown' ? PointerEvent : MouseEvent)(t, { bubbles: true, cancelable: true, clientX: 1, clientY: 1 }))); setTimeout(() => { if (visivel(el)) el.remove(); }, 60); }
  /* janelas temporárias: [seletor, como fechar] — "como fechar" é um seletor de botão dentro dela (o próprio ✕ dela, que faz a limpeza certa) */
  const TEMPORARIAS = [
    ['#settings-fullscreen-overlay', '#settings-fullscreen-close'],
    ['.modal-backdrop', '#mc-close-top, #mc-close, [data-fechar], [data-close], .modal-close, [data-x], [data-a="fechar"], [data-a="x"]'],
    ['#notif361', '[data-a="x"]'],
    ['.e320', '[data-fechar], .cab button:last-of-type'],
    ['.crtE', '[data-a="fechar"], [data-a="x"], header button:last-of-type'],
    ['.eL357, .radE, .pcbE, .dirE, .cineE, .dosE', '[data-fechar], [data-a="fechar"], [data-a="x"], [data-x], .fechar, header button:last-of-type'],
    ['.ce374', '[data-x]'],
    ['.cr374', '[data-x]'],
    ['#doc-otim', '[data-fechar]'],
    ['.simcorte', '[data-fechar], [data-x], .simcorte-fechar'],
    ['.x349-esc', '[data-x="fechar"]'],
    ['.pasta374', '[data-n]'],
    ['#sh361-menu', null],
    ['.rj367', '[data-x], .x'],
    /* [378ª] varredura dos botões: estas janelas e menus abriam e o Esc não as fechava */
    ['.desemp354', '[data-x]'],
    ['.comp354', '[data-x]'],
    ['.map2d-formactx-popover, .sinc333-pop, #tbm-dup-pop, .vtable-valmenu, .p363-menu', FORA378],
    ['.map-layerprops-modal-backdrop', '#layerprops-cancel, #layerprops-cancelar'],   /* propriedades da camada: Esc = Cancelar */
    ['#ad374-fim', '[data-x], button:last-of-type'],
    ['[data-janela374="temporaria"]', '[data-fechar], [data-x], [data-a="fechar"], .map-panel-close'],
  ];
  const visivel = (el) => !!(el && el.isConnected && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden' && getComputedStyle(el).display !== 'none');
  const zDe = (el) => { let z = 0, n = el; while (n && n !== document.body) { const v = parseInt(getComputedStyle(n).zIndex, 10); if (!isNaN(v)) z = Math.max(z, v); n = n.parentElement; } return z; };
  const ehPersistente = (el) => PERSISTENTES.some((s) => { try { return el.matches(s) || !!el.closest(s); } catch (e) { return false; } });
  /** a janela temporária de cima (maior z-index; empate → a mais nova no DOM) e como fechá-la */
  function topo() {
    const cand = [];
    TEMPORARIAS.forEach(([sel, fe]) => { let L = []; try { L = [...document.querySelectorAll(sel)]; } catch (e) { L = []; } L.forEach((el) => { if (!visivel(el) || ehPersistente(el)) return; cand.push({ el, fe: typeof fe === 'function' ? null : fe, fn: typeof fe === 'function' ? () => fe(el) : undefined, z: zDe(el) }); }); });
    /* 📝 propriedades do mapa 2D (o painel de propriedades do objeto/parede/porta…): temporária */
    try { const M = window.MapView, p = M && M._panelEl; if (p && visivel(p)) cand.push({ el: p, fn: () => M._closePanel(), z: zDe(p) }); } catch (e) { /* ignora */ }
    if (!cand.length) return null;
    /* [380ª] a ordem no documento sai de compareDocumentPosition: antes, cada comparação listava a página inteira (34 mil elementos com a Galeria aberta) */
    cand.sort((a, b) => (b.z - a.z) || ((a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING) ? 1 : -1));
    return cand[0];
  }
  function fechar(c) {
    if (!c) return false;
    if (c.fn) { try { c.fn(); return true; } catch (e) { /* ignora */ } }
    if (c.fe) { const b = [...c.el.querySelectorAll(c.fe)].find((x) => visivel(x) && !x.disabled); if (b) { b.click(); return true; } }
    /* sem botão de fechar reconhecido: botão ✕/Fechar do cabeçalho, ou remover (menus e escolhas) */
    const bx = [...c.el.querySelectorAll('button')].find((x) => visivel(x) && (/^(✕|×|✖)$/.test((x.textContent || '').trim()) || /^fechar\b/i.test((x.textContent || '').trim()) || /^fechar\b/i.test(x.title || '')));
    if (bx) { bx.click(); return true; }
    c.el.remove(); return true;
  }
  function marcar() {
    PERSISTENTES.forEach((s) => { if (s.indexOf('data-janela374') >= 0) return; try { document.querySelectorAll(s).forEach((el) => { if (el.getAttribute('data-janela374') !== 'persistente') el.setAttribute('data-janela374', 'persistente'); }); } catch (e) { /* ignora */ } });
    TEMPORARIAS.forEach(([s]) => { if (s.indexOf('data-janela374') >= 0) return; try { document.querySelectorAll(s).forEach((el) => { if (!el.hasAttribute('data-janela374') && !ehPersistente(el)) el.setAttribute('data-janela374', 'temporaria'); }); } catch (e) { /* ignora */ } });
  }
  setInterval(marcar, 1500);
  /* captura: anota a janela de cima ANTES dos outros módulos; bolha: se ela ainda está aberta e ninguém tratou o Esc, fecha */
  let alvo = null;
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') { alvo = null; return; }
    alvo = null; if (!ligado()) return;
    try { if (window.SegurarArrastar347 && SegurarArrastar347.estado() !== 'ocioso') return; if (window.SegurarTudo365 && SegurarTudo365._estado()) return; } catch (er) { /* ignora */ }
    const t = e.target, tag = (t && t.tagName) || '';
    if (/INPUT|TEXTAREA/.test(tag) || (t && t.isContentEditable)) { alvo = { soFoco: t }; return; }
    alvo = topo();
  }, true);
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !alvo) return; const a = alvo; alvo = null;
    if (e.defaultPrevented) return;
    if (a.soFoco) { try { a.soFoco.blur(); } catch (er) { /* ignora */ } return; }
    if (!visivel(a.el)) return;   /* a própria janela já tratou o Esc */
    if (fechar(a)) e.preventDefault();
  });
  /* opção (Configurações do app › 🖥️ Layout do app) */
  setInterval(() => {
    if (document.getElementById('esc374-op')) return;
    const h = [...document.querySelectorAll('.settings-section h3')].find((x) => /Layout do app/.test(x.textContent || '')); if (!h) return;
    const d = document.createElement('label'); d.id = 'esc374-op'; d.className = 'radio-opt'; d.style.marginTop = '8px';
    d.innerHTML = '<input type="checkbox"' + (ligado() ? ' checked' : '') + '><span><span class="t">⎋ Esc fecha a janela de cima</span><br><span class="d">Fecha as janelas temporárias (configurações, propriedades, notificações, modos estudo, explicações), uma por Esc. Os painéis persistentes (Ferramentas, Camadas, painel lateral do 3D, Histórico) não fecham com o Esc.</span></span>';
    d.querySelector('input').addEventListener('change', (ev) => { try { localStorage.setItem(LS, ev.target.checked ? '1' : '0'); } catch (er) { /* ignora */ } });
    h.closest('.settings-section').appendChild(d);
  }, 1000);
  window.JanelasEsc374 = { topo, fechar, PERSISTENTES, TEMPORARIAS, ligado };
})();
