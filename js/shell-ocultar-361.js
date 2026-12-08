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
  const PAD = { rodape: false, cabecalho: false, botao: true, canto: 'inf-esq' };
  const ler = () => { try { return Object.assign({}, PAD, JSON.parse(localStorage.getItem(LS) || '{}')); } catch (e) { return Object.assign({}, PAD); } };
  let C = ler();
  const gravar = () => { try { localStorage.setItem(LS, JSON.stringify(C)); } catch (e) { /* ignora */ } };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const st = document.createElement('style');
  st.textContent = '.sh361-oc{position:fixed!important;left:0!important;right:0!important;width:auto!important;z-index:2147482400!important;transition:transform .18s ease;box-shadow:0 0 18px rgba(0,0,0,.45)}'
    + '.sh361-top{top:0!important;bottom:auto!important;transform:translateY(-100%)}.sh361-bot{bottom:0!important;top:auto!important;transform:translateY(100%)}.sh361-oc.sh361-ver{transform:none}'
    + '.sh361-gut{display:none!important}'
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
    const A = alvos();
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
  /* ── revelar pela borda ── */
  let tTop = 0, tBot = 0;
  document.addEventListener('mousemove', (e) => {
    if (!C.cabecalho && !C.rodape) return; const H = window.innerHeight;
    document.querySelectorAll('.sh361-oc').forEach((el) => {
      const top = el.classList.contains('sh361-top'), r = el.getBoundingClientRect(), h = +el.dataset.sh361h || r.height || 60;
      const naBorda = top ? e.clientY <= 3 : e.clientY >= H - 4, dentro = top ? e.clientY <= h + 18 : e.clientY >= H - h - 18;
      if (naBorda) { el.classList.add('sh361-ver'); if (top) clearTimeout(tTop); else clearTimeout(tBot); }
      else if (el.classList.contains('sh361-ver') && !dentro && !el.contains(document.activeElement)) { const f = () => el.classList.remove('sh361-ver'); if (top) { clearTimeout(tTop); tTop = setTimeout(f, 350); } else { clearTimeout(tBot); tBot = setTimeout(f, 350); } }
    });
  }, { passive: true });
  /* ── botão de canto e menu ── */
  function posCanto(el, w, h) { const m = 8, c = C.canto || 'inf-esq'; el.style.left = el.style.right = el.style.top = el.style.bottom = ''; if (c.indexOf('esq') >= 0) el.style.left = m + 'px'; else el.style.right = m + 'px'; if (c.indexOf('inf') >= 0) el.style.bottom = (m + (w || 0)) + 'px'; else el.style.top = (m + (h || 0)) + 'px'; }
  function botao() {
    let b = document.getElementById('sh361-btn');
    if (!C.botao) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement('button'); b.id = 'sh361-btn'; b.type = 'button'; b.textContent = '⇕'; b.title = 'Telas do app e ocultar/mostrar o cabeçalho e o rodapé'; b.addEventListener('click', (e) => { e.stopPropagation(); menu(); }); document.body.appendChild(b); }
    posCanto(b, 0, 0); if ((C.canto || '').indexOf('inf') >= 0 && !C.rodape) { const nav = alvos().bot[0]; if (nav) { const r = nav.getBoundingClientRect(); if (r.height) b.style.bottom = (window.innerHeight - r.top + 8) + 'px'; } }
    if ((C.canto || '').indexOf('sup') >= 0 && !C.cabecalho) { const hd = alvos().top[0]; if (hd) { const r = hd.getBoundingClientRect(); if (r.height) b.style.top = (r.bottom + 8) + 'px'; } }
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
      + '<hr><button type="button" data-a="cfg">⚙️ Configurações</button><button type="button" data-a="ajuda">❓ Ajuda</button><hr>'
      + '<button type="button" data-a="rodape">' + (C.rodape ? '☑' : '☐') + ' Ocultar o rodapé</button><button type="button" data-a="cabecalho">' + (C.cabecalho ? '☑' : '☐') + ' Ocultar o cabeçalho</button>'
      + '<div class="tit">Ocultos, aparecem ao encostar o mouse na borda de baixo / de cima.</div>';
    document.body.appendChild(m);
    const b = document.getElementById('sh361-btn'), r = b ? b.getBoundingClientRect() : { left: 8, top: window.innerHeight - 40, bottom: window.innerHeight - 8, right: 38 };
    m.style.left = Math.max(6, Math.min(window.innerWidth - 230, r.left)) + 'px'; const mh = m.offsetHeight; m.style.top = (r.top - mh - 6 > 6 ? r.top - mh - 6 : r.bottom + 6) + 'px';
    m.addEventListener('click', (e) => { const x = e.target.closest('button'); if (!x) return; e.stopPropagation();
      if (x.dataset.i != null) { const it = bs[+x.dataset.i]; m.remove(); if (it && it.el) it.el.click(); return; }
      const a = x.dataset.a; m.remove();
      if (a === 'rodape' || a === 'cabecalho') definir({ [a]: !C[a] });
      else if (a === 'cfg') { const s = document.querySelector('#btn-settings-top'); if (s) s.click(); else if (window.App && App._openSettingsFullscreen) App._openSettingsFullscreen(); }
      else if (a === 'ajuda') { const h = document.querySelector('#btn-help-top, [id^="btn-help"], .topbar [title*="Ajuda"]'); if (h) h.click(); else if (window.DocApp && DocApp.abrir) DocApp.abrir(); }
    });
    setTimeout(() => document.addEventListener('pointerdown', function f(ev) { if (!m.contains(ev.target) && ev.target.id !== 'sh361-btn') { m.remove(); document.removeEventListener('pointerdown', f, true); } }, true), 0);
  }
  function definir(p) { Object.assign(C, p); gravar(); aplicar(); }
  /* ── seção nas Configurações do app (Mapa, 3D e aparelho) ── */
  function controlsHtml() {
    return '<div class="settings-section" data-cat="mapa" id="st-sh361"><h3>⇕ Cabeçalho e rodapé do app</h3>'
      + '<label class="radio-opt"><input type="checkbox" data-sh361="rodape"' + (C.rodape ? ' checked' : '') + '><span><span class="t">Ocultar o rodapé (botões das telas)</span><br><span class="d">Encoste o mouse na borda de baixo da tela para ele aparecer; o botão ⇕ do canto também leva às telas.</span></span></label>'
      + '<label class="radio-opt"><input type="checkbox" data-sh361="cabecalho"' + (C.cabecalho ? ' checked' : '') + '><span><span class="t">Ocultar o cabeçalho</span><br><span class="d">Encoste o mouse na borda de cima para ele aparecer.</span></span></label>'
      + '<label class="radio-opt"><input type="checkbox" data-sh361="botao"' + (C.botao ? ' checked' : '') + '><span><span class="t">Mostrar o botão ⇕ no canto</span><br><span class="d">Menu com as telas do app, Configurações, Ajuda e os dois "Ocultar".</span></span></label>'
      + '<label style="display:flex;gap:6px;align-items:center;margin-top:4px">Canto do botão <select data-sh361="canto">' + [['inf-esq', 'inferior esquerdo'], ['inf-dir', 'inferior direito'], ['sup-esq', 'superior esquerdo'], ['sup-dir', 'superior direito']].map(([v, r]) => '<option value="' + v + '"' + (C.canto === v ? ' selected' : '') + '>' + r + '</option>').join('') + '</select></label></div>';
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
