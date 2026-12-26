/* js/ao-abrir-painel.js — [332ª] window.AoPainel332(fn): roda fn NA HORA em que uma janela de propriedades (.map2d-props-panel) aparece.
 *
 * Pedido (verbatim): "Ao acessar a janela de propriedades do objeto Parede, os botões bem no topo acabam surgindo depois. Faça com que
 * surjam ao mesmo tempo."
 * Os acréscimos das janelas de propriedades (📋 Copiar, 🚩 Não verificado, faces A/B, ⇄ trocar faces / outras faces, 🚪 Marco e folha)
 * eram feitos por uma checagem periódica (0,4–0,5 s): a janela abria e eles entravam um instante depois. Agora um MutationObserver chama
 * os mesmos acréscimos no mesmo quadro em que a janela (ou o conteúdo dela) é posto na página — antes de o navegador pintar; a checagem
 * periódica continua como rede de segurança. JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const fns = []; let agendado = false;
  /* [362ª] TRAVA CONTRA LAÇO — pedido: "Ao deixar sem nada ou definir o valor 0 (pressionando ENTER) no campo 'Altura no fim, ponta 2 (m)', o app
     trava." Os acréscimos das janelas mexem na própria janela; se um deles refaz a seção a cada vez que outro mexe (assinaturas que mudam a
     cada volta), o observador chama de novo, sem fim, dentro da MESMA tarefa (microtarefas) — a página congela sem desenhar nada. Agora: mais
     de 80 voltas em 1 s param os acréscimos por 1 s, avisam no console e no gravador de passos (qual acréscimo mexeu mais) e seguem. */
  let jan = { t0: 0, n: 0, pausaAte: 0, culpados: new Map() };
  const rodar = () => {
    agendado = false; const t = performance.now();
    if (t < jan.pausaAte) return;
    if (t - jan.t0 > 1000) { jan.t0 = t; jan.n = 0; jan.culpados.clear(); }
    if (++jan.n > 80) {
      jan.pausaAte = t + 1000; const top = [...jan.culpados.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => k + '×' + v);
      console.warn('[AoPainel332] laço de remontagem das janelas interrompido', top);
      try { if (window.StepRecorder && StepRecorder.diag) StepRecorder.diag('laco-paineis', { voltas: jan.n, emMs: Math.round(t - jan.t0), quemMexeu: top, painel: (document.querySelector('.map2d-props-panel') || {}).dataset ? (document.querySelector('.map2d-props-panel').dataset.panelType + ':' + String(document.querySelector('.map2d-props-panel').dataset.entityId || '').slice(0, 30)) : '' }); } catch (e) { /* ignora */ }
      return;
    }
    fns.forEach((f, i) => { let mexeu = 0; const mo = jan.n > 20 ? new MutationObserver((l) => { mexeu += l.length; }) : null; if (mo) mo.observe(document.body, { childList: true, subtree: true }); try { f(); } catch (e) { /* ignora */ } if (mo) { mo.takeRecords().forEach(() => { mexeu++; }); mo.disconnect(); if (mexeu) { const k = (f.name || 'fn') + '#' + i; jan.culpados.set(k, (jan.culpados.get(k) || 0) + mexeu); } } });
  };
  const toca = (n) => n && n.nodeType === 1 && (n.classList.contains('map2d-props-panel') || (n.querySelector && n.querySelector('.map2d-props-panel')) || (n.closest && n.closest('.map2d-props-panel')));
  function ligar() {
    if (!document.body) { document.addEventListener('DOMContentLoaded', ligar); return; }
    new MutationObserver((lista) => {
      if (agendado) return;
      for (const m of lista) { for (const n of m.addedNodes) { if (toca(n)) { agendado = true; queueMicrotask(rodar); return; } } }
    }).observe(document.body, { childList: true, subtree: true });
  }
  ligar();
  window.AoPainel332 = (f) => { if (typeof f === 'function') fns.push(f); };
})();
