/* ============================================================================================================================================
 * js/grupos-botoes-375.js — [375ª rodada, lote H] GRUPO DE CADA BOTÃO DO APP PARA O "SEGURAR E DESTACAR" (window.GruposBotoes375)
 *
 * Pedido (verbatim): "Sobre a sistemática de clicar em um botão e manter pressionado por algum tempo até destacar o botão, deve ser por grupo.
 * Para não acontecer de, ao destacá-lo, ele ficar solto em qualquer lugar. Liste todos os botões do app e defina os seus grupos de destaque, ao
 * destacá-los. Já deve estar pronto a sistemática de cada grupo." + "cliquei e mantive pressionado um botão da aba (da janela 'Camadas', em um mapa
 * com abas), até destacá-lo, soltei em algum lugar e ele ficou fora do grupo e flutuando. Isso não pode acontecer. E, ao clicar e manter até
 * destacar novamente, o seu grupo original sempre deve ter lugar para esse botão."
 *
 * Causa: só as barras registradas (cabeçalho, rodapés, Ferramentas) tinham grupo. Todo o resto caía no efeito "solto na tela" da 365ª, que tira o
 * botão do lugar (position: fixed) e o deixa no ponto onde foi largado; ao segurar de novo ele já não tinha lugar no grupo.
 *
 * O que faz:
 *   • acha o grupo de QUALQUER botão na hora: os botões irmãos dele (a fileira, a coluna ou a grade). Se cada botão vem dentro da sua própria
 *     caixinha, o que anda é a caixinha. O mesmo motor dos outros grupos (js/segurar-arrastar.js) cuida do cartão, das vagas e do deslizar;
 *   • a vaga do botão fica sempre no grupo; soltar fora dele devolve o botão;
 *   • a ordem nova fica gravada por grupo (localStorage 'ordemGrupos375') e é refeita quando a janela é redesenhada; O = ordem de fábrica daquele
 *     grupo; Ctrl+Z desfaz;
 *   • 📋 Botões e grupos… (Configurações › ✋ Segurar um botão): lista os botões da tela pelos grupos; passar o mouse mostra o grupo na tela.
 * JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.GruposBotoes375) return;
  const LS = 'ordemGrupos375', ALVO = 'button, [role="button"], .btn, a.btn';
  const ler = () => { try { return JSON.parse(localStorage.getItem(LS) || '{}') || {}; } catch (e) { return {}; } };
  let ORD = ler();
  const gravar = () => { try { localStorage.setItem(LS, JSON.stringify(ORD)); } catch (e) { /* ignora */ } };
  const visivel = (el) => !!(el && el.isConnected && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden');
  const ST = () => window.SegurarTudo365, SA = () => window.SegurarArrastar347;
  const limpo = (t) => String(t || '').replace(/\s+/g, ' ').trim();
  const ehBotao = (x) => x.matches && x.matches(ALVO) && !(ST() && ST().ehFechar(x)) && !x.matches('.sa347-vaga, [data-sem-segurar]');

  /* ── itens e grupo ── */
  function itens(c, item) {
    if (c === document.body) return item ? [item] : [];
    const vis = [...c.children].filter((x) => !x.classList.contains('sa347-vaga'));
    if (!item || ehBotao(item)) return vis.filter((x) => ehBotao(x) && (x === item || visivel(x)));
    const cl = item.classList[0] || ''; return vis.filter((x) => x === item || (x.tagName === item.tagName && (x.classList[0] || '') === cl && visivel(x) && x.querySelector(ALVO)));
  }
  /* a caixinha só vale como item se dentro dela não houver mais nada além do botão (uma LINHA de lista com nome, campo… não é um botão) */
  function soCaixa(cx, el) {
    if (/^(TD|TH|TR|TBODY|TABLE|LABEL|LI|FORM|SECTION|BODY)$/.test(cx.tagName) || cx.id === 'view' || cx.querySelector('input,select,textarea,canvas,img')) return false;
    return limpo(cx.textContent).length - limpo(el.textContent).length <= 3 && cx.getBoundingClientRect().height <= el.getBoundingClientRect().height + 16;
  }
  function grupo(el) {
    let item = el, c = el.parentElement;
    for (let n = 0; n < 3 && c && c !== document.body; n++) { if (itens(c, item).length >= 2) return { c, item }; if (!soCaixa(c, el)) break; item = c; c = c.parentElement; }
    return { c: el.parentElement, item: el };
  }
  /* ── chaves estáveis ── */
  const DADOS = ['id', 'aba', 'tab', 'view', 'tool', 'k', 'a', 'act', 'acao', 'modo', 'mode'];
  function chaveItem(x) {
    if (x.id) return '#' + x.id; const b = ehBotao(x) ? x : (x.querySelector(ALVO) || x); if (b.id) return '#' + b.id;
    for (const d of DADOS) if (b.dataset[d] || x.dataset[d]) return d + '=' + (b.dataset[d] || x.dataset[d]);
    const t = limpo(b.textContent) || limpo(b.title) || limpo(b.getAttribute('aria-label')); return 't=' + (/\D{2}/.test(t) ? t.replace(/\d+/g, '#') : t).slice(0, 40);
  }
  const classe = (x) => [...x.classList].find((k) => !/^(sa347|sa350|sa375|open|active|ativo|ativa|hidden|show|on)/.test(k)) || '';
  function caminho(c) {
    const s = []; let x = c;
    while (x && x !== document.body && !x.id) { const p = x.parentElement; if (!p) return null; const cl = classe(x), ir = p === document.body ? [x] : [...p.children].filter((y) => y.tagName === x.tagName && classe(y) === cl); s.unshift(x.tagName + '.' + cl + ':' + ir.indexOf(x)); x = p; }
    return (x && x !== document.body ? '#' + x.id : 'body') + (s.length ? '>' + s.join('>') : '');
  }
  function acharCaminho(k) {
    const P = k.split('>'); let xs = P[0] === 'body' ? [document.body] : [document.getElementById(P[0].slice(1))].filter(Boolean);
    for (let i = 1; i < P.length && xs.length; i++) {
      const m = /^([^.]+)\.(.*):(\d+)$/.exec(P[i]); if (!m) return null; const prox = [];
      xs.forEach((x) => { const f = [...x.children].filter((y) => y.tagName === m[1] && classe(y) === m[2]); if (x === document.body) prox.push(...f); else if (f[+m[3]]) prox.push(f[+m[3]]); }); xs = prox;
    }
    return xs.find(visivel) || xs[0] || null;
  }
  /* ── ordem ── */
  const NAT = new WeakMap();   /* ordem natural (de fábrica) de cada grupo na tela, para o ↩ */
  const chaves = (its) => { const v = its.map(chaveItem); return new Set(v).size === v.length ? v : null; };   /* botões repetidos: a ordem vale só enquanto a janela estiver aberta */
  function permutar(c, its, quer) {
    if (quer.every((x, i) => x === its[i])) return false;
    const marcas = its.map((x) => { const m = document.createComment('g375'); c.insertBefore(m, x); return m; }); quer.forEach((x, i) => { c.insertBefore(x, marcas[i]); }); marcas.forEach((m) => m.remove()); return true;
  }
  const briga = {};   /* outro módulo refazendo a ordem sem parar: desiste daquele grupo nesta sessão */
  function aplicar() {
    if (SA() && SA()._estado && SA()._estado()) return;
    Object.keys(ORD).forEach((k) => {
      if (briga[k] > 25) return; const G = ORD[k], c = acharCaminho(k); if (!c || !visivel(c)) return;
      const am = [...c.children].find((x) => chaveItem(x) === G.o[0]); const its = itens(c, am || null), ks = chaves(its); if (!ks || its.length < 2) return;
      const pos = (q) => { const i = G.o.indexOf(q); return i < 0 ? 900 + ks.indexOf(q) : i; }; const quer = its.slice().sort((a, b) => pos(chaveItem(a)) - pos(chaveItem(b)));
      if (!NAT.has(c)) NAT.set(c, its.slice()); if (permutar(c, its, quer)) briga[k] = (briga[k] || 0) + 1;
    });
  }
  setInterval(aplicar, 300); setInterval(() => { Object.keys(briga).forEach((k) => { if (briga[k] <= 25) briga[k] = 0; }); }, 6000);

  /* ── a região na hora, para o SegurarArrastar347 ── */
  function regiaoDe(b) {
    const el = ST() && ST().candidato(b); if (!el || el.tagName === 'SELECT') return null;
    const { c, item } = grupo(el); if (!c) return null; const cam = caminho(c), nome = nomeGrupo(c);
    const r = {
      id: 'auto375:' + cam, nome, auto375: true, semSoltar: true, conteiner: () => (c.isConnected ? c : null), itens: () => itens(c, item), chave: chaveItem, chaveVizinho: (x) => (itens(c, item).indexOf(x) >= 0 ? chaveItem(x) : null),
      gravar: (k, antes, de, b0) => {
        const its = itens(c, item), ks = chaves(its); if (!NAT.has(c)) NAT.set(c, r._antes);
        const jan = ks ? ks : null, ant = ORD[cam] ? JSON.parse(JSON.stringify(ORD[cam])) : null, antDom = r._antes; briga[cam] = 0;
        if (jan) { ORD[cam] = { n: nome, o: jan }; gravar(); }
        const dep = jan ? { n: nome, o: jan } : null, depDom = its.slice();
        const por = (o, dom) => () => { if (o) ORD[cam] = o; else delete ORD[cam]; gravar(); if (c.isConnected) { const at = itens(c, item); if (dom.length === at.length && dom.every((x) => at.indexOf(x) >= 0)) permutar(c, at, dom); } aplicar(); };
        if (window.History && History.push && antDom.some((x, i) => x !== depDom[i])) try { History.push({ label: '🧲 mover botão — ' + limpo((b0 || item).textContent || (b0 || item).title).slice(0, 40), undo: por(ant, antDom), redo: por(dep, depDom) }); } catch (e) { /* ignora */ }
        return Promise.resolve();
      },
      origem: () => { const at = itens(c, item), nat = (NAT.get(c) || []).filter((x) => at.indexOf(x) >= 0), tinha = !!ORD[cam]; delete ORD[cam]; gravar(); if (nat.length === at.length) permutar(c, at, nat); return Promise.resolve(tinha); },
    };
    r._antes = itens(c, item); return { r, c, b: item };
  }

  /* as abas da janela Camadas têm ordem própria, gravada no mapa (294ª): o botão destacado muda essa ordem */
  (function abasCamadas(n) {
    if (!SA() || !SA().registrar) { if (n < 200) setTimeout(() => abasCamadas(n + 1), 300); return; }
    const barra = () => { const p = window.MapView && MapView._layersPanelEl, b = p && p.isConnected && p.querySelector('.camadas-abas'); return visivel(b) ? b : null; }, kAba = (b) => (b.hasAttribute('data-aba') ? 'aba:' + b.dataset.aba : null);
    SA().registrar({
      id: 'camadas-abas', nome: 'Abas da janela Camadas', semSoltar: true, conteiner: barra, itens: (c) => [...c.querySelectorAll('.camadas-aba[data-aba]')].filter(visivel), chave: kAba, chaveVizinho: kAba, aceita: (de) => de === 'camadas-abas',
      gravar: (k, antes) => { const c = barra(), L = c ? [...c.querySelectorAll('.camadas-aba[data-aba]')].map(kAba).filter((x) => x !== k) : [], id = k.slice(4); if (L.length) { if (antes && L.indexOf(antes) >= 0) MapView._camadasAbaPara(id, antes.slice(4), 'antes', c); else MapView._camadasAbaPara(id, L[L.length - 1].slice(4), 'depois', c); } setTimeout(() => { try { MapView._renderLayersPanel(); } catch (e) { /* ignora */ } }, 30); return Promise.resolve(); },
      origem: () => Promise.resolve(false),
    });
  })(0);

  /* ── nomes e lista ── */
  const NOMES = { 'map2d-drawer': 'Gaveta lateral do mapa', 'bbm-unit-wrap': 'Unidade de medida', 'map2d-wrap': 'Puxador da gaveta', 'v3d-compass-ring': 'Rosa dos ventos' };
  const tituloDe = (h) => { const n = h.querySelector('b, h1, h2, h3, h4, strong, [class*="title"], [class*="titulo"]') || h; let t = ''; n.childNodes.forEach((y) => { if (y.nodeType === 3 || (y.nodeType === 1 && !y.matches('button, small, input, select'))) t += ' ' + y.textContent; }); return limpo(t); };
  function nomeGrupo(c) {
    const reg = SA() && SA().regioes.find((r) => r.conteiner() === c); if (reg) return reg.nome;
    for (let x = c, n = 0; x && x !== document.body && x.id !== 'view' && x.id !== 'classic-shell' && n < 9; x = x.parentElement, n++) {
      if (NOMES[x.id]) return NOMES[x.id]; const a = limpo(x.getAttribute('aria-label') || (x.getAttribute('role') === 'dialog' ? x.title : '')); if (a) return a.slice(0, 60);
      const h = [...x.children].find((y) => y.matches('h1, h2, h3, h4, summary, .t, .cab, header, [class*="title"], [class*="titulo"], [class*="head"], [class*="cab"]') && visivel(y)); if (!h) continue;
      const t = tituloDe(h); if (t && t.length < 90 && /[A-Za-zÀ-ÿ]{2}/.test(t)) return t.slice(0, 60) + (h.contains(c) ? ' — botões do título' : '');
    }
    const y = c.closest('[id]'); return y ? 'Grupo ' + y.id.replace(/[-_]+/g, ' ') : 'Botões soltos da página';
  }
  function inventario() {
    const m = new Map(), regs = (SA() && SA().regioes) || [];
    document.querySelectorAll(ALVO + ', select').forEach((b) => {
      if (!visivel(b) || b.closest('.gr375, .sa347-cartao, .carimbo374')) return; let c = null, nome = '', tipo = 'grupo';
      for (const r of regs) { const x = r.conteiner(); if (x && x.contains(b) && r.itens(x).indexOf(b) >= 0) { c = x; nome = r.nome; tipo = 'bandeja'; break; } }
      if (!c) { if (b.tagName === 'SELECT') return; if (ST() && ST().ehFechar(b)) { nome = 'Fechar janela (preso no lugar)'; tipo = 'preso'; c = document; } else if (b.disabled) { const g = grupo(b); c = g.c; nome = nomeGrupo(c); } else { const el = ST() && ST().candidato(b); if (!el) { const F = window.Flutuantes362, f = F && F.REG.find((d) => { const x = document.getElementById(d.id); return x && x.contains(b); }); nome = f ? 'Coluna do canto (botões flutuantes)' : 'Controles que se seguram para funcionar (não se destacam)'; tipo = f ? 'coluna' : 'preso'; c = nome; } else { if (el !== b) return; const g = grupo(el); c = g.c; nome = nomeGrupo(c); } } }
      let q = m.get(c); if (!q) m.set(c, q = { nome, tipo, c: c.nodeType === 1 ? c : null, botoes: [] }); q.botoes.push({ nome: (limpo(b.textContent) || limpo(b.title) || limpo(b.getAttribute('aria-label')) || b.id || '?').slice(0, 48), titulo: limpo(b.title).slice(0, 120) });
    });
    const L = [...m.values()], rep = {}; L.forEach((g) => { rep[g.nome] = (rep[g.nome] || 0) + 1; }); L.forEach((g) => { if (rep[g.nome] > 1) g.nome += ' — ' + g.botoes.slice(0, 2).map((b) => b.nome.slice(0, 18)).join(', ') + (g.botoes.length > 2 ? '…' : ''); }); return L;
  }
  const st = document.createElement('style'); st.textContent = '.gr375{position:fixed;z-index:2147480500;left:50%;top:70px;transform:translateX(-50%);width:min(680px,96vw);max-height:76vh;display:flex;flex-direction:column;background:#111827;color:#e5e7eb;border:1px solid #334155;border-radius:12px;box-shadow:0 14px 40px rgba(0,0,0,.6);font:13px/1.45 system-ui,sans-serif}.gr375>.cab{display:flex;align-items:center;gap:8px;padding:8px 12px;border-bottom:1px solid #334155}.gr375>.cab b{flex:1;font-size:14px}.gr375>.cab button{background:#dc2626;color:#fff;border:0;border-radius:6px;padding:2px 9px;cursor:pointer}.gr375>.co{overflow:auto;padding:8px 12px}.gr375 .g{border:1px solid #334155;border-radius:8px;padding:6px 9px;margin:6px 0}.gr375 .g:hover{border-color:#60a5fa;background:#16213a}.gr375 .g .n{font-weight:600}.gr375 .g .n small{font-weight:400;opacity:.75}.gr375 .g .bs{display:flex;flex-wrap:wrap;gap:4px;margin-top:4px}.gr375 .g .bs span{border:1px dashed #60a5fa;border-radius:5px;padding:1px 6px;font-size:12px}.gr375 .g.preso .bs span{border:1px solid #475569;opacity:.75}.gr375-mostra{outline:3px solid #facc15!important;outline-offset:3px!important}';
  (document.head || document.documentElement).appendChild(st);
  let jan = null;
  function janela() {
    if (jan) { jan.remove(); jan = null; } const L = inventario(), tot = L.reduce((s, g) => s + g.botoes.length, 0);
    jan = document.createElement('div'); jan.className = 'gr375'; jan.setAttribute('data-sem-segurar', '');
    const cab = document.createElement('div'); cab.className = 'cab'; const t = document.createElement('b'); t.textContent = '📋 Botões e grupos desta tela — ' + tot + ' botões em ' + L.length + ' grupos'; const x = document.createElement('button'); x.type = 'button'; x.textContent = '✕'; x.title = 'Fechar (Esc)'; cab.append(t, x);
    const co = document.createElement('div'); co.className = 'co'; const p = document.createElement('div'); p.style.opacity = '.8'; p.textContent = 'Segure um botão para destacá-lo: ele anda dentro do grupo dele. As "bandejas" também trocam botões entre si. Abra outra tela ou janela e volte aqui para ver os grupos dela; passe o mouse num grupo para vê-lo na tela.'; co.appendChild(p);
    const TP = { bandeja: 'bandeja (troca botões com outras)', grupo: 'grupo próprio', coluna: 'coluna própria', preso: 'preso' };
    L.sort((a, b) => (a.tipo === 'preso') - (b.tipo === 'preso') || b.botoes.length - a.botoes.length).forEach((g) => { const d = document.createElement('div'); d.className = 'g ' + g.tipo; const n = document.createElement('div'); n.className = 'n'; n.textContent = g.nome + ' '; const s = document.createElement('small'); s.textContent = '· ' + TP[g.tipo] + ' · ' + g.botoes.length; n.appendChild(s); const bs = document.createElement('div'); bs.className = 'bs'; g.botoes.forEach((b) => { const q = document.createElement('span'); q.textContent = b.nome; q.title = b.titulo; bs.appendChild(q); }); d.append(n, bs); if (g.c) { d.onmouseenter = () => g.c.classList.add('gr375-mostra'); d.onmouseleave = () => g.c.classList.remove('gr375-mostra'); } co.appendChild(d); });
    const fechar = () => { document.removeEventListener('keydown', esc, true); document.querySelectorAll('.gr375-mostra').forEach((y) => y.classList.remove('gr375-mostra')); if (jan) jan.remove(); jan = null; }, esc = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fechar(); } };
    x.onclick = fechar; document.addEventListener('keydown', esc, true); jan.append(cab, co); document.body.appendChild(jan);
  }
  function restaurar() { ORD = {}; gravar(); }
  (window.FABRICA375 = window.FABRICA375 || []).push(['[data-pad375="grupos"]', () => !Object.keys(ORD).length]);
  window.GruposBotoes375 = { regiaoDe, grupo, itens, inventario, janela, restaurar, caminho, acharCaminho, aplicar, ordens: () => ORD };
})();
