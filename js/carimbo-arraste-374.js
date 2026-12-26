/* ============================================================================================================================================
 * js/carimbo-arraste-374.js — [374ª rodada, lote D] CARIMBO DOS COMANDOS ENQUANTO UM BOTÃO ESTÁ DESTACADO (window.CarimboArraste374)
 *
 * Pedido (verbatim): "Sobre a sistemática de clicar em um botão e manter por algum tempo até destacá-lo, certifique-se de que um botão sempre
 * possa voltar para a sua origem. Atualmente, qualquer botão que não tenha um grupo, acaba sendo destacado e poder ficar solto na tela. Deve
 * aparecer um carimbo na tela (além da notificação) informando os botões que se pode pressionar enquanto o botão estiver destacado. Um outro
 * botão de comando deve ser o 'O', que servirá para voltar para a origem. Essa origem é a origem de fábrica não a última posição em que estava.
 * Verifique como será possível fazer isso na versão de celular em que não tem um teclado para pressionar ao mesmo tempo em que se arrasta um
 * botão destacado."
 *
 * O que faz: enquanto um botão está destacado (js/segurar-arrastar.js — botões dos grupos; js/segurar-tudo-365.js — qualquer outro botão),
 * um carimbo fixo na tela lista os comandos:
 *   • Soltar — onde o botão vai (no lugar marcado do grupo, ou solto naquele ponto da tela);
 *   • Esc — cancela: o botão volta para onde estava antes de segurar;
 *   • O — volta para a ORIGEM DE FÁBRICA (esquece a posição/ordem personalizada daquele botão);
 *   • Ctrl+Z — depois de soltar, desfaz.
 * No celular (e também no PC, se preferir) o carimbo tem duas ÁREAS DE SOLTAR: "↩️ Origem de fábrica" e "✕ Cancelar" — basta arrastar o botão
 * até uma delas e soltar (um dedo só); tocar nelas com outro dedo também vale.
 * JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.CarimboArraste374) return;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toque = () => { try { return matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window && navigator.maxTouchPoints > 0; } catch (e) { return false; } };
  const st = document.createElement('style'); st.id = 'carimbo374-css';
  st.textContent = '.carimbo374{position:fixed;left:50%;top:58px;transform:translateX(-50%);z-index:2147483602;background:rgba(15,23,42,.94);color:#e2e8f0;border:1px solid #38bdf8;border-radius:12px;padding:8px 12px;font:12.5px/1.45 system-ui,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.5);max-width:min(620px,calc(100vw - 16px));pointer-events:auto;user-select:none;-webkit-user-select:none}'
    + '.carimbo374.baixo{top:auto;bottom:84px}.carimbo374 b.t{display:block;margin-bottom:4px;font-size:13px}'
    + '.carimbo374 .ks{display:flex;flex-wrap:wrap;gap:4px 12px}.carimbo374 kbd{display:inline-block;min-width:18px;text-align:center;padding:0 5px;border:1px solid #64748b;border-bottom-width:2px;border-radius:4px;background:#1e293b;font:600 11px ui-monospace,monospace;margin-right:4px}'
    + '.carimbo374 .zs{display:flex;gap:8px;margin-top:8px}.carimbo374 .z{flex:1;padding:8px 10px;border:2px dashed #475569;border-radius:10px;text-align:center;font-weight:600;cursor:pointer;transition:background .12s,border-color .12s,transform .12s;touch-action:none}'
    + '.carimbo374 .z.sob{border-color:#facc15;background:rgba(250,204,21,.16);transform:scale(1.04)}.carimbo374 .z small{display:block;font-weight:400;opacity:.75;font-size:11px}'
    + '.carimbo374 .dica{margin-top:6px;font-size:11.5px;opacity:.75}';
  (document.head || document.documentElement).appendChild(st);
  let el = null, acoes = null, sobAtual = null;
  /** mostra o carimbo. o = { nome, soltar: 'texto do que acontece ao soltar', origem(), cancelar() } */
  function mostrar(o) {
    acoes = o || {};
    if (!el) { el = document.createElement('div'); el.className = 'carimbo374'; el.setAttribute('role', 'status'); el.setAttribute('data-sem-segurar', ''); }
    const t = toque();
    el.classList.toggle('baixo', t);
    el.innerHTML = '<b class="t">✋ Movendo "' + esc(o.nome || 'botão') + '"</b>'
      + '<div class="ks"><span><kbd>Soltar</kbd>' + esc(o.soltar || 'põe o botão no lugar marcado') + '</span><span><kbd>Esc</kbd>cancela (volta para onde estava)</span><span><kbd>O</kbd>volta para a origem de fábrica</span><span><kbd>Ctrl+Z</kbd>depois de soltar, desfaz</span></div>'
      + '<div class="zs"><div class="z" data-z="origem">↩️ Origem de fábrica<small>solte o botão aqui (ou tecla O)</small></div><div class="z" data-z="cancelar">✕ Cancelar<small>solte aqui (ou Esc)</small></div></div>'
      + (t ? '<div class="dica">Sem teclado: arraste o botão até uma das áreas acima e solte — ou toque nela com outro dedo.</div>' : '');
    el.querySelectorAll('[data-z]').forEach((z) => z.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); acionar(z.dataset.z); }, true));
    if (!el.isConnected) document.body.appendChild(el);
    sobAtual = null;
  }
  function esconder() { if (el) el.remove(); acoes = null; sobAtual = null; }
  /** qual área está sob o ponto (x, y): 'origem' | 'cancelar' | null — também destaca a área */
  function sob(x, y, destacar) {
    if (!el || !el.isConnected) return null; let r = null;
    el.querySelectorAll('[data-z]').forEach((z) => { const q = z.getBoundingClientRect(); const d = x >= q.left - 6 && x <= q.right + 6 && y >= q.top - 6 && y <= q.bottom + 6; if (d) r = z.dataset.z; if (destacar !== false) z.classList.toggle('sob', d); });
    sobAtual = r; return r;
  }
  function acionar(z) { const a = acoes; if (!a) return; esconder(); try { if (z === 'origem' && a.origem) a.origem(); else if (z === 'cancelar' && a.cancelar) a.cancelar(); } catch (e) { /* ignora */ } }
  /** tecla O (sem modificadores e fora de campos de texto) */
  function ehTeclaO(e) { if (!e || e.ctrlKey || e.metaKey || e.altKey) return false; if (e.key !== 'o' && e.key !== 'O') return false; const t = e.target, tag = (t && t.tagName) || ''; return !(/INPUT|TEXTAREA|SELECT/.test(tag) || (t && t.isContentEditable)); }
  /* [375ª H] o carimbo não cobre as bandejas onde o botão pode cair (no Ver em 3D ele ficava em cima do meio do cabeçalho): procura, de cima para
     baixo, a primeira altura livre */
  function desviar() {
    if (!el || !el.isConnected) return; const R = [...document.querySelectorAll('.sa347-regiao')].map((x) => x.getBoundingClientRect()), h = el.offsetHeight, w = el.offsetWidth, x0 = (innerWidth - w) / 2;
    const livre = (t) => !R.some((r) => r.left < x0 + w + 8 && r.right > x0 - 8 && r.top < t + h + 10 && r.bottom > t - 10);
    for (let t = 58; t + h < innerHeight - 8; t += 14) if (livre(t)) { el.style.top = t + 'px'; el.style.bottom = 'auto'; return; }
  }
  window.CarimboArraste374 = { desviar, mostrar, esconder, sob, acionar, ehTeclaO, visivel: () => !!(el && el.isConnected), _sobAtual: () => sobAtual };
})();
