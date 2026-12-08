/* ============================================================================================================================================
 * js/segurar-arrastar.js — [347ª rodada] SEGURAR UM BOTÃO E ARRASTÁ-LO COMO CARTÃO ENTRE O CABEÇALHO DO 3D E AS FERRAMENTAS (window.SegurarArrastar347)
 *
 * Pedido literal (resumido na ordem da mensagem): "Ao segurar um botão por 3 segundos (configurável), ele deve se soltar como um flash card,
 *   podendo ser arrastado entre o cabeçalho e a bandeja das Ferramentas (e outras regiões configuráveis [...]). Durante a contagem deve haver
 *   uma animação; no lugar do botão fica um espaço pontilhado do mesmo tamanho; deve haver indicação de onde ele vai cair; soltando fora, ele
 *   volta animado; o ponto em que o cursor pegou o botão deve ser mantido; enquanto estiver solto, mostrar informações e controles; os outros
 *   botões do grupo se ajeitam com animação (flipagem), como no arquivo de exemplo (barra-lateral (flipagem)/barra-lateral.html)."
 *
 * O que faz (padrões pesquisados — ver a nota de pesquisa da 347ª: "long press to drag" do iOS/Android, drag-and-drop acessível e FLIP):
 *   • SEGURAR: pointerdown num botão de uma região ativa inicia a contagem (Configurações 3D › 🧰 Botões das Ferramentas › "Segurar para
 *     soltar o botão", segurarSeg347, padrão 3 s; 0 desliga). Um anel se preenche em volta do botão e ele "respira"; mexer mais de 8 px ou
 *     soltar antes cancela (o clique normal continua valendo). Celular: o menu do toque longo é bloqueado durante a contagem.
 *   • CARTÃO: ao completar, o botão vira um cartão que segue o ponteiro mantendo o ponto onde foi pego (deslocamento do cursor), com sombra e
 *     leve aumento; no lugar dele fica um espaço tracejado do MESMO tamanho; as regiões que aceitam o botão ficam com contorno tracejado e a
 *     que está sob o ponteiro, destacada; uma etiqueta junto do cartão diz de onde ele veio, onde vai cair e os controles (Esc cancela).
 *   • FLIPAGEM: ao passar sobre outro botão da região, o espaço tracejado muda de lugar e os vizinhos deslizam até a posição nova (técnica
 *     FLIP: First, Last, Invert, Play — 150 ms, como no exemplo; durante a animação a troca fica travada para não tremer).
 *   • SOLTAR numa região: o cartão desliza até o espaço e a mudança é gravada (ordem e lugar — as mesmas chaves das Bandejas347:
 *     noCabecalho347, naFerr347, ferrOrdem347 e a nova cabOrdem347). Fora de uma região (ou Esc): volta deslizando para o lugar de origem.
 *   • Ferramentas fechadas ao arrastar do cabeçalho: aparece uma bandeja "🧰 Soltar nas Ferramentas" flutuante para receber o botão.
 *   • REGIÕES: lista em SegurarArrastar347.regioes (cabeçalho do 3D e Ferramentas); cada uma pode ser desligada nas Configurações 3D
 *     (segurarRegioes347). Novas regiões entram por SegurarArrastar347.registrar({ id, nome, conteiner(), itens(), chave(b), gravar(...) }).
 *
 * JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.SegurarArrastar347) return;
  const cfg = () => (window.MapConfig && MapConfig._cache) || {};
  const setCfg = (o) => { try { return MapConfig.set(o); } catch (e) { return null; } };
  const seg = () => { const v = cfg().segurarSeg347; return v == null || v === '' || !isFinite(+v) ? 3 : Math.max(0, +v); };
  const regAtiva = (id) => { const r = cfg().segurarRegioes347; return !r || r[id] !== false; };
  const B = () => window.Bandejas347, V3 = () => window.View3D;
  const visivel = (el) => !!(el && el.isConnected && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden');   /* offsetParent é nulo dentro de barras position:fixed */
  const FLIP_MS = 150, LIMIAR = 8;
  /* [350ª] "A sistemática de clicar em um botão e manter pressionado por 3s para destacá-lo, deve ser configurável [...]. A animação de ir
   * preenchendo o contorno (a atual) deve ser opcional dentre outras animações. Uma outra animação é ir preenchendo o botão da esquerda para a
   * direita como uma barra [...]. Outra animação é uma sombra no botão, ao seu redor, ir aumentando e ficando mais escura. Outra opção é sem
   * animação alguma. Deve ser possível configurar um atraso para que a animação apareça, para que não apareça o início da animação toda hora no
   * simples clique." + "ao apenas clicar, a animação acaba travando. Deve haver uma distinção clara entre o clique [...] e o clicar e manter" —
   * a animação só começa depois do ATRASO (padrão 0,4 s: um clique comum nunca a vê) e corre no tempo que falta; o botão não "respira" mais
   * por padrão (era o que dava a impressão de travar o clique); soltar, tirar o ponteiro, o botão sumir (o painel foi refeito pelo clique) ou
   * a janela perder o foco sempre limpam a contagem. Opções: segurarAnim350 ('contorno' | 'barra' | 'sombra' | 'nenhuma'), segurarAtraso350 (s). */
  const animTipo = () => (['contorno', 'barra', 'sombra', 'nenhuma'].indexOf(cfg().segurarAnim350) >= 0 ? cfg().segurarAnim350 : 'contorno');
  const atraso = () => { const v = cfg().segurarAtraso350; return v == null || v === '' || !isFinite(+v) ? 0.4 : Math.max(0, Math.min(5, +v)); };

  /* estilos */
  const st = document.createElement('style');
  st.textContent = `
    .sa347-segurando{position:relative;touch-action:none}
    .sa347-segurando.sa350-contorno{animation:sa347-resp .9s ease-in-out infinite}
    .sa350-barra{position:fixed;pointer-events:none;z-index:2147483600;overflow:hidden;border-radius:8px}
    .sa350-barra>i{position:absolute;left:0;top:0;bottom:0;width:calc(var(--p)*100%);background:linear-gradient(90deg,rgba(106,169,255,.28),rgba(106,169,255,.5));box-shadow:inset -2px 0 0 rgba(160,200,255,.9)}
    .sa350-sombra{position:fixed;pointer-events:none;z-index:2147483600;border-radius:9px;box-shadow:0 0 calc(var(--p)*22px) calc(var(--p)*6px) rgba(0,0,0,calc(.15 + var(--p)*.6)),0 0 0 calc(var(--p)*2px) rgba(106,169,255,calc(var(--p)*.9))}
    .sa347-anel{position:fixed;pointer-events:none;z-index:2147483600;border-radius:10px;--p:0;background:conic-gradient(var(--accent,#6aa9ff) calc(var(--p)*1turn),rgba(255,255,255,.12) 0);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude;padding:3px;box-sizing:border-box}
    @keyframes sa347-resp{0%,100%{transform:scale(1)}50%{transform:scale(.94)}}
    .sa347-cartao{position:fixed!important;z-index:2147483601;margin:0!important;pointer-events:none;transform:scale(1.08) rotate(-2deg);box-shadow:0 10px 24px rgba(0,0,0,.55),0 0 0 2px var(--accent,#6aa9ff);border-radius:8px;transition:transform .12s ease;opacity:.97;cursor:grabbing}
    .sa347-cartao.sa347-indo{transition:left .18s ease,top .18s ease,transform .18s ease}
    .sa347-vaga{box-sizing:border-box;border:2px dashed rgba(140,190,255,.75);border-radius:8px;background:rgba(120,170,255,.08);flex:none}
    .sa347-destino{border-color:rgba(120,220,150,.9);background:rgba(110,220,140,.12)}
    .sa347-regiao{outline:2px dashed rgba(140,190,255,.45);outline-offset:3px;border-radius:8px;transition:outline-color .12s}
    .sa347-regiao.sa347-alvo{outline:2px solid var(--accent,#6aa9ff);background-color:rgba(106,169,255,.08)}
    .sa347-info{position:fixed;z-index:2147483602;pointer-events:none;font:12px/1.35 system-ui,sans-serif;background:rgba(18,20,26,.94);color:#e8e8e8;border:1px solid rgba(255,255,255,.14);border-radius:8px;padding:6px 9px;max-width:300px;box-shadow:0 4px 12px rgba(0,0,0,.4)}
    .sa347-info b{color:#fff}.sa347-info .k{display:inline-block;border:1px solid rgba(255,255,255,.3);border-radius:4px;padding:0 4px;margin:0 2px;font-size:11px}
    .sa347-bandeja{position:fixed;right:16px;bottom:90px;z-index:2147483599;min-width:220px;min-height:64px;display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:10px;border-radius:12px;background:rgba(24,28,36,.95);border:2px dashed rgba(140,190,255,.6);color:#ddd;font:12px system-ui,sans-serif;box-shadow:0 8px 20px rgba(0,0,0,.45)}
    .sa347-bandeja::before{content:'🧰 Soltar nas Ferramentas';width:100%;opacity:.8}`;
  (document.head || document.documentElement).appendChild(st);

  /* ── regiões ── */
  const regioes = [];
  function registrar(r) { const i = regioes.findIndex((x) => x.id === r.id); if (i >= 0) regioes[i] = r; else regioes.push(r); }
  const barra = () => { const V = V3(); return V && V._container ? (V._v3dTopbar || V._container.querySelector('.camera-topbar')) : null; };
  let bandejaFlutuante = null;
  registrar({
    id: 'cab', nome: 'Cabeçalho do 3D',
    conteiner: () => barra(),
    /* [349ª] "havia os botões 'Planta' e 'Sólido'/'Wireframe' um do lado do outro, ambos continuam flipando juntos, sem abrir um recipiente de
     * destino entre eles; não está sendo possível colocar na extremidade esquerdo, em que, atualmente, está o botão 'Sair do 3D'." — causa: o
     * seletor Sólido/Wireframe (é um <select>) e o "Sair do 3D" não contavam como vizinhos, então o lugar entre eles (ou antes do Sair) não
     * existia. Agora todo filho visível do cabeçalho que tem chave conta como LUGAR; só os botões (menos o Sair) podem ser ARRASTADOS. */
    itens: (c) => [...c.children].filter((b) => (b.tagName === 'BUTTON' || b.tagName === 'SELECT') && visivel(b) && B() && B().chaveCab(b)),
    arrastavel: (b) => (b.tagName === 'BUTTON' || b.tagName === 'SELECT') && b.id !== 'v3d-close',   /* [352ª] o seletor Sólido/Wireframe também (só dentro do cabeçalho) */
    chave: (b) => B().chaveCab(b),
  });
  registrar({
    id: 'ferr', nome: 'Ferramentas',
    conteiner: () => { const g = B() && B().grade(); return visivel(g) ? g : bandejaFlutuante; },
    itens: (c) => (c === bandejaFlutuante ? [...c.children] : [...c.children].filter((b) => b.classList.contains('v3d-ferr-btn') && visivel(b))),
    chave: (b) => B().chave(b),
  });

  /* [348ª] "O rodapé do app deve poder reposicionar por destaques também." — os botões do rodapé do app (3D, Caixa, Foto, Mapa, Buscar…)
   * também se soltam segurando e trocam de lugar entre si (o rodapé só aceita os próprios botões; a ordem fica em rodapeOrdem348). */
  const rodape = () => document.querySelector('#classic-shell .bottomnav');
  registrar({
    id: 'rodape', nome: 'Rodapé do app',
    conteiner: () => { const r = rodape(); return visivel(r) ? r : null; },
    itens: (c) => [...c.children].filter((b) => b.tagName === 'BUTTON' && b.dataset.view && visivel(b)),
    chave: (b) => b.dataset.view,
    aceita: (de) => de === 'rodape',
    gravar: (k, antes) => {
      const nav = rodape(); const todas = nav ? [...nav.children].map((b) => b.dataset && b.dataset.view).filter(Boolean) : [];
      const ord = todas.filter((x) => x !== k); let i = antes ? ord.indexOf(antes) : -1; if (i < 0) i = ord.length; ord.splice(i, 0, k);
      historico('mover botão do rodapé — ' + k, { rodapeOrdem348: Array.isArray(cfg().rodapeOrdem348) ? cfg().rodapeOrdem348.slice() : todas }, { rodapeOrdem348: ord }, () => {});
      return Promise.resolve(setCfg({ rodapeOrdem348: ord }));
    },
    chaveVizinho: (x) => (x.dataset && x.dataset.view) || null,
  });
  setInterval(() => {   /* aplica a ordem escolhida (o rodapé pode ser refeito ao trocar o modo de operação) */
    const ord = cfg().rodapeOrdem348, nav = rodape(); if (!Array.isArray(ord) || !nav || (G && G.fase !== 'contando' && G.r && G.r.id === 'rodape')) return;
    const bts = [...nav.children].filter((b) => b.dataset && b.dataset.view), quer = bts.slice().sort((a, b) => { const ia = ord.indexOf(a.dataset.view), ib = ord.indexOf(b.dataset.view); return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib); });
    if (quer.every((b, i) => b === bts[i])) return; quer.forEach((b) => nav.appendChild(b));
  }, 700);
  const aceitaDe = (r, de) => (G && G.b && G.b.tagName === 'SELECT' ? r.id === 'cab' : (r.aceita ? r.aceita(de) : de !== 'rodape'));   /* [352ª] o <select> só muda de lugar no cabeçalho */

  /* gravar: de (região, chave) para (região, posição) */
  function gravar(de, k, para, antes) {
    const Bd = B(); if (!Bd) return;
    const noCab = Bd.noCab().slice(), naFerr = Bd.naFerr().slice(), mud = {};
    let kFerr = null, kCab = null;   /* a chave do botão na região de destino */
    if (de === 'cab') {
      if (k.indexOf('cab:') === 0) kFerr = k.slice(4);                                   /* proxy de um botão das Ferramentas */
      else if (k.indexOf('id:') === 0) kFerr = 'alvo:' + k.slice(3);                     /* botão do próprio cabeçalho */
      kCab = k;
    } else { kFerr = k; kCab = k.indexOf('alvo:') === 0 && naFerr.indexOf(k.slice(5)) >= 0 ? 'id:' + k.slice(5) : 'cab:' + k; }
    if (para === 'ferr' && de === 'cab') {
      if (k.indexOf('cab:') === 0) { const i = noCab.indexOf(k.slice(4)); if (i >= 0) noCab.splice(i, 1); mud.noCabecalho347 = noCab; }
      else if (naFerr.indexOf(k.slice(3)) < 0) { naFerr.push(k.slice(3)); mud.naFerr347 = naFerr; }
    }
    if (para === 'cab' && de === 'ferr') {
      if (kCab.indexOf('id:') === 0) { mud.naFerr347 = naFerr.filter((x) => x !== kCab.slice(3)); }
      else if (noCab.indexOf(k) < 0) { noCab.push(k); mud.noCabecalho347 = noCab; }
    }
    /* ordem na região de destino: as chaves na ordem da tela, com o botão onde está o espaço tracejado */
    if (para === 'ferr') {
      const g = Bd.grade(); const todas = g ? [...g.children].filter((b) => b.classList.contains('v3d-ferr-btn')).map((b) => Bd.chave(b)) : (Array.isArray(cfg().ferrOrdem347) ? cfg().ferrOrdem347.slice() : []);
      const ord = todas.filter((x) => x !== kFerr); let i = antes ? ord.indexOf(antes) : -1; if (i < 0) i = ord.length; ord.splice(i, 0, kFerr); mud.ferrOrdem347 = ord;
    } else {
      const bar = barra(); const todas = bar ? [...bar.children].map((b) => Bd.chaveCab(b)).filter(Boolean) : [];
      const ord = todas.filter((x) => x !== kCab); let i = antes ? ord.indexOf(antes) : -1; if (i < 0) i = ord.length; ord.splice(i, 0, kCab); mud.cabOrdem347 = ord;
    }
    const antesCfg = {}; Object.keys(mud).forEach((q) => { const v = cfg()[q]; antesCfg[q] = v == null ? (G_ord0[q] || null) : JSON.parse(JSON.stringify(v)); });   /* sem ordem gravada: a ordem que estava na tela ao pegar o botão */
    const reaplicar = () => { try { const g = Bd.grade(); if (g) g._assin347 = null; Bd.aplicarNaFerr(); Bd.aplicarNoCab(); Bd.ordenar(); Bd.ordenarCab(barra()); } catch (e) { /* ignora */ } };
    historico('mover botão — ' + (G_nome || k), antesCfg, JSON.parse(JSON.stringify(mud)), reaplicar);
    return Promise.resolve(setCfg(mud)).then(reaplicar);
  }
  /* [349ª] "As movimentações de botões devem entrar no histórico (CTRL+Z, CTRL+Y) também." — cada soltura que muda o lugar/ordem empilha um
   * passo no histórico do app (History): desfazer devolve as chaves de configuração de antes; refazer aplica as de depois. */
  let G_nome = '', G_ord0 = {};
  function historico(rotulo, antes, depois, reaplicar) {
    const H = window.History; if (!H || !H.push || JSON.stringify(antes) === JSON.stringify(depois)) return;
    try { H.push({ label: '🧲 ' + rotulo, undo: async () => { await setCfg(antes); reaplicar(); }, redo: async () => { await setCfg(depois); reaplicar(); } }); } catch (e) { /* ignora */ }
  }

  /* ── o gesto ── */
  let G = null;   /* estado do gesto em andamento */
  function regiaoDoBotao(b) { for (const r of regioes) { if (!regAtiva(r.id)) continue; const c = r.conteiner(); if (c && c !== bandejaFlutuante && c.contains(b) && r.itens(c).indexOf(b) >= 0 && (!r.arrastavel || r.arrastavel(b))) return { r, c }; } return null; }
  function limparContagem() {
    if (!G) return; clearTimeout(G.tm); clearTimeout(G.tmA); cancelAnimationFrame(G.raf); if (G.anel) G.anel.remove(); if (G.b) G.b.classList.remove('sa347-segurando', 'sa350-contorno');
    window.removeEventListener('pointermove', moverAntes, true); window.removeEventListener('pointerup', soltarAntes, true); window.removeEventListener('pointercancel', soltarAntes, true);
  }
  function aoPressionar(e) {
    if (G || e.button !== 0 || !e.isPrimary || seg() <= 0) return;
    const b = e.target.closest && e.target.closest('button, select'); if (!b) return;
    const rc = regiaoDoBotao(b); if (!rc) return;
    /* [352ª] "o botão dropdown (com 'Sólido' e 'Wireframe') no cabeçalho não está sendo possível movê-lo com a sistemática de manter pressionado
       por 3s" — a lista nativa abria no mesmo instante e engolia o resto do toque. Agora, num <select>, o pressionar não abre a lista: segurando
       3 s ele vira o cartão como os botões; soltando antes (um clique comum), a lista abre (showPicker, ou o foco + teclado nos navegadores
       sem ele). */
    const ehSel = b.tagName === 'SELECT'; if (ehSel) e.preventDefault();
    G = { b, r: rc.r, c: rc.c, x0: e.clientX, y0: e.clientY, id: e.pointerId, t0: performance.now(), ms: seg() * 1000, fase: 'contando', sel: ehSel };
    const at = Math.min(atraso() * 1000, G.ms * 0.8), tipo = animTipo();
    G.tmA = setTimeout(() => {   /* a animação só aparece depois do atraso (um clique comum não a vê) */
      if (!G || G.fase !== 'contando' || tipo === 'nenhuma' || !b.isConnected) return;
      const rr = b.getBoundingClientRect(); G.anel = document.createElement('div'); G.anel.className = tipo === 'barra' ? 'sa350-barra' : tipo === 'sombra' ? 'sa350-sombra' : 'sa347-anel';
      const m = tipo === 'contorno' ? 4 : 0; Object.assign(G.anel.style, { left: rr.left - m + 'px', top: rr.top - m + 'px', width: rr.width + 2 * m + 'px', height: rr.height + 2 * m + 'px' });
      if (tipo === 'barra') G.anel.appendChild(document.createElement('i')); document.body.appendChild(G.anel);
      b.classList.add('sa347-segurando'); if (tipo === 'contorno') b.classList.add('sa350-contorno');
      const t1 = performance.now(), dur = Math.max(50, G.ms - at);
      const anima = () => { if (!G || G.fase !== 'contando' || !G.anel) return; if (!G.b.isConnected) { limparContagem(); G = null; return; } const f = Math.min(1, (performance.now() - t1) / dur); G.anel.style.setProperty('--p', f.toFixed(3)); G.raf = requestAnimationFrame(anima); };
      G.raf = requestAnimationFrame(anima);
    }, at);
    G.tm = setTimeout(() => { if (G && G.b && !G.b.isConnected) { limparContagem(); G = null; return; } destacar(); }, G.ms);
    window.addEventListener('pointermove', moverAntes, true); window.addEventListener('pointerup', soltarAntes, true); window.addEventListener('pointercancel', soltarAntes, true);
  }
  function moverAntes(e) { if (G && G.fase === 'contando' && e.pointerId === G.id && Math.hypot(e.clientX - G.x0, e.clientY - G.y0) > LIMIAR) { const s = G.sel ? G.b : null; limparContagem(); G = null; if (s) abrirLista(s); } else if (G && G.fase === 'contando') { G.xa = e.clientX; G.ya = e.clientY; } }
  function soltarAntes(e) { if (G && G.fase === 'contando' && (e.pointerId === G.id || e.type === 'blur' || e.type === 'click')) { const s = G.sel && e.type === 'pointerup' ? G.b : null; limparContagem(); G = null; if (s) abrirLista(s); } }
  function abrirLista(s) { try { s.focus({ preventScroll: true }); if (typeof s.showPicker === 'function') s.showPicker(); } catch (er) { /* sem showPicker: fica focado (↑ ↓ trocam) */ } }
  window.addEventListener('blur', (e) => soltarAntes(e)); document.addEventListener('visibilitychange', () => { if (document.hidden) soltarAntes({ type: 'blur' }); });
  document.addEventListener('click', (e) => soltarAntes(e), true);   /* o clique terminou: nada de contagem pendurada */
  document.addEventListener('pointerleave', (e) => { if (G && G.fase === 'contando' && e.target === G.b) soltarAntes({ type: 'blur' }); }, true);

  function destacar() {
    if (!G) return; limparContagem(); const b = G.b, rv = b.getBoundingClientRect(), W = b.offsetWidth || rv.width, H = b.offsetHeight || rv.height;
    const rr = { left: rv.left + (rv.width - W) / 2, top: rv.top + (rv.height - H) / 2, width: W, height: H };   /* tamanho de layout (o :active encolhe o botão enquanto está pressionado) */
    G.fase = 'arrastando'; G.ox = G.x0 - rr.left; G.oy = G.y0 - rr.top; G.origem = rr;
    /* a vaga: mesmo tamanho, no lugar do botão */
    const vaga = document.createElement('div'); vaga.className = 'sa347-vaga'; vaga.style.cssText = 'width:' + rr.width + 'px;min-width:' + rr.width + 'px;height:' + rr.height + 'px;flex:0 0 auto';   /* exatamente do tamanho do botão (a barra não encolhe) */
    const cs = getComputedStyle(b); vaga.style.margin = cs.margin; vaga.style.gridColumn = cs.gridColumn; b.parentNode.insertBefore(vaga, b); G.vaga = vaga; G.vagaOrig = { pai: b.parentNode, prox: b };
    /* o cartão: uma cópia que segue o ponteiro (o original fica escondido, intacto) */
    const ca = b.cloneNode(true); ca.removeAttribute('id'); ca.querySelectorAll('[id]').forEach((x) => x.removeAttribute('id')); ca.classList.remove('sa347-segurando'); ca.classList.add('sa347-cartao');
    Object.assign(ca.style, { left: rr.left + 'px', top: rr.top + 'px', width: rr.width + 'px', height: rr.height + 'px' }); document.body.appendChild(ca); G.cartao = ca;
    b.style.display = 'none'; G.dispAnt = '';
    const bar = barra(); if (bar) bar._arrastando347 = true; const g = B() && B().grade(); if (g) g._arrastando347 = true;
    try { G_ord0 = { cabOrdem347: bar ? [...bar.children].map((x) => B().chaveCab(x)).filter(Boolean) : null, ferrOrdem347: g ? (g._ordem347 || [...g.children].filter((x) => x.classList.contains('v3d-ferr-btn')).map((x) => B().chave(x))).slice() : null }; } catch (er) { G_ord0 = {}; }   /* [349ª] para o Ctrl+Z */
    /* Ferramentas fechadas: bandeja flutuante */
    /* [348ª] "O botão lateral direito do 'Ver em 3D' deve ser expandido e o botão vertical 'Ferramentas' deve ser selecionado. Como se tivesse
     * clicado ali para aparecer os botões." — abre o painel (o mesmo do "+") já na aba Ferramentas; a bandeja flutuante fica só de reserva */
    if (G.r.id === 'cab' && regAtiva('ferr') && !visivel(B() && B().grade())) {
      try { const V = V3(), pn = V && V._container && V._container.querySelector('#v3d-objcat-panel'); if (pn && pn.classList.contains('hidden')) V._toggleObjectCatalogPanel(); if (V && V._setV3dRightTab) V._setV3dRightTab('ferramentas'); } catch (er) { /* ignora */ }
      setTimeout(() => { if (G && G.fase === 'arrastando' && !visivel(B() && B().grade()) && !bandejaFlutuante) { bandejaFlutuante = document.createElement('div'); bandejaFlutuante.className = 'sa347-bandeja'; document.body.appendChild(bandejaFlutuante); regioes.forEach((r) => { const c = r.conteiner(); if (c) c.classList.add('sa347-regiao'); }); } }, 400);
    }
    regioes.forEach((r) => { if (!regAtiva(r.id) || !aceitaDe(r, G.r.id)) return; const c = r.conteiner(); if (c) c.classList.add('sa347-regiao'); });
    G.info = document.createElement('div'); G.info.className = 'sa347-info'; document.body.appendChild(G.info);
    G.alvo = { r: G.r, c: G.c }; G.W = rr.width; G.H = rr.height;
    setTimeout(() => { if (G && G.fase === 'arrastando') regioes.forEach((r) => { if (!regAtiva(r.id) || !aceitaDe(r, G.r.id)) return; const c = r.conteiner(); if (c) c.classList.add('sa347-regiao'); }); }, 260);   /* o painel das Ferramentas acabou de abrir */
    try { navigator.vibrate && navigator.vibrate(18); } catch (er) { /* ignora */ }
    window.addEventListener('pointermove', mover, true); window.addEventListener('pointerup', soltar, true); window.addEventListener('pointercancel', cancelar, true); window.addEventListener('keydown', tecla, true);
    mover({ clientX: G.xa != null ? G.xa : G.x0, clientY: G.ya != null ? G.ya : G.y0, pointerId: G.id });
  }
  const nomeDe = (b) => ((b.textContent || '').trim() || (b.title || '').split(/[:.\n]/)[0]).slice(0, 60);
  function info(e) {
    if (!G || !G.info) return; const destino = G.alvo ? G.alvo.r.nome : 'fora (volta para o lugar)';
    G.info.innerHTML = '<b>' + nomeDe(G.b).replace(/[<>&]/g, '') + '</b><br>De: ' + G.r.nome + ' → <b>' + destino + '</b><br><span class="k">Soltar</span> põe aqui · <span class="k">Esc</span> cancela';
    const w = G.info.offsetWidth, h = G.info.offsetHeight; let x = e.clientX + 18, y = e.clientY + 22; if (x + w > innerWidth - 6) x = e.clientX - w - 18; if (y + h > innerHeight - 6) y = e.clientY - h - 22;
    G.info.style.left = x + 'px'; G.info.style.top = y + 'px';
  }
  function regiaoSob(x, y) {
    for (const r of regioes) { if (!regAtiva(r.id) || (G && !aceitaDe(r, G.r.id))) continue; const c = r.conteiner(); if (!c || !visivel(c)) continue; const q = c.getBoundingClientRect(); if (x >= q.left - 10 && x <= q.right + 10 && y >= q.top - 10 && y <= q.bottom + 10) return { r, c }; }
    return null;
  }
  /* [349ª] "o botão que fica na linha de duas colunas fica indo para lá e para cá sozinho [...]. Deve evitar que os botões, ao se reorganizar,
   * fiquem alternando de um lado para o outro rapidamente, mesmo arrastando continualmente o botão de origem no mesmo sentido ou ao deixar o
   * arraste parado sobre um posição de destino em apenas linha ou tabela." — causa: o lugar era recalculado medindo os botões ENQUANTO eles
   * ainda deslizavam (a animação FLIP usa transform; com o 3D pesado a animação começa atrasada e a trava de 150 ms acabava antes dela): o
   * botão era medido no meio do caminho, o lugar calculado mudava, ele voltava, e assim sem parar. Agora: (1) a medida desconta a
   * transformação (posição de layout, parada); (2) com o ponteiro em cima da própria vaga de destino nada muda; (3) depois de uma troca, só
   * há outra se o ponteiro andar pelo menos 4 px; (4) a trava dura até a animação terminar de verdade. */
  function ret(el) {
    const q = el.getBoundingClientRect(); let tx = 0, ty = 0;
    try { const t = getComputedStyle(el).transform; if (t && t !== 'none') { const m = new DOMMatrixReadOnly(t); tx = m.e; ty = m.f; } } catch (e) { /* ignora */ }
    return { left: q.left - tx, top: q.top - ty, right: q.right - tx, bottom: q.bottom - ty, width: q.width, height: q.height };
  }
  function flip(c, mudar) {
    const irmaos = [...c.children].filter((x) => x !== G.vaga && x !== G.dest && x.style.display !== 'none'), antes = new Map(); irmaos.forEach((x) => antes.set(x, x.getBoundingClientRect()));
    mudar(); let algum = false;
    irmaos.forEach((x) => { const a = antes.get(x), d = x.getBoundingClientRect(), dx = a.left - d.left, dy = a.top - d.top; if (!dx && !dy) return; algum = true; x.style.transition = 'none'; x.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; requestAnimationFrame(() => { x.style.transition = 'transform ' + FLIP_MS + 'ms ease'; x.style.transform = ''; setTimeout(() => { x.style.transition = ''; }, FLIP_MS + 30); }); });
    if (algum) { G.trava = true; clearTimeout(G.tt); const S = G; requestAnimationFrame(() => { clearTimeout(S.tt); S.tt = setTimeout(() => { if (G === S) { S.trava = false; if (S.fase === 'arrastando' && S.ultEv) mover(S.ultEv); } }, FLIP_MS + 40); }); }   /* [348ª] terminada a animação, recalcula com a última posição do ponteiro; [349ª] a trava conta a partir do início REAL da animação */
  }
  /* [348ª] "Em vez de abrir um espaço entre dois botões, acaba dois botões sendo flipados juntos. Isso deve estar acontecendo, pois eles tem
   * larguras diferentes, isso deve ser considerado para ter maior precisão em poder reposicionar os botões entre um grupo de botões apenas
   * vertical, apenas horizontal ou em grade." — antes: entrar no retângulo de um botão trocava a vaga de lado com ele; com larguras diferentes a
   * vaga (do tamanho do botão arrastado) empurrava o vizinho para baixo do ponteiro e a troca seguinte levava dois botões juntos. Agora o lugar
   * é calculado pelos CENTROS dos botões, medidos SEM a vaga de destino (posições estáveis): grupo em fila (horizontal) → antes do 1º botão
   * cujo centro está à direita do ponteiro; em coluna (vertical) → antes do 1º cujo centro está abaixo; em grade → acha a linha pelo y e,
   * nela, a posição pelo x. A vaga de destino só muda quando o lugar calculado muda.
   * "O destaque pontilhado de origem somente deve desaparecer quando se soltar o botão do mouse." — a vaga de origem fica parada no lugar do
   * botão até soltar; o destino é uma 2ª vaga (verde) que anda; com o ponteiro sobre a origem, não há destino (o botão fica onde estava). */
  function lugar(rs, x, y) {
    const d = G.dest, dd = d && d.parentNode ? d.style.display : null; if (d && d.parentNode) d.style.display = 'none';
    const itens = rs.r.itens(rs.c).filter((b) => b !== G.b && b !== G.vaga && b !== G.dest), R = itens.map((b) => ({ b, q: ret(b) }));
    const vq = G.vaga.parentNode === rs.c ? ret(G.vaga) : null;
    if (d && d.parentNode) d.style.display = dd;
    const L = lugar0(rs, x, y, R, vq);
    /* [349ª] "o recipiente de destino acabou ficando do lado do destaque de origem (não deveria ser, pois deveria ser apenas o destaque de
     * origem, o de destino deve aparecer só quando estivesse no meio de outros dois botões)" — o lugar logo antes/depois da vaga de origem É o
     * lugar de origem (a ordem não muda): não mostra destino. */
    if (!L.origem && vq) {
      const seq = [...rs.c.children].filter((n) => n !== G.dest && n !== G.b), iv = seq.indexOf(G.vaga); let depois = null;
      for (let i = iv + 1; i < seq.length; i++) if (itens.indexOf(seq[i]) >= 0) { depois = seq[i]; break; }
      let refItem = L.ref; if (refItem && itens.indexOf(refItem) < 0) { let i = seq.indexOf(refItem); refItem = null; for (; i >= 0 && i < seq.length; i++) if (itens.indexOf(seq[i]) >= 0) { refItem = seq[i]; break; } }
      if ((refItem || null) === (depois || null)) return { origem: true };
    }
    return L;
  }
  function lugar0(rs, x, y, R, vq) {
    if (vq && x >= vq.left && x <= vq.right && y >= vq.top && y <= vq.bottom) return { origem: true };
    if (!R.length) return { ref: null };
    const linhas = []; R.forEach((it) => { const l = linhas.find((L) => Math.abs(L.top - it.q.top) < Math.min(L.h, it.q.height) / 2); if (l) { l.its.push(it); l.bottom = Math.max(l.bottom, it.q.bottom); } else linhas.push({ top: it.q.top, bottom: it.q.bottom, h: it.q.height, its: [it] }); });
    linhas.sort((a, b) => a.top - b.top);
    const proxDepois = (it) => { let n = it.b.nextElementSibling; while (n && (n === G.dest || n === G.vaga || n === G.b)) n = n.nextElementSibling; return n; };
    if (linhas.every((L) => L.its.length === 1) && linhas.length > 1) {   /* só vertical */
      const it = R.slice().sort((a, b) => a.q.top - b.q.top).find((t) => y < t.q.top + t.q.height / 2); return { ref: it ? it.b : proxDepois(R.slice().sort((a, b) => a.q.top - b.q.top).pop()) };
    }
    let L = linhas.find((l) => y >= l.top - 4 && y <= l.bottom + 4); if (!L) L = linhas.slice().sort((a, b) => Math.min(Math.abs(y - a.top), Math.abs(y - a.bottom)) - Math.min(Math.abs(y - b.top), Math.abs(y - b.bottom)))[0];
    const its = L.its.slice().sort((a, b) => a.q.left - b.q.left), it = its.find((t) => x < t.q.left + t.q.width / 2);
    return { ref: it ? it.b : proxDepois(its[its.length - 1]) };
  }
  function mover(e) {
    if (!G || G.fase !== 'arrastando' || (e.pointerId != null && e.pointerId !== G.id)) return;
    G.ultEv = { clientX: e.clientX, clientY: e.clientY, pointerId: e.pointerId };
    G.cartao.style.left = e.clientX - G.ox + 'px'; G.cartao.style.top = e.clientY - G.oy + 'px';
    const rs = regiaoSob(e.clientX, e.clientY);
    regioes.forEach((r) => { const c = r.conteiner(); if (c) c.classList.toggle('sa347-alvo', !!(rs && rs.c === c)); });
    if (rs) {
      let parado = false;
      if (G.dest && G.dest.parentNode === rs.c) { const dq = ret(G.dest); if (e.clientX >= dq.left - 1 && e.clientX <= dq.right + 1 && e.clientY >= dq.top - 1 && e.clientY <= dq.bottom + 1) parado = true; }   /* [349ª] em cima da própria vaga de destino: fica como está */
      if (!parado && G.mud && Math.hypot(e.clientX - G.mud.x, e.clientY - G.mud.y) < 4) parado = true;                                                             /* [349ª] depois de uma troca, só outra se o ponteiro andar */
      if (!G.trava && !parado) {
        const L = lugar(rs, e.clientX, e.clientY), antesPai = G.dest && G.dest.parentNode, antesProx = G.dest && G.dest.nextSibling;
        if (L.origem) { if (G.dest && G.dest.parentNode) { const c0 = G.dest.parentNode; flip(c0, () => G.dest.remove()); } G.lugar = null; }
        else {
          if (!G.dest) { G.dest = document.createElement('div'); G.dest.className = 'sa347-vaga sa347-destino'; G.dest.style.cssText = 'width:' + G.W + 'px;min-width:' + G.W + 'px;height:' + G.H + 'px;flex:0 0 auto'; }
          const ref = L.ref && L.ref.parentNode === rs.c ? L.ref : null;
          if (G.dest.parentNode !== rs.c || G.dest.nextSibling !== ref) {
            if (G.dest.parentNode && G.dest.parentNode !== rs.c) { const c0 = G.dest.parentNode; flip(c0, () => G.dest.remove()); }
            flip(rs.c, () => rs.c.insertBefore(G.dest, ref));
          }
          G.lugar = { c: rs.c };
        }
        if ((G.dest && G.dest.parentNode) !== antesPai || (G.dest && G.dest.nextSibling) !== antesProx) G.mud = { x: e.clientX, y: e.clientY };
      }
      G.alvo = rs;
    } else { G.alvo = null; if (G.dest && G.dest.parentNode && !G.trava) { const c0 = G.dest.parentNode; flip(c0, () => G.dest.remove()); } }
    info(e);
  }
  function tecla(e) { if (e.key === 'Escape' && G) { e.preventDefault(); e.stopPropagation(); cancelar(); } }
  function fim() {
    window.removeEventListener('pointermove', mover, true); window.removeEventListener('pointerup', soltar, true); window.removeEventListener('pointercancel', cancelar, true); window.removeEventListener('keydown', tecla, true);
    regioes.forEach((r) => { const c = r.conteiner(); if (c) c.classList.remove('sa347-regiao', 'sa347-alvo'); });
    const bar = barra(); if (bar) bar._arrastando347 = false; const g = B() && B().grade(); if (g) g._arrastando347 = false;
    if (G && G.info) G.info.remove();
    /* o clique que vem logo depois de soltar não aciona o botão */
    const engole = (ev) => { ev.stopPropagation(); ev.preventDefault(); }; window.addEventListener('click', engole, true); setTimeout(() => window.removeEventListener('click', engole, true), 60);
  }
  function deslizarPara(rect, depois) {
    const ca = G.cartao; ca.classList.add('sa347-indo'); ca.style.left = rect.left + 'px'; ca.style.top = rect.top + 'px'; ca.style.transform = 'scale(1)';
    setTimeout(depois, 200);
  }
  function limparVagas(S) { S.b.style.display = S.dispAnt; S.vaga.remove(); if (S.dest) S.dest.remove(); S.cartao.remove(); if (bandejaFlutuante) { bandejaFlutuante.remove(); bandejaFlutuante = null; } if (G === S) G = null; }
  function soltar(e) {
    if (!G || G.fase !== 'arrastando' || (e && e.pointerId !== G.id)) return;
    const S = G; S.fase = 'soltando'; fim();
    if (!S.alvo || !S.dest || !S.dest.parentNode) { voltar(S); return; }   /* fora, ou sobre a própria origem: volta para o lugar */
    const para = S.alvo.r.id, dest = S.dest.parentNode; let antes = null;
    for (let x = S.dest.nextElementSibling; x; x = x.nextElementSibling) { if (x === S.b || x === S.vaga) continue; const kx = S.alvo.r.chaveVizinho ? S.alvo.r.chaveVizinho(x) : para === 'cab' ? B().chaveCab(x) : (x.classList.contains('v3d-ferr-btn') ? B().chave(x) : null); if (kx) { antes = kx; break; } }
    const k = S.r.chave(S.b), vr = S.dest.getBoundingClientRect(); G_nome = nomeDe(S.b);
    deslizarPara(vr, () => {
      if (para === S.r.id && dest !== bandejaFlutuante) dest.insertBefore(S.b, S.dest);   /* mesma região: o botão vai para o lugar já (sem esperar a gravação) */
      limparVagas(S); if (S.alvo.r.gravar) S.alvo.r.gravar(k, antes); else gravar(S.r.id, k, para, antes);
    });
  }
  function voltar(S) {
    S = S || G; if (!S) return;
    if (S.dest && S.dest.parentNode) S.dest.remove();
    const vr = S.vaga.isConnected ? S.vaga.getBoundingClientRect() : S.origem;
    const ca = S.cartao; ca.classList.add('sa347-indo'); ca.style.left = vr.left + 'px'; ca.style.top = vr.top + 'px'; ca.style.transform = 'scale(1)';
    setTimeout(() => limparVagas(S), 200);
  }
  function cancelar() { if (!G || G.fase !== 'arrastando') { if (G) { limparContagem(); G = null; } return; } const S = G; S.fase = 'soltando'; fim(); voltar(S); }

  document.addEventListener('pointerdown', aoPressionar, true);
  document.addEventListener('contextmenu', (e) => { if (G) e.preventDefault(); }, true);   /* celular: o toque longo não abre o menu */
  document.addEventListener('dragstart', (e) => { if (G) e.preventDefault(); }, true);

  /* ── Configurações 3D: tempo de segurar e regiões (na seção 🧰 Botões das Ferramentas) ── */
  setInterval(() => {
    /* [350ª] também nas Configurações 2D (o rodapé do app segue a mesma regra), numa seção própria no alto */
    let s = document.getElementById('mc-ferr347');
    if (!s) { const sh = document.querySelector('.mapconfig-sheet--2d'); if (sh && !sh.querySelector('#mc-segurar350')) { const ref = sh.querySelector(':scope > .mapconfig-section'); if (ref) { const n = document.createElement('div'); n.className = 'mapconfig-section'; n.id = 'mc-segurar350'; n.innerHTML = '<h4>✋ Segurar um botão para reposicionar</h4><span class="d" style="display:block;margin-bottom:4px">Vale no rodapé do app e no cabeçalho e nas Ferramentas do Ver em 3D.</span>'; ref.parentNode.insertBefore(n, ref.nextSibling); } } s = document.getElementById('mc-segurar350'); }
    if (!s || s.querySelector('.sa347-cfg')) return;
    const d = document.createElement('div'); d.className = 'sa347-cfg'; d.style.cssText = 'display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:6px 0';
    d.innerHTML = '<label title="Segurar um botão do cabeçalho do 3D ou das Ferramentas por este tempo o solta como um cartão para arrastar (0 = desligado)">✋ Segurar para soltar o botão <input type="number" min="0" max="10" step="0.5" style="width:64px" data-k="seg" value="' + seg() + '"> s</label>' +
      '<label title="Como mostrar a contagem enquanto o botão é segurado">Animação <select data-k="anim">' + [['contorno', 'contorno se preenchendo'], ['barra', 'barra da esquerda para a direita'], ['sombra', 'sombra crescendo'], ['nenhuma', 'sem animação']].map(([v, t]) => '<option value="' + v + '"' + (v === animTipo() ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label>' +
      '<label title="A animação só aparece depois deste tempo segurando (um clique comum não a vê)">aparece depois de <input type="number" min="0" max="5" step="0.1" style="width:58px" data-k="atraso" value="' + atraso() + '"> s</label>' +
      regioes.map((r) => '<label><input type="checkbox" data-r="' + r.id + '"' + (regAtiva(r.id) ? ' checked' : '') + '> ' + r.nome + '</label>').join('');
    s.querySelector('.ferr347-lista') ? s.insertBefore(d, s.querySelector('.ferr347-lista')) : s.appendChild(d);
    d.querySelector('[data-k="seg"]').addEventListener('change', (e) => setCfg({ segurarSeg347: Math.max(0, Math.min(10, +e.target.value || 0)) }));
    d.querySelector('[data-k="anim"]').addEventListener('change', (e) => setCfg({ segurarAnim350: e.target.value }));
    d.querySelector('[data-k="atraso"]').addEventListener('change', (e) => setCfg({ segurarAtraso350: Math.max(0, Math.min(5, +e.target.value || 0)) }));
    d.querySelectorAll('[data-r]').forEach((i) => i.addEventListener('change', () => { const r = Object.assign({}, cfg().segurarRegioes347 || {}); r[i.dataset.r] = i.checked; setCfg({ segurarRegioes347: r }); }));
  }, 900);

  window.SegurarArrastar347 = { regioes, registrar, gravar, cancelar, _estado: () => (G ? { fase: G.fase, regiao: G.r.id, alvo: G.alvo && G.alvo.r.id } : null) };
})();
