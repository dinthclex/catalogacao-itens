/* ============================================================================================================================================
 * js/abertura-rapida.js — [347ª rodada] ABERTURA DO APP: A ESTRUTURA APARECE PRIMEIRO, O RESTO CARREGA EM SEGUNDO PLANO (window.AberturaRapida347)
 *
 * Pedido literal: "Ao abrir o app, a estrutura do app deve ser colocada na tela e os outros arquivos devem ser carregados em segundo plano."
 *
 * Causa: o app tem ~720 arquivos de script (~30 MB) carregados em sequência antes de a primeira tela ser montada pelo js/app.js; até lá só a
 *   barra fina "Carregando…" aparecia e o resto da tela ficava vazio.
 *
 * O que faz:
 *   1. ESTRUTURA NA HORA (padrão "app shell"): ao sair do app, guarda um retrato leve da estrutura que estava na tela (cabeçalho, rodapé e a
 *      área de conteúdo, sem os dados) no localStorage. Na próxima abertura, este arquivo — o 1º do <body> depois dos elementos fixos — desenha
 *      esse retrato imediatamente, dentro de um Shadow DOM (isolado: nenhum getElementById/querySelector do app enxerga as cópias), com os
 *      estilos já calculados gravados em cada elemento (fica igual à tela real, sem depender de nenhuma folha de estilo carregar). A área de conteúdo mostra um esqueleto animado e o progresso "N de M arquivos". Quando o app termina de montar
 *      a tela de verdade (a barra #boot-bar some), o retrato se desfaz suavemente e a tela real fica no lugar, sem salto. Sem retrato ainda
 *      (1ª abertura), desenha uma estrutura genérica (cabeçalho com o título + rodapé com as abas).
 *   2. SEGUNDO PLANO: arquivos que são só dados e não são necessários para a 1ª tela (o inventário gerado da Documentação do app,
 *      js/doc-app-inventario.js, 1,5 MB) saem da fila de abertura e são carregados quando o navegador fica ocioso depois que o app abriu.
 *      Os módulos que acrescentam itens ao inventário durante a abertura acrescentam a um inventário provisório, que é juntado ao
 *      inventário completo quando ele chega (setter em window.DOC_APP_INVENTARIO); a Documentação espera o inventário antes de abrir.
 *
 * JavaScript global puro; funciona em file:///, pelo index.php e pelo servidor Node (server/receive.js). Fica desligado dentro de iframes
 * (prévias, extensão) e com localStorage indisponível (só a estrutura genérica).
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.AberturaRapida347) return;
  const CH = 'abertura347', CH_N = 'abertura347n', noTopo = (() => { try { return window.top === window; } catch (e) { return false; } })();
  const ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* cheio ou bloqueado */ } } };

  /* ── 2. inventário da Documentação em segundo plano: provisório agora, completo depois (juntando o que os módulos acrescentaram) ── */
  let _inv = { itens: [], provisorio347: true }, _invPronto = null, _okInv = null;
  _invPronto = new Promise((ok) => { _okInv = ok; });
  try {
    Object.defineProperty(window, 'DOC_APP_INVENTARIO', { configurable: true, enumerable: true, get: () => _inv,
      set: (novo) => { if (novo && Array.isArray(novo.itens) && _inv && _inv.provisorio347) { const vistos = new Set(novo.itens.map((x) => x && x.k)); novo.itens = _inv.itens.filter((x) => !x || !vistos.has(x.k)).concat(novo.itens); } _inv = novo; if (novo && !novo.provisorio347) _okInv(); } });
  } catch (e) { /* navegador antigo: o script do inventário substitui direto */ }
  function carregarDepois(src) {
    return new Promise((ok) => { const s = document.createElement('script'); s.src = src; s.onload = () => ok(true); s.onerror = () => { console.warn('[abertura] não carregou', src); ok(false); }; document.head.appendChild(s); });
  }
  const ociosos = (fn) => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 4000 }) : setTimeout(fn, 600));
  function segundoPlano() { ociosos(() => carregarDepois('js/doc-app-inventario.js').then((ok) => { if (!ok || _inv.provisorio347) _okInv(); })); }
  /* a Documentação do app espera o inventário completo (normalmente já chegou: carrega 1 a 2 s depois da abertura) */
  (function envolverDoc(n) {
    const D = window.DocApp; if (D && D.abrir && !D._esp347) { D._esp347 = true; const a0 = D.abrir; D.abrir = function (...a) { return _invPronto.then(() => { try { D.itens && D.itens(true); } catch (e) { /* ignora */ } return a0.apply(this, a); }); }; return; }
    if (n < 400) setTimeout(() => envolverDoc(n + 1), 150);
  })(0);

  /* ── 1. estrutura na hora ── */
  let host = null, raiz = null, lidos = 0, total = +(ls.get(CH_N) || 0) || 720, fim = false;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const CSS = `:host{font-family:inherit}
    .esq347{position:fixed;inset:0;z-index:1999;display:flex;flex-direction:column;background:var(--bg,#14161b);color:var(--text,#e6e6e6);font-family:inherit;pointer-events:auto;cursor:progress;transition:opacity .22s ease}
    .esq347.saindo{opacity:0}
    .esq347 [data-r347]{pointer-events:none}
    .esq347-meio{flex:1;min-height:0;position:relative;overflow:hidden;padding:18px;display:flex;flex-direction:column;gap:12px}
    .esq347-l{height:14px;border-radius:7px;background:linear-gradient(90deg,rgba(255,255,255,.05) 0,rgba(255,255,255,.12) 40%,rgba(255,255,255,.05) 80%);background-size:300% 100%;animation:esq347 1.4s linear infinite}
    .esq347-c{flex:1;border-radius:10px;background:linear-gradient(90deg,rgba(255,255,255,.035) 0,rgba(255,255,255,.08) 40%,rgba(255,255,255,.035) 80%);background-size:300% 100%;animation:esq347 1.6s linear infinite}
    @keyframes esq347{from{background-position:100% 0}to{background-position:-200% 0}}
    .esq347-p{position:absolute;left:50%;bottom:22px;transform:translateX(-50%);min-width:240px;padding:8px 12px;border-radius:10px;background:rgba(0,0,0,.45);font:12px system-ui,sans-serif;color:#ddd;text-align:center}
    .esq347-b{height:4px;border-radius:2px;background:rgba(255,255,255,.12);margin-top:6px;overflow:hidden}.esq347-b>i{display:block;height:100%;width:0;background:var(--accent,#6aa9ff);transition:width .15s linear}
    .esq347-gen-top{height:52px;display:flex;align-items:center;gap:10px;padding:0 14px;border-bottom:1px solid rgba(255,255,255,.08);background:var(--bg-elev-1,#1b1e25);font:600 16px system-ui,sans-serif}
    .esq347-gen-nav{height:60px;display:flex;justify-content:space-around;align-items:center;border-top:1px solid rgba(255,255,255,.08);background:var(--bg-elev-1,#1b1e25);font:12px system-ui,sans-serif;color:#aaa}`;
  const meio = () => '<div class="esq347-meio"><div class="esq347-l" style="width:38%"></div><div class="esq347-l" style="width:62%"></div><div class="esq347-c"></div>' +
    '<div class="esq347-p"><span class="esq347-t">Abrindo o app…</span><div class="esq347-b"><i></i></div></div></div>';
  const generico = () => '<div class="esq347-gen-top">📦 Catalogação de Itens</div>' + meio() +
    '<div class="esq347-gen-nav"><span>📋 Tabela</span><span>🗂️ Cartões</span><span>🖼️ Fotos</span><span>🗺️ Mapa</span><span>🔍 Buscar</span></div>';
  function mostrar() {
    if (!noTopo || !document.body || /[?&](previaExportacao|semAbertura347)=/.test(location.search)) return;
    host = document.createElement('div'); host.id = 'abertura347'; host.setAttribute('aria-busy', 'true');
    const sr = host.attachShadow ? host.attachShadow({ mode: 'closed' }) : null; if (!sr) return;
    let ret = null; try { ret = JSON.parse(ls.get(CH) || 'null'); } catch (e) { ret = null; }
    const corpo = ret && ret.html ? ret.html.replace('<!--meio347-->', meio()) : generico();
    sr.innerHTML = '<style>' + CSS + '</style><div class="esq347 ' + esc(ret && ret.tema || '') + '" style="' + esc(ret && ret.estilo || '') + '">' + corpo + '</div>';
    raiz = sr.querySelector('.esq347'); document.body.appendChild(host);
    document.addEventListener('load', (e) => { if (e.target && e.target.tagName === 'SCRIPT') { lidos++; if (!(lidos % 8)) progresso(); } }, true);
    progresso();
  }
  function progresso() {
    if (!raiz) return; const f = Math.min(1, lidos / total), t = raiz.querySelector('.esq347-t'), b = raiz.querySelector('.esq347-b>i');
    if (t) t.textContent = lidos ? 'Abrindo o app… ' + Math.min(lidos, total) + ' de ' + total + ' arquivos' : 'Abrindo o app…'; if (b) b.style.width = Math.round(f * 100) + '%';
  }
  function sair() {
    if (fim) return; fim = true; ls.set(CH_N, String(Math.max(100, lidos || document.scripts.length)));
    if (raiz) { raiz.classList.add('saindo'); setTimeout(() => { host && host.remove(); host = raiz = null; }, 260); }
    setTimeout(guardar, 4000); segundoPlano();
  }
  /* retrato da estrutura visível (só cabeçalho/rodapé; a área de conteúdo vira o esqueleto). Elementos escondidos não entram; o "display"
   * calculado de cada um vai junto (no Shadow DOM as regras que dependem de classes do <body> não se aplicam). */
  const PROPS = ['display', 'flex-direction', 'flex-wrap', 'align-items', 'justify-content', 'gap', 'flex-grow', 'flex-shrink', 'padding', 'margin',
    'border-top', 'border-right', 'border-bottom', 'border-left', 'border-radius', 'background-color', 'background-image', 'color', 'font-family', 'font-size',
    'font-weight', 'line-height', 'letter-spacing', 'text-align', 'white-space', 'overflow', 'opacity', 'text-overflow', 'vertical-align', 'box-shadow'];
  const ESPECIFICO = /(^|[\s_-])(map|mapa|map2d|tbm|planta|v3d|camera|grade|grid|bsp-leaf|view3d|bottombar-mapa|topbar-mapa)([\s_-]|$)/i;
  function retratar(el, topo) {
    if (/^(SCRIPT|TEMPLATE|CANVAS|IFRAME|VIDEO|AUDIO|OBJECT|EMBED|IMG|STYLE|LINK)$/.test(el.tagName)) return null;
    const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden' || cs.position === 'fixed') return null;
    /* [350ª] "Ao recarregar o app, tendo acessado antes o Mapa 2D [...], enquanto a tela carrega, acaba aparecendo partes da tela do mapa 2D." —
       o retrato pegava também o que a tela do mapa põe no cabeçalho e no rodapé (barras da Planta, do 3D, da grade). Só a estrutura do app entra. */
    if (!topo && ESPECIFICO.test((el.id || '') + ' ' + (typeof el.className === 'string' ? el.className : ''))) return null;
    if (el instanceof SVGElement) { const c = el.cloneNode(true); c.removeAttribute('id'); c.querySelectorAll('[id]').forEach((x) => x.removeAttribute('id')); const r = el.getBoundingClientRect(); c.setAttribute('style', 'width:' + r.width + 'px;height:' + r.height + 'px;color:' + cs.color); return c; }
    const c = document.createElement(/^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(el.tagName) ? 'span' : el.tagName === 'A' ? 'span' : el.tagName.toLowerCase());
    if (el.className && typeof el.className === 'string') c.className = el.className;   /* só para leitura: os estilos vão em linha (abaixo) */
    const r = el.getBoundingClientRect();
    let st = 'box-sizing:border-box;' + PROPS.map((k) => k + ':' + cs.getPropertyValue(k)).join(';') + ';flex-basis:auto;';
    st += topo ? 'width:100%;height:' + r.height + 'px;flex:none;' : 'width:' + r.width + 'px;height:' + r.height + 'px;';
    if (cs.position === 'absolute') st += 'position:absolute;left:' + (r.left - (el.offsetParent ? el.offsetParent.getBoundingClientRect().left : 0)) + 'px;top:' + (r.top - (el.offsetParent ? el.offsetParent.getBoundingClientRect().top : 0)) + 'px;';
    else if (cs.position === 'relative' || cs.position === 'sticky') st += 'position:relative;';
    if (/^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(el.tagName) && cs.display.indexOf('inline') === 0) st = st.replace(/display:[^;]*/, 'display:inline-flex') + 'align-items:center;justify-content:' + (el.tagName === 'BUTTON' ? 'center' : 'flex-start') + ';overflow:hidden;';
    c.setAttribute('style', st);
    if (el.tagName === 'SELECT') { const o = el.options[el.selectedIndex]; c.textContent = o ? o.textContent : ''; return c; }
    if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') { c.textContent = el.type === 'password' ? '' : (el.value || el.placeholder || ''); if (!el.value) c.style.opacity = '0.6'; return c; }
    for (const f of el.childNodes) { if (f.nodeType === 3) c.appendChild(f.cloneNode()); else if (f.nodeType === 1) { const k = retratar(f, false); if (k) c.appendChild(k); } }
    return c;
  }
  function guardar() {
    try {
      if (!noTopo) return; const sh = document.body.classList.contains('classic-mode-active') ? document.getElementById('classic-shell') : document.getElementById('app');
      if (!sh || sh.offsetHeight < 100) return;
      const partes = [...sh.children].filter((e) => e.offsetHeight > 0); if (!partes.length) return;
      const maior = partes.reduce((a, b) => (b.offsetHeight > a.offsetHeight ? b : a));
      let html = '';
      partes.forEach((e) => { if (e === maior) { html += '<!--meio347-->'; return; } const r = retratar(e, true); if (r) html += r.outerHTML; });
      if (html.length > 400000 || html.indexOf('<!--meio347-->') < 0) html = '';
      const cb = getComputedStyle(document.body); ls.set(CH, JSON.stringify({ html, v: (window.Utils && Utils.APP_VERSION) || '', tema: '', estilo: 'background:' + cb.backgroundColor + ';color:' + cb.color + ';font-family:' + cb.fontFamily.replace(/"/g, "'"), em: Date.now() }));
    } catch (e) { /* ignora */ }
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && fim) guardar(); });
  window.addEventListener('pagehide', () => { if (fim) guardar(); });

  mostrar();
  /* o app montou a 1ª tela: #boot-bar recebe "hidden" (js/app.js). Reserva: 4 s depois do "load". */
  const bb = document.getElementById('boot-bar');
  if (bb && window.MutationObserver) new MutationObserver(() => { if (bb.classList.contains('hidden')) sair(); }).observe(bb, { attributes: true, attributeFilter: ['class'] });
  window.addEventListener('load', () => setTimeout(sair, 4000));
  window.AberturaRapida347 = { guardar, sair, inventarioPronto: () => _invPronto, carregarDepois, _estado: () => ({ lidos, total, fim, mostrando: !!host }) };
})();
