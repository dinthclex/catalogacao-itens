/* ============================================================================================================================================
 * js/aparelho-374.js — [374ª rodada, lote D] PC × CELULAR AO VIVO (troca pelo modo de aparelho do F12 ou girar/encaixar a tela) (window.Aparelho374)
 *
 * Pedido (verbatim): "Na versão de PC, na janela F12 do navegador, coloquei para simular como se estivesse em um celular. Depois, voltei para a
 * representação de PC. Quando voltou, o botão 'Ocultar o cabeçalho do app', ficou deslocado na tela. Além do botão 'I' (que serve para servir
 * como o F8 do PC) continuar aparecendo. Essa sistemática de mudança de tela, usando o recurso do navegador, deve ser aprimorada para que o app
 * fique com a representação adequada: PC ou dispositivo móvel. Testei no navegador Google Chrome. Ao colocar para a representação de
 * dispositivo móvel (na janela do F12 do navegador), os botões de controle de mover o personagem não apareceram."
 *
 * Causas (reproduzidas com a emulação de aparelho do Chrome, a mesma do F12):
 *   1. Os botões do celular no Ver em 3D (ℹ️ = F8 e 🧰 do rodapé, js/celular-348.js) só eram tirados quando o 3D fechava: voltando para o PC
 *      com o 3D aberto, ficavam na tela.
 *   2. O joystick, "Pular" e "Correr" (view3d.js _bindMobileControls) só eram ligados ao ABRIR o 3D e só se 'ontouchstart' existisse — a
 *      emulação de toque do Chrome liga "(pointer: coarse)", mas não cria 'ontouchstart' na página já aberta: os controles não apareciam.
 *   3. Cada módulo decidia "é celular?" do seu jeito (agente do navegador, toque, largura), uma vez só.
 * O que faz: UMA regra para o app — toque = "(pointer: coarse)" (ou toque de verdade) — observada ao vivo (mudança das media queries e do
 * tamanho da janela). Ao mudar: classes no <body> (ap374-toque / ap374-pc), evento 'aparelho374' para os módulos, os controles do 3D são
 * ligados na hora (uma vez) e mostrados/escondidos, e os botões só de celular saem quando volta para o PC.
 * JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.Aparelho374) return;
  const mq = (q) => { try { return matchMedia(q); } catch (e) { return null; } };
  const MQ_TOQUE = mq('(pointer: coarse)'), MQ_HOVER = mq('(hover: none)');
  const toque = () => !!((MQ_TOQUE && MQ_TOQUE.matches) || (MQ_HOVER && MQ_HOVER.matches && navigator.maxTouchPoints > 0));
  const celular = () => toque() && innerWidth <= 820;
  let ult = null;
  function aplicar(forcar) {
    const t = toque(), c = celular(), k = t + ':' + c;
    const b = document.body; if (!b) return;
    if (b.classList.contains('ap374-toque') !== t) b.classList.toggle('ap374-toque', t);
    if (b.classList.contains('ap374-pc') !== !t) b.classList.toggle('ap374-pc', !t);
    if (b.classList.contains('ap374-celular') !== c) b.classList.toggle('ap374-celular', c);
    controles3D(t);
    if (k === ult && !forcar) return; const antes = ult; ult = k;
    if (antes !== null) {
      /* voltou para o PC: o que é só de celular sai (o módulo do celular recoloca se voltar a ser celular) */
      if (!c) { document.querySelectorAll('.cel348-bt').forEach((x) => x.remove()); document.body.classList.remove('cel348-3d', 'tc368-cel'); const hb = document.querySelector('#v3d-hotbar.cel348-aberta'); if (hb) hb.classList.remove('cel348-aberta'); }
      try { window.dispatchEvent(new CustomEvent('aparelho374', { detail: { toque: t, celular: c } })); } catch (e) { /* ignora */ }
      try { if (window.Utils && Utils.toast) Utils.toast(t ? '📱 Modo celular (toque): controles de toque ligados.' : '🖥️ Modo PC: mouse e teclado.', { type: 'info', duration: 2200 }); } catch (e) { /* ignora */ }
    }
  }
  /* joystick, Pular e Correr do Ver em 3D */
  function controles3D(t) {
    const V = window.View3D, c = V && V._container; if (!c || !c.isConnected) return;
    const els = ['#v3d-joystick', '#v3d-jumpbtn', '#v3d-runbtn'].map((s) => c.querySelector(s)).filter(Boolean); if (!els.length) return;
    if (t) {
      if (!c._mob374 && V._bindMobileControls) {
        /* liga uma vez (o original só liga com 'ontouchstart'; a emulação do Chrome não o cria) */
        const tinha = 'ontouchstart' in window; let pos = false;
        try { if (!tinha) { Object.defineProperty(window, 'ontouchstart', { configurable: true, writable: true, value: null }); pos = true; } V._bindMobileControls(c); } catch (e) { /* ignora */ }
        if (pos) { try { delete window.ontouchstart; } catch (e) { /* ignora */ } }
        c._mob374 = true;
      }
      els.forEach((e) => { if (e.classList.contains('hidden')) e.classList.remove('hidden'); });
    } else els.forEach((e) => { if (!e.classList.contains('hidden')) e.classList.add('hidden'); });
  }
  /* o 3D aberto direto no toque já liga os controles: marca para não ligar de novo */
  (function gancho(n) {
    const V = window.View3D; if (!V || !V._bindMobileControls) { if (n < 300) setTimeout(() => gancho(n + 1), 300); return; }
    if (V._bindMobileControls._ap374) return; const f0 = V._bindMobileControls;
    V._bindMobileControls = function (container) { if (container && container._mob374) return; const r = f0.apply(this, arguments); if (container && 'ontouchstart' in window) container._mob374 = true; return r; };
    V._bindMobileControls._ap374 = true;
  })(0);
  [MQ_TOQUE, MQ_HOVER].forEach((m) => { try { m && m.addEventListener('change', () => aplicar()); } catch (e) { /* ignora */ } });
  window.addEventListener('resize', () => { clearTimeout(aplicar._t); aplicar._t = setTimeout(() => aplicar(), 120); });
  setInterval(() => aplicar(), 1500);   /* rede de segurança (o 3D abriu e fechou, etc.) */
  aplicar();
  window.Aparelho374 = { toque, celular, aplicar };
})();
