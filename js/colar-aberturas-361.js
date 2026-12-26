/* js/colar-aberturas-361.js — [361ª, lote B] "COLAR COM PORTAS E JANELAS" E O "COLAR NO LUGAR" COMO PADRÃO (window.ColarAberturas361)
 *
 * Pedidos (verbatim):
 *  • "Certifique-se de que é possível copiar uma parede com as portas e janela unidas à ela. Um segundo jeito de copiar. No colar, deve ter o
 *    'colar' normal (no caso do exemplo da parede será apenas a parede) e o outro 'colar', que possibilita colar a parede e as portas e janelas
 *    unidas à ela, por exemplo. Faça um atalho para esse outro colar também."
 *  • "Ao colar um objeto, se alguma parte dele ainda está visível, deve colar no mesmo exato lugar em que foi copiado. Se ainda não tem opção, nas
 *    'configurações 2D', para isso, implemente-a. Ajuste as configurações padrão para que a ação seja conforme a narrada."
 *
 * Como funciona:
 *  • Copiar (Ctrl+C, 📋, ou no 3D) uma parede leva junto, marcadas à parte, as portas e janelas PRESAS a ela (js/mapview.js
 *    _clipboardCutOrCopy e js/edicao-3d-selecao.js copiar). O aviso diz quantas foram.
 *  • Ctrl+V / 📋 Colar: só a parede (o colar normal). Ctrl+Shift+V / botão 📋🚪 ao lado do Colar (2D) ou 📥🚪 na barra do 3D: a parede e as
 *    portas/janelas, PRESAS à parede nova, no mesmo ponto ao longo dela. Se a porta/janela foi selecionada junto com a parede, ela vai presa
 *    à parede nova também no colar normal. Recortar a parede leva as aberturas (colar o recorte as traz de volta).
 *  • Onde colar: a opção já existia (Configurações 2D › 🌐 Geral › 📋 Onde colar, desde a 354ª) e o padrão é "na mesma posição se algo estiver
 *    à vista; senão, na vista atual". Quem ficou com uma escolha antiga ("o eixo acompanha a câmera", da 255ª — ela ligava sozinha quando a
 *    opção antiga "Colar na mesma posição" tinha sido desmarcada) volta UMA vez ao padrão; dá para escolher de novo depois.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const MV = () => window.MapView;
  const toast = (m, t, d) => { try { Utils.toast(m, { type: t || 'ok', duration: d || 3200 }); } catch (e) { /* ignora */ } };
  const temAnexos = () => { const M = MV(); return !!(M && M._clipboard && M._clipboard.some((e) => e.anexo361)); };
  function colarComAberturas() { const M = MV(); if (!M || !M._clipboard || !M._clipboard.length) { toast('📋 Nada copiado ainda.', 'warn'); return; } return M._clipboardPaste({ comAberturas: true }); }

  /* botão 📋🚪 ao lado do 📋 Colar do cabeçalho da grade */
  function botao() {
    const p = document.querySelector('#tbm-paste'); if (!p) return;
    let b = p.parentElement.querySelector('.ca361-btn');
    if (!b) {
      b = document.createElement('button'); b.type = 'button'; b.className = (p.className || 'icon-btn').replace(/\bct360-btn\b/, '') + ' ca361-btn'; b.textContent = '📋🚪';
      b.title = 'Colar com as portas e janelas presas às paredes copiadas (Ctrl+Shift+V). O 📋 Colar normal (Ctrl+V) cola só a parede.';
      b.addEventListener('click', (e) => { e.stopPropagation(); colarComAberturas(); });
      p.insertAdjacentElement('afterend', b);
    }
    const ok = temAnexos(); if (b.disabled !== !ok) b.disabled = !ok; const op = ok ? '' : '0.45'; if (b.style.opacity !== op) b.style.opacity = op;   /* [370ª] só escreve quando muda (cada escrita recalculava o estilo da página) */
  }
  setInterval(botao, 600);

  /* "Onde colar" de volta ao padrão, uma vez */
  (function migrar(n) {
    const C = window.MapConfig, c = C && C._cache; if (!c) { if (n < 120) setTimeout(() => migrar(n + 1), 500); return; }
    if (c.colarModo361) return;
    const modo = c.colarModo354 || (c.colarMesmaPosicao === false ? 'camera' : 'inteligente');
    try { C.set({ colarModo361: true, colarModo354: 'inteligente', colarMesmaPosicao: true }); } catch (e) { return; }
    if (modo !== 'inteligente') toast('📋 "Onde colar" voltou ao padrão: no mesmo lugar de onde copiou quando algo dele está à vista; senão, na vista atual (Configurações 2D › 🌐 Geral).', 'info', 6000);
  })(0);

  window.ColarAberturas361 = { colarComAberturas, temAnexos };
})();
