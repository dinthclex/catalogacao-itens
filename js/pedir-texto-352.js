/* ============================================================================================================================================
 * js/pedir-texto-352.js — [352ª rodada] CAIXA PARA DIGITAR UM NOME QUE RECOLHE O TECLADO DO CELULAR AO DAR OK (window.PedirTexto352)
 *
 * Pedido literal: "Na versão de celular, ao criar um novo mapa e dar um nome para ele, o teclado virtual ainda fica aparecendo ao dar 'ok'. Se
 * há algum jeito de configurar para que, quando se dá o 'ok' para o nome do novo mapa ou ao editar o nome de um mapa já criado, o teclado
 * virtual seja recolhido, então, aplique isso."
 *
 * Causa: o nome era pedido pelo prompt() nativo do navegador. No celular, depois do OK, o foco volta para o campo/botão que estava antes e
 * o teclado virtual continua aberto — e a página não tem como mandar no prompt() nativo.
 *
 * O que faz: uma caixa própria do app (campo + OK/Cancelar, Enter/Esc) que devolve uma Promise com o texto (ou null). Ao confirmar:
 *  • o campo vira somente-leitura e perde o foco (blur) — é o que faz o Android/iOS recolher o teclado —, e o foco não volta para nenhum
 *    campo de texto; com a VirtualKeyboard API (Chrome Android), também pede navigator.virtualKeyboard.hide();
 *  • enterkeyhint="done" põe a tecla "Concluído" no teclado do celular (ela confirma).
 * Usado em: Mapa › Trocar de mapa › ➕ Novo mapa e ✏️ Renomear (js/mapa-entrada.js).
 * JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.PedirTexto352) return;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const CSS = `.pt352-fundo{position:fixed;inset:0;z-index:2147482500;background:rgba(0,0,0,.5);display:flex;align-items:flex-start;justify-content:center;padding:12vh 12px 12px}
  .pt352{width:min(420px,100%);background:var(--surface,#1e2128);color:var(--text,#e8eaed);border:1px solid var(--border,#3a3f4a);border-radius:12px;box-shadow:0 18px 50px rgba(0,0,0,.55);padding:14px 14px 12px;font:14px system-ui,sans-serif}
  .pt352 .msg{margin:0 0 8px;white-space:pre-wrap}
  .pt352 input{width:100%;box-sizing:border-box;font:inherit;font-size:16px;padding:9px 10px;border-radius:8px;border:1px solid var(--border,#3a3f4a);background:var(--surface-2,#2a2e37);color:inherit}
  .pt352 .bts{display:flex;gap:8px;justify-content:flex-end;margin-top:12px}
  .pt352 button{font:inherit;padding:8px 16px;border-radius:8px;border:1px solid var(--border,#4a5160);background:var(--surface-2,#2a2f39);color:inherit;cursor:pointer;min-width:84px}
  .pt352 button.p{background:#2563eb;border-color:#2563eb;color:#fff}`;
  function css() { if (document.getElementById('pt352-css')) return; const s = document.createElement('style'); s.id = 'pt352-css'; s.textContent = CSS; document.head.appendChild(s); }
  /** recolhe o teclado virtual: tira o foco de qualquer campo de texto */
  function recolherTeclado(inp) {
    try { if (inp) { inp.setAttribute('readonly', 'readonly'); inp.blur(); } } catch (e) { /* ignora */ }
    try { const a = document.activeElement; if (a && a !== document.body && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || (a && a.isContentEditable)) a.blur(); } catch (e) { /* ignora */ }
    try { if (navigator.virtualKeyboard && navigator.virtualKeyboard.hide) navigator.virtualKeyboard.hide(); } catch (e) { /* ignora */ }
  }
  /** pedir('Nome do novo mapa:', '') → Promise<string|null> (null = cancelou) */
  function pedir(mensagem, padrao, opc) {
    opc = opc || {}; css();
    return new Promise((resolve) => {
      const antes = document.activeElement;
      const f = document.createElement('div'); f.className = 'pt352-fundo';
      f.innerHTML = `<div class="pt352" role="dialog" aria-modal="true"><p class="msg">${esc(mensagem)}</p><input type="text" enterkeyhint="done" autocomplete="off" value="${esc(padrao || '')}" placeholder="${esc(opc.placeholder || '')}"><div class="bts"><button type="button" data-c="nao">Cancelar</button><button type="button" class="p" data-c="ok">OK</button></div></div>`;
      document.body.appendChild(f);
      const inp = f.querySelector('input');
      let feito = false;
      const fim = (v) => {
        if (feito) return; feito = true; recolherTeclado(inp);
        /* o foco não volta para um campo de texto (o teclado voltaria a abrir) */
        try { if (antes && antes.focus && !/^(INPUT|TEXTAREA)$/.test(antes.tagName) && !antes.isContentEditable) antes.focus({ preventScroll: true }); } catch (e) { /* ignora */ }
        setTimeout(() => { f.remove(); resolve(v); }, 30);
      };
      f.querySelector('[data-c="ok"]').addEventListener('click', () => fim(inp.value));
      f.querySelector('[data-c="nao"]').addEventListener('click', () => fim(null));
      f.addEventListener('mousedown', (e) => { if (e.target === f) fim(null); });
      inp.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); fim(inp.value); } else if (e.key === 'Escape') { e.preventDefault(); fim(null); } });
      setTimeout(() => { try { inp.focus(); inp.select(); } catch (e) { /* ignora */ } }, 30);
    });
  }
  window.PedirTexto352 = { pedir, recolherTeclado };
})();
