/* js/camadas-arrastar-rolar.js — [329ª] janela "🗂️ Camadas": botão que alterna o que o clicar-e-arrastar faz na lista.
 *
 * Pedido (verbatim): "Sobre a janela 'Camadas', deve ter um botão de toggle ao lado esquerdo do botão de fechar para alternar entre o clique e
 * o arraste servir para reposicionar as camadas ou para rolar para cima/baixo."
 *
 *   • ✋ "Arrastar reposiciona" (padrão, como sempre): arrastar uma linha/célula leva a camada (ou a pasta) para outro lugar.
 *   • ↕️ "Arrastar rola": arrastar em qualquer ponto da lista rola a lista para cima/baixo (como no celular); clicar continua selecionando,
 *     duplo clique continua abrindo as propriedades — só o arraste muda. Bom no celular e em listas longas.
 * A escolha fica guardada (DB, 'camadasArrastar329') e vale para a janela do 2D e a do Ver em 3D. JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const ST = { modo: 'reposicionar' };
  try { window.DB && DB.getSetting && DB.getSetting('camadasArrastar329', 'reposicionar').then((v) => { if (v === 'rolar' || v === 'reposicionar') ST.modo = v; }); } catch (e) { /* ignora */ }
  /* [348ª] "quando estiver no modo de 'reposicionar a camada' não deve rolar junto. [...] se não estiver próximo de uma das extremidades,
   * acaba rolando e não servindo para reposicionar." — no toque (e caneta) o navegador rolava a lista antes de o arraste começar. Em
   * "✋ Arrastar reposiciona" as linhas e células não aceitam a rolagem nativa (touch-action: none); a lista rola só pelas bordas, devagar. */
  const css = document.createElement('style');
  css.textContent = 'body.camadas-repos348 #map-layers-list .camadas-row, body.camadas-repos348 #map-layers-list .map-layer-sub, body.camadas-repos348 .v3d-camadas .camadas-row { touch-action: none; }';
  (document.head || document.documentElement).appendChild(css);
  setInterval(() => { if (document.body) document.body.classList.toggle('camadas-repos348', ST.modo !== 'rolar'); }, 500);
  const gravar = () => { try { window.DB && DB.setSetting && DB.setSetting('camadasArrastar329', ST.modo); } catch (e) { /* ignora */ } };
  const rolavel = (el) => { let p = el; while (p && p !== document.body) { const cs = getComputedStyle(p); if (/(auto|scroll)/.test(cs.overflowY) && p.scrollHeight > p.clientHeight + 1) return p; p = p.parentElement; } return (el && el.closest && el.closest('#map-layers-list, .map-layers-list')) || null; };

  /** arrastar para rolar: a lista acompanha o dedo/mouse; se mexeu mais de 6 px, o clique que viria depois é engolido */
  function rolarArrastando(dono, e, el) {
    const sc = rolavel(el); if (!sc) return;
    const y0 = e.clientY, s0 = sc.scrollTop; let mexeu = false;
    const mover = (ev) => { const dy = ev.clientY - y0; if (!mexeu && Math.abs(dy) < 6) return; mexeu = true; sc.scrollTop = s0 - dy; };
    const soltar = () => { window.removeEventListener('pointermove', mover, true); window.removeEventListener('pointerup', soltar, true); window.removeEventListener('pointercancel', soltar, true); if (mexeu) dono._camadasSuprimir = true; };
    window.addEventListener('pointermove', mover, true); window.addEventListener('pointerup', soltar, true); window.addEventListener('pointercancel', soltar, true);
  }
  function ganchar(obj) {
    if (!obj || typeof obj._camadasIniciarArraste !== 'function' || obj._camadasIniciarArraste._r329) return false;
    const orig = obj._camadasIniciarArraste;
    const novo = function (e, item, el, aoComecar) { if (ST.modo === 'rolar') return rolarArrastando(this, e, el); return orig.apply(this, arguments); };
    novo._r329 = true; obj._camadasIniciarArraste = novo; return true;
  }
  (function tentar(n) { const a = ganchar(window.MapView), b = ganchar(window.View3D); if ((!a || !b) && n < 40) setTimeout(() => tentar(n + 1), 500); })(0);

  /* o botão, à esquerda do ✕, em toda janela "Camadas" aberta (a janela é refeita a cada mudança: confere a cada 0,4 s) */
  const rotulo = () => (ST.modo === 'rolar' ? '↕️' : '✋');
  const dica = () => (ST.modo === 'rolar' ? 'Arrastar ROLA a lista (para cima/baixo). Clique para voltar a arrastar e reposicionar as camadas.' : 'Arrastar REPOSICIONA as camadas (padrão). Clique para o arraste rolar a lista para cima/baixo.');
  setInterval(() => {
    document.querySelectorAll('#map-layers-head, .map-panel-head').forEach((h) => {
      if (!h.isConnected || !/Camadas/.test(h.textContent || '')) return;
      const fechar = h.querySelector('.map-panel-close, #map-layers-close'); if (!fechar) return;
      let b = h.querySelector('.camadas-arrastar329');
      if (!b) {
        b = document.createElement('button'); b.type = 'button'; b.className = 'icon-btn sm camadas-arrastar329'; b.style.marginLeft = 'auto'; b.style.marginRight = '4px';
        b.addEventListener('pointerdown', (e) => e.stopPropagation());
        b.addEventListener('click', (e) => { e.stopPropagation(); ST.modo = ST.modo === 'rolar' ? 'reposicionar' : 'rolar'; gravar(); document.querySelectorAll('.camadas-arrastar329').forEach((x) => { x.textContent = rotulo(); x.title = dica(); x.classList.toggle('active', ST.modo === 'rolar'); }); try { Utils.toast(ST.modo === 'rolar' ? '↕️ Camadas: arrastar agora ROLA a lista.' : '✋ Camadas: arrastar agora REPOSICIONA as camadas.', { duration: 1800 }); } catch (er) { /* ignora */ } });
        h.insertBefore(b, fechar);
        if (getComputedStyle(fechar).marginLeft === 'auto' || fechar.style.marginLeft === 'auto') fechar.style.marginLeft = '0';
      }
      if (b.textContent !== rotulo()) b.textContent = rotulo(); if (b.title !== dica()) b.title = dica(); b.classList.toggle('active', ST.modo === 'rolar');
    });
  }, 400);
  /* [329ª] pendência da 328ª: "selo ✥ na linha da camada na janela Camadas" — a camada (ou a aba/pasta) com "✥ Mover tudo junto" ligado
     ganha o selo ✥ na própria linha da lista (como o cadeado da camada bloqueada); some quando a opção é desligada. */
  const mapaDe = (el) => { const pn = el.closest('.map2d-layers-panel, .map-panel, [id*="layers"]') || document; const M = window.MapView, V = window.View3D; const dono = (pn && pn._ctxHist) || null; return (dono && dono._map) || (V && V._container && V._container.contains(el) && V._map) || (M && M._map) || (V && V._map) || null; };
  setInterval(() => {
    document.querySelectorAll('.map-layer-row[data-id]').forEach((row) => {
      if (!row.isConnected) return; const m = mapaDe(row); if (!m) return;
      const did = row.dataset.id || '', grupo = did.indexOf('g:') === 0, id = grupo ? did.slice(2) : did;
      const alvo = grupo ? ((m.camadasNos || []).find((n) => n && n.id === id)) : ((m.layers || []).find((l) => l && l.id === id));
      const ligado = !!(alvo && alvo.moverJunto); let selo = row.querySelector(':scope > .selo-mtj329');
      if (ligado && !selo) { selo = document.createElement('span'); selo.className = 'selo-mtj329'; selo.textContent = '✥'; selo.title = '✥ Mover tudo junto ligado ' + (grupo ? 'nesta aba/pasta' : 'nesta camada') + ': arrastar no mapa (ou as setas) move tudo o que está nela junto'; selo.style.cssText = 'margin:0 4px;color:#fbbf24;font-weight:700;flex:0 0 auto'; const ref = row.querySelector(':scope > [data-act="vis"], :scope > .map-layer-vis') || null; row.insertBefore(selo, ref); }
      else if (!ligado && selo) selo.remove();
    });
  }, 450);
  /* [341ª] "Na janela Camadas, no modo de arrastar, o arraste deve ser exclusivo (sem rolar a lista); rolar sozinho só perto das bordas de
     cima e de baixo." — no toque (e em trackpads) o navegador também ROLAVA a lista com o mesmo gesto: o dedo arrastava a camada e a lista
     andava junto (ou o arraste era cancelado pelo pointercancel do rolar nativo); a roda do mouse também rolava no meio do arraste.
     Agora, no modo ✋ (reposicionar): as linhas e células têm touch-action: none (o gesto é só do arraste) e, enquanto uma camada está sendo
     arrastada, a roda/rolagem nativa da lista é bloqueada — só a rolagem automática das bordas (faixa de 18 px dentro da borda de cima/baixo,
     já existente) mexe na lista. No modo ↕️ continua tudo como antes. */
  const css341 = document.createElement('style'); css341.id = 'camadas-arraste341';
  css341.textContent = 'body:not(.camadas-rolar329) #map-layers-list .camadas-row, body:not(.camadas-rolar329) #map-layers-list .map-layer-sub, body:not(.camadas-rolar329) #map-layers-list .map-layer-row { touch-action: none; }'
    + ' body.camadas-arrastando341 #map-layers-list { overscroll-behavior: contain; }';
  (document.head || document.documentElement).appendChild(css341);
  setInterval(() => { document.body && document.body.classList.toggle('camadas-rolar329', ST.modo === 'rolar'); }, 400);
  const arrastando = () => !!document.querySelector('.camadas-fantasma');
  const bloquear = (e) => { if (ST.modo === 'rolar' || !arrastando()) return; const l = e.target && e.target.closest && e.target.closest('#map-layers-list, .map2d-layers-panel, #map-layers'); if (l || e.type === 'touchmove') { e.preventDefault(); } };
  window.addEventListener('wheel', bloquear, { capture: true, passive: false });
  window.addEventListener('touchmove', bloquear, { capture: true, passive: false });
  setInterval(() => { if (document.body) document.body.classList.toggle('camadas-arrastando341', arrastando()); }, 200);
  window.CamadasArrastar329 = ST;
})();
