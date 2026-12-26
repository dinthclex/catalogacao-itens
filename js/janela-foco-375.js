/* ============================================================================================================================================
 * js/janela-foco-375.js — [375ª rodada, lote B] JANELA EM USO ACIMA DOS BOTÕES FLUTUANTES (window.JanelaFoco375)
 *
 * Pedido (verbatim): "Quando uma janela ter o foco, deve ficar acima de tudo, inclusive ds botões da pílula do gravador de passos e do botão de
 * telas do app (ambos ativados nas 'configurações do app')."
 *
 * Causa: a pílula do gravador (#step-rec) nasce com z-index 2 147 483 000 e o botão ⇕ Telas do app (#sh361-btn) com um valor próprio também alto;
 * as janelas do app usam valores bem menores (950 a 100 050) — a pílula ficava por cima dos botões da janela.
 * O que faz: quando uma janela à vista passa por cima do lugar da pílula ou do ⇕, eles descem para logo abaixo dela; quando ela fecha ou sai de
 * cima, voltam ao lugar de sempre. Fora da janela continuam clicáveis (dá para parar a gravação com uma janela aberta). As telas inteiras do
 * app (Organizar, Fotos…) não contam como janela: nelas o ⇕ é o caminho de saída.
 * JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.JanelaFoco375) return;
  const IDS = ['step-rec', 'sh361-btn'], NAO = /^(step-rec|sh361-btn|perf-hud|classic-shell|toast-host|fl362-capa)$/, BASE = new Map();
  const toca = (a, b) => a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1;
  /** retângulo do conteúdo da janela (num fundo escurecido de tela cheia, o da folha de dentro); null = não é janela */
  function caixa(el) {
    const W = innerWidth, H = innerHeight; let r = el.getBoundingClientRect(), alvo = el;
    for (let i = 0; i < 2 && r.width >= W * 0.95 && r.height >= H * 0.9; i++) { const f = [...alvo.children].find((c) => { const q = c.getBoundingClientRect(); return q.width > 180 && q.height > 80; }); if (!f) return null; alvo = f; r = f.getBoundingClientRect(); }
    return r.width >= 180 && r.height >= 80 && !(r.width >= W * 0.95 && r.height >= H * 0.95) ? r : null;
  }
  function janelas() {
    const L = [];
    for (const el of document.body.children) {
      if (/^(SCRIPT|STYLE|LINK|TEMPLATE|CANVAS)$/.test(el.tagName) || NAO.test(el.id) || el.classList.contains('v3d-trena3d-label') || el.classList.contains('rotulo3d') || el.classList.contains('toast-wrap')) continue;
      const cs = getComputedStyle(el); if ((cs.position !== 'fixed' && cs.position !== 'absolute') || cs.display === 'none' || cs.visibility === 'hidden' || cs.pointerEvents === 'none' || +cs.opacity === 0) continue;
      const z = parseInt(cs.zIndex, 10); if (!(z >= 100)) continue; const r = caixa(el); if (r) L.push({ el, z, r });
    }
    return L;
  }
  function ajustar() {
    if (!document.body) return; const ps = IDS.map((id) => document.getElementById(id)).filter((p) => p && p.offsetWidth); if (!ps.length) return; const J = janelas();
    ps.forEach((p) => {
      if (!BASE.has(p)) BASE.set(p, p.style.zIndex || ''); const rp = p.getBoundingClientRect(), sob = J.filter((j) => toca(rp, j.r)); let z = BASE.get(p);
      if (sob.length) { p.style.zIndex = z; const n = parseInt(getComputedStyle(p).zIndex, 10) || 0, m = Math.min(...sob.map((j) => j.z)); if (n >= m) z = String(m - 1); }
      /* [375ª D] "Ao abrir a janela 'configurações 3D', os botões do canto inferior esquerdo devem continuar aparecendo e ficar do mesmo jeito que os
         botões do cabeçalho (escurecidos apenas)" — o fundo escurecido fica abaixo deles, então o escurecido é aplicado neles; continuam clicáveis. */
      { const esc = J.some((j) => j.el.classList.contains('modal-backdrop') && j.el.offsetWidth >= innerWidth * 0.95 && /rgba?\(/.test(getComputedStyle(j.el).backgroundColor) && !/, 0\)$/.test(getComputedStyle(j.el).backgroundColor)), f = esc ? 'brightness(.5)' : ''; if (p.style.filter !== f) p.style.filter = f; }
      if (p.style.zIndex !== z) p.style.zIndex = z; p.toggleAttribute('data-sem-topo', true);   /* não disputa o topo em js/ajustes-351.js */
    });
  }
  const logo = () => setTimeout(() => { try { ajustar(); } catch (e) { /* ignora */ } }, 60);
  ['pointerup', 'focusin', 'keyup'].forEach((ev) => document.addEventListener(ev, logo, true));
  const obs = new MutationObserver((ms) => { if (ms.some((m) => [...m.addedNodes].concat([...m.removedNodes]).some((n) => n.nodeType === 1 && n.tagName === 'DIV'))) logo(); });
  const ini = () => obs.observe(document.body, { childList: true }); if (document.body) ini(); else document.addEventListener('DOMContentLoaded', ini);
  setInterval(() => { if (!document.hidden) logo(); }, 900);
  window.JanelaFoco375 = { ajustar, janelas };
})();
