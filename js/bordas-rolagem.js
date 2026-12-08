/* =====================================================================================================================
 * js/bordas-rolagem.js — [327ª rodada, 03/11/2026] DEGRADÊ NAS BORDAS DE QUALQUER LINHA/COLUNA DE BOTÕES QUE ROLA (cabeçalhos e menus).
 *
 * Pedido verbatim: "Na terceira linha do cabeçalho do 2D (onde estão as propriedades da ferramenta ou objeto selecionado) não tem o efeito
 * translúcido esbranquiçado nas laterais quando os botões ultrapassam a área visível. Verifique todos os cabeçalhos e menus, reduzindo a largura
 * da tela. [...] Estruture os menus horizontais e verticais para que ao adicionar botões, funcione genericamente."
 *
 *   • Genérico: não depende de cada barra ligar o efeito. A cada 0,5 s (e a cada rolagem/redimensionamento) procura elementos que ROLAM
 *     (overflow auto/scroll com conteúdo maior que a caixa) e que são barras de BOTÕES (ou foram marcados com data-bordas-rolagem / a classe
 *     .bordas-rolagem). Uma barra nova, ou botões novos numa barra que passou a sobrar, ganham o efeito sozinhos.
 *   • Efeito: faixas com degradê esbranquiçado translúcido (o mesmo tom das linhas 1 e 2 do cabeçalho do mapa) só no lado em que ainda há
 *     conteúdo escondido — esquerda/direita na horizontal, em cima/embaixo na vertical; somem ao chegar à ponta. `pointer-events:none`.
 *   • As faixas ficam no ancestral posicionado da barra (offsetParent), coladas às bordas visíveis dela; não mexem no fluxo (position:absolute).
 *   • Barras que já tinham efeito próprio ficam de fora: linhas 1–2 do cabeçalho do mapa (.topbar-mapa-row) e a bandeja lateral do 2D
 *     (.map2d-drawer, js/bandeja-lateral.js).
 *   • O clique e arraste para rolar (horizontal e vertical) é de js/arrastar-rolagem.js, que usa o mesmo critério (BordasRolagem327.ehBarra).
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (window.BordasRolagem327) return;
  const TAM = 26;
  const css = document.createElement('style');
  css.id = 'bordas-rolagem-327';
  css.textContent = [
    '.br327 { position: absolute; pointer-events: none; z-index: 6; opacity: 0; transition: opacity .15s ease; }',
    '.br327.e { background: linear-gradient(to right, rgba(220,232,255,.42), rgba(220,232,255,.14) 50%, rgba(220,232,255,0)); }',
    '.br327.d { background: linear-gradient(to left, rgba(220,232,255,.42), rgba(220,232,255,.14) 50%, rgba(220,232,255,0)); }',
    '.br327.c { background: linear-gradient(to bottom, rgba(220,232,255,.42), rgba(220,232,255,.14) 50%, rgba(220,232,255,0)); }',
    '.br327.b { background: linear-gradient(to top, rgba(220,232,255,.42), rgba(220,232,255,.14) 50%, rgba(220,232,255,0)); }',
    '.br327.v { opacity: 1; }',
  ].join('\n');
  (document.head || document.documentElement).appendChild(css);

  /* candidatos: nomes de classe típicos de barras/menus + marcação explícita. Filtrados depois por "rola" e "é barra de botões". */
  const CAND = [
    '[data-bordas-rolagem]', '.bordas-rolagem', '[role="toolbar"]', '[role="menu"]', '[role="tablist"]', 'nav',
    '[class*="toolbar"]', '[class*="toolctx"]', '[class*="tabs"]', '[class*="abas"]', '[class*="menu"]', '[class*="barra"]', '[class*="-row"]',
    '[class*="chips"]', '[class*="botoes"]', '[class*="head"]', '[class*="topbar"]', '[class*="strip"]', '[class*="ctrls"]', '[class*="controles"]',
    '[class*="sidebar"]', '[class*="bar "]', '[class$="bar"]',
  ].join(',');
  const FORA = '.topbar-mapa-row, .map2d-drawer, .br327, canvas, textarea, select, [data-sem-bordas-rolagem]';

  const rolaX = (n, cs) => n.scrollWidth > n.clientWidth + 2 && (cs.overflowX === 'auto' || cs.overflowX === 'scroll');
  const rolaY = (n, cs) => n.scrollHeight > n.clientHeight + 2 && (cs.overflowY === 'auto' || cs.overflowY === 'scroll');
  /** É uma barra/menu de botões? (marcada, ou com 2+ botões e pouco texto corrido — não listas de texto, documentos ou formulários longos) */
  function ehBarra(n) {
    if (!n || n.nodeType !== 1) return false;
    if (n.matches('[data-bordas-rolagem], .bordas-rolagem, .map2d-drawer, .topbar-mapa-row')) return true;
    if (n.closest('[data-sem-bordas-rolagem]')) return false;
    const bts = n.querySelectorAll('button, .icon-btn, [role="button"], [role="tab"], [role="menuitem"]').length;
    if (bts < 2) return false;
    if (n.querySelector('p, table, textarea, pre, li p')) return false;
    return true;
  }
  /** elemento que rola (na direção 'x' ou 'y', ou qualquer uma) e é barra de botões — a partir de um alvo de clique */
  function barraRolavel(el, dir) {
    for (let n = el; n && n !== document.body && n.nodeType === 1; n = n.parentElement) {
      const cs = getComputedStyle(n);
      const x = rolaX(n, cs), y = rolaY(n, cs);
      if ((dir === 'x' && x) || (dir === 'y' && y) || (!dir && (x || y))) return ehBarra(n) ? n : null;
    }
    return null;
  }

  const vivos = new Map();   // barra → {e,d,c,b}
  function faixas(n) {
    let f = vivos.get(n);
    const casa = n.offsetParent || n.parentElement;
    if (!f || !f.e.isConnected || f.e.parentElement !== casa) {
      if (f) Object.values(f).forEach((x) => x.remove());
      f = {}; ['e', 'd', 'c', 'b'].forEach((k) => { const x = document.createElement('div'); x.className = 'br327 ' + k; x.setAttribute('aria-hidden', 'true'); casa.appendChild(x); f[k] = x; });
      vivos.set(n, f);
    }
    return f;
  }
  function atualizar(n) {
    if (!n.isConnected || n.offsetParent === null && getComputedStyle(n).position !== 'fixed') { limpar(n); return; }
    const cs = getComputedStyle(n), x = rolaX(n, cs), y = rolaY(n, cs);
    if (!x && !y) { limpar(n); return; }
    const f = faixas(n), casa = f.e.parentElement; if (!casa) return;
    const r = n.getBoundingClientRect(), cr = casa.getBoundingClientRect();
    const ox = r.left - cr.left + casa.scrollLeft - (casa.clientLeft || 0), oy = r.top - cr.top + casa.scrollTop - (casa.clientTop || 0);
    const z = (parseInt(cs.zIndex, 10) || 0) + 6;
    const pos = (el, l, t, w, h) => { el.style.left = l + 'px'; el.style.top = t + 'px'; el.style.width = w + 'px'; el.style.height = h + 'px'; el.style.zIndex = z; };
    pos(f.e, ox, oy, TAM, r.height); pos(f.d, ox + r.width - TAM, oy, TAM, r.height);
    pos(f.c, ox, oy, r.width, TAM); pos(f.b, ox, oy + r.height - TAM, r.width, TAM);
    f.e.classList.toggle('v', x && n.scrollLeft > 1);
    f.d.classList.toggle('v', x && n.scrollLeft < n.scrollWidth - n.clientWidth - 1);
    f.c.classList.toggle('v', y && n.scrollTop > 1);
    f.b.classList.toggle('v', y && n.scrollTop < n.scrollHeight - n.clientHeight - 1);
  }
  function limpar(n) { const f = vivos.get(n); if (f) { Object.values(f).forEach((x) => x.remove()); vivos.delete(n); } }

  function varrer() {
    if (document.hidden) return;
    try {
      vivos.forEach((_, n) => { if (!n.isConnected) limpar(n); });
      document.querySelectorAll(CAND).forEach((n) => {
        if (!(n.scrollWidth > n.clientWidth + 2 || n.scrollHeight > n.clientHeight + 2)) { if (vivos.has(n)) limpar(n); return; }   // barato primeiro
        if (n.matches(FORA)) return;
        const cs = getComputedStyle(n);
        if (!rolaX(n, cs) && !rolaY(n, cs)) { if (vivos.has(n)) limpar(n); return; }
        if (!ehBarra(n)) { if (vivos.has(n)) limpar(n); return; }
        atualizar(n);
      });
    } catch (e) { /* ignora */ }
  }
  document.addEventListener('scroll', (e) => { const n = e.target; if (n && vivos.has(n)) atualizar(n); }, true);
  window.addEventListener('resize', () => setTimeout(varrer, 60));
  setInterval(varrer, 500);
  setTimeout(varrer, 800);
  window.BordasRolagem327 = { varrer, ehBarra, barraRolavel, atualizar };
})();
