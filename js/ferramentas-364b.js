/* js/ferramentas-364b.js — [364ª, lote B] JANELA "FERRAMENTAS" (MAPA 2D): SEÇÃO PRÓPRIA, MODO DE EDIÇÃO À PARTE E LAYOUT DO MAPA 2D
 *
 * Pedido (verbatim, trechos): "A janela de ferramentas deve ter essa largura como padrão. Nas 'configurações 2D', deve ser possível definir a
 * largura da janela e a altura, também, habilitar/desabilitar o texto, habilitar/desabilitar os ícones. Nos campos 'Tamanho dos botões' e
 * 'Tamanho do texto', deve ser possível ir de 10% até 500%, podendo digitar o valor de porcentagem. [...] espaçamento entre os botões [...] cantos
 * arredondados ou não, alinhamento horizontal [...] se o texto fica em cima ou em baixo ou vertical em ambos lados ou atrás do ícone ou livre [...] a
 * margem entre o contorno da janela 'Ferramentas' e o contêiner dos botões [...] O Padrão é como a imagem de screenshot."
 * "Tudo que tem a ver com a janela 'Ferramentas' deve ficar em uma seção para ela [...] Deve ter um botão que, quando clicado, a janela de
 * 'configurações 2D' fica ocultada (deve reaparecer [...] na mesma posição de rolagem. Não deve ser reconstruída [...]) e, em um modo à parte, é
 * possível definir todas as configurações da janela 'Ferramentas'. Linhas guia [...] Nesse modo ao se clicar em um botão, deve ser possível
 * configurá-lo individualmente. Deve aparecer só aquele botão em uma representação bem maior [...] Posições de snap devem poder ser ligadas e
 * desligadas. [...] layout simples [...] ou [...] personalizado. Um botão de restaurar [...] 'simples' [...] e 'completo' [...]"
 * "Todo esse controle [...] deve ser possível aplicar em todos os botões ou grupo de botões e janelas do 'mapa 2D' [...] editar todo o layout
 * dessa tela (Mapa 2D)."
 *
 * Como está montado:
 *  • Configurações (localStorage 'ferr364'): tamanho da janela, texto/ícones, posição do texto, alinhamento, espaçamento, margem, cantos, cores,
 *    efeitos (hover/clique) e, por botão, área, ícone, texto, cores, contorno e efeitos. Tudo vira CSS numa <style> (nada é refeito no DOM, só
 *    o ícone de cada botão ganha um <i class="f364-ico"> em volta para poder ser posicionado à parte).
 *  • Configurações 2D › "🧰 Janela Ferramentas": seção própria, simples (títulos e listas), com a distribuição dos botões (arrastar/ocultar/＋).
 *  • "🎛️ Configurar a janela Ferramentas…": esconde as Configurações (o mesmo elemento, sem refazer; volta na mesma rolagem) e liga o modo à
 *    parte: guias tracejadas e alças nas 4 bordas da janela Ferramentas, janela de configurações (Simples | Completo), Snap, Restaurar, Concluir.
 *    Clique num botão da janela Ferramentas → editor daquele botão, ampliado: arraste o ícone e o texto, a alça do canto muda a área.
 *  • "✏️ Editar o layout do mapa 2D": o mesmo tipo de controle para qualquer botão, grupo de botões ou janela do mapa 2D (localStorage
 *    'layout364'): clique para escolher (⬆ sobe para o grupo/janela), e ajuste tamanho, margens, preenchimento, cantos, posição, cores.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  if (window.Ferramentas364) return;
  const LS = 'ferr364', LS_L = 'layout364';
  /* padrão = screenshot (janela de ~147 px de largura, 2 colunas, texto embaixo do ícone, cantos arredondados) */
  const PAD = {
    larg: 147, alt: 480, texto: true, icones: true, posTexto: 'baixo', alinh: 'centro', espaco: 6, margem: 6, raioBtn: 8, raioJan: 10,
    fundoJan: '', bordaJan: '', fundoBtn: '', corTxt: '', bordaBtn: '', padBtn: 6, hovFundo: '', hovEscala: 100, cliqueEscala: 96, sombraBtn: false,
    layout: 'simples', snap: true, vista: 'simples', botoes: {},
  };
  const ler = () => { try { const c = Object.assign({}, PAD, JSON.parse(localStorage.getItem(LS) || '{}') || {}); c.botoes = c.botoes || {}; return c; } catch (e) { return Object.assign({}, PAD, { botoes: {} }); } };
  const gravar = (c) => { try { localStorage.setItem(LS, JSON.stringify(c)); } catch (e) { /* ignora */ } aplicar(); };
  const lerL = () => { try { return JSON.parse(localStorage.getItem(LS_L) || '{}') || {}; } catch (e) { return {}; } };
  const gravarL = (L) => { try { localStorage.setItem(LS_L, JSON.stringify(L)); } catch (e) { /* ignora */ } aplicarLayout(); };
  const F3 = () => window.Ferramentas363;
  const ler3 = () => { try { return JSON.parse(localStorage.getItem('ferrcfg363') || '{}') || {}; } catch (e) { return {}; } };
  const gravar3 = (p) => { const c = Object.assign(ler3(), p); try { localStorage.setItem('ferrcfg363', JSON.stringify(c)); } catch (e) { /* ignora */ } try { F3() && F3().aplicarCss(); } catch (e) { /* ignora */ } };
  const sb = () => document.getElementById('map-toolsidebar'), grade = () => document.querySelector('#map-toolsidebar .map2d-toolsidebar-grid');
  const chave = (b) => (b.dataset.ptool ? '[data-ptool="' + b.dataset.ptool + '"]' : b.id ? '#' + CSS.escape(b.id) : b.dataset.act ? '[data-act="' + b.dataset.act + '"]' : null);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = (m, t) => { try { Utils.toast(m, { type: t || 'info' }); } catch (e) { /* ignora */ } };
  /* [375ª H] foto das configurações ao abrir cada modo: Cancelar, ✕ e Esc voltam a ela */
  const foto = (ks) => ks.map((k) => [k, localStorage.getItem(k)]), voltarFoto = (f) => { let mudou = false; (f || []).forEach(([k, v]) => { if (localStorage.getItem(k) === v) return; mudou = true; try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* ignora */ } }); return mudou; };
  const EDIT = { on: false, pan: null, guias: [], arr: null, bd: null, rol: 0, botao: null };
  const num = (v, d) => (v === '' || v == null || !isFinite(+v) ? d : +v);

  /* ── estilos fixos do módulo ── */
  const css0 = document.createElement('style'); css0.id = 'f364-fixo';
  css0.textContent = '.f364-ui{font:12.5px system-ui,sans-serif;color:#e2e8f0}.f364-pan{position:fixed;z-index:2147483300;background:#0f172a;border:1px solid #38bdf8;border-radius:12px;box-shadow:0 14px 36px rgba(0,0,0,.55);display:flex;flex-direction:column;max-height:86vh}'
    + '.f364-pan .cab{display:flex;gap:6px;align-items:center;padding:8px 10px;border-bottom:1px solid #334155;cursor:move;user-select:none}.f364-pan .cab b{flex:1}.f364-pan .corpo{overflow:auto;padding:8px 10px;display:flex;flex-direction:column;gap:6px}'
    + '.f364-pan button{background:#1e293b;color:#e2e8f0;border:1px solid #475569;border-radius:7px;padding:4px 9px;cursor:pointer;font:inherit}.f364-pan button:hover{background:#334155}.f364-pan button.on{background:#0369a1;border-color:#38bdf8}'
    + '.f364-pan h6{margin:8px 0 2px;font-size:11px;color:#7dd3fc;text-transform:uppercase;letter-spacing:.04em}.f364-pan label{display:flex;gap:6px;align-items:center;justify-content:space-between}.f364-pan label > span:first-child{flex:1}'
    + '.f364-pan input[type=number]{width:64px}.f364-pan input[type=range]{width:110px}.f364-pan select{max-width:170px}.f364-pan .lin{display:flex;gap:6px;flex-wrap:wrap;align-items:center}'
    + 'body.f364-edit #map-toolsidebar{outline:2px dashed #38bdf8!important;outline-offset:3px}body.f364-edit #map-toolsidebar .map2d-toolsidebar-grid>button{outline:1px dashed rgba(56,189,248,.55)!important;cursor:pointer!important}'
    + '.f364-guia{position:fixed;z-index:2147483200;background:rgba(56,189,248,.18);border:1px dashed #38bdf8}.f364-guia:hover,.f364-guia.arr{background:rgba(56,189,248,.45)}.f364-guia.h{cursor:ew-resize;width:10px}.f364-guia.v{cursor:ns-resize;height:10px}'
    + '.f364-palco{position:relative;align-self:center;margin:6px auto 10px;padding:18px;background:repeating-conic-gradient(#1e293b 0 25%,#0f172a 0 50%) 0 0/16px 16px;border-radius:10px}'
    + '.f364-palco .alca{position:absolute;right:-7px;bottom:-7px;width:14px;height:14px;border-radius:3px;background:#38bdf8;cursor:nwse-resize}.f364-palco .f364-ico,.f364-palco button > span{cursor:grab;outline:1px dashed rgba(253,224,71,.6)}'
    + 'body.lay364-on .lay364-alvo{outline:2px solid #f59e0b!important;outline-offset:1px}body.lay364-on .lay364-sel{outline:2px solid #22c55e!important;outline-offset:2px}';
  /* [375ª H] "O texto '🧮 Distribuição dos botões' está muito pequeno." — os títulos da seção eram <h6> sem estilo próprio (0,67 do texto, ~8 px) */
  css0.textContent += '.f364-sec h6{margin:12px 0 2px;font-size:14px;font-weight:700;line-height:1.3;color:var(--text,#e2e8f0)}';
  (document.head || document.documentElement).appendChild(css0);
  const css = document.createElement('style'); css.id = 'f364-dyn'; (document.head || document.documentElement).appendChild(css);
  const cssL = document.createElement('style'); cssL.id = 'lay364-dyn'; (document.head || document.documentElement).appendChild(cssL);

  /* ── ícone de cada botão num <i class="f364-ico"> (para mostrar/ocultar e posicionar à parte) ── */
  function embrulhar() {
    const g = grade(); if (!g) return;
    g.querySelectorAll(':scope > button').forEach((b) => {
      if (b.querySelector(':scope > .f364-ico')) return;
      const nos = [...b.childNodes].filter((n) => (n.nodeType === 3 && n.textContent.trim()) || (n.nodeType === 1 && n.tagName !== 'SPAN'));
      if (!nos.length) return; const i = document.createElement('i'); i.className = 'f364-ico'; b.insertBefore(i, nos[0]); nos.forEach((n) => i.appendChild(n));
    });
  }

  /* ── CSS da janela Ferramentas ── */
  const POS = { baixo: 'column', cima: 'column-reverse', direita: 'row', esquerda: 'row-reverse' };
  const AL = { esquerda: 'flex-start', centro: 'center', direita: 'flex-end' };
  function cssBotao(k, o, E) {
    const S = '#map-toolsidebar ' + k; let s = '', base = '';
    if (o.w) base += 'width:' + o.w + 'px!important;min-width:0!important;'; if (o.h) base += 'height:' + o.h + 'px!important;min-height:0!important;';
    if (o.fundo) base += 'background:' + o.fundo + '!important;'; if (o.cor) base += 'color:' + o.cor + '!important;';
    if (o.bordaEsp != null && o.bordaEsp !== '') base += 'border:' + o.bordaEsp + 'px solid ' + (o.bordaCor || '#2a303a') + '!important;'; else if (o.bordaCor) base += 'border-color:' + o.bordaCor + '!important;';
    if (o.raio != null && o.raio !== '') base += 'border-radius:' + o.raio + 'px!important;'; if (o.pad != null && o.pad !== '') base += 'padding:' + o.pad + 'px!important;';
    if (o.sombra) base += 'box-shadow:0 3px 10px rgba(0,0,0,.45)!important;';
    if (base) s += S + '{' + base + '}';
    if (o.icoTam || o.icoDx || o.icoDy) s += S + ' .f364-ico{' + (o.icoTam ? 'font-size:' + o.icoTam + 'px!important;' : '') + 'position:relative;left:' + (+o.icoDx || 0) + 'px;top:' + (+o.icoDy || 0) + 'px}' + (o.icoTam ? S + ' .f364-ico svg{width:' + o.icoTam + 'px!important;height:' + o.icoTam + 'px!important}' : '');
    if (o.txtTam || o.txtDx || o.txtDy || o.txtPeso) s += S + ' > span{' + (o.txtTam ? 'font-size:' + o.txtTam + 'px!important;' : '') + (o.txtPeso ? 'font-weight:' + o.txtPeso + '!important;' : '') + 'position:relative;left:' + (+o.txtDx || 0) + 'px;top:' + (+o.txtDy || 0) + 'px}';
    if (o.semTexto) s += S + ' > span{display:none!important}'; if (o.semIcone) s += S + ' .f364-ico{display:none!important}';
    if (o.hovFundo || (o.hovEscala && +o.hovEscala !== 100) || o.hovBrilho) s += S + ':hover{' + (o.hovFundo ? 'background:' + o.hovFundo + '!important;' : '') + (o.hovEscala && +o.hovEscala !== 100 ? 'transform:scale(' + (o.hovEscala / 100) + ');' : '') + (o.hovBrilho ? 'filter:brightness(1.25);' : '') + '}';
    if (o.cliqueEscala && +o.cliqueEscala !== 100) s += S + ':active{transform:scale(' + (o.cliqueEscala / 100) + ')!important}';
    void E; return s;
  }
  function aplicar() {
    const c = ler(), c3 = ler3(), E = (num(c3.tamBtn, 100)) / 100, T = (num(c3.tamTxt, 100)) / 100, P = '#map-toolsidebar', G = P + ' .map2d-toolsidebar-grid', B = G + '>button';
    const pers = c.layout === 'personalizado';
    /* [370ª] a largura/altura definitivas vão no próprio CSS (esta <style> já existe antes de a janela ser montada): antes só eram postas no
       style da janela pelo laço de 0,7 s, e por isso ela nascia com a largura natural da grade (~240 px, 2 colunas) e encolhia depois */
    let s = P + '{width:' + Math.round(c.larg) + 'px;height:' + Math.round(c.alt) + 'px;padding:' + c.margem + 'px!important;border-radius:' + c.raioJan + 'px!important;' + (pers && c.fundoJan ? 'background:' + c.fundoJan + '!important;' : '') + (pers && c.bordaJan ? 'border-color:' + c.bordaJan + '!important;' : '') + '}'
      + G + '{gap:' + c.espaco + 'px!important;justify-items:stretch}'
      + B + '{min-width:0!important;border-radius:' + c.raioBtn + 'px!important;padding:' + Math.round(c.padBtn * E) + 'px 3px!important;display:flex!important;flex-direction:' + (POS[c.posTexto] || 'column') + '!important;align-items:' + (/^(baixo|cima)$/.test(c.posTexto) ? AL[c.alinh] : 'center') + '!important;justify-content:' + (/^(direita|esquerda)$/.test(c.posTexto) ? AL[c.alinh] : 'center') + '!important;text-align:' + ({ esquerda: 'left', centro: 'center', direita: 'right' }[c.alinh]) + ';gap:' + (c.posTexto === 'atras' ? 0 : 3) + 'px!important;line-height:1.1;transition:transform .1s,background .12s,filter .12s}'
      + B + ' .f364-ico{font-style:normal;font-size:' + (18 * E).toFixed(1) + 'px;line-height:1;display:inline-flex;align-items:center;justify-content:center}'
      + B + '>span{font-size:' + (9 * T).toFixed(1) + 'px!important;white-space:normal;overflow-wrap:break-word;hyphens:auto}';
    if (c.posTexto === 'atras') s += B + '{display:grid!important;place-items:center!important}' + B + '>*{grid-area:1/1}' + B + ' .f364-ico{opacity:.35;font-size:' + (28 * E).toFixed(1) + 'px}' + B + '>span{z-index:1;font-weight:700;text-shadow:0 1px 3px #000}';
    if (!c.texto) s += B + '>span{display:none!important}';
    if (!c.icones) s += B + ' .f364-ico{display:none!important}';
    if (pers) {
      if (c.fundoBtn) s += B + '{background:' + c.fundoBtn + '!important}'; if (c.corTxt) s += B + '{color:' + c.corTxt + '!important}'; if (c.bordaBtn) s += B + '{border-color:' + c.bordaBtn + '!important}';
      if (c.sombraBtn) s += B + '{box-shadow:0 3px 10px rgba(0,0,0,.45)}';
      if (c.hovFundo || +c.hovEscala !== 100) s += B + ':hover{' + (c.hovFundo ? 'background:' + c.hovFundo + '!important;' : '') + (+c.hovEscala !== 100 ? 'transform:scale(' + c.hovEscala / 100 + ');' : '') + '}';
      if (+c.cliqueEscala !== 100) s += B + ':active{transform:scale(' + c.cliqueEscala / 100 + ')!important}';
      Object.keys(c.botoes).forEach((k) => { s += cssBotao(k, c.botoes[k] || {}, E); });
    } else if (+c.cliqueEscala !== 100) s += B + ':active{transform:scale(' + c.cliqueEscala / 100 + ')}';
    css.textContent = s;
    const p = sb(); if (p && !EDIT.arr) { const W = Math.round(c.larg) + 'px', H = Math.round(c.alt) + 'px'; if (p.style.width !== W) p.style.width = W; if (p.style.height !== H) p.style.height = H; }
  }

  /* o redimensionamento pelas alças da própria janela (Ferramentas363 grava em ferrcfg363.tam): vira a largura/altura daqui */
  function sincronizarTam() {
    const t = ler3().tam; if (!t || !t.w) return; const c = ler(); c.larg = Math.round(t.w); c.alt = Math.round(t.h); gravar3({ tam: null }); gravar(c);
  }
  setInterval(() => { try { embrulhar(); sincronizarTam(); const p = sb(); if (p && !EDIT.arr) { const c = ler(); if (parseInt(p.style.width, 10) !== Math.round(c.larg) || parseInt(p.style.height, 10) !== Math.round(c.alt)) aplicar(); } secao(); } catch (e) { /* ignora */ } }, 700);
  aplicar();

  /* ── controles (usados na seção das Configurações 2D e na janela de configurações do modo à parte) ── */
  /* d: [chave, rótulo, tipo, opções/limites, só no completo?] — chave '3:x' grava em ferrcfg363 (Ferramentas363) */
  const CAMPOS = [
    ['h', '📐 Tamanho da janela'], ['larg', 'Largura (px)', 'n', [60, 1200, 1]], ['alt', 'Altura (px)', 'n', [80, 1600, 1]], ['3:colunas', 'Colunas', 'n', [1, 12, 1]],
    ['3:redimH', 'Redimensionar na horizontal', 'c', null, 1], ['3:redimV', 'Redimensionar na vertical', 'c', null, 1],
    ['h', '🔲 Botões'], ['3:tamBtn', 'Tamanho dos botões (%)', 'p', [10, 500, 1]], ['espaco', 'Espaçamento entre os botões (px)', 'r', [0, 30, 1]], ['margem', 'Margem até o contorno da janela (px)', 'r', [0, 40, 1]],
    ['raioBtn', 'Cantos dos botões (px; 0 = retos)', 'r', [0, 30, 1]], ['raioJan', 'Cantos da janela (px; 0 = retos)', 'r', [0, 30, 1]], ['padBtn', 'Preenchimento dos botões (px)', 'r', [0, 24, 1], 1],
    ['h', '🔤 Texto e ícones'], ['texto', 'Mostrar o texto', 'c'], ['icones', 'Mostrar os ícones', 'c'], ['3:tamTxt', 'Tamanho do texto (%)', 'p', [10, 500, 1]],
    ['posTexto', 'Texto', 's', [['baixo', 'embaixo do ícone (padrão)'], ['cima', 'em cima do ícone'], ['direita', 'ao lado, à direita'], ['esquerda', 'ao lado, à esquerda'], ['atras', 'atrás do ícone (sobreposto)'], ['livre', 'livre (posição por botão)']]],
    ['alinh', 'Alinhamento horizontal', 's', [['esquerda', 'à esquerda'], ['centro', 'centralizado (padrão)'], ['direita', 'à direita']]],
    ['h', '🎨 Visual e efeitos', null, null, 1], ['layout', 'Layout', 's', [['simples', 'simples (só o contêiner com os botões)'], ['personalizado', 'personalizado (cores, efeitos e cada botão)']], 1],
    ['fundoJan', 'Fundo da janela', 'k', null, 1], ['bordaJan', 'Contorno da janela', 'k', null, 1], ['fundoBtn', 'Fundo dos botões', 'k', null, 1], ['corTxt', 'Cor do texto', 'k', null, 1], ['bordaBtn', 'Contorno dos botões', 'k', null, 1],
    ['hovFundo', 'Fundo ao passar o mouse', 'k', null, 1], ['hovEscala', 'Crescer ao passar o mouse (%)', 'r', [90, 130, 1], 1], ['cliqueEscala', 'Afundar no clique (%)', 'r', [80, 110, 1], 1], ['sombraBtn', 'Sombra nos botões', 'c', null, 1],
  ];
  const valor = (k) => { if (k.indexOf('3:') === 0) { const c3 = Object.assign({ redimH: true, redimV: true, tamBtn: 100, tamTxt: 100, colunas: 2 }, ler3()); return c3[k.slice(2)]; } return ler()[k]; };
  function campoHtml(d) {
    const [k, rot, t, o] = d, v = valor(k), id = 'f364c-' + k.replace(':', '_');
    if (k === 'h') return '<h6>' + rot + '</h6>';
    if (t === 'c') return '<label><span>' + rot + '</span><input type="checkbox" data-f364="' + k + '"' + (v ? ' checked' : '') + '></label>';
    if (t === 's') return '<label><span>' + rot + '</span><select data-f364="' + k + '">' + o.map(([a, b]) => '<option value="' + a + '"' + (v === a ? ' selected' : '') + '>' + b + '</option>').join('') + '</select></label>';
    if (t === 'k') return '<label><span>' + rot + '</span><span class="lin"><input type="color" data-f364="' + k + '" value="' + (/^#[0-9a-f]{6}$/i.test(v || '') ? v : '#1e293b') + '"><button type="button" data-f364limpa="' + k + '" title="Voltar ao padrão">↺</button></span></label>';
    if (t === 'n') return '<label><span>' + rot + '</span><input type="number" id="' + id + '" data-f364="' + k + '" min="' + o[0] + '" max="' + o[1] + '" step="' + o[2] + '" value="' + v + '"></label>';
    /* 'p' (porcentagem: faixa + número digitável) e 'r' (faixa + número) */
    return '<label><span>' + rot + '</span><span class="lin"><input type="range" data-f364="' + k + '" min="' + o[0] + '" max="' + o[1] + '" step="' + o[2] + '" value="' + v + '"><input type="number" data-f364="' + k + '" min="' + o[0] + '" max="' + o[1] + '" step="' + o[2] + '" value="' + v + '"></span></label>';
  }
  function definir(k, v) {
    if (k.indexOf('3:') === 0) { const kk = k.slice(2); gravar3({ [kk]: v }); if (kk === 'colunas') { try { F3() && F3().ler && setTimeout(() => window.dispatchEvent(new Event('resize')), 0); } catch (e) { /* ignora */ } } aplicar(); return; }
    const c = ler(); c[k] = v; gravar(c);
  }
  function ligarCampos(raiz) {
    const sync = (k, v, origem) => raiz.querySelectorAll('[data-f364="' + k + '"]').forEach((x) => { if (x !== origem && x.type !== 'checkbox') x.value = v; });
    const ler1 = (t) => { const d = CAMPOS.find((x) => x[0] === t.dataset.f364); if (t.type === 'checkbox') return t.checked; if (t.type === 'color' || t.tagName === 'SELECT') return t.value; let v = +t.value; if (d && d[3] && d[2] !== 's') v = Math.max(d[3][0], Math.min(d[3][1], isFinite(v) ? v : d[3][0])); return v; };
    raiz.addEventListener('input', (e) => { const t = e.target, k = t.dataset && t.dataset.f364; if (!k || t.type === 'checkbox' || t.tagName === 'SELECT') return; const v = ler1(t); sync(k, v, t); definir(k, v); });
    raiz.addEventListener('change', (e) => { const t = e.target, k = t.dataset && t.dataset.f364; if (!k) return; const v = ler1(t); if (t.type === 'number') t.value = v; sync(k, v, t); definir(k, v); });
    raiz.addEventListener('click', (e) => { const b = e.target.closest('[data-f364limpa]'); if (!b) return; e.preventDefault(); definir(b.dataset.f364limpa, ''); });
  }

  /* ── seção nas Configurações 2D ── */
  function secao() {
    const sh = document.querySelector('.mapconfig-sheet--2d'); if (!sh || sh.querySelector('#mc-ferr364')) return;
    const ref = [...sh.querySelectorAll(':scope > .mapconfig-section')].find((s) => /Desempenho do 2D/.test((s.querySelector('h4') || s).textContent || '')); if (!ref) return;
    const s = document.createElement('div'); s.className = 'mapconfig-section'; s.id = 'mc-ferr364';
    s.innerHTML = '<h4>🧰 Janela Ferramentas</h4><p class="d" style="font-size:12px;opacity:.8;margin:0 0 6px">Tamanho, botões, texto e ícones da janela 🧰 Ferramentas do mapa 2D. O botão 🎛️ abre todas as configurações num modo à parte, direto na janela.</p>'
      + '<div class="f364-ui f364-sec" style="display:flex;flex-direction:column;gap:5px">' + CAMPOS.filter((d) => !d[4] && (d[0] === 'h' || /^(larg|alt|3:colunas|3:tamBtn|3:tamTxt|texto|icones|posTexto|alinh)$/.test(d[0]))).map(campoHtml).join('')
      + '<h6>🧩 Avançado</h6><label><span>Espaçamento entre os botões</span><select data-f364="espaco">' + [[0, 'nenhum (colados)'], [3, 'pequeno'], [6, 'médio (padrão)'], [10, 'grande'], [16, 'muito grande']].map(([v, r]) => '<option value="' + v + '"' + (+ler().espaco === v ? ' selected' : '') + '>' + r + '</option>').join('') + '</select></label>'
      + '<label><span>Cantos dos botões</span><select data-f364="raioBtn">' + [[0, 'retos'], [4, 'pouco arredondados'], [8, 'arredondados (padrão)'], [14, 'bem arredondados']].map(([v, r]) => '<option value="' + v + '"' + (+ler().raioBtn === v ? ' selected' : '') + '>' + r + '</option>').join('') + '</select></label>'
      + '<label><span>Cantos da janela</span><select data-f364="raioJan">' + [[0, 'retos'], [10, 'arredondados (padrão)'], [18, 'bem arredondados']].map(([v, r]) => '<option value="' + v + '"' + (+ler().raioJan === v ? ' selected' : '') + '>' + r + '</option>').join('') + '</select></label>'
      + '<label><span>Layout</span><select data-f364="layout"><option value="simples"' + (ler().layout !== 'personalizado' ? ' selected' : '') + '>simples</option><option value="personalizado"' + (ler().layout === 'personalizado' ? ' selected' : '') + '>personalizado</option></select></label>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px"><button type="button" class="btn sm" data-f364a="modo">🎛️ Configurar a janela Ferramentas…</button><button type="button" class="btn secondary sm" data-f364a="rest">↺ Restaurar (como no padrão)</button></div>'
      + '<h6>🧮 Distribuição dos botões</h6><div class="d" style="font-size:11.5px;opacity:.75">Arraste para mudar a ordem; 👁 oculta; ＋ inclui qualquer objeto do catálogo.</div><div id="mc-layout-ferr364"></div><div data-f364="velho"></div></div>';
    ref.parentNode.insertBefore(s, ref);
    /* [375ª H] "como é para o layout do mapa 2D, não deve ficar na seção específica '🧰 Janela Ferramentas'" — seção própria, logo depois */
    const sL = document.createElement('div'); sL.className = 'mapconfig-section'; sL.id = 'mc-lay364';
    sL.innerHTML = '<h4>✏️ Layout do mapa 2D</h4><p class="d" style="font-size:12px;opacity:.8;margin:0 0 6px">Tamanho, posição, cores e visibilidade de qualquer botão, grupo de botões ou janela da tela do mapa 2D. As configurações somem enquanto a tela é editada e voltam no mesmo lugar.</p>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="btn sm" data-f364a="layout">✏️ Editar o layout do mapa 2D…</button><span class="f364-ui"><button type="button" class="btn secondary sm" data-a="restT" data-f364a="layRest" title="Todos os botões, grupos e janelas do mapa 2D como na fábrica">↺ Padrão</button></span></div>';
    ref.parentNode.insertBefore(sL, ref);
    sL.addEventListener('click', (e) => { const a = e.target.closest('[data-f364a]'); if (!a) return; e.preventDefault(); if (a.dataset.f364a === 'layout') Layout.ligar(true); else if (window.confirm('Restaurar o layout de todo o mapa 2D?')) { gravarL({}); toast('↺ Layout do mapa 2D restaurado.'); } });
    ligarCampos(s);
    /* a distribuição (js/botoeslayout.js) e os controles antigos (Ferramentas363: Por botão…, Trocar botões…) moram aqui agora */
    try { const g = s.querySelector('#mc-layout-ferr364'); if (window.BotoesLayout && window.MapView && MapView._ptoolsLayoutBase) BotoesLayout.criar(Object.assign(MapView._ptoolsLayoutBase(), { permanente: true, grid: () => g, htmlBotao: (t) => MapView._ptoolBtnHtml(t, true) })).renderizar(); } catch (e) { /* ignora */ }
    const mover = () => { const v = sh.querySelector('#f363-sec'); if (v && !s.contains(v)) { s.querySelector('[data-f364="velho"]').appendChild(v); v.querySelectorAll('input[type=range],input[type=number],label').forEach((x) => { const l = x.closest('label'); if (l && /Tamanho dos botões|Tamanho do texto|Colunas|Redimensionar/.test(l.textContent)) l.style.display = 'none'; }); const h = v.querySelector('h5'); if (h) h.textContent = '🧰 Mais (por botão e trocar de lugar)'; } };
    mover(); setTimeout(mover, 800); setTimeout(mover, 2000);
    s.addEventListener('click', (e) => { const a = e.target.closest('[data-f364a]'); if (!a) return; e.preventDefault(); const q = a.dataset.f364a; if (q === 'modo') modo(true); else restaurar(); });
    try { const bd = sh.closest('.modal-backdrop') || sh.parentElement; if (bd && bd._mcTocCompletar) bd._mcTocCompletar(); } catch (e) { /* ignora */ }
  }
  function restaurar() {
    if (!window.confirm('Restaurar a janela Ferramentas como no padrão (tamanho, botões, texto, cores e as mudanças de cada botão)?')) return;
    try { localStorage.removeItem(LS); } catch (e) { /* ignora */ } gravar3({ tamBtn: 100, tamTxt: 100, colunas: 2, redimH: true, redimV: true, tam: null });
    aplicar(); document.querySelectorAll('[data-f364]').forEach((x) => { const v = valor(x.dataset.f364); if (v === undefined) return; if (x.type === 'checkbox') x.checked = !!v; else x.value = v; }); toast('↺ Janela Ferramentas restaurada.');
  }

  /* ── modo à parte ── */
  function arrastavel(pan) {
    const cab = pan.querySelector('.cab'); cab.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; const r = pan.getBoundingClientRect(), ox = e.clientX - r.left, oy = e.clientY - r.top; cab.setPointerCapture(e.pointerId);
      const mv = (ev) => { pan.style.left = Math.max(0, Math.min(innerWidth - 60, ev.clientX - ox)) + 'px'; pan.style.top = Math.max(0, Math.min(innerHeight - 30, ev.clientY - oy)) + 'px'; pan.style.right = 'auto'; };
      const up = () => { cab.removeEventListener('pointermove', mv); cab.removeEventListener('pointerup', up); }; cab.addEventListener('pointermove', mv); cab.addEventListener('pointerup', up); });
  }
  function abrirMapaFerr() {
    try { const M = window.MapView; if (M && M._toggleToolsidebar && !M._toolsidebarVisible) M._toggleToolsidebar(true); } catch (e) { /* ignora */ }
    const p = sb(); if (p) p.classList.remove('map2d-toolsidebar-navhidden', 'map2d-toolsidebar-hidden'); return p;
  }
  function cancelarModo() { const m = voltarFoto(EDIT.foto); modo(false); if (!m) return; try { F3() && F3().aplicarCss(); F3() && F3().ligar && F3().ligar(); } catch (e) { /* ignora */ } aplicar(); document.querySelectorAll('[data-f364]').forEach((x) => { const v = valor(x.dataset.f364); if (v === undefined) return; if (x.type === 'checkbox') x.checked = !!v; else x.value = v; }); toast('Fechado sem aplicar: a janela Ferramentas ficou como estava.'); }
  function modo(liga) {
    if (liga && EDIT.on) return; if (!liga && !EDIT.on) return;
    if (liga) {
      const p = abrirMapaFerr(); if (!p) { toast('Abra Mapa › Planta baixa para configurar a janela Ferramentas.', 'warn'); return; }
      EDIT.on = true; EDIT.foto = foto([LS, 'ferrcfg363']); document.body.classList.add('f364-edit');
      /* esconde as Configurações 2D sem refazer: o mesmo elemento volta, na mesma rolagem */
      const sh = document.querySelector('.mapconfig-sheet--2d'); EDIT.bd = sh ? (sh.closest('.modal-backdrop') || sh) : null; if (EDIT.bd) { EDIT.rol = sh.scrollTop; EDIT.sh = sh; EDIT.bdDisp = EDIT.bd.style.display; EDIT.bd.style.display = 'none'; }
      painel(); guias();
    } else {
      EDIT.on = false; document.body.classList.remove('f364-edit'); if (EDIT.pan) EDIT.pan.remove(); EDIT.pan = null; EDIT.guias.forEach((g) => g.remove()); EDIT.guias = []; fecharBotao();
      if (EDIT.bd) { EDIT.bd.style.display = EDIT.bdDisp || ''; const sh = EDIT.sh; if (sh) requestAnimationFrame(() => { sh.scrollTop = EDIT.rol; }); EDIT.bd = null; }
    }
  }
  function painel() {
    if (EDIT.pan) EDIT.pan.remove(); const c = ler();
    const pan = document.createElement('div'); pan.className = 'f364-ui f364-pan'; pan.id = 'f364-pan'; pan.style.cssText = 'right:16px;top:70px;width:min(380px,94vw)';
    const camp = CAMPOS.filter((d) => c.vista === 'completo' || !d[4]);
    pan.innerHTML = '<div class="cab"><b>🎛️ Janela Ferramentas — configurações</b><button type="button" data-v="simples" class="' + (c.vista !== 'completo' ? 'on' : '') + '">Simples</button><button type="button" data-v="completo" class="' + (c.vista === 'completo' ? 'on' : '') + '">Completo</button><button type="button" data-a="cancelar" title="Fechar sem aplicar (Esc)">✕</button></div>'
      + '<div class="corpo">' + camp.map(campoHtml).join('')
      + '<div class="d" style="font-size:11.5px;opacity:.75;margin-top:4px">Arraste as guias azuis nas bordas da janela Ferramentas para mudar a área. Clique num botão da janela para configurá-lo sozinho.</div></div>'
      + '<div class="lin" style="padding:8px 10px;border-top:1px solid #334155"><label style="justify-content:flex-start"><input type="checkbox" data-snap' + (c.snap ? ' checked' : '') + '> 🧲 Snap</label><span style="flex:1"></span><button type="button" data-a="rest">↺ Restaurar</button><button type="button" data-a="cancelar" title="Fecha e volta às configurações de antes de abrir (Esc)">Cancelar</button><button type="button" data-a="ok" title="Fecha e fica com as mudanças" style="background:#0369a1;border-color:#38bdf8">✓ Concluir</button></div>';
    document.body.appendChild(pan); EDIT.pan = pan; arrastavel(pan); ligarCampos(pan);
    pan.addEventListener('click', (e) => { const v = e.target.closest('[data-v]'); if (v) { const c2 = ler(); c2.vista = v.dataset.v; gravar(c2); painel(); return; } const a = e.target.closest('[data-a]'); if (!a) return; if (a.dataset.a === 'ok') modo(false); else if (a.dataset.a === 'cancelar') cancelarModo(); else { restaurar(); painel(); } });
    pan.querySelector('[data-snap]').addEventListener('change', (e) => { const c2 = ler(); c2.snap = e.target.checked; gravar(c2); });
    try { if (window.Janelas351) Janelas351.porCima(pan); } catch (e) { /* ignora */ }
  }
  /* guias nas 4 bordas: arrastar muda largura/altura (snap: de 10 em 10 px e na largura exata das colunas) */
  function guias() {
    EDIT.guias.forEach((g) => g.remove()); EDIT.guias = [];
    ['e', 'w', 's', 'n'].forEach((lado) => {
      const g = document.createElement('div'); g.className = 'f364-guia ' + (lado === 'e' || lado === 'w' ? 'h' : 'v'); g.dataset.lado = lado; document.body.appendChild(g); EDIT.guias.push(g);
      g.addEventListener('pointerdown', (e) => {
        e.preventDefault(); const p = sb(); if (!p) return; const r0 = p.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY; EDIT.arr = lado; g.classList.add('arr'); g.setPointerCapture(e.pointerId);
        const mv = (ev) => {
          const dx = ev.clientX - x0, dy = ev.clientY - y0, snap = ler().snap; let w = r0.width, h = r0.height;
          if (lado === 'e') w = r0.width + dx; if (lado === 'w') { w = r0.width - dx; } if (lado === 's') h = r0.height + dy; if (lado === 'n') h = r0.height - dy;
          if (snap) { w = Math.round(w / 10) * 10; h = Math.round(h / 10) * 10; }
          w = Math.max(60, Math.min(innerWidth - 10, w)); h = Math.max(80, Math.min(innerHeight - 10, h));
          p.style.width = w + 'px'; p.style.height = h + 'px'; if (lado === 'w') p.style.left = (r0.right - w) + 'px'; if (lado === 'n') p.style.top = (r0.bottom - h) + 'px'; posGuias();
        };
        const up = () => { g.removeEventListener('pointermove', mv); g.removeEventListener('pointerup', up); g.classList.remove('arr'); EDIT.arr = null; const r = p.getBoundingClientRect(), c = ler(); c.larg = Math.round(r.width); c.alt = Math.round(r.height); gravar(c);
          if (EDIT.pan) EDIT.pan.querySelectorAll('[data-f364="larg"]').forEach((x) => { x.value = c.larg; }), EDIT.pan.querySelectorAll('[data-f364="alt"]').forEach((x) => { x.value = c.alt; }); };
        g.addEventListener('pointermove', mv); g.addEventListener('pointerup', up);
      });
    });
    posGuias();
  }
  function posGuias() {
    const p = sb(); if (!p || !EDIT.guias.length) return; const r = p.getBoundingClientRect();
    EDIT.guias.forEach((g) => { const l = g.dataset.lado;
      if (l === 'e' || l === 'w') Object.assign(g.style, { left: (l === 'e' ? r.right + 2 : r.left - 12) + 'px', top: r.top + 'px', height: r.height + 'px' });
      else Object.assign(g.style, { top: (l === 's' ? r.bottom + 2 : r.top - 12) + 'px', left: r.left + 'px', width: r.width + 'px' }); });
  }
  setInterval(() => { if (EDIT.on) { posGuias(); if (!sb()) modo(false); } }, 250);
  document.addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; if (EDIT.botao) { fecharBotao(); e.stopPropagation(); } else if (EDIT.on) { cancelarModo(); e.stopPropagation(); } }, true);

  /* clique num botão da janela Ferramentas (no modo) → editor só daquele botão */
  document.addEventListener('click', (e) => {
    if (!EDIT.on) return; const b = e.target.closest && e.target.closest('#map-toolsidebar .map2d-toolsidebar-grid > button'); if (!b) return;
    e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); abrirBotao(b);
  }, true);
  const CB = [
    ['h', 'Área'], ['w', 'Largura (px; vazio = automática)', 'n', [20, 400]], ['h', 'Altura (px)', 'n', [20, 400]], ['pad', 'Preenchimento (px)', 'n', [0, 40]], ['celulas', 'Células', 's', [['1', '1'], ['2', '2 (largo)'], ['4', '4 (grande)']]],
    ['h2', 'Ícone'], ['semIcone', 'Ocultar o ícone', 'c'], ['icoTam', 'Tamanho do ícone (px)', 'n', [6, 120]], ['icoDx', 'Posição X (px)', 'n', [-200, 200]], ['icoDy', 'Posição Y (px)', 'n', [-200, 200]],
    ['h3', 'Texto'], ['semTexto', 'Ocultar o texto', 'c'], ['txtTam', 'Tamanho do texto (px)', 'n', [5, 80]], ['txtPeso', 'Peso', 's', [['', 'normal'], ['600', 'seminegrito'], ['800', 'negrito']]], ['txtDx', 'Posição X (px)', 'n', [-200, 200]], ['txtDy', 'Posição Y (px)', 'n', [-200, 200]],
    ['h4', 'Contorno e cores'], ['fundo', 'Fundo', 'k'], ['cor', 'Cor do texto', 'k'], ['bordaCor', 'Cor do contorno', 'k'], ['bordaEsp', 'Espessura do contorno (px)', 'n', [0, 12]], ['raio', 'Cantos (px)', 'n', [0, 60]], ['sombra', 'Sombra', 'c'],
    ['h5', 'Efeitos'], ['hovFundo', 'Fundo ao passar o mouse', 'k'], ['hovEscala', 'Crescer ao passar o mouse (%)', 'n', [80, 150]], ['hovBrilho', 'Brilhar ao passar o mouse', 'c'], ['cliqueEscala', 'Afundar no clique (%)', 'n', [70, 120]],
  ];
  function fecharBotao() { if (EDIT.botao) { EDIT.botao.remove(); EDIT.botao = null; } }
  function abrirBotao(b) {
    fecharBotao(); const k = chave(b); if (!k) { toast('Este botão não tem uma identificação estável para guardar as mudanças.', 'warn'); return; }
    const c = ler(); if (c.layout !== 'personalizado') { c.layout = 'personalizado'; gravar(c); toast('Layout personalizado ligado (as mudanças por botão valem nele; "simples" volta ao contêiner comum).'); }
    const o = () => ler().botoes[k] || {}, cel = () => String((ler3().celulas || {})[k] || 1);
    const pan = document.createElement('div'); pan.className = 'f364-ui f364-pan'; pan.style.cssText = 'left:' + Math.min(innerWidth - 420, (sb().getBoundingClientRect().right + 20)) + 'px;top:60px;width:min(400px,94vw)';
    const nome = String(b.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 40);
    const campo = ([kk, rot, t, op]) => { if (/^h\d?$/.test(kk) && !t) return '<h6>' + rot + '</h6>'; const v = kk === 'celulas' ? cel() : o()[kk];
      if (t === 'c') return '<label><span>' + rot + '</span><input type="checkbox" data-b="' + kk + '"' + (v ? ' checked' : '') + '></label>';
      if (t === 's') return '<label><span>' + rot + '</span><select data-b="' + kk + '">' + op.map(([a, r]) => '<option value="' + a + '"' + (String(v == null ? '' : v) === a ? ' selected' : '') + '>' + r + '</option>').join('') + '</select></label>';
      if (t === 'k') return '<label><span>' + rot + '</span><span class="lin"><input type="color" data-b="' + kk + '" value="' + (/^#[0-9a-f]{6}$/i.test(v || '') ? v : '#1e293b') + '"><button type="button" data-blimpa="' + kk + '">↺</button></span></label>';
      return '<label><span>' + rot + '</span><input type="number" data-b="' + kk + '" min="' + op[0] + '" max="' + op[1] + '" value="' + (v == null ? '' : v) + '"></label>'; };
    pan.innerHTML = '<div class="cab"><b>🔘 ' + esc(nome || k) + '</b><button type="button" data-x>✕</button></div><div class="corpo"><div class="f364-palco" data-palco></div>'
      + '<div class="d" style="font-size:11.5px;opacity:.75;text-align:center">Arraste o ícone e o texto (contorno amarelo); a alça azul muda a área.</div>' + CB.map(campo).join('') + '</div>'
      + '<div class="lin" style="padding:8px 10px;border-top:1px solid #334155"><label style="justify-content:flex-start"><input type="checkbox" data-snap' + (ler().snap ? ' checked' : '') + '> 🧲 Snap</label><span style="flex:1"></span><button type="button" data-a="rest">↺ Restaurar este botão</button><button type="button" data-a="ok" style="background:#0369a1;border-color:#38bdf8">✓ Pronto</button></div>';
    document.body.appendChild(pan); EDIT.botao = pan; arrastavel(pan);
    const ESC = 3, palco = pan.querySelector('[data-palco]');
    const desenhar = () => { const r = b.getBoundingClientRect(), cl = b.cloneNode(true); cl.removeAttribute('id'); cl.querySelectorAll('[id]').forEach((x) => x.removeAttribute('id')); cl.style.cssText = 'transform:scale(' + ESC + ');transform-origin:0 0;width:' + r.width + 'px;height:' + r.height + 'px;pointer-events:auto';
      palco.innerHTML = ''; const caixa = document.createElement('div'); caixa.style.cssText = 'position:relative;width:' + r.width * ESC + 'px;height:' + r.height * ESC + 'px'; caixa.appendChild(cl); const al = document.createElement('div'); al.className = 'alca'; caixa.appendChild(al); palco.appendChild(caixa);
      /* a cópia ampliada recebe as mesmas regras do botão: o seletor vale para ela por ter os mesmos data-*; fora do #map-toolsidebar, copiamos o estilo calculado */
      const cs = getComputedStyle(b); ['background', 'color', 'border', 'borderRadius', 'padding', 'display', 'flexDirection', 'alignItems', 'justifyContent', 'gap', 'boxShadow', 'fontSize'].forEach((p) => { cl.style[p] = cs[p]; });
      const ci = b.querySelector('.f364-ico'), ii = cl.querySelector('.f364-ico'); if (ci && ii) { const s = getComputedStyle(ci); ['fontSize', 'position', 'left', 'top', 'display'].forEach((p) => { ii.style[p] = s[p]; }); }
      const cs2 = b.querySelector(':scope > span'), ss = cl.querySelector(':scope > span'); if (cs2 && ss) { const s = getComputedStyle(cs2); ['fontSize', 'fontWeight', 'position', 'left', 'top', 'display'].forEach((p) => { ss.style[p] = s[p]; }); }
      arrastarParte(ii, 'ico'); arrastarParte(ss, 'txt'); alca(al, r); };
    const salvar = (p) => { const c2 = ler(); c2.botoes[k] = Object.assign({}, c2.botoes[k] || {}, p); Object.keys(c2.botoes[k]).forEach((x) => { if (c2.botoes[k][x] === '' || c2.botoes[k][x] == null) delete c2.botoes[k][x]; }); gravar(c2); requestAnimationFrame(desenhar); };
    const snapV = (v) => (ler().snap ? (Math.abs(v) < 3 ? 0 : Math.round(v / 2) * 2) : Math.round(v));
    function arrastarParte(el, q) { if (!el) return; el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); const o0 = o(), x0 = e.clientX, y0 = e.clientY, dx0 = +o0[q + 'Dx'] || 0, dy0 = +o0[q + 'Dy'] || 0; el.setPointerCapture(e.pointerId);
      const mv = (ev) => { const dx = snapV(dx0 + (ev.clientX - x0) / ESC), dy = snapV(dy0 + (ev.clientY - y0) / ESC); el.style.left = dx + 'px'; el.style.top = dy + 'px'; el.style.position = 'relative'; el._v = [dx, dy]; };
      const up = () => { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); if (el._v) { salvar({ [q + 'Dx']: el._v[0], [q + 'Dy']: el._v[1] }); atualizarCampos(); } };
      el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); }); }
    function alca(al, r) { al.addEventListener('pointerdown', (e) => { e.preventDefault(); const x0 = e.clientX, y0 = e.clientY; al.setPointerCapture(e.pointerId); const cx = al.parentElement;
      const mv = (ev) => { let w = r.width + (ev.clientX - x0) / ESC, h = r.height + (ev.clientY - y0) / ESC; if (ler().snap) { w = Math.round(w / 2) * 2; h = Math.round(h / 2) * 2; } w = Math.max(20, w); h = Math.max(20, h); cx.style.width = w * ESC + 'px'; cx.style.height = h * ESC + 'px'; const cl = cx.firstElementChild; cl.style.width = w + 'px'; cl.style.height = h + 'px'; al._v = [Math.round(w), Math.round(h)]; };
      const up = () => { al.removeEventListener('pointermove', mv); al.removeEventListener('pointerup', up); if (al._v) { salvar({ w: al._v[0], h: al._v[1] }); atualizarCampos(); } };
      al.addEventListener('pointermove', mv); al.addEventListener('pointerup', up); }); }
    const atualizarCampos = () => pan.querySelectorAll('[data-b]').forEach((x) => { const kk = x.dataset.b, v = kk === 'celulas' ? cel() : o()[kk]; if (x.type === 'checkbox') x.checked = !!v; else if (x.type === 'color') x.value = /^#[0-9a-f]{6}$/i.test(v || '') ? v : '#1e293b'; else x.value = v == null ? '' : v; });
    pan.addEventListener('change', (e) => { const t = e.target, kk = t.dataset && t.dataset.b; if (t.dataset && t.dataset.snap != null) { const c2 = ler(); c2.snap = t.checked; gravar(c2); return; } if (!kk) return;
      if (kk === 'celulas') { const c3 = ler3(), C = Object.assign({}, c3.celulas); if (t.value === '1') delete C[k]; else C[k] = +t.value; gravar3({ celulas: C }); requestAnimationFrame(desenhar); return; }
      salvar({ [kk]: t.type === 'checkbox' ? t.checked : t.type === 'number' ? (t.value === '' ? '' : +t.value) : t.value }); });
    pan.addEventListener('input', (e) => { const t = e.target, kk = t.dataset && t.dataset.b; if (kk && (t.type === 'color' || t.type === 'number')) salvar({ [kk]: t.type === 'number' ? (t.value === '' ? '' : +t.value) : t.value }); });
    pan.addEventListener('click', (e) => { if (e.target.closest('[data-x]')) { fecharBotao(); return; } const l = e.target.closest('[data-blimpa]'); if (l) { salvar({ [l.dataset.blimpa]: '' }); atualizarCampos(); return; } const a = e.target.closest('[data-a]'); if (!a) return;
      if (a.dataset.a === 'ok') fecharBotao(); else { const c2 = ler(); delete c2.botoes[k]; gravar(c2); const c3 = ler3(), C = Object.assign({}, c3.celulas); delete C[k]; gravar3({ celulas: C }); atualizarCampos(); requestAnimationFrame(desenhar); } });
    desenhar(); try { if (window.Janelas351) Janelas351.porCima(pan); } catch (e) { /* ignora */ }
  }

  /* ═════════ layout de todo o mapa 2D: qualquer botão, grupo de botões ou janela ═════════ */
  const Layout = (function () {
    let on = false, pan = null, sel = null, alvo = null;
    const zona = (el) => !!(el && el.closest && el.closest('.map2d-wrap, .topbar-mapa, .bottombar-mapa, #bottombar-mapa, #view .map2d-wrap')) && !el.closest('.f364-ui');
    function seletor(el) {
      if (el.id) return '#' + CSS.escape(el.id); if (el.dataset.ptool) return '[data-ptool="' + el.dataset.ptool + '"]';
      const partes = []; let x = el; while (x && x !== document.body && !x.id) { const p = x.parentElement; if (!p) break; const i = [...p.children].indexOf(x) + 1; partes.unshift(x.tagName.toLowerCase() + ':nth-child(' + i + ')'); x = p; }
      return (x && x.id ? '#' + CSS.escape(x.id) + ' > ' : 'body > ') + partes.join(' > ');
    }
    const nomeDe = (el) => { const t = String(el.title || el.getAttribute('aria-label') || el.textContent || '').replace(/\s+/g, ' ').trim(); return (el.tagName === 'BUTTON' ? '🔘 ' : el.querySelectorAll('button').length > 1 ? '🧩 ' : '🪟 ') + (t.slice(0, 36) || el.className || el.tagName); };
    const P = [['w', 'Largura (px)', [0, 2000]], ['h', 'Altura (px)', [0, 2000]], ['m', 'Margem (px)', [-60, 120]], ['p', 'Preenchimento (px)', [0, 120]], ['gap', 'Espaço entre itens (px)', [0, 80]], ['r', 'Cantos (px)', [0, 80]], ['dx', 'Deslocar X (px)', [-2000, 2000]], ['dy', 'Deslocar Y (px)', [-2000, 2000]], ['esc', 'Escala (%)', [10, 400]], ['op', 'Opacidade (%)', [5, 100]], ['fs', 'Tamanho do texto (px)', [5, 80]]];
    function css1(o) {
      let s = ''; if (o.w) s += 'width:' + o.w + 'px!important;min-width:0!important;'; if (o.h) s += 'height:' + o.h + 'px!important;min-height:0!important;'; if (o.m != null && o.m !== '') s += 'margin:' + o.m + 'px!important;'; if (o.p != null && o.p !== '') s += 'padding:' + o.p + 'px!important;';
      if (o.gap != null && o.gap !== '') s += 'gap:' + o.gap + 'px!important;'; if (o.r != null && o.r !== '') s += 'border-radius:' + o.r + 'px!important;'; if (o.dx || o.dy || (o.esc && +o.esc !== 100)) s += 'translate:' + (+o.dx || 0) + 'px ' + (+o.dy || 0) + 'px;' + (o.esc && +o.esc !== 100 ? 'scale:' + o.esc / 100 + ';' : '');
      if (o.op && +o.op !== 100) s += 'opacity:' + o.op / 100 + '!important;'; if (o.fs) s += 'font-size:' + o.fs + 'px!important;'; if (o.fundo) s += 'background:' + o.fundo + '!important;'; if (o.cor) s += 'color:' + o.cor + '!important;'; if (o.borda) s += 'border-color:' + o.borda + '!important;'; if (o.oculto) s += 'display:none!important;';
      return s;
    }
    function aplicar() { const L = lerL(); cssL.textContent = Object.keys(L).map((k) => { const s = css1(L[k] || {}); return s ? k + '{' + s + '}' : ''; }).join(''); }
    function ligar(l) {
      if (l === on) return; on = l; document.body.classList.toggle('lay364-on', on);
      if (on) { if (EDIT.on) modo(false); EDIT.lfoto = foto([LS_L]); const sh = document.querySelector('.mapconfig-sheet--2d'); EDIT.lbd = sh ? (sh.closest('.modal-backdrop') || sh) : null; if (EDIT.lbd) { EDIT.lrol = sh.scrollTop; EDIT.lsh = sh; EDIT.lbd.style.display = 'none'; } painelL(); toast('✏️ Clique em qualquer botão, grupo ou janela do mapa 2D. ⬆ sobe para o grupo/janela. Esc cancela.'); }
      else { if (pan) pan.remove(); pan = null; marcar(null, 'lay364-sel'); marcar(null, 'lay364-alvo'); sel = null; if (EDIT.lbd) { EDIT.lbd.style.display = ''; const sh = EDIT.lsh; if (sh) requestAnimationFrame(() => { sh.scrollTop = EDIT.lrol; }); EDIT.lbd = null; } }
    }
    function cancelar() { const m = voltarFoto(EDIT.lfoto); ligar(false); if (m) { aplicar(); toast('Fechado sem aplicar: o layout do mapa 2D ficou como estava.'); } }
    function marcar(el, cl) { document.querySelectorAll('.' + cl).forEach((x) => x.classList.remove(cl)); if (el) el.classList.add(cl); }
    document.addEventListener('mouseover', (e) => { if (!on) return; const t = e.target; if (!zona(t)) { marcar(null, 'lay364-alvo'); return; } alvo = t.closest('button') || t; marcar(alvo, 'lay364-alvo'); }, true);
    document.addEventListener('click', (e) => { if (!on) return; const t = e.target; if (!zona(t)) return; e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); escolher(t.closest('button') || t); }, true);
    document.addEventListener('keydown', (e) => { if (on && e.key === 'Escape') { cancelar(); e.stopPropagation(); } }, true);
    function escolher(el) { sel = el; marcar(el, 'lay364-sel'); painelL(); }
    function painelL() {
      if (pan) pan.remove(); pan = document.createElement('div'); pan.className = 'f364-ui f364-pan'; pan.style.cssText = 'right:16px;top:70px;width:min(360px,94vw)';
      const k = sel ? seletor(sel) : null, o = k ? (lerL()[k] || {}) : {};
      pan.innerHTML = '<div class="cab"><b>✏️ Layout do mapa 2D</b><button type="button" data-a="cancelar" title="Fechar sem aplicar (Esc)">✕</button></div><div class="corpo">' + (sel ? '<div class="lin"><b style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(nomeDe(sel)) + '</b><button type="button" data-a="pai" title="Escolher o grupo/janela que contém este">⬆ Grupo/janela</button></div>'
        + P.map(([kk, rot, lim]) => '<label><span>' + rot + '</span><input type="number" data-l="' + kk + '" min="' + lim[0] + '" max="' + lim[1] + '" value="' + (o[kk] == null ? '' : o[kk]) + '"></label>').join('')
        + [['fundo', 'Fundo'], ['cor', 'Cor do texto'], ['borda', 'Cor do contorno']].map(([kk, rot]) => '<label><span>' + rot + '</span><span class="lin"><input type="color" data-l="' + kk + '" value="' + (/^#[0-9a-f]{6}$/i.test(o[kk] || '') ? o[kk] : '#1e293b') + '"><button type="button" data-limpa="' + kk + '">↺</button></span></label>').join('')
        + '<label><span>Ocultar</span><input type="checkbox" data-l="oculto"' + (o.oculto ? ' checked' : '') + '></label>' : '<i>Clique em um botão, grupo de botões ou janela do mapa 2D.</i>')
        + '</div><div class="lin" style="padding:8px 10px;border-top:1px solid #334155">' + (sel ? '<button type="button" data-a="rest1">↺ Restaurar este</button>' : '') + '<button type="button" data-a="restT">↺ Restaurar tudo</button><span style="flex:1"></span><button type="button" data-a="cancelar" title="Fecha e volta ao layout de antes de abrir (Esc)">Cancelar</button><button type="button" data-a="ok" title="Fecha e fica com as mudanças" style="background:#0369a1;border-color:#38bdf8">✓ Concluir</button></div>';
      document.body.appendChild(pan); arrastavel(pan);
      const salvar = (kk, v) => { const L = lerL(); L[k] = Object.assign({}, L[k] || {}, { [kk]: v }); if (v === '' || v == null || v === false) delete L[k][kk]; if (!Object.keys(L[k]).length) delete L[k]; gravarL(L); };
      pan.addEventListener('input', (e) => { const t = e.target; if (t.dataset.l && t.type !== 'checkbox') salvar(t.dataset.l, t.type === 'number' ? (t.value === '' ? '' : +t.value) : t.value); });
      pan.addEventListener('change', (e) => { const t = e.target; if (t.dataset.l && t.type === 'checkbox') salvar(t.dataset.l, t.checked); });
      pan.addEventListener('click', (e) => { const l = e.target.closest('[data-limpa]'); if (l) { salvar(l.dataset.limpa, ''); return; } const a = e.target.closest('[data-a]'); if (!a) return; const q = a.dataset.a;
        if (q === 'ok') ligar(false); else if (q === 'cancelar') cancelar(); else if (q === 'pai') { let p = sel.parentElement; while (p && p !== document.body && p.getBoundingClientRect().width <= sel.getBoundingClientRect().width + 1 && p.getBoundingClientRect().height <= sel.getBoundingClientRect().height + 1) p = p.parentElement; if (p && zona(p)) escolher(p); }
        else if (q === 'rest1') { const L = lerL(); delete L[k]; gravarL(L); painelL(); } else if (q === 'restT') { if (window.confirm('Restaurar o layout de todo o mapa 2D?')) { gravarL({}); painelL(); } } });
      try { if (window.Janelas351) Janelas351.porCima(pan); } catch (e) { /* ignora */ }
    }
    return { ligar, aplicar, seletor };
  }());
  function aplicarLayout() { Layout.aplicar(); }
  aplicarLayout();

  /* [375ª B] já está de fábrica? → o botão ↺ fica esmaecido (js/fabrica-375.js) */
  (window.FABRICA375 = window.FABRICA375 || []).push(
    ['[data-f364a="rest"], .f364-pan [data-a="rest"]', (b) => { const p = b.closest('.f364-pan'); if (p && p === EDIT.botao) return false; const c = ler(), c3 = ler3(), pd = { tamBtn: 100, tamTxt: 100, colunas: 2, redimH: true, redimV: true, tam: null };
      return Object.keys(PAD).every((k) => k === 'vista' || JSON.stringify(c[k]) === JSON.stringify(PAD[k])) && Object.keys(pd).every((k) => c3[k] === undefined || c3[k] === pd[k]); }],
    ['.f364-ui [data-a="restT"]', () => !Object.keys(lerL()).length]);
  window.Ferramentas364 = { ler, gravar, aplicar, modo, abrirBotao, restaurar, Layout, PAD };
})();
