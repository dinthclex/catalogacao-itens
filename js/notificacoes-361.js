/* js/notificacoes-361.js — [361ª, lote A] HISTÓRICO DE NOTIFICAÇÕES (window.Notificacoes361)
 *
 * Pedido (verbatim): "Deve ser possível acessar todas as notificações que foram feitas desde que o app foi carregado na página. Reinicia ao
 * recarregar a página. Uma janela de histórico de notificações. Os estilos aplicados às notificações devem ser preservados nessa lista."
 *
 * Como funciona: um observador vê cada notificação que entra na página (.toast — as do Utils.toast e as que outros módulos montam com a mesma
 * classe) e guarda uma CÓPIA do elemento (classes e estilos: ok, aviso, erro, info…), a hora e quantas vezes repetiu ("x3"). Só em memória:
 * recarregar a página zera. A janela "🔔 Notificações" (botão 🔔 no cabeçalho, ao lado de ⚙️; também no menu ⇕ do canto) lista da mais nova
 * para a mais antiga, com o MESMO visual de quando apareceram, filtro por texto e por tipo, copiar o texto e limpar.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const L = [];   /* { id, t, el (cópia), txt, tipo, n } */
  const MAX = 2000;
  const tipoDe = (el) => { const m = /toast--([a-z]+)/.exec(el.className || ''); return m ? m[1] : 'info'; };
  const textoDe = (el) => { const s = el.querySelector('.toast-txt'); return ((s ? s.textContent : el.textContent) || '').replace(/✕\s*$/, '').trim(); };
  /* [375ª B] "Quando se clica no sinho, além da lista das últimas notificações, ficam flutuando as mesmas notificações (duplicatas delas)." — CAUSA: a
     cópia que voa até o sininho (.notif374-saindo) também era vista por este observador como uma notificação nova: entrava na lista em dobro e, como
     a classe dela é position:fixed, a "linha" dela na lista aparecia solta na tela, no lugar do voo. A cópia do voo não é mais registrada. */
  function registrar(el) {
    if (!el || el.nodeType !== 1 || el._n361 || el.hasAttribute('data-n361') || el.classList.contains('notif374-saindo') || (el.closest && el.closest('#notif361'))) return; el._n361 = true;   /* as cópias da própria lista não contam */
    const c = copiar370(el);
    const tx0 = textoDe(el), m0 = / x(\d+)$/.exec(tx0);   /* a mesma notificação pode já chegar com " x2" (repetida antes de o observador vê-la) */
    const reg = { id: L.length + 1, t: new Date(), el: c, orig: el, txt: m0 ? tx0.replace(/ x\d+$/, '') : tx0, tipo: tipoDe(el), n: m0 ? +m0[1] : 1 };
    L.push(reg); if (L.length > MAX) L.shift();
    /* o mesmo toast repetido (" x2", " x3"…) atualiza a contagem desta entrada */
    const alvo = el.querySelector('.toast-txt') || el;
    try { new MutationObserver(() => { const m = / x(\d+)$/.exec(textoDe(el)); if (m) { reg.n = +m[1]; reg.tUlt = new Date(); const s = reg.el.querySelector('.toast-txt') || reg.el; s.textContent = textoDe(el); } atualizarJanela(); }).observe(alvo, { childList: true, characterData: true, subtree: true }); } catch (e) { /* ignora */ }
    /* [370ª] botões que entram depois (↗ Ir, botões de escolha) também vão para a cópia, enquanto a notificação estiver na tela */
    try { const mb = new MutationObserver((ms) => { if (!el.isConnected) { mb.disconnect(); return; } if (!ms.some((m) => [...m.addedNodes, ...m.removedNodes].some((n) => n.nodeType === 1 && (n.tagName === 'BUTTON' || (n.querySelector && n.querySelector('button')))))) return; const nc = copiar370(el); const s0 = reg.el.querySelector('.toast-txt'), s1 = nc.querySelector('.toast-txt'); if (s0 && s1) s1.textContent = s0.textContent; reg.el = nc; atualizarJanela(); }); mb.observe(el, { childList: true, subtree: true }); setTimeout(() => mb.disconnect(), 120000); } catch (e) { /* ignora */ }
    atualizarJanela(); botaoContador();
  }
  /** [370ª] Pedido: "os registros das notificações devem ser como apareceram, ou seja, devem ficar com botões que estavam nela e tudo que
   *  estava na notificação quando elas apareceram na tela" (ex.: o "↗ Ir" do aviso do teste de hardware). Antes a cópia tirava TODOS os
   *  botões. Agora só o ✕ sai; os outros ficam, marcados com a posição, e o clique na lista aciona o botão original da notificação (o mesmo
   *  código de quando ela estava na tela — funciona mesmo depois que ela sumiu, porque o botão original continua guardado na memória). */
  function copiar370(el) {
    const c = el.cloneNode(true); c.setAttribute('data-n361', '1'); c.querySelectorAll('.toast-fechar').forEach((b) => b.remove());
    const orig = [...el.querySelectorAll('button')].filter((b) => !b.classList.contains('toast-fechar'));
    [...c.querySelectorAll('button')].forEach((b, i) => { b.dataset.n370 = String(i); b.disabled = false; b.style.pointerEvents = 'auto'; b.style.cursor = 'pointer'; });
    c.__orig370 = orig; return c;
  }
  function clicarCopia370(bt) {
    const linha = bt.closest('[data-n361]'); const r = linha && L.find((x) => x.el === linha.__src370); if (!r) return;
    const o = r.el.__orig370 && r.el.__orig370[+bt.dataset.n370]; if (!o) return;
    try { o.click(); } catch (e) { console.warn('[notificações › botão]', e); }
  }
  /* [375ª B] "todas as notificações devem aparecer": avisos que não são .toast também entram na lista (atualização do app, campos adaptativos
     concluídos), e o cartão de FPS baixo entra como uma linha com o botão que o reabre */
  const OUTROS = '.aviso-atualizacao304, #ad374-fim';
  /** anotar(texto, tipo, [[rótulo, função, título]]) — só na lista (nada aparece na tela) */
  function anotar(txt, tipo, botoes) {
    const e = document.createElement('div'); e.className = 'toast toast--' + (tipo || 'info'); const s = document.createElement('span'); s.className = 'toast-txt'; s.textContent = txt; e.appendChild(s);
    (botoes || []).forEach(([rot, fn, tit]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'toast-ir369'; b.textContent = rot; if (tit) b.title = tit; b.style.cssText = 'margin-left:8px;padding:1px 8px;border:1px solid currentColor;border-radius:6px;background:rgba(255,255,255,.08);color:inherit;font:inherit;font-size:12px'; b.addEventListener('click', fn); e.appendChild(b); });
    registrar(e);
  }
  function varrer(n) { if (n.nodeType !== 1) return;
    if (n.matches && n.matches(OUTROS)) { registrar(n); return; }
    if (n.classList && n.classList.contains('otf-card')) { const O = window.OtimizadorFPS, ctx = O && O._ctx; anotar('⚡ FPS baixo ' + (ctx === '2d' ? 'no mapa 2D' : 'no Ver em 3D') + ': o app ofereceu a otimização por etapas.', 'warn', O && O.mostrarCartao ? [['↗ Abrir o cartão', () => O.mostrarCartao(ctx), 'Reabre o cartão de otimização']] : []); return; } if (n.classList && n.classList.contains('toast')) registrar(n); else if (n.querySelectorAll) n.querySelectorAll('.toast').forEach(registrar); }
  const mo = new MutationObserver((lst) => lst.forEach((m) => m.addedNodes.forEach(varrer)));
  const ligar = () => { if (document.body) { mo.observe(document.body, { childList: true, subtree: true }); document.querySelectorAll('.toast').forEach(registrar); } else setTimeout(ligar, 50); };
  ligar();

  /* ── janela ── */
  let J = null, filtro = '', tipoF = '';
  const hora = (d) => d.toLocaleTimeString('pt-BR');
  function abrir() {
    if (J && J.isConnected) { J.remove(); J = null; return; }
    J = document.createElement('div'); J.id = 'notif361';
    J.style.cssText = 'position:fixed;right:20px;top:70px;width:min(460px,92vw);height:min(560px,80vh);z-index:2147482800;background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:12px;display:flex;flex-direction:column;box-shadow:0 14px 36px rgba(0,0,0,.55);font:13px system-ui,sans-serif;resize:both;overflow:hidden;min-width:300px;min-height:220px';
    J.innerHTML = '<div data-cab style="display:flex;align-items:center;gap:6px;padding:8px 10px;border-bottom:1px solid #1e293b;cursor:move"><b style="flex:1">🔔 Notificações desde que a página abriu</b><span data-n style="opacity:.7"></span><button type="button" class="icon-btn sm" data-a="x" title="Fechar">✕</button></div>'
      + '<div style="display:flex;gap:6px;padding:6px 10px;border-bottom:1px solid #1e293b;flex-wrap:wrap"><input data-f placeholder="Filtrar pelo texto…" style="flex:1;min-width:120px;background:#111827;color:#e2e8f0;border:1px solid #334155;border-radius:6px;padding:3px 6px"><select data-tp style="background:#111827;color:#e2e8f0;border:1px solid #334155;border-radius:6px"><option value="">todos os tipos</option><option value="ok">ok</option><option value="info">info</option><option value="warn">aviso</option><option value="error">erro</option></select><button type="button" class="btn secondary sm" data-a="copiar" title="Copia o texto de todas (as filtradas)">📋</button><button type="button" class="btn secondary sm" data-a="limpar" title="Esvazia a lista (até a próxima)">🗑</button></div>'
      + '<div data-lista style="flex:1;overflow:auto;padding:8px 10px;display:flex;flex-direction:column;gap:6px"></div>';
    document.body.appendChild(J);
    J.addEventListener('pointerdown', (e) => e.stopPropagation()); J.addEventListener('keydown', (e) => e.stopPropagation());
    J.querySelector('[data-f]').oninput = (e) => { filtro = e.target.value.toLowerCase(); atualizarJanela(); };
    J.querySelector('[data-tp]').onchange = (e) => { tipoF = e.target.value; atualizarJanela(); };
    J.addEventListener('click', (e) => { const bn = e.target.closest('button[data-n370]'); if (bn) { e.stopPropagation(); e.preventDefault(); clicarCopia370(bn); return; } const a = e.target.closest('[data-a]'); if (!a) return; const k = a.dataset.a;
      if (k === 'x') { J.remove(); J = null; } else if (k === 'limpar') { L.length = 0; atualizarJanela(); botaoContador(); }
      else if (k === 'copiar') { const t = visiveis().map((r) => hora(r.t) + '  [' + r.tipo + ']  ' + r.txt).join('\n'); if (window.Remendo380) Remendo380.copiar(t, a); } });
    /* arrastar pelo cabeçalho */
    const cab = J.querySelector('[data-cab]'); cab.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; const r = J.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY; const mv = (ev) => { J.style.left = Math.max(0, r.left + ev.clientX - x0) + 'px'; J.style.top = Math.max(0, r.top + ev.clientY - y0) + 'px'; J.style.right = 'auto'; }; const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); }; addEventListener('pointermove', mv); addEventListener('pointerup', up); });
    atualizarJanela();
  }
  const visiveis = () => L.filter((r) => (!tipoF || r.tipo === tipoF) && (!filtro || r.txt.toLowerCase().indexOf(filtro) >= 0));
  function atualizarJanela() {
    if (!J || !J.isConnected) return; const lista = J.querySelector('[data-lista]'), V = visiveis().slice().reverse();
    J.querySelector('[data-n]').textContent = V.length + (V.length !== L.length ? ' de ' + L.length : '');
    const y0 = lista.scrollTop, h0 = lista.scrollHeight;   /* [380ª, A8] quem está lendo o histórico não volta ao começo quando chega um aviso novo */
    lista.innerHTML = ''; if (!V.length) { lista.innerHTML = '<div style="opacity:.6;padding:20px;text-align:center">Nenhuma notificação' + (L.length ? ' com esse filtro' : ' ainda') + '.</div>'; return; }
    V.slice(0, 400).forEach((r) => {
      const linha = document.createElement('div'); linha.style.cssText = 'display:flex;gap:8px;align-items:flex-start';
      const h = document.createElement('span'); h.textContent = hora(r.t) + (r.n > 1 ? ' ×' + r.n : ''); h.style.cssText = 'flex:0 0 auto;opacity:.6;font:11px ui-monospace,monospace;padding-top:6px;min-width:62px';
      const c = r.el.cloneNode(true); c.classList.add('toast--show'); c.removeAttribute('id'); c.__src370 = r.el;
      /* o mesmo visual da notificação, mas parado dentro da lista */
      c.style.position = 'relative'; c.style.opacity = '1'; c.style.transform = 'none'; c.style.pointerEvents = 'auto'; c.style.margin = '0'; c.style.maxWidth = 'none'; c.style.left = c.style.right = c.style.top = c.style.bottom = 'auto'; c.style.animation = 'none'; c.style.transition = 'none'; c.style.flex = '1';
      linha.appendChild(h); linha.appendChild(c); lista.appendChild(linha);
    });
    if (y0 > 4) lista.scrollTop = y0 + Math.max(0, lista.scrollHeight - h0);
  }
  /* ── botão 🔔 no cabeçalho (ao lado de ⚙️) ── */
  function botaoContador() { const b = document.getElementById('btn-notif361'); if (b) b.title = 'Notificações desde que a página abriu (' + L.length + ')'; }
  setInterval(() => {
    const cfg = document.getElementById('btn-settings-top'); if (!cfg || document.getElementById('btn-notif361')) return;
    const b = document.createElement('button'); b.className = cfg.className; b.id = 'btn-notif361'; b.type = 'button'; b.textContent = '🔔'; b.addEventListener('click', (e) => { e.stopPropagation(); abrir(); }); cfg.insertAdjacentElement('beforebegin', b); botaoContador();
  }, 800);
  /* [362ª] "O botão 'Notificações desde que a página abriu' deve aparecer no cabeçalho em 'Mapa'->'Planta baixa' ao lado esquerdo do botão
     'configurações do app', também." — o grupo .tbm-cab (cópias dos botões do cabeçalho do app, js/saveindicator.js) ganha o 🔔 antes do ⚙️. */
  setInterval(() => {
    document.querySelectorAll('.tbm-cab').forEach((g) => {
      if (g.querySelector('[data-notif362]')) return; const cfg = g.querySelector('[data-alvo="btn-settings-top"]'); if (!cfg) return;
      const b = document.createElement('button'); b.type = 'button'; b.className = cfg.className; b.dataset.notif362 = '1'; b.textContent = '🔔'; b.title = 'Notificações desde que a página abriu (' + L.length + ')';
      b.addEventListener('click', (e) => { e.stopPropagation(); abrir(); }); cfg.insertAdjacentElement('beforebegin', b);
    });
    document.querySelectorAll('[data-notif362]').forEach((b) => { b.title = 'Notificações desde que a página abriu (' + L.length + ')'; });
  }, 800);
  /* no menu ⇕ do canto (js/shell-ocultar-361.js) */
  setInterval(() => { const m = document.getElementById('sh361-menu'); if (!m || m.querySelector('[data-n361]')) return; const x = document.createElement('button'); x.type = 'button'; x.dataset.n361 = '1'; x.textContent = '🔔 Notificações (' + L.length + ')'; x.addEventListener('click', (e) => { e.stopPropagation(); m.remove(); abrir(); }); const cfg = m.querySelector('[data-a="cfg"]'); m.insertBefore(x, cfg || null); }, 150);
  window.Notificacoes361 = { lista: () => L.slice(), abrir, registrar, anotar };
})();
