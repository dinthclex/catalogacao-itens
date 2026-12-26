/* =====================================================================================================================
 * js/os-simulators/os-desk-365.js — [365ª rodada, lote 8] ÁREA DE TRABALHO DOS 3 SISTEMAS (window.OSDesk365)
 *
 * Pedido (verbatim, trechos): "Para cada sistema, de acordo com o sistema, implemente o jeito de dar snap de grade na área de trabalho." —
 * "Deve ter a lixeira, nos 3 sistemas, o DEL deve funcionar para mandar para a lixeira. E o SHIFT+DEL deve servir para excluir
 * definitivamente com a janela perguntado sobre isso." — "No Vitral OS (que representa o Windows), ao pressionar o botão direito do mouse
 * em uma parte vazia da área de trabalho, o menu que aparece tem as opções: 'Exibir' (>), 'Classificar por' (>), 'Atualizar', linha,
 * 'Colar' (habilitado apenas quando há algo para colar), 'Colar atalho' (idem), Desfazer renomear ('Ctrl+Z' à direita), linha,
 * 'Propriedades gráficas...', 'Opções gráficas' (>), linha, 'Novo' (>), linha, 'Configurações de exibição' e 'Personalizar' (com ícone)
 * [...] Verifique a funcionalidade de cada botão e torne-o funcional." (submenus completos no comentário de menuWin, abaixo)
 *
 * O que faz (o os-comum.js chama estes ganchos; sem este arquivo a área de trabalho é a de antes):
 *  • Os arquivos e pastas da pasta "Área de trabalho" (Raiz: "Área de trabalho"; Pomar: "Mesa") aparecem como ícones; duplo clique abre
 *    (pasta → Arquivos; arquivo → o programa do tipo). Ícone 🗑️ Lixeira nos 3 sistemas (cheia/vazia); arrastar um arquivo até ela o
 *    manda para a lixeira. DEL → lixeira; SHIFT+DEL → pergunta e exclui definitivamente. F2/Renomear: edição no próprio ícone.
 *    Ctrl+C / Ctrl+X / Ctrl+V (a mesma área de transferência do Arquivos), Ctrl+Z desfaz (renomear, excluir, novo, mover), Enter abre.
 *  • GRADE por sistema: Vitral (Windows) — "Alinhar ícones à grade" (padrão ligado: ao soltar, o ícone vai para a célula livre mais perto)
 *    e "Organizar ícones automaticamente" (colunas a partir da esquerda, sem buracos; arrastar reordena). Raiz (GNOME, Ding) — sempre na
 *    grade, "Manter organizado" e "Organizar ícones da área de trabalho". Pomar (macOS) — solto por padrão; "Ordenar por › Ajustar à
 *    Grade", "Limpar" (encaixa todos na grade uma vez) e "Limpar por ›"; colunas a partir da direita.
 *  • Menus do botão direito com submenus (›), bolinha (●) na opção escolhida, ✓ nas marcadas, itens acinzentados; um por sistema.
 *  • Vitral: Propriedades gráficas (resolução, atualização, rotação, ajuste do painel, brilho/contraste/gama — aplicados na tela), Opções
 *    gráficas (Ajuste do painel, Teclas de atalho Ctrl+Alt+setas, Ícone da bandeja, Aviso em balão, Rotação — com "Manter estas
 *    configurações?" em 15 s), Configurações de exibição (escala dos ícones, orientação, luz noturna) e Personalizar (tela de fundo, cor de
 *    destaque, ícones ocultos). Tudo guardado no PC (obj.pc.desk365[so]).
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (window.OSDesk365) return;
  const E = () => window.Explorador365, LX = () => window.Lixeira365;
  const AREA = {};   /* área de transferência por PC (a mesma do Arquivos): { un, nomes, cortar } */
  const PAD = { win: { tam: 'm', auto: false, grade: true, mostrar: true }, unix: { tam: 'm', auto: false, grade: true, mostrar: true }, mac: { tam: 'm', auto: false, grade: false, mostrar: true } };
  const CEL = { p: [78, 74], m: [92, 98], g: [120, 132] };
  const CSS = `
#icones.t365-p .ico{width:72px;font-size:11px}#icones.t365-p .ico b{font-size:22px}#icones.t365-p .ico b svg{width:24px;height:24px}
#icones.t365-g .ico{width:112px;font-size:13px}#icones.t365-g .ico b{font-size:60px}#icones.t365-g .ico b svg{width:64px;height:64px}
#icones .ico b svg{width:40px;height:40px}#icones.oculto365{display:none}
.ico .ren365{width:100%;font:inherit;font-size:12px;text-align:center;resize:none;border:1px solid #888;background:#fff;color:#000;padding:1px;outline:0}
.ico.cort365{opacity:.5}.ico.alvo365{background:rgba(120,170,255,.45)}
.m365{position:absolute;z-index:7000;min-width:220px;padding:3px 0;font-size:12.5px;color:#1f1f1f;background:#f2f2f2;border:1px solid #a0a0a0;box-shadow:2px 3px 8px rgba(0,0,0,.3);user-select:none}
.m365 .i{position:relative;display:flex;align-items:center;padding:4px 24px 4px 30px;white-space:nowrap;cursor:default}.m365 .i .ic{position:absolute;left:7px;width:16px;text-align:center}
.m365 .i .at{margin-left:auto;padding-left:28px;color:#555}.m365 .i.sub::after{content:'›';position:absolute;right:9px;font-size:14px;line-height:1}
.m365 .i:hover:not(.off),.m365 .i.ab{background:#91c9f7}.m365 .i.off{color:#a0a0a0}.m365 .i.off .at{color:#a0a0a0}.m365 hr{border:0;border-top:1px solid #ccc;margin:3px 2px 3px 30px}
#raiz.so-unix .m365{background:#fff;border:1px solid #d6d1cd;border-radius:9px;padding:5px;color:#3d3d3d}#raiz.so-unix .m365 .i{border-radius:5px}#raiz.so-unix .m365 .i:hover:not(.off),#raiz.so-unix .m365 .i.ab{background:#ebebeb}#raiz.so-unix .m365 hr{margin:4px 2px}
#raiz.so-mac .m365{background:rgba(242,242,242,.96);border:1px solid rgba(0,0,0,.18);border-radius:7px;padding:4px;color:#1d1d1f;box-shadow:0 8px 24px rgba(0,0,0,.25)}#raiz.so-mac .m365 .i{border-radius:4px;padding:3px 24px 3px 26px}#raiz.so-mac .m365 .i:hover:not(.off),#raiz.so-mac .m365 .i.ab{background:#0a64d8;color:#fff}#raiz.so-mac .m365 .i:hover:not(.off) .at{color:#fff}#raiz.so-mac .m365 hr{margin:4px 8px;border-color:#d0d0d0}
.balao365{position:absolute;right:12px;bottom:54px;z-index:7100;width:300px;background:#fff;color:#1f1f1f;border:1px solid #999;border-radius:6px;box-shadow:0 6px 18px rgba(0,0,0,.35);padding:9px 12px;font-size:12px}.balao365 b{display:block;margin-bottom:3px}.balao365 .x{position:absolute;right:6px;top:4px;cursor:pointer;color:#666}
.tray-g365{cursor:pointer!important}
`;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const extDe = (n) => { const m = String(n).toLowerCase().match(/\.([a-z0-9]+)$/); return m ? m[1] : ''; };

  /* ═════════════ menu com submenus (os 3 sistemas) ═════════════ */
  function abrirMenu(A, e, itens, x0, y0, pai) {
    const raiz = A.raiz, k = A.escala(), r = raiz.getBoundingClientRect();
    if (!pai) fecharMenus(A);
    const m = document.createElement('div'); m.className = 'm365'; raiz.appendChild(m);
    m.innerHTML = itens.map((it, i) => (it === '-' ? '<hr>' : '<div class="i' + (it.off ? ' off' : '') + (it.sub ? ' sub' : '') + '" data-i="' + i + '" title="' + esc(it.tt || '') + '"><span class="ic">' + (it.radio ? '●' : it.check ? '✓' : (it.ic || '')) + '</span>' + esc(it.t) + (it.at ? '<span class="at">' + esc(it.at) + '</span>' : '') + '</div>')).join('');
    let x = x0 != null ? x0 : (e.clientX - r.left) / k, y = y0 != null ? y0 : (e.clientY - r.top) / k;
    const w = m.offsetWidth, h = m.offsetHeight;
    if (x + w > A.W - 2) x = pai ? pai.offsetLeft - w + 4 : A.W - w - 2; if (y + h > A.H - 2) y = Math.max(2, A.H - h - 2);
    m.style.left = Math.max(0, x) + 'px'; m.style.top = Math.max(0, y) + 'px';
    let sub = null;
    m.querySelectorAll('.i').forEach((d) => {
      const it = itens[+d.dataset.i];
      d.addEventListener('mouseenter', () => { m.querySelectorAll('.i.ab').forEach((q) => q.classList.remove('ab')); if (sub) { fecharMenus(A, sub); sub = null; } if (it.sub && !it.off) { d.classList.add('ab'); sub = abrirMenu(A, null, typeof it.sub === 'function' ? it.sub() : it.sub, m.offsetLeft + m.offsetWidth - 3, m.offsetTop + d.offsetTop - 3, m); } });
      d.addEventListener('mousedown', (ev) => ev.stopPropagation());
      d.addEventListener('click', (ev) => { ev.stopPropagation(); if (it.off || it.sub) return; fecharMenus(A); if (it.fn) setTimeout(() => it.fn(), 0); });
    });
    m._sub = () => sub; return m;
  }
  function fecharMenus(A, desde) { const ms = [...A.raiz.querySelectorAll('.m365')]; const i = desde ? ms.indexOf(desde) : 0; ms.slice(Math.max(0, i)).forEach((m) => m.remove()); }

  /* ═════════════ instância por sistema aberto ═════════════ */
  function criar(A) {
    const { P, PC, CONF } = A, so = CONF.so, win = so === 'win';
    const st = () => Object.assign({}, PAD[so], (((A.pcDados().desk365) || {})[so]) || {});
    const gravarSt = (patch) => { A.gravarPC('desk365', Object.assign({}, (((A.pcDados().desk365) || {})[so]) || {}, patch)); };
    const pastaD = () => { const ps = window.Terminal363J ? Terminal363J.conteudo(P, PC, '').pastas : []; return ps.find((p) => /^área de trabalho$/i.test(p)) || ps.find((p) => /^mesa$/i.test(p)) || (so === 'mac' ? 'Mesa' : 'Área de trabalho'); };
    const garantirPasta = () => { const p = pastaD(); if (!P.arquivos(PC).some((a) => a.nome.indexOf(p + '/') === 0)) { try { P._e365livre = true; P.novaPasta ? P.novaPasta(PC, p) : P.salvarArquivo(PC, p + '/.pasta', ''); } finally { P._e365livre = false; } } return p; };
    const desfazer = []; let ultimoClique = null;
    /* estilo */
    const sty = document.createElement('style'); sty.textContent = CSS; A.raiz.appendChild(sty);
    if (!(A.raiz.tabIndex >= 0)) A.raiz.tabIndex = 0;

    /* contexto parecido com o do Arquivos (para Propriedades, excluir…) */
    function X() {
      const ctx = A.ctxApp(), us = () => P.unidades(PC), nomeU = (u) => (win ? (u.id === PC ? 'Disco Local' : u.rotulo) + ' (' + u.letra + ')' : u.rotulo), sel = new Set(selecionados().filter((it) => it.arq).map((it) => it.arq.nome));
      const X0 = { un: PC, pasta: pastaD(), sel, expand: new Set(), R: A.raiz, P, PC, ctx, so, pr: {}, ir: (u, p) => ctx.abrirApp('computador', { unidade: u, pasta: p }), desenhar: () => A.desenharIcones(), us, nomeU, tipoDe: (it) => (it.pasta ? 'Pasta de arquivos' : ((window.OSArquivos && OSArquivos.EXT) ? tipoArq(it.nome) : 'Arquivo')), caminhoU: (u, p) => (win ? 'C:\\Users\\usuario\\' + String(p || '').split('/').filter(Boolean).join('\\') : (so === 'mac' ? '/Users/usuario/' : '/home/usuario/') + (p || '')), menu: (e, o) => abrirMenu(A, e, o.map(conv)), confirmar, pedir: (t, v, ok) => A.perguntar(t, v, ok), selecionados: () => selecionados().filter((it) => it.arq).map((it) => ({ nome: it.arq.nome, curto: it.arq.nome.split('/').pop(), pasta: it.arq.pasta })), abrirArq: (u, n) => { if (E()) E().abriuArquivo(X0, u, n); OSArquivos.abrirArquivo(ctx, u, n, E() ? E().progDe(u, n) : undefined); } };
      return X0;
    }
    const conv = (o) => (o === '-' ? '-' : { t: o.t, ic: o.ic, off: o.off, fn: o.fn, tt: o.tt });
    const TIPOS = { txt: 'Documento de Texto', doc: 'Documento', planilha: 'Planilha', csv: 'Arquivo CSV', html: 'Documento HTML', desenho: 'Desenho', bmp: 'Imagem de bitmap', png: 'Imagem PNG', zip: 'Pasta compactada (zipada)', lnk: 'Atalho' };
    const tipoArq = (n) => TIPOS[extDe(n)] || (extDe(n) ? 'Arquivo ' + extDe(n).toUpperCase() : 'Arquivo');
    function confirmar(msg, titulo, ok) {
      const j = A.abrirJanela({ titulo, icone: '⚠️', w: 430, h: 180, multi: true, render(c) { c.innerHTML = '<div style="display:flex;gap:10px"><span style="font-size:30px">' + (titulo && /Exclu|Apagar/i.test(titulo) ? '🗑️' : '⚠️') + '</span><p style="margin:6px 0 14px;white-space:pre-wrap">' + esc(msg) + '</p></div><div class="lin" style="justify-content:flex-end"><button class="btn p" id="sim">' + (win ? 'Sim' : so === 'mac' ? 'Apagar' : 'Excluir') + '</button><button class="btn" id="nao">' + (win ? 'Não' : 'Cancelar') + '</button></div>'; c.querySelector('#sim').onclick = () => { A.fecharJanela(j); ok(); }; c.querySelector('#nao').onclick = () => A.fecharJanela(j); setTimeout(() => c.querySelector('#sim').focus(), 30); } });
    }

    /* ── itens da área de trabalho: programas/atalhos (os de sempre) + Lixeira + arquivos da pasta ── */
    function itens(base) {
      const s = st(), pd = pastaD(), T3 = window.Terminal363J, cont = T3 ? T3.conteudo(P, PC, pd) : { pastas: [], arqs: [] };
      const ICO = E() && E().ICO;
      let l = base.map((it) => (it.k === 'lixeira365' && ICO ? Object.assign({}, it, { ic: ICO.lixeira(40, LX() && LX().listar(P, PC).length > 0) }) : it));
      const oc = (n) => E() && E().M(PC, n).oc;
      cont.pastas.filter((p) => !/^\./.test(p)).forEach((p) => { const n = pd + '/' + p; if (!oc(n)) l.push({ k: 'f:' + n, arq: { un: PC, nome: n, pasta: true }, rot: p, ic: ICO ? E().icone({ un: PC, PC }, { pasta: true, nome: n, curto: p }, 40) : '📁' }); });
      cont.arqs.filter((a) => !/^\./.test(a.nome)).forEach((a) => { if (oc(a.caminho)) return; l.push({ k: 'f:' + a.caminho, arq: { un: PC, nome: a.caminho, tam: a.tam }, rot: a.nome, ic: ICO ? ICO.arquivo(40, extDe(a.nome)) : (window.OSArquivos ? OSArquivos.ICONE(a.nome) : '📄') }); });
      const ord = s.ordem || [];
      if (ord.length) l.sort((a, b) => { const ia = ord.indexOf(a.k), ib = ord.indexOf(b.k); return (ia < 0 ? 1e6 : ia) - (ib < 0 ? 1e6 : ib); });
      return l;
    }
    function celula() { return CEL[st().tam] || CEL.m; }
    function linhas() { return Math.max(1, Math.floor((A.H - CONF.topo - CONF.baixo - 10) / celula()[1])); }
    function xyDaCelula(c, r) { const [cw, ch] = celula(); return [so === 'mac' ? A.W - cw - 8 - c * cw : 10 + c * cw, CONF.topo + 10 + r * ch]; }
    function celulaDe(x, y) { const [cw, ch] = celula(); return [Math.max(0, Math.round(so === 'mac' ? (A.W - cw - 8 - x) / cw : (x - 10) / cw)), Math.max(0, Math.min(linhas() - 1, Math.round((y - CONF.topo - 10) / ch)))]; }
    /** posição de cada ícone: null = a padrão (fluxo em colunas) */
    function posicao(it, i, pos) { const s = st(); if (s.auto) return xyDaCelula(Math.floor(i / linhas()), i % linhas()); const p = pos[it.k]; if (p) return p; return xyDaCelula(Math.floor(i / linhas()), i % linhas()); }
    /* [375ª J] "ao clicar na opção 'Atualizar', os itens daquela pasta devem ser regarregados em suas respectivas posições": o redesenho recolocava em fila quem
       nunca tinha sido arrastado, e os ícones pulavam quando algum item tinha sido criado ou apagado. A última posição de cada um fica guardada. */
    let memo375 = { s: '', m: {} };
    function posicao375(it, i, pos) {
      const s = st(); if (s.auto || pos[it.k]) { const p = posicao(it, i, pos); memo375.m[it.k] = p; return p; }
      const sig = s.tam + '|' + A.W + '|' + (s.ordem || []).join(); if (memo375.s !== sig) memo375 = { s: sig, m: {} }; const M = memo375.m; if (M[it.k]) return M[it.k];
      let p = posicao(it, i, pos); const vivos = Object.values(M); if (vivos.length) { const ocup = new Set(vivos.map((q) => celulaDe(q[0], q[1]).join())); for (let n = 0; n < 900; n++) { const c = Math.floor(n / linhas()), r = n % linhas(); if (!ocup.has(c + ',' + r)) { p = xyDaCelula(c, r); break; } } }
      M[it.k] = p; return p;
    }
    function esquecer375(vivas) { Object.keys(memo375.m).forEach((k) => { if (!vivas.has(k)) delete memo375.m[k]; }); }
    function atualizar375() { const box = A.$('#icones'), f = () => { A.desenharIcones(); aplicarTela(); }; box.style.transition = 'none'; box.style.opacity = '0'; setTimeout(() => { f(); setTimeout(() => { box.style.opacity = ''; }, 60); }, 90); }
    function classe() { const s = st(); return 't365-' + (s.tam || 'm') + (s.mostrar === false ? ' oculto365' : ''); }
    /** ao soltar um ícone arrastado: grade / auto-organizar / lixeira */
    function soltar(it, d, l0, t0) {
      const s = st(), box = A.$('#icones'); let x = parseFloat(d.style.left) || 0, y = parseFloat(d.style.top) || 0;
      const lix = box.querySelector('.ico[data-k="lixeira365"]');
      if (lix && lix !== d && it.arq) { const r1 = lix.getBoundingClientRect(), r2 = d.getBoundingClientRect(), cx = r2.left + r2.width / 2, cy = r2.top + r2.height / 2; if (cx > r1.left && cx < r1.right && cy > r1.top && cy < r1.bottom) { paraLixeira([it]); return { feito: true }; } }
      const pastaAlvo = [...box.querySelectorAll('.ico')].find((q) => { if (q === d) return false; const ii = q._it; if (!ii || !ii.arq || !ii.arq.pasta) return false; const r1 = q.getBoundingClientRect(), r2 = d.getBoundingClientRect(), cx = r2.left + r2.width / 2, cy = r2.top + r2.height / 2; return cx > r1.left && cx < r1.right && cy > r1.top && cy < r1.bottom; });
      if (pastaAlvo && it.arq) { moverParaPasta(it, pastaAlvo._it.arq.nome); return { feito: true }; }
      if (s.auto) { const ord = [...box.querySelectorAll('.ico')].map((q) => q.dataset.k).filter((k) => k !== it.k), [c, r] = celulaDe(x, y), idx = Math.min(ord.length, c * linhas() + r); ord.splice(idx, 0, it.k); gravarSt({ ordem: ord }); return { feito: true, redesenhar: true }; }
      if (s.grade) { const [c0, r0] = celulaDe(x, y), ocup = new Set([...box.querySelectorAll('.ico')].filter((q) => q !== d).map((q) => celulaDe(parseFloat(q.style.left) || 0, parseFloat(q.style.top) || 0).join(','))); let best = null; for (let raio = 0; raio < 30 && !best; raio++) for (let dc = -raio; dc <= raio && !best; dc++) for (let dr = -raio; dr <= raio; dr++) { if (Math.max(Math.abs(dc), Math.abs(dr)) !== raio) continue; const c = c0 + dc, r = r0 + dr; if (c < 0 || r < 0 || r >= linhas()) continue; if (!ocup.has(c + ',' + r)) { best = [c, r]; break; } } if (best) [x, y] = xyDaCelula(best[0], best[1]); }
      desfazer.push({ tipo: 'Mover', fn: () => { gravarPos(it.k, [l0, t0]); A.desenharIcones(); } });
      return { x, y };
    }
    function gravarPos(k, xy) { const o = window.PCSim.obj(PC), ic = Object.assign({}, (o && o.pc && o.pc.icones) || {}); ic[so] = Object.assign({}, ic[so] || {}, { [k]: [Math.round(xy[0]), Math.round(xy[1])] }); window.PCSim.gravarPC(PC, { icones: ic }, { rebuild: false }); }
    function selecionados() { return [...A.$('#icones').querySelectorAll('.ico.sel')].map((d) => d._it).filter(Boolean); }

    /* ── ações sobre os ícones ── */
    function abrir(it) {
      if (!it.arq) return false;
      if (it.arq.pasta) { A.abrirJanela(A.APPS.computador, { unidade: PC, pasta: it.arq.nome }); return true; }
      X().abrirArq(PC, it.arq.nome); return true;
    }
    function paraLixeira(l, perm) {
      const arqs = l.filter((it) => it.arq), ats = l.filter((it) => it.atalho);
      if (!arqs.length && !ats.length) return;
      const fazer = () => {
        if (ats.length) { const ids = ats.map((it) => it.atalho.id), antes = A.atalhos(); A.gravarPC('atalhos', antes.filter((a) => ids.indexOf(a.id) < 0)); desfazer.push({ tipo: 'Excluir', fn: () => { A.gravarPC('atalhos', antes); A.desenharIcones(); } }); }
        if (arqs.length) {
          if (perm || !LX() || (E() && E().prefPC(PC).lixDireto)) arqs.forEach((it) => P.apagarArquivo(PC, it.arq.nome));
          else { const antes = LX().indice(P, PC).map((x) => x.id); LX().mover(P, PC, arqs.map((it) => it.arq.nome)); const novos = LX().indice(P, PC).filter((x) => antes.indexOf(x.id) < 0).map((x) => x.id); desfazer.push({ tipo: 'Excluir', fn: () => { novos.forEach((id) => LX().restaurar(P, PC, id)); A.desenharIcones(); } }); }
        }
        A.desenharIcones();
      };
      if (perm || (E() && E().prefPC(PC).lixDireto)) { const n = arqs.length + ats.length, um = n === 1 ? (arqs[0] || ats[0]) : null; confirmar(win ? (um ? 'Tem certeza de que deseja excluir permanentemente ' + (um.arq && um.arq.pasta ? 'esta pasta' : 'este ' + (um.atalho ? 'atalho' : 'arquivo')) + '?\n\n' + (um.rot || '') : 'Tem certeza de que deseja excluir permanentemente estes ' + n + ' itens?') : so === 'mac' ? 'Tem certeza de que deseja apagar ' + (um ? '“' + um.rot + '”' : n + ' itens') + ' imediatamente? Esta ação não pode ser desfeita.' : 'Tem certeza de que deseja excluir permanentemente ' + (um ? '“' + um.rot + '”' : 'os ' + n + ' itens selecionados') + '?\nSe você excluir um item, ele será perdido permanentemente.', win ? (um ? (um.arq && um.arq.pasta ? 'Excluir Pasta' : 'Excluir Arquivo') : 'Excluir Vários Itens') : 'Excluir permanentemente', fazer); return; }
      fazer();
    }
    function moverParaPasta(it, pasta) {
      const nm = it.arq.nome, novo = pasta + '/' + nm.split('/').pop(); if (novo === nm || pasta.indexOf(nm + '/') === 0) return;
      if (P.arquivos(PC).some((a) => a.nome === novo || a.nome.indexOf(novo + '/') === 0)) { A.aviso('Já existe um item com esse nome em ' + pasta.split('/').pop() + '.'); return; }
      const r = P.renomearArquivo(PC, nm, novo); if (r && r.ok === false) { A.aviso(r.motivo); return; } desfazer.push({ tipo: 'Mover', fn: () => { P.renomearArquivo(PC, novo, nm); A.desenharIcones(); } }); A.desenharIcones();
    }
    function renomear(it) {
      const d = [...A.$('#icones').querySelectorAll('.ico')].find((q) => q._it === it); if (!d) return;
      const atual = it.arq ? it.arq.nome.split('/').pop() : it.rot || d.textContent.trim();
      const lbl = [...d.childNodes].filter((n) => n.nodeType === 3); const ta = document.createElement('textarea'); ta.className = 'ren365'; ta.rows = 2; ta.value = atual; lbl.forEach((n) => n.remove()); d.appendChild(ta);
      ta.focus(); const ponto = atual.lastIndexOf('.'); ta.setSelectionRange(0, it.arq && !it.arq.pasta && ponto > 0 ? ponto : atual.length);
      let fim = false; const concluir = (ok) => { if (fim) return; fim = true; const t = ta.value.replace(/\n/g, '').trim(); if (!ok || !t || t === atual) { A.desenharIcones(); return; } aplicarNome(it, t, atual); };
      ta.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); concluir(true); } if (e.key === 'Escape') { e.preventDefault(); concluir(false); } });
      ta.addEventListener('mousedown', (e) => e.stopPropagation()); ta.addEventListener('blur', () => concluir(true));
    }
    function aplicarNome(it, t, atual) {
      if (it.arq) {
        if (/[\\/:*?"<>|]/.test(t)) { A.aviso('Um nome de arquivo não pode conter nenhum dos seguintes caracteres: \\ / : * ? " < > |'); A.desenharIcones(); return; }
        const pai = it.arq.nome.split('/').slice(0, -1).join('/'), novo = pai + '/' + t;
        if (P.arquivos(PC).some((a) => a.nome === novo || a.nome.indexOf(novo + '/') === 0)) { A.aviso('Já existe um arquivo com o mesmo nome neste local.'); A.desenharIcones(); return; }
        const r = P.renomearArquivo(PC, it.arq.nome, novo); if (r && r.ok === false) { A.aviso(r.motivo); A.desenharIcones(); return; }
        const o = window.PCSim.obj(PC), pos = ((o && o.pc && o.pc.icones) || {})[so] || {}; if (pos[it.k]) gravarPos('f:' + novo, pos[it.k]);
        desfazer.push({ tipo: 'Renomear', fn: () => { P.renomearArquivo(PC, novo, it.arq.nome); A.desenharIcones(); } });
      } else if (it.atalho) { const antes = A.atalhos(); A.gravarPC('atalhos', antes.map((a) => (a.id === it.atalho.id ? Object.assign({}, a, { nome: t.slice(0, 40) }) : a))); desfazer.push({ tipo: 'Renomear', fn: () => { A.gravarPC('atalhos', antes); A.desenharIcones(); } }); }
      else { const n0 = Object.assign({}, ((A.pcDados().nomesApps || {})[so]) || {}), n = Object.assign({}, n0); n[it.k] = t.slice(0, 40); A.gravarPC('nomesApps', n); desfazer.push({ tipo: 'Renomear', fn: () => { A.gravarPC('nomesApps', n0); A.desenharIcones(); A.barraTarefas(); } }); A.barraTarefas(); }
      void atual; A.desenharIcones();
    }
    function copiar(cortar) { const l = selecionados().filter((it) => it.arq); if (!l.length) return; const a = { un: PC, nomes: l.map((it) => it.arq.nome), cortar }; AREA[PC] = a; A.$('#icones').querySelectorAll('.ico').forEach((d) => d.classList.toggle('cort365', !!(cortar && d._it && d._it.arq && a.nomes.indexOf(d._it.arq.nome) >= 0))); }
    function colar(xy) {
      const a = AREA[PC]; if (!a) return; const pd = garantirPasta(), criados = []; let erro = null;
      a.nomes.forEach((nm) => { let destino = pd + '/' + nm.split('/').pop(); if (a.un === PC && destino === nm) { if (a.cortar) return; destino = destino.replace(/(\.[^./]+)?$/, ' - Cópia$1'); } while (P.arquivos(PC).some((q) => q.nome === destino || q.nome.indexOf(destino + '/') === 0)) destino = destino.replace(/(\.[^./]+)?$/, ' - Cópia$1'); P.arquivos(a.un).filter((q) => q.nome === nm || q.nome.indexOf(nm + '/') === 0).forEach((q) => { const r = P.salvarArquivo(PC, destino + q.nome.slice(nm.length), q.texto); if (r && !r.ok) erro = r.motivo; }); if (a.cortar) P.apagarArquivo(a.un, nm); criados.push(destino); });
      if (a.cortar) delete AREA[PC]; if (erro) A.aviso(erro);
      if (xy && criados[0]) gravarPos('f:' + criados[0], xy);
      desfazer.push({ tipo: a.cortar ? 'Mover' : 'Copiar', fn: () => { criados.forEach((n) => P.apagarArquivo(PC, n)); A.desenharIcones(); } }); A.desenharIcones();
    }
    function colarAtalho() { const a = AREA[PC]; if (!a) return; const novos = a.nomes.map((nm) => ({ id: Math.random().toString(36).slice(2, 8), nome: nm.split('/').pop() + (win ? ' - Atalho' : ''), icone: '📄', alvo: { tipo: 'arquivo', unidade: a.un, nome: nm } })); const antes = A.atalhos(); A.gravarPC('atalhos', antes.concat(novos)); desfazer.push({ tipo: 'Colar atalho', fn: () => { A.gravarPC('atalhos', antes); A.desenharIcones(); } }); A.desenharIcones(); }
    function fazerDesfazer() { const d = desfazer.pop(); if (d) d.fn(); else A.aviso('Nada para desfazer.'); }
    function novo(tipo, xy) {
      const pd = garantirPasta(), base = { pasta: win ? 'Nova pasta' : so === 'mac' ? 'pasta sem título' : 'Pasta sem título', txt: win ? 'Novo Documento de Texto.txt' : 'Novo documento.txt', doc: win ? 'Novo Documento.doc' : 'Novo documento.doc', planilha: win ? 'Nova Planilha.planilha' : 'Nova planilha.planilha', desenho: win ? 'Nova Apresentação.desenho' : 'Nova apresentação.desenho', bmp: 'Nova Imagem de bitmap.bmp', zip: 'Nova Pasta compactada.zip' }[tipo];
      let nome = base, k = 2; while (P.arquivos(PC).some((a) => a.nome === pd + '/' + nome || a.nome.indexOf(pd + '/' + nome + '/') === 0)) nome = base.replace(/(\.[^.]+)?$/, ' (' + k++ + ')$1');
      const cam = pd + '/' + nome;
      const conteudo = { bmp: bitmapBranco(), zip: JSON.stringify({ zip365: true, arquivos: {} }), desenho: '', doc: '', planilha: '', txt: '' }[tipo];
      if (tipo === 'pasta') P.novaPasta ? P.novaPasta(PC, cam) : P.salvarArquivo(PC, cam + '/.pasta', ''); else P.salvarArquivo(PC, cam, conteudo || '');
      if (xy) gravarPos('f:' + cam, celulaLivreXY(xy));
      desfazer.push({ tipo: 'Novo', fn: () => { P.apagarArquivo(PC, cam); A.desenharIcones(); } });
      A.desenharIcones();
      const it = [...A.$('#icones').querySelectorAll('.ico')].map((q) => q._it).find((q) => q && q.arq && q.arq.nome === cam); if (it) { selecionar([it]); setTimeout(() => renomear(it), 30); }
    }
    function celulaLivreXY(xy) { const [c, r] = celulaDe(xy[0], xy[1]); return st().grade || so === 'unix' ? xyDaCelula(c, r) : xy; }
    function bitmapBranco() { try { const c = document.createElement('canvas'); c.width = 320; c.height = 240; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 320, 240); return c.toDataURL('image/png'); } catch (e) { return ''; } }
    function selecionar(l) { A.$('#icones').querySelectorAll('.ico').forEach((d) => d.classList.toggle('sel', l.indexOf(d._it) >= 0)); }
    function criarAtalhoAssistente() {
      const j = A.abrirJanela({ titulo: 'Criar Atalho', icone: '↗️', w: 520, h: 280, multi: true, render(c) {
        let alvo = null;
        c.innerHTML = '<div style="font-size:15px;margin-bottom:6px">Para qual item você deseja criar um atalho?</div><div class="mut">Este assistente o ajuda a criar atalhos para programas ou arquivos locais.</div><div style="margin-top:12px">Digite o local do item:</div><div class="lin"><input type="text" id="loc" style="flex:1" placeholder="C:\\Documentos\\carta.txt ou o nome de um programa"><button class="btn" id="proc">Procurar...</button></div><div style="margin-top:8px">Digite um nome para este atalho:</div><div class="lin"><input type="text" id="nm" style="flex:1"></div><div class="lin" style="justify-content:flex-end;margin-top:10px"><button class="btn p" id="ok">Concluir</button><button class="btn" id="cc">Cancelar</button></div><datalist id="dl365">' + A.BASE.map((k) => '<option value="' + esc(A.nomeApp(k)) + '">').join('') + '</datalist>';
        const loc = c.querySelector('#loc'); loc.setAttribute('list', 'dl365');
        c.querySelector('#proc').onclick = () => { if (window.OSArquivos) OSArquivos.escolherArquivo(A.ctxApp(), (u, nome) => { alvo = { tipo: 'arquivo', unidade: u, nome }; const un = P.unidades(PC).find((x) => x.id === u); loc.value = (un ? un.letra : 'C:') + '\\' + nome.replace(/\//g, '\\'); c.querySelector('#nm').value = nome.split('/').pop(); }); };
        loc.oninput = () => { alvo = null; const k = A.BASE.find((q) => A.nomeApp(q).toLowerCase() === loc.value.trim().toLowerCase()); if (k) { alvo = { tipo: 'app', k }; c.querySelector('#nm').value = A.nomeApp(k); } };
        c.querySelector('#cc').onclick = () => A.fecharJanela(j);
        c.querySelector('#ok').onclick = () => { if (!alvo) { const m = loc.value.trim().match(/^([A-Za-z]:)\\(.+)$/); if (m) { const u = P.unidades(PC).find((x) => x.letra.toUpperCase() === m[1].toUpperCase()), nome = m[2].replace(/\\/g, '/'); if (u && P.arquivos(u.id).some((a) => a.nome === nome || a.nome.indexOf(nome + '/') === 0)) alvo = { tipo: 'arquivo', unidade: u.id, nome }; } } if (!alvo) { A.aviso('O Vitral OS não pode encontrar "' + loc.value + '". Verifique se o nome está correto.'); return; } const nome = c.querySelector('#nm').value.trim() || (alvo.k ? A.nomeApp(alvo.k) : alvo.nome.split('/').pop()); const antes = A.atalhos(); A.gravarPC('atalhos', antes.concat([{ id: Math.random().toString(36).slice(2, 8), nome: nome.slice(0, 40), icone: alvo.tipo === 'app' ? undefined : '📄', alvo }])); desfazer.push({ tipo: 'Novo', fn: () => { A.gravarPC('atalhos', antes); A.desenharIcones(); } }); A.fecharJanela(j); A.desenharIcones(); };
        setTimeout(() => loc.focus(), 40);
      } });
    }
    /* ── organizar / classificar ── */
    function organizar(por, sempre) {
      const box = A.$('#icones'), l = [...box.querySelectorAll('.ico')].map((d) => d._it).filter(Boolean), nm = (it) => String(it.arq ? it.arq.nome.split('/').pop() : (it.atalho ? it.rot : A.nomeApp(it.k, it.rot || (it.app && it.app.titulo)))).toLowerCase();
      const tam = (it) => (it.arq ? (it.arq.pasta ? 0 : it.arq.tam || 0) : 0), tipo = (it) => (it.arq ? (it.arq.pasta ? '0' : tipoArq(it.arq.nome)) : it.atalho ? 'Atalho' : '!programa'), data = (it) => (it.arq && window.Terminal363J ? +Terminal363J.dataDe(PC, it.arq.nome) : 0);
      const f = { nome: (a, b) => nm(a).localeCompare(nm(b), 'pt', { numeric: true }), nomeZA: (a, b) => nm(b).localeCompare(nm(a), 'pt', { numeric: true }), tam: (a, b) => tam(b) - tam(a) || nm(a).localeCompare(nm(b)), tipo: (a, b) => tipo(a).localeCompare(tipo(b)) || nm(a).localeCompare(nm(b)), data: (a, b) => data(b) - data(a) || nm(a).localeCompare(nm(b)) }[por];
      if (f) l.sort(f);
      const patch = { ordem: l.map((it) => it.k) }; if (sempre != null) patch.porSempre = sempre ? por : null;
      gravarSt(patch); const o = window.PCSim.obj(PC), ic = Object.assign({}, (o && o.pc && o.pc.icones) || {}); ic[so] = {}; window.PCSim.gravarPC(PC, { icones: ic }, { rebuild: false }); A.desenharIcones();
    }
    function limparGrade() { /* encaixa todos na célula mais perto (Pomar: Limpar; Raiz: Organizar ícones) */ const box = A.$('#icones'), ocup = new Set(), ic = {}; [...box.querySelectorAll('.ico')].forEach((d) => { let [c, r] = celulaDe(parseFloat(d.style.left) || 0, parseFloat(d.style.top) || 0); let g = 0; while (ocup.has(c + ',' + r) && g++ < 400) { r++; if (r >= linhas()) { r = 0; c++; } } ocup.add(c + ',' + r); ic[d.dataset.k] = xyDaCelula(c, r); }); const o = window.PCSim.obj(PC), all = Object.assign({}, (o && o.pc && o.pc.icones) || {}); all[so] = ic; window.PCSim.gravarPC(PC, { icones: all }, { rebuild: false }); A.desenharIcones(); }

    /* ── tela: rotação, filtros, fundo, destaque, bandeja, balões ── */
    function aplicarTela() {
      const s = st(), desk = A.$('#desk');
      const f = []; if (s.brilho != null && s.brilho !== 100) f.push('brightness(' + s.brilho / 100 + ')'); if (s.contraste != null && s.contraste !== 100) f.push('contrast(' + s.contraste / 100 + ')'); if (s.gama != null && s.gama !== 100) f.push('saturate(' + s.gama / 100 + ')'); if (s.luzNoturna) f.push('sepia(.35) saturate(1.2) hue-rotate(-12deg)');
      A.raiz.style.filter = f.join(' ');
      if (desk) { if (s.fundo) desk.style.background = /^(data:|url)/.test(s.fundo) ? 'center/cover no-repeat url("' + s.fundo.replace(/^url\(|\)$/g, '').replace(/"/g, '') + '")' : s.fundo; else desk.style.background = ''; }
      A.raiz.style.setProperty('--dest365', s.destaque || '');
      let st2 = A.raiz.querySelector('style[data-dest365]'); if (!st2) { st2 = document.createElement('style'); st2.dataset.dest365 = '1'; A.raiz.appendChild(st2); } st2.textContent = s.destaque ? '.ico.sel{background:' + s.destaque + '88!important}#barra button.ativo{box-shadow:inset 0 -3px 0 ' + s.destaque + '}' : '';
      bandeja();
    }
    function aposAjustar() {
      const s = st(), rot = (s.rot || 0) % 360; if (!rot) return;
      const W = A.W, H = A.H, k = rot % 180 ? H / W : 1; A.raiz.style.transform += ' translate(' + W / 2 + 'px,' + H / 2 + 'px) rotate(' + rot + 'deg) scale(' + k + ') translate(' + (-W / 2) + 'px,' + (-H / 2) + 'px)';
    }
    function girar(rot, semPerguntar) {
      const ant = st().rot || 0; if (ant === rot) return; gravarSt({ rot }); A.reajustar();
      if (st().avisoProp !== false) balao('Propriedades gráficas', 'A rotação da tela mudou para ' + (rot ? rot + ' graus' : 'normal') + '. Teclas: Ctrl+Alt+setas.');
      if (semPerguntar) return;
      let n = 15; const j = A.abrirJanela({ titulo: 'Configurações de vídeo', icone: '🖥️', w: 400, h: 170, multi: true, render(c) { c.innerHTML = '<div style="font-size:15px">Manter estas configurações de vídeo?</div><p class="mut" data-n>Revertendo para as configurações de vídeo anteriores em ' + n + ' segundos.</p><div class="lin" style="justify-content:flex-end"><button class="btn p" id="m">Manter alterações</button><button class="btn" id="r">Reverter</button></div>'; c.querySelector('#m').onclick = () => { clearInterval(t); A.fecharJanela(j); }; c.querySelector('#r').onclick = () => { clearInterval(t); A.fecharJanela(j); gravarSt({ rot: ant }); A.reajustar(); }; } });
      const t = setInterval(() => { n--; const p = j.el.querySelector('[data-n]'); if (p) p.textContent = 'Revertendo para as configurações de vídeo anteriores em ' + n + ' segundos.'; if (n <= 0 || !j.el.isConnected) { clearInterval(t); if (j.el.isConnected) { A.fecharJanela(j); gravarSt({ rot: ant }); A.reajustar(); } } }, 1000);
    }
    function bandeja() {
      const tray = A.raiz.querySelector('#barra .tray'); if (!tray || !win) return; let g = tray.querySelector('.tray-g365');
      if (st().bandeja === false) { if (g) g.remove(); return; }
      if (!g) { g = document.createElement('span'); g.className = 'tray-g365'; g.title = 'Opções gráficas'; g.innerHTML = '<svg viewBox="0 0 16 16" width="15" height="15"><rect x="1" y="3" width="14" height="9" rx="1" fill="none" stroke="#fff" stroke-width="1.4"/><path d="M5 14h6" stroke="#fff" stroke-width="1.4"/><circle cx="8" cy="7.5" r="2" fill="#6ec1f0"/></svg>'; g.addEventListener('mousedown', (e) => e.stopPropagation()); g.addEventListener('click', (e) => { e.stopPropagation(); const r = g.getBoundingClientRect(), R = A.raiz.getBoundingClientRect(), k = A.escala(); abrirMenu(A, null, [{ t: 'Propriedades gráficas...', fn: propGraficas }, { t: 'Opções gráficas', sub: () => opcoesGraficas() }, '-', { t: 'Configurações de exibição', ic: '🖥️', fn: configExibicao }], (r.left - R.left) / k - 180, (r.top - R.top) / k - 110); }); tray.insertBefore(g, tray.firstChild); }
    }
    function balao(tit, txt) { A.raiz.querySelectorAll('.balao365').forEach((b) => b.remove()); const b = document.createElement('div'); b.className = 'balao365'; b.innerHTML = '<span class="x">✕</span><b>🖥️ ' + esc(tit) + '</b>' + esc(txt); A.raiz.appendChild(b); b.querySelector('.x').onclick = () => b.remove(); setTimeout(() => b.remove(), 6000); }
    const RES = ['1280 x 720', '1366 x 768', '1600 x 900', '1920 x 1080'], IDEAL = '1920 x 1080';
    function propGraficas() {
      const s = st(), info = (P.info && P.info(PC)) || {};
      if (s.avisoProp !== false) balao('Propriedades gráficas', 'Abrindo o painel de controle de gráficos de ' + (info.gpu || 'vídeo integrado') + '.');
      const j = A.abrirJanela({ titulo: 'Painel de Controle de Gráficos', icone: '🖥️', w: 560, h: 470, multi: true, render(c) {
        const sel = (id, v, ops) => '<select id="' + id + '">' + ops.map((o) => '<option' + (String(o) === String(v) ? ' selected' : '') + '>' + o + '</option>').join('') + '</select>';
        const sl = (id, v, rot) => '<div class="lin"><span style="width:90px">' + rot + '</span><input type="range" id="' + id + '" min="50" max="150" value="' + (v == null ? 100 : v) + '" style="flex:1"><span id="' + id + 'v" style="width:40px">' + (v == null ? 100 : v) + '%</span></div>';
        c.innerHTML = '<div style="display:flex;gap:12px;align-items:center;margin-bottom:8px"><span style="font-size:30px">🖥️</span><div><b>' + esc(info.gpu || 'Vídeo integrado') + '</b><div class="mut">Driver 31.0.101.' + (4000 + (PC.length * 37) % 900) + ' · Tela: monitor do PC (' + esc(CONF.nome || '') + ')</div></div></div><div class="card"><b>Vídeo</b><div class="lin"><span style="width:150px">Resolução</span>' + sel('res', s.res || IDEAL, RES.map((r) => r + (r === IDEAL ? ' (Recomendado)' : '')).map((x) => x)) + '</div><div class="lin"><span style="width:150px">Taxa de atualização</span>' + sel('hz', (s.hz || 60) + ' Hz', ['60 Hz', '75 Hz', '144 Hz']) + '</div><div class="lin"><span style="width:150px">Rotação</span>' + sel('rot', (s.rot || 0) + '°', ['0°', '90°', '180°', '270°']) + '</div><div class="lin"><span style="width:150px">Ajuste do painel</span>' + sel('esc', s.ajuste || 'Manter a escala do dispositivo', ['Manter a escala do dispositivo', 'Manter proporção da tela', 'Centralizar imagem', 'Dimensionar tela cheia']) + '</div></div><div class="card"><b>Cores</b>' + sl('br', s.brilho, 'Brilho') + sl('ct', s.contraste, 'Contraste') + sl('ga', s.gama, 'Gama/saturação') + '<div class="lin"><button class="btn" id="pad">Restaurar padrões</button></div></div><div class="lin" style="justify-content:flex-end"><button class="btn p" id="ok">OK</button><button class="btn" id="ap">Aplicar</button><button class="btn" id="cc">Cancelar</button></div>';
        const res0 = (s.res || IDEAL).replace(' (Recomendado)', '');
        ['br', 'ct', 'ga'].forEach((k) => { const i = c.querySelector('#' + k); i.oninput = () => { c.querySelector('#' + k + 'v').textContent = i.value + '%'; }; });
        c.querySelector('#pad').onclick = () => ['br', 'ct', 'ga'].forEach((k) => { c.querySelector('#' + k).value = 100; c.querySelector('#' + k + 'v').textContent = '100%'; });
        const aplicar = () => { const res = c.querySelector('#res').value.replace(' (Recomendado)', ''), rot = parseInt(c.querySelector('#rot').value, 10) || 0; gravarSt({ res, hz: parseInt(c.querySelector('#hz').value, 10), ajuste: c.querySelector('#esc').value, brilho: +c.querySelector('#br').value, contraste: +c.querySelector('#ct').value, gama: +c.querySelector('#ga').value }); aplicarTela(); if (rot !== (st().rot || 0)) girar(rot); if (res !== res0 && res !== IDEAL && st().avisoRes !== false) balao('Aviso de resolução ideal', 'A resolução atual (' + res + ') não é a ideal para esta tela. Use ' + IDEAL + ' para obter melhores resultados.'); };
        c.querySelector('#ap').onclick = aplicar; c.querySelector('#ok').onclick = () => { aplicar(); A.fecharJanela(j); }; c.querySelector('#cc').onclick = () => A.fecharJanela(j);
      } });
    }
    function configExibicao() {
      const s = st();
      const j = A.abrirJanela({ titulo: 'Configurações — Sistema › Vídeo', icone: '⚙️', w: 520, h: 470, multi: true, render(c) {
        const orient = { 0: 'Paisagem', 90: 'Retrato', 180: 'Paisagem (virada)', 270: 'Retrato (virado)' };
        c.innerHTML = '<h3 style="margin:2px 0 10px;font-weight:400">Vídeo</h3><div class="card"><b>Cor</b><label class="lin"><input type="checkbox" id="ln"' + (s.luzNoturna ? ' checked' : '') + '> Luz noturna (cores mais quentes para ajudar a dormir)</label></div><div class="card"><b>Escala e layout</b><div class="lin"><span style="width:250px">Alterar o tamanho do texto, dos aplicativos e de outros itens</span><select id="tam"><option value="p"' + (s.tam === 'p' ? ' selected' : '') + '>100%</option><option value="m"' + ((s.tam || 'm') === 'm' ? ' selected' : '') + '>125% (Recomendável)</option><option value="g"' + (s.tam === 'g' ? ' selected' : '') + '>150%</option></select></div><div class="lin"><span style="width:250px">Resolução de vídeo</span><select id="res">' + RES.map((r) => '<option' + ((s.res || IDEAL) === r ? ' selected' : '') + '>' + r + (r === IDEAL ? ' (Recomendável)' : '') + '</option>').join('') + '</select></div><div class="lin"><span style="width:250px">Orientação de vídeo</span><select id="or">' + [0, 90, 180, 270].map((g) => '<option value="' + g + '"' + ((s.rot || 0) === g ? ' selected' : '') + '>' + orient[g] + '</option>').join('') + '</select></div></div><div class="card"><b>Vários vídeos</b><div class="lin"><button class="btn" id="det">Detectar</button><span class="mut" id="dm"></span></div></div><div class="lin" style="justify-content:flex-end"><button class="btn p" id="ok">Fechar</button></div>';
        c.querySelector('#ln').onchange = (e) => { gravarSt({ luzNoturna: e.target.checked || undefined }); aplicarTela(); };
        c.querySelector('#tam').onchange = (e) => { gravarSt({ tam: e.target.value }); A.desenharIcones(); };
        c.querySelector('#res').onchange = (e) => { const r = e.target.value.replace(' (Recomendável)', ''); gravarSt({ res: r }); if (r !== IDEAL && st().avisoRes !== false) balao('Aviso de resolução ideal', 'A resolução atual (' + r + ') não é a ideal para esta tela.'); };
        c.querySelector('#or').onchange = (e) => girar(+e.target.value);
        c.querySelector('#det').onclick = () => { c.querySelector('#dm').textContent = 'Não foi detectado outro vídeo (1 monitor ligado a este PC).'; };
        c.querySelector('#ok').onclick = () => A.fecharJanela(j);
      } });
    }
    const FUNDOS = { win: ['linear-gradient(135deg,#0b3d7a 0%,#1565c0 40%,#2a8bd8 70%,#0b3d7a 100%)', 'linear-gradient(160deg,#1f2937,#0f766e)', 'linear-gradient(135deg,#4c1d95,#be185d)', 'radial-gradient(circle at 30% 30%,#fde68a,#f59e0b 40%,#7c2d12)', '#2d6a4f', '#111827'], unix: ['radial-gradient(circle at 70% 40%,#e95420 0,#a33a2a 22%,#5e2750 52%,#2c001e 100%)', 'linear-gradient(135deg,#2c001e,#77216f)', '#3c3c3c', 'linear-gradient(160deg,#0f2027,#2c5364)'], mac: ['linear-gradient(160deg,#ffb38a 0%,#f06d8c 35%,#7b5cd6 70%,#2f3d8f 100%)', 'linear-gradient(180deg,#89f7fe,#66a6ff)', 'linear-gradient(160deg,#d4fc79,#96e6a1)', '#1d1d1f'] };
    function personalizar() {
      const s = st(), ocultos = ((A.pcDados().ocultos || {})[so]) || [];
      const j = A.abrirJanela({ titulo: win ? 'Configurações — Personalização' : so === 'mac' ? 'Fundo de Tela' : 'Configurações — Plano de fundo', icone: '🎨', w: 560, h: 500, multi: true, render(c) {
        const desenhar = () => {
          const s2 = st();
          c.innerHTML = '<div class="card"><b>Tela de fundo</b><div style="height:110px;border-radius:6px;margin:6px 0;background:' + (s2.fundo ? (/^data:/.test(s2.fundo) ? 'center/cover url(' + s2.fundo + ')' : s2.fundo) : FUNDOS[so][0]) + '"></div><div class="lin">' + FUNDOS[so].map((f, i) => '<span data-f="' + i + '" title="Escolher" style="cursor:pointer;width:56px;height:34px;border-radius:4px;border:2px solid ' + ((s2.fundo || FUNDOS[so][0]) === f ? '#2563eb' : 'transparent') + ';background:' + f + '"></span>').join('') + '</div><div class="lin"><button class="btn" id="proc">Procurar uma imagem no PC…</button><label class="mut">Cor sólida: <input type="color" id="cor" value="#2d6a4f"></label></div></div>'
            + (win ? '<div class="card"><b>Cores — escolha sua cor de destaque</b><div class="lin">' + ['', '#0078d7', '#e81123', '#107c10', '#ff8c00', '#881798', '#2d7d9a'].map((cor) => '<span data-d="' + cor + '" title="' + (cor || 'Automática') + '" style="cursor:pointer;width:30px;height:30px;border-radius:3px;border:2px solid ' + ((s2.destaque || '') === cor ? '#111' : 'transparent') + ';background:' + (cor || 'repeating-linear-gradient(45deg,#ddd 0 4px,#fff 4px 8px)') + '"></span>').join('') + '</div></div>' : '')
            + '<div class="card"><b>Ícones da área de trabalho</b><div class="lin">' + (ocultos.length ? ocultos.length + ' ícone(s) oculto(s) ' + '<button class="btn" id="mo">Mostrar todos</button>' : '<span class="mut">Nenhum ícone oculto (botão direito num ícone › Ocultar).</span>') + '</div></div><div class="lin" style="justify-content:flex-end"><button class="btn p" id="ok">Fechar</button></div>';
          c.querySelectorAll('[data-f]').forEach((sp) => { sp.onclick = () => { gravarSt({ fundo: +sp.dataset.f === 0 ? undefined : FUNDOS[so][+sp.dataset.f] }); aplicarTela(); desenhar(); }; });
          c.querySelectorAll('[data-d]').forEach((sp) => { sp.onclick = () => { gravarSt({ destaque: sp.dataset.d || undefined }); aplicarTela(); desenhar(); }; });
          c.querySelector('#cor').onchange = (e) => { gravarSt({ fundo: e.target.value }); aplicarTela(); desenhar(); };
          c.querySelector('#proc').onclick = () => { if (window.OSArquivos) OSArquivos.escolherArquivo(A.ctxApp(), (u, n) => { const a = P.arquivos(u).find((x) => x.nome === n); if (a && /^data:image\//.test(a.texto)) { gravarSt({ fundo: a.texto }); aplicarTela(); desenhar(); } else A.aviso('Escolha um arquivo de imagem (.png, .jpg, .bmp).'); }); };
          const mo = c.querySelector('#mo'); if (mo) mo.onclick = () => { A.gravarPC('ocultos', []); A.desenharIcones(); desenhar(); };
          c.querySelector('#ok').onclick = () => A.fecharJanela(j);
        };
        desenhar();
      } });
    }
    /* Opções gráficas (submenu): a opção ativa e o seu ✓ ficam acinzentados */
    function opcoesGraficas() {
      const s = st(), atv = (k, rot) => [{ t: 'Ativar', check: s[k] !== false, off: s[k] !== false, fn: () => { gravarSt({ [k]: true }); aplicarTela(); if (s.avisoProp !== false && k !== 'avisoProp') balao('Opções gráficas', rot + ': ativado.'); } }, { t: 'Desativar', check: s[k] === false, off: s[k] === false, fn: () => { gravarSt({ [k]: false }); aplicarTela(); } }];
      return [{ t: 'Ajuste do painel', sub: () => [{ t: 'Manter a escala do dispositivo', check: (s.ajuste || 'Manter a escala do dispositivo') === 'Manter a escala do dispositivo', off: (s.ajuste || 'Manter a escala do dispositivo') === 'Manter a escala do dispositivo', fn: () => { gravarSt({ ajuste: 'Manter a escala do dispositivo' }); } }] },
        { t: 'Teclas de atalho', sub: () => atv('atalhosTec', 'Teclas de atalho') }, { t: 'Ícone da bandeja', sub: () => atv('bandeja', 'Ícone da bandeja') },
        { t: 'Aviso em balão', sub: () => [{ t: 'Aviso de propriedades gráficas', sub: () => atv('avisoProp', 'Aviso de propriedades gráficas') }, { t: 'Aviso de resolução ideal', sub: () => atv('avisoRes', 'Aviso de resolução ideal') }] },
        { t: 'Rotação', sub: () => [[0, 'Girar para normal'], [90, 'Girar 90 graus'], [180, 'Girar 180 graus'], [270, 'Girar 270 graus']].map(([g, r]) => ({ t: r, check: (s.rot || 0) === g, off: (s.rot || 0) === g, fn: () => girar(g) })) }];
    }

    /* ── menus da área de trabalho (um por sistema) ── */
    function menuArea(e) {
      const s = st(), r = A.raiz.getBoundingClientRect(), k = A.escala(), xy = [(e.clientX - r.left) / k, (e.clientY - r.top) / k], tem = !!AREA[PC], ult = desfazer[desfazer.length - 1];
      if (win) {
        /* Vitral (exatamente o pedido): Exibir ›, Classificar por ›, Atualizar | Colar, Colar atalho, Desfazer … Ctrl+Z | Propriedades gráficas...,
           Opções gráficas › | Novo › | Configurações de exibição, Personalizar */
        abrirMenu(A, e, [
          { t: 'Exibir', sub: () => [{ t: 'Ícones grandes', radio: s.tam === 'g', fn: () => { gravarSt({ tam: 'g' }); A.desenharIcones(); } }, { t: 'Ícones médios', radio: (s.tam || 'm') === 'm', fn: () => { gravarSt({ tam: 'm' }); A.desenharIcones(); } }, { t: 'Ícones pequenos', radio: s.tam === 'p', fn: () => { gravarSt({ tam: 'p' }); A.desenharIcones(); } }, '-',
            { t: 'Organizar ícones automaticamente', check: !!s.auto, fn: () => { gravarSt({ auto: !s.auto }); if (!s.auto) organizar(null); else A.desenharIcones(); } }, { t: 'Alinhar ícones à grade', check: s.grade !== false, fn: () => { gravarSt({ grade: s.grade === false }); if (s.grade === false) limparGrade(); } }, '-',
            { t: 'Mostrar ícones da área de trabalho', check: s.mostrar !== false, fn: () => { gravarSt({ mostrar: s.mostrar === false }); A.desenharIcones(); } }] },
          { t: 'Classificar por', sub: () => [{ t: 'Nome', fn: () => organizar('nome') }, { t: 'Tamanho', fn: () => organizar('tam') }, { t: 'Tipo de item', fn: () => organizar('tipo') }, { t: 'Data de modificação', fn: () => organizar('data') }] },
          { t: 'Atualizar', fn: atualizar375 }, '-',
          { t: 'Colar', off: !tem, at: 'Ctrl+V', fn: () => colar(celulaLivreXY(xy)) }, { t: 'Colar atalho', off: !tem, fn: colarAtalho },
          { t: ult ? 'Desfazer ' + ult.tipo : 'Desfazer', off: !ult, at: 'Ctrl+Z', fn: fazerDesfazer }, '-',
          { t: 'Propriedades gráficas...', fn: propGraficas }, { t: 'Opções gráficas', sub: () => opcoesGraficas() }, '-',
          { t: 'Novo', sub: () => [{ t: 'Pasta', ic: '📁', fn: () => novo('pasta', xy) }, { t: 'Atalho', ic: '↗️', fn: criarAtalhoAssistente }, '-', { t: 'Imagem de bitmap', fn: () => novo('bmp', xy) }, { t: 'Apresentação (Desenho)', fn: () => novo('desenho', xy) }, { t: 'Planilha', fn: () => novo('planilha', xy) }, { t: 'Documento', fn: () => novo('doc', xy) }, { t: 'Documento de Texto', fn: () => novo('txt', xy) }, { t: 'Pasta compactada (zipada)', fn: () => novo('zip', xy) }] }, '-',
          { t: 'Configurações de exibição', ic: '🖥️', fn: configExibicao }, { t: 'Personalizar', ic: '🎨', fn: personalizar }]);
        return;
      }
      if (so === 'unix') {
        abrirMenu(A, e, [{ t: 'Nova pasta', fn: () => novo('pasta', xy) }, { t: 'Novo documento', sub: () => [{ t: 'Documento de texto', fn: () => novo('txt', xy) }, { t: 'Documento', fn: () => novo('doc', xy) }, { t: 'Planilha', fn: () => novo('planilha', xy) }, { t: 'Apresentação (Desenho)', fn: () => novo('desenho', xy) }] }, '-',
          { t: 'Colar', off: !tem, at: 'Ctrl+V', fn: () => colar(celulaLivreXY(xy)) }, { t: ult ? 'Desfazer ' + ult.tipo.toLowerCase() : 'Desfazer', off: !ult, at: 'Ctrl+Z', fn: fazerDesfazer }, '-',
          { t: 'Selecionar tudo', at: 'Ctrl+A', fn: () => selecionar([...A.$('#icones').querySelectorAll('.ico')].map((d) => d._it)) }, '-',
          { t: 'Mostrar a Área de trabalho em Arquivos', fn: () => A.abrirJanela(A.APPS.computador, { unidade: PC, pasta: garantirPasta() }) }, { t: 'Abrir no terminal', fn: () => A.abrirJanela(A.APPS.terminal) }, '-',
          { t: 'Organizar ícones da área de trabalho', fn: limparGrade }, { t: 'Manter organizado', check: !!s.auto, fn: () => { gravarSt({ auto: !s.auto }); if (!s.auto) organizar(s.porSempre || 'nome'); else A.desenharIcones(); } },
          { t: 'Organizar por…', sub: () => [['nome', 'Nome'], ['nomeZA', 'Nome Z-A'], ['data', 'Modificado'], ['tipo', 'Tipo'], ['tam', 'Tamanho']].map(([kk, rr]) => ({ t: rr, radio: s.porSempre === kk, fn: () => organizar(kk, true) })) }, '-',
          { t: 'Tamanho dos ícones', sub: () => [['p', 'Pequeno'], ['m', 'Padrão'], ['g', 'Grande']].map(([kk, rr]) => ({ t: rr, radio: (s.tam || 'm') === kk, fn: () => { gravarSt({ tam: kk }); A.desenharIcones(); } })) },
          { t: 'Mudar plano de fundo…', fn: personalizar }, { t: 'Configurações de tela', fn: configExibicao }]);
        return;
      }
      abrirMenu(A, e, [{ t: 'Nova Pasta', at: '⇧⌘N', fn: () => novo('pasta', xy) }, '-', { t: 'Obter Informações', at: '⌘I', fn: () => { const x0 = X(); x0.sel.clear(); E() ? E().propriedades(x0, [{ pasta: true, nome: garantirPasta(), curto: garantirPasta() }]) : null; } }, '-',
        { t: 'Colar Item', off: !tem, at: '⌘V', fn: () => colar(celulaLivreXY(xy)) }, { t: ult ? 'Desfazer ' + ult.tipo : 'Desfazer', off: !ult, at: '⌘Z', fn: fazerDesfazer }, '-',
        { t: 'Mudar Fundo de Tela…', fn: personalizar }, '-',
        { t: 'Ordenar por', sub: () => [{ t: 'Nenhum', radio: !s.grade && !s.porSempre, fn: () => gravarSt({ grade: false, porSempre: null, auto: false }) }, { t: 'Ajustar à Grade', radio: !!s.grade && !s.porSempre, fn: () => { gravarSt({ grade: true, auto: false, porSempre: null }); limparGrade(); } }, '-'].concat([['nome', 'Nome'], ['tipo', 'Tipo'], ['data', 'Data de Modificação'], ['tam', 'Tamanho']].map(([kk, rr]) => ({ t: rr, radio: s.porSempre === kk, fn: () => { gravarSt({ auto: true }); organizar(kk, true); } }))) },
        { t: 'Limpar', fn: limparGrade }, { t: 'Limpar por', sub: () => [['nome', 'Nome'], ['tipo', 'Tipo'], ['data', 'Data de Modificação'], ['tam', 'Tamanho']].map(([kk, rr]) => ({ t: rr, fn: () => organizar(kk) })) },
        { t: 'Mostrar Opções de Visualização', at: '⌘J', fn: () => opcoesVisualizacaoMac() }]);
    }
    function opcoesVisualizacaoMac() {
      const j = A.abrirJanela({ titulo: 'Mesa', icone: '⚙️', w: 280, h: 300, multi: true, render(c) {
        const s = st(); c.innerHTML = '<div class="lin"><span style="width:110px">Tamanho do ícone:</span><input type="range" id="t" min="0" max="2" value="' + { p: 0, m: 1, g: 2 }[s.tam || 'm'] + '"></div><div class="lin"><span style="width:110px">Ordenar por:</span><select id="o"><option value="">Nenhum</option><option value="grade"' + (s.grade && !s.porSempre ? ' selected' : '') + '>Ajustar à Grade</option>' + [['nome', 'Nome'], ['tipo', 'Tipo'], ['data', 'Data de Modificação'], ['tam', 'Tamanho']].map(([kk, rr]) => '<option value="' + kk + '"' + (s.porSempre === kk ? ' selected' : '') + '>' + rr + '</option>').join('') + '</select></div><label class="lin"><input type="checkbox" id="m"' + (s.mostrar !== false ? ' checked' : '') + '> Mostrar itens na Mesa</label><div class="lin" style="justify-content:flex-end"><button class="btn p" id="ok">OK</button></div>';
        c.querySelector('#t').oninput = (e) => { gravarSt({ tam: ['p', 'm', 'g'][+e.target.value] }); A.desenharIcones(); };
        c.querySelector('#o').onchange = (e) => { const v = e.target.value; if (!v) gravarSt({ grade: false, porSempre: null, auto: false }); else if (v === 'grade') { gravarSt({ grade: true, porSempre: null, auto: false }); limparGrade(); } else { gravarSt({ auto: true }); organizar(v, true); } };
        c.querySelector('#m').onchange = (e) => { gravarSt({ mostrar: e.target.checked }); A.desenharIcones(); };
        c.querySelector('#ok').onclick = () => A.fecharJanela(j);
      } });
    }
    /* menu de um ícone (arquivo/pasta/lixeira); programas e atalhos: o de sempre + Excluir/Renomear */
    function menuIcone(e, it, nome) {
      if (it.k === 'lixeira365') { const n = LX() ? LX().listar(P, PC).length : 0; abrirMenu(A, e, [{ t: 'Abrir', fn: () => A.abrirItem(it) }, '-', { t: win ? 'Esvaziar Lixeira' : so === 'mac' ? 'Esvaziar Lixo' : 'Esvaziar lixeira', off: !n, fn: () => confirmar(win ? (n === 1 ? 'Tem certeza de que deseja excluir permanentemente este item?' : 'Tem certeza de que deseja excluir permanentemente estes ' + n + ' itens?') : 'Excluir permanentemente todos os itens da lixeira?', win ? 'Excluir Vários Itens' : 'Esvaziar', () => { LX().esvaziar(P, PC); A.desenharIcones(); }) }, '-', { t: 'Propriedades', fn: () => { const x0 = X(); x0.un = '#lix'; E().acao(x0, 'lix:props'); } }]); return true; }
      if (!it.arq) return false;
      const prog = E() ? E().progDe(PC, it.arq.nome) : null, x0 = X();
      abrirMenu(A, e, [{ t: 'Abrir', fn: () => abrir(it) }].concat(it.arq.pasta ? [{ t: 'Abrir em nova janela', fn: () => abrir(it) }] : [{ t: 'Abrir com', sub: () => [['bloco', '🗒️ Anotador'], ['documentos', '📝 Documento'], ['planilhas', '📊 Planilha'], ['navegador', '🌍 Navegador'], ['desenho', '✏️ Desenho'], ['visualizador365', '🖼️ Fotos']].filter(([p]) => A.APPS[p]).map(([p, r]) => ({ t: r, check: p === prog, fn: () => OSArquivos.abrirArquivo(A.ctxApp(), PC, it.arq.nome, p) })) }])
        .concat(['-', { t: 'Recortar', at: 'Ctrl+X', fn: () => copiar(true) }, { t: 'Copiar', at: 'Ctrl+C', fn: () => copiar(false) }, '-', { t: 'Criar atalho', fn: () => { const antes = A.atalhos(); A.gravarPC('atalhos', antes.concat([{ id: Math.random().toString(36).slice(2, 8), nome: it.arq.nome.split('/').pop() + (win ? ' - Atalho' : ''), icone: it.arq.pasta ? '📁' : '📄', alvo: { tipo: 'arquivo', unidade: PC, nome: it.arq.nome } }])); A.desenharIcones(); } },
          { t: win ? 'Excluir' : so === 'mac' ? 'Mover para o Lixo' : 'Mover para a lixeira', at: win ? 'Del' : so === 'mac' ? '⌘⌫' : 'Delete', fn: () => paraLixeira(selecionados().length ? selecionados() : [it]) }].concat(win ? [] : [{ t: 'Excluir permanentemente…', at: 'Shift+Delete', fn: () => paraLixeira(selecionados().length ? selecionados() : [it], true) }]).concat([{ t: 'Renomear', at: 'F2', fn: () => renomear(it) }, '-', { t: so === 'mac' ? 'Obter Informações' : 'Propriedades', fn: () => { if (E()) E().propriedades(x0, [{ pasta: it.arq.pasta, nome: it.arq.nome, curto: it.arq.nome.split('/').pop() }]); } }])));
      void nome; return true;
    }
    /* teclado na área de trabalho (foco no #raiz, fora das janelas) */
    function tecla(e) {
      if (e.target && e.target.closest && (e.target.closest('.jan') || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName))) return false;
      const k = e.key, s = selecionados(), ctrl = e.ctrlKey || e.metaKey;
      if (win && ctrl && e.altKey && /^Arrow/.test(k) && st().atalhosTec !== false) { girar({ ArrowUp: 0, ArrowRight: 90, ArrowDown: 180, ArrowLeft: 270 }[k], true); return true; }
      if (k === 'Delete' || (so === 'mac' && ctrl && k === 'Backspace')) { if (s.length) paraLixeira(s, e.shiftKey); return true; }
      if (k === 'F2' && s.length === 1) { renomear(s[0]); return true; }
      if (k === 'Enter' && s.length) { s.forEach((it) => (it.arq ? abrir(it) : A.abrirItem(it))); return true; }
      if (ctrl && /^z$/i.test(k)) { fazerDesfazer(); return true; }
      if (ctrl && /^c$/i.test(k)) { copiar(false); return true; } if (ctrl && /^x$/i.test(k)) { copiar(true); return true; }
      if (ctrl && /^v$/i.test(k)) { colar(ultimoClique ? celulaLivreXY(ultimoClique) : null); return true; }
      if (ctrl && /^a$/i.test(k)) { selecionar([...A.$('#icones').querySelectorAll('.ico')].map((d) => d._it)); return true; }
      return false;
    }
    A.raiz.addEventListener('mousedown', (e) => { if (!e.target.closest('.m365')) fecharMenus(A); if (!e.target.closest('.jan') && !e.target.closest('#barra') && e.target.closest('#desk')) { const r = A.raiz.getBoundingClientRect(), k = A.escala(); ultimoClique = [(e.clientX - r.left) / k, (e.clientY - r.top) / k]; try { A.raiz.focus({ preventScroll: true }); } catch (er) { /* ignora */ } if (!e.target.closest('.ico')) selecionar([]); } });
    setTimeout(aplicarTela, 0);
    return { itens, posicao, posicao375, esquecer375, classe, soltar, abrir, menuArea, menuIcone, tecla, aplicarTela, aposAjustar, garantirPasta, abrirMenu: (e, l) => abrirMenu(A, e, l), girar, st };
  }

  /* ═════════════ Lixeira (programa nos 3 sistemas) e visualizador de imagens ═════════════ */
  function registrar() {
    if (!window.OSComum || !OSComum.registrarApp) return false;
    OSComum.registrarApp('lixeira365', { titulo: 'Lixeira', icone: '🗑️', w: 820, h: 460, multi: false, render(c, j, extra, ctx) { if (window.Explorador363J) { Explorador363J.render(c, j, { unidade: '#lix' }, ctx); const tt = j.el.querySelector('.tt'); if (tt && ctx.CONF.so === 'mac') tt.textContent = 'Lixo'; } else c.textContent = 'Arquivos indisponível.'; } });
    OSComum.registrarApp('visualizador365', { titulo: 'Fotos', icone: '🖼️', w: 640, h: 480, multi: true, visivel: () => false, render(c, j, extra, ctx) {
      const { P } = ctx; extra = extra || {}; const un = extra.unidade, nome = extra.nome, txt = String(extra.texto || '');
      c.style.cssText += ';display:flex;flex-direction:column;padding:0;background:#1f1f1f;color:#eee';
      if (/\.zip$/i.test(nome || '')) { let z = {}; try { z = JSON.parse(txt) || {}; } catch (e) { z = {}; } const ks = Object.keys(z.arquivos || {}); c.innerHTML = '<div style="padding:14px;background:#fff;color:#111;height:100%">' + (ks.length ? ks.map((k) => '<div>📄 ' + esc(k) + '</div>').join('') : '<p>Esta pasta compactada está vazia.</p><p class="mut">Arraste arquivos para ela (no Arquivos) ou use "Extrair tudo" depois de adicionar.</p>') + '</div>'; return; }
      c.innerHTML = '<div style="display:flex;gap:6px;padding:5px 8px;background:#2b2b2b;font-size:12px;align-items:center"><span style="flex:1">' + esc(String(nome || '').split('/').pop()) + '</span><label>Pincel <input type="color" id="cor" value="#1e40af"></label><button class="btn" id="limpa">Limpar</button><button class="btn p" id="sal">💾 Salvar</button><span id="msg"></span></div><div style="flex:1;display:flex;align-items:center;justify-content:center;overflow:auto"><canvas id="cv" style="background:#fff;max-width:100%;max-height:100%;cursor:crosshair"></canvas></div>';
      const cv = c.querySelector('#cv'), g = cv.getContext('2d'), im = new Image();
      const base = () => { cv.width = 320; cv.height = 240; g.fillStyle = '#fff'; g.fillRect(0, 0, 320, 240); };
      if (/^data:image\//.test(txt)) { im.onload = () => { cv.width = im.naturalWidth; cv.height = im.naturalHeight; g.drawImage(im, 0, 0); }; im.src = txt; } else base();
      let des = false; const pt = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
      cv.addEventListener('mousedown', (e) => { des = true; const [x, y] = pt(e); g.beginPath(); g.moveTo(x, y); }); cv.addEventListener('mousemove', (e) => { if (!des) return; const [x, y] = pt(e); g.strokeStyle = c.querySelector('#cor').value; g.lineWidth = 3; g.lineCap = 'round'; g.lineTo(x, y); g.stroke(); }); window.addEventListener('mouseup', () => { des = false; });
      c.querySelector('#limpa').onclick = base;
      c.querySelector('#sal').onclick = () => { if (!un || !nome) { c.querySelector('#msg').textContent = 'Sem arquivo.'; return; } const r = P.salvarArquivo(un, nome, cv.toDataURL('image/png')); c.querySelector('#msg').textContent = r && r.ok ? '✔ salvo' : (r && r.motivo) || 'erro'; };
    } });
    return true;
  }
  (function tentar(n) { if (!registrar() && n < 100) setTimeout(() => tentar(n + 1), 300); })(0);

  window.OSDesk365 = { criar, abrirMenu, area: AREA, CSS };
})();
