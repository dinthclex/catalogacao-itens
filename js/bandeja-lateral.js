/* =====================================================================================================================
 * js/bandeja-lateral.js — [287ª rodada, 25/10/2026] BANDEJA LATERAL DIREITA DO MAPA 2D (botão expansível ◀).
 *
 * Pedido: "Na lateral direita, há um botão expansível. Ele deve ficar à frente dos demais botões. Caso tenha muitos ícones, verticalmente, a
 * rolagem vertical deve funcionar daquele jeito de que fica um efeito transparente esbranquiçado no lado em que se tem mais coisas naquele
 * sentido, não barra de rolagem. Ao redimensionar a tela, uma nova verificação de 'cabe na tela' deve ser feita. Devem ficar dentro da parte
 * visível da tela. E a bandeja que contém os botões deve ser sempre menor do que a área visível da tela, de modo que as extremidades da
 * bandeja fiquem visíveis."
 *   • À frente: o botão e a bandeja sobem de camada (acima das outras barras e botões flutuantes do mapa; abaixo das janelas/modais).
 *   • Rolagem sem barra: a barra some e, no lado em que ainda há botões escondidos, aparece um degradê esbranquiçado translúcido (em cima e/ou
 *     embaixo), que some quando se chega à ponta.
 *   • Cabe na tela: a cada redimensionamento (janela, painel, giro do celular) a bandeja e o botão são centralizados na parte VISÍVEL do mapa e a
 *     altura máxima da bandeja fica menor que essa parte (folga de 12 px em cima e embaixo) — as duas pontas da bandeja ficam sempre à vista.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const FOLGA = 12;
  const css = document.createElement('style');
  css.id = 'bandeja-lateral-287';
  css.textContent = [
    '.map2d-wrap > .map2d-drawer-toggle { z-index: 960 !important; }',
    '.map2d-wrap > .map2d-drawer { z-index: 955 !important; scrollbar-width: none; -ms-overflow-style: none; max-height: calc(100% - ' + (2 * FOLGA) + 'px); }',
    '.map2d-wrap > .map2d-drawer::-webkit-scrollbar { display: none; width: 0; height: 0; }',
    '.bl287-fade { position: absolute; pointer-events: none; z-index: 957; height: 30px; opacity: 0; transition: opacity .18s ease; border-radius: 10px 0 0 10px; }',
    '.bl287-fade.cima { background: linear-gradient(to bottom, rgba(255,255,255,.55), rgba(255,255,255,.18) 45%, rgba(255,255,255,0)); }',
    '.bl287-fade.baixo { background: linear-gradient(to top, rgba(255,255,255,.55), rgba(255,255,255,.18) 45%, rgba(255,255,255,0)); border-radius: 0 0 0 10px; }',
    '.bl287-fade.visivel { opacity: 1; }',
  ].join('\n');
  (document.head || document.documentElement).appendChild(css);

  let ultimo = null;
  function ajustar() {
    const wrap = document.querySelector('.map2d-wrap'); if (!wrap || wrap.offsetParent === null) return;
    const dr = wrap.querySelector(':scope > .map2d-drawer'), tg = wrap.querySelector(':scope > .map2d-drawer-toggle'); if (!dr || !tg) return;
    const wr = wrap.getBoundingClientRect(), vh = window.innerHeight || document.documentElement.clientHeight;
    /* parte visível do mapa (o contêiner pode passar da tela) */
    const top = Math.max(wr.top, 0), bot = Math.min(wr.bottom, vh), alt = Math.max(60, bot - top), meio = (top + bot) / 2 - wr.top;
    const chave = [Math.round(wr.top), Math.round(wr.height), vh].join(',');
    if (chave !== ultimo) {
      ultimo = chave;
      dr.style.maxHeight = Math.max(60, alt - 2 * FOLGA) + 'px';
      dr.style.top = meio + 'px'; tg.style.top = meio + 'px';
    }
    /* o botão acompanha a borda da bandeja aberta (a bandeja é mais larga que os 52 px previstos quando tem o campo do encaixe/subgrupos) */
    const aberta = dr.classList.contains('open'), wd = Math.round(dr.getBoundingClientRect().width);
    tg.style.right = aberta ? wd + 'px' : '';
    fades(wrap, dr);
  }
  function fades(wrap, dr) {
    let c = wrap.querySelector(':scope > .bl287-fade.cima'), b = wrap.querySelector(':scope > .bl287-fade.baixo');
    if (!c) { c = document.createElement('div'); c.className = 'bl287-fade cima'; wrap.appendChild(c); }
    if (!b) { b = document.createElement('div'); b.className = 'bl287-fade baixo'; wrap.appendChild(b); }
    const aberta = dr.classList.contains('open'), wr = wrap.getBoundingClientRect(), r = dr.getBoundingClientRect();
    const temCima = aberta && dr.scrollTop > 2, temBaixo = aberta && dr.scrollTop + dr.clientHeight < dr.scrollHeight - 2;
    [c, b].forEach((el) => { el.style.left = (r.left - wr.left) + 'px'; el.style.width = r.width + 'px'; });
    c.style.top = (r.top - wr.top) + 'px'; b.style.top = (r.bottom - wr.top - 30) + 'px';
    c.classList.toggle('visivel', temCima); b.classList.toggle('visivel', temBaixo);
  }
  /* liga a rolagem da bandeja (uma vez por bandeja) e reage a redimensionamentos */
  function ligar() {
    const dr = document.querySelector('.map2d-wrap > .map2d-drawer'); if (!dr || dr._bl287) return; dr._bl287 = true;
    dr.addEventListener('scroll', () => fades(dr.parentElement, dr), { passive: true });
    dr.addEventListener('transitionend', () => fades(dr.parentElement, dr));
    try { new ResizeObserver(() => { ultimo = null; ajustar(); }).observe(dr.parentElement); } catch (e) { /* ignora */ }
  }
  window.addEventListener('resize', () => { ultimo = null; ajustar(); });
  window.addEventListener('orientationchange', () => { ultimo = null; setTimeout(ajustar, 200); });
  document.addEventListener('click', (e) => { if (e.target && e.target.closest && e.target.closest('#map2d-drawer-toggle')) setTimeout(() => { ultimo = null; ajustar(); }, 30); }, true);
  setInterval(() => { ligar(); ajustar(); }, 700);   /* barato: só mede quando o mapa 2D está na tela */
  window.BandejaLateral287 = { ajustar };
})();
