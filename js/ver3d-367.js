/* js/ver3d-367.js — [367ª rodada, lote 6] VER EM 3D: ESCAVAR COM CHÃO DE GRAMA, RODAPÉ COM FLIPAGEM E JANELA DE TROCA DOS BOTÕES (window.Ver3D367)
 *
 * Pedidos (verbatim, 367ª):
 *  1) "Ao usar a ferramenta 'Escavar' [...] ao escavar um bloco de terra, não ficou o vão do bloco escavado. Nesse teste, estava 'Grama' (no
 *     campo 'Chão do mundo' [...]). Acredito que foi por causa da atualização de estado, pois trocando para 'O do \"Tipo de chão\" acima' e
 *     voltando para 'Grama' [...], apareceu os vãos de blocos retirados."
 *     Causa: com o chão do mundo SÓLIDO (grama/terra/rocha/areia) o chão grava profundidade e esconde o que está embaixo — a exceção (deixar
 *     o oclusor do subsolo fazer esse papel quando há coluna aberta) só era decidida ao MONTAR a cena. Escavando o 1º bloco depois, o subsolo
 *     era refeito mas o chão continuava gravando profundidade por cima do buraco. Agora, sempre que o subsolo é refeito, o chão é reavaliado
 *     na hora (e os tufos de grama deixam de nascer dentro das colunas abertas).
 *  2) "Nos botões do rodapé, a sistemática do clicar e manter por algum tempo até destacar o botão está fazendo com que o botão seja destacado,
 *     porém a grupo fique sem a sistemática de flipagem e reposicionamento. O botão não deve ficar solto em qualquer lugar."
 *     O rodapé do Ver em 3D vira uma REGIÃO do SegurarArrastar347 (como o cabeçalho e as Ferramentas): segurando, o botão vira cartão, as
 *     vagas de acomodação aparecem (também nas pontas), os vizinhos flipam e, soltando, a ordem é gravada. Fora do rodapé ele volta (nunca
 *     fica solto na tela). Enquanto o cartão está no ar, o rodapé não é refeito (a refeita guardada é feita ao soltar).
 *  3) "Deve ter um outro jeito de acessar a janela para mudar os botões do rodapé de lugar, além do botão de troca mais à direita. Algum outro
 *     jeito que não precise ter um botão auxiliar para isso." — além do ⇄ (que pode ser escondido): botão direito num botão do rodapé,
 *     duplo clique no fundo do rodapé (entre/ao lado dos botões) ou clique com o botão do meio num botão.
 *  4) "Na janela em que é possível trocar os botões de rodapé, ela não deve fechar automaticamente, deve fechar apenas quando clicar no botão
 *     de fechar. Na própria janela, deve ser possível trocar diversos botões. Clica-se em uma posição e clica-se no botão que se deseja colocar
 *     ali. [...] Deve ser possível adicionar um botão, excluir, reposicionar, trocar."
 *     Janela "🎒 Botões do rodapé" (fica aberta até o ✕): faixa de POSIÇÕES (as do rodapé + "➕ nova"), clique numa posição e depois no botão
 *     do catálogo que vai nela (se ele já está no rodapé, os dois trocam de lugar); ◀ ▶ reposicionam, 🗑 exclui a posição, ➕ abre uma posição
 *     nova antes/depois, arrastar as posições reordena (FLIP); cada mudança vale na hora, entra no Ctrl+Z e aparece no registro da janela.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  if (window.Ver3D367) return;
  const V3 = () => window.View3D;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = (m, t) => { try { Utils.toast(m, { type: t || 'info', duration: 3000 }); } catch (e) { /* ignora */ } };
  const visivel = (el) => !!(el && el.isConnected && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden');
  const LS_TROCA = 'rodapeTroca367';

  /* ═════════ 1) escavar com o chão do mundo sólido ═════════ */
  function abertoNoTopo(md) { const c = md && md.subsolo && md.subsolo.celulas; return Array.isArray(c) && c.some((k) => String(k).split(',')[1] === '-1'); }
  function ajustarChao(eng, md) {
    const f = eng && eng._floorMesh; if (!f || !f.material) return;
    const quer = !!eng._chaoSolido && !abertoNoTopo(md || eng.mapData);
    if (f.material.depthWrite !== quer) { f.material.depthWrite = quer; f.material.needsUpdate = true; }
    eng._tufosCel = null; eng._tufosAssin365 = null;   /* os tufos são refeitos (sem nascer nas colunas abertas) */
  }
  (function ganchoSubsolo(n) {
    const E = window.Engine3D; if (!E || !E.prototype || !E.prototype.rebuildSubsolo) { if (n < 200) setTimeout(() => ganchoSubsolo(n + 1), 300); return; }
    if (E.prototype._chao367) return; E.prototype._chao367 = true;
    const r0 = E.prototype.rebuildSubsolo;
    E.prototype.rebuildSubsolo = function (md) { const r = r0.apply(this, arguments); try { ajustarChao(this, md || this.mapData); } catch (e) { /* ignora */ } return r; };
    const b0 = E.prototype._tufosBloqueios365;
    if (b0) E.prototype._tufosBloqueios365 = function () {
      const out = b0.apply(this, arguments) || [];
      try { const md = this.mapData, S = window.Subsolo; const c = md && md.subsolo && md.subsolo.celulas; if (S && Array.isArray(c)) { const t = S.tam(md); c.forEach((k) => { const p = String(k).split(','); if (p[1] !== '-1') return; const cx = (+p[0] + 0.5) * t, cz = (+p[2] + 0.5) * t, h = t / 2; out.push({ cx, cz, hx: h + 0.05, hz: h + 0.05, c: 1, s: 0, x0: cx - h - 0.1, x1: cx + h + 0.1, z0: cz - h - 0.1, z1: cz + h + 0.1 }); }); } } catch (e) { /* ignora */ }
      return out;
    };
  })(0);

  /* ═════════ rodapé: estado (ordem) e catálogo ═════════ */
  const barra = () => { const V = V3(); return V && V._container ? V._container.querySelector('#v3d-hotbar') : null; };
  const slots = () => { const b = barra(); return b ? [...b.querySelectorAll('.v3d-hotbar-slot')].filter((x) => x.dataset.blid && !x.classList.contains('hb363-troca')) : []; };
  const ordemAtual = () => slots().map((b) => b.dataset.blid);
  function recursos() {
    const V = V3(), out = [];
    try { (V._HOTBAR_SLOTS || []).forEach((sl) => out.push({ id: sl.tool || 'mirar', label: sl.label, icon: V._hotbarIcone ? V._hotbarIcone(sl) : sl.icon, grupo: 'Ferramentas' })); } catch (e) { /* ignora */ }
    try { if (V._hotbarLayoutBase) V._hotbarLayoutBase().defs().forEach((d) => { if (!out.some((x) => x.id === d.id)) out.push({ id: d.id, label: d.label, icon: d.icon, grupo: 'Ferramentas' }); }); } catch (e) { /* ignora */ }
    try { const BN = window.BlocosNatureza346; if (BN && BN.MATS) { out.push({ id: 'escavar365', label: 'Tirar bloco (⛏️ Escavar)', icon: '⛏️', grupo: 'Blocos de construção' }); (BN.ORDEM || Object.keys(BN.MATS)).forEach((k) => { const M = BN.MATS[k]; if (M) out.push({ id: 'bloco:' + k, label: M.nome, icon: (window.RodapeBlocos365 && RodapeBlocos365.icone(k)) || M.ic, grupo: 'Blocos de construção' }); }); } } catch (e) { /* ignora */ }
    try { (typeof Icons !== 'undefined' ? Icons.mapObjectCatalog() : []).forEach((o) => out.push({ id: 'obj:' + o.key, label: o.label, icon: o.svg, grupo: 'Objetos do catálogo' })); } catch (e) { /* ignora */ }
    return out;
  }
  const LS_LOG374 = 'rodapeLog374';
  function lerLog374() { try { return JSON.parse(localStorage.getItem(LS_LOG374) || '[]') || []; } catch (e) { return []; } }
  function logRodape374(t) { const h = lerLog374(); h.unshift(new Date().toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'medium' }) + '  ' + t); try { localStorage.setItem(LS_LOG374, JSON.stringify(h.slice(0, 40))); } catch (e) { /* ignora */ } }
  async function salvar(nova, rotulo, semHist) {
    const V = V3(); if (!V) return;
    const antes = ordemAtual(), padroes = (V._HOTBAR_SLOTS || []).map((s) => s.tool || 'mirar');
    const est = (o) => ({ ordem: o, ocultos: padroes.filter((id) => o.indexOf(id) < 0), extras: o.filter((id) => /^(obj:|bloco:|f3d:|escavar365$)/.test(String(id))) });
    const aplicar = async (o) => { try { await DB.setSetting('botoesLayout_view3dRodape', est(o)); } catch (e) { /* ignora */ } if (V._hotbarLayout) V._hotbarLayout._carregado = false; try { V._renderHotbar(); } catch (e) { /* ignora */ } setTimeout(() => { if (J) J.pintar(); }, 80); };
    await aplicar(nova);
    if (rotulo && /^mover botão do rodapé/.test(rotulo) && JSON.stringify(antes) !== JSON.stringify(nova)) { logRodape374('↔ botão do rodapé reposicionado arrastando no próprio rodapé'); try { if (J && J.pintarLog) J.pintarLog(); } catch (e) { /* ignora */ } }
    if (!semHist && window.History && History.push && JSON.stringify(antes) !== JSON.stringify(nova)) { try { History.push({ label: '🎒 ' + (rotulo || 'botões do rodapé do 3D'), undo: () => { logRodape374('↶ desfeito: ' + (rotulo || 'mudança no rodapé')); return aplicar(antes); }, redo: () => { logRodape374('↷ refeito: ' + (rotulo || 'mudança no rodapé')); return aplicar(nova); } }); } catch (e) { /* ignora */ } }
  }

  /* ═════════ 2) rodapé como região do segurar-e-arrastar ═════════ */
  (function regiao(n) {
    const S = window.SegurarArrastar347; if (!S || !S.registrar) { if (n < 200) setTimeout(() => regiao(n + 1), 300); return; }
    S.registrar({
      id: 'v3d-rodape', nome: 'Rodapé do Ver em 3D', semSoltar: true,
      conteiner: () => { const b = barra(); return visivel(b) ? b : null; },
      itens: (c) => [...c.children].filter((b) => b.classList.contains('v3d-hotbar-slot') && b.dataset.blid && !b.classList.contains('hb363-troca') && visivel(b)),
      arrastavel: (b) => b.classList.contains('v3d-hotbar-slot') && !b.classList.contains('hb363-troca'),
      chave: (b) => b.dataset.blid,
      chaveVizinho: (x) => (x.dataset && x.dataset.blid && !x.classList.contains('hb363-troca') ? x.dataset.blid : null),
      aceita: (de) => /^(v3d-rodape|cab|ferr|bdj:)/.test(de),   /* [375ª H] recebe os das outras bandejas */
      gravar: (k, antes, de) => { if (de && de !== 'v3d-rodape' && window.Bandejas375) return Bandejas375.levar(de, k, 'v3d-rodape', antes); const o = ordemAtual().filter((x) => x !== k); let i = antes ? o.indexOf(antes) : -1; if (i < 0) i = o.length; o.splice(i, 0, k); return salvar(o, 'mover botão do rodapé do 3D'); },
      /* [374ª D] tecla O / área "Origem de fábrica": botão de fábrica volta ao lugar de fábrica (antes do próximo de fábrica que está no rodapé);
         botão acrescentado (objeto/bloco) sai do rodapé */
      origem: (k) => { const V = V3(), pad = ((V && V._HOTBAR_SLOTS) || []).map((x) => x.tool || 'mirar'), o = ordemAtual().filter((x) => x !== k), i = pad.indexOf(k);
        if (i >= 0) { let pos = o.length; for (let j = i + 1; j < pad.length; j++) { const q = o.indexOf(pad[j]); if (q >= 0) { pos = q; break; } } o.splice(pos, 0, k); }
        if (/^f3d:/.test(k)) { return Bandejas375.origem(k.slice(4)); }
        return salvar(o, 'botão do rodapé na origem de fábrica'); },
    });
  })(0);
  window.Rodape367 = { ordemAtual, salvar };   /* [375ª H] js/bandejas-375.js */
  /* enquanto o cartão está no ar, o rodapé não é refeito (o botão original e a vaga sumiriam) */
  (function prender(n) {
    const V = V3(); if (!V || !V._renderHotbar) { if (n < 400) setTimeout(() => prender(n + 1), 300); return; }
    if (V._renderHotbar._rj367) return; const r0 = V._renderHotbar;
    const f = function () {
      const S = window.SegurarArrastar347, e = S && S._estado && S._estado();
      if (e && e.regiao === 'v3d-rodape' && e.fase !== 'contando') { f._pend = true; if (!f._iv) f._iv = setInterval(() => { const e2 = S._estado(); if (e2 && e2.regiao === 'v3d-rodape') return; clearInterval(f._iv); f._iv = 0; if (f._pend) { f._pend = false; try { V._renderHotbar(); } catch (er) { /* ignora */ } } }, 120); return undefined; }
      const r = r0.apply(this, arguments); try { troca(); } catch (er) { /* ignora */ } return r;
    };
    f._rj367 = true; f._hb365 = r0._hb365; V._renderHotbar = f;
  })(0);
  /* o ⇄ pode ficar escondido (há outros jeitos de abrir a janela) */
  /* [374ª C] "O botão de trocar os botões de rodapé (⇄) não deve ficar aparecendo por padrão" — agora só aparece se ligado (Configurações 3D ›
     🎛️ Rodapé do "Ver em 3D" › "Mostrar o botão ⇄", ou na própria janela). A janela continua abrindo pelo botão direito num botão do rodapé,
     duplo clique no fundo do rodapé, botão do meio e pelo botão "🎒 Botões do rodapé…" das Configurações 3D. */
  const mostrarTroca = () => { try { return localStorage.getItem(LS_TROCA) === '1'; } catch (e) { return false; } };
  function troca() { const b = barra(); if (!b) return; b.classList.toggle('rj367-sem-troca', !mostrarTroca()); }
  setInterval(troca, 1000);

  /* ═════════ 3) outros jeitos de abrir a janela ═════════ */
  document.addEventListener('dblclick', (e) => { const b = barra(); if (!b || !e.target || (e.target !== b && !(e.target.closest && e.target.closest('#v3d-hotbar') && !e.target.closest('.v3d-hotbar-slot')))) return; e.preventDefault(); e.stopPropagation(); abrir(null); }, true);
  document.addEventListener('auxclick', (e) => { if (e.button !== 1) return; const s = e.target.closest && e.target.closest('#v3d-hotbar .v3d-hotbar-slot'); if (!s || s.classList.contains('hb363-troca')) return; e.preventDefault(); e.stopPropagation(); abrir(s); }, true);
  document.addEventListener('mousedown', (e) => { if (e.button === 1 && e.target.closest && e.target.closest('#v3d-hotbar')) e.preventDefault(); }, true);   /* sem a rolagem automática do botão do meio */

  /* ═════════ 4) a janela ═════════ */
  const st = document.createElement('style');
  st.textContent = '#v3d-hotbar.rj367-sem-troca .hb363-troca{display:none!important}'
    + '.rj367{position:fixed;z-index:10120;width:min(640px,96vw);max-height:min(74vh,640px);display:flex;flex-direction:column;background:var(--surface,#151a22);color:var(--text,#e5e7eb);border:1px solid var(--border,#334155);border-radius:10px;box-shadow:0 12px 32px rgba(0,0,0,.5);font:13px system-ui,sans-serif}'
    + '.rj367 .cab{display:flex;align-items:center;gap:8px;padding:7px 10px;border-bottom:1px solid var(--border,#334155);cursor:move;user-select:none}.rj367 .cab b{flex:1}'
    + '.rj367 .cab .x{background:#dc2626;color:#fff;border:0;border-radius:6px;padding:2px 9px;cursor:pointer;flex:none}'
    + '.rj367 .corpo{padding:8px 10px;overflow:auto;display:flex;flex-direction:column;gap:7px}'
    + '.rj367 .pos{display:flex;flex-wrap:wrap;gap:5px;padding:6px;border-radius:8px;background:rgba(0,0,0,.22);user-select:none;-webkit-user-select:none}.rj367 .pc{user-select:none;-webkit-user-select:none}body.rj374-arrastando{user-select:none!important;-webkit-user-select:none!important}'
    + '.rj367 .pc{position:relative;display:inline-flex;flex-direction:column;align-items:center;justify-content:center;min-width:46px;height:50px;padding:2px 5px;border-radius:8px;border:1px solid var(--border,#334155);background:#1e2533;cursor:pointer;font-size:10px;touch-action:none}'
    + '.rj367 .pc .ic{font-size:18px;line-height:20px;max-height:22px;overflow:hidden}.rj367 .pc .ic svg{width:20px;height:20px}.rj367 .pc .n{position:absolute;left:3px;top:1px;font-size:9px;opacity:.6}'
    + '.rj367 .pc .r{max-width:64px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;opacity:.85}'
    + '.rj367 .pc.sel{border-color:#22d3ee;box-shadow:0 0 0 2px rgba(34,211,238,.6);background:#173040}.rj367 .pc.nova{border-style:dashed;opacity:.85}.rj367 .pc.arr{opacity:.55}'
    + '.rj367 .pc.feito{animation:rj367ok .7s ease}@keyframes rj367ok{0%{background:#1f6f3f}100%{background:#1e2533}}'
    + '.rj367 .acoes{display:flex;flex-wrap:wrap;gap:5px;align-items:center}.rj367 .acoes .dica{flex:1 1 100%;font-size:12px;opacity:.85}'
    + '.rj367 .gr{display:flex;flex-wrap:wrap;gap:4px}.rj367 .gr button{display:inline-flex;align-items:center;gap:4px;border:1px solid var(--border,#334155);background:#111827;color:inherit;border-radius:6px;padding:3px 7px;cursor:pointer;font-size:12px}'
    + '.rj367 .gr button .ic svg{width:16px;height:16px}.rj367 .gr button.no{border-color:#2f855a;background:#13261c}.rj367 .gr button:hover{border-color:#22d3ee}'
    + '.rj367 .log{font:11px ui-monospace,monospace;max-height:64px;overflow:auto;opacity:.85;background:rgba(0,0,0,.25);border-radius:6px;padding:3px 6px}'
    + '.rj367 h5{margin:2px 0 0;font-size:11.5px;font-weight:600;opacity:.7}';
  (document.head || document.documentElement).appendChild(st);

  let J = null;
  function abrir(slot) {
    const V = V3(); if (!V || !barra()) { toast('Abra o Ver em 3D para editar o rodapé.', 'warn'); return; }
    document.querySelectorAll('.hb363-mochila').forEach((x) => x.remove()); document.querySelectorAll('.hb363-alvo').forEach((x) => x.classList.remove('hb363-alvo'));
    const ids0 = ordemAtual(); let sel = slot && slot.dataset ? { i: Math.max(0, ids0.indexOf(slot.dataset.blid)) } : null;
    if (J && J.el.isConnected) { if (sel) { J.sel = sel; J.pintar(); } return J; }
    const el = document.createElement('div'); el.className = 'rj367'; el.setAttribute('role', 'dialog');
    el.innerHTML = '<div class="cab"><b>🎒 Botões do rodapé do Ver em 3D</b><button type="button" class="x" data-x title="Fechar">✕</button></div>'
      + '<div class="corpo"><div style="font-size:12px;opacity:.85">Clique numa <b>posição</b> e depois no <b>botão</b> que vai nela (pode trocar vários seguidos; a janela só fecha no ✕). Arraste as posições para reordenar.</div>'
      + '<h5>Posições do rodapé</h5><div class="pos" data-pos></div><div class="acoes" data-acoes></div>'
      + '<input type="search" placeholder="Buscar botão…" data-q style="width:100%;padding:4px 8px;border-radius:6px;border:1px solid #334155;background:#111827;color:#e2e8f0">'
      + '<h5>Ferramentas</h5><div class="gr" data-gr="Ferramentas"></div><h5>Blocos de construção</h5><div class="gr" data-gr="Blocos de construção"></div>'
      /* [374ª C] "Na seção 'Objetos do catálogo', não aparece todos os objetos. Deve ter um campo de busca e algum jeito de ordenar a lista." — eram
         só os 80 primeiros; agora todos (em páginas de 200, para a janela abrir leve), com busca própria e ordem (A→Z, Z→A, categoria, os do rodapé primeiro) */
      + '<h5 style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">Objetos do catálogo <span data-nobj style="font-weight:400;opacity:.75"></span></h5>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center"><input type="search" placeholder="Buscar objeto…" data-qobj style="flex:1 1 160px;padding:3px 8px;border-radius:6px;border:1px solid #334155;background:#111827;color:#e2e8f0">'
      + '<select data-ord title="Ordem da lista"><option value="az">A → Z</option><option value="za">Z → A</option><option value="cat">Por categoria</option><option value="rod">Os que estão no rodapé primeiro</option></select></div>'
      + '<div class="gr" data-gr="Objetos do catálogo" style="max-height:220px;overflow:auto;content-visibility:auto"></div><button type="button" class="btn sm secondary" data-mais style="align-self:flex-start">Mostrar mais</button>'
      + '<label style="font-size:12px;display:flex;gap:6px;align-items:center"><input type="checkbox" data-troca' + (mostrarTroca() ? ' checked' : '') + '> Mostrar o botão ⇄ no fim do rodapé (sem ele: botão direito num botão do rodapé, duplo clique no fundo do rodapé ou botão do meio)</label>'
      + '<h5>O que foi feito</h5><div class="log" data-log></div></div>';
    document.body.appendChild(el);
    const b = barra().getBoundingClientRect(); el.style.left = Math.max(6, Math.min(innerWidth - el.offsetWidth - 6, b.left + b.width / 2 - el.offsetWidth / 2)) + 'px'; el.style.top = Math.max(6, b.top - el.offsetHeight - 10) + 'px';
    ['pointerdown', 'mousedown', 'keydown', 'keyup', 'wheel', 'dblclick', 'contextmenu', 'auxclick'].forEach((t) => el.addEventListener(t, (e) => e.stopPropagation()));
    el.addEventListener('click', (e) => e.stopPropagation());
    const cab = el.querySelector('.cab'); let mv = null;
    cab.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; const r = el.getBoundingClientRect(); mv = { dx: e.clientX - r.left, dy: e.clientY - r.top }; try { cab.setPointerCapture(e.pointerId); } catch (er) { /* ignora */ } });
    cab.addEventListener('pointermove', (e) => { if (!mv) return; el.style.left = Math.max(0, Math.min(innerWidth - 80, e.clientX - mv.dx)) + 'px'; el.style.top = Math.max(0, Math.min(innerHeight - 40, e.clientY - mv.dy)) + 'px'; });
    cab.addEventListener('pointerup', () => { mv = null; });
    const L = { el, sel, log: [], q: '' };
    const nomeDe = (id) => { const r = recursos().find((x) => x.id === id); return r ? r.label : id; };
    const icDe = (r) => (String(r && r.icon || '').trim().charAt(0) === '<' ? r.icon : esc((r && r.icon) || '•'));
    /* [374ª C] "Na seção 'O que foi feito', nada aparece" — só mostrava o que fosse feito NESTA janela, depois de aberta. Agora é o registro de
       TODAS as mudanças do rodapé (feitas aqui, segurando-e-arrastando no próprio rodapé, desfazer/refazer), guardado entre as sessões (últimas 40). */
    const registrar = (t) => { logRodape374(t); pintarLog(); };
    const pintarLog = () => { const lg = el.querySelector('[data-log]'); const h = lerLog374(); lg.innerHTML = h.length ? h.map(esc).join('<br>') : 'Nada mudou no rodapé ainda. Aqui aparecem as trocas, inclusões, exclusões e mudanças de ordem dos botões (feitas nesta janela ou arrastando no próprio rodapé).'; };
    L.pintarLog = pintarLog; pintarLog();
    L.pintar = () => {
      if (!el.isConnected) return; const ids = ordemAtual(), R = recursos(), porId = new Map(R.map((r) => [r.id, r]));
      if (L.sel && !L.sel.nova && L.sel.i >= ids.length) L.sel = ids.length ? { i: ids.length - 1 } : null;
      const pos = el.querySelector('[data-pos]'); const mexendo = pos._arr;
      if (!mexendo) {
        pos.innerHTML = ids.map((id, i) => { const r = porId.get(id) || { label: id, icon: '•' }; return '<span class="pc' + (L.sel && !L.sel.nova && L.sel.i === i ? ' sel' : '') + (L.feito === i ? ' feito' : '') + '" data-i="' + i + '" data-id="' + esc(id) + '" title="Posição ' + (i + 1) + ': ' + esc(r.label) + '"><span class="n">' + (i + 1) + '</span><span class="ic">' + icDe(r) + '</span><span class="r">' + esc(r.label) + '</span></span>'; }).join('')
          + '<span class="pc nova' + (L.sel && L.sel.nova ? ' sel' : '') + '" data-nova="' + (L.sel && L.sel.nova ? L.sel.i : ids.length) + '" title="Nova posição' + (L.sel && L.sel.nova ? ' (posição ' + (L.sel.i + 1) + ')' : ' no fim') + ': clique e depois no botão que vai nela"><span class="ic">➕</span><span class="r">' + (L.sel && L.sel.nova ? 'nova (' + (L.sel.i + 1) + ')' : 'nova') + '</span></span>';
        L.feito = null;
      }
      const ac = el.querySelector('[data-acoes]'), s = L.sel;
      ac.innerHTML = '<span class="dica">' + (!s ? '1️⃣ Clique numa posição (ou em ➕ nova).' : s.nova ? '2️⃣ Nova posição ' + (s.i + 1) + ': clique no botão que vai nela.' : '2️⃣ Posição ' + (s.i + 1) + ' (' + esc(nomeDe(ids[s.i])) + '): clique no botão que vai nela (se ele já está no rodapé, os dois trocam de lugar).') + '</span>'
        + '<button type="button" class="btn sm secondary" data-a="esq"' + (!s || s.nova || s.i === 0 ? ' disabled' : '') + ' title="Leva o botão uma posição para a esquerda">◀ Mover</button>'
        + '<button type="button" class="btn sm secondary" data-a="dir"' + (!s || s.nova || s.i >= ids.length - 1 ? ' disabled' : '') + ' title="Leva o botão uma posição para a direita">Mover ▶</button>'
        + '<button type="button" class="btn sm secondary" data-a="antes"' + (!s || s.nova ? ' disabled' : '') + ' title="Abre uma posição nova antes desta">➕ antes</button>'
        + '<button type="button" class="btn sm secondary" data-a="depois"' + (!s || s.nova ? ' disabled' : '') + ' title="Abre uma posição nova depois desta">➕ depois</button>'
        + '<button type="button" class="btn sm secondary" data-a="del"' + (!s || s.nova || ids.length <= 1 ? ' disabled' : '') + ' title="Tira este botão do rodapé (volta pelo catálogo abaixo)">🗑 Excluir</button>'
        + '<button type="button" class="btn sm secondary" data-a="padrao" title="Volta o rodapé ao arranjo de fábrica">↺ Padrão</button>';
      const q = L.q;
      requestAnimationFrame(() => { const r = el.getBoundingClientRect(); if (r.bottom > innerHeight - 4) el.style.top = Math.max(4, innerHeight - r.height - 4) + 'px'; });   /* sempre inteira na tela */
      const qo = L.qobj || q, ordO = L.ord || 'az', limO = L.limO || 200;
      let objs = R.filter((r) => r.grupo === 'Objetos do catálogo' && (!qo || (r.label || '').toLowerCase().indexOf(qo) >= 0 || String(r.id).toLowerCase().indexOf(qo) >= 0));
      const cmp = (a1, b1) => String(a1.label || '').localeCompare(String(b1.label || ''), 'pt-BR');
      if (ordO === 'za') objs.sort((a1, b1) => -cmp(a1, b1)); else if (ordO === 'cat') objs.sort((a1, b1) => String(a1.cat || '').localeCompare(String(b1.cat || ''), 'pt-BR') || cmp(a1, b1)); else if (ordO === 'rod') objs.sort((a1, b1) => ((ids.indexOf(a1.id) >= 0 ? 0 : 1) - (ids.indexOf(b1.id) >= 0 ? 0 : 1)) || cmp(a1, b1)); else objs.sort(cmp);
      const nobj = el.querySelector('[data-nobj]'); if (nobj) nobj.textContent = '(' + Math.min(limO, objs.length).toLocaleString('pt-BR') + ' de ' + objs.length.toLocaleString('pt-BR') + ')';
      const bm = el.querySelector('[data-mais]'); if (bm) { bm.style.display = objs.length > limO ? '' : 'none'; bm.textContent = 'Mostrar mais ' + Math.min(200, objs.length - limO) + ' (faltam ' + Math.max(0, objs.length - limO).toLocaleString('pt-BR') + ')'; }
      L._objs = objs.slice(0, limO);
      el.querySelectorAll('[data-gr]').forEach((g) => { g.innerHTML = (g.dataset.gr === 'Objetos do catálogo' ? L._objs : R.filter((r) => r.grupo === g.dataset.gr && (!q || (r.label || '').toLowerCase().indexOf(q) >= 0)).slice(0, 400)).map((r) => { const k = ids.indexOf(r.id); return '<button type="button" data-r="' + esc(r.id) + '" class="' + (k >= 0 ? 'no' : '') + '" title="' + esc(r.label) + (k >= 0 ? ' — já no rodapé (posição ' + (k + 1) + ')' : '') + '"><span class="ic">' + icDe(r) + '</span>' + esc(r.label) + (k >= 0 ? ' <small style="opacity:.7">(' + (k + 1) + ')</small>' : '') + '</button>'; }).join('') || '<small style="opacity:.6">—</small>'; });
    };
    el.querySelector('[data-q]').addEventListener('input', (e) => { L.q = String(e.target.value || '').toLowerCase(); L.pintar(); });
    el.querySelector('[data-qobj]').addEventListener('input', (e) => { L.qobj = String(e.target.value || '').toLowerCase(); L.limO = 200; L.pintar(); });
    el.querySelector('[data-ord]').addEventListener('change', (e) => { L.ord = e.target.value; L.pintar(); });
    el.querySelector('[data-mais]').addEventListener('click', (e) => { e.preventDefault(); L.limO = (L.limO || 200) + 200; L.pintar(); });
    el.querySelector('[data-troca]').addEventListener('change', (e) => { try { localStorage.setItem(LS_TROCA, e.target.checked ? '1' : '0'); } catch (er) { /* ignora */ } troca(); });
    el.querySelector('[data-x]').addEventListener('click', () => { el.remove(); J = null; });
    el.addEventListener('click', async (e) => {
      const ids = ordemAtual();
      const pc = e.target.closest('.pc'); if (pc && !el.querySelector('[data-pos]')._moveu) { L.sel = pc.dataset.nova != null ? { nova: true, i: +pc.dataset.nova } : { i: +pc.dataset.i }; L.pintar(); return; }
      const a = e.target.closest('[data-a]'); if (a && !a.disabled) {
        const s = L.sel, o = ids.slice();
        if (a.dataset.a === 'esq' || a.dataset.a === 'dir') { const j = s.i + (a.dataset.a === 'esq' ? -1 : 1); const t = o[s.i]; o[s.i] = o[j]; o[j] = t; registrar('↔ ' + nomeDe(t) + ': posição ' + (s.i + 1) + ' → ' + (j + 1)); L.sel = { i: j }; L.feito = j; await salvar(o, 'reposicionar botão do rodapé'); }
        else if (a.dataset.a === 'antes' || a.dataset.a === 'depois') { L.sel = { nova: true, i: s.i + (a.dataset.a === 'depois' ? 1 : 0) }; L.pintar(); }
        else if (a.dataset.a === 'del') { const t = o.splice(s.i, 1)[0]; registrar('🗑 ' + nomeDe(t) + ' saiu do rodapé (posição ' + (s.i + 1) + ')'); L.sel = o.length ? { i: Math.min(s.i, o.length - 1) } : null; await salvar(o, 'excluir botão do rodapé'); }
        else if (a.dataset.a === 'padrao') { const V = V3(), p = (V._HOTBAR_SLOTS || []).map((x) => x.tool || 'mirar'); registrar('↺ rodapé de fábrica'); L.sel = null; await salvar(p, 'rodapé do 3D de fábrica'); }
        return;
      }
      const rb = e.target.closest('[data-r]'); if (!rb) return;
      const id = rb.dataset.r, s = L.sel; if (!s) { toast('Escolha antes uma posição do rodapé (ou ➕ nova).', 'warn'); return; }
      const o = ids.slice(), k = o.indexOf(id);
      if (s.nova) {
        if (k >= 0) { o.splice(k, 1); const i = Math.min(k < s.i ? s.i - 1 : s.i, o.length); o.splice(i, 0, id); registrar('➕ ' + nomeDe(id) + ' foi para a posição nova ' + (i + 1) + ' (saiu da ' + (k + 1) + ')'); L.sel = { i }; L.feito = i; }
        else { const i = Math.min(s.i, o.length); o.splice(i, 0, id); registrar('➕ ' + nomeDe(id) + ' adicionado na posição ' + (i + 1)); L.sel = { i }; L.feito = i; }
      } else {
        const velho = o[s.i]; if (velho === id) return;
        if (k >= 0) { o[k] = velho; o[s.i] = id; registrar('⇄ ' + nomeDe(id) + ' (pos. ' + (k + 1) + ') trocou com ' + nomeDe(velho) + ' (pos. ' + (s.i + 1) + ')'); }
        else { o[s.i] = id; registrar('⇄ posição ' + (s.i + 1) + ': ' + nomeDe(velho) + ' → ' + nomeDe(id)); }
        L.feito = s.i;
      }
      await salvar(o, 'trocar botão do rodapé');
    });
    /* arrastar as posições: reordena com FLIP */
    const pos = el.querySelector('[data-pos]');
    /* [374ª C] "ao clicar e arrastar um botão, o texto dele acaba ficando selecionado junto" — o arraste não seleciona texto (nem da janela) */
    pos.addEventListener('mousedown', (e) => { if (e.target.closest('.pc')) e.preventDefault(); });
    pos.addEventListener('pointerdown', (e) => { const c = e.target.closest('.pc'); if (!c || c.dataset.nova != null) return; pos._ini = { c, x: e.clientX, y: e.clientY, id: e.pointerId }; pos._moveu = false; try { const sl = window.getSelection(); if (sl && !sl.isCollapsed) sl.removeAllRanges(); } catch (er) { /* ignora */ } document.body.classList.add('rj374-arrastando'); });
    pos.addEventListener('pointermove', (e) => {
      const I = pos._ini; if (!I) return; if (!pos._arr) { if (Math.hypot(e.clientX - I.x, e.clientY - I.y) < 6) return; pos._arr = I.c; I.c.classList.add('arr'); pos._moveu = true; try { pos.setPointerCapture(I.id); } catch (er) { /* ignora */ } }
      const sob = document.elementFromPoint(e.clientX, e.clientY), c = sob && sob.closest && sob.closest('.pc'); if (!c || c === pos._arr || c.parentNode !== pos || c.dataset.nova != null) return;
      const ch = [...pos.children], r0 = new Map(ch.map((x) => [x, x.getBoundingClientRect()])), r = c.getBoundingClientRect(), depois = e.clientX > r.left + r.width / 2;
      pos.insertBefore(pos._arr, depois ? c.nextSibling : c);
      ch.forEach((x) => { if (x === pos._arr) return; const a = r0.get(x), d = x.getBoundingClientRect(), dx = a.left - d.left, dy = a.top - d.top; if (!dx && !dy) return; x.style.transition = 'none'; x.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; requestAnimationFrame(() => { x.style.transition = 'transform .16s ease'; x.style.transform = ''; }); });
    });
    const fimArr = async () => {
      document.body.classList.remove('rj374-arrastando');
      const I = pos._ini; pos._ini = null; if (!pos._arr) return; const c = pos._arr; pos._arr = null; c.classList.remove('arr');
      const nova = [...pos.querySelectorAll('.pc[data-id]')].map((x) => x.dataset.id), antes = ordemAtual();
      setTimeout(() => { pos._moveu = false; }, 30);
      if (JSON.stringify(nova) === JSON.stringify(antes)) return;
      const i = nova.indexOf(c.dataset.id); registrar('↔ ' + nomeDe(c.dataset.id) + ': posição ' + (antes.indexOf(c.dataset.id) + 1) + ' → ' + (i + 1)); L.sel = { i }; L.feito = i; await salvar(nova, 'reordenar botões do rodapé'); void I;
    };
    pos.addEventListener('pointerup', fimArr); pos.addEventListener('pointercancel', fimArr);
    J = L; L.pintar();
    return L;
  }
  /* o 3D fechou: a janela também */
  setInterval(() => { if (J && J.el.isConnected && !barra()) { J.el.remove(); J = null; } }, 1000);

  /* [375ª B] já está de fábrica? → o botão ↺ fica esmaecido (js/fabrica-375.js) */
  (window.FABRICA375 = window.FABRICA375 || []).push(['[data-a="padrao"][title^="Volta o rodapé ao arranjo"]', () => { const V = V3(); if (!V || !V._HOTBAR_SLOTS) return false; return JSON.stringify(ordemAtual()) === JSON.stringify(V._HOTBAR_SLOTS.map((x) => x.tool || 'mirar')); }]);
  window.Ver3D367 = { abrir, salvar, ordemAtual, recursos, ajustarChao, _j: () => J, mostrarTroca, LS_TROCA, troca };
})();
