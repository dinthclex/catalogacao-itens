/* js/shell-ocultar-361.js — [361ª, lote A] OCULTAR O RODAPÉ E O CABEÇALHO DO APP (layout clássico e Workspace), com o botão de canto e a
 * revelação pela borda da tela (window.Shell361).
 *
 * Pedido (verbatim): "No app, há dois modos de visualização: 'Workspace' e 'layout clássico'. [...] Deve ser possível ocultar o rodapé do app.
 * Um botão deve ficar em algum canto para controlar isso, podendo deixá-lo aparente ou não, assim como o botão de gravação de passos do app (em
 * 'configurações do app'->'⏺ Gravador de passos'). Verifique se já tem essa funcionalidade, caso não tenha implemente-a. Faça a verificação
 * que, mesmo com os botões de rodapé do app ocultados, seja possível navegar entre as telas do app. Como acessar a tela do botão de rodapé
 * 'Caixa', por exemplo, sem ter esse botão ali no rodapé. O cabeçalho do app deve poder ser ocultado também. [...] Quando estiverem ocultados,
 * ao mover o cursor do mouse (no pc, que tem mouse) para além da parte de baixo da tela, deve poder aparecer o rodapé do app ou, para além da
 * parte de cima da tela, deve poder aparecer o cabeçalho do app."
 *
 * Não existia (o app só tinha o "rodapé único" do modo clássico). Como funciona:
 *  • Layout clássico: o <header class="topbar"> e o <nav class="bottomnav"> do #classic-shell; Workspace: as divisões "ℹ️ Info" (cabeçalho) e
 *    "🔘 Botões" (rodapé) do BSP — a divisão some e a vizinha ocupa o espaço (o divisor some junto).
 *  • Ocultos, eles ficam presos fora da tela: encostar o mouse na borda de BAIXO faz o rodapé deslizar para dentro (por cima do conteúdo); na
 *    borda de CIMA, o cabeçalho. Saindo de perto, voltam a sumir.
 *  • Botão de canto "⇕" (canto escolhível; pode ser escondido nas Configurações do app › Mapa, 3D e aparelho › "⇕ Cabeçalho e rodapé"): abre um
 *    menu com as telas do rodapé (3D, Caixa, Foto, Mapa, Buscar… — as mesmas do rodapé, clicando o botão de verdade), ⚙️ Configurações, ❓ Ajuda
 *    e os dois "Ocultar". No toque (sem mouse) é por ele que se navega.
 * Preferências por aparelho (localStorage 'shell361'). JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const LS = 'shell361';
  const PAD = { rodape: false, cabecalho: false, botao: true, canto: 'inf-esq', borda: false };   /* [365ª, lote 9] borda: revelar ao encostar o mouse na borda (padrão desligado) */
  const ler = () => { try { return Object.assign({}, PAD, JSON.parse(localStorage.getItem(LS) || '{}')); } catch (e) { return Object.assign({}, PAD); } };
  let C = ler();
  const gravar = () => { try { localStorage.setItem(LS, JSON.stringify(C)); } catch (e) { /* ignora */ } };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const st = document.createElement('style');
  st.textContent = '.sh361-oc{position:fixed!important;left:0!important;right:0!important;width:auto!important;z-index:2147482400!important;transition:transform .18s ease;box-shadow:0 0 18px rgba(0,0,0,.45)}'
    + '.sh361-top{top:0!important;bottom:auto!important;transform:translateY(-100%)}.sh361-bot{bottom:0!important;top:auto!important;transform:translateY(100%)}.sh361-oc.sh361-ver{transform:none}'
    + '.sh361-gut{display:none!important}'
    + '#bottombar-mapa,#topbar-mapa{transition:translate .18s ease}'   /* [375ª H] a barra do mapa anda junto com a do app (mesmo tempo) */
    + '#sh361-btn{position:fixed;z-index:2147482600;width:30px;height:30px;border-radius:50%;border:1px solid #475569;background:rgba(15,23,42,.88);color:#e2e8f0;font:15px system-ui;cursor:pointer;display:flex;align-items:center;justify-content:center;box-shadow:0 3px 10px rgba(0,0,0,.4);opacity:.75}#sh361-btn:hover{opacity:1}'
    + '#sh361-menu{position:fixed;z-index:2147482700;min-width:210px;background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:10px;padding:6px;font:13px system-ui,sans-serif;box-shadow:0 10px 28px rgba(0,0,0,.5)}'
    + '#sh361-menu button{display:flex;gap:8px;align-items:center;width:100%;background:none;border:0;color:inherit;padding:6px 8px;border-radius:7px;cursor:pointer;text-align:left;font:inherit}#sh361-menu button:hover{background:#1e293b}'
    + '#sh361-menu hr{border:0;border-top:1px solid #334155;margin:4px 0}#sh361-menu .tit{opacity:.6;font-size:11px;padding:2px 8px}';
  (document.head || document.documentElement).appendChild(st);

  const classico = () => document.body.classList.contains('classic-mode-active') && !!document.querySelector('#classic-shell');
  /** os elementos que são o cabeçalho e o rodapé agora (no modo em uso) */
  function alvos() {
    if (classico()) { const s = document.querySelector('#classic-shell'); return { top: [s.querySelector(':scope > header.topbar')].filter(Boolean), bot: [s.querySelector(':scope > nav.bottomnav')].filter(Boolean) }; }
    const filho = (v) => [...document.querySelectorAll('.bsp-split-child')].filter((c) => { const sel = c.querySelector(':scope > .bsp-leaf > .bsp-leaf-header .bsp-leaf-select, :scope > .bsp-leaf .bsp-leaf-select'); return sel && sel.closest('.bsp-split-child') === c && sel.value === v; });
    return { top: filho('info'), bot: filho('botoes') };
  }
  function gutter(el) { const p = el.previousElementSibling, n = el.nextElementSibling; return [p, n].filter((g) => g && g.classList && g.classList.contains('bsp-gutter'))[0] || null; }
  let ultSig = '';
  function aplicar() {
    acompanhar(); const A = alvos();
    /* limpa quem não é mais alvo (troca de modo / layout refeito) */
    document.querySelectorAll('.sh361-oc').forEach((el) => { if (A.top.indexOf(el) < 0 && A.bot.indexOf(el) < 0) soltar(el); });
    A.top.forEach((el) => (C.cabecalho ? prender(el, 'top') : soltar(el)));
    A.bot.forEach((el) => (C.rodape ? prender(el, 'bot') : soltar(el)));
    const sig = C.cabecalho + '|' + C.rodape + '|' + classico() + '|' + A.top.length + A.bot.length;
    if (sig !== ultSig) { ultSig = sig; setTimeout(() => { try { window.dispatchEvent(new Event('resize')); } catch (e) { /* ignora */ } }, 30); }
    botao();
  }
  function prender(el, lado) {
    if (!el.classList.contains('sh361-oc')) { const h = el.getBoundingClientRect().height; if (h > 8) el.dataset.sh361h = Math.round(h); }
    el.classList.add('sh361-oc', lado === 'top' ? 'sh361-top' : 'sh361-bot');
    if (el.classList.contains('bsp-split-child') && el.dataset.sh361h) el.style.height = el.dataset.sh361h + 'px';
    const g = gutter(el); if (g) g.classList.add('sh361-gut');
  }
  function soltar(el) {
    if (!el.classList.contains('sh361-oc')) return; el.classList.remove('sh361-oc', 'sh361-top', 'sh361-bot', 'sh361-ver');
    if (el.classList.contains('bsp-split-child')) el.style.height = '';
    const g = gutter(el); if (g) g.classList.remove('sh361-gut');
  }
  /* [375ª H] "ao estar ocultado o rodapé e estar habilitado 'Mostrar ao encostar o mouse na borda' […], o rodapé do mapa 2D deve subir junto, pois o
     rodapé do mapa 2D fica acima do rodapé do app." — causa: o rodapé revelado é fixo por cima da tela e cobria a barra de baixo do mapa, que não
     sabia dele. Agora ela sobe a altura do rodapé enquanto ele estiver à mostra (e a barra de cima do mapa desce com o cabeçalho). */
  const barrasMapa = () => ({ bot: document.getElementById('bottombar-mapa'), top: document.getElementById('topbar-mapa') });
  const alturaDe = (el) => +el.dataset.sh361h || el.offsetHeight || 0;
  function acompanhar() {
    const M = barrasMapa(), v = { bot: 0, top: 0 };
    document.querySelectorAll('.sh361-oc.sh361-ver').forEach((el) => { const k = el.classList.contains('sh361-top') ? 'top' : 'bot'; v[k] = Math.max(v[k], alturaDe(el)); });
    [['bot', -1], ['top', 1]].forEach(([k, s]) => { const m = M[k]; if (!m) return; const t = v[k] && m.offsetHeight ? '0 ' + s * v[k] + 'px' : ''; if (m.style.translate !== t) m.style.translate = t; });
  }
  /* ── revelar pela borda ── */
  let tTop = 0, tBot = 0;
  document.addEventListener('mousemove', (e) => {
    if (!C.cabecalho && !C.rodape) return; const H = window.innerHeight;
    if (!C.borda) { document.querySelectorAll('.sh361-oc.sh361-ver').forEach((el) => { if (!el.contains(document.activeElement)) el.classList.remove('sh361-ver'); }); acompanhar(); return; }   /* [365ª, lote 9] sem a opção, a borda não revela */
    /* [364ª] "ao terem sido ocultados [...] nem o cabeçalho nem o rodapé apareçam, mesmo ao se pressionar o ESC" — o ESC solta o mouse travado
       (Pointer Lock) ou sai da tela cheia, e o navegador devolve o cursor com um movimento sintético que podia cair na borda e revelar a barra */
    const calado = !!(window.UI364A && UI364A.calado && UI364A.calado());
    document.querySelectorAll('.sh361-oc').forEach((el) => {
      const top = el.classList.contains('sh361-top'), r = el.getBoundingClientRect(), h = +el.dataset.sh361h || r.height || 60;
      const naBorda = top ? e.clientY <= 3 : e.clientY >= H - 4, bm = barrasMapa()[top ? 'top' : 'bot'], hm = bm && bm.style.translate ? bm.offsetHeight : 0,   /* [375ª H] o mouse na barra do mapa que subiu também conta como dentro */
        dentro = top ? e.clientY <= h + hm + 18 : e.clientY >= H - h - hm - 18;
      if (naBorda && !calado) { el.classList.add('sh361-ver'); if (top) clearTimeout(tTop); else clearTimeout(tBot); }
      if (naBorda && !calado) { /* revelado acima */ }
      else if (el.classList.contains('sh361-ver') && !dentro && !el.contains(document.activeElement)) { const f = () => { el.classList.remove('sh361-ver'); acompanhar(); }; if (top) { clearTimeout(tTop); tTop = setTimeout(f, 350); } else { clearTimeout(tBot); tBot = setTimeout(f, 350); } }
    });
    acompanhar();
  }, { passive: true });
  /* ── botão de canto e menu ── */
  /* [366ª] só escreve o que muda (antes limpava e regravava left/right/top/bottom a cada volta do laço — a tela "se reconstruía" sem parar) */
  const setSt = (el, k, v) => { if (el.style[k] !== v) el.style[k] = v; };
  function posCanto(el, w, h) { const m = 8, c = C.canto || 'inf-esq', esq = c.indexOf('esq') >= 0, inf = c.indexOf('inf') >= 0; setSt(el, 'left', esq ? m + 'px' : ''); setSt(el, 'right', esq ? '' : m + 'px'); setSt(el, 'bottom', inf ? (m + (w || 0)) + 'px' : ''); setSt(el, 'top', inf ? '' : (m + (h || 0)) + 'px'); }
  function botao() {
    let b = document.getElementById('sh361-btn');
    if (!C.botao) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement('button'); b.id = 'sh361-btn'; b.type = 'button'; b.textContent = '⇕'; b.title = 'Telas do app e ocultar/mostrar o cabeçalho e o rodapé'; b.addEventListener('click', (e) => { e.stopPropagation(); menu(); }); document.body.appendChild(b); }
    /* a folga do rodapé/cabeçalho entra no cálculo ANTES de escrever (antes: escrevia 8 px e logo depois 72 px, a cada volta) */
    let fb = 0, ft = 0;
    if ((C.canto || '').indexOf('inf') >= 0 && !C.rodape) { const nav = alvos().bot[0]; if (nav) { const r = nav.getBoundingClientRect(); if (r.height) fb = window.innerHeight - r.top; } }
    if ((C.canto || '').indexOf('sup') >= 0 && !C.cabecalho) { const hd = alvos().top[0]; if (hd) { const r = hd.getBoundingClientRect(); if (r.height) ft = r.bottom; } }
    posCanto(b, fb, ft);
  }
  function botoesRodape() {
    const A = alvos(), nav = A.bot[0]; if (!nav) return [];
    return [...nav.querySelectorAll('button')].filter((x) => (x.textContent || '').trim() && !x.closest('.bsp-leaf-header')).map((x) => ({ el: x, rot: (x.textContent || '').replace(/\s+/g, ' ').trim(), on: x.classList.contains('active') }));
  }
  function menu() {
    let m = document.getElementById('sh361-menu'); if (m) { m.remove(); return; }
    m = document.createElement('div'); m.id = 'sh361-menu';
    const bs = botoesRodape();
    m.innerHTML = '<div class="tit">Telas</div>' + (bs.length ? bs.map((x, i) => '<button type="button" data-i="' + i + '">' + (x.on ? '▸ ' : '') + esc(x.rot) + '</button>').join('') : '<div class="tit">(sem botões de tela neste layout)</div>')
      /* [362ª] "O botão 'Telas do app', ao ser clicado, parece ficar sendo montado. Os botões da janela que aparece já devem estar definidos [...] O
         botão 'Configurações' ou 'Notificações' parece surgir do nada." — o 🔔 Notificações era acrescentado depois (laço de 0,8 s em
         notificacoes-361.js); agora o menu já nasce completo. */
      + '<hr>' + (window.Notificacoes361 ? '<button type="button" data-a="notif" data-n361="1">🔔 Notificações (' + ((Notificacoes361.lista && Notificacoes361.lista().length) || 0) + ')</button>' : '') + (window.Diario362 ? '<button type="button" data-a="diario">📰 Diário do Catálogo</button>' : '') + '<button type="button" data-a="cfg">⚙️ Configurações</button><button type="button" data-a="ajuda">❓ Ajuda</button><hr>'
      /* [365ª, lote 9] "A passada do mouse na extremidade [...] deve ser uma opção [...] Por padrão desabilitado. [...] A ordem [...]: algum botão
         para habilitar/desabilitar a passada do mouse, 'Ocultar o cabeçalho' 'Ocultar o rodapé'. [...] O texto [...] deve ficar de acordo" */
      + '<button type="button" data-a="borda" title="Encostar o mouse na borda de cima/baixo mostra o cabeçalho/rodapé ocultos">' + (C.borda ? '☑' : '☐') + ' Mostrar ao encostar o mouse na borda</button>'
      + '<button type="button" data-a="cabecalho">' + (C.cabecalho ? '☑' : '☐') + ' Ocultar o cabeçalho</button><button type="button" data-a="rodape">' + (C.rodape ? '☑' : '☐') + ' Ocultar o rodapé</button>'
      + '<div class="tit">' + textoBorda() + '</div>';
    document.body.appendChild(m);
    const b = document.getElementById('sh361-btn'), r = b ? b.getBoundingClientRect() : { left: 8, top: window.innerHeight - 40, bottom: window.innerHeight - 8, right: 38 };
    m.style.left = Math.max(6, Math.min(window.innerWidth - 230, r.left)) + 'px'; const mh = m.offsetHeight; m.style.top = (r.top - mh - 6 > 6 ? r.top - mh - 6 : r.bottom + 6) + 'px';
    m.addEventListener('click', (e) => { const x = e.target.closest('button'); if (!x) return; e.stopPropagation();
      if (x.dataset.i != null) { const it = bs[+x.dataset.i]; m.remove(); if (it && it.el) it.el.click(); return; }
      const a = x.dataset.a; m.remove();
      if (a === 'rodape' || a === 'cabecalho' || a === 'borda') { definir({ [a]: !C[a] }); menu(); }
      else if (a === 'notif') { try { Notificacoes361.abrir(); } catch (er) { /* ignora */ } }
      else if (a === 'diario') { try { Diario362.abrir(); } catch (er) { /* ignora */ } }
      else if (a === 'cfg') { const s = document.querySelector('#btn-settings-top'); if (s) s.click(); else if (window.App && App._openSettingsFullscreen) App._openSettingsFullscreen(); }
      else if (a === 'ajuda') { const h = document.querySelector('#btn-help-top, [id^="btn-help"], .topbar [title*="Ajuda"]'); if (h) h.click(); else if (window.DocApp && DocApp.abrir) DocApp.abrir(); }
    });
    setTimeout(() => document.addEventListener('pointerdown', function f(ev) { if (!m.contains(ev.target) && ev.target.id !== 'sh361-btn') { m.remove(); document.removeEventListener('pointerdown', f, true); } }, true), 0);
  }
  function textoBorda() {
    const oc = [C.cabecalho ? 'o cabeçalho' : null, C.rodape ? 'o rodapé' : null].filter(Boolean);
    if (C.borda) return oc.length ? 'Ocultos, aparecem ao encostar o mouse na borda ' + (C.cabecalho && C.rodape ? 'de cima / de baixo' : C.cabecalho ? 'de cima' : 'de baixo') + '.' : 'Ocultos, aparecem ao encostar o mouse na borda de cima / de baixo.';
    return oc.length ? 'Ocultos: ' + oc.join(' e ') + ' só ' + (oc.length > 1 ? 'voltam' : 'volta') + ' por este menu (⇕); encostar o mouse na borda não ' + (oc.length > 1 ? 'os' : 'o') + ' mostra.' : 'Ocultos, só voltam por este menu (⇕): encostar o mouse na borda não os mostra.';
  }
  function definir(p) { Object.assign(C, p); gravar(); aplicar(); }
  /* ── seção nas Configurações do app (Mapa, 3D e aparelho) ── */
  function controlsHtml() {
    return '<div class="settings-section" data-cat="mapa" id="st-sh361"><h3>⇕ Cabeçalho e rodapé do app</h3>'
      + '<label class="radio-opt"><input type="checkbox" data-sh361="borda"' + (C.borda ? ' checked' : '') + '><span><span class="t">Mostrar ao encostar o mouse na borda</span><br><span class="d">Com o cabeçalho ou o rodapé ocultos, encostar o mouse na borda de cima / de baixo faz aparecer. Padrão: desligado.</span></span></label>'
      + '<label class="radio-opt"><input type="checkbox" data-sh361="cabecalho"' + (C.cabecalho ? ' checked' : '') + '><span><span class="t">Ocultar o cabeçalho</span><br><span class="d">' + (C.borda ? 'Encoste o mouse na borda de cima para ele aparecer.' : 'Volta pelo botão ⇕ do canto.') + '</span></span></label>'
      + '<label class="radio-opt"><input type="checkbox" data-sh361="rodape"' + (C.rodape ? ' checked' : '') + '><span><span class="t">Ocultar o rodapé (botões das telas)</span><br><span class="d">' + (C.borda ? 'Encoste o mouse na borda de baixo para ele aparecer; ' : '') + 'o botão ⇕ do canto também leva às telas.</span></span></label>'
      + '<label class="radio-opt"><input type="checkbox" data-sh361="botao"' + (C.botao ? ' checked' : '') + '><span><span class="t">Mostrar o botão ⇕ no canto</span><br><span class="d">Menu com as telas do app, Configurações, Ajuda e os dois "Ocultar".</span></span></label>'
      + '<label style="display:flex;gap:6px;align-items:center;margin-top:4px">Canto do botão <select data-sh361="canto">' + [['inf-esq', 'inferior esquerdo'], ['inf-dir', 'inferior direito'], ['sup-esq', 'superior esquerdo'], ['sup-dir', 'superior direito']].map(([v, r]) => '<option value="' + v + '"' + (C.canto === v ? ' selected' : '') + '>' + r + '</option>').join('') + '</select></label>'
      /* [366ª] veio das Configurações 3D (era "🧭 Interface do Ver em 3D"): vale para o app inteiro; a escolha continua em abasBorda363 */
      + (function () { const ab = ((window.MapConfig && MapConfig._cache) || {}).abasBorda363 || 'todas'; return '<label class="field" style="display:flex;flex-direction:column;gap:3px;margin-top:8px"><span class="lbl">Botões de borda do cabeçalho e do rodapé do app (▴ ▾ no meio da borda de cima e de baixo)</span><select data-c363="abasBorda363">' + [['3d', 'Só no Ver em 3D'], ['todas', 'Em todas as telas (padrão)'], ['nao', 'Não mostrar']].map(([v, r]) => '<option value="' + v + '"' + (ab === v ? ' selected' : '') + '>' + r + '</option>').join('') + '</select></label>'; })()
      + '</div>';
  }
  document.addEventListener('change', (e) => { const k = e.target && e.target.dataset && e.target.dataset.sh361; if (!k) return; definir({ [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }); }, true);
  /* injeta a seção logo depois do "⏺ Gravador de passos" sempre que a tela de configurações aparecer */
  setInterval(() => {
    try { aplicar(); } catch (e) { /* ignora */ }
    if (document.getElementById('st-sh361')) return;
    const h = [...document.querySelectorAll('.settings-section h3')].find((x) => /Gravador de passos/.test(x.textContent || '')); if (!h) return;
    const d = document.createElement('div'); d.innerHTML = controlsHtml(); h.closest('.settings-section').insertAdjacentElement('afterend', d.firstChild);
  }, 600);
  window.addEventListener('resize', () => { try { botao(); } catch (e) { /* ignora */ } });
  window.Shell361 = { config: () => Object.assign({}, C), definir, aplicar, alvos, menu, controlsHtml, botoesRodape };
})();
