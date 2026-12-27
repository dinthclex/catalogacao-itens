/* js/segurar-tudo-365.js — [365ª rodada, lote 1] SEGURAR QUALQUER BOTÃO DO APP PARA SOLTÁ-LO E PÔ-LO EM OUTRO LUGAR DA TELA (window.SegurarTudo365)
 *
 * Pedido (verbatim): "Sobre o clicar e segurar em um botão por algum tempo, o efeito aplicado no botão da pílula de passos (ativado nas
 * 'configurações do app', em 'Mapa, 3D e aparelho', na seção '⏺ Gravador de passos') deve ser uma das opções dos demais botões e deve ser a
 * padrão. Todos os botões do app devem estar sujeitos a serem reposicionados. Se, em qualquer botão do app, pressionar e segurar por alguns
 * instantes, então, ele se destaca. Tendo já destacado o botão de sua última posição de origem e se pressionar o ESC, então, deve ser
 * cancelado o reposicionamento do botão fazendo com que ele volte para a última posição de origem dele."
 *
 * O efeito da pílula (botoes-flutuantes-362.js): segurar → o botão se solta e anda com o ponteiro por TODA a tela; soltar → ele fica naquele
 * ponto (posição guardada neste aparelho). Agora vale para qualquer botão:
 *  • "Efeito ao segurar um botão" (segurarModo365), nas mesmas opções do "✋ Segurar para soltar o botão" (Configurações 2D/3D):
 *      – "Solto na tela, como a pílula do gravador (padrão)": qualquer botão; nos botões do cabeçalho do 3D/Ferramentas (que têm lugares
 *        próprios) soltar dentro de uma região continua pondo o botão na fila dela, e soltar fora deixa o botão solto naquele ponto;
 *      – "Só entre as regiões (cabeçalho e Ferramentas)": o comportamento antigo (fora de uma região o botão volta);
 *      – "Desligado".
 *  • Tempo de segurar e atraso da animação = os mesmos de sempre (segurarSeg347, padrão 3 s; segurarAtraso350, 0,4 s).
 *  • Durante o arraste fica um espaço tracejado no lugar de onde ele saiu; ESC cancela e o botão volta para a ÚLTIMA posição de origem
 *    (o lugar na barra, ou o ponto onde estava solto antes).
 *  • Os botões soltos voltam a ser postos no lugar sempre que reaparecem (a janela foi refeita, o app recarregou…). "↺ Devolver os botões
 *    soltos" (nas mesmas opções) põe todos de volta nos lugares originais; segurar um botão solto e soltá-lo de novo muda só ele.
 * Posições por aparelho (localStorage 'soltos365', frações da tela). JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  if (window.SegurarTudo365) return;
  const LS = 'soltos365';
  const cfg = () => (window.MapConfig && MapConfig._cache) || {};
  const setCfg = (o) => { try { return MapConfig.set(o); } catch (e) { return null; } };
  const toast = (m, t) => { try { Utils.toast(m, { type: t || 'info', duration: 3200 }); } catch (e) { /* ignora */ } };
  /* [375ª H] "deve ser por grupo. Para não acontecer de, ao destacá-lo, ele ficar solto em qualquer lugar." — o padrão era 'livre' (qualquer
     botão ficava solto na tela onde fosse largado: foi o que houve com o botão da aba na janela Camadas). Agora o padrão é 'grupos'; quem quiser
     o botão solto escolhe 'solto' nas Configurações. Os que tinham ficado soltos voltam sozinhos para o grupo (as posições ficam guardadas e só
     valem no modo solto). 'livre' e 'regioes' antigos contam como 'grupos'. */
  const modo = () => (['solto', 'nenhum'].indexOf(cfg().segurarModo365) >= 0 ? cfg().segurarModo365 : 'grupos');
  const segurarSeg = () => { const v = cfg().segurarSeg347; return v == null || v === '' || !isFinite(+v) ? 3 : Math.max(0, +v); };
  const atraso = () => { const v = cfg().segurarAtraso350; return v == null || v === '' || !isFinite(+v) ? 0.4 : Math.max(0, Math.min(5, +v)); };
  const ler = () => { try { return JSON.parse(localStorage.getItem(LS) || '{}') || {}; } catch (e) { return {}; } };
  const gravar = () => { try { localStorage.setItem(LS, JSON.stringify(POS)); } catch (e) { /* ignora */ } };
  let POS = ler();

  const st = document.createElement('style'); st.id = 'st365-css';
  st.textContent = '.st365{position:fixed!important;left:var(--st365-x)!important;top:var(--st365-y)!important;right:auto!important;bottom:auto!important;margin:0!important;transform:none!important;z-index:2147480000!important}'
    + '.st365-seg{animation:st365anel var(--st365-t,2.6s) linear forwards}@keyframes st365anel{from{box-shadow:0 0 0 0 rgba(34,211,238,.9)}to{box-shadow:0 0 0 7px rgba(34,211,238,.95)}}'
    + '.st365-arr{cursor:grabbing!important;opacity:.92;box-shadow:0 10px 24px rgba(0,0,0,.55),0 0 0 2px #22d3ee!important;z-index:2147483600!important;pointer-events:none!important}'
    + '.st365-vaga{box-sizing:border-box;border:2px dashed rgba(140,190,255,.8);border-radius:8px;background:rgba(120,170,255,.08);display:inline-block;vertical-align:middle;flex:0 0 auto}'
    + '.st365-volta{transition:left .2s ease,top .2s ease!important}';
  (document.head || document.documentElement).appendChild(st);

  /* chave estável do botão: id; senão o caminho de ancestrais com id + posição entre os irmãos do mesmo tipo + o texto */
  function chave(el) {
    if (el.id) return '#' + el.id;
    let a = el.parentElement, cam = []; while (a && a !== document.body) { if (a.id) { cam.unshift('#' + a.id); break; } a = a.parentElement; }
    const irm = el.parentElement ? [...el.parentElement.children].filter((x) => x.tagName === el.tagName) : [el];
    const txt = (el.textContent || el.getAttribute('aria-label') || el.title || '').trim().replace(/\s+/g, ' ').slice(0, 40);
    return (cam[0] || 'body') + '>' + el.tagName.toLowerCase() + ':' + irm.indexOf(el) + '|' + txt;
  }
  function acharPorChave(k) {
    if (k.charAt(0) === '#' && k.indexOf('>') < 0) return document.getElementById(k.slice(1));
    const m = /^(#[^>]+|body)>([a-z0-9-]+):(\d+)\|(.*)$/.exec(k); if (!m) return null;
    const raiz = m[1] === 'body' ? document.body : document.getElementById(m[1].slice(1)); if (!raiz) return null;
    const txt = m[4];
    for (const el of raiz.querySelectorAll(m[2])) { if (el.id) continue; const t = (el.textContent || el.getAttribute('aria-label') || el.title || '').trim().replace(/\s+/g, ' ').slice(0, 40); if (t === txt && chave(el) === k) return el; }
    return null;
  }
  const visivel = (el) => !!(el && el.isConnected && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden');
  const clampXY = (x, y, w, h) => [Math.max(2, Math.min(window.innerWidth - w - 2, x)), Math.max(2, Math.min(window.innerHeight - h - 2, y))];
  function aplicarPx(el, x, y) {
    el.classList.add('st365'); el.style.setProperty('--st365-x', Math.round(x) + 'px'); el.style.setProperty('--st365-y', Math.round(y) + 'px');
    const r = el.getBoundingClientRect(), dx = r.left - x, dy = r.top - y;   /* ancestral com transform muda a referência do fixed */
    if (Math.abs(dx) > 1.5 || Math.abs(dy) > 1.5) { el.style.setProperty('--st365-x', Math.round(x - dx) + 'px'); el.style.setProperty('--st365-y', Math.round(y - dy) + 'px'); }
  }
  function soltarDoLugar(el) { el.classList.remove('st365'); el.style.removeProperty('--st365-x'); el.style.removeProperty('--st365-y'); }
  /** põe o botão solto no ponto (x, y) da tela e grava */
  function fixar(el, x, y, avisar) {
    const r = el.getBoundingClientRect(), [X, Y] = clampXY(x, y, r.width || 40, r.height || 30);
    aplicarPx(el, X, Y); const k = chave(el); POS[k] = { fx: X / window.innerWidth, fy: Y / window.innerHeight }; gravar();
    if (avisar) toast('📍 Botão "' + nome(el) + '" solto aqui — Ctrl+Z desfaz (Esc durante o arraste cancela; "↺ Devolver os botões soltos" nas opções de segurar).', 'ok');
  }
  const nome = (el) => ((el.textContent || '').trim() || el.title || el.getAttribute('aria-label') || 'botão').replace(/\s+/g, ' ').slice(0, 40);

  /* ── segurar ── */
  const ALVO = 'button, [role="button"], .btn, a.btn';
  /* [367ª] "o botão de fechar da janela de depuração acaba sendo mudado de posição; isso está acontecendo em outras janelas (a de
     propriedades também)": um ✕ segurado por 3 s virava botão SOLTO (position:fixed num ponto da tela) e, como a chave de um botão sem
     ancestral com id é só "body>button:0|✕", TODO ✕ de janela sem id passava a ser posto naquele ponto, fora da janela. Agora os botões de
     fechar nunca se soltam (ficam presos ao cabeçalho da janela) e as posições já gravadas para eles são esquecidas. */
  const RE_FECHAR = /^(✕|×|✖|❌|x|X)$/;
  function ehFechar(el) {
    if (!el || !el.getAttribute) return false;
    const da = (el.getAttribute('data-a') || el.getAttribute('data-act') || '').toLowerCase(); if (da === 'fechar' || da === 'close') return true;
    const t = (el.textContent || '').trim(); if (RE_FECHAR.test(t)) return true;
    const ti = (el.title || el.getAttribute('aria-label') || '').trim(); return /^(fechar|close)\b/i.test(ti) && t.length <= 2;
  }
  const chaveFechar = (k) => { const i = k.lastIndexOf('|'); return i >= 0 && RE_FECHAR.test(k.slice(i + 1).trim()); };
  (function esquecerFechar() { let mudou = false; Object.keys(POS).forEach((k) => { if (chaveFechar(k)) { delete POS[k]; mudou = true; } }); if (mudou) gravar(); })();
  function candidato(t) {
    if (!t || !t.closest) return null; const el = t.closest(ALVO); if (!el || el.disabled) return null;
    if (ehFechar(el)) return null;
    if (el.closest('input, textarea, select, [contenteditable="true"], canvas, .sa347-cartao, #fl362-faixa, .st365-vaga, [data-sem-segurar], .joystick, .v3d-joystick, .dpad, .v3d-touch-pad')) return null;
    try { if (window.Flutuantes362 && Flutuantes362.REG.some((d) => { const x = document.getElementById(d.id); return x && (x === el || x.contains(el)); })) return null; } catch (e) { /* ignora */ }
    try { if (window.SegurarArrastar347 && SegurarArrastar347.controla && SegurarArrastar347.controla(el)) return null; } catch (e) { /* ignora */ }   /* regiões: o 347 cuida (e solta na tela) */
    return el;
  }
  let G = null;
  document.addEventListener('pointerdown', (e) => {
    if (G || modo() !== 'solto' || (e.button !== 0 && e.pointerType !== 'touch') || !e.isPrimary) return;
    const s = segurarSeg(); if (!s) return; const el = candidato(e.target); if (!el) return;
    const x0 = e.clientX, y0 = e.clientY, ac = Math.min(atraso(), s * 0.8);
    G = { fase: 'seg', el, x0, y0, pid: e.pointerId };
    G.tA = setTimeout(() => { if (!G || G.fase !== 'seg') return; try { G.anel = SegurarArrastar347.anel(el, (s - ac) * 1000); } catch (er) { /* ignora */ } }, ac * 1000);
    G.tS = setTimeout(() => { if (!G || G.fase !== 'seg' || !el.isConnected) { cancelarSeg(); return; } iniciar(el, x0, y0); }, s * 1000);
  }, true);
  function cancelarSeg() { if (!G || G.fase !== 'seg') return; clearTimeout(G.tA); clearTimeout(G.tS); if (G.anel) G.anel.parar(); G = null; }
  function iniciar(el, x0, y0) {
    if (window.JanelaFirme380) JanelaFirme380.limparSelecao();   /* [380ª, A7] */
    if (G.anel) { G.anel.parar(); G.anel = null; }
    const r = el.getBoundingClientRect(), k = chave(el), solto = el.classList.contains('st365');
    G = Object.assign(G, { fase: 'arr', ox: x0 - r.left, oy: y0 - r.top, w: r.width, h: r.height, k, x0r: r.left, y0r: r.top, pos0: POS[k] ? Object.assign({}, POS[k]) : null, solto });
    if (!solto) {   /* espaço tracejado no lugar de onde saiu (some ao soltar) */
      const v = document.createElement('span'); v.className = 'st365-vaga'; const cs = getComputedStyle(el);
      v.style.cssText = 'width:' + r.width + 'px;height:' + r.height + 'px;margin:' + cs.margin + (cs.display === 'block' ? ';display:block' : ''); el.parentNode.insertBefore(v, el); G.vaga = v;
    }
    el.classList.add('st365-arr'); aplicarPx(el, r.left, r.top);
    try { navigator.vibrate && navigator.vibrate(20); } catch (er) { /* ignora */ }
    toast('Arraste "' + nome(el) + '" para onde quiser e solte. Esc cancela (volta para onde estava); O volta para a origem de fábrica.');
    /* [374ª D] carimbo com os comandos (e as áreas de soltar "Origem de fábrica"/"Cancelar", que servem no celular sem teclado) */
    try { CarimboArraste374.mostrar({ nome: nome(el), soltar: 'deixa o botão solto naquele ponto da tela', origem: origemFabrica, cancelar }); } catch (er) { /* ignora */ }
  }
  /* [374ª D] "Um outro botão de comando deve ser o 'O', que servirá para voltar para a origem. Essa origem é a origem de fábrica não a última
     posição em que estava." — o botão volta para o lugar dele no HTML (a barra/janela de fábrica) e a posição solta guardada é esquecida;
     Ctrl+Z desfaz (volta ao ponto solto de antes, se havia). */
  function origemFabrica() {
    const S = G; if (!S || S.fase !== 'arr') return; G = null;
    S.el.classList.remove('st365-arr'); if (S.vaga) S.vaga.remove(); engolirClique();
    delete POS[S.k]; soltarDoLugar(S.el); gravar();
    DESF.push({ k: S.k, el: S.el, antes: S.pos0, t: Date.now() }); if (DESF.length > 30) DESF.shift();
    try { CarimboArraste374.esconder(); } catch (er) { /* ignora */ }
    toast('↩️ "' + nome(S.el) + '" voltou para a origem de fábrica (Ctrl+Z desfaz).', 'ok');
  }
  document.addEventListener('pointermove', (e) => {
    if (!G) return;
    if (G.fase === 'seg') { if (Math.hypot(e.clientX - G.x0, e.clientY - G.y0) > 8) cancelarSeg(); return; }
    if (G.fase === 'arr') { e.preventDefault(); const [X, Y] = clampXY(e.clientX - G.ox, e.clientY - G.oy, G.w, G.h); aplicarPx(G.el, X, Y); try { CarimboArraste374.sob(e.clientX, e.clientY); } catch (er) { /* ignora */ } }
  }, true);
  function engolirClique() { const f = (ev) => { ev.stopPropagation(); ev.preventDefault(); }; document.addEventListener('click', f, { capture: true, once: true }); setTimeout(() => document.removeEventListener('click', f, true), 500); }
  function soltar(e) {
    if (!G) return; if (G.fase === 'seg') { cancelarSeg(); return; }
    if (e && e.pointerId != null && G.pid != null && e.pointerId !== G.pid) return;   /* [374ª D] outro dedo (tocando o carimbo) não solta o botão */
    try { const z = e && CarimboArraste374.sob(e.clientX, e.clientY, false); if (z === 'origem') { origemFabrica(); if (e) e.stopPropagation(); return; } if (z === 'cancelar') { cancelar(); if (e) e.stopPropagation(); return; } CarimboArraste374.esconder(); } catch (er) { /* ignora */ }
    const S = G; G = null; S.el.classList.remove('st365-arr'); if (S.vaga) S.vaga.remove();
    const r = S.el.getBoundingClientRect(); fixar(S.el, r.left, r.top, true); engolirClique(); if (e) e.stopPropagation();
    DESF.push({ k: S.k, el: S.el, antes: S.pos0, t: Date.now() }); if (DESF.length > 30) DESF.shift();
  }
  /* [366ª] "Segurar/destacar o botão 'Fechar' das configurações 3D: não dá para colocar de volta; Ctrl+Z deve desfazer." — cada botão solto
     entra numa pilha própria: Ctrl+Z (até 3 min depois, fora de um campo de texto) devolve o último ao lugar de antes (na barra/janela ou no
     ponto onde estava solto). */
  const DESF = [];
  function desfazer() {
    const d = DESF.pop(); if (!d) return false;
    if (d.fn) { Promise.resolve(d.fn()).then((n) => toast('↶ ' + (n || 'Posição') + ' voltou para onde estava.', 'ok')); return true; }   /* [366ª] peças do HUD do 3D (rosa, caixa do relógio) */
    const el = d.el && d.el.isConnected ? d.el : acharPorChave(d.k);
    if (d.antes) { POS[d.k] = d.antes; if (el) { const r = el.getBoundingClientRect(), [X, Y] = clampXY(d.antes.fx * window.innerWidth, d.antes.fy * window.innerHeight, r.width || 40, r.height || 30); aplicarPx(el, X, Y); } }
    else { delete POS[d.k]; if (el) soltarDoLugar(el); }
    gravar(); toast('↶ "' + (el ? nome(el) : 'botão') + '" voltou para onde estava.', 'ok'); return true;
  }
  document.addEventListener('keydown', (e) => {
    if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey || (e.key !== 'z' && e.key !== 'Z')) return;
    const t = e.target, tag = (t && t.tagName) || ''; if (/INPUT|TEXTAREA|SELECT/.test(tag) || (t && t.isContentEditable)) return;
    const d = DESF[DESF.length - 1]; if (!d || Date.now() - d.t > 180000) return;
    if (desfazer()) { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); }
  }, true);
  function cancelar() {
    try { CarimboArraste374.esconder(); } catch (er) { /* ignora */ }
    const S = G; G = null; if (!S) return; if (S.fase === 'seg') { clearTimeout(S.tA); clearTimeout(S.tS); if (S.anel) S.anel.parar(); return; }
    S.el.classList.remove('st365-arr'); engolirClique();
    if (S.solto) {   /* volta ao ponto onde estava solto */
      S.el.classList.add('st365-volta'); aplicarPx(S.el, S.x0r, S.y0r); setTimeout(() => S.el.classList.remove('st365-volta'), 230);
      if (S.pos0) POS[S.k] = S.pos0; gravar();
    } else {   /* volta à barra/janela de origem: desliza até o espaço tracejado e entra no lugar dele */
      const v = S.vaga, q = v && v.isConnected ? v.getBoundingClientRect() : { left: S.x0r, top: S.y0r };
      S.el.classList.add('st365-volta'); aplicarPx(S.el, q.left, q.top);
      setTimeout(() => { S.el.classList.remove('st365-volta'); soltarDoLugar(S.el); if (v) v.remove(); }, 220);
    }
    toast('↩️ Reposicionamento cancelado: "' + nome(S.el) + '" voltou para onde estava.');
  }
  document.addEventListener('pointerup', soltar, true);
  document.addEventListener('pointercancel', () => { if (G && G.fase === 'seg') cancelarSeg(); else cancelar(); }, true);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && G) { e.preventDefault(); e.stopPropagation(); cancelar(); } else if (G && G.fase === 'arr' && window.CarimboArraste374 && CarimboArraste374.ehTeclaO(e)) { e.preventDefault(); e.stopPropagation(); origemFabrica(); } }, true);
  window.addEventListener('blur', () => { if (G && G.fase === 'seg') cancelarSeg(); });
  document.addEventListener('contextmenu', (e) => { if (G) e.preventDefault(); }, true);

  /* ── os soltos voltam ao ponto sempre que reaparecem ── */
  function reaplicar() {
    if (G && G.fase === 'arr') return;
    if (modo() !== 'solto') { document.querySelectorAll('.st365').forEach(soltarDoLugar); return; }   /* [375ª H] fora do modo solto, ninguém fica flutuando */
    Object.keys(POS).forEach((k) => {
      const el = acharPorChave(k); if (!el || !visivel(el) && !el.classList.contains('st365')) return;
      if (ehFechar(el)) { soltarDoLugar(el); delete POS[k]; gravar(); return; }   /* [367ª] ✕ de janela nunca fica solto */
      const p = POS[k], r = el.getBoundingClientRect(), [X, Y] = clampXY(p.fx * window.innerWidth, p.fy * window.innerHeight, r.width || 40, r.height || 30);
      if (el.classList.contains('st365') && Math.abs(r.left - X) < 2 && Math.abs(r.top - Y) < 2) return;
      aplicarPx(el, X, Y);
    });
  }
  setInterval(reaplicar, 700); window.addEventListener('resize', () => setTimeout(reaplicar, 60));
  function devolverTodos() {
    const n = Object.keys(POS).length; Object.keys(POS).forEach((k) => { const el = acharPorChave(k); if (el) soltarDoLugar(el); }); POS = {}; gravar();
    document.querySelectorAll('.st365').forEach(soltarDoLugar);
    toast(n ? '↺ ' + n + ' botão(ões) solto(s) voltaram para os lugares de origem.' : 'Nenhum botão estava solto.', 'ok');
  }

  /* ── opção junto do "✋ Segurar para soltar o botão" (Configurações 2D e 3D) ── */
  setInterval(() => {
    document.querySelectorAll('.sa347-cfg').forEach((d) => {
      if (d.querySelector('.st365-cfg')) return;
      const w = document.createElement('span'); w.className = 'st365-cfg'; w.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;align-items:center;width:100%';
      w.innerHTML = '<label title="O que acontece ao segurar um botão até ele se soltar">Efeito ao segurar um botão <select data-k="modo">'
        + [['grupos', 'Anda dentro do grupo e entre as bandejas (padrão)'], ['solto', 'Fica solto em qualquer ponto da tela'], ['nenhum', 'Desligado']].map(([v, t]) => '<option value="' + v + '"' + (modo() === v ? ' selected' : '') + '>' + t + '</option>').join('')
        + '</select></label><button type="button" class="btn secondary sm" data-k="devolver" title="Todos os botões que foram soltos na tela voltam para os lugares de origem">↺ Devolver os botões soltos</button><button type="button" class="btn secondary sm" data-k="grupos375" title="Lista todos os botões da tela, separados pelos grupos em que cada um anda ao ser destacado">📋 Botões e grupos…</button><button type="button" class="btn secondary sm" data-pad375="grupos" title="Os botões das janelas e fileiras voltam à ordem de fábrica">↺ Padrão da ordem dos grupos</button><span style="opacity:.7;font-size:11.5px">Esc durante o arraste cancela e o botão volta para a última posição de origem.</span>';
      d.insertBefore(w, d.firstChild);
      w.querySelector('[data-k="modo"]').addEventListener('change', (e) => setCfg({ segurarModo365: e.target.value }));
      w.querySelector('[data-pad375="grupos"]').addEventListener('click', (e) => { e.stopPropagation(); if (window.GruposBotoes375) { GruposBotoes375.restaurar(); toast('↺ Ordem de fábrica dos grupos: vale assim que cada janela for aberta de novo.', 'ok'); } });
      w.querySelector('[data-k="grupos375"]').addEventListener('click', (e) => { e.stopPropagation(); if (window.GruposBotoes375) GruposBotoes375.janela(); });
      w.querySelector('[data-k="devolver"]').addEventListener('click', (e) => { e.stopPropagation(); devolverTodos(); });
    });
  }, 900);

  window.SegurarTudo365 = { candidato, ehFechar, nome, desfazer, DESF, modo, fixar, devolverTodos, chave, acharPorChave, esquecer: (el) => { const k = chave(el); if (POS[k]) { delete POS[k]; gravar(); } soltarDoLugar(el); }, pos: () => Object.assign({}, POS), _estado: () => (G ? { fase: G.fase, k: G.k } : null) };
})();
