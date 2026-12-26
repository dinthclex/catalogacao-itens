/* js/teclas-interacao-364d.js — [364ª, lote D] TECLAS DE INTERAÇÃO CONFIGURÁVEIS NO 3D (window.Teclas364).
 *
 * Pedido (verbatim): "Nas 'Configurações 3D', deve ter uma seção para configurar sobre a sistemática dos botões de interação, todos eles ('E',
 * os botões usados no Rack, switch, cabos, táxi ('T'), os números do teclado (não o numérico) etc). Assim como já está implementado, quando se
 * tem mais de uma interação (pressionando 'E' primeiro e, depois, 1, 2 ou 3), deve ser possível definir uma tecla para cada um. Por exemplo,
 * 'E', 'O', 'C' ou 'P'."
 *
 * Seção "⌨️ Teclas de interação" nas Configurações 3D:
 *   • TECLAS DAS AÇÕES: Interagir (E), Táxi (T), câmera do táxi (C), ligar cabo (L), moldar cabo (M), girar o equipamento na mão (R),
 *     cancelar/desselecionar (Q), excluir nó / devolver peça (X), curva Bézier do cabo (B) e as opções 1–9 da lista do E. Clique na tecla e
 *     aperte a nova. Como funciona: uma camada na frente de todas traduz a tecla escolhida para a tecla original do app (os sistemas continuam
 *     os mesmos — rack, switch, cabos, PC, táxi…); a tecla original que ficou sem dono deixa de agir. Só vale com o 3D aberto e fora de campos
 *     de texto.
 *   • TECLA PRÓPRIA PARA CADA AÇÃO DO E: linhas "o rótulo da ação contém…" → tecla (ex.: abrir → O, fechar → C, pegar → P, ligar → L).
 *     Mirando algo que tem essa ação, a tecla faz direto, sem abrir a lista; se a ação não existir na mira, a tecla segue com o uso normal
 *     dela. Na lista do E (quando há mais de uma ação), cada linha mostra também a tecla própria.
 *   • Conflitos (a mesma tecla em duas ações) aparecem em vermelho; "↺ Padrão" volta tudo.
 * JavaScript global puro; funciona em file:///. */
(function () {
  'use strict';
  if (window.Teclas364) return;
  const LS = 'teclas364';
  const ACOES = [
    ['interagir', 'KeyE', 'Interagir — abrir, fechar, ligar, sentar, pegar, soltar o equipamento na mão'],
    ['taxi', 'KeyT', 'Táxi — chamar / escolher destino'],
    ['taxiCamera', 'KeyC', 'Táxi — trocar a câmera (dentro do táxi)'],
    ['ligarCabo', 'KeyL', 'Rede — ligar um cabo (rack, switch, PC)'],
    ['moldarCabo', 'KeyM', 'Rede — moldar o cabo'],
    ['girar', 'KeyR', 'Rede — girar o equipamento na mão'],
    ['cancelar', 'KeyQ', 'Rede/PC — cancelar, desselecionar'],
    ['excluir', 'KeyX', 'Cabo — excluir o nó · PC — devolver a peça'],
    ['bezier', 'KeyB', 'Cabo — alternar a curva Bézier'],
  ];
  for (let i = 1; i <= 9; i++) ACOES.push(['opcao' + i, 'Digit' + i, 'Lista do E — escolher a opção ' + i]);
  const PADRAO_DIRETAS = [];
  const SUGESTAO = [{ texto: 'abrir', tecla: 'KeyO' }, { texto: 'fechar', tecla: 'KeyC' }, { texto: 'pegar', tecla: 'KeyP' }, { texto: 'ligar', tecla: 'KeyL' }];
  let cfg = null;
  function ler() {
    if (cfg) return cfg; let o = {}; try { o = JSON.parse(localStorage.getItem(LS) || '{}') || {}; } catch (e) { o = {}; }
    cfg = { acoes: Object.assign({}, o.acoes || {}), diretas: Array.isArray(o.diretas) ? o.diretas.filter((d) => d && d.texto && d.tecla) : PADRAO_DIRETAS.slice() }; return cfg;
  }
  function gravar() { try { localStorage.setItem(LS, JSON.stringify(cfg)); } catch (e) { /* ignora */ } mapa = null; }
  const teclaDe = (id) => { const a = ACOES.find((x) => x[0] === id); return (ler().acoes[id]) || (a && a[1]); };
  const rotulo = (code) => !code ? '—' : /^Key([A-Z])$/.test(code) ? code.slice(3) : /^Digit(\d)$/.test(code) ? code.slice(5) : /^Numpad(\d)$/.test(code) ? 'Num ' + code.slice(6) : code === 'Space' ? 'Espaço' : code.replace(/^Arrow/, '↔ ').replace(/Left$|Right$/, '');
  const keyDe = (code, shift) => /^Key([A-Z])$/.test(code) ? (shift ? code.slice(3) : code.slice(3).toLowerCase()) : /^Digit(\d)$/.test(code) ? code.slice(5) : code;
  /* tecla do usuário → tecla original do app; tecla original sem dono → bloqueada */
  let mapa = null;
  function montarMapa() {
    const m = new Map(), usadas = new Set();
    ACOES.forEach(([id, orig]) => { const t = teclaDe(id); usadas.add(t); if (t !== orig) m.set(t, orig); });
    ACOES.forEach(([id, orig]) => { if (teclaDe(id) !== orig && !usadas.has(orig) && !m.has(orig)) m.set(orig, null); });
    mapa = m; return m;
  }
  const em3D = () => !!document.body && document.body.classList.contains('view3d-aberto') && window.View3D && View3D._container && View3D._container.isConnected;
  const editavel = (t) => t && (t.isContentEditable || /^(input|textarea|select)$/i.test(t.tagName || ''));
  let capturando = null;
  function direta(e) {
    const d = ler().diretas.filter((x) => x.tecla === e.code); if (!d.length || !window.Interacao || !Interacao.resolverTodos) return false;
    let todos = []; try { todos = Interacao.resolverTodos(View3D); } catch (er) { todos = []; }
    for (const x of d) { const t = String(x.texto).toLowerCase().trim(); const r = todos.find((a) => String(a.rotulo || '').toLowerCase().indexOf(t) >= 0); if (r) { try { if (Interacao.fecharEscolha) Interacao.fecharEscolha(); r.executar(); } catch (er) { console.warn('[Teclas364]', er); } return true; } }
    return false;
  }
  function traduzir(e) {
    if (e.__t364 || capturando || !em3D() || editavel(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.type === 'keydown' && !e.repeat && direta(e)) { e.preventDefault(); e.stopImmediatePropagation(); return; }
    const m = mapa || montarMapa(); if (!m.has(e.code)) return;
    const orig = m.get(e.code); e.preventDefault(); e.stopImmediatePropagation();
    if (!orig) return;   /* tecla original que ficou sem dono */
    const ev = new KeyboardEvent(e.type, { key: keyDe(orig, e.shiftKey), code: orig, bubbles: true, cancelable: true, repeat: e.repeat, shiftKey: e.shiftKey, location: 0 });
    ev.__t364 = true; (e.target || document.body).dispatchEvent(ev);
  }
  window.addEventListener('keydown', traduzir, true);
  window.addEventListener('keyup', traduzir, true);

  /* rótulos na tela: dica do E e a lista de escolha */
  setInterval(() => {
    if (!em3D()) return; const c = View3D._container;
    const kE = rotulo(teclaDe('interagir')), dk = c.querySelector('.v3d-interacao-dica kbd'); if (dk && dk.textContent !== kE) dk.textContent = kE;
    const L = c.querySelector('.v3d-interacao-escolha'); if (L && !L.dataset.t364) {
      L.dataset.t364 = '1'; const cab = L.firstElementChild; if (cab) cab.textContent = 'Interagir — escolha (' + ACOES.filter((a) => /^opcao/.test(a[0])).slice(0, L.querySelectorAll('[data-i]').length).map((a) => rotulo(teclaDe(a[0]))).join(', ') + '; ' + kE + ' = a primeira; Esc fecha)';
      L.querySelectorAll('[data-i]').forEach((it) => { const i = +it.dataset.i, kb = it.querySelector('kbd'); if (kb) kb.textContent = rotulo(teclaDe('opcao' + (i + 1))); const tx = it.textContent.toLowerCase(); const d = ler().diretas.find((x) => tx.indexOf(String(x.texto).toLowerCase()) >= 0); if (d) { const s = document.createElement('kbd'); s.textContent = rotulo(d.tecla); s.title = 'Tecla própria desta ação'; s.style.cssText = 'margin-left:6px;background:#334155;border-radius:4px;padding:0 5px'; it.appendChild(s); } });
    }
  }, 300);

  /* ───────── seção nas Configurações 3D ───────── */
  function css() {
    if (document.getElementById('t364-css')) return; const s = document.createElement('style'); s.id = 't364-css';
    s.textContent = '#mc-teclas364 table{width:100%;border-collapse:collapse;font-size:12.5px}#mc-teclas364 td{padding:3px 4px;border-bottom:1px solid rgba(148,163,184,.15)}'
      + '#mc-teclas364 .t364k{min-width:46px;font-weight:700}#mc-teclas364 .t364k.cap{outline:2px solid #f59e0b}#mc-teclas364 .t364c{color:#ef4444;font-size:11.5px}'
      + '#mc-teclas364 .t364d input{width:150px}#mc-teclas364 .t375l{margin-top:8px}#mc-teclas364 .t375r{max-height:280px;overflow:auto;border:1px solid rgba(148,163,184,.25);border-radius:8px;padding:4px}#mc-teclas364 .t375g{padding:4px 2px;border-bottom:1px solid rgba(148,163,184,.15)}#mc-teclas364 .t375g>div{display:flex;flex-wrap:wrap;gap:4px;margin-top:3px}#mc-teclas364 .t375a{font-size:12px;padding:2px 7px;min-height:0;font-weight:400}#mc-teclas364 .t375a.v{font-weight:700}#mc-teclas364 .t364x{margin-left:4px}#mc-teclas364 .t364bt{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}';
    document.head.appendChild(s);
  }
  function conflitos() {
    const cont = new Map(); ACOES.forEach(([id]) => { const t = teclaDe(id); cont.set(t, (cont.get(t) || 0) + 1); });
    ler().diretas.forEach((d) => { if (/^Digit|^KeyE$/.test(d.tecla) || d.tecla === teclaDe('interagir')) cont.set(d.tecla, (cont.get(d.tecla) || 0) + 1); });
    return cont;
  }
  function desenhar(sec) {
    const cf = ler(), cont = conflitos();
    const linhas = ACOES.map(([id, orig, desc]) => { const t = teclaDe(id); return '<tr><td>' + desc + '</td><td><button type="button" class="btn sm secondary t364k" data-acao="' + id + '">' + rotulo(t) + '</button></td><td>' + (t !== orig ? '<small>(original ' + rotulo(orig) + ')</small>' : '') + (cont.get(t) > 1 ? ' <span class="t364c">⚠️ repetida</span>' : '') + '</td></tr>'; }).join('');
    const dir = cf.diretas.map((d, i) => '<tr class="t364d"><td>Ação do E que contém <input type="text" list="t375-acoes" title="O texto é procurado no nome da ação (o mesmo da dica do E). As sugestões são as ações dos objetos do app." data-dt="' + i + '" value="' + String(d.texto).replace(/"/g, '&quot;') + '"></td><td><button type="button" class="btn sm secondary t364k" data-dir="' + i + '">' + rotulo(d.tecla) + '</button></td><td><button type="button" class="btn sm secondary t364x" data-del="' + i + '">✕</button></td></tr>').join('');
    sec.querySelector('.t364-corpo').innerHTML = '<table>' + linhas + '</table>'
      + '<div style="margin-top:10px;font-weight:600">Tecla própria para cada ação do E (sem abrir a lista)</div><div class="d" style="display:block">Ex.: “abrir” → O, “fechar” → C, “pegar” → P. Mirando algo que tenha essa ação, a tecla faz direto; se não tiver, a tecla segue com o uso normal dela.</div>'
      + '<table>' + (dir || '<tr><td colspan="3"><small>Nenhuma ainda.</small></td></tr>') + '</table>'
      + '<div class="t364bt"><button type="button" class="btn sm secondary" data-add>＋ Ação com tecla própria</button><button type="button" class="btn sm secondary" data-sug>Sugestão (abrir O, fechar C, pegar P, ligar L)</button><button type="button" class="btn sm secondary" data-pad>↺ Padrão</button></div>' + listaAcoes375(sec);
    filtrar375(sec);
  }
  /* [375ª D] "sobre as ações que se podem colocar, deve-se saber quais são as ações" — a lista das ações do app (js/acoes-do-e-375.js), por
     verbo, com busca; clicar numa cria a linha dela. As da mira de agora vêm primeiro quando o 3D está aberto. */
  const esc375 = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  function listaAcoes375(sec) {
    const A = window.AcoesE375; if (!A) return ''; const T = A.todas(), vs = Object.keys(T).sort((a, b) => a.localeCompare(b, 'pt-BR')), mira = A.naMira();
    const chip = (r, t) => '<button type="button" class="btn sm secondary t375a" data-usar375="' + esc375(r) + '" title="' + esc375(t || ('Dar uma tecla própria a “' + r + '”')) + '">' + esc375(r) + '</button>';
    const aberto = sec.querySelector('details.t375l'), op = aberto && aberto.open, q = (sec.querySelector('[data-busca375]') || {}).value || '';
    return '<datalist id="t375-acoes">' + vs.map((v) => '<option value="' + esc375(v) + '">' + T[v].length + (T[v].length > 1 ? ' ações' : ' ação') + '</option>').join('') + vs.map((v) => T[v].filter((r) => r !== v).map((r) => '<option value="' + esc375(r) + '"></option>').join('')).join('') + '</datalist>'
      + '<details class="t375l"' + (op ? ' open' : '') + '><summary>📖 Ver as ações que existem (' + vs.reduce((n, v) => n + T[v].length, 0) + ')</summary>'
      + '<div class="d" style="display:block;margin:4px 0">Clique num <b>verbo</b> para a tecla valer em todas as ações dele, ou numa ação para valer só nela. A tecla procura o texto no nome da ação, então “abrir a porta” não pega “abrir a gaveta”.</div>'
      + (mira.length ? '<div class="t375g"><b>🎯 Na mira agora</b><div>' + mira.map((r) => chip(r)).join('') + '</div></div>' : '')
      + '<input type="search" data-busca375 placeholder="Buscar ação (ex.: tampa, luz, gaveta)" value="' + esc375(q) + '" style="width:100%;margin:4px 0">'
      + '<div class="t375r">' + vs.map((v) => '<div class="t375g" data-v="' + esc375(v) + '">' + chip(v, 'Todas as ações com “' + v + '”').replace('t375a"', 't375a v"') + '<div>' + T[v].filter((r) => r !== v).map((r) => chip(r)).join('') + '</div></div>').join('') + '</div></details>';
  }
  function filtrar375(sec) {
    const i = sec.querySelector('[data-busca375]'); if (!i) return; const n = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), q = n(i.value.trim());
    sec.querySelectorAll('.t375r .t375g').forEach((g) => { const v = !q || n(g.dataset.v).indexOf(q) >= 0; let algum = v; g.querySelectorAll('div .t375a').forEach((b) => { const m = v || n(b.dataset.usar375).indexOf(q) >= 0; b.style.display = m ? '' : 'none'; if (m) algum = true; }); g.style.display = algum ? '' : 'none'; });
  }
  function secao(sh) {
    if (sh.closest('.docapp-root') || sh.querySelector('#mc-teclas364')) return; const secs = sh.querySelectorAll('.mapconfig-section'); if (!secs.length) return;
    css(); const d = document.createElement('div'); d.className = 'mapconfig-section'; d.id = 'mc-teclas364';
    d.innerHTML = '<h4>⌨️ Teclas de interação</h4><div class="d" style="display:block;margin-bottom:6px">Todas as teclas de ação do 3D (E, táxi, rack/switch/cabos, PC e as opções 1–9 da lista do E). Clique na tecla e aperte a nova (Esc cancela).</div><div class="t364-corpo"></div>';
    const ref = sh.querySelector('#mc-hf361') || secs[Math.min(1, secs.length - 1)]; ref.parentNode.insertBefore(d, ref.nextSibling);
    desenhar(d);
    d.addEventListener('click', (e) => {
      const k = e.target.closest('.t364k'), cf = ler();
      if (k) { capturar(k, (code) => { if (k.dataset.acao) { const a = ACOES.find((x) => x[0] === k.dataset.acao); if (code === a[1]) delete cf.acoes[a[0]]; else cf.acoes[a[0]] = code; } else cf.diretas[+k.dataset.dir].tecla = code; gravar(); desenhar(d); }); return; }
      { const u = e.target.closest('[data-usar375]'); if (u) { const tx = u.dataset.usar375, ja = cf.diretas.findIndex((x) => x.texto === tx); if (ja < 0) { const sg = SUGESTAO.find((s) => tx.indexOf(s.texto) === 0), livre = !cf.diretas.some((x) => sg && x.tecla === sg.tecla); cf.diretas.push({ texto: tx, tecla: sg && livre ? sg.tecla : 'KeyO' }); gravar(); desenhar(d); } const l = d.querySelectorAll('.t364d'), li = l[ja < 0 ? l.length - 1 : ja]; if (li) { li.scrollIntoView({ block: 'center', behavior: 'smooth' }); const k0 = li.querySelector('.t364k'); if (k0) k0.click(); } return; } }
      if (e.target.closest('[data-del]')) { cf.diretas.splice(+e.target.closest('[data-del]').dataset.del, 1); gravar(); desenhar(d); return; }
      if (e.target.closest('[data-add]')) { cf.diretas.push({ texto: 'abrir', tecla: 'KeyO' }); gravar(); desenhar(d); return; }
      if (e.target.closest('[data-sug]')) { SUGESTAO.forEach((s) => { if (!cf.diretas.some((x) => x.texto === s.texto)) cf.diretas.push(Object.assign({}, s)); }); gravar(); desenhar(d); return; }
      if (e.target.closest('[data-pad]')) { cfg = { acoes: {}, diretas: PADRAO_DIRETAS.slice() }; gravar(); desenhar(d); }
    });
    d.addEventListener('input', (e) => { if (e.target.matches && e.target.matches('[data-busca375]')) filtrar375(d); });
    d.addEventListener('toggle', (e) => { if (e.target.matches && e.target.matches('.t375l') && e.target.open && !e.target._novo375) { e.target._novo375 = true; if (window.AcoesE375 && AcoesE375.naMira().length) { desenhar(d); const l = d.querySelector('.t375l'); if (l) l._novo375 = true; } } }, true);
    d.addEventListener('change', (e) => { const i = e.target.dataset && e.target.dataset.dt; if (i == null) return; const v = String(e.target.value || '').trim(); if (v) { ler().diretas[+i].texto = v; gravar(); } });
    try { const bd = sh.closest('.modal-backdrop') || document.querySelector('.modal-backdrop'); if (bd && bd._mcTocCompletar) bd._mcTocCompletar(); } catch (e) { /* ignora */ }
  }
  function capturar(bt, fim) {
    bt.classList.add('cap'); const txt = bt.textContent; bt.textContent = 'aperte…'; capturando = true;
    const f = (e) => { e.preventDefault(); e.stopImmediatePropagation(); window.removeEventListener('keydown', f, true); capturando = null; bt.classList.remove('cap'); if (e.code === 'Escape' || /^(Shift|Control|Alt|Meta)/.test(e.code)) { bt.textContent = txt; return; } fim(e.code); };
    window.addEventListener('keydown', f, true);
  }
  setInterval(() => document.querySelectorAll('.mapconfig-sheet:not(.mapconfig-sheet--2d)').forEach(secao), 800);
  /* [375ª B] já está de fábrica? → o botão ↺ fica esmaecido (js/fabrica-375.js) */
  (window.FABRICA375 = window.FABRICA375 || []).push(['.t364bt [data-pad]', () => { const c = ler() || {}; return !Object.keys(c.acoes || {}).length && JSON.stringify(c.diretas || []) === JSON.stringify(PADRAO_DIRETAS); }]);
  window.Teclas364 = { ACOES, ler, gravar: (c) => { cfg = c; gravar(); }, teclaDe, rotulo, montarMapa, direta };
})();
