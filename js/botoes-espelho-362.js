/* js/botoes-espelho-362.js — [362ª, lote J] BOTÕES EM TODO LUGAR: reposicionar, excluir, adicionar e ESPELHAR botões no cabeçalho (linhas),
 * nas janelas e no rodapé do mapa 2D (window.BotoesEspelho362)
 *
 * Pedido (verbatim): "Todos os botões devem poder ser reposicionáveis, excluir, adicionar, colocar botões espelho (o mesmo botão em vários
 * lugares) no cabeçalho (nas linhas do cabeçalho), nas janelas (todas) e no rodapé do mapa 2D."
 *
 * Antes: o editor do cabeçalho e do rodapé (js/barras-editor-2d.js, 335ª) só mostrava/ocultava e mudava a ordem e a barra dos botões das barras;
 * segurar e arrastar (js/segurar-arrastar.js, 347ª) valia só no 3D e no rodapé do app; não havia espelho nem os botões das janelas.
 * O que faz:
 *   • ✏️ MODO PERSONALIZAR (Configurações 2D › 🧩 Cabeçalho e rodapé › "Personalizar os botões…", ou o botão ✏️ da janela do editor): com ele
 *     ligado, um clique em QUALQUER botão do cabeçalho, do rodapé, da gaveta lateral ou de uma janela aberta abre o menu do botão (em vez de
 *     executar): 🪞 Espelhar em… (o mesmo botão em outro lugar: o clique no espelho aciona o original, e o estado ligado/desligado é copiado),
 *     ➡️ Mover para… (nas barras: muda de barra; nas janelas: espelha no destino e oculta o original), 🙈 Excluir daqui (oculta; volta em
 *     "👁 Ocultos") e, num espelho, 🗑 Excluir o espelho. A barra do modo tem ➕ Adicionar botão (catálogo de todos os botões já vistos, com
 *     busca, para pôr num lugar), 👁 Ocultos, ↺ Restaurar tudo e ✓ Concluir.
 *   • SEGURAR E ARRASTAR no cabeçalho (linhas 1 e 2) e no rodapé do mapa 2D (esquerda, navegação, direita): registra essas barras como regiões do
 *     SegurarArrastar347 — o botão solta como cartão e cai em outra barra ou em outra posição (gravado no arranjo do editor 335, barras2d335).
 *   • Lugares das janelas: cada janela aberta é reconhecida pelo título; os espelhos postos numa janela ficam numa faixa "🪞" no fim dela e voltam
 *     sempre que a janela abrir de novo.
 *   • Tudo entra no histórico (Ctrl+Z / Ctrl+Y). Guardado neste navegador (localStorage espelhos362, ocultos362, botoesVistos362).
 * Limites: o espelho repete o CLIQUE do original; um menu que o original abre embaixo de si mesmo aparece junto do original (se ele estiver
 * visível). Botão de janela fechada: o espelho avisa para abrir a janela.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  if (window.BotoesEspelho362) return;
  const LS_E = 'espelhos362', LS_O = 'ocultos362', LS_V = 'botoesVistos362', LS_B = 'barras2d335';
  const ler = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
  const gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignora */ } };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = (t, tipo) => { try { Utils.toast(t, { type: tipo || 'info', duration: 2600 }); } catch (e) { /* ignora */ } };
  const visivel = (el) => !!(el && el.isConnected && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden');
  const BARRAS = [['#tbm-row0', 'Cabeçalho — linha 1'], ['#tbm-row1', 'Cabeçalho — linha 2'], ['#tbm-row1 .tbm-toggle-cluster-row', 'Cabeçalho — linha 2, grupo do Scripts'], ['#tbm-dir363 .tbm-cab', 'Cabeçalho — linha 2, grupo do Ver lista simples'], ['.bbm-row-left', 'Rodapé — esquerda'], ['.bbm-row-nav', 'Rodapé — navegação'], ['.bbm-row-right', 'Rodapé — direita'],
    /* [367ª] "Certifique-se de que é possível adicionar, excluir, botões em todos os grupos de botões da tela do mapa 2D" — faltavam as duas linhas da bandeja de giro (norte/ímã e ↺/↻/arrastar) */
    ['#map-rotatewidget > .map2d-rotate-row:nth-of-type(1)', 'Bandeja de giro — linha de cima'], ['#map-rotatewidget > .map2d-rotate-row:nth-of-type(2)', 'Bandeja de giro — linha de baixo']];
  const FIXOS = BARRAS.concat([['#map2d-drawer', 'Gaveta lateral do mapa'], ['#classic-shell .bottomnav', 'Rodapé do app (3D, Caixa, Foto, Mapa, Buscar)'], ['#map-toolsidebar .map2d-toolsidebar-grid', 'Janela Ferramentas']]);   /* [363ª] a janela Ferramentas também é lugar */

  /* ── CSS ── */
  const css = document.createElement('style'); css.id = 'esp362-css';
  css.textContent = '.esp362{position:relative}.esp362::after{content:"";position:absolute;right:2px;top:2px;width:6px;height:6px;border-radius:50%;background:#a78bfa;box-shadow:0 0 0 1px rgba(0,0,0,.4);pointer-events:none}'
    + 'body.esp362-edit button:not(.esp362-ui button){outline:1px dashed rgba(167,139,250,.75)!important;outline-offset:1px;cursor:context-menu!important}'
    + '.esp362-ui{font:12.5px system-ui,sans-serif;color:var(--text,#e2e8f0)}.esp362-barra{position:fixed;left:50%;top:6px;transform:translateX(-50%);z-index:2147483600;display:flex;flex-wrap:wrap;gap:6px;align-items:center;background:rgba(46,16,101,.96);border:1px solid #a78bfa;border-radius:10px;padding:6px 10px;box-shadow:0 8px 24px rgba(0,0,0,.45);max-width:96vw}'
    + '.esp362-ui button{background:#1e293b;color:#e2e8f0;border:1px solid #475569;border-radius:7px;padding:4px 9px;cursor:pointer;font:inherit;transition:background .12s,transform .08s}.esp362-ui button:hover{background:#334155}.esp362-ui button:active{transform:scale(.96)}'
    + '.esp362-menu{position:fixed;z-index:2147483601;background:#0f172a;border:1px solid #a78bfa;border-radius:10px;padding:8px;box-shadow:0 10px 30px rgba(0,0,0,.5);width:270px;max-height:70vh;overflow:auto}.esp362-menu h5{margin:6px 0 3px;font-size:11.5px;color:#c4b5fd;text-transform:uppercase;letter-spacing:.04em}.esp362-menu .lista{display:flex;flex-direction:column;gap:3px}.esp362-menu .lista button{text-align:left}'
    + '.esp362-faixa{display:flex;flex-wrap:wrap;gap:4px;align-items:center;padding:4px 6px;margin-top:4px;border-top:1px dashed rgba(167,139,250,.6)}.esp362-faixa::before{content:"🪞";font-size:12px;opacity:.7}'
    + '.esp362-painel{position:fixed;right:20px;top:60px;z-index:2147483601;width:min(420px,94vw);max-height:76vh;display:flex;flex-direction:column;background:#0f172a;border:1px solid #a78bfa;border-radius:10px;box-shadow:0 10px 30px rgba(0,0,0,.5)}.esp362-painel .cab{display:flex;gap:6px;align-items:center;padding:8px 10px;border-bottom:1px solid #334155;cursor:move}.esp362-painel .corpo{overflow:auto;padding:8px 10px}.esp362-painel .it{display:flex;gap:6px;align-items:center;padding:3px 0;border-bottom:1px solid #1e293b}.esp362-painel .it span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}';
  (document.head || document.documentElement).appendChild(css);

  /* ── identificar botões, lugares e janelas ── */
  const rotDe = (b) => String(b.dataset.act || b.dataset.a || b.dataset.k || b.dataset.view || b.getAttribute('aria-label') || b.title || b.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60);
  const nomeDe = (b) => { const t = String(b.textContent || '').replace(/\s+/g, ' ').trim(); return (t || b.title || b.getAttribute('aria-label') || b.id || '?').slice(0, 50); };
  function tituloJanela(w) {
    const r = w.getBoundingClientRect(); const cand = w.querySelectorAll('h1,h2,h3,h4,b,strong,[class*="titulo"],[class*="title"],[class*="cab"] b');
    for (const c of cand) { const q = c.getBoundingClientRect(); if (q.top - r.top > 60 || !q.width) continue; const t = String(c.textContent || '').replace(/\s+/g, ' ').trim(); if (t && t.length <= 60) return t.slice(0, 48); }
    return '';
  }
  /* [364ª] cache por passada: registrarVistos() chamava ehJanela() para cada ancestral de cada botão (getComputedStyle + medidas + busca do
     título com dezenas de getBoundingClientRect) — com as Configurações abertas eram milhares de medidas a cada 0,9 s (o "travamento"). */
  let cacheJ = null;
  function ehJanela(el) {
    if (cacheJ && el && cacheJ.has(el)) return cacheJ.get(el);
    const r = ehJanela0(el); if (cacheJ && el) cacheJ.set(el, r); return r;
  }
  function ehJanela0(el) {
    if (!el || el.nodeType !== 1 || !visivel(el) || el.closest('.esp362-ui') || el.id === 'classic-shell') return false;
    if (/^(sa347|esp362)/.test(el.className || '')) return false;
    const cs = getComputedStyle(el); if (cs.position !== 'fixed' && cs.position !== 'absolute') return false;
    const r = el.getBoundingClientRect(); if (r.width < 140 || r.height < 70) return false;
    if (!el.querySelector('button')) return false;
    if (FIXOS.some(([s]) => el.matches(s) || el.querySelector(s))) return false;
    return !!tituloJanela(el);
  }
  function janelas() {
    const out = [], vistos = new Set();
    const cand = [...document.body.children].concat([...document.querySelectorAll('.map2d-wrap > div, #view > div, .ce349, .be335, [role="dialog"]')]);
    cand.forEach((el) => { if (vistos.has(el) || !ehJanela(el)) return; vistos.add(el); out.push({ el, titulo: tituloJanela(el) }); });
    return out;
  }
  const janelaDe = (b) => { let x = b.parentElement; while (x && x !== document.body) { if (ehJanela(x)) return x; x = x.parentElement; } return null; };
  function lugarDe(b) {
    for (const [sel, nome] of FIXOS) { const c = document.querySelector(sel); if (c && c.contains(b)) return { k: sel, nome, el: c }; }
    const w = janelaDe(b); if (w) { const t = tituloJanela(w); return { k: 'jan:' + t, nome: 'Janela "' + t + '"', el: w }; }
    return null;
  }
  function chaveDe(b) {
    if (b.id && !/^esp362_/.test(b.id) && document.getElementById(b.id) === b) return '#' + b.id;
    const l = lugarDe(b); return l ? l.k + '|' + rotDe(b) : null;
  }
  function lugarEl(k) {
    if (k.indexOf('jan:') === 0) { const t = k.slice(4); const j = janelas().find((x) => x.titulo === t); return j ? j.el : null; }
    const c = document.querySelector(k); return visivel(c) ? c : null;
  }
  function acharOriginal(chave) {
    if (!chave) return null; if (chave[0] === '#') return document.getElementById(chave.slice(1));
    const i = chave.lastIndexOf('|'), lugar = chave.slice(0, i), rot = chave.slice(i + 1), c = lugarEl(lugar); if (!c) return null;
    return [...c.querySelectorAll('button')].find((b) => !b.classList.contains('esp362') && rotDe(b) === rot) || null;
  }
  function lugaresDisponiveis() {
    const L = FIXOS.filter(([s]) => lugarEl(s)).map(([k, nome]) => ({ k, nome }));
    janelas().forEach((j) => L.push({ k: 'jan:' + j.titulo, nome: 'Janela "' + j.titulo + '"' }));
    ler(LS_E, []).forEach((e) => { if (e.lugar.indexOf('jan:') === 0 && !L.some((x) => x.k === e.lugar)) L.push({ k: e.lugar, nome: 'Janela "' + e.lugar.slice(4) + '" (fechada)' }); });
    return L;
  }
  const nomeLugar = (k) => { const f = FIXOS.find(([s]) => s === k); return f ? f[1] : k.indexOf('jan:') === 0 ? 'Janela "' + k.slice(4) + '"' : k; };

  /* catálogo de botões vistos (para ➕ Adicionar, mesmo com a janela fechada) */
  let ultVistos = 0, sujo = true;
  try { new MutationObserver(() => { sujo = true; }).observe(document.body, { childList: true, subtree: true }); } catch (e) { /* ignora */ }
  function registrarVistos(forcar) {
    const agora = performance.now(); if (!forcar && (!sujo || agora - ultVistos < 4000)) return; ultVistos = agora; sujo = false;
    cacheJ = new Map(); try { registrarVistos0(); } finally { cacheJ = null; }
  }
  function registrarVistos0() {
    const V = ler(LS_V, {}); let mud = false;
    const ver = (b) => { if (b.classList.contains('esp362') || !visivel(b)) return; const k = chaveDe(b); if (!k || V[k]) return; const l = lugarDe(b); V[k] = { n: nomeDe(b), l: l ? l.nome : '' }; mud = true; };
    FIXOS.forEach(([s]) => { const c = document.querySelector(s); if (c) c.querySelectorAll('button').forEach(ver); });
    janelas().forEach((j) => j.el.querySelectorAll('button').forEach(ver));
    if (mud) { const ks = Object.keys(V); if (ks.length > 600) ks.slice(0, ks.length - 600).forEach((k) => delete V[k]); gravar(LS_V, V); }
  }

  /* ── espelhos ── */
  const ESTADOS = ['active', 'on', 'ativo', 'ligado', 'selected', 'is-active', 'map2d-ptool-btn--active'];
  function criarEspelho(e) {
    const o = acharOriginal(e.chave), b = document.createElement('button'); b.type = 'button'; b.id = e.id;
    b.className = ((o && o.className) || e.cls || 'icon-btn').split(/\s+/).filter((c) => c && ESTADOS.indexOf(c) < 0 && !/^esp362/.test(c)).join(' ') + ' esp362';
    const tmp = document.createElement('div'); tmp.innerHTML = o ? o.innerHTML : (e.html || esc(e.rotulo || '?')); tmp.querySelectorAll('[id]').forEach((x) => x.removeAttribute('id')); tmp.querySelectorAll('script').forEach((x) => x.remove());
    b.innerHTML = tmp.innerHTML; b.title = '🪞 Espelho de: ' + (e.rotulo || '') + (o && o.title ? ' — ' + o.title : '');
    b.addEventListener('click', (ev) => { if (document.body.classList.contains('esp362-edit')) return; ev.stopPropagation(); const og = acharOriginal(e.chave); if (og) { cliqueAncorado(og, b); return; } if (!og) { avisoSemOriginal369(e); return; } og.click(); setTimeout(sincronizar, 60); });
    return b;
  }
  /* [369ª lote 3] "está aparecendo um botão, 'Tamanho da janela de fábrica'. Ao clicar nele, aparece a notificação 'O botão original não está
     disponível agora, abra a janela "⏸️ Sistemas em segundo plano"' [...] Não sei para que serve esse botão e surgiu do nada." — é um ESPELHO
     (cópia que aciona o botão original) do "↺ Tamanho da janela de fábrica" de uma janela. Ele nasce quando se segura um botão de uma janela e
     o solta no cabeçalho (segurar e arrastar) ou pelo menu 🪞 Espelhar em…; o arquivo de passos da 368ª já mostrava esse espelho no meio dos 6
     primeiros botões. Agora: (1) a notificação explica o que é e tem os botões "🗑 Remover este espelho" e "↗ Abrir a janela"; (2) os botões de
     controle das janelas (tamanho de fábrica, fechar, minimizar, fixar) não viram mais espelho ao serem arrastados. */
  function avisoSemOriginal369(e) {
    const jan = e.chave.indexOf('jan:') === 0 ? e.chave.slice(4, e.chave.lastIndexOf('|')) : '';
    const txt = '🪞 "' + (e.rotulo || 'botão') + '" é um ESPELHO (atalho para um botão ' + (jan ? 'da janela "' + jan + '"' : 'de outro lugar') + ') e o original não está aberto agora' + (jan ? ' — ele só funciona com essa janela aberta' : '') + '.';
    const bt = [['🗑 Remover este espelho', () => { excluirEspelho(e.id); try { Utils.toast('🪞 Espelho removido (Ctrl+Z desfaz).', { duration: 2600 }); } catch (er) { /* ignora */ } }, 'Tira este atalho do lugar onde ele está (o botão original continua na janela dele)']];
    if (window.App369 && App369.toastBotoes) App369.toastBotoes(txt, bt, 12000); else toast(txt + ' Para tirá-lo: ✏️ Personalizar os botões › clique nele › 🗑 Excluir o espelho.', 'warn');
  }
  const CONTROLE_JANELA369 = /tamanho da janela de f[aá]brica|^\s*[✕×x]\s*$|fechar|minimizar|maximizar|fixar|desafixar|recolher a janela/i;
  /* [363ª] "implemente soluções para não haver inconsistências" (limite do lote J: o menu que o original abre embaixo de si aparecia junto do
     original) — o original vai, só durante o clique, para o lugar do espelho (invisível, mesma medida) e volta logo depois; um molde do mesmo
     tamanho segura o lugar dele, sem pular nada. Assim menus e janelas ancoradas no botão abrem junto do espelho. */
  function cliqueAncorado(og, esp) {
    const r = esp.getBoundingClientRect(), estilo = og.getAttribute('style'), oculto = og.dataset.esp362oc != null, q = og.getBoundingClientRect();
    const molde = document.createElement('span'); molde.style.cssText = 'display:inline-block;width:' + q.width + 'px;height:' + q.height + 'px;flex:none'; if (q.width && og.parentElement) og.parentElement.insertBefore(molde, og);
    og.style.cssText = (estilo || '') + ';position:fixed!important;left:' + r.left + 'px!important;top:' + r.top + 'px!important;width:' + r.width + 'px!important;height:' + r.height + 'px!important;opacity:0!important;display:inline-flex!important;z-index:2147483000;pointer-events:none';
    try { og.click(); } catch (e) { /* ignora */ }
    setTimeout(() => { if (estilo == null) og.removeAttribute('style'); else og.setAttribute('style', estilo); if (oculto) og.style.display = 'none'; molde.remove(); sincronizar(); }, 450);
  }
  function faixaDe(w) { let f = w.querySelector(':scope > .esp362-faixa'); if (!f) { f = document.createElement('div'); f.className = 'esp362-faixa'; w.appendChild(f); } return f; }
  /* [364ª C] o arquivo de passos "travamento na galeria" mostrou este laço de 0,9 s gastando até 5 s numa volta só com a galeria de
     modelos aberta: com botões ocultos guardados, cada botão de cada janela (a galeria tem centenas) passava por chaveDe() → lugarDe() →
     janelaDe(), que mede a tela subindo os ancestrais. Agora: cache das janelas por volta e um filtro barato antes (só calcula a chave de
     quem tem id guardado ou rótulo que está na lista dos ocultos). */
  function aplicar() { cacheJ = new Map(); try { aplicar0(); } finally { cacheJ = null; } }
  function aplicar0() {
    const E = ler(LS_E, []);
    E.forEach((e) => {
      const c = lugarEl(e.lugar); if (!c) return; const ja = document.getElementById(e.id);
      const alvo = e.lugar.indexOf('jan:') === 0 ? faixaDe(c) : c;
      if (ja && ja.isConnected && (e.lugar.indexOf('jan:') !== 0 || alvo.contains(ja))) return;   /* nas barras, o editor 335 pode tê-lo levado a outra barra */
      if (ja) ja.remove(); alvo.appendChild(criarEspelho(e));
    });
    document.querySelectorAll('.esp362').forEach((b) => { if (!E.some((e) => e.id === b.id)) b.remove(); });
    document.querySelectorAll('.esp362-faixa').forEach((f) => { if (!f.querySelector('.esp362')) f.remove(); });
    /* ocultos (janelas e gaveta): o arranjo das barras fica no editor 335 */
    const O = ler(LS_O, []); if (O.length) { const S = new Set(O), ROTS = new Set(O.map((k) => k.slice(k.lastIndexOf('|') + 1))); janelas().map((j) => j.el).concat(FIXOS.filter(([q]) => !BARRAS.some(([bq]) => bq === q)).map(([q]) => document.querySelector(q)))   /* [367ª] todos os lugares fixos (inclui o rodapé do app) */.forEach((c) => { if (!c) return; c.querySelectorAll('button').forEach((b) => { if (b.classList.contains('esp362')) return; if (!(b.id && S.has('#' + b.id)) && !ROTS.has(rotDe(b))) return; const k = chaveDe(b); if (k && S.has(k)) { if (b.style.display !== 'none') { b.dataset.esp362oc = b.style.display || ''; b.style.display = 'none'; } } else if (b.dataset.esp362oc != null) { b.style.display = b.dataset.esp362oc; delete b.dataset.esp362oc; } }); }); }
    else document.querySelectorAll('[data-esp362oc]').forEach((b) => { b.style.display = b.dataset.esp362oc; delete b.dataset.esp362oc; });
    sincronizar();
  }
  function sincronizar() {
    ler(LS_E, []).forEach((e) => { const b = document.getElementById(e.id); if (!b) return; const o = acharOriginal(e.chave); b.classList.toggle('esp362-sem', !o); b.style.opacity = o ? '' : '.55';
      if (o) { ESTADOS.forEach((c) => b.classList.toggle(c, o.classList.contains(c))); const ap = o.getAttribute('aria-pressed'); if (ap != null) b.setAttribute('aria-pressed', ap); b.disabled = !!o.disabled; } });
  }
  function historico(rot, antes, depois) {
    const H = window.History; if (!H || !H.push) return;
    try { H.push({ label: '🪞 ' + rot, undo: async () => { Object.keys(antes).forEach((k) => gravar(k, antes[k])); reaplicarTudo(); }, redo: async () => { Object.keys(depois).forEach((k) => gravar(k, depois[k])); reaplicarTudo(); } }); } catch (e) { /* ignora */ }
  }
  function reaplicarTudo() { document.querySelectorAll('.esp362').forEach((b) => b.remove()); aplicar(); try { if (window.BarrasEditor335) BarrasEditor335.aplicar(); } catch (e) { /* ignora */ } }
  function mudar(rot, fn) {
    const antes = { [LS_E]: ler(LS_E, []), [LS_O]: ler(LS_O, []), [LS_B]: ler(LS_B, {}) }; fn();
    const depois = { [LS_E]: ler(LS_E, []), [LS_O]: ler(LS_O, []), [LS_B]: ler(LS_B, {}) }; historico(rot, antes, depois); reaplicarTudo();
  }
  function espelhar(chave, lugar, rotulo) {
    const o = acharOriginal(chave);
    if ((String(chave).indexOf('jan:') === 0 || (o && janelaDe(o))) && CONTROLE_JANELA369.test(String(rotulo || (o ? (nomeDe(o) + ' ' + (o.title || '')) : '')))) { toast('🪞 Botões de controle da janela (tamanho, fechar, fixar…) não viram espelho — só funcionam na própria janela.', 'warn'); return null; }   /* [369ª] */
    const e = { id: 'esp362_' + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36), chave, lugar, rotulo: rotulo || (o ? nomeDe(o) : chave), html: o ? o.innerHTML.slice(0, 600) : '', cls: o ? o.className : '' };
    mudar('espelhar "' + e.rotulo + '" em ' + nomeLugar(lugar), () => { const E = ler(LS_E, []); E.push(e); gravar(LS_E, E); }); return e.id;
  }
  function excluirEspelho(id) { mudar('excluir espelho', () => { gravar(LS_E, ler(LS_E, []).filter((e) => e.id !== id)); const B = ler(LS_B, {}); delete B[id]; gravar(LS_B, B); }); }
  function ocultar(b) {
    const k = chaveDe(b); if (!k) return false; const l = lugarDe(b);
    mudar('excluir "' + nomeDe(b) + '"', () => {
      if (b.id && l && BARRAS.some(([s]) => s === l.k) && b.parentElement === l.el) { const B = ler(LS_B, {}); b.dataset.disp335 = b.style.display || ''; B[b.id] = Object.assign({}, B[b.id] || {}, { oculto: true }); gravar(LS_B, B); }
      else { const O = ler(LS_O, []); if (O.indexOf(k) < 0) O.push(k); gravar(LS_O, O); }
    }); return true;
  }
  function mover(b, lugar) {
    const l = lugarDe(b);
    if (b.id && l && BARRAS.some(([s]) => s === l.k) && b.parentElement === l.el && BARRAS.some(([s]) => s === lugar)) {   /* de barra para barra: muda de lugar de verdade */
      mudar('mover "' + nomeDe(b) + '" para ' + nomeLugar(lugar), () => { const B = ler(LS_B, {}); B[b.id] = Object.assign({}, B[b.id] || {}, { para: lugar, oculto: false }); gravar(LS_B, B); }); return;
    }
    const k = chaveDe(b); if (espelhar(k, lugar, nomeDe(b)) == null) return; ocultar(b);
  }

  /* ── modo personalizar ── */
  let barra = null, menu = null, painel = null;
  function modo(liga) {
    liga = liga == null ? !document.body.classList.contains('esp362-edit') : !!liga; document.body.classList.toggle('esp362-edit', liga);
    if (barra) { barra.remove(); barra = null; } fecharMenu();
    if (!liga) { if (painel) { painel.remove(); painel = null; } return false; }
    registrarVistos(true);
    barra = document.createElement('div'); barra.className = 'esp362-ui esp362-barra';
    barra.innerHTML = '<b>✏️ Personalizando os botões</b><span style="opacity:.85">clique num botão: espelhar, mover ou excluir · segure e arraste no cabeçalho/rodapé</span><button type="button" data-b="add">➕ Adicionar botão</button><button type="button" data-b="ocu">👁 Ocultos (' + contarOcultos() + ')</button><button type="button" data-b="rest">↺ Restaurar tudo</button><button type="button" data-b="ok" style="background:#6d28d9;border-color:#a78bfa">✓ Concluir</button>';
    document.body.appendChild(barra);
    barra.addEventListener('click', (e) => { const k = e.target.closest('[data-b]'); if (!k) return; const a = k.dataset.b; if (a === 'ok') modo(false); else if (a === 'add') abrirCatalogo(); else if (a === 'ocu') abrirOcultos(); else if (a === 'rest') restaurar(); });
    return true;
  }
  const contarOcultos = () => ler(LS_O, []).length + Object.values(ler(LS_B, {})).filter((c) => c && c.oculto).length;
  document.addEventListener('click', (e) => {
    if (!document.body.classList.contains('esp362-edit')) return; const b = e.target.closest('button'); if (!b || b.closest('.esp362-ui')) return;
    const l = lugarDe(b); if (!l) return; e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); abrirMenu(b, l);
  }, true);
  function fecharMenu() { if (menu) { menu.remove(); menu = null; } }
  function abrirMenu(b, l) {
    fecharMenu(); const esp = b.classList.contains('esp362'), L = lugaresDisponiveis().filter((x) => x.k !== l.k);
    menu = document.createElement('div'); menu.className = 'esp362-ui esp362-menu';
    menu.innerHTML = '<div style="display:flex;gap:6px;align-items:center"><b style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + (esp ? '🪞 ' : '') + esc(nomeDe(b)) + '</b><button type="button" data-m="x">✕</button></div><div style="font-size:11.5px;opacity:.75">em ' + esc(l.nome) + '</div>'
      + '<h5>🪞 Espelhar em</h5><div class="lista">' + L.map((x) => '<button type="button" data-m="esp" data-l="' + esc(x.k) + '">' + esc(x.nome) + '</button>').join('') + '</div>'
      + (esp ? '' : '<h5>➡️ Mover para</h5><div class="lista">' + L.map((x) => '<button type="button" data-m="mov" data-l="' + esc(x.k) + '">' + esc(x.nome) + '</button>').join('') + '</div>')
      + '<h5>Excluir</h5><div class="lista">' + (esp ? '<button type="button" data-m="delesp">🗑 Excluir este espelho</button>' : '<button type="button" data-m="ocu">🙈 Excluir daqui (ocultar; volta em 👁 Ocultos)</button>') + '</div>';
    document.body.appendChild(menu);
    const r = b.getBoundingClientRect(); menu.style.left = Math.min(window.innerWidth - 280, Math.max(6, r.left)) + 'px'; const hm = menu.offsetHeight || 200; menu.style.top = (r.bottom + 6 + hm <= window.innerHeight - 6 ? r.bottom + 6 : Math.max(6, r.top - 6 - hm)) + 'px';   /* sem espaço embaixo (rodapé): abre para cima */
    menu.addEventListener('click', (e) => { const k = e.target.closest('[data-m]'); if (!k) return; const m = k.dataset.m;
      if (m === 'esp') { const ch = esp ? (ler(LS_E, []).find((x) => x.id === b.id) || {}).chave : chaveDe(b); if (ch && espelhar(ch, k.dataset.l, esp ? b.title.replace(/^🪞 Espelho de: /, '').split(' — ')[0] : nomeDe(b)) != null) { toast('🪞 Espelho criado em ' + nomeLugar(k.dataset.l) + '.', 'success'); } }
      else if (m === 'mov') { mover(b, k.dataset.l); toast('➡️ Movido para ' + nomeLugar(k.dataset.l) + '.', 'success'); }
      else if (m === 'delesp') excluirEspelho(b.id);
      else if (m === 'ocu') { ocultar(b); toast('🙈 Botão oculto aqui (👁 Ocultos devolve).'); }
      fecharMenu(); atualizarBarra(); });
  }
  function atualizarBarra() { if (barra) { const o = barra.querySelector('[data-b="ocu"]'); if (o) o.textContent = '👁 Ocultos (' + contarOcultos() + ')'; } }
  function abrirPainel(titulo, html, ligar) {
    if (painel) painel.remove(); painel = document.createElement('div'); painel.className = 'esp362-ui esp362-painel';
    painel.innerHTML = '<div class="cab"><b style="flex:1">' + titulo + '</b><button type="button" data-p="x">✕</button></div><div class="corpo">' + html + '</div>'; document.body.appendChild(painel);
    painel.querySelector('[data-p="x"]').onclick = () => { painel.remove(); painel = null; }; try { if (window.JanelaArrastavel) JanelaArrastavel.ligar(painel, painel.querySelector('.cab')); } catch (e) { /* ignora */ }
    if (ligar) ligar(painel.querySelector('.corpo'));
  }
  function abrirCatalogo() {
    registrarVistos(true); const V = ler(LS_V, {}), L = lugaresDisponiveis();
    const linhas = () => Object.keys(V).sort((a, b) => (V[a].l + V[a].n).localeCompare(V[b].l + V[b].n));
    abrirPainel('➕ Adicionar botão (espelho de um botão existente)', '<label style="display:flex;gap:6px;align-items:center;margin-bottom:6px">Pôr em <select data-c="lugar" style="flex:1">' + L.map((x) => '<option value="' + esc(x.k) + '">' + esc(x.nome) + '</option>').join('') + '</select></label><input type="search" data-c="busca" placeholder="Buscar botão…" style="width:100%;margin-bottom:6px"><div data-c="lista"></div><div style="font-size:11.5px;opacity:.75;margin-top:6px">A lista tem os botões das barras, da gaveta e das janelas já abertas neste navegador.</div>', (c) => {
      const desenhar = () => { const q = (c.querySelector('[data-c="busca"]').value || '').toLowerCase(); c.querySelector('[data-c="lista"]').innerHTML = linhas().filter((k) => !q || (V[k].n + ' ' + V[k].l).toLowerCase().indexOf(q) >= 0).slice(0, 300).map((k) => '<div class="it"><span title="' + esc(k) + '">' + esc(V[k].n) + ' <small style="opacity:.6">· ' + esc(V[k].l) + '</small></span><button type="button" data-k="' + esc(k) + '">Adicionar</button></div>').join('') || '<i>Nenhum botão.</i>'; };
      c.querySelector('[data-c="busca"]').oninput = desenhar; desenhar();
      c.addEventListener('click', (e) => { const b = e.target.closest('button[data-k]'); if (!b) return; const lugar = c.querySelector('[data-c="lugar"]').value; espelhar(b.dataset.k, lugar, V[b.dataset.k].n); toast('➕ Adicionado em ' + nomeLugar(lugar) + '.', 'success'); });
    });
  }
  function abrirOcultos() {
    const V = ler(LS_V, {});
    const html = () => { const O = ler(LS_O, []), B = ler(LS_B, {}); const it = O.map((k) => ({ t: 'o', k, n: (V[k] && V[k].n) || k.split('|').pop() })).concat(Object.keys(B).filter((id) => B[id] && B[id].oculto).map((id) => ({ t: 'b', k: id, n: (document.getElementById(id) && nomeDe(document.getElementById(id))) || id })));
      return it.length ? it.map((x) => '<div class="it"><span>' + esc(x.n) + '</span><button type="button" data-t="' + x.t + '" data-k="' + esc(x.k) + '">Mostrar</button></div>').join('') : '<i>Nenhum botão oculto.</i>'; };
    abrirPainel('👁 Botões ocultos', html(), (c) => c.addEventListener('click', (e) => { const b = e.target.closest('button[data-k]'); if (!b) return;
      mudar('mostrar botão', () => { if (b.dataset.t === 'o') gravar(LS_O, ler(LS_O, []).filter((k) => k !== b.dataset.k)); else { const B = ler(LS_B, {}); if (B[b.dataset.k]) B[b.dataset.k].oculto = false; gravar(LS_B, B); const el = document.getElementById(b.dataset.k); if (el && el.style.display === 'none') el.style.display = el.dataset.disp335 || ''; } });
      c.innerHTML = html(); atualizarBarra(); }));
  }
  function restaurar() {
    if (!window.confirm('Restaurar todos os botões (tirar os espelhos, mostrar os ocultos e voltar o cabeçalho/rodapé ao arranjo de fábrica)?')) return;
    const B = ler(LS_B, {});
    mudar('restaurar os botões', () => { gravar(LS_E, []); gravar(LS_O, []); gravar(LS_B, {}); });
    if (window.BarrasEditor335 && BarrasEditor335.restaurarFabrica) BarrasEditor335.restaurarFabrica();   /* [366ª] posições de fábrica de verdade (barra + ordem do HTML) */
    else Object.keys(B).forEach((id) => { const el = document.getElementById(id); if (!el) return; el.style.order = ''; if (el.style.display === 'none') el.style.display = el.dataset.disp335 || ''; const o = el._be335Orig; if (o && o.pai && o.pai.isConnected) { if (o.prox && o.prox.parentElement === o.pai) o.pai.insertBefore(el, o.prox); else o.pai.appendChild(el); } });
    atualizarBarra(); toast('↺ Botões restaurados.');
  }

  /* [366ª] "Deve ter a opção de restaurar o layout dos botões para o padrão de fábrica [...] similar para o rodapé, lateral e janelas" — por
     REGIÃO (cabeçalho, rodapé, lateral = gaveta e janela Ferramentas, janelas) ou tudo; entra no histórico (Ctrl+Z desfaz). */
  const regiaoDeLugar = (l) => { l = String(l || ''); if (!l) return null; if (/^#tbm/.test(l)) return 'cabecalho'; if (/^\.bbm/.test(l)) return 'rodape'; if (/^jan:/.test(l)) return 'janelas'; return 'lateral'; };
  const NOME_REG = { cabecalho: 'o cabeçalho', rodape: 'o rodapé', lateral: 'a lateral (gaveta e Ferramentas)', janelas: 'as janelas' };
  function restaurarRegiao(reg) {
    if (reg === 'tudo') { mudar('restaurar todos os botões', () => { gravar(LS_E, []); gravar(LS_O, []); gravar(LS_B, {}); if (window.BarrasEditor335 && BarrasEditor335.restaurarFabrica) BarrasEditor335.restaurarFabrica(); });
      try { if (window.SegurarTudo365 && Object.keys(SegurarTudo365.pos()).length) SegurarTudo365.devolverTodos(); } catch (e) { /* ignora */ }
      atualizarBarra(); toast('↺ Todos os botões voltaram ao arranjo de fábrica (Ctrl+Z desfaz).'); return; }
    let n = 0;
    mudar('restaurar ' + (NOME_REG[reg] || reg), () => {
      const E = ler(LS_E, []), E2 = E.filter((e) => regiaoDeLugar(e.lugar) !== reg); n += E.length - E2.length; gravar(LS_E, E2);
      const O = ler(LS_O, []), O2 = O.filter((k) => { let l = null; if (k[0] === '#') { const el = document.getElementById(k.slice(1)), q = el && lugarDe(el); l = q && q.k; } else l = k.split('|')[0]; return regiaoDeLugar(l) !== reg; }); n += O.length - O2.length; gravar(LS_O, O2);
      if ((reg === 'cabecalho' || reg === 'rodape') && window.BarrasEditor335 && BarrasEditor335.restaurarFabrica) BarrasEditor335.restaurarFabrica((sel) => regiaoDeLugar(sel) === reg);
    });
    atualizarBarra(); toast('↺ Botões d' + (NOME_REG[reg] || reg).slice(0) + ' no arranjo de fábrica (Ctrl+Z desfaz).');
  }

  /* ── segurar e arrastar nas barras do mapa 2D (regiões do SegurarArrastar347) ── */
  (function regs(n) {
    const S = window.SegurarArrastar347; if (!S || !S.registrar) { if (n < 120) setTimeout(() => regs(n + 1), 500); return; }
    BARRAS.forEach(([sel, nome]) => S.registrar({
      id: '2d:' + sel, nome: 'Mapa 2D — ' + nome,
      conteiner: () => { const c = document.querySelector(sel); return visivel(c) ? c : null; },
      itens: (c) => [...c.children].filter((b) => b.id && visivel(b)),
      arrastavel: (b) => b.tagName === 'BUTTON' && !!b.id && !(sel === '#tbm-row1' && b.closest('.tbm-toggle-cluster-row, .tbm-cab')),
      chave: (b) => b.id, chaveVizinho: (x) => x.id || null,
      aceita: (de) => String(de).indexOf('2d:') === 0,
      gravar: (k, antes) => {
        const el = document.getElementById(k), c = document.querySelector(sel); if (!el || !c) return Promise.resolve();
        mudar('mover botão no mapa 2D', () => {
          const ref = antes ? document.getElementById(antes) : null, dom = [...c.children];
          const vis = dom.filter((x) => x.id && x !== el);   /* [366ª] a ordem do HTML é a que se vê (sem CSS order); separadores têm id e entram */
          let i = ref ? vis.indexOf(ref) : -1; if (i < 0) i = vis.length; vis.splice(i, 0, el); if (el.parentElement !== c) c.appendChild(el);
          const B = ler(LS_B, {}); vis.forEach((x, j) => { B[x.id] = Object.assign({}, B[x.id] || {}, { ordem: j * 10 }); }); B[k].para = sel; B[k].oculto = false; gravar(LS_B, B);
        });
        return Promise.resolve();
      },
      /* [374ª D] tecla O / área "Origem de fábrica": esquece a ordem/lugar personalizados deste botão (volta para a barra e o lugar de fábrica) */
      origem: (k) => { mudar('botão na origem de fábrica', () => { const B = ler(LS_B, {}); if (B[k]) { delete B[k]; gravar(LS_B, B); } }); try { atualizarBarra(); } catch (e) { /* ignora */ } return Promise.resolve(true); },
    }));
  })(0);

  /* entrada nas Configurações 2D (junto do editor do cabeçalho e rodapé) e na janela do editor */
  setInterval(() => {
    const sec = document.getElementById('be335-sec'); if (sec && !sec.querySelector('#esp362-abrir')) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn secondary sm'; b.id = 'esp362-abrir'; b.textContent = '✏️ Personalizar os botões (cabeçalho, janelas, rodapé)…'; b.title = 'Espelhar, mover, excluir e adicionar botões em qualquer lugar do mapa 2D'; b.style.marginTop = '6px'; b.onclick = (e) => { e.preventDefault(); modo(true); }; sec.appendChild(b); }
    const jan = document.querySelector('.be335 .be-cab'); if (jan && !jan.querySelector('.esp362-ed')) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn secondary sm esp362-ed'; b.textContent = '✏️ Personalizar'; b.title = 'Modo personalizar: clique em qualquer botão (cabeçalho, janelas, rodapé) para espelhar, mover ou excluir'; b.onclick = () => modo(true); jan.insertBefore(b, jan.lastElementChild); }
    aplicar(); if (document.body.classList.contains('esp362-edit')) registrarVistos();
  }, 900);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.body.classList.contains('esp362-edit')) { if (menu) fecharMenu(); else modo(false); } });

  /* [369ª] limpeza única: espelhos de botões de controle de janela (ex.: "↺ Tamanho da janela de fábrica") que foram parar no cabeçalho */
  try {
    const E0 = ler(LS_E, []); const ruins = E0.filter((e) => String(e.chave || '').indexOf('jan:') === 0 && CONTROLE_JANELA369.test(String(e.rotulo || '')));
    if (ruins.length) {
      gravar(LS_E, E0.filter((e) => ruins.indexOf(e) < 0));
      const ks = ruins.map((e) => e.chave); gravar(LS_O, ler(LS_O, []).filter((k) => ks.indexOf(k) < 0));
      setTimeout(() => { try { reaplicarTudo(); Utils.toast('🪞 Removido(s) ' + ruins.length + ' espelho(s) de botão de controle de janela (ex.: "' + ruins[0].rotulo + '"), que não funcionam fora da janela.', { duration: 6000 }); } catch (er) { /* ignora */ } }, 2500);
    }
  } catch (e) { /* ignora */ }
  window.BotoesEspelho362 = { restaurarRegiao, regiaoDeLugar, modo, espelhar, excluirEspelho, ocultar, mover, aplicar, restaurar, chaveDe, acharOriginal, lugaresDisponiveis, janelas, lugarDe, abrirCatalogo };
})();
