/* ============================================================================================================================================
 * js/bandejas-375.js — [375ª rodada, lote H] BANDEJAS DO "VER EM 3D": LEVAR UM BOTÃO DESTACADO DE QUALQUER UMA PARA QUALQUER OUTRA
 * (window.Bandejas375)
 *
 * Pedido (verbatim): "Todas as bandejas (grupos de botões) devem ficar salientas. Por exemplo, no 'Ver em 3D', ao destacar um botão do cabeçalho
 * deve ser possível depositá-lo na bandeja do canto inferior direito, no botão lateral direito ('+'), ao levar o cursor do mouse até o botão
 * lateral direito, ele deve abrir, ao posicionar sobre os demais botões eles devem abrir (os botões verticais que dão acessao a outros grupos de
 * botões). Implemente algum jeito para que se poça posicionar o botão entre os botões verticais, tanto quanto, poder acessar um botão vertical
 * para se ter acesso a bandeja que ele abre. Tudo isso enquanto se arrasta o botão destacado."
 *
 * Causa: só o cabeçalho e as Ferramentas trocavam botões entre si; o rodapé aceitava apenas os próprios e as outras abas do ＋ não eram bandejas.
 *
 * Como funciona (com um botão do cabeçalho, das Ferramentas, do rodapé do 3D ou de uma destas bandejas destacado):
 *   • passar pelo ＋ (direito ou esquerdo) por 0,35 s abre o painel; ficar no MEIO de um botão vertical por 0,45 s abre a bandeja dele (ele fica
 *     amarelo); nas PONTAS do botão vertical (o quarto de cima e o de baixo) abre-se a vaga verde ENTRE os verticais;
 *   • em Objetos, Tijolos, Propriedades e no menu esquerdo o botão entra numa fileira de atalhos no alto da bandeja;
 *   • o botão muda de lugar de verdade (sai de onde estava). Fica em bandejas375 (MapConfig); Ctrl+Z desfaz; O devolve à origem de fábrica.
 * Um botão é sempre a mesma chave das Ferramentas ('ferr:…', 'alvo:…'); os do rodapé são 'slot:<id>'.
 * JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.Bandejas375) return;
  const cfg = () => (window.MapConfig && MapConfig._cache) || {}, V3 = () => window.View3D, B7 = () => window.Bandejas347, SA = () => window.SegurarArrastar347, R7 = () => window.Rodape367;
  const visivel = (el) => !!(el && el.isConnected && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden');
  const q = (s) => { const V = V3(); return V && V._container ? V._container.querySelector(s) : null; };
  const LUG = {
    objetos: { sel: '#v3d-objcat-tab-content-objetos', nome: '➕ Objetos' }, tijolos: { sel: '#v3d-tijolo-panel', nome: '➕ Tijolos' },
    propriedades: { sel: '#v3d-objcat-tab-content-propriedades', nome: '➕ Propriedades' }, esq: { sel: '#m3d-sidebar-content', nome: 'Menu lateral esquerdo' },
  };
  const est = () => { const o = cfg().bandejas375 || {}, r = {}; ['abas', 'objetos', 'tijolos', 'propriedades', 'esq', 'ferr'].forEach((k) => { r[k] = Array.isArray(o[k]) ? o[k].slice() : []; }); return r; };
  const FAMILIA = /^(cab|ferr|v3d-rodape|bdj:)/;
  const arrastando = () => { const e = SA() && SA()._estado && SA()._estado(); return e && e.fase !== 'contando' ? e : null; };
  /** a ferramenta k está fora da grade das Ferramentas (noutra bandeja ou no rodapé)? */
  function fora(k) {
    const E = est(); if (E.abas.indexOf(k) >= 0 || Object.keys(LUG).some((l) => E[l].indexOf(k) >= 0)) return true;
    if (k.indexOf('slot:') === 0) return E.ferr.indexOf(k) < 0;
    return !!R7() && R7().ordemAtual().indexOf('f3d:' + k) >= 0;
  }
  /* ── desenho de um atalho ── */
  function defSlot(id) {
    const V = V3(); if (!V) return null; const s = (V._HOTBAR_SLOTS || []).find((x) => (x.tool || 'mirar') === id);
    if (s) return { icon: V._hotbarIcone ? V._hotbarIcone(s) : s.icon, label: s.label }; try { return V._hotbarDefExtra ? V._hotbarDefExtra(id) : null; } catch (e) { return null; }
  }
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function rotuloSlot(id) { const d = defSlot(id); return d ? { html: (d.icon || '') + ' ' + esc(d.label), titulo: d.label + ' (do rodapé do Ver em 3D)' } : null; }
  function partes(k) {   /* { icone (html), nome, titulo } */
    if (k.indexOf('slot:') === 0) { const d = defSlot(k.slice(5)); return d ? { icone: d.icon || '🔧', nome: d.label, titulo: d.label } : null; }
    try { const d = window.Ferr3dNo2d375 && Ferr3dNo2d375.definir('f3d:' + k); if (d) return { icone: esc(d.icon), nome: d.label, titulo: d.title.replace(' (ferramenta do Ver em 3D)', '').replace(' — entra no Ver em 3D e abre a ferramenta', '') }; } catch (e) { /* ignora */ }
    let r = B7() && B7().rotuloDe(k);
    if (!r && k.indexOf('alvo:') === 0) { const o = q('#' + CSS.escape(k.slice(5))); if (o) r = { html: o.innerHTML, titulo: o.title }; }   /* botão do cabeçalho que ainda não entrou na grade */
    if (!r) return null; const d = document.createElement('div'); d.innerHTML = r.html; const t = d.textContent.trim().replace(/\s+/g, ' '), m = /^(\S+)\s+(.+)$/.exec(t);
    return m && !/[A-Za-zÀ-ÿ]{2}/.test(m[1]) ? { icone: esc(m[1]), nome: m[2], titulo: r.titulo || m[2] } : { icone: '🔧', nome: t, titulo: r.titulo || t };
  }
  function atalho(k, vertical) {
    const p = partes(k); if (!p) return null; const b = document.createElement('button'); b.type = 'button'; b.className = vertical ? 'bdj375-v' : 'v3d-ferr-btn bdj375-b'; b.dataset.bdj375 = k; b.title = p.titulo;
    b.innerHTML = vertical ? p.icone : p.icone + ' ' + esc(p.nome); b.addEventListener('click', (e) => { e.stopPropagation(); B7().acionar(k); }); return b;
  }
  const st = document.createElement('style');
  st.textContent = '.bdj375-v{flex:0 0 34px;width:26px;height:34px;padding:0;display:flex;align-items:center;justify-content:center;background:rgba(80,220,255,.1);border:0;border-bottom:1px solid rgba(255,255,255,.12);color:#e8ecf2;font-size:15px;cursor:pointer;overflow:hidden}.bdj375-v:hover{background:rgba(255,255,255,.14)}.bdj375-v svg{width:18px;height:18px}'
    + '.bdj375-faixa{display:none;flex-wrap:wrap;gap:6px;padding:4px;flex:none;border-radius:8px}.bdj375-faixa.tem,.bdj375-faixa.solta{display:flex}.bdj375-faixa.solta{min-height:46px;align-items:center}.bdj375-faixa.solta:not(.tem):not(:has(.sa347-destino))::after{content:"Solte o botão aqui";font:12px system-ui,sans-serif;opacity:.8;padding:0 6px;color:#e8ecf2}'
    + '.bdj375-faixa .bdj375-b{flex:0 1 auto;max-width:100%}.bdj375-b svg{width:16px;height:16px;vertical-align:-3px}.v3d-ferr-btn svg{width:16px;height:16px;vertical-align:-3px}'
    + '.v3d-objcat-toggle.sa375-pronto,.m3d-sidebar-toggle.sa375-pronto{box-shadow:0 0 0 4px rgba(250,204,21,.55),0 0 18px 6px rgba(250,204,21,.35)!important;color:#facc15!important}';
  (document.head || document.documentElement).appendChild(st);

  /* ── aplicar na tela ── */
  const chaveAba = (b) => (b.dataset.bdj375 ? b.dataset.bdj375 : b.dataset.tab ? 'aba:' + b.dataset.tab : null);
  function porChaves(c, ref, lista, criar, sel) {   /* deixa em c, a partir de ref, exatamente os atalhos da lista, na ordem */
    c.querySelectorAll(sel).forEach((b) => { if (lista.indexOf(b.dataset.bdj375 || b.dataset.slot375) < 0) b.remove(); });
    lista.forEach((k) => { let b = [...c.querySelectorAll(sel)].find((x) => (x.dataset.bdj375 || x.dataset.slot375) === k); if (!b) { b = criar(k); if (!b) return; c.appendChild(b); } });
    const tem = [...c.querySelectorAll(sel)], quer = lista.map((k) => tem.find((x) => x.dataset.bdj375 === k)).filter(Boolean); if (quer.length === tem.length && quer.some((x, i) => x !== tem[i])) quer.forEach((x) => c.appendChild(x));
  }
  function faixa(l) {
    const c = q(LUG[l].sel); if (!c) return null; let f = c.querySelector(':scope > .bdj375-faixa'); if (!f) { f = document.createElement('div'); f.className = 'bdj375-faixa'; f.dataset.bdj = l; f.setAttribute('aria-label', 'Atalhos em ' + LUG[l].nome.replace(/^➕ /, '')); }
    if (c.firstElementChild !== f) c.insertBefore(f, c.firstChild); return f;
  }
  function aplicar() {
    const V = V3(); if (!V || !V._container || !V._container.isConnected || !B7()) return; if (arrastando()) return; const E = est();
    const tb = q('#v3d-objcat-tabs');
    if (tb) {
      const at = [...tb.children], porK = new Map(at.map((b) => [chaveAba(b), b])), ord = E.abas.slice();
      at.forEach((b) => { const k = chaveAba(b); if (b.dataset.bdj375 && ord.indexOf(k) < 0) { b.remove(); porK.delete(k); } else if (!b.dataset.bdj375 && ord.indexOf(k) < 0) ord.push(k); });
      const pad = ['aba:ferramentas', 'aba:objetos', 'aba:tijolos', 'aba:propriedades']; if (!E.abas.length) ord.sort((a, b) => pad.indexOf(a) - pad.indexOf(b));
      const quer = ord.map((k) => porK.get(k) || (k.indexOf('aba:') === 0 ? null : atalho(k, true))).filter(Boolean); if (quer.some((b, i) => tb.children[i] !== b)) quer.forEach((b) => tb.appendChild(b));
    }
    Object.keys(LUG).forEach((l) => { const c = q(LUG[l].sel); if (!c || (!E[l].length && !c.querySelector(':scope > .bdj375-faixa'))) return; const f = faixa(l); porChaves(f, null, E[l], (k) => atalho(k), '[data-bdj375]'); f.classList.toggle('tem', !!E[l].length); f.classList.remove('solta'); });
    const g = B7().grade(); if (g && g.children.length) porChaves(g, null, E.ferr, (k) => { const b = atalho(k); if (b) { delete b.dataset.bdj375; b.dataset.slot375 = k; } return b; }, '[data-slot375]');
  }
  setInterval(() => { try { aplicar(); } catch (e) { /* ignora */ } }, 500);

  /* ── rodapé do 3D: 'f3d:<ferramenta>' é um botão do rodapé ── */
  (function rodape(n) {
    const V = V3(); if (!V || !V._hotbarDefExtra || !V._ativarSlotRodape || !V._rb365) { if (n < 400) setTimeout(() => rodape(n + 1), 300); return; }
    const d0 = V._hotbarDefExtra, a0 = V._ativarSlotRodape, h0 = V._hotbarBtnHtml;
    V._hotbarDefExtra = function (id) { const s = String(id); if (s.indexOf('f3d:') === 0) { const p = partes(s.slice(4)); return { id, extra: true, icon: p ? p.icone : '🔧', label: p ? p.nome : s.slice(4) }; } return d0.apply(this, arguments); };
    V._ativarSlotRodape = function (id) { const s = String(id); if (s.indexOf('f3d:') === 0) { B7().acionar(s.slice(4)); return; } return a0.apply(this, arguments); };
    V._hotbarBtnHtml = function (slot) { const h = h0.apply(this, arguments); return slot && String(slot.id).indexOf('f3d:') === 0 ? h.replace(/class="v3d-hotbar-slot active/, 'class="v3d-hotbar-slot') : h; };
  })(0);

  /* ── levar um botão de uma bandeja para outra ── */
  const cuida = (de, k, para) => /^(v3d-rodape|bdj:)/.test(de) || /^(v3d-rodape|bdj:)/.test(para) || /(^|cab:)slot:/.test(k);
  function canon(de, k) { if (de === 'cab') return k.indexOf('cab:') === 0 ? k.slice(4) : 'alvo:' + k.replace(/^id:/, ''); if (de === 'v3d-rodape') return k.indexOf('f3d:') === 0 ? k.slice(4) : 'slot:' + k; return k; }
  const CH = ['noCabecalho347', 'naFerr347', 'cabOrdem347', 'ferrOrdem347', 'bandejas375'];
  const inserir = (L, k, antes) => { const o = L.filter((x) => x !== k); let i = antes ? o.indexOf(antes) : -1; if (i < 0) i = o.length; o.splice(i, 0, k); return o; };
  const nomeK = (k) => { const p = partes(k); return p ? p.nome : k; };
  async function mudar(rotulo, fn) {
    const antes = {}, c0 = cfg(); CH.forEach((x) => { antes[x] = c0[x] == null ? null : JSON.parse(JSON.stringify(c0[x])); }); const rod0 = R7() ? R7().ordemAtual() : [];
    const S = { noCab: B7().noCab().slice(), naFerr: B7().naFerr().slice(), E: est(), rod: rod0.slice(), cfg: {} }; fn(S);
    const dep = Object.assign({}, S.cfg, { noCabecalho347: S.noCab, naFerr347: S.naFerr, bandejas375: S.E }), rod1 = S.rod;
    const por = async (o, rod) => { try { await MapConfig.set(o); } catch (e) { /* ignora */ } if (R7() && JSON.stringify(R7().ordemAtual()) !== JSON.stringify(rod)) await R7().salvar(rod, '', true); refazer(); };
    if (window.History && History.push) try { History.push({ label: '🧲 ' + rotulo, undo: () => por(antes, rod0), redo: () => por(dep, rod1) }); } catch (e) { /* ignora */ }
    await por(dep, rod1);
  }
  function refazer() { try { const b = B7(), g = b.grade(); if (g) g._assin347 = null; b.aplicarNaFerr(); b.aplicarNoCab(); aplicar(); b.ordenar(); } catch (e) { /* ignora */ } }
  function tirar(S, C) { Object.keys(S.E).forEach((l) => { S.E[l] = S.E[l].filter((x) => x !== C); }); S.noCab = S.noCab.filter((x) => x !== C); S.rod = S.rod.filter((x) => x !== 'f3d:' + C && 'slot:' + x !== C); }
  function levar(de, k, para, antes) {
    const C = canon(de, k), ehAba = C.indexOf('aba:') === 0;
    /* a ordem que está na tela agora (com as vagas já fora) */
    const bar = V3()._v3dTopbar || q('.camera-topbar'), ordCab = bar ? [...bar.children].map((b) => B7().chaveCab(b)).filter(Boolean) : [], g = B7().grade(), ordFerr = g ? [...g.children].filter((b) => b.classList.contains('v3d-ferr-btn')).map((b) => B7().chave(b)) : (cfg().ferrOrdem347 || []);
    const tb = q('#v3d-objcat-tabs'), ordAbas = tb ? [...tb.children].map(chaveAba).filter(Boolean) : [];
    return mudar((ehAba ? 'mover aba ' : 'mover botão — ') + (ehAba ? C.slice(4) : nomeK(C)), (S) => {
      tirar(S, C);
      if (de === 'cab' && k.indexOf('id:') === 0 && para !== 'cab' && S.naFerr.indexOf(k.slice(3)) < 0) S.naFerr.push(k.slice(3));   /* botão próprio do cabeçalho: sai de lá */
      if (para === 'cab') {
        let kc; if (C.indexOf('alvo:') === 0 && S.naFerr.indexOf(C.slice(5)) >= 0) { S.naFerr = S.naFerr.filter((x) => x !== C.slice(5)); kc = 'id:' + C.slice(5); } else { S.noCab.push(C); kc = 'cab:' + C; }
        S.cfg.cabOrdem347 = inserir(ordCab, kc, antes);
      } else if (para === 'ferr') { if (C.indexOf('slot:') === 0) S.E.ferr.push(C); if (ordFerr.length) S.cfg.ferrOrdem347 = inserir(ordFerr, C, antes); }
      else if (para === 'v3d-rodape') S.rod = inserir(S.rod, C.indexOf('slot:') === 0 ? C.slice(5) : 'f3d:' + C, antes);
      else if (para === 'bdj:abas') S.E.abas = inserir(ordAbas.filter((x) => x !== C), C, antes);
      else { const l = para.slice(4); S.E[l] = inserir(S.E[l], C, antes); }
    });
  }
  /** esquece o lugar escolhido: volta para onde vem de fábrica */
  function origem(C) {
    if (C.indexOf('aba:') === 0) return mudar('abas do ＋ na ordem de fábrica', (S) => { S.E.abas = S.E.abas.filter((x) => x.indexOf('aba:') !== 0); }).then(() => true);
    return mudar('botão na origem de fábrica — ' + nomeK(C), (S) => {
      tirar(S, C);
      if (C.indexOf('alvo:') === 0 && C !== 'alvo:v3d-visualizar337') { const id = C.slice(5), b = q('#' + CSS.escape(id)); if (b && b.dataset.naFerr347) S.naFerr = S.naFerr.filter((x) => x !== id); }
      if (C === 'ferr:modo-simples') S.noCab.push(C);
      if (C.indexOf('slot:') === 0) { const pad = (V3()._HOTBAR_SLOTS || []).map((x) => x.tool || 'mirar'), id = C.slice(5), i = pad.indexOf(id); let pos = S.rod.length; if (i >= 0) for (let j = i + 1; j < pad.length; j++) { const p = S.rod.indexOf(pad[j]); if (p >= 0) { pos = p; break; } } S.rod.splice(pos, 0, id); }
    }).then(() => true);
  }

  /* ── regiões ── */
  const recebe = (de) => FAMILIA.test(de);
  (function regs(n) {
    const S = SA(); if (!S || !S.registrar || !B7()) { if (n < 300) setTimeout(() => regs(n + 1), 300); return; }
    S.registrar({
      id: 'bdj:abas', nome: 'Botões verticais do ＋ (direita)', semSoltar: true, soAqui: (b) => !b.dataset.bdj375,
      conteiner: () => { const t = q('#v3d-objcat-tabs'), p = q('#v3d-objcat-panel'); return p && !p.classList.contains('hidden') && visivel(t) ? t : null; },
      itens: (c) => [...c.children].filter((b) => chaveAba(b) && visivel(b)), chave: chaveAba, chaveVizinho: chaveAba, aceita: recebe,
      vaga375: (G) => (G.b.classList.contains('v3d-objcat-tab') ? { w: G.W, h: G.H } : { w: 26, h: 34 }),
      /* meio do botão vertical = abrir a bandeja dele; pontas = vaga entre os verticais */
      naoAqui: (x, y, G) => { if (G.r.soAqui && G.r.soAqui(G.b)) return false; const el = document.elementFromPoint(x, y); if (el && el.closest('.sa347-destino')) return false; const t = el && el.closest('.v3d-objcat-tab'); return !!t && noMeio(t, y); },
      gravar: (k, antes, de) => levar(de, k, 'bdj:abas', antes), origem,
    });
    Object.keys(LUG).forEach((l) => S.registrar({
      id: 'bdj:' + l, nome: 'Atalhos em ' + LUG[l].nome, semSoltar: true, conteiner: () => { const f = q(LUG[l].sel + ' > .bdj375-faixa'); return visivel(f) ? f : null; },
      itens: (c) => [...c.querySelectorAll('[data-bdj375]')], chave: (b) => b.dataset.bdj375, chaveVizinho: (x) => x.dataset.bdj375 || null, aceita: recebe, gravar: (k, antes, de) => levar(de, k, 'bdj:' + l, antes), origem,
    }));
  })(0);

  /* ── abrir painéis e bandejas com o cartão por cima ── */
  const noMeio = (t, y) => { const r = t.getBoundingClientRect(), f = (y - r.top) / r.height; return f > 0.25 && f < 0.75; };
  let alvo = null, tm = 0;
  function largar() { clearTimeout(tm); tm = 0; if (alvo) alvo.classList.remove('sa375-abrir'); alvo = null; }
  function faixasSoltas() { Object.keys(LUG).forEach((l) => { const c = q(LUG[l].sel); if (visivel(c)) faixa(l).classList.add('solta'); }); }
  function sobre(x, y, G) {
    if (!G || !FAMILIA.test(G.r.id) || (G.r.soAqui && G.r.soAqui(G.b)) || G.b.tagName === 'SELECT') return; faixasSoltas();
    const pD = q('#v3d-objcat-panel'), tD = q('#v3d-objcat-toggle'), tE = q('#m3d-sidebar-toggle'), pE = q('#m3d-sidebar-panel'), fechD = pD && !pD.classList.contains('open'), fechE = pE && !pE.classList.contains('open') && !visivel(q('#m3d-sidebar-tabs'));
    if (tD) tD.classList.toggle('sa375-pronto', !!fechD); if (tE) tE.classList.toggle('sa375-pronto', !!fechE);
    const el = document.elementFromPoint(x, y); let a = null, fn = null, ms = 450;
    if (el && fechD && el.closest('#v3d-objcat-toggle')) { a = tD; ms = 350; fn = () => V3()._toggleObjectCatalogPanel(); }
    else if (el && fechE && el.closest('#m3d-sidebar-toggle')) { a = tE; ms = 350; fn = () => tE.click(); }
    else if (el) { const t = el.closest('.v3d-objcat-tab, .m3d-sidebar-tab'); if (t && !t.classList.contains('active') && (t.classList.contains('m3d-sidebar-tab') || noMeio(t, y))) { a = t; fn = () => (t.dataset.tab ? V3()._setV3dRightTab(t.dataset.tab) : t.click()); } }
    if (a === alvo) return; largar(); if (!a) return; alvo = a; a.classList.add('sa375-abrir');
    tm = setTimeout(() => { largar(); if (!arrastando()) return; try { fn(); } catch (e) { /* ignora */ } [30, 260].forEach((t) => setTimeout(() => { if (arrastando()) { faixasSoltas(); SA().salientar(); } }, t)); }, ms);
  }
  function fim() { largar(); document.querySelectorAll('.sa375-pronto').forEach((x) => x.classList.remove('sa375-pronto')); setTimeout(() => { try { document.querySelectorAll('.bdj375-faixa.solta').forEach((f) => f.classList.remove('solta')); aplicar(); } catch (e) { /* ignora */ } }, 260); }

  window.Bandejas375 = { cuida, levar, origem, fora, rotuloSlot, sobre, fim, aplicar, est };
})();
