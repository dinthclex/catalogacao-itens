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
  function registrar(el) {
    if (!el || el.nodeType !== 1 || el._n361 || el.hasAttribute('data-n361') || (el.closest && el.closest('#notif361'))) return; el._n361 = true;   /* as cópias da própria lista não contam */
    const c = el.cloneNode(true); c.setAttribute('data-n361', '1'); c.querySelectorAll('.toast-fechar, button').forEach((b) => b.remove());
    const tx0 = textoDe(el), m0 = / x(\d+)$/.exec(tx0);   /* a mesma notificação pode já chegar com " x2" (repetida antes de o observador vê-la) */
    const reg = { id: L.length + 1, t: new Date(), el: c, txt: m0 ? tx0.replace(/ x\d+$/, '') : tx0, tipo: tipoDe(el), n: m0 ? +m0[1] : 1 };
    L.push(reg); if (L.length > MAX) L.shift();
    /* o mesmo toast repetido (" x2", " x3"…) atualiza a contagem desta entrada */
    const alvo = el.querySelector('.toast-txt') || el;
    try { new MutationObserver(() => { const m = / x(\d+)$/.exec(textoDe(el)); if (m) { reg.n = +m[1]; reg.tUlt = new Date(); const s = reg.el.querySelector('.toast-txt') || reg.el; s.textContent = textoDe(el); } atualizarJanela(); }).observe(alvo, { childList: true, characterData: true, subtree: true }); } catch (e) { /* ignora */ }
    atualizarJanela(); botaoContador();
  }
  function varrer(n) { if (n.nodeType !== 1) return; if (n.classList && n.classList.contains('toast')) registrar(n); else if (n.querySelectorAll) n.querySelectorAll('.toast').forEach(registrar); }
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
    J.addEventListener('click', (e) => { const a = e.target.closest('[data-a]'); if (!a) return; const k = a.dataset.a;
      if (k === 'x') { J.remove(); J = null; } else if (k === 'limpar') { L.length = 0; atualizarJanela(); botaoContador(); }
      else if (k === 'copiar') { const t = visiveis().map((r) => hora(r.t) + '  [' + r.tipo + ']  ' + r.txt).join('\n'); try { navigator.clipboard.writeText(t); } catch (er) { /* ignora */ } } });
    /* arrastar pelo cabeçalho */
    const cab = J.querySelector('[data-cab]'); cab.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; const r = J.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY; const mv = (ev) => { J.style.left = Math.max(0, r.left + ev.clientX - x0) + 'px'; J.style.top = Math.max(0, r.top + ev.clientY - y0) + 'px'; J.style.right = 'auto'; }; const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); }; addEventListener('pointermove', mv); addEventListener('pointerup', up); });
    atualizarJanela();
  }
  const visiveis = () => L.filter((r) => (!tipoF || r.tipo === tipoF) && (!filtro || r.txt.toLowerCase().indexOf(filtro) >= 0));
  function atualizarJanela() {
    if (!J || !J.isConnected) return; const lista = J.querySelector('[data-lista]'), V = visiveis().slice().reverse();
    J.querySelector('[data-n]').textContent = V.length + (V.length !== L.length ? ' de ' + L.length : '');
    lista.innerHTML = ''; if (!V.length) { lista.innerHTML = '<div style="opacity:.6;padding:20px;text-align:center">Nenhuma notificação' + (L.length ? ' com esse filtro' : ' ainda') + '.</div>'; return; }
    V.slice(0, 400).forEach((r) => {
      const linha = document.createElement('div'); linha.style.cssText = 'display:flex;gap:8px;align-items:flex-start';
      const h = document.createElement('span'); h.textContent = hora(r.t) + (r.n > 1 ? ' ×' + r.n : ''); h.style.cssText = 'flex:0 0 auto;opacity:.6;font:11px ui-monospace,monospace;padding-top:6px;min-width:62px';
      const c = r.el.cloneNode(true); c.classList.add('toast--show');
      /* o mesmo visual da notificação, mas parado dentro da lista */
      c.style.position = 'relative'; c.style.opacity = '1'; c.style.transform = 'none'; c.style.pointerEvents = 'auto'; c.style.margin = '0'; c.style.maxWidth = 'none'; c.style.left = c.style.right = c.style.top = c.style.bottom = 'auto'; c.style.animation = 'none'; c.style.transition = 'none'; c.style.flex = '1';
      linha.appendChild(h); linha.appendChild(c); lista.appendChild(linha);
    });
  }
  /* ── botão 🔔 no cabeçalho (ao lado de ⚙️) ── */
  function botaoContador() { const b = document.getElementById('btn-notif361'); if (b) b.title = 'Notificações desde que a página abriu (' + L.length + ')'; }
  setInterval(() => {
    const cfg = document.getElementById('btn-settings-top'); if (!cfg || document.getElementById('btn-notif361')) return;
    const b = document.createElement('button'); b.className = cfg.className; b.id = 'btn-notif361'; b.type = 'button'; b.textContent = '🔔'; b.addEventListener('click', (e) => { e.stopPropagation(); abrir(); }); cfg.insertAdjacentElement('beforebegin', b); botaoContador();
  }, 800);
  /* no menu ⇕ do canto (js/shell-ocultar-361.js) */
  setInterval(() => { const m = document.getElementById('sh361-menu'); if (!m || m.querySelector('[data-n361]')) return; const x = document.createElement('button'); x.type = 'button'; x.dataset.n361 = '1'; x.textContent = '🔔 Notificações (' + L.length + ')'; x.addEventListener('click', (e) => { e.stopPropagation(); m.remove(); abrir(); }); const cfg = m.querySelector('[data-a="cfg"]'); m.insertBefore(x, cfg || null); }, 150);
  window.Notificacoes361 = { lista: () => L.slice(), abrir, registrar };
})();
