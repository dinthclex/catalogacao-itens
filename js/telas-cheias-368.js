/* js/telas-cheias-368.js — [368ª, v1252] TELAS CHEIAS (Mapa › Fotos e as outras que cobrem a tela inteira): os botões ▴ / ▾ MOSTRAM o
 * cabeçalho e o rodapé do app por cima delas; no celular, o botão ⇕ (telas do app) sai de cima dos botões da tela (window.TelasCheias368)
 *
 * Pedidos (verbatim):
 *  • "O padrão do app é ficar em tela cheia nessa parte (em 'Mapa'->'Fotos'), ou seja, sem o cabeçalho e sem o rodapé. Entretanto, deve-se
 *    poder fazer com que apareçam, pressionando os botões 'Mostrar o cabeçalho do app' e 'Mostrar o rodapé do app'. Verifique, em outras
 *    telas do app, esse acontecimento (de não estar se podendo habilitar o cabeçalho nem o rodapé por conta de estar em tela cheia)"
 *  • "Em 'Mapa'->'Fotos', tendo já uma foto tirada, na versão de celular, o botão de troca de telas do app deve ficar em outro lugar, senão,
 *    acaba ficando em cima dos botões de Medida, 'Traço guia' etc."
 * Causa: essas telas são uma camada fixa que cobre a página inteira (z-index ~965) — o cabeçalho e o rodapé ficam POR BAIXO dela. Os botões
 * ▴/▾ só ligavam/desligavam o "ocultar" (js/shell-ocultar-361.js), que não muda nada por baixo da camada; por isso pareciam não funcionar.
 * O que faz: quando uma tela cheia está aberta (achada pelo tamanho: camada fixa, filha do <body>, cobrindo ≥ 95 % da janela), ▴/▾ passam a
 * dizer "Mostrar/Ocultar o cabeçalho/rodapé do app" e, ao mostrar, a barra aparece por cima e a tela cheia encolhe para caber entre elas
 * (nada fica escondido). A escolha vale para as telas cheias (localStorage 'tc368'; padrão: tela cheia, sem barras). O Ver em 3D e o
 * Interagir têm as suas próprias barras (js/ver3d-363.js, js/rodada-367-1.js) e ficam de fora.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  if (window.TelasCheias368) return;
  const LS = 'tc368';
  const ler = () => { try { return Object.assign({ cab: false, rod: false }, JSON.parse(localStorage.getItem(LS) || '{}')); } catch (e) { return { cab: false, rod: false }; } };
  let S = ler();
  const gravar = () => { try { localStorage.setItem(LS, JSON.stringify(S)); } catch (e) { /* ignora */ } };
  const css = document.createElement('style'); css.id = 'telas-cheias-368';
  css.textContent = 'body.tc368.tc368-cab #classic-shell > header.topbar{position:fixed!important;top:0!important;left:0!important;right:0!important;transform:none!important;visibility:visible!important;z-index:2147482300!important}'
    + 'body.tc368.tc368-rod #classic-shell > nav.bottomnav{position:fixed!important;bottom:0!important;left:0!important;right:0!important;transform:none!important;visibility:visible!important;z-index:2147482300!important}'
    + 'body.tc368.tc368-cel #sh361-btn{left:4px!important;right:auto!important;top:38%!important;bottom:auto!important;opacity:.6}';
  (document.head || document.documentElement).appendChild(css);
  const cabEl = () => document.querySelector('#classic-shell > header.topbar');
  const rodEl = () => document.querySelector('#classic-shell > nav.bottomnav');
  const em3D = () => !!document.querySelector('.camera-topbar #v3d-close') && [...document.querySelectorAll('.camera-topbar')].some((b) => b.offsetWidth > 0) || document.body.classList.contains('interagirTela-ativo');
  let atual = null;
  function achar() {
    if (!document.body.classList.contains('classic-mode-active') || em3D()) return null;
    const W = innerWidth, H = innerHeight;
    if (atual && atual.isConnected && atual.dataset.tc368) { const cs = getComputedStyle(atual); if (cs.display !== 'none' && cs.visibility !== 'hidden' && atual.offsetWidth >= W * 0.95) return atual; }   /* (a que já foi encolhida por aqui) */
    for (const el of document.body.children) {
      if (el.id === 'classic-shell' || /^(SCRIPT|STYLE|LINK|TEMPLATE)$/.test(el.tagName) || el.classList.contains('modal-backdrop') || el.classList.contains('toast-wrap') || el.id === 'sh361-btn' || el.classList.contains('ab363')) continue;
      const cs = getComputedStyle(el); if (cs.position !== 'fixed' || cs.display === 'none' || cs.visibility === 'hidden' || (+cs.zIndex || 0) < 100) continue;
      const r = el.getBoundingClientRect(); if (r.width >= W * 0.95 && r.height >= H * 0.95 && r.top <= 2 && r.left <= 2) return el;
    }
    return null;
  }
  function aplicar() {
    const o = achar(), B = document.body;
    if (atual && atual !== o && atual.dataset.tc368) { atual.style.top = atual.dataset.tc368t || ''; atual.style.bottom = atual.dataset.tc368b || ''; atual.style.height = atual.dataset.tc368h || ''; delete atual.dataset.tc368; }
    atual = o;
    const liga = (c, v) => { if (B.classList.contains(c) !== v) B.classList.toggle(c, v); };
    liga('tc368', !!o); liga('tc368-cab', !!o && S.cab); liga('tc368-rod', !!o && S.rod); liga('tc368-cel', !!o && innerWidth <= 820);
    if (!o) return;
    if (!o.dataset.tc368) { o.dataset.tc368 = '1'; o.dataset.tc368t = o.style.top; o.dataset.tc368b = o.style.bottom; o.dataset.tc368h = o.style.height; }
    const ch = S.cab && cabEl() ? Math.round(cabEl().getBoundingClientRect().height) : 0, rh = S.rod && rodEl() ? Math.round(rodEl().getBoundingClientRect().height) : 0;
    const t = ch ? ch + 'px' : (o.dataset.tc368t || ''), b = rh ? rh + 'px' : (o.dataset.tc368b || ''), h = ch || rh ? 'auto' : (o.dataset.tc368h || '');
    if (o.style.top !== t) o.style.top = t; if (o.style.bottom !== b) o.style.bottom = b; if (o.style.height !== h) { o.style.height = h; setTimeout(() => { try { dispatchEvent(new Event('resize')); } catch (e) { /* ignora */ } }, 30); }
    [['ab363-cab', 'cab', 'cabeçalho'], ['ab363-rod', 'rod', 'rodapé']].forEach(([id, k, nome]) => {
      const bt = document.getElementById(id); if (!bt) return; const vis = S[k];
      const tx = k === 'cab' ? (vis ? '▴' : '▾') : (vis ? '▾' : '▴'), ti = (vis ? 'Ocultar o ' : 'Mostrar o ') + nome + ' do app';
      if (bt.textContent !== tx) bt.textContent = tx; if (bt.title !== ti) bt.title = ti;
    });
  }
  /* ▴ / ▾ numa tela cheia: mostram/ocultam por cima dela (antes do clique normal, que só mexe no "ocultar" de fora) */
  document.addEventListener('click', (e) => {
    const bt = e.target && e.target.closest && e.target.closest('#ab363-cab, #ab363-rod'); if (!bt || !achar()) return;
    e.stopImmediatePropagation(); e.preventDefault();
    const k = bt.id === 'ab363-cab' ? 'cab' : 'rod'; S[k] = !S[k]; gravar();
    try { if (S[k] && window.Shell361 && Shell361.config()[k === 'cab' ? 'cabecalho' : 'rodape']) Shell361.definir({ [k === 'cab' ? 'cabecalho' : 'rodape']: false }); } catch (er) { /* ignora */ }
    aplicar();
  }, true);
  setInterval(() => { try { aplicar(); } catch (e) { /* ignora */ } }, 400);
  window.TelasCheias368 = { aplicar, achar, estado: () => Object.assign({}, S) };
})();
