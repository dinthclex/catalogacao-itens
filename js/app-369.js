/* js/app-369.js — [369ª lote 2] notificações com botão "Ir", abrir o mapa ao importar. JavaScript global puro; funciona em file:///.
 *
 * Pedidos:
 *  • "Além de dizer o caminho, deve ter um botão que leva para o que a mensagem está dizendo. Por exemplo, quando indica um caminho para as
 *    'configurações 3D', deve ter um botão de link para o que foi mencionado." — toda notificação cujo texto cita um caminho das
 *    Configurações 3D, Configurações 2D ou Configurações do app (ex.: "Ver em Configurações 3D › 🧪 Teste de hardware") ganha o botão
 *    "↗ Ir": abre a janela certa, abre a seção citada, rola até ela e a destaca por 2 s.
 *  • "Na importação de arquivos, ao se importar usando o botão ou o clicar, arrastar e soltar, deve ter opção sobre isso nas configurações do
 *    app. Por padrão, continua apenas importando, sem abrir o mapa importado. Deve ter opção para abrir o mapa que está sendo importado." —
 *    ⚙️ Configurações do app › "📥 Ao importar um mapa": Só importar (padrão) / Importar e abrir o mapa. Vários arquivos de uma vez: abre o
 *    PRIMEIRO mapa novo (na ordem dos arquivos) e a notificação lista os outros, cada um com um botão para abri-lo.
 */
(function () {
  'use strict';
  if (window.App369) return;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const sem = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N} ]/gu, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
  const espera = (ms) => new Promise((r) => setTimeout(r, ms));

  /* ═════════ caminho citado numa mensagem ═════════ */
  const ALVOS = [
    { re: /configura[cç][oõ]es (do )?3d|config(\.|urações)? 3d|⚙️ ?3d/i, alvo: '3d' },
    { re: /configura[cç][oõ]es (do )?2d|⚙️ ?2d/i, alvo: '2d' },
    { re: /configura[cç][oõ]es do app|⚙️ configura[cç][oõ]es(?! (2d|3d|do 2d|do 3d))/i, alvo: 'app' },
  ];
  function lerCaminho(txt) {
    const t = String(txt || '');
    for (const a of ALVOS) {
      const m = a.re.exec(t); if (!m) continue;
      let resto = t.slice(m.index + m[0].length);
      const segs = [];
      while (/^\s*[›>]/.test(resto)) {
        resto = resto.replace(/^\s*[›>]\s*/, '');
        const fim = resto.search(/\s[›>]|[.;:)(]\s|[.;)]$|\s—\s|"|,\s/);
        const seg = (fim < 0 ? resto : resto.slice(0, fim)).trim(); if (!seg) break;
        segs.push(seg); resto = fim < 0 ? '' : resto.slice(fim);
      }
      return { alvo: a.alvo, segs };
    }
    return null;
  }
  /* abre a janela e procura a seção citada */
  async function abrirJanela(alvo) {
    if (alvo === 'app') {
      if (window.App && App._openSettingsFullscreen) await App._openSettingsFullscreen();
      await espera(500); return document.getElementById('settings-fullscreen-overlay') || document;
    }
    const V = window.View3D, M = window.MapView;
    if (alvo === '3d') {
      if (V && V._running && V._openMapConfig) await V._openMapConfig();
      else if (window.MapConfig && M && M._map) await MapConfig.open(M._map, { context: '3d' });
      else if (window.Utils) Utils.toast('Abra o Ver em 3D (ou um mapa) para chegar às Configurações 3D.', { type: 'warn' });
    } else if (M && M._openMapConfig) await M._openMapConfig();
    await espera(500); return document.querySelector('.mapconfig-sheet') || document;
  }
  /* [375ª B] 'Abri a janela; a seção "📏 Métrica deste dispositivo explica como resolver…" não foi encontrada pelo nome.' — CAUSA: o caminho do aviso
     ia até o fim da frase (o nome da seção e a explicação juntos) e o título procurado era a frase inteira. Agora, não achando, o final da frase é
     cortado palavra por palavra até sobrar o nome de uma seção (com pelo menos 2 palavras, ou a única que houver). */
  function acharSecao(raiz, segs) {
    const el = acharSecao0(raiz, segs); if (el && el.__completo375) { delete el.__completo375; return el; }
    if (!segs.length) return el;
    const ini = segs.slice(0, -1), p = String(segs[segs.length - 1]).trim().split(/\s+/), min = Math.min(2, p.length);
    for (let n = p.length - 1; n >= min; n--) { const e2 = acharSecao0(raiz, ini.concat(p.slice(0, n).join(' ')), true); if (e2 && e2.__completo375) { delete e2.__completo375; return e2; } }
    return el;
  }
  function acharSecao0(raiz, segs, exato) {
    let alvo = null, escopo = raiz;
    for (const seg of segs) {
      const s = sem(seg); if (!s) continue;
      const cands = Array.from(escopo.querySelectorAll('summary, h2, h3, h4, legend, .mapconfig-section-title, .settings-section-title, .t, label, b, strong, button, div[style*="font-weight"]'));
      let melhor = null, nota = 0;
      for (const c of cands) {
        if (!c.offsetParent && !(c.closest('details'))) continue;
        const tx = sem(c.textContent).slice(0, 160); if (!tx) continue;
        let n = tx === s ? 3 : tx.startsWith(s) ? 2 : tx.includes(s) ? 1 : 0;
        if (exato && n < 2) n = 0;   /* nome encurtado: só vale começo ou igual */
        if (n && c.tagName === 'BUTTON') n -= 0.5;   /* atalhos do índice da janela perdem para o título da própria seção */
        if (n > nota || (n === nota && n && melhor && tx.length < sem(melhor.textContent).length)) { melhor = c; nota = n; }
      }
      if (!melhor) return alvo;
      alvo = melhor; escopo = melhor.closest('details, .mapconfig-section, .settings-section, section') || escopo;
    }
    if (alvo) alvo.__completo375 = true;
    return alvo;
  }
  async function ir(caminho) {
    let raiz = await abrirJanela(caminho.alvo);
    let el = null;
    /* a janela monta as seções aos poucos: tenta por até ~3 s */
    for (let i = 0; caminho.segs.length && i < 12; i++) {
      el = acharSecao(raiz, caminho.segs);
      if (el && el.tagName !== 'BUTTON') break;
      await espera(250); if (!raiz.isConnected) raiz = document.querySelector('.mapconfig-sheet') || document.getElementById('settings-fullscreen-overlay') || document;
    }
    if (el && el.tagName === 'BUTTON') { el.click(); await espera(400); const e2 = acharSecao(raiz, caminho.segs); if (e2 && e2.tagName !== 'BUTTON') el = e2; }
    if (!el) { if (caminho.segs.length && window.Utils) Utils.toast('Abri a janela; a seção "' + caminho.segs.join(' › ') + '" não foi encontrada pelo nome.', { duration: 3500 }); return; }
    for (let d = el.closest('details'); d; d = d.parentElement && d.parentElement.closest('details')) d.open = true;
    const caixa = el.closest('details, .mapconfig-section, .settings-section, section, label') || el;
    try { if (window.Blindagem378) Blindagem378.rolarAte(caixa); else caixa.scrollIntoView({ block: 'center' }); } catch (e) { caixa.scrollIntoView(); }   /* [378ª] chega de verdade: as alturas estimadas da folha mudam no caminho */
    const o0 = caixa.style.outline, f0 = caixa.style.outlineOffset;
    caixa.style.outline = '3px solid #facc15'; caixa.style.outlineOffset = '2px';
    setTimeout(() => { caixa.style.outline = o0; caixa.style.outlineOffset = f0; }, 2200);
  }
  /* [380ª, A9] Pedido (verbatim): "Cliquei e as 'configurações 3D' abriram. Porém, quando cliquei novamente no botão, não funcionou mais. O botão deve permanecer funcional, enquanto a
     notificação está aparecendo e quando ela fica no histórico do sininho." CAUSA: ao fechar, a janela das Configurações continua guardada na página, escondida. O botão "Ver quais são"
     e outros três perguntavam só se ela existia, e por isso não a abriam de novo. E, com ela aberta, a rolagem até a parte pedida parava no meio (as alturas mudam no caminho). */
  const folhaVista = () => { const s = document.querySelector('.mapconfig-sheet'); return s && s.getClientRects().length && s.getBoundingClientRect().width > 50 && getComputedStyle(s).visibility !== 'hidden' ? s : null; };
  /** abre as Configurações 3D, se não estiverem à vista, e chega até o elemento do seletor (com destaque) */
  async function abrirEm(sel, semDestaque) {
    if (!folhaVista()) await abrirJanela('3d'); let e = null; for (let i = 0; i < 40; i++) { e = sel && document.querySelector(sel); if (e || !sel) break; await espera(150); } if (!e) return false;
    for (let d = e.closest('details'); d; d = d.parentElement && d.parentElement.closest('details')) d.open = true; const c = e.closest('.mapconfig-section, .settings-section, section, label') || e;
    const rolar = () => { try { if (window.Blindagem378) Blindagem378.rolarAte(c); else c.scrollIntoView({ block: 'start' }); } catch (er) { c.scrollIntoView(); } }; rolar();
    /* na primeira abertura a janela ainda recebe partes por uns segundos, e a que foi pedida desce: confere e volta a ela, a não ser que a pessoa já tenha rolado */
    let mexeu = false; const f = folhaVista(), mx = () => { mexeu = true; }; if (f) ['wheel', 'pointerdown', 'touchstart'].forEach((t) => f.addEventListener(t, mx, { once: true, passive: true, capture: true })); addEventListener('keydown', mx, { once: true, capture: true });
    [350, 900, 1700, 2800, 4200].forEach((t) => setTimeout(() => { if (mexeu || !c.isConnected || !folhaVista()) return; const r = c.getBoundingClientRect(); if (r.top < 30 || r.top > innerHeight - 90) rolar(); }, t));
    if (!semDestaque) { c.style.outline = '3px solid #facc15'; c.style.outlineOffset = '2px'; setTimeout(() => { c.style.outline = ''; c.style.outlineOffset = ''; }, 2200); } return true;
  }
  /* ═════════ botão nas notificações ═════════ */
  function decorar(en, msg) {
    if (!en || !en.el || en.el.__ir369) return; en.el.__ir369 = true;
    const c = lerCaminho(msg); if (!c) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'toast-ir369'; b.textContent = '↗ Ir';
    b.title = 'Abrir ' + ({ '3d': 'as Configurações 3D', '2d': 'as Configurações 2D', app: 'as Configurações do app' })[c.alvo] + (c.segs.length ? ' › ' + c.segs.join(' › ') : '');
    b.style.cssText = 'pointer-events:auto;margin-left:10px;padding:1px 8px;border:1px solid currentColor;border-radius:6px;background:rgba(255,255,255,.08);color:inherit;font:inherit;font-size:12px;line-height:1.3;cursor:pointer;vertical-align:baseline';
    b.addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); const f = en.el.querySelector('.toast-fechar'); if (f) f.click(); ir(c).catch((er) => console.warn('[notificação › Ir]', er)); });
    const f = en.el.querySelector('.toast-fechar'); if (f) en.el.insertBefore(b, f); else en.el.appendChild(b);
  }
  (function ganchoToast() {
    const U = window.Utils; if (!U || !U.toast) { setTimeout(ganchoToast, 300); return; } if (U.__toast369) return; U.__toast369 = true;
    const t0 = U.toast;
    U.toast = function (msg) { const r = t0.apply(this, arguments); try { if (typeof msg === 'string' && this._toastRegistry) decorar(this._toastRegistry.get(msg), msg); } catch (e) { /* ignora */ } return r; };
  })();
  /* notificação com botões de ação (lista de mapas importados) */
  function toastBotoes(texto, botoes, duracao) {
    const U = window.Utils; if (!U) return; U.toast(texto, { duration: duracao || 12000 });
    const en = U._toastRegistry && U._toastRegistry.get(texto); if (!en || !en.el) return;
    const f = en.el.querySelector('.toast-fechar');
    botoes.forEach(([rot, fn, tit]) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'toast-ir369'; b.textContent = rot; if (tit) b.title = tit;
      b.style.cssText = 'pointer-events:auto;margin-left:8px;padding:1px 8px;border:1px solid currentColor;border-radius:6px;background:rgba(255,255,255,.08);color:inherit;font:inherit;font-size:12px;line-height:1.3;cursor:pointer';
      b.addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); fn(b, en); });
      if (f) en.el.insertBefore(b, f); else en.el.appendChild(b);
    });
  }

  /* ═════════ abrir o mapa ao importar ═════════ */
  const LS_IMP = 'importarAbrir369';
  const lerImp = () => { try { return localStorage.getItem(LS_IMP) === 'abrir' ? 'abrir' : 'nao'; } catch (e) { return 'nao'; } };
  async function gravarImp(v) { try { localStorage.setItem(LS_IMP, v); } catch (e) { /* ignora */ } try { if (window.DB) await DB.setSetting(LS_IMP, v); } catch (e) { /* ignora */ } }
  async function abrirMapa(id) {
    if (!window.DB) return;
    await DB.setCurrentMap(id);
    const A = window.App, M = window.MapView;
    try {
      if (A && A.currentView === 'mapa' && M && M._showScreen) await M._showScreen(M._screen && M._screen !== 'entry' ? M._screen : 'planta');
      else if (A && A.navigate) { await A.navigate('mapa'); await espera(400); if (M && M._showScreen) await M._showScreen('planta'); }
    } catch (e) { console.warn('[importar › abrir]', e); }
  }
  (function ganchoImport() {
    const SV = window.SettingsView; if (!SV || typeof SV._importarArquivos !== 'function' || !window.DB) { setTimeout(ganchoImport, 500); return; } if (SV.__imp369) return; SV.__imp369 = true;
    const i0 = SV._importarArquivos;
    SV._importarArquivos = async function (e) {
      let antes = null;
      if (lerImp() === 'abrir') { try { antes = new Set((await DB.getAllMaps()).map((m) => m.id)); } catch (er) { antes = null; } }
      const r = await i0.apply(this, arguments);
      if (antes) {
        try {
          const todos = await DB.getAllMaps(); const novos = todos.filter((m) => !antes.has(m.id));
          if (novos.length) {
            const nome = (m) => (window.Mapping && Mapping.displayName ? Mapping.displayName(m) : (m.nome || m.name || m.id));
            await abrirMapa(novos[0].id);
            if (novos.length === 1) { if (window.Utils) Utils.toast('📥 Mapa importado e aberto: ' + nome(novos[0]) + '.', { duration: 4000 }); }
            else toastBotoes('📥 ' + novos.length + ' mapas importados. Aberto: ' + nome(novos[0]) + '. Abrir outro:', novos.slice(1, 7).map((m) => ['🗺️ ' + String(nome(m)).slice(0, 28), () => abrirMapa(m.id), 'Abrir o mapa ' + nome(m)]), 15000);
          }
        } catch (er) { console.warn('[importar › abrir]', er); }
      }
      return r;
    };
  })();
  /* opção em ⚙️ Configurações do app, logo depois de "🎬 Ao abrir o app" */
  function decorarConfig() {
    const ref = document.querySelector('#settings-fullscreen-overlay label.ab367, .settings-raiz label.ab367') || (document.getElementById('st-import') && document.getElementById('st-import').closest('label, div'));
    if (!ref || ref.parentNode.querySelector('.imp369')) return;
    const d = document.createElement('label'); d.className = 'radio-opt imp369'; d.style.cssText = 'margin-top:8px;display:flex;flex-direction:column;gap:4px;align-items:stretch';
    const v = lerImp();
    d.innerHTML = '<span class="t">📥 Ao importar um mapa (botão Importar ou arrastando o arquivo para a janela)</span>'
      + '<select data-imp369><option value="nao"' + (v === 'nao' ? ' selected' : '') + '>Só importar (padrão)</option><option value="abrir"' + (v === 'abrir' ? ' selected' : '') + '>Importar e abrir o mapa importado</option></select>'
      + '<span class="d">Com vários arquivos de uma vez, abre o primeiro mapa novo e a notificação traz um botão para abrir cada um dos outros. Backups inteiros e mapas que só atualizaram um já existente não trocam o mapa aberto.</span>';
    ref.after(d);
  }
  document.addEventListener('change', (e) => { const s = e.target && e.target.closest && e.target.closest('select[data-imp369]'); if (!s) return; e.stopPropagation(); gravarImp(s.value); try { Utils.toast('Ao importar um mapa: ' + s.options[s.selectedIndex].text.replace(/ \(padrão\)/, '') + '.', { duration: 2600 }); } catch (er) { /* ignora */ } }, true);
  setInterval(() => { try { if (document.getElementById('settings-fullscreen-overlay')) decorarConfig(); } catch (e) { /* ignora */ } }, 700);
  (async function lerDoBanco() { for (let i = 0; i < 40 && !window.DB; i++) await espera(250); try { const v = window.DB && await DB.getSetting(LS_IMP, null); if (v === 'abrir' || v === 'nao') localStorage.setItem(LS_IMP, v); } catch (e) { /* ignora */ } })();

  window.App369 = { lerCaminho, ir, abrirEm, folhaVista, toastBotoes, abrirMapa, lerImp };
})();
