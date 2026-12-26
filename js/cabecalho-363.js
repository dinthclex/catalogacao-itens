/* js/cabecalho-363.js — [363ª, lote A] CABEÇALHO DO MAPA 2D: 1ª LINHA FIXA, BOTÕES NAS OUTRAS LINHAS, LINHA DA DESCRIÇÃO DA FERRAMENTA,
 * NOME DO MAPA COM LARGURA E DESLOCAMENTO, FERRAMENTAS COM FOCO E ROLAGEM PRESERVADOS (window.Cabecalho363)
 *
 * Pedidos (verbatim, resumidos; texto completo em claude/rodada-363-pedido.md):
 *  • "A ordem dos botões do cabeçalho do mapa 2D, na primeira linha deve ser: 'voltar', 'modo', 'configurações 2D', 'Posição do personagem', 'Ver
 *    em 3D' e 'Nome do mapa atual'. Já defina esta ordem na estrutura carregada" · "Na linha de cima, somente deve ter os botões [...]. Os demais
 *    botões devem ser distribuídos nas outras duas linhas." — a ordem está no próprio modelo (js/cards/map-dynamic-cards.js); 👁️🔔⚙️❓🔀,
 *    💾 Salvar e o indicador moram em #tbm-dir363, à direita da 2ª linha (no Modo Navegação, na linha da navegação). Botões que outros módulos
 *    ainda ponham na 1ª linha vão para lá (a não ser que o próprio usuário os tenha posto ali pelo editor do cabeçalho).
 *  • "Quando um botão é selecionado na janela 'Ferramentas', no cabeçalho aparece uma descrição. Essa descrição deve aparecer em uma quarta linha
 *    fina [...] Nas 'configurações 2D', deve ter algumas opções de aonde essa descrição pode aparecer [...] largura [...] animado [...] (ficando
 *    1s parado no fim, 1s parado no início e retornando o ciclo de deslocamento). Tudo deve ser configurável."
 *  • "deve ter uma opção sobre a largura de apresentação do nome do mapa [...] ficar se deslocando [...] parado no início, parado no final [...]
 *    velocidade [...] Por padrão, deve haver uma limitação na largura e ficar deslocando."
 *  • "No cabeçalho, ao se selecionar uma ferramenta [...] aparece 'Ferramenta atual', um traço vertical, o ícone e o nome da ferramenta. Deve ser
 *    assim para todas as ferramentas [...] Todos devem ter alguma descrição." — ferramenta sem rótulo (ex.: Piso) ganha o rótulo; as que abrem
 *    outra tela ficam destacadas e com a descrição na linha.
 *  • "ao se clicar em uma ferramenta [...] ele deve receber o foco e o destaque [...] A rolagem e a seleção da ferramenta devem ser preservadas"
 *  • "o botão 'Copiar/colar com terreno' [...] deve ficar ao lado do botão 'Colar com as portas e janelas'" · "está aparecendo 'undefined' [...]
 *    Faça uma busca e tratamento em casos em todo o mapa 2D" — varredura: título/texto com "undefined" vira "—" (e fica anotado em
 *    Cabecalho363.undefinedVistos).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  if (window.Cabecalho363) return;
  const LS_D = 'desc363', LS_N = 'nome363', LS_F = 'ferr363';
  try { if (!localStorage.getItem('intel366mig')) { localStorage.setItem('intel366mig', '1'); const d0 = JSON.parse(localStorage.getItem('desc363') || 'null'); if (d0 && (d0.lugar === 'linha' || !d0.lugar)) { d0.lugar = 'inteligente-rodape'; localStorage.setItem('desc363', JSON.stringify(d0)); } } } catch (e) { /* ignora */ }
  const ler = (k, pad) => { try { return Object.assign({}, pad, JSON.parse(localStorage.getItem(k) || '{}') || {}); } catch (e) { return Object.assign({}, pad); } };
  const gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignora */ } };
  /* [366ª] "uma linha inteligente, onde a descrição da ferramenta e as informações do objeto se alternem em uma única linha (o padrão é no rodapé;
     pode ser no cabeçalho); opção de manter as linhas separadas como atual" — lugares 'inteligente-rodape' (padrão) e 'inteligente-cabecalho'. */
  const PAD_D = { lugar: 'inteligente-rodape', intelModo: 'substituir', volta: 'pular', alternar: 5, altura: 18, largura: 0, fonte: 11.5, animar: true, pausaIni: 1, pausaFim: 1, vel: 45, x: 50, y: 12 };
  const PAD_N = { largura: 180, animar: true, pausaIni: 1.2, pausaFim: 1.2, vel: 30, volta: 'pular' };   /* [364ª, A] volta: 'pular' (padrão) | 'animar' */
  const MV = () => window.MapView;
  const vis = (el) => !!(el && el.isConnected && el.getClientRects().length);

  const css = document.createElement('style'); css.id = 'cab363-css';
  css.textContent = '.tbm-dir363{display:inline-flex;gap:4px;align-items:center;margin-left:auto;flex:none}.tbm-dir363:empty{display:none}'
    + '#tbm-row1 .tbm-toggle-cluster+.tbm-dir363{margin-left:6px}'
    + '.tbm-desc363-wrap{min-height:0!important}.tbm-desc363{position:relative;overflow:hidden;white-space:nowrap;display:flex;align-items:center;padding:0 10px;color:var(--text-dim,#9aa4b2);border-top:1px solid rgba(255,255,255,.05)}'
    + '.tbm-desc363-txt,.desc363-txt,.nome363-txt{display:inline-block;white-space:nowrap;will-change:transform}'
    + 'body.desc363-fora #map-toolctx>span.map2d-toolctx-info{display:none!important}'
    + '.desc363-sobre{position:absolute;left:0;right:0;z-index:30;pointer-events:none;overflow:hidden;white-space:nowrap;display:flex;justify-content:center}.desc363-sobre>div{max-width:96%;overflow:hidden;background:rgba(15,23,42,.72);color:#e2e8f0;border-radius:8px;padding:2px 10px}'
    + 'body.intel366 #bbm-selection-readout{display:none!important}body.intel366 #bbm-row-left{flex:1 1 0;min-width:0}body.intel366 #bbm-row-tail{flex:none}.bbm-intel366{flex:1 1 0;min-width:40px;overflow:hidden;white-space:nowrap;display:inline-flex;align-items:center}'
    + '.bbm-desc363{overflow:hidden;white-space:nowrap;padding:1px 10px;color:var(--text-dim,#9aa4b2);border-bottom:1px solid rgba(255,255,255,.06)}'
    + '#tbm-map-nome.nome363{overflow:hidden;white-space:nowrap;display:inline-flex}#tbm-map-nome.nome363>.nome363-vp{overflow:hidden;display:inline-block;vertical-align:middle}'
    + '#map-toolsidebar .ultimo363{outline:2px solid var(--accent,#6aa9ff)!important;outline-offset:-2px;box-shadow:0 0 0 3px rgba(106,169,255,.25)}';
  (document.head || document.documentElement).appendChild(css);

  /* ── deslocamento (marquee) contínuo, ida e volta, com pausas nas pontas: um só laço para todos ── */
  const ROLAM = new Set();
  function rolar(vp, txt, cfgFn) { const r = { vp, txt, cfgFn, t0: performance.now() }; ROLAM.add(r); return r; }
  function quadro(agora) {
    ROLAM.forEach((r) => {
      if (!r.vp.isConnected || !r.txt.isConnected) { ROLAM.delete(r); return; }
      /* [367ª lote 9] as medidas (scrollWidth/clientWidth/visível) eram lidas a CADA quadro: leitura de layout que força o navegador a refazer o
         layout na hora quando a página mudou (galeria aberta: 4,4 ms por quadro só aqui). Agora são lidas no máximo a cada 0,4 s (o transform
         escrito a cada quadro não mexe no layout). */
      const c = r.cfgFn(), tx = r.txt.textContent; if (!r.med || agora - r.med.t > 400 || r.med.tx !== tx) r.med = { t: agora, tx, excesso: Math.max(0, r.txt.scrollWidth - r.vp.clientWidth), vis: vis(r.vp) };
      const excesso = r.med.excesso;
      if (!c.animar || excesso < 2 || !r.med.vis) { if (r.txt.style.transform) r.txt.style.transform = ''; r.t0 = agora; return; }
      /* [364ª, lote A] "em vez de ficar indo e, depois, voltando, ao chegar no fim (e ficar o tempo definido), volta do início (pula) [...] O padrão
         deve ser pular para o início." — c.volta === 'pular': o ciclo termina no fim parado e recomeça do início de uma vez. */
      const pula = c.volta === 'pular', v = Math.max(5, +c.vel || 30), ida = excesso / v * 1000, pI = Math.max(0, +c.pausaIni || 0) * 1000, pF = Math.max(0, +c.pausaFim || 0) * 1000, ciclo = pI + ida + pF + (pula ? 0 : ida);
      const t = (agora - r.t0) % ciclo; let x = 0;
      if (t < pI) x = 0; else if (t < pI + ida) x = (t - pI) / ida * excesso; else if (t < pI + ida + pF) x = excesso; else x = excesso - (t - pI - ida - pF) / ida * excesso;
      r.txt.style.transform = 'translateX(' + (-x).toFixed(1) + 'px)';
    });
    if (!window.Repouso378) requestAnimationFrame(quadro);
  }
  /* [378ª] só quando algum texto não cabe e tem o que deslizar (medido a cada 0,4 s, sem quadro): antes o laço rodava até sem texto nenhum */
  const temQueRolar = () => { let algum = false; const t = performance.now(); ROLAM.forEach((r) => { if (!r.vp.isConnected || !r.txt.isConnected) { ROLAM.delete(r); return; } const tx = r.txt.textContent; if (!r.med || t - r.med.t > 400 || r.med.tx !== tx) r.med = { t, tx, excesso: Math.max(0, r.txt.scrollWidth - r.vp.clientWidth), vis: vis(r.vp) }; const anda = r.cfgFn().animar && r.med.excesso >= 2 && r.med.vis; if (anda) algum = true; else if (r.txt.style.transform) r.txt.style.transform = ''; }); return algum; };
  if (window.Repouso378) Repouso378.laco('textos do cabeçalho', quadro, temQueRolar); else requestAnimationFrame(quadro);

  /* ── 1ª linha: só os 6; o resto para #tbm-dir363 ── */
  const PRIMEIRA = ['tbm-voltar-planta', 'map-navtoggle', 'map-config', 'tbm-sinc333', 'tbm-view3d-btn', 'tbm-map-nome'];
  function primeiraLinha() {
    const row = document.getElementById('tbm-row0'), dir = document.getElementById('tbm-dir363'); if (!row || !dir) return;
    let B = {}; try { B = JSON.parse(localStorage.getItem('barras2d335') || '{}') || {}; } catch (e) { B = {}; }
    [...row.children].forEach((el) => {
      if (PRIMEIRA.indexOf(el.id) >= 0 || /esp362/.test(el.className || '') ) return;
      if (el.id && B[el.id] && B[el.id].para === '#tbm-row0') return;   /* o usuário o pôs ali */
      if (el.tagName === 'SCRIPT' || el.tagName === 'STYLE') return;
      dir.appendChild(el);
    });
    try { if (window.CabecalhoEstavel357 && CabecalhoEstavel357.ordenar) CabecalhoEstavel357.ordenar(row); } catch (e) { /* ignora */ }   /* [368ª] a regra única da ordem */
    /* Modo Navegação: a 2ª linha (desenho) some — o grupo vai para a linha da navegação */
    const M = MV(), nav = M && M._navMode, alvo = nav ? document.querySelector('#tbm-set-nav .topbar-mapa-row') : document.getElementById('tbm-row1');
    if (alvo && dir.parentElement !== alvo) alvo.appendChild(dir);
  }
  /* copiar/colar juntos: ⛰️ logo depois de 📋🚪 */
  function copiarJuntos() {
    const row = document.getElementById('tbm-row1'); if (!row) return; const bs = [...row.querySelectorAll('button')];
    const pj = bs.find((b) => /portas e janelas/i.test(b.title || '')), ter = bs.find((b) => /terreno/i.test(b.title || '') && /cop|col/i.test(b.title || ''));
    if (pj && ter && pj.nextElementSibling !== ter) pj.after(ter);
  }
  /* "undefined" em títulos e textos do mapa 2D */
  const undefinedVistos = [];
  function semUndefined() {
    const raiz = [document.getElementById('topbar-mapa'), document.getElementById('bottombar-mapa'), document.getElementById('map-toolsidebar'), MV() && MV()._container].filter(Boolean);
    raiz.forEach((r) => r.querySelectorAll('[title*="undefined"]').forEach((el) => { undefinedVistos.push((el.id || el.className || el.tagName) + ': ' + el.title.slice(0, 80)); el.title = el.title.replace(/\bundefined\b/g, '—'); }));
    raiz.forEach((r) => r.querySelectorAll('button,span,label,option').forEach((el) => { if (el.childElementCount || !/\bundefined\b/.test(el.textContent || '')) return; undefinedVistos.push('texto: ' + (el.id || el.className || el.tagName)); el.textContent = el.textContent.replace(/\bundefined\b/g, '—'); }));
    if (undefinedVistos.length > 200) undefinedVistos.splice(0, undefinedVistos.length - 200);
  }

  /* ── ferramenta atual, descrição e foco ── */
  let ultimo = null;   /* { id, quando } — o último botão clicado na janela Ferramentas */
  const grade = () => document.querySelector('#map-toolsidebar .map2d-toolsidebar-grid') || document.getElementById('map-toolsidebar');
  const rotBotao = (b) => String(b.textContent || '').replace(/\s+/g, ' ').trim();
  function ferramentaAtual() {
    const g = grade(); if (!g) return null; const ativa = g.querySelector('.map2d-ptool-btn.active, button.active');
    const u = ultimo && document.getElementById(ultimo.id), acao = u && !u.classList.contains('active') && Date.now() - ultimo.quando < 600000 ? u : null;
    return { ativa, acao };
  }
  function textoDescricao() {
    const M = MV(); if (!M || M._navMode) return '';
    const ctx = document.getElementById('map-toolctx'), f = ferramentaAtual() || {};
    if (f.acao) return rotBotao(f.acao) + ' — ' + (f.acao.title || 'abre a sua tela ou janela') + '   (a ferramenta de desenho continua: ' + (f.ativa ? rotBotao(f.ativa) : '—') + ')';
    let lab = ctx && ctx.querySelector('.map2d-toolctx-label'), info = ctx ? [...ctx.querySelectorAll(':scope > span.map2d-toolctx-info')].map((s) => s.textContent.replace(/\s+/g, ' ').trim()).filter(Boolean).join(' · ') : '';
    const nome = lab ? lab.textContent.trim() : (f.ativa ? rotBotao(f.ativa) : '');
    if (!info && f.ativa) info = (f.ativa.title || '').replace(/\s+/g, ' ').trim();
    return nome ? nome + (info ? ' — ' + info : '') : info;
  }
  function rotuloNaLinha() {   /* "Ferramenta atual | ícone nome" para todas: quem não tem rótulo ganha um */
    const ctx = document.getElementById('map-toolctx'), f = ferramentaAtual(); if (!ctx || !f || !f.ativa) return;
    if (!ctx.querySelector('.map2d-toolctx-label')) { const s = document.createElement('span'); s.className = 'map2d-toolctx-label'; s.dataset.c363 = '1'; s.textContent = rotBotao(f.ativa); ctx.prepend(s); }
  }
  let caixaDesc = null, rolDesc = null, ultLugar = '', ultTxt = '';
  /* texto da seleção (o mesmo do campo do rodapé), para a linha inteligente */
  function textoSelecao() { const s = document.getElementById('bbm-selection-readout'); if (!s || s.classList.contains('hidden')) return ''; const t = s.textContent.replace(/\s+/g, ' ').trim(); return t && t !== '—' ? t : ''; }
  let intelFase = 0, intelT = 0, intelSel = '';
  function textoInteligente(desc, c) {
    const sel = textoSelecao(); if (!sel) { intelFase = 0; return desc; } if (!desc) return '📦 ' + sel;
    /* [367ª] "em vez de as duas informações aparecerem ao mesmo tempo, substituir ao clicar em um objeto [...] Esse deve ser o padrão do app" —
       intelModo 'substituir' (padrão): sem seleção, a ferramenta; com objeto(s) selecionado(s), só a seleção. 'alternar' = como era (troca a cada N s). */
    if (c.intelModo !== 'alternar') { intelFase = 1; intelSel = sel; return '📦 ' + sel; }
    const agora = performance.now(), per = Math.max(1.5, +c.alternar || 5) * 1000;
    if (sel !== intelSel) { intelSel = sel; intelFase = 1; intelT = agora; }   /* selecionou outra coisa: mostra a seleção primeiro */
    else if (agora - intelT > per) { intelFase = 1 - intelFase; intelT = agora; }
    return intelFase ? '📦 ' + sel : '🛠️ ' + desc;
  }
  function descricao() {
    const c0 = ler(LS_D, PAD_D), intel = /^inteligente/.test(c0.lugar), c = intel ? Object.assign({}, c0, { lugar: c0.lugar === 'inteligente-cabecalho' ? 'linha' : 'intel-rodape' }) : c0;
    document.body.classList.toggle('intel366', intel);
    let txt = textoDescricao(); if (intel) txt = textoInteligente(txt, c0);
    document.body.classList.toggle('desc363-fora', c.lugar !== 'ferramenta' && c.lugar !== 'oculta');
    const wrap = document.getElementById('tbm-desc363-wrap'); if (wrap) wrap.style.display = c.lugar === 'linha' && txt ? '' : 'none';
    if (c.lugar !== ultLugar) { ultLugar = c.lugar; ultTxt = ''; if (caixaDesc && caixaDesc.dataset.c363 === 'novo') caixaDesc.remove(); caixaDesc = null; }
    let vp = null, t = null;
    if (c.lugar === 'linha') { vp = document.getElementById('tbm-desc363'); t = vp && vp.querySelector('.tbm-desc363-txt'); if (vp) { vp.style.height = (+c.altura || 18) + 'px'; vp.style.fontSize = (+c.fonte || 11.5) + 'px'; vp.style.maxWidth = +c.largura > 0 ? c.largura + 'px' : ''; } }
    else if (c.lugar === 'intel-rodape') {   /* [366ª] a linha inteligente no rodapé: no lugar do campo da seleção, ocupando o espaço livre */
      const esq = document.getElementById('bbm-row-left'); if (esq && (!caixaDesc || !caixaDesc.isConnected)) { caixaDesc = document.createElement('span'); caixaDesc.id = 'bbm-intel366'; caixaDesc.className = 'bbm-field bbm-intel366'; caixaDesc.dataset.c363 = 'novo'; caixaDesc.innerHTML = '<span class="desc363-txt"></span>'; const ref = document.getElementById('bbm-selection-readout'); if (ref && ref.parentElement === esq) esq.insertBefore(caixaDesc, ref); else esq.appendChild(caixaDesc); }
      vp = caixaDesc; t = vp && vp.firstElementChild; if (vp) { const d = txt ? '' : 'none'; if (vp.style.display !== d) vp.style.display = d; const f = (+c.fonte || 11.5) + 'px'; if (vp.style.fontSize !== f) vp.style.fontSize = f; const mw = +c.largura > 0 ? c.largura + 'px' : ''; if (vp.style.maxWidth !== mw) vp.style.maxWidth = mw; }
    } else if (c.lugar === 'rodape') {
      const bb = document.getElementById('bbm-row-main'); if (bb && (!caixaDesc || !caixaDesc.isConnected)) { caixaDesc = document.createElement('div'); caixaDesc.className = 'bbm-desc363'; caixaDesc.dataset.c363 = 'novo'; caixaDesc.innerHTML = '<span class="desc363-txt"></span>'; bb.parentElement.insertBefore(caixaDesc, bb); }
      vp = caixaDesc; t = vp && vp.firstElementChild; if (vp) { vp.style.display = txt ? '' : 'none'; vp.style.fontSize = (+c.fonte || 11.5) + 'px'; vp.style.maxWidth = +c.largura > 0 ? c.largura + 'px' : ''; }
    } else if (/^sobre/.test(c.lugar)) {
      const M = MV(), host = M && M._container; if (host && (!caixaDesc || !caixaDesc.isConnected)) { caixaDesc = document.createElement('div'); caixaDesc.className = 'desc363-sobre'; caixaDesc.dataset.c363 = 'novo'; caixaDesc.innerHTML = '<div><span class="desc363-txt"></span></div>'; if (getComputedStyle(host).position === 'static') host.style.position = 'relative'; host.appendChild(caixaDesc); }
      if (caixaDesc) { const s = caixaDesc.style; s.top = s.bottom = ''; if (c.lugar === 'sobre-cima') s.top = '4px'; else if (c.lugar === 'sobre-baixo') s.bottom = '6px'; else { s.top = (+c.y || 0) + '%'; s.left = ((+c.x || 50) - 50) + '%'; } s.display = txt ? '' : 'none'; s.fontSize = (+c.fonte || 11.5) + 'px';
        const d = caixaDesc.firstElementChild; d.style.maxWidth = +c.largura > 0 ? c.largura + 'px' : '96%'; vp = d; t = d.firstElementChild; }
    }
    if (!t || !vp) return;
    if (txt !== ultTxt) { ultTxt = txt; t.textContent = txt; t.title = txt; if (rolDesc) rolDesc.t0 = performance.now(); }
    if (!rolDesc || rolDesc.txt !== t) rolDesc = rolar(vp, t, () => ler(LS_D, PAD_D));
  }
  /* nome do mapa: largura máxima e deslocamento */
  let rolNome = null;
  function nomeDoMapa() {
    const b = document.getElementById('tbm-map-nome'); if (!b) return; const c = ler(LS_N, PAD_N);
    let vp = b.querySelector('.nome363-vp');
    if (!vp) { const t0 = b.textContent; b.textContent = ''; b.classList.add('nome363'); vp = document.createElement('span'); vp.className = 'nome363-vp'; const t = document.createElement('span'); t.className = 'nome363-txt'; t.textContent = t0; vp.appendChild(t); b.appendChild(vp); rolNome = null; }
    vp.style.maxWidth = +c.largura > 0 ? c.largura + 'px' : 'none';
    const t = vp.firstElementChild; if (!rolNome || rolNome.txt !== t) rolNome = rolar(vp, t, () => ler(LS_N, PAD_N));
  }
  /* Ferramentas: destaque, foco, rolagem e seleção preservados ao sair e voltar */
  let estadoF = ler(LS_F, { id: '', topo: 0 }), visF = false;
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('#map-toolsidebar button'); if (!b || !b.id || /close/.test(b.id)) return;
    const g = grade(); if (g) g.querySelectorAll('.ultimo363').forEach((x) => x.classList.remove('ultimo363')); b.classList.add('ultimo363');
    try { b.focus({ preventScroll: true }); } catch (er) { /* ignora */ }
    ultimo = { id: b.id, quando: Date.now() }; const sc = rolavel(); estadoF = { id: b.id, topo: sc ? sc.scrollTop : 0 }; gravar(LS_F, estadoF); ultTxt = '';
  }, true);
  function rolavel() { const s = document.getElementById('map-toolsidebar'); if (!s) return null; const cand = [s].concat([...s.querySelectorAll('*')]).filter((x) => x.scrollHeight > x.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(x).overflowY)); return cand[0] || null; }
  function ferramentasVoltar() {
    const s = document.getElementById('map-toolsidebar'), v = vis(s);
    if (v && !visF) {   /* voltou a aparecer: devolve a rolagem e o destaque */
      const sc = rolavel(); if (sc && estadoF.topo) sc.scrollTop = estadoF.topo;
      const b = estadoF.id && document.getElementById(estadoF.id); if (b) { b.classList.add('ultimo363'); try { b.focus({ preventScroll: true }); } catch (e) { /* ignora */ } }
    } else if (v) { const sc = rolavel(); if (sc && Math.abs(sc.scrollTop - (estadoF.topo || 0)) > 1) { estadoF.topo = sc.scrollTop; gravar(LS_F, estadoF); } }
    visF = v;
  }

  /* ── Configurações 2D ── */
  function secao() {
    const ref = document.getElementById('be335-sec'); if (!ref || document.getElementById('c363-sec')) return;
    const d = ler(LS_D, PAD_D), n = ler(LS_N, PAD_N), sec = document.createElement('div'); sec.id = 'c363-sec';
    const num = (k, v, rot, min, max, st, g) => '<label style="display:flex;gap:6px;align-items:center;justify-content:space-between;font-size:12.5px;margin:2px 0"><span>' + rot + '</span><input type="number" data-' + g + '="' + k + '" value="' + v + '" min="' + min + '" max="' + max + '" step="' + st + '" style="width:80px"></label>';
    const ck = (k, v, rot, g) => '<label style="display:flex;gap:6px;align-items:center;font-size:12.5px;margin:2px 0"><input type="checkbox" data-' + g + '="' + k + '"' + (v ? ' checked' : '') + '> ' + rot + '</label>';
    const L = [['inteligente-rodape', 'Linha inteligente no rodapé: ferramenta ou seleção (padrão)'], ['inteligente-cabecalho', 'Linha inteligente no cabeçalho (4ª linha): ferramenta ou seleção'], ['linha', 'Linhas separadas: descrição abaixo do cabeçalho e seleção no rodapé'], ['ferramenta', 'Na linha da ferramenta (como antes)'], ['rodape', 'No rodapé, numa linha própria'], ['sobre-cima', 'Texto sobre o mapa, logo abaixo do cabeçalho'], ['sobre-baixo', 'Texto sobre o mapa, logo acima do rodapé'], ['sobre-livre', 'Texto sobre o mapa, em outra posição (x, y)'], ['oculta', 'Não mostrar']];
    sec.innerHTML = '<h5 class="mc-subtitulo" style="margin-top:12px">🧭 Linha inteligente / descrição da ferramenta (4ª linha do cabeçalho)</h5>'
      + '<label style="display:flex;gap:6px;align-items:center;font-size:12.5px"><span>Onde</span><select data-d="lugar" style="flex:1">' + L.map(([v, t]) => '<option value="' + v + '"' + (d.lugar === v ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label>'
      + num('altura', d.altura, 'Altura da linha (px)', 12, 60, 1, 'd') + num('largura', d.largura, 'Largura do texto (px, 0 = toda)', 0, 3000, 10, 'd') + num('fonte', d.fonte, 'Tamanho da letra (px)', 8, 24, 0.5, 'd')
      + '<label style="display:flex;gap:6px;align-items:center;justify-content:space-between;font-size:12.5px;margin:2px 0" title="Substituir: sem seleção mostra a ferramenta escolhida na janela Ferramentas; ao selecionar objeto(s), mostra só a informação dele(s). Alternar: as duas se revezam a cada tantos segundos."><span>Linha inteligente: ferramenta × seleção</span><select data-d="intelModo"><option value="substituir"' + (d.intelModo !== 'alternar' ? ' selected' : '') + '>A seleção substitui a ferramenta (padrão)</option><option value="alternar"' + (d.intelModo === 'alternar' ? ' selected' : '') + '>Alternar as duas a cada tantos segundos</option></select></label>'
      + num('alternar', d.alternar, 'Linha inteligente: trocar a cada (s) — no modo Alternar', 1.5, 60, 0.5, 'd') + num('x', d.x, 'Posição livre: x (% da largura)', 0, 100, 1, 'd') + num('y', d.y, 'Posição livre: y (% da altura)', 0, 100, 1, 'd')
      + ck('animar', d.animar, 'Deslocar o texto quando não couber', 'd') + '<label style="display:flex;gap:6px;align-items:center;justify-content:space-between;font-size:12.5px;margin:2px 0" title="Pular (padrão): o texto desliza até o fim, para um instante e volta ao início de uma vez (sem animar a volta). Ida e volta: desliza de volta até o início."><span>Ao chegar no fim</span><select data-d="volta"><option value="pular"' + (d.volta !== 'animar' ? ' selected' : '') + '>Pular para o início (padrão)</option><option value="animar"' + (d.volta === 'animar' ? ' selected' : '') + '>Voltar deslizando (ida e volta)</option></select></label>' + num('pausaIni', d.pausaIni, 'Parado no início (s)', 0, 20, 0.1, 'd') + num('pausaFim', d.pausaFim, 'Parado no fim (s)', 0, 20, 0.1, 'd') + num('vel', d.vel, 'Velocidade (px/s)', 5, 400, 5, 'd')
      + '<h5 class="mc-subtitulo" style="margin-top:10px">🗺️ Nome do mapa no cabeçalho</h5>'
      + num('largura', n.largura, 'Largura máxima (px, 0 = sem limite)', 0, 1200, 10, 'n') + ck('animar', n.animar, 'Deslocar o nome quando não couber', 'n') + '<label style="display:flex;gap:6px;align-items:center;justify-content:space-between;font-size:12.5px;margin:2px 0" title="Pular: parado no fim pelo tempo definido, o nome volta ao início de uma vez (sem animar a volta). Ida e volta: desliza de volta até o início."><span>Ao chegar no fim</span><select data-n="volta"><option value="pular"' + (n.volta !== 'animar' ? ' selected' : '') + '>Pular para o início (padrão)</option><option value="animar"' + (n.volta === 'animar' ? ' selected' : '') + '>Voltar deslizando (ida e volta)</option></select></label>' + num('pausaIni', n.pausaIni, 'Parado no início (s)', 0, 20, 0.1, 'n') + num('pausaFim', n.pausaFim, 'Parado no fim (s)', 0, 20, 0.1, 'n') + num('vel', n.vel, 'Velocidade (px/s)', 5, 400, 5, 'n');
    ref.parentNode.insertBefore(sec, ref.nextSibling);
    sec.addEventListener('change', (e) => { const i = e.target, k = i.dataset.d || i.dataset.n; if (!k) return; const qual = i.dataset.d ? LS_D : LS_N, pad = i.dataset.d ? PAD_D : PAD_N, c = ler(qual, pad);
      c[k] = i.type === 'checkbox' ? i.checked : i.tagName === 'SELECT' ? i.value : +i.value; gravar(qual, c); ultTxt = ''; ultLugar = ''; });
  }

  /* Mapa › Fotos: "o botão 'Baixar todas as fotos...', assim como os demais botões, deve ficar como o mais à direita e ir para uma segunda linha se
     preciso" — os botões novos (Mover/Editar orb) entravam depois dele; ele volta a ser o último, na última coluna */
  function fotosBaixar() { const c = document.getElementById('ambphotos-controls'), d = document.getElementById('ambphotos-download-all'); if (!c || !d) return; if (c.lastElementChild !== d) c.appendChild(d); if (d.style.gridColumnEnd !== '-1') { d.style.gridColumnEnd = '-1'; } }
  function passo() { try { fotosBaixar(); } catch (e) { /* ignora */ } try { primeiraLinha(); copiarJuntos(); rotuloNaLinha(); descricao(); nomeDoMapa(); ferramentasVoltar(); secao(); } catch (e) { /* ignora */ } }
  setInterval(passo, 400);
  setInterval(() => { try { semUndefined(); } catch (e) { /* ignora */ } }, 1500);
  window.Cabecalho363 = { passo, textoDescricao, undefinedVistos, config: () => ({ desc: ler(LS_D, PAD_D), nome: ler(LS_N, PAD_N) }), PRIMEIRA };
})();
