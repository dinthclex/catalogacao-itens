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
    .sa347-segurando{position:relative;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
    .sa350-contorno{animation:sa347-resp .9s ease-in-out infinite}
    .sa350-barra{position:fixed;pointer-events:none;z-index:2147483600;overflow:hidden;border-radius:8px}
    .sa350-barra>i{position:absolute;left:0;top:0;bottom:0;width:calc(var(--p)*100%);background:linear-gradient(90deg,rgba(106,169,255,.28),rgba(106,169,255,.5));box-shadow:inset -2px 0 0 rgba(160,200,255,.9)}
    .sa350-sombra{position:fixed;pointer-events:none;z-index:2147483600;border-radius:9px;box-shadow:0 0 calc(var(--p)*22px) calc(var(--p)*6px) rgba(0,0,0,calc(.15 + var(--p)*.6)),0 0 0 calc(var(--p)*2px) rgba(106,169,255,calc(var(--p)*.9))}
    .sa347-anel{position:fixed;pointer-events:none;z-index:2147483600;border-radius:10px;--p:0;background:conic-gradient(var(--accent,#6aa9ff) calc(var(--p)*1turn),rgba(255,255,255,.12) 0);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude;padding:3px;box-sizing:border-box}
    @keyframes sa347-resp{0%,100%{transform:scale(1)}50%{transform:scale(.94)}}
    .sa347-cartao{position:fixed!important;z-index:2147483647!important;margin:0!important;pointer-events:none;transform:scale(1.08) rotate(-2deg);box-shadow:0 10px 24px rgba(0,0,0,.55),0 0 0 2px var(--accent,#6aa9ff);border-radius:8px;transition:transform .12s ease;opacity:.97;cursor:grabbing}
    .sa347-cartao.sa347-indo{transition:left .18s ease,top .18s ease,transform .18s ease}
    .sa347-vaga{box-sizing:border-box;border:2px dashed rgba(140,190,255,.75);border-radius:8px;background:rgba(120,170,255,.08);flex:none}
    /* [375ª H] "os retângulo tracejados que representam os botões devem ter as mesmas dimensões desses botões. Em verde, o retângulo tracejado do
       botão destacado e, em azul, os outros botões." — verde: a vaga de origem (fraca) e o lugar onde ele vai cair (forte); azul: contorno
       tracejado do tamanho exato de cada um dos outros botões dos grupos que recebem este. As marcas finas entre os botões (367ª) saíram. */
    .sa347-vaga{border-color:rgba(74,222,128,.6);background:rgba(74,222,128,.07)}
    .sa347-destino{border-color:rgb(74,222,128);background:rgba(74,222,128,.22)}
    .sa375-azul{outline:2px dashed rgb(96,165,250)!important;outline-offset:-2px!important}
    .sa375-abrir{box-shadow:inset 0 0 0 2px #facc15!important;background-image:linear-gradient(0deg,rgba(250,204,21,.3),rgba(250,204,21,.3))!important}
    /* [375ª H] "Todas as bandejas (grupos de botões) devem ficar salientas." */
    .sa347-regiao{outline:2px solid rgba(96,165,250,.55);outline-offset:3px;border-radius:8px;box-shadow:0 0 0 6px rgba(96,165,250,.14),0 8px 22px rgba(0,0,0,.5);transition:outline-color .12s,box-shadow .12s}
    .sa347-regiao.sa347-alvo{outline:3px solid var(--accent,#6aa9ff);box-shadow:0 0 0 7px rgba(96,165,250,.3),0 10px 26px rgba(0,0,0,.6);background-color:rgba(106,169,255,.08)}
    .sa347-info{position:fixed;z-index:2147483602;pointer-events:none;font:12px/1.35 system-ui,sans-serif;background:rgba(18,20,26,.94);color:#e8e8e8;border:1px solid rgba(255,255,255,.14);border-radius:8px;padding:6px 9px;max-width:300px;box-shadow:0 4px 12px rgba(0,0,0,.4)}
    .sa347-info b{color:#fff}.sa347-info .k{display:inline-block;border:1px solid rgba(255,255,255,.3);border-radius:4px;padding:0 4px;margin:0 2px;font-size:11px}
    .sa347-bandeja{position:fixed;right:16px;bottom:90px;z-index:2147483599;min-width:220px;min-height:64px;display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:10px;border-radius:12px;background:rgba(24,28,36,.95);border:2px dashed rgba(140,190,255,.6);color:#ddd;font:12px system-ui,sans-serif;box-shadow:0 8px 20px rgba(0,0,0,.45)}
    .sa367-camada{position:fixed;left:0;top:0;width:0;height:0;z-index:2147483600;pointer-events:none}
    .sa367-marca{position:fixed;border-radius:3px;background:rgba(140,190,255,.25);outline:1px dashed rgba(160,205,255,.85);transition:background .12s,outline-color .12s,transform .12s}
    .sa367-marca.perto{background:rgba(110,220,140,.55);outline:1px solid rgba(120,230,150,.95);transform:scale(1.6,1)}.sa367-marca.v.perto{transform:scale(1,1.6)}
    .sa347-bandeja::before{content:'🧰 Ferramentas — solte o botão aqui';width:100%;opacity:.8}`;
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
  /* [375ª H] grupo automático (abaixo): o botão só anda dentro do próprio grupo; região com soAqui(b): aquele botão não sai dela */
  const lista = () => (G && G.r && G.r.auto375 ? [G.r] : regioes);
  const aceitaDe = (r, de) => (G && G.r && (G.r.auto375 || (G.r.soAqui && G.r.soAqui(G.b))) ? r === G.r : G && G.b && G.b.tagName === 'SELECT' ? r.id === 'cab' : (r.aceita ? r.aceita(de) : de !== 'rodape'));   /* [352ª] o <select> só muda de lugar no cabeçalho */

  /* gravar: de (região, chave) para (região, posição) */
  function gravar(de, k, para, antes) {
    const Bd = B(); if (!Bd) return; if (window.Bandejas375 && Bandejas375.cuida(de, k, para)) return Bandejas375.levar(de, k, para, antes);   /* [375ª H] rodapé, faixa dos botões verticais e bandejas */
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
  const GR = () => window.GruposBotoes375;
  function regiaoDoBotao(b) { for (const r of regioes) { if (!regAtiva(r.id)) continue; const c = r.conteiner(); if (c && c !== bandejaFlutuante && c.contains(b) && r.itens(c).indexOf(b) >= 0 && (!r.arrastavel || r.arrastavel(b))) return { r, c, b }; } return null; }
  function limparContagem() {
    if (!G) return; clearTimeout(G.tm); clearTimeout(G.tmA); cancelAnimationFrame(G.raf); if (G.anel) G.anel.remove(); if (G.b) G.b.classList.remove('sa347-segurando', 'sa350-contorno');
    window.removeEventListener('pointermove', moverAntes, true); window.removeEventListener('pointerup', soltarAntes, true); window.removeEventListener('pointercancel', soltarAntes, true);
  }
  function aoPressionar(e) {
    if (G || e.button !== 0 || !e.isPrimary || seg() <= 0) return;
    if (window.SegurarTudo365 && SegurarTudo365.modo() === 'nenhum') return;   /* [365ª] efeito ao segurar: Desligado */
    const b = e.target.closest && e.target.closest('button, select, [role="button"], .btn'); if (!b) return;
    /* [375ª H] botão fora das regiões registradas: o grupo dele é achado na hora (os botões irmãos) — js/grupos-botoes-375.js. Antes qualquer
       botão sem região era "solto na tela" (365ª) e ficava flutuando, como a aba da janela Camadas. */
    const rc = regiaoDoBotao(b) || (GR() && window.SegurarTudo365 && SegurarTudo365.modo() !== 'solto' ? GR().regiaoDe(b) : null); if (!rc) return;
    /* [352ª] "o botão dropdown (com 'Sólido' e 'Wireframe') no cabeçalho não está sendo possível movê-lo com a sistemática de manter pressionado
       por 3s" — a lista nativa abria no mesmo instante e engolia o resto do toque. Agora, num <select>, o pressionar não abre a lista: segurando
       3 s ele vira o cartão como os botões; soltando antes (um clique comum), a lista abre (showPicker, ou o foco + teclado nos navegadores
       sem ele). */
    const ehSel = b.tagName === 'SELECT'; if (ehSel) e.preventDefault();
    G = { b: rc.b || b, r: rc.r, c: rc.c, x0: e.clientX, y0: e.clientY, id: e.pointerId, t0: performance.now(), ms: seg() * 1000, fase: 'contando', sel: ehSel };
    const at = Math.min(atraso() * 1000, G.ms * 0.8), tipo = animTipo();
    G.tmA = setTimeout(() => {   /* a animação só aparece depois do atraso (um clique comum não a vê) */
      if (!G || G.fase !== 'contando' || tipo === 'nenhuma' || !b.isConnected) return;
      G.anel = criarAnel(b, tipo);
      b.classList.add('sa347-segurando'); if (tipo === 'contorno') b.classList.add('sa350-contorno');
      const t1 = performance.now(), dur = Math.max(50, G.ms - at);
      const anima = () => { if (!G || G.fase !== 'contando' || !G.anel) return; if (!G.b.isConnected) { limparContagem(); G = null; return; } const f = Math.min(1, (performance.now() - t1) / dur); G.anel.style.setProperty('--p', f.toFixed(3)); G.raf = requestAnimationFrame(anima); };
      G.raf = requestAnimationFrame(anima);
    }, at);
    G.tm = setTimeout(() => { if (G && G.b && !G.b.isConnected) { limparContagem(); G = null; return; } destacar(); }, G.ms);
    window.addEventListener('pointermove', moverAntes, true); window.addEventListener('pointerup', soltarAntes, true); window.addEventListener('pointercancel', soltarAntes, true);
  }
  /* [375ª H] "Alguns botões estão com um animação diferente. Ao retornar para as configurações de fábrica, todos os botões devem ter a mesma
     animação de quando se está pressionando" — causa: havia TRÊS animações escritas à parte (esta, a dos botões soltos da 365ª e a dos botões
     flutuantes da 362ª, que ignoravam o tipo escolhido nas Configurações). Agora todos usam esta: anel(el) → { parar }. */
  function criarAnel(el, tipo) {
    const rr = el.getBoundingClientRect(), a = document.createElement('div'); a.className = tipo === 'barra' ? 'sa350-barra' : tipo === 'sombra' ? 'sa350-sombra' : 'sa347-anel';
    const m = tipo === 'contorno' ? 4 : 0; Object.assign(a.style, { left: rr.left - m + 'px', top: rr.top - m + 'px', width: rr.width + 2 * m + 'px', height: rr.height + 2 * m + 'px' });
    if (tipo === 'barra') a.appendChild(document.createElement('i')); document.body.appendChild(a); return a;
  }
  function anel(el, ms) {
    const tipo = animTipo(); if (tipo === 'nenhuma') return { parar() {} };
    const a = criarAnel(el, tipo), t1 = performance.now(), dur = Math.max(50, ms); let raf = 0, fim0 = false; if (tipo === 'contorno') el.classList.add('sa350-contorno');
    const anima = () => { if (fim0) return; if (!el.isConnected) { fim0 = true; a.remove(); return; } a.style.setProperty('--p', Math.min(1, (performance.now() - t1) / dur).toFixed(3)); raf = requestAnimationFrame(anima); }; raf = requestAnimationFrame(anima);
    return { parar() { fim0 = true; cancelAnimationFrame(raf); a.remove(); el.classList.remove('sa350-contorno'); } };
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
    if (window.JanelaFirme380) JanelaFirme380.limparSelecao();   /* [380ª, A7] */
    G.fase = 'arrastando'; G.ox = G.x0 - rr.left; G.oy = G.y0 - rr.top; G.origem = rr;
    /* a vaga: mesmo tamanho, no lugar do botão */
    const vaga = document.createElement('div'); vaga.className = 'sa347-vaga'; vaga.style.cssText = 'width:' + rr.width + 'px;min-width:' + rr.width + 'px;height:' + rr.height + 'px;flex:0 0 auto';   /* exatamente do tamanho do botão (a barra não encolhe) */
    const cs = getComputedStyle(b); vaga.style.margin = cs.margin; vaga.style.gridColumn = cs.gridColumn; if (cs.order && cs.order !== '0') vaga.style.order = cs.order;   /* [366ª] o fantasma aparece no lugar do botão mesmo onde ainda há CSS order */ b.parentNode.insertBefore(vaga, b); G.vaga = vaga; G.vagaOrig = { pai: b.parentNode, prox: b };
    /* o cartão: uma cópia que segue o ponteiro (o original fica escondido, intacto) */
    const ca = b.cloneNode(true); ca.removeAttribute('id'); ca.querySelectorAll('[id]').forEach((x) => x.removeAttribute('id')); ca.classList.remove('sa347-segurando'); ca.classList.add('sa347-cartao');
    Object.assign(ca.style, { left: rr.left + 'px', top: rr.top + 'px', width: rr.width + 'px', height: rr.height + 'px' }); document.body.appendChild(ca); G.cartao = ca; if (b.classList.contains('v3d-objcat-tab')) ca.style.setProperty('transform', 'rotate(180deg) scale(1.08)', 'important');
    b.style.display = 'none'; G.dispAnt = '';
    const bar = barra(); if (bar) bar._arrastando347 = true; const g = B() && B().grade(); if (g) g._arrastando347 = true;
    try { G_ord0 = { cabOrdem347: bar ? [...bar.children].map((x) => B().chaveCab(x)).filter(Boolean) : null, ferrOrdem347: g ? (g._ordem347 || [...g.children].filter((x) => x.classList.contains('v3d-ferr-btn')).map((x) => B().chave(x))).slice() : null }; } catch (er) { G_ord0 = {}; }   /* [349ª] para o Ctrl+Z */
    /* Ferramentas fechadas: bandeja flutuante */
    /* [348ª] "O botão lateral direito do 'Ver em 3D' deve ser expandido e o botão vertical 'Ferramentas' deve ser selecionado. Como se tivesse
     * clicado ali para aparecer os botões." — abre o painel (o mesmo do "+") já na aba Ferramentas; a bandeja flutuante fica só de reserva */
    /* [375ª H] "ao destacar um botão do cabeçalho deve ser possível depositá-lo na bandeja do canto inferior direito, no botão lateral direito
       ('+'), ao levar o cursor do mouse até o botão lateral direito, ele deve abrir" — a bandeja do canto aparece logo e o ＋ só abre quando o
       cartão passa por ele (js/bandejas-375.js). Antes (348ª) o painel abria sozinho e a bandeja do canto quase nunca aparecia. */
    if (/^(cab|v3d-rodape|bdj:)/.test(G.r.id) && !(G.r.soAqui && G.r.soAqui(b)) && regAtiva('ferr') && !visivel(B() && B().grade()) && !bandejaFlutuante) { bandejaFlutuante = document.createElement('div'); bandejaFlutuante.className = 'sa347-bandeja'; document.body.appendChild(bandejaFlutuante); }
    salientar();
    G.info = document.createElement('div'); G.info.className = 'sa347-info'; document.body.appendChild(G.info);
    /* [374ª D] carimbo com os comandos + áreas de soltar "Origem de fábrica"/"Cancelar" (celular sem teclado) */
    try { CarimboArraste374.mostrar({ nome: nomeDe(b), soltar: window.SegurarTudo365 && SegurarTudo365.modo() === 'solto' && !G.r.semSoltar ? 'no lugar marcado de um grupo, ou solto naquele ponto da tela' : 'no retângulo verde de um grupo (fora de um grupo ele volta para o lugar)', origem: () => paraOrigem(), cancelar: () => cancelar() }); } catch (er) { /* ignora */ }
    try { CarimboArraste374.desviar(); } catch (er) { /* ignora */ }
    G.alvo = { r: G.r, c: G.c }; G.W = rr.width; G.H = rr.height;
setTimeout(salientar, 260);   /* um painel pode ter acabado de abrir */
    try { navigator.vibrate && navigator.vibrate(18); } catch (er) { /* ignora */ }
    window.addEventListener('pointermove', mover, true); window.addEventListener('pointerup', soltar, true); window.addEventListener('pointercancel', cancelar, true); window.addEventListener('keydown', tecla, true);
    mover({ clientX: G.xa != null ? G.xa : G.x0, clientY: G.ya != null ? G.ya : G.y0, pointerId: G.id });
  }
  /* [375ª H] todas as bandejas que recebem o botão ficam salientes, e os botões delas ganham o contorno azul do próprio tamanho */
  function limparAzul() { document.querySelectorAll('.sa375-azul').forEach((x) => x.classList.remove('sa375-azul')); }
  function salientar() {
    if (!G || G.fase !== 'arrastando') return; const novos = new Set();
    lista().forEach((r) => { const c = r.conteiner(); if (!c) return; const ok = regAtiva(r.id) && aceitaDe(r, G.r.id) && visivel(c); c.classList.toggle('sa347-regiao', ok); if (ok) r.itens(c).forEach((b) => { if (b !== G.b && b !== G.vaga && b !== G.dest) novos.add(b); }); });
    document.querySelectorAll('.sa375-azul').forEach((x) => { if (!novos.has(x)) x.classList.remove('sa375-azul'); }); novos.forEach((x) => x.classList.add('sa375-azul'));
  }
  const nomeDe = (b) => ((b.textContent || '').trim() || (b.title || '').split(/[:.\n]/)[0]).slice(0, 60);
  function info(e) {
    if (!G || !G.info) return; const destino = G.alvo ? G.alvo.r.nome : 'fora (volta para o lugar)';
    const estN = { destacado: 'destacado (fora de um grupo)', 'sobre-grupo': 'sobre o grupo', 'na-vaga': 'na vaga de acomodação', 'na-origem': 'sobre o lugar de origem' }[G.estado367] || G.estado367 || '';
    G.info.innerHTML = '<b>' + nomeDe(G.b).replace(/[<>&]/g, '') + '</b><br>De: ' + G.r.nome + ' → <b>' + destino + '</b>' + (estN ? '<br><span style="opacity:.75">Estado: ' + estN + '</span>' : '') + '<br><span class="k">Soltar</span> ' + (G.alvo ? 'põe aqui' : 'volta para o lugar') + ' · <span class="k">Esc</span> cancela · <span class="k">O</span> origem de fábrica';
    const w = G.info.offsetWidth, h = G.info.offsetHeight; let x = e.clientX + 18, y = e.clientY + 22; if (x + w > innerWidth - 6) x = e.clientX - w - 18; if (y + h > innerHeight - 6) y = e.clientY - h - 22;
    G.info.style.left = x + 'px'; G.info.style.top = y + 'px';
  }
  function regiaoSob(x, y) {
    /* [366ª] regiões uma dentro da outra (a linha 2 do cabeçalho e os grupos do Scripts e do Ver lista simples, dentro dela): vale a mais de
       dentro — a que tem o ponteiro realmente em cima e a menor área; antes a 1ª registrada (a linha inteira) engolia os grupos. */
    let melhor = null, mA = Infinity;
    for (const r of lista()) { if (!regAtiva(r.id) || (G && !aceitaDe(r, G.r.id))) continue; const c = r.conteiner(); if (!c || !visivel(c) || (r.naoAqui && G && r.naoAqui(x, y, G))) continue; const q = c.getBoundingClientRect(); const mx = G && G.W ? Math.max(14, Math.min(48, G.W * 0.75)) : 10, my = G && G.H ? Math.max(10, Math.min(30, G.H * 0.6)) : 10; if (x >= q.left - mx && x <= q.right + mx && y >= q.top - my && y <= q.bottom + my) {   /* [367ª] folga maior: as vagas das EXTREMIDADES (antes do 1º e depois do último) ficam alcançáveis */ const dentro = x >= q.left && x <= q.right && y >= q.top && y <= q.bottom, a = q.width * q.height * (dentro ? 1 : 4); if (a < mA) { mA = a; melhor = { r, c }; } } }
    return melhor;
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
    irmaos.forEach((x) => { const a = antes.get(x), d = x.getBoundingClientRect(), dx = a.left - d.left, dy = a.top - d.top; if (!dx && !dy) return; algum = true; x.style.transition = 'none'; const t0 = getComputedStyle(x).transform; x.style.transform = 'translate(' + dx + 'px,' + dy + 'px)' + (t0 && t0 !== 'none' && x.classList.contains('v3d-objcat-tab') ? ' ' + t0 : ''); requestAnimationFrame(() => { x.style.transition = 'transform ' + FLIP_MS + 'ms ease'; x.style.transform = ''; setTimeout(() => { x.style.transition = ''; }, FLIP_MS + 30); }); });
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
    /* [365ª] "O espaço que surge para acomodar o botão fica aparecendo e desaparecendo. Faça alguma sistemática por células, de modo que, em
     * uma célula, fique o espaço para acomodar o botão de acordo com a posição da área do botão que está sendo deslocado." — as CÉLULAS (o
     * retângulo de cada botão e o da vaga de origem) são medidas UMA vez, quando o ponteiro entra na região, sem a vaga de destino; o lugar
     * é decidido sempre por essas células paradas. A vaga de destino entrar/sair e os vizinhos deslizando não mudam mais a conta → o
     * espaço não pisca. As células são medidas de novo só ao mudar de região ou se a região rolar. */
    const itens = rs.r.itens(rs.c).filter((b) => b !== G.b && b !== G.vaga && b !== G.dest);
    const rolagem = rs.c.scrollLeft + ':' + rs.c.scrollTop;
    if (!G.celulas || G.celulas.c !== rs.c || G.celulas.rol !== rolagem || G.celulas.n !== itens.length) {
      const d0 = G.dest, p0 = d0 && d0.parentNode, n0 = d0 && d0.nextSibling; if (p0) d0.remove();
      const tr = itens.map((b) => [b, b.style.transform, b.style.transition]); tr.forEach(([b]) => { b.style.transition = 'none'; b.style.transform = 'none'; });
      G.celulas = { c: rs.c, rol: rolagem, n: itens.length, R: itens.map((b) => ({ b, q: b.getBoundingClientRect() })), vq: G.vaga.parentNode === rs.c ? G.vaga.getBoundingClientRect() : null };
      tr.forEach(([b, t, tt]) => { b.style.transform = t; b.style.transition = tt; }); if (p0) p0.insertBefore(d0, n0);
    }
    const R = G.celulas.R, vq = G.celulas.vq;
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
    lista().forEach((r) => { const c = r.conteiner(); if (c) c.classList.toggle('sa347-alvo', !!(rs && rs.c === c)); });
    try { if (window.Bandejas375) Bandejas375.sobre(e.clientX, e.clientY, G); } catch (er) { /* ignora */ }
    if (rs) {
      let parado = false;
      if (G.dest && G.dest.parentNode === rs.c) { const dq = ret(G.dest); if (e.clientX >= dq.left - 1 && e.clientX <= dq.right + 1 && e.clientY >= dq.top - 1 && e.clientY <= dq.bottom + 1) parado = true; }   /* [349ª] em cima da própria vaga de destino: fica como está */
      if (!parado && G.mud && (Math.hypot(e.clientX - G.mud.x, e.clientY - G.mud.y) < 12 || performance.now() - (G.mud.t || 0) < 220)) { parado = true; if (performance.now() - (G.mud.t || 0) < 220) { const S0 = G; clearTimeout(S0.tRe367); S0.tRe367 = setTimeout(() => { if (G === S0 && S0.fase === 'arrastando' && S0.ultEv) mover(S0.ultEv); }, 240); } }   /* [367ª] o ponteiro parou durante a folga: reavalia logo depois (antes a vaga ficava no lugar anterior até mexer de novo) */   /* [363ª] "os espaços para ele ser acomodado ficavam pulando rapidamente": mais folga (12 px e 220 ms) entre uma troca e outra */                                                             /* [349ª] depois de uma troca, só outra se o ponteiro andar */
      if (!G.trava && !parado) {
        const L = lugar(rs, e.clientX, e.clientY), antesPai = G.dest && G.dest.parentNode, antesProx = G.dest && G.dest.nextSibling;
        if (L.origem) { if (G.dest && G.dest.parentNode) { const c0 = G.dest.parentNode; flip(c0, () => G.dest.remove()); } G.lugar = null; }
        else {
          if (!G.dest) { G.dest = document.createElement('div'); G.dest.className = 'sa347-vaga sa347-destino'; G.dest.style.cssText = 'width:' + G.W + 'px;min-width:' + G.W + 'px;height:' + G.H + 'px;flex:0 0 auto'; }
          { const T = (rs.r.vaga375 && rs.r.vaga375(G)) || { w: G.W, h: G.H }; G.dest.style.width = G.dest.style.minWidth = T.w + 'px'; G.dest.style.height = T.h + 'px'; }   /* [375ª H] a faixa dos botões verticais é mais estreita que um botão comum */
          const ref = L.ref && L.ref.parentNode === rs.c ? L.ref : null;
          if (G.dest.parentNode !== rs.c || G.dest.nextSibling !== ref) {
            if (G.dest.parentNode && G.dest.parentNode !== rs.c) { const c0 = G.dest.parentNode; flip(c0, () => G.dest.remove()); }
            flip(rs.c, () => rs.c.insertBefore(G.dest, ref));
          }
          G.lugar = { c: rs.c };
        }
        if ((G.dest && G.dest.parentNode) !== antesPai || (G.dest && G.dest.nextSibling) !== antesProx) G.mud = { x: e.clientX, y: e.clientY, t: performance.now() };
      }
      G.alvo = rs;
    } else { G.alvo = null; if (G.dest && G.dest.parentNode && !G.trava) { const c0 = G.dest.parentNode; flip(c0, () => G.dest.remove()); } }
    G.estado367 = !rs ? 'destacado' : (G.dest && G.dest.parentNode === rs.c) ? 'na-vaga' : (G.vaga && G.vaga.parentNode === rs.c && !G.lugar) ? 'na-origem' : 'sobre-grupo';
    salientar(); info(e);
    try { CarimboArraste374.sob(e.clientX, e.clientY); } catch (er) { /* ignora */ }
  }
  /* [367ª] "Deve aparecer o ghost de acomodação nas extremidades, além de entre os demais botões de cada grupo. Monte uma sistemática por
     estados, as regiões de acomodação devem ser usadas para flipar os botões entre si dentro do grupo. Uma dessas posições é o ghost de
     acomodação do botão (quando o botão destacado estiver próximo)." — ESTADOS do gesto: ocioso → contando (segurando) → destacado (cartão
     fora de um grupo) → sobre-grupo → na-vaga (o ghost de acomodação abriu entre/na ponta dos botões; os vizinhos flipam) ou na-origem →
     soltando (grava) / voltando (Esc ou fora). Com o cartão sobre um grupo, TODAS as posições possíveis aparecem como marcas tracejadas finas:
     antes do 1º botão, entre cada par e depois do último (as extremidades também). A marca mais perto do cartão vira o ghost de acomodação
     (do tamanho do botão) e os outros botões deslizam (FLIP) para abrir o lugar. As marcas são desenhadas por cima (não mexem no layout). */
/* [375ª H] as marcas finas entre os botões deram lugar aos contornos do tamanho dos botões (salientar) */
  function tecla(e) { if (e.key === 'Escape' && G) { e.preventDefault(); e.stopPropagation(); cancelar(); } else if (G && G.fase === 'arrastando' && window.CarimboArraste374 && CarimboArraste374.ehTeclaO(e)) { e.preventDefault(); e.stopPropagation(); paraOrigem(); } }
  /* [374ª D] "Um outro botão de comando deve ser o 'O', que servirá para voltar para a origem. Essa origem é a origem de fábrica não a última
     posição em que estava." — cada região diz como esquecer a posição personalizada de um botão (r.origem); a do cabeçalho do 3D e das
     Ferramentas tira o botão das listas noCabecalho347/naFerr347/cabOrdem347/ferrOrdem347 (volta ao lado e à ordem de fábrica). O ponto
     "solto na tela" (SegurarTudo365) também é esquecido. Ctrl+Z desfaz (History). */
  function origemCabFerr(k) {
    const c = cfg(), mud = {}, ant = {};
    const tira = (chaveCfg, v) => { const L = Array.isArray(c[chaveCfg]) ? c[chaveCfg] : null; if (!L || L.indexOf(v) < 0) return; ant[chaveCfg] = L.slice(); mud[chaveCfg] = L.filter((x) => x !== v); };
    const base = k.replace(/^(cab:|id:|alvo:)/, '');
    tira('noCabecalho347', base); tira('naFerr347', base); tira('cabOrdem347', k); tira('cabOrdem347', 'cab:' + base); tira('cabOrdem347', 'id:' + base); tira('ferrOrdem347', k); tira('ferrOrdem347', base); tira('ferrOrdem347', 'alvo:' + base);
    if (!Object.keys(mud).length) return Promise.resolve(false);
    try { if (window.History && History.push) History.push({ label: '↩️ botão na origem de fábrica', undo: () => setCfg(ant), redo: () => setCfg(mud) }); } catch (e) { /* ignora */ }
    return Promise.resolve(setCfg(mud)).then(() => true);
  }
  function paraOrigem() {
    const S = G; if (!S || S.fase !== 'arrastando') return; S.fase = 'soltando'; fim();
    const k = S.r.chave(S.b), b = S.b, nm = nomeDe(b);
    if (S.dest && S.dest.parentNode) S.dest.remove(); limparVagas(S);
    try { if (window.SegurarTudo365 && SegurarTudo365.esquecer) SegurarTudo365.esquecer(b); } catch (e) { /* ignora */ }
    Promise.resolve(S.r.origem ? S.r.origem(k, b) : (S.r.id === 'cab' || S.r.id === 'ferr') ? origemCabFerr(k) : false).catch(() => false).then(() => {
      try { const V = V3(); if (S.r.id === 'cab' || S.r.id === 'ferr') { if (V && V._renderFerramentasPanel) V._renderFerramentasPanel(); if (B() && B().ordenarCab && barra()) B().ordenarCab(barra()); } } catch (e) { /* ignora */ }
      try { Utils.toast('↩️ "' + nm + '" voltou para a origem de fábrica (Ctrl+Z desfaz).', { type: 'success', duration: 3500 }); } catch (e) { /* ignora */ }
    });
  }
  function fim() {
    window.removeEventListener('pointermove', mover, true); window.removeEventListener('pointerup', soltar, true); window.removeEventListener('pointercancel', cancelar, true); window.removeEventListener('keydown', tecla, true);
    document.querySelectorAll('.sa347-regiao').forEach((c) => c.classList.remove('sa347-regiao', 'sa347-alvo'));
    const bar = barra(); if (bar) bar._arrastando347 = false; const g = B() && B().grade(); if (g) g._arrastando347 = false;
    if (G && G.info) G.info.remove();
    try { CarimboArraste374.esconder(); } catch (er) { /* ignora */ }
    limparAzul(); try { if (window.Bandejas375) Bandejas375.fim(); } catch (er) { /* ignora */ } if (G) G.estado367 = 'soltando';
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
    /* [374ª D] soltou sobre uma área do carimbo */
    try { const z = e && CarimboArraste374.sob(e.clientX, e.clientY, false); if (z === 'origem') { paraOrigem(); return; } if (z === 'cancelar') { cancelar(); return; } } catch (er) { /* ignora */ }
    const S = G; S.fase = 'soltando'; fim();
    /* [365ª] com o efeito "solto na tela" (padrão), soltar FORA de uma região deixa o botão naquele ponto da tela, como a pílula do gravador */
    /* [367ª] "O botão não deve ficar solto em qualquer lugar" (rodapé do Ver em 3D): regiões com semSoltar nunca deixam o botão solto na tela */
    if (!S.alvo && window.SegurarTudo365 && SegurarTudo365.modo() === 'solto' && S.cartao && !S.r.semSoltar) { const q = S.cartao.getBoundingClientRect(); S.cartao.style.transform = 'none'; limparVagas(S); SegurarTudo365.fixar(S.b, q.left, q.top, true); return; }
    if (!S.alvo || !S.dest || !S.dest.parentNode) { voltar(S); return; }   /* fora, ou sobre a própria origem: volta para o lugar */
    const para = S.alvo.r.id, dest = S.dest.parentNode; let antes = null;
    for (let x = S.dest.nextElementSibling; x; x = x.nextElementSibling) { if (x === S.b || x === S.vaga) continue; const kx = S.alvo.r.chaveVizinho ? S.alvo.r.chaveVizinho(x) : para === 'cab' ? B().chaveCab(x) : (x.classList.contains('v3d-ferr-btn') ? B().chave(x) : null); if (kx) { antes = kx; break; } }
    const k = S.r.chave(S.b), vr = S.dest.getBoundingClientRect(); G_nome = nomeDe(S.b);
    deslizarPara(vr, () => {
      if (para === S.r.id && dest !== bandejaFlutuante) dest.insertBefore(S.b, S.dest);   /* mesma região: o botão vai para o lugar já (sem esperar a gravação) */
      limparVagas(S); if (S.alvo.r.gravar) S.alvo.r.gravar(k, antes, S.r.id, S.b); else gravar(S.r.id, k, para, antes);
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
    if (!s) { const sh = document.querySelector('.mapconfig-sheet--2d'); if (sh && !sh.querySelector('#mc-segurar350')) { const ref = sh.querySelector(':scope > .mapconfig-section'); if (ref) { const n = document.createElement('div'); n.className = 'mapconfig-section'; n.id = 'mc-segurar350'; n.innerHTML = '<h4>✋ Segurar um botão para reposicionar</h4><span class="d" style="display:block;margin-bottom:4px">Vale em todos os botões: cada um anda dentro do grupo dele; no Ver em 3D, também entre as bandejas (cabeçalho, Ferramentas, rodapé e o ＋ lateral).</span>'; ref.parentNode.insertBefore(n, ref.nextSibling); } } s = document.getElementById('mc-segurar350'); }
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

  window.SegurarArrastar347 = { anel, salientar, limparAzul, nomeDe, regiaoDoBotao, estado: () => (G ? (G.fase === 'contando' ? 'contando' : G.estado367 || G.fase) : 'ocioso'), regioes, registrar, gravar, cancelar, controla: (b) => !!(seg() > 0 && regiaoDoBotao(b)), _estado: () => (G ? { fase: G.fase, regiao: G.r.id, alvo: G.alvo && G.alvo.r.id } : null) };
})();
