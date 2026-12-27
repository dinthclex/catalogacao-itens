/* ============================================================================================================================================
 * js/notif-sino-374.js — [374ª rodada, lote D] NOTIFICAÇÕES: SAÍDA ANIMADA, SININHO QUE BALANÇA, CONTADOR, HOVER E SEÇÃO PRÓPRIA (window.NotifSino374)
 *
 * Pedidos (verbatim):
 *  • "Sobre as notificações, os botões devem ter um destaque simples de hover."
 *  • "O sininho do cabeçalho, deve ter algum destaque simples, quando uma nova notificação desaparecer por completo da tela. Representando que
 *    foi adicionado em sua lista. "balanço" curto e suave do sino (um único pêndulo amortecido de ~0.6s) acompanhado do surgimento ou
 *    atualização de um pequeno ponto/contador discreto (badge) no canto do ícone. Balanço único (não em loop): Um movimento rápido de pêndulo
 *    (12° → -10° → 6° → 0°). Uma outra opção para isso deve ser da notificação flutuante desaparecer reduzindo levemente a escala e movendo-se
 *    alguns pixels na direção do canto onde está o sininho antes de disparar o balanço. Nas 'configurações do app', deve ter uma seção para
 *    definir essas opções para as notificações. Atualmente, a notificação desaparece. Deve ter opções de, além de desaparecer, ir subindo ou
 *    descendo ou ir para o lado esquerda ou direita ou ir na direção do sininho. Por padrão, deve ir na direção do sininho e, depois, ter as
 *    animações do sininho. O tempo deve ser configurável entre uma animação e outra. A seção para configurar essas coisas deve ser limpa e
 *    simples. Os estilos das notificações e outras configurações devem ficar nessa seção."
 *
 * Como funciona:
 *  • Quando uma notificação (.toast) perde a classe "toast--show" (o Utils.toast vai tirá-la da tela), a original some na hora e uma CÓPIA
 *    fixa no mesmo lugar faz a saída escolhida (Web Animations API — nada roda por quadro em JavaScript): ir até o sininho encolhendo (padrão),
 *    encolher um pouco e andar alguns pixels na direção do sininho, subir, descer, ir para a esquerda/direita ou só desaparecer.
 *  • Terminada a saída, depois do intervalo configurado, o 🔔 visível balança uma vez (12° → −10° → 6° → 0°, 0,6 s, girando pelo alto) e o
 *    contador (badge) no canto do sino mostra quantas chegaram desde a última vez que a lista foi aberta (abrir a lista zera).
 *  • Seção "🔔 Notificações" nas Configurações do app (aba Catálogo/app): saída, sino, tempos, estilo (pílula, cartão, compacta), posição
 *    (no alto, embaixo, canto) e quanto tempo cada uma fica na tela. Guardado neste aparelho (localStorage 'notif374').
 * JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.NotifSino374) return;
  const LS = 'notif374';
  const PADRAO = { saida: 'sino', sino: 'balanco', espera: 80, dur: 450, estilo: 'pilula', pos: 'topo', tempo: 1 };
  const ler = () => { try { return Object.assign({}, PADRAO, JSON.parse(localStorage.getItem(LS) || '{}') || {}); } catch (e) { return Object.assign({}, PADRAO); } };
  let C = ler();
  const gravar = () => { try { localStorage.setItem(LS, JSON.stringify(C)); } catch (e) { /* ignora */ } aplicarClasses(); };
  const reduzido = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };

  const st = document.createElement('style'); st.id = 'notif374-css';
  st.textContent =
    /* hover simples nos botões das notificações e da lista */
    '.toast button{transition:background-color .12s ease,box-shadow .12s ease,opacity .12s ease,transform .08s ease;border-radius:6px}'
    + '.toast button:hover{background-color:rgba(255,255,255,.16)!important;box-shadow:0 0 0 1px rgba(255,255,255,.35);opacity:1!important}'
    + '.toast button:active{transform:scale(.94)}'
    + '#notif361 button{transition:background-color .12s ease,box-shadow .12s ease,transform .08s ease}#notif361 button:hover{background-color:rgba(148,163,184,.22)!important;box-shadow:0 0 0 1px rgba(148,163,184,.45)}#notif361 button:active{transform:scale(.95)}'
    /* sino e contador */
    + '.notif374-sino{position:relative}.notif374-badge{position:absolute;top:1px;right:1px;min-width:15px;height:15px;padding:0 4px;box-sizing:border-box;border-radius:999px;background:#ef4444;color:#fff;font:700 9.5px/15px system-ui,sans-serif;text-align:center;pointer-events:none;box-shadow:0 0 0 2px var(--bg,#0f172a)}'
    + '.notif374-badge.ponto{min-width:9px;width:9px;height:9px;padding:0;top:2px;right:2px}'
    + '.notif374-saindo{position:fixed!important;margin:0!important;z-index:2147483500;pointer-events:none!important;opacity:1}'
    /* estilos */
    + 'body.notif374-cartao .toast{border-radius:10px;padding:10px 14px;text-align:left;box-shadow:0 10px 24px rgba(0,0,0,.45)}'
    + 'body.notif374-compacta .toast{padding:5px 10px;font-size:12px}'
    + 'body.notif374-pos-base #toast-host{top:auto!important;bottom:calc(72px + env(safe-area-inset-bottom,0));flex-direction:column-reverse}'
    + 'body.notif374-pos-canto #toast-host{left:auto!important;right:12px;align-items:flex-end;max-width:min(440px,92vw)}body.notif374-pos-canto .toast{margin:0}';
  (document.head || document.documentElement).appendChild(st);
  function aplicarClasses() {
    const b = document.body; if (!b) { setTimeout(aplicarClasses, 50); return; }
    [['notif374-cartao', C.estilo === 'cartao'], ['notif374-compacta', C.estilo === 'compacta'], ['notif374-pos-base', C.pos === 'base'], ['notif374-pos-canto', C.pos === 'canto']].forEach(([k, on]) => { if (b.classList.contains(k) !== on) b.classList.toggle(k, on); });
  }
  aplicarClasses();

  /* ── quanto tempo na tela (multiplica a duração pedida por quem chamou) ── */
  (function embrulhar(n) {
    const U = window.Utils; if (!U || !U.toast) { if (n < 200) setTimeout(() => embrulhar(n + 1), 100); return; }
    if (U.toast._n374) return; const t0 = U.toast;
    const f = function (msg, o) { const op = Object.assign({}, o || {}); const k = +C.tempo || 1; if (k !== 1) op.duration = Math.round((op.duration || 2600) * k); return t0.call(this, msg, op); };
    f._n374 = true; Object.keys(t0).forEach((k) => { f[k] = t0[k]; }); U.toast = f;
  })(0);

  /* ── os sinos visíveis (o do cabeçalho do app e as cópias, como a da Planta baixa) ── */
  const visivel = (el) => !!(el && el.isConnected && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden');
  function sinos() { return [...document.querySelectorAll('#btn-notif361, [data-notif362]')].filter((b) => { if (!visivel(b)) return false; const r = b.getBoundingClientRect(); return r.width > 4 && r.bottom > 0 && r.top < innerHeight; }); }
  let naoLidas = 0;
  function pintarBadge() {
    document.querySelectorAll('#btn-notif361, [data-notif362]').forEach((b) => {
      if (!b.classList.contains('notif374-sino')) b.classList.add('notif374-sino');
      let d = b.querySelector('.notif374-badge');
      if (!naoLidas || C.sino === 'nada') { if (d) d.remove(); return; }
      if (!d) { d = document.createElement('span'); d.className = 'notif374-badge'; b.appendChild(d); }
      const t = naoLidas > 99 ? '99+' : String(naoLidas); if (d.textContent !== t) d.textContent = t;
    });
  }
  function balancar() {
    if (C.sino !== 'balanco' || reduzido()) return;
    sinos().forEach((b) => { try { if (b.style.transformOrigin !== '50% 4px') b.style.transformOrigin = '50% 4px'; b.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(12deg)', offset: 0.18 }, { transform: 'rotate(-10deg)', offset: 0.45 }, { transform: 'rotate(6deg)', offset: 0.72 }, { transform: 'rotate(0deg)' }], { duration: 600, easing: 'ease-out' }); } catch (e) { /* ignora */ } });
  }
  function chegou() { naoLidas++; pintarBadge(); balancar(); }
  /* [375ª B] "Ao aparecer notificações de desempenho e que tenham a ver com o gráfico, quando a notificação desaparecer, o botão 'Desempenho' deve
     receber um destaque de animação temporário para indicar visualmente que tem a ver com ele." */
  const DESEMP375 = /desempenho|\bfps\b|quadros por segundo|modo leve|gr[áa]fic|resolu[çc][ãa]o (3D|do 3D|de render)|dist[âa]ncia de renderiza|sombras?\b.*(deslig|reduz)|triângulos|placa de vídeo|hardware/i;
  /* [380ª O27] "toda vez que a sua janela é aberta, fica em uma animação de aumentar e diminuir. Remova esse efeito. O efeito de destaque, na verdade, deve ser no
     próprio botão ('⚡ Desempenho'). E deve ser aplicado, quando uma notificação ou algo relacionado aos gráficos aparece na tela." — CAUSA: a classe deste destaque
     tinha o mesmo nome da classe da janela (desemp375), então a janela herdava a animação do botão a cada abertura. O destaque tem nome próprio (realce380) e acende
     no botão quando o aviso APARECE, enquanto ele estiver na tela e por mais 3 s. */
  { const st = document.createElement('style'); st.textContent = '@keyframes realce380{0%,100%{box-shadow:0 0 0 0 rgba(250,204,21,0);transform:none}50%{box-shadow:0 0 0 5px rgba(250,204,21,.55);transform:scale(1.1)}}#v3d-desemp354.realce380{animation:realce380 1.1s ease-in-out infinite!important;outline:2px solid #facc15!important;outline-offset:1px;position:relative;z-index:2}@media(prefers-reduced-motion:reduce){#v3d-desemp354.realce380{animation:none!important}}'; document.head.appendChild(st); }
  const CARTOES380 = '#aviso-graf375,.otf-card,#parado380', naTela380 = new Set(); let ate380 = 0;
  const pintar380 = () => { const b = document.getElementById('v3d-desemp354'), on = performance.now() < ate380; if (b && b.classList.contains('realce380') !== on) b.classList.toggle('realce380', on); };
  function destacarDesempenho(txt, el) {
    if (!DESEMP375.test(String(txt || ''))) return false; if (el) naTela380.add(el); ate380 = Math.max(ate380, performance.now() + 3000); pintar380(); return true;
  }
  setInterval(() => {
    if (!document.getElementById('v3d-desemp354')) return; let tem = [...document.querySelectorAll(CARTOES380)].some(visivel);
    naTela380.forEach((el) => { if (el.isConnected && el.classList.contains('toast--show')) tem = true; else naTela380.delete(el); }); if (tem) ate380 = performance.now() + 3000; pintar380();
  }, 500);

  /* ── saída animada: a original some na hora; uma cópia fixa faz o caminho ── */
  const vistos = new WeakSet();
  /* várias saindo juntas: lidas todas de uma vez num só quadro (uma medida de layout) e no máximo 3 voos ao mesmo tempo — as outras só
     somem e contam no sino (medido: 30 notificações sumindo juntas davam ~0,5 s de quadros longos) */
  let fila = [], agendado = false, voando = 0;
  function enfileirar(el) { if (vistos.has(el)) return; vistos.add(el); fila.push(el); if (!agendado) { agendado = true; requestAnimationFrame(processar); } }
  function processar() {
    agendado = false; const L = fila; fila = [];
    const med = L.map((el) => ({ el, r: el.isConnected ? el.getBoundingClientRect() : null })); { const d = L.find((el) => !el.closest('#notif361') && DESEMP375.test(el.textContent || '')); if (d) setTimeout(() => destacarDesempenho(d.textContent), 350); }
    med.forEach(({ el, r }) => { if (!r || !r.width || !r.height || el.closest('#notif361')) return; if (el.dataset.arrastada377) { chegou(); return; }   /* [377ª] já saiu com o dedo */ if (voando >= 3) { el.style.transition = 'opacity .15s'; el.style.opacity = '0'; setTimeout(chegou, 160); return; } sair(el, r); });
  }
  function sair(el, r) {
    const espera = Math.max(0, +C.espera || 0), dur = Math.max(120, Math.min(2000, +C.dur || 450));
    if (C.saida === 'sumir' || reduzido()) { setTimeout(chegou, 250 + espera); return; }
    const fant = el.cloneNode(true); fant.classList.add('notif374-saindo'); fant.classList.add('toast--show'); fant.removeAttribute('id');
    Object.assign(fant.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', transition: 'none', transform: 'none', maxWidth: 'none' });
    el.style.transition = 'none'; el.style.opacity = '0';
    /* dentro do #toast-host (fixo, sem transform): não entra como filho do <body> (que outros módulos vigiam) */
    (document.getElementById('toast-host') || document.body).appendChild(fant); voando++;
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2, s = sinos()[0], q = s && s.getBoundingClientRect();
    const bx = q ? q.left + q.width / 2 : innerWidth - 24, by = q ? q.top + q.height / 2 : 18;
    let fim;
    switch (C.saida) {
      case 'subir': fim = { transform: 'translate(0,-48px)', opacity: 0 }; break;
      case 'descer': fim = { transform: 'translate(0,48px)', opacity: 0 }; break;
      case 'esquerda': fim = { transform: 'translate(-' + Math.round(r.right + 20) + 'px,0)', opacity: 0.2 }; break;
      case 'direita': fim = { transform: 'translate(' + Math.round(innerWidth - r.left + 20) + 'px,0)', opacity: 0.2 }; break;
      case 'sino-leve': { const dx = bx - cx, dy = by - cy, L = Math.hypot(dx, dy) || 1; fim = { transform: 'translate(' + (dx / L * 26).toFixed(1) + 'px,' + (dy / L * 26).toFixed(1) + 'px) scale(.86)', opacity: 0 }; break; }
      default: fim = { transform: 'translate(' + (bx - cx).toFixed(1) + 'px,' + (by - cy).toFixed(1) + 'px) scale(.12)', opacity: 0.15 };
    }
    let a = null; try { a = fant.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, fim], { duration: dur, easing: C.saida === 'sino' ? 'cubic-bezier(.55,0,.75,.35)' : 'ease-in', fill: 'forwards' }); } catch (e) { a = null; }
    let feito = false; const acabou = () => { if (feito) return; feito = true; voando = Math.max(0, voando - 1); fant.remove(); setTimeout(chegou, espera); };
    if (a) a.onfinish = acabou; else setTimeout(acabou, dur);
    setTimeout(() => { if (fant.isConnected) acabou(); }, dur + 800);   /* garantia */
  }
  /* observa as notificações: a saída começa quando o Utils tira o "toast--show" */
  const mo = new MutationObserver((lst) => {
    for (const m of lst) {
      const el = m.target; if (m.type !== 'attributes' || !el.classList || !el.classList.contains('toast') || el.classList.contains('notif374-saindo')) continue;
      const tinha = / toast--show( |$)/.test(' ' + (m.oldValue || '') + ' ');
      if (tinha && !el.classList.contains('toast--show') && el.isConnected) enfileirar(el);
      else if (!tinha && el.classList.contains('toast--show')) destacarDesempenho(el.textContent, el);   /* [380ª O27] ao aparecer */
    }
  });
  (function ligar() { const h = document.getElementById('toast-host'); if (!h) { setTimeout(ligar, 400); return; } if (h._n374) return; h._n374 = true; mo.observe(h, { attributes: true, attributeFilter: ['class'], attributeOldValue: true, subtree: true }); })();
  /* notificações feitas por outros módulos fora do #toast-host (com a mesma classe) também contam ao sumir da página */
  setInterval(() => { (function ligar() { const h = document.getElementById('toast-host'); if (h && !h._n374) { h._n374 = true; mo.observe(h, { attributes: true, attributeFilter: ['class'], attributeOldValue: true, subtree: true }); } })(); pintarBadge(); }, 1500);

  /* abrir a lista zera o contador */
  (function gancho(n) {
    const N = window.Notificacoes361; if (!N || !N.abrir) { if (n < 200) setTimeout(() => gancho(n + 1), 300); return; }
    if (N.abrir._n374) return; const a0 = N.abrir; N.abrir = function () { naoLidas = 0; pintarBadge(); return a0.apply(this, arguments); }; N.abrir._n374 = true;
    document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('#btn-notif361, [data-notif362], [data-n361]'); if (b) { naoLidas = 0; pintarBadge(); } }, true);
  })(0);

  /* ── seção nas Configurações do app ── */
  const OPC = {
    saida: [['sino', 'Ir até o sininho (padrão)'], ['sino-leve', 'Encolher e andar um pouco na direção do sininho'], ['subir', 'Subir'], ['descer', 'Descer'], ['esquerda', 'Para a esquerda'], ['direita', 'Para a direita'], ['sumir', 'Só desaparecer']],
    sino: [['balanco', 'Balança e mostra o contador (padrão)'], ['contador', 'Só o contador'], ['nada', 'Nada']],
    estilo: [['pilula', 'Pílula (padrão)'], ['cartao', 'Cartão'], ['compacta', 'Compacta']],
    pos: [['topo', 'No alto, no meio (padrão)'], ['canto', 'No alto, no canto direito'], ['base', 'Embaixo, no meio']],
  };
  const sel = (k) => '<select data-n374="' + k + '">' + OPC[k].map(([v, t]) => '<option value="' + v + '"' + (C[k] === v ? ' selected' : '') + '>' + t + '</option>').join('') + '</select>';
  function secaoHtml() {
    return '<div class="settings-section" data-cat="catalogo" id="st-notif374"><h3>🔔 Notificações</h3>'
      + '<div style="display:grid;grid-template-columns:auto 1fr;gap:8px 12px;align-items:center;max-width:620px">'
      + '<span>Ao sumir</span>' + sel('saida')
      + '<span>Sininho</span>' + sel('sino')
      + '<span>Duração da saída</span><label style="display:flex;gap:6px;align-items:center"><input type="range" min="150" max="1500" step="50" data-n374="dur" value="' + C.dur + '" style="flex:1"><b data-v="dur">' + C.dur + ' ms</b></label>'
      + '<span title="Tempo entre a notificação terminar de sair e o sininho balançar">Intervalo até o sino</span><label style="display:flex;gap:6px;align-items:center"><input type="range" min="0" max="1500" step="20" data-n374="espera" value="' + C.espera + '" style="flex:1"><b data-v="espera">' + C.espera + ' ms</b></label>'
      + '<span>Estilo</span>' + sel('estilo')
      + '<span>Posição</span>' + sel('pos')
      + '<span>Tempo na tela</span><label style="display:flex;gap:6px;align-items:center"><input type="range" min="0.5" max="3" step="0.25" data-n374="tempo" value="' + C.tempo + '" style="flex:1"><b data-v="tempo">' + String(C.tempo).replace('.', ',') + '×</b></label>'
      + '</div><div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><button type="button" class="btn secondary sm" data-n374a="testar">🔔 Testar</button><button type="button" class="btn secondary sm" data-n374a="padrao">↺ Padrões de fábrica</button></div></div>';
  }
  function ligarSecao(s) {
    s.addEventListener('input', (e) => { const k = e.target.dataset && e.target.dataset.n374; if (!k) return; const v = e.target.type === 'range' ? +e.target.value : e.target.value; C[k] = v; gravar(); const b = s.querySelector('[data-v="' + k + '"]'); if (b) b.textContent = k === 'tempo' ? String(v).replace('.', ',') + '×' : v + ' ms'; if (k === 'sino') pintarBadge(); });
    s.addEventListener('change', (e) => { const k = e.target.dataset && e.target.dataset.n374; if (k && e.target.tagName === 'SELECT') { C[k] = e.target.value; gravar(); pintarBadge(); } });
    s.addEventListener('click', (e) => { const a = e.target.closest('[data-n374a]'); if (!a) return; e.preventDefault(); if (a.dataset.n374a === 'testar') { try { Utils.toast('🔔 Notificação de teste — ' + new Date().toLocaleTimeString('pt-BR'), { type: 'info', duration: 1600 }); } catch (er) { /* ignora */ } } else { C = Object.assign({}, PADRAO); gravar(); const n = document.createElement('div'); n.innerHTML = secaoHtml(); const ns = n.firstChild; s.replaceWith(ns); ligarSecao(ns); } });
  }
  setInterval(() => {
    if (document.getElementById('st-notif374')) return;
    const h = [...document.querySelectorAll('.settings-section h3')].find((x) => /Layout do app/.test(x.textContent || '')); if (!h) return;
    const d = document.createElement('div'); d.innerHTML = secaoHtml(); const s = d.firstChild; h.closest('.settings-section').insertAdjacentElement('afterend', s); ligarSecao(s);
  }, 900);

  /* [375ª B] já está de fábrica? → o botão ↺ fica esmaecido (js/fabrica-375.js) */
  (window.FABRICA375 = window.FABRICA375 || []).push(['[data-n374a="padrao"]', () => Object.keys(PADRAO).every((k) => C[k] === undefined || C[k] === PADRAO[k])]);
  window.NotifSino374 = { destacarDesempenho, cfg: () => Object.assign({}, C), definir: (o) => { Object.assign(C, o || {}); gravar(); }, naoLidas: () => naoLidas, balancar, PADRAO };
})();
