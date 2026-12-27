/* js/remendo-380.js — [380ª rodada, A8] ATUALIZAR SÓ O QUE MUDOU NUMA JANELA (window.Remendo380)
 *
 * Pedido (verbatim): "Sobre a janela 'Monitor do IndexedDB' […], verifique se está tudo funcionando como deveria e que, ao rolar a página em suas partes, não fica voltando para o
 * início, por conta de atualizar a janela toda em vez de apenas as informações contidas em seus campos. Verifique em cada uma das abas dessa janela."
 *
 * CAUSA. A cada atualização a aba inteira era apagada e escrita de novo (innerHTML). A rolagem era guardada e devolvida, mas a lista de pontos de restauração voltava por um instante
 * a "Carregando…", com uma linha só: a posição não cabia mais e ia para o início. Arrastar a barra de rolagem, selecionar um texto ou abrir uma lista também era interrompido.
 *
 * O QUE FAZ. aplicar(elemento, html) compara o que está na tela com o que deveria estar e troca só os textos e os atributos diferentes; linhas entram e saem sem tocar nas outras.
 * Os elementos continuam os mesmos, então rolagem, foco, seleção e botões não se perdem. Linhas com data-k (ou id) são reconhecidas mesmo quando mudam de ordem.
 * JavaScript global puro; funciona em file:///. */
(function () {
  'use strict';
  if (window.Remendo380) return;
  const N = { textos: 0, atributos: 0, entraram: 0, sairam: 0 };
  const chave = (n) => (n.nodeType === 1 ? n.getAttribute('data-k') || n.id || '' : '');
  const mesma = (a, b) => a.nodeType === b.nodeType && a.nodeName === b.nodeName && chave(a) === chave(b);
  function atributos(a, b) {
    for (const t of [...b.attributes]) if (a.getAttribute(t.name) !== t.value) { a.setAttribute(t.name, t.value); N.atributos++; }
    for (const t of [...a.attributes]) if (!b.hasAttribute(t.name) && !(a.nodeName === 'DETAILS' && t.name === 'open')) { a.removeAttribute(t.name); N.atributos++; }   /* o que a pessoa abriu continua aberto */
    if ((a.nodeName === 'INPUT' || a.nodeName === 'SELECT' || a.nodeName === 'TEXTAREA') && document.activeElement !== a) { if (a.type === 'checkbox' || a.type === 'radio') { if (a.checked !== b.checked) a.checked = b.checked; } else if (b.hasAttribute('value') && a.value !== b.value) a.value = b.value; }
  }
  function filhos(a, b) {
    const novos = [...b.childNodes], porChave = new Map(); for (const n of a.childNodes) { const k = chave(n); if (k) porChave.set(k, n); } let at = a.firstChild;
    for (const n of novos) {
      const k = chave(n), q = k && porChave.get(k); if (q && q !== at && q.nodeName === n.nodeName) { a.insertBefore(q, at); at = q; }
      if (at && mesma(at, n)) { const prox = at.nextSibling; igualar(at, n); at = prox; } else { a.insertBefore(n, at); N.entraram++; }
    }
    while (at) { const prox = at.nextSibling; a.removeChild(at); N.sairam++; at = prox; }
  }
  function igualar(a, b) { if (a.nodeType === 3 || a.nodeType === 8) { if (a.nodeValue !== b.nodeValue) { a.nodeValue = b.nodeValue; N.textos++; } return; } if (a.nodeType !== 1) return; atributos(a, b); filhos(a, b); }
  /** deixa o conteúdo de el igual a html, mexendo só no que mudou */
  function aplicar(el, html) { const m = el.cloneNode(false); m.removeAttribute('id'); m.innerHTML = html; filhos(el, m); return el; }
  /** texto simples: só escreve se for outro */
  function texto(el, t) { if (el && el.textContent !== t) el.textContent = t; }
  /** copia um texto e responde no próprio botão; quando o navegador recusa a área de transferência, usa a seleção de um campo escondido */
  function copiar(t, bt) {
    const diz = (ok) => { if (!bt || !bt.isConnected || bt.dataset.copiou) return; const a = bt.textContent; bt.dataset.copiou = '1'; bt.textContent = ok ? '✓ Copiado' : 'Não deu para copiar'; setTimeout(() => { bt.textContent = a; delete bt.dataset.copiou; }, 1500); };
    const outra = () => { let ok = false; const c = document.createElement('textarea'); c.value = t; c.style.cssText = 'position:fixed;left:-999px;top:0'; document.body.appendChild(c); c.select(); try { ok = document.execCommand('copy'); } catch (e) { ok = false; } c.remove(); diz(ok); return ok; };
    try { if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(t).then(() => { diz(true); return true; }, outra); } catch (e) { /* cai na outra */ } return Promise.resolve(outra());
  }
  window.Remendo380 = { aplicar, texto, copiar, numeros: N };
})();
