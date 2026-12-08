/* =====================================================================================================================
 * js/voltar-celular.js — [239ª rodada, 13/10/2026] BOTÃO "VOLTAR" DO CELULAR (window.VoltarCelular).
 *
 * Pedido: "Quando o app roda no celular (não no navegador em um PC), o botão de retorno do SO do dispositivo deve sempre retornar a uma tela
 * anterior do app (ou não tomar ação, em caso de não ter tela para retornar), não deve recarregar a página ou voltar no histórico de
 * pesquisa."
 *
 * COMO FUNCIONA (técnica usada por PWAs e WebViews: "armadilha" no histórico)
 *   • Só no celular/tablet (agente de usuário móvel, navigator.userAgentData.mobile, ou app instalado em tela cheia com toque).
 *   • Ao abrir, o app grava uma entrada de base e empilha uma entrada "guarda" no histórico (history.pushState). O botão/gesto de voltar
 *     do Android (ou o gesto de voltar do iOS) dispara `popstate` — a guarda é empilhada de novo na hora (a página nunca sai nem
 *     recarrega) e o app faz o "voltar" DELE, nesta ordem:
 *       1. fecha a janela/painel aberto mais à frente (diálogo, configurações, painel de propriedades, janela do 3D…);
 *       2. sai do "Ver em 3D" / dos Modelos 3D (volta à tela de onde veio);
 *       3. volta para a tela anterior da pilha de navegação do app (App._navStack — a mesma do botão "Fechar");
 *       4. sem nada para voltar: não faz nada (fica na tela atual) e avisa uma vez "Não há tela anterior".
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const VC = { ativo: false, voltas: 0, ultimaAcao: null };
  function ehCelular() {
    try { if (navigator.userAgentData && navigator.userAgentData.mobile) return true; } catch (e) { /* ignora */ }
    const ua = navigator.userAgent || '';
    if (/Android|iPhone|iPad|iPod|Mobile|Windows Phone|webOS|BlackBerry/i.test(ua)) return true;
    try { if (window.matchMedia('(display-mode: standalone)').matches && (navigator.maxTouchPoints || 0) > 0 && Math.min(screen.width, screen.height) < 900) return true; } catch (e) { /* ignora */ }
    return false;
  }
  const visivel = (el) => { if (!el || !el.isConnected) return false; const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return false; const r = el.getBoundingClientRect(); return r.width > 4 && r.height > 4; };
  const BOTAO_FECHAR = '.modal-close, .btn-close, [data-close], [data-fechar], .map-panel-close, .card-close, .hudV3d-x, .arranhaCompacto-x, [aria-label="Fechar"], [title="Fechar"], button[title^="Fechar"]';
  function botaoFechar(el) {
    let b = el.querySelector(BOTAO_FECHAR); if (b && visivel(b)) return b;
    b = [...el.querySelectorAll('button')].find((x) => /^\s*(✕|×|✖|X)\s*$/.test(x.textContent || '') && visivel(x)); return b || null;
  }
  /** 1) fecha o que está aberto mais à frente. Devolve true se fechou algo. */
  function fecharJanela() {
    const cands = [];
    document.querySelectorAll('.modal-backdrop, #settings-fullscreen-overlay, .civ-modal, .hudV3d-painel, .arranhaCompacto-elevador, [role="dialog"]').forEach((el) => { if (visivel(el)) cands.push(el); });
    try { const WM = window.WindowManager, w = WM && WM._topWindow; if (w && w.el && visivel(w.el)) cands.push(w.el); } catch (e) { /* ignora */ }
    if (!cands.length) return false;
    cands.sort((a, b) => (+getComputedStyle(b).zIndex || 0) - (+getComputedStyle(a).zIndex || 0));
    for (const el of cands) {
      const b = botaoFechar(el); if (b) { b.click(); VC.ultimaAcao = 'fechou janela'; return true; }
      if (el.classList.contains('modal-backdrop')) { el.click(); if (!el.isConnected || !visivel(el)) { VC.ultimaAcao = 'fechou janela'; return true; } }
    }
    const ev = new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true, cancelable: true }); document.dispatchEvent(ev);
    const ainda = cands.some((el) => visivel(el)); if (!ainda) { VC.ultimaAcao = 'fechou janela (Esc)'; return true; }
    return false;
  }
  async function voltarApp() {
    VC.voltas++;
    if (fecharJanela()) return;
    const A = window.App; if (!A) return;
    try {
      if (window.View3D && View3D._container && View3D._container.isConnected && typeof A.closeView3D === 'function') { await A.closeView3D(); VC.ultimaAcao = 'saiu do 3D'; return; }
      if (A.currentView === 'modelos3d' && typeof A.closeModelos3D === 'function') { await A.closeModelos3D(); VC.ultimaAcao = 'saiu dos modelos 3D'; return; }
      if (A._navStack && A._navStack.length) { await A.back(); VC.ultimaAcao = 'tela anterior'; return; }
    } catch (e) { console.warn('[Voltar] ', e); }
    VC.ultimaAcao = 'nada para voltar';
    if (!VC._avisou) { VC._avisou = true; try { window.Utils && Utils.toast && Utils.toast('Não há tela anterior para voltar.', { duration: 1800 }); } catch (e) { /* ignora */ } }
  }
  function armar() { try { history.pushState({ appHist: 'guarda', t: Date.now() }, '', location.href); } catch (e) { /* ignora */ } }
  function instalar(forcar) {
    if (VC.ativo || (!forcar && !ehCelular())) return VC.ativo;
    VC.ativo = true;
    try { history.replaceState(Object.assign({}, history.state || {}, { appHist: 'base' }), '', location.href); } catch (e) { /* ignora */ }
    armar();
    /* o Chrome pula, no botão voltar, entradas criadas sem gesto do usuário: a guarda é empilhada de novo no 1º toque/tecla */
    const comGesto = () => { if (VC._gesto) return; VC._gesto = true; armar(); ['pointerdown', 'touchstart', 'keydown'].forEach((t) => window.removeEventListener(t, comGesto, true)); };
    ['pointerdown', 'touchstart', 'keydown'].forEach((t) => window.addEventListener(t, comGesto, true));
    window.addEventListener('popstate', (e) => {
      /* saiu da guarda (voltar do SO): arma de novo e faz o voltar do app */
      armar(); voltarApp(); void e;
    });
    return true;
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => instalar()); else instalar();
  Object.assign(VC, { instalar, ehCelular, voltarApp, fecharJanela });
  window.VoltarCelular = VC;
})();
