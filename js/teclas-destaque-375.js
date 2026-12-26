/* ============================================================================================================================================
 * js/teclas-destaque-375.js — [375ª rodada, lote B] TECLAS EM DESTAQUE NOS TEXTOS (window.TeclasDestaque375)
 *
 * Pedido (verbatim): "Quando se for indicar a tecla que se poder pressionar para realizar alguma atividade em algum title, documentação ou texto de
 * ajuda nas janelas, a tecla deve ficar com algum destaque. Por exemplo, no texto 'Lista do E' (nas 'configurações 3D', nas seção '⌨️ Teclas de
 * interação'), o E deve ter um destaque para indicar que se trata de tecla E. [...] Verifique, de acordo com o texto e o lugar em que aparece, qual
 * o tipo de destaque mais adequado para cada um."
 *
 * Os três destaques:
 *   • TEXTO de janela, documentação e ajuda → uma teclinha desenhada (<kbd class="tk375">), do tamanho da letra ao redor;
 *   • TÍTULO de seção ou linha em negrito → a mesma teclinha, sem engrossar a linha (altura igual à do texto);
 *   • DICA do navegador (title) → não aceita desenho: a tecla vai entre colchetes, [E], [Ctrl]+[Z], só enquanto a dica está na tela (o title
 *     original volta quando o cursor sai, porque outros módulos o usam para reconhecer botões).
 * O que conta como tecla: nomes de tecla (Ctrl, Shift, Alt, Esc, Enter, Tab, Espaço, Delete, F1–F12…), combinações com "+" e letras sozinhas
 * só quando o texto diz que é tecla ("tecla E", "Lista do E", "ação do E", "aperte T", "segurar R", "WASD"). Letras de medidas, eixos (X, Y,
 * Z) e nomes ("Cabo A") ficam como estão. Código, campos de texto, botões de escolher tecla e desenhos não são mexidos.
 * JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.TeclasDestaque375) return;
  const NOME = 'Ctrl|Control|Shift|SHIFT|Alt Gr|AltGr|Alt|Esc|ESC|Enter|ENTER|Tab|TAB|Backspace|Delete|Del|Espaço|Page ?Up|Page ?Down|Caps Lock|Print Screen|F(?:1[0-2]|[1-9])|WASD|Insert';
  const FIM = '(?![\\wÀ-ÿ])', INI = '(?<![\\wÀ-ÿ/#."\'-])';
  /* combinação: Ctrl+Shift+Z, Alt + clique (só a parte que é tecla) */
  const COMB = INI + '(?:(?:' + NOME + ')(?:\\s?\\+\\s?(?:' + NOME + '|[A-Z0-9](?![\\wÀ-ÿ])|Home|End|[↑↓←→]))*)' + FIM;
  /* letra sozinha depois de uma palavra que diz que é tecla */
  const LETRA = '(?:(?:\\b(?:[Tt]eclas?|[Aa]pert(?:e|ar|ando)|[Pp]ression(?:e|ar|ando)|[Ss]egur(?:e|ar|ando)|[Ll]ista d[oa]|[Mm]enu d[oa]|[Aa]ç(?:ão|ões) d[oa]|[Oo]pç(?:ão|ões) d[oa]|[Aa]tende o|[Cc]om a tecla)(?:\\s+(?:o|a))?\\s+)["“‘]?)([A-Z](?:(?:/| ou | e )[A-Z](?![\\wÀ-ÿ]))*)(?![\\wÀ-ÿ+°º²³])';
  const RE = new RegExp('(' + COMB + ')|' + LETRA, 'g'), RAPIDO = new RegExp('(?:' + NOME + ')|[Tt]ecla|[Aa]pert|[Pp]ression|[Ss]egur|d[oa] [A-Z](?![\\w])');
  const css = document.createElement('style');
  css.textContent = 'kbd.tk375{display:inline-block;font:600 .84em/1.15 ui-monospace,Consolas,"DejaVu Sans Mono",monospace;padding:.02em .38em .06em;margin:0 .08em;border:1px solid color-mix(in srgb,currentColor 45%,transparent);border-bottom-width:2px;border-radius:.32em;background:color-mix(in srgb,currentColor 12%,transparent);color:inherit;white-space:nowrap;vertical-align:baseline;letter-spacing:0}';
  (document.head || document.documentElement).appendChild(css);
  const FORA = 'kbd,code,pre,script,style,textarea,input,select,option,svg,canvas,[contenteditable="true"],.CodeMirror,.cm-editor,[data-sem-tecla],.sc-doc,.os-win,.pc-tela';
  /** pedaços: [{t:'txt'|'tecla', v}] */
  function partes(txt) {
    const out = []; let i = 0, m; RE.lastIndex = 0;
    while ((m = RE.exec(txt))) {
      if (m[1]) { if (m.index > i) out.push({ t: 'txt', v: txt.slice(i, m.index) }); m[1].split(/(\s?\+\s?)/).forEach((p) => { if (p) out.push({ t: /^\s?\+\s?$/.test(p) ? 'txt' : 'tecla', v: p }); }); i = RE.lastIndex; }
      else if (m[2]) { const k = RE.lastIndex - m[2].length; out.push({ t: 'txt', v: txt.slice(i, k) }); m[2].split(/(\/| ou | e )/).forEach((p) => { if (p) out.push({ t: p.length === 1 && p !== '/' ? 'tecla' : 'txt', v: p }); }); i = RE.lastIndex; }
    }
    if (!out.length) return null; if (i < txt.length) out.push({ t: 'txt', v: txt.slice(i) }); return out;
  }
  function marcar(raiz) {
    if (!raiz || !raiz.isConnected) return 0; const L = [], w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.nodeValue.length > 2 && RAPIDO.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP) });
    while (w.nextNode()) L.push(w.currentNode); let n = 0;
    L.forEach((t) => { const p = t.parentElement; if (!p || p.closest(FORA)) return; const ps = partes(t.nodeValue); if (!ps) return; const f = document.createDocumentFragment(); ps.forEach((x) => { if (x.t === 'txt') f.appendChild(document.createTextNode(x.v)); else { const k = document.createElement('kbd'); k.className = 'tk375'; k.textContent = x.v; f.appendChild(k); n++; } }); t.replaceWith(f); });
    return n;
  }
  /* onde: janelas de configurações, documentação, ajuda, explicações e apresentações */
  const RAIZES = '.mapconfig-sheet, #settings-fullscreen-overlay, .docapp, .docapp-ov, #docapp, [class^="docapp-"], #objdocs-modal, .sc-ajuda, .ajuda-sheet, .e320 .txt, .e320 [data-txt], .interagirAjuda, #como3d374, .exp374, .modal-sheet';
  const vig = new WeakSet(), fila = new Set(); let ag = false;
  const ocioso = (f) => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: 700 }) : setTimeout(f, 60));
  function rodar() { ag = false; const L = [...fila]; fila.clear(); const t0 = performance.now(); while (L.length) { const el = L.shift(); try { marcar(el); } catch (e) { /* ignora */ } if (performance.now() - t0 > 12) { L.forEach((x) => fila.add(x)); break; } } if (fila.size) agendar(); }
  function agendar() { if (ag) return; ag = true; ocioso(rodar); }
  function vigiar(el) {
    if (vig.has(el)) return; vig.add(el); fila.add(el); agendar();
    new MutationObserver((ms) => { let v = false; ms.forEach((m) => m.addedNodes.forEach((n) => { const e = n.nodeType === 1 ? n : n.parentElement; if (!e || e.tagName === 'KBD' || (n.nodeType === 3 && !RAPIDO.test(n.nodeValue))) return; fila.add(e); v = true; })); if (v) agendar(); }).observe(el, { childList: true, subtree: true });
  }
  const procurar = () => { document.querySelectorAll(RAIZES).forEach((el) => { if (!el.parentElement || !el.parentElement.closest(RAIZES)) vigiar(el); }); };
  setInterval(() => { if (!document.hidden) procurar(); }, 800); document.addEventListener('click', () => setTimeout(procurar, 120), true);
  /* dicas (title) */
  let atual = null;
  const soltar = () => { if (!atual) return; const { el, de, para } = atual; atual = null; if (el.getAttribute('title') === para) el.setAttribute('title', de); };
  document.addEventListener('mouseover', (e) => {
    const el = e.target && e.target.closest && e.target.closest('[title]'); if (atual && atual.el === el) return; soltar(); if (!el) return;
    const t = el.getAttribute('title'); if (!t || !RAPIDO.test(t)) return; const ps = partes(t); if (!ps) return;
    const n = ps.map((x) => (x.t === 'tecla' ? '[' + x.v + ']' : x.v)).join('').replace(/\[\[([^\]]+)\]\]/g, '[$1]'); if (n !== t) { el.setAttribute('title', n); atual = { el, de: t, para: n }; }
  }, true);
  document.addEventListener('pointerdown', soltar, true); document.addEventListener('mouseout', (e) => { if (atual && (e.target === atual.el || atual.el.contains(e.target)) && !(e.relatedTarget && atual.el.contains(e.relatedTarget))) soltar(); }, true);
  window.TeclasDestaque375 = { partes, marcar };
})();
