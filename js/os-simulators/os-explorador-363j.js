/* =====================================================================================================================
 * js/os-simulators/os-explorador-363j.js — [363ª rodada, lote J] EXPLORADOR DE ARQUIVOS DOS 3 SISTEMAS (window.Explorador363J).
 *
 * Pedido (verbatim): "Em 'Arquivos' (na área de trabalho), no SO 'Raiz OS', verifique o contraste do fundo das partes da janela, algumas
 * partes estão muito claras e não dão contraste. Para os 3 sistemas, deve ser possível controlar as divisões da janela, de modo a diminuir
 * ou aumentar um lado da seção de exibição de cada parte da janela. Torne mais robusto o sistema de arquivos e essa janela de exploração.
 * Pesquise sobre a janela do explorador de arquivos: destaques, hover, campos, propriedades, sistemática, deslocamento de colunas, modos de
 * exibição dos arquivos e pastas e do layout da janela, informações escritas na parte de baixo da janela, titles, ícones na parte de cima
 * da janela, título da janela, botões, navegação. [...] Screenshot do explorador de arquivos do Windows 10 [...] Faça isso para os 3 sistemas."
 *
 * Causa do contraste: o 🗂️ Arquivos da 166ª usava as mesmas cores claras (#f6f8fb/#eef2f7) nos 3 sistemas, e o Raiz OS tem texto claro
 * no tema escuro — painel lateral e cabeçalho da tabela ficavam claros com texto quase branco. Divisões fixas (CSS) e uma só exibição.
 *
 * O que faz (substitui o programa "Arquivos" — OSComum.substituirApp('computador')):
 *  • Vitral OS (Explorador do Windows 10): faixa de abas Arquivo/Início/Compartilhar/Exibir (botões de cada uma), linha de endereço com
 *    ← → ↑ ⟳, "trilha" clicável (Este Computador › Disco Local (C:) › Documentos — clique no vazio para digitar o caminho) e a caixa
 *    "Pesquisar em …"; painel de navegação (Acesso rápido, Este Computador com as unidades e a árvore de pastas ▸/▾); painel de
 *    visualização/detalhes (Exibir › Painel de visualização); barra de status "N itens | 1 item selecionado 2,1 KB" com os botões
 *    Detalhes/Ícones grandes à direita.
 *  • Raiz OS (Arquivos/Nautilus do Ubuntu, tema Yaru): barra de cabeçalho com ‹ ›, caminho em "pílulas", 🔍, alternar grade/lista e ☰;
 *    barra lateral (Pasta pessoal, Documentos, Imagens…, unidades, Outros locais); seleção laranja; aviso flutuante "“x” selecionado (2 KB)".
 *    CONTRASTE: texto escuro (#3d3d3d) sobre fundos claros, laterais #ebebeb, seleção #e95420 com texto branco.
 *  • Pomar OS (Finder do macOS): barra com ‹ ›, título da pasta, botões de exibição (ícones/lista), busca; barra lateral Favoritos/Locais;
 *    seleção azul; barra de status "N itens, X GB disponíveis".
 *  • Nos 3: DIVISÕES ARRASTÁVEIS (painel lateral | lista | visualização; duplo clique volta ao padrão; fica gravado por sistema),
 *    COLUNAS (Nome, Data de modificação, Tipo, Tamanho) com largura arrastável e classificação ▲▼ clicando no título; modos Detalhes, Lista,
 *    Ícones médios, Ícones grandes e Blocos; hover e seleção (Ctrl e Shift para vários; Ctrl+A); teclado (Enter, Backspace / Alt+←, Alt+→,
 *    Alt+↑, Delete, F2, F5, Ctrl+C/X/V, setas); arrastar itens para uma pasta move; menu do botão direito (Abrir, Abrir com, Recortar,
 *    Copiar, Colar, Renomear, Excluir, Nova pasta, Novo documento, Propriedades; Exibir/Classificar por no fundo); janela Propriedades;
 *    "title" em todos os botões. Data de modificação: a hora guardada pelo PCOS.salvarArquivo (js/os-simulators/terminal-363j.js).
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (window.Explorador363J || !window.OSComum) return;
  const PREF_K = 'explorador363j';
  const pref = () => { try { return JSON.parse(localStorage.getItem(PREF_K) || '{}'); } catch (e) { return {}; } };
  const gravarPref = (so, patch) => { const p = pref(); p[so] = Object.assign({}, p[so] || {}, patch); try { localStorage.setItem(PREF_K, JSON.stringify(p)); } catch (e) { /* ignora */ } };
  const T = () => window.Terminal363J;
  const dd = (n) => String(n).padStart(2, '0');
  const fmtData = (d) => (d ? dd(d.getDate()) + '/' + dd(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + dd(d.getHours()) + ':' + dd(d.getMinutes()) : '');
  const tam = (b) => (b == null ? '' : b < 1024 ? b + ' bytes' : b < 1048576 ? Math.max(1, Math.round(b / 1024)) + ' KB' : (b / 1048576).toFixed(1).replace('.', ',') + ' MB');
  const tamCurto = (b) => (b < 1024 ? b + ' B' : (b / 1024).toFixed(1).replace('.', ',') + ' KB');
  const TIPOS = { txt: 'Documento de Texto', doc: 'Documento', docx: 'Documento', planilha: 'Planilha', csv: 'Arquivo CSV', html: 'Documento HTML', htm: 'Documento HTML', css: 'Folha de estilos CSS', js: 'Arquivo JavaScript', json: 'Arquivo JSON', png: 'Imagem PNG', jpg: 'Imagem JPEG', jpeg: 'Imagem JPEG', mp3: 'Áudio MP3', wav: 'Áudio WAV', zip: 'Pasta compactada', pdf: 'Documento PDF', bat: 'Arquivo em lotes' };

  const CSS = `
.ex3{display:flex;flex-direction:column;height:100%;font:12px "Segoe UI",system-ui,sans-serif;color:#1f1f1f;background:#fff;position:relative;user-select:none}
.ex3 button{font:inherit;cursor:pointer}
.ex3 .rib{display:flex;gap:0;background:#fff;border-bottom:1px solid #dadada}
.ex3 .rib .ab{border:0;background:none;padding:5px 14px;color:#1f1f1f}.ex3 .rib .ab:hover{background:#e5f3ff}.ex3 .rib .ab.on{border:1px solid #dadada;border-bottom-color:#f5f6f7;background:#f5f6f7;margin-bottom:-1px}
.ex3 .rib .ab.arq{background:#1979ca;color:#fff}.ex3 .rib .ab.arq:hover{background:#2a8ad4}
.ex3 .fx{display:none;gap:2px;padding:4px 6px;background:#f5f6f7;border-bottom:1px solid #dadada;flex-wrap:wrap;align-items:center}.ex3 .fx.on{display:flex}
.ex3 .fx button{border:1px solid transparent;background:none;padding:3px 7px;border-radius:2px;color:#1f1f1f;display:flex;flex-direction:column;align-items:center;min-width:52px;font-size:11px;gap:1px}.ex3 .fx button b{font-size:18px;font-weight:400}
.ex3 .fx button:hover{background:#e5f3ff;border-color:#cce8ff}.ex3 .fx button.on{background:#cce8ff;border-color:#99d1ff}.ex3 .fx .sep{width:1px;align-self:stretch;background:#dadada;margin:0 4px}
.ex3 .fx label{display:flex;gap:4px;align-items:center;font-size:11px;padding:0 6px}
.ex3 .end{display:flex;gap:4px;align-items:center;padding:4px 6px;border-bottom:1px solid #e5e5e5}
.ex3 .end .nb{border:0;background:none;width:26px;height:24px;border-radius:2px;color:#1f1f1f;font-size:14px}.ex3 .end .nb:hover:not(:disabled){background:#e5f3ff}.ex3 .end .nb:disabled{opacity:.35;cursor:default}
.ex3 .trilha{flex:1;display:flex;align-items:center;border:1px solid #d9d9d9;height:24px;padding:0 4px;overflow:hidden;white-space:nowrap;cursor:text;background:#fff}
.ex3 .trilha span.s{padding:2px 4px;cursor:pointer;border:1px solid transparent}.ex3 .trilha span.s:hover{background:#e5f3ff;border-color:#cce8ff}.ex3 .trilha span.c{color:#555;padding:0 1px;font-size:10px}
.ex3 .trilha input{flex:1;border:0;outline:0;font:inherit}
.ex3 .busca{width:180px;border:1px solid #d9d9d9;height:24px;padding:0 6px;font:inherit;outline:0}.ex3 .busca:focus{border-color:#0078d7}
.ex3 .corpo{flex:1;display:flex;min-height:0}
.ex3 .nav{overflow:auto;background:#fff;padding:4px 0;flex:none}
.ex3 .nav .n{display:flex;align-items:center;gap:4px;padding:2px 6px;white-space:nowrap;cursor:pointer;border:1px solid transparent}.ex3 .nav .n:hover{background:#e5f3ff}.ex3 .nav .n.sel{background:#cce8ff;border-color:#99d1ff}
.ex3 .nav .tw{width:12px;text-align:center;color:#666;font-size:9px;flex:none}.ex3 .nav .gr{padding:6px 8px 2px;color:#555;font-size:11px}
.ex3 .div{width:5px;cursor:col-resize;flex:none;background:linear-gradient(90deg,transparent 2px,#e5e5e5 2px,#e5e5e5 3px,transparent 3px)}.ex3 .div:hover,.ex3 .div.arr{background:#99d1ff55}
.ex3 .lista{flex:1;overflow:auto;position:relative;min-width:120px;outline:none}
.ex3 table{border-collapse:collapse;table-layout:fixed;min-width:100%}
.ex3 th{position:sticky;top:0;background:#fff;font-weight:400;color:#4c607a;text-align:left;padding:3px 6px;border-right:1px solid #e5e5e5;white-space:nowrap;overflow:hidden;cursor:default;z-index:1}
.ex3 th:hover{background:#d9ebf9}.ex3 th .rz{position:absolute;right:-3px;top:0;bottom:0;width:7px;cursor:col-resize}.ex3 th{position:sticky}.ex3 th span.o{color:#999;font-size:9px;margin-left:4px}
.ex3 td{padding:2px 6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#1f1f1f}.ex3 td.m{color:#6d6d6d}
.ex3 .it{border:1px solid transparent}.ex3 tr.it:hover td,.ex3 .grade .it:hover{background:#e5f3ff}
.ex3 tr.it.sel td,.ex3 .grade .it.sel{background:#cce8ff}.ex3 tr.it.sel td{border-top:1px solid #99d1ff;border-bottom:1px solid #99d1ff}.ex3 .grade .it.sel{border-color:#99d1ff}
.ex3 .lista{position:relative}.icd375{display:inline-block;text-align:center;line-height:1.1;vertical-align:middle}.icd375 svg{width:100%;height:auto}
/* [375ª J] três estados: ponteiro em cima; selecionado e ativo (contorno e fundo transparente); selecionado sem o foco (só o contorno) */
.ex3 .sec365 .it{border:1px solid transparent}.ex3 .sec365 .it:hover{background:rgba(0,120,215,.10);border-color:rgba(0,120,215,.22)}.ex3 .sec365 .it.sel{background:rgba(0,120,215,.24);border-color:#4ba3e8}.ex3 .sec365 .it.sel:hover{background:rgba(0,120,215,.32)}
.jan:not(.foco) .ex3 .it.sel,.ex3 .semfoco375 .it.sel,.jan:not(.foco) .ex3 tr.it.sel td,.ex3 .semfoco375 tr.it.sel td{background:transparent!important}.jan:not(.foco) .ex3 .sec365 .it.sel,.ex3 .semfoco375 .it.sel,.jan:not(.foco) .ex3 .grade .it.sel{border-color:#7a8a9a!important}
.ex3 .it.cort{opacity:.5}.ex3 .it.alvo td,.ex3 .grade .it.alvo{background:#cce8ff!important;outline:1px dashed #0078d7}
.ex3 .grade{display:flex;flex-wrap:wrap;align-content:flex-start;gap:2px;padding:6px}
.ex3 .grade .it{display:flex;flex-direction:column;align-items:center;text-align:center;padding:4px;word-break:break-word;cursor:default}
.ex3 .grade.med .it{width:84px}.ex3 .grade.med .ic{font-size:32px}.ex3 .grade.gr .it{width:118px}.ex3 .grade.gr .ic{font-size:58px}
.ex3 .grade.lst{flex-direction:column;flex-wrap:wrap;height:calc(100% - 12px)}.ex3 .grade.lst .it{flex-direction:row;width:200px;text-align:left;gap:4px;padding:1px 4px}.ex3 .grade.lst .ic{font-size:14px}
.ex3 .grade.blc .it{flex-direction:row;width:230px;text-align:left;gap:8px;padding:4px 6px}.ex3 .grade.blc .ic{font-size:36px}.ex3 .grade.blc small{display:block;color:#6d6d6d}
.ex3 .vazio{padding:18px;color:#6d6d6d;text-align:center}
.ex3 .prev{overflow:auto;padding:10px;border-left:0;background:#fff;flex:none;font-size:12px}
.ex3 .prev .gi{font-size:60px;text-align:center}.ex3 .prev pre{white-space:pre-wrap;font:11px Consolas,monospace;background:#fafafa;border:1px solid #eee;padding:6px;max-height:60%;overflow:auto}
.ex3 .prev dl{display:grid;grid-template-columns:auto 1fr;gap:3px 8px;margin:8px 0}.ex3 .prev dt{color:#6d6d6d}.ex3 .prev dd{margin:0;word-break:break-word}
.ex3 .sts{display:flex;align-items:center;gap:14px;padding:2px 8px;border-top:1px solid #f0f0f0;color:#1f1f1f;height:22px}.ex3 .sts .esp{flex:1}
.ex3 .sts button{border:1px solid transparent;background:none;width:22px;height:18px;padding:0;font-size:12px}.ex3 .sts button.on{border-color:#99d1ff;background:#cce8ff}
.ex3 .cm{position:absolute;z-index:20;background:#f2f2f2;border:1px solid #ccc;box-shadow:2px 3px 8px rgba(0,0,0,.25);padding:2px 0;min-width:200px}
.ex3 .cm .i{padding:4px 22px 4px 28px;position:relative;white-space:nowrap}.ex3 .cm .i:hover{background:#91c9f7}.ex3 .cm .i.off{color:#999;pointer-events:none}.ex3 .cm .i b{position:absolute;left:6px;font-weight:400}.ex3 .cm hr{border:0;border-top:1px solid #ccc;margin:2px 4px}
.ex3 .cm .i.sub::after{content:'›';position:absolute;right:8px}
.ex3 .flut{position:absolute;right:10px;bottom:8px;background:#fff;border:1px solid #cdc7c2;border-radius:6px;padding:4px 10px;box-shadow:0 1px 3px rgba(0,0,0,.2);color:#3d3d3d;display:none}
/* ── Raiz OS: Arquivos do Ubuntu (Yaru) ── */
.ex3.unix{font:13px Ubuntu,"DejaVu Sans",sans-serif;color:#3d3d3d;background:#fafafa}
.ex3.unix .hb{display:flex;align-items:center;gap:6px;padding:6px 8px;background:#ebebeb;border-bottom:1px solid #d6d1cd}
.ex3.unix .hb button{background:#fff;border:1px solid #cdc7c2;border-radius:5px;height:28px;min-width:30px;color:#3d3d3d}.ex3.unix .hb button:hover:not(:disabled){background:#f6f5f4}.ex3.unix .hb button:disabled{opacity:.4}.ex3.unix .hb button.on{background:#d6d1cd}
.ex3.unix .trilha{border:1px solid #cdc7c2;border-radius:5px;height:28px;background:#fff;gap:2px}.ex3.unix .trilha span.s{border-radius:4px;color:#3d3d3d}.ex3.unix .trilha span.s:hover{background:#ebebeb;border-color:transparent}.ex3.unix .trilha span.s.at{font-weight:bold}.ex3.unix .trilha span.c{color:#888}
.ex3.unix .busca{border-radius:5px;border-color:#cdc7c2;height:28px}
.ex3.unix .nav{background:#ebebeb;color:#3d3d3d;padding:6px 0}.ex3.unix .nav .n{padding:5px 12px;border:0;border-radius:0}.ex3.unix .nav .n:hover{background:#dcdcdc}.ex3.unix .nav .n.sel{background:#e95420;color:#fff}.ex3.unix .nav .gr{color:#7a7a7a}
.ex3.unix .div{background:linear-gradient(90deg,transparent 2px,#d6d1cd 2px,#d6d1cd 3px,transparent 3px)}
.ex3.unix th{background:#fafafa;color:#3d3d3d;font-weight:bold;border-right:0;border-bottom:1px solid #e0e0e0}.ex3.unix th:hover{background:#efefef}
.ex3.unix td{color:#3d3d3d;padding:5px 8px}.ex3.unix td.m{color:#6a6a6a}.ex3.unix .lista{background:#fafafa}
.ex3.unix tr.it:hover td,.ex3.unix .grade .it:hover{background:#ececec}.ex3.unix tr.it.sel td,.ex3.unix .grade .it.sel{background:#e95420;color:#fff;border-color:transparent}.ex3.unix tr.it.sel td.m{color:#fff}
.ex3.unix .grade .it{border-radius:6px}.ex3.unix .prev{background:#fafafa;color:#3d3d3d}.ex3.unix .flut{display:block}
.ex3.unix .cm{background:#fff;border-radius:8px;border-color:#d6d1cd;padding:4px}.ex3.unix .cm .i{border-radius:5px}.ex3.unix .cm .i:hover{background:#ebebeb}
/* ── Pomar OS: Finder ── */
.ex3.mac{font:13px -apple-system,"Helvetica Neue","DejaVu Sans",sans-serif;color:#1d1d1f}
.ex3.mac .hb{display:flex;align-items:center;gap:6px;padding:6px 10px;background:#ececec;border-bottom:1px solid #d1d1d1}
.ex3.mac .hb button{background:none;border:0;border-radius:5px;height:26px;min-width:28px;color:#555;font-size:14px}.ex3.mac .hb button:hover:not(:disabled){background:#dcdcdc}.ex3.mac .hb button:disabled{opacity:.35}.ex3.mac .hb button.on{background:#d4d4d4}
.ex3.mac .hb .tit{font-weight:600;flex:1}.ex3.mac .busca{border-radius:6px;border:1px solid #cfcfcf;height:24px}
.ex3.mac .nav{background:#e8e6e6;padding:8px 0}.ex3.mac .nav .gr{color:#8a8a8a;font-weight:600;font-size:11px;padding:8px 12px 2px}.ex3.mac .nav .n{padding:3px 12px;border:0;margin:0 6px;border-radius:5px}.ex3.mac .nav .n:hover{background:#dad8d8}.ex3.mac .nav .n.sel{background:#d0cfcf}
.ex3.mac .div{background:linear-gradient(90deg,transparent 2px,#d1d1d1 2px,#d1d1d1 3px,transparent 3px)}
.ex3.mac th{background:#fff;color:#555;border-right:1px solid #e3e3e3;border-bottom:1px solid #e3e3e3;font-weight:400}.ex3.mac td{padding:3px 8px}
.ex3.mac tbody tr.it:nth-child(even) td{background:#f4f5f5}.ex3.mac tr.it:hover td{background:#eaeaea}.ex3.mac tr.it.sel td,.ex3.mac .grade .it.sel{background:#0063e1!important;color:#fff;border-color:transparent}.ex3.mac tr.it.sel td.m{color:#fff}
.ex3.mac .grade .it{border-radius:6px}.ex3.mac .grade .it.sel .nm{background:#0063e1;color:#fff;border-radius:4px;padding:0 3px}.ex3.mac .grade .it.sel{background:#e4e4e4!important;color:#1d1d1f}
.ex3.mac .sts{justify-content:center;color:#6e6e6e;background:#f6f6f6;border-top:1px solid #d8d8d8;font-size:11px}
.ex3.mac .cm{background:#f4f4f4;border-radius:7px;padding:4px}.ex3.mac .cm .i{border-radius:4px}.ex3.mac .cm .i:hover{background:#0063e1;color:#fff}
`;
  const ICO_PASTA = '📁';
  const icone = (it) => (it.pasta ? ICO_PASTA : (window.OSArquivos && OSArquivos.ICONE ? OSArquivos.ICONE(it.nome) : '📄'));
  const extDe = (n) => { const m = String(n).toLowerCase().match(/\.([a-z0-9]+)$/); return m ? m[1] : ''; };
  const tipoDe = (it, so) => (it.pasta ? (so === 'mac' ? 'Pasta' : so === 'unix' ? 'Pasta' : 'Pasta de arquivos') : TIPOS[extDe(it.nome)] || (extDe(it.nome) ? 'Arquivo ' + extDe(it.nome).toUpperCase() : 'Arquivo'));

  function render(c, j, extra, ctx) {
    const { P, PC, esc } = ctx, so = ctx.CONF.so, win = so === 'win', pr = Object.assign({ nav: win ? 190 : 170, prev: 230, modo: win ? 'detalhes' : so === 'mac' ? 'medios' : 'grandes', cols: { nome: 230, data: 130, tipo: 140, tam: 80 }, prevOn: false, navOn: true, ord: 'nome', desc: false, ext: true, ocultos: false }, pref()[so] || {});
    let un = (extra && extra.unidade) || (win && window.Explorador365 ? '#pc' : PC), pasta = (extra && extra.pasta) || '', sel = new Set(), ancora = null, area = null, busca = '', aba = null, expand = new Set(window.Explorador365 && win ? ['#ar', '#pc'] : ['u:' + PC]);
    const hist = [], fut = [];
    c.style.padding = '0'; c.style.position = 'relative';
    c.innerHTML = '<style>' + CSS + '</style><div class="ex3 ' + so + '" tabindex="0"></div>'; const R = c.querySelector('.ex3');
    const us = () => P.unidades(PC), uAt = () => us().find((x) => x.id === un) || us()[0];
    const E = window.Explorador365, rotU = (u) => (E && (E.prefPC(PC).rotulos || {})[u.id]) || null;   /* [365ª] Este Computador, Rede, Lixeira, Propriedades (os-explorador-365.js) */
    const nomeU = (u) => (win ? (rotU(u) || (u.tipo === 'pendrive' ? (u.rotulo || 'Unidade USB') : u.id === PC ? 'Disco Local' : u.rotulo)) + ' (' + u.letra + ')' : rotU(u) ? rotU(u) : so === 'mac' ? (u.id === PC ? 'Macintosh HD' : u.rotulo || 'SEM TÍTULO') : (u.id === PC ? 'Pasta pessoal' : u.rotulo || 'Pendrive'));
    const itens = () => {
      if (E && E.esp(X)) { const b0 = busca.trim().toLowerCase(); return E.itens(X).filter((it) => !b0 || String(it.curto).toLowerCase().includes(b0)); }
      const T3 = T(), cont = T3 ? T3.conteudo(P, un, pasta) : { pastas: [], arqs: [] }, b = busca.trim().toLowerCase();
      let l;
      if (b) { l = []; P.arquivos(un).forEach((a) => { if (pasta && a.nome.indexOf(pasta + '/') !== 0) return; const curto = a.nome.split('/').pop(); if (curto !== '.pasta' && !/^\.(Lixeira365|Versoes365)\//.test(a.nome) && curto.toLowerCase().includes(b)) l.push({ nome: a.nome, curto, tam: a.tam, local: a.nome.split('/').slice(0, -1).join('/') }); }); }
      else l = cont.pastas.map((p) => ({ pasta: true, nome: (pasta ? pasta + '/' : '') + p, curto: p })).concat(cont.arqs.map((x) => ({ nome: x.caminho, curto: x.nome, tam: x.tam })));
      l.forEach((it) => { if (it.esp) return; it.data = T3 ? T3.dataDe(un, it.nome) : null; it.tipo = tipoDe(it, so); });
      /* [375ª J] "ao se clicar em 'Área de trabalho', deve aparecer os itens dela (o que está na área de trabalho)": além dos arquivos da pasta, os programas e atalhos que estão lá */
      if (un === PC && E && pasta === E.pastaDesk(P, PC) && ctx.itensDesk375) ctx.itensDesk375().forEach(({ it, rot }) => { if (!it || it.arq || (b && !rot.toLowerCase().includes(b))) return; l.push({ esp: 'desk375', nome: '#d:' + it.k, curto: rot, tipo: it.k === 'lixeira365' ? 'Pasta do sistema' : 'Atalho', icd: it.ic || (it.app && it.app.icone) || '📄', abrir: () => (it.k === 'lixeira365' && E ? ir('#lix', '') : it.k === 'computador' ? ir('#pc', '') : ctx.abrirItemDesk375(it)) }); });
      const k = pr.ord, s = pr.desc ? -1 : 1;
      l.sort((a, b2) => (!!a.pasta !== !!b2.pasta ? (a.pasta ? -1 : 1) : s * (k === 'data' ? (a.data || 0) - (b2.data || 0) : k === 'tam' ? (a.tam || 0) - (b2.tam || 0) : k === 'tipo' ? a.tipo.localeCompare(b2.tipo, 'pt') || a.curto.localeCompare(b2.curto, 'pt') : a.curto.localeCompare(b2.curto, 'pt', { numeric: true }))));
      return l;
    };
    const mostraNome = (it) => (it.pasta || pr.ext ? it.curto : it.curto.replace(/\.[^.]+$/, ''));
    function ir(u, p, semHist) { if (!semHist) { hist.push([un, pasta]); fut.length = 0; } un = u; pasta = p || ''; if (E) E.visitou(X, u, pasta); sel.clear(); ancora = null; busca = ''; if (u === un) expandirAte(); desenhar(); }
    function expandirAte() { expand.add('u:' + un); let acc = ''; pasta.split('/').filter(Boolean).forEach((p) => { acc = acc ? acc + '/' + p : p; expand.add(un + '|' + acc); }); }
    function voltar() { const h = hist.pop(); if (!h) return; fut.push([un, pasta]); un = h[0]; pasta = h[1]; sel.clear(); desenhar(); }
    function avancar() { const h = fut.pop(); if (!h) return; hist.push([un, pasta]); un = h[0]; pasta = h[1]; sel.clear(); desenhar(); }
    function subir() { if (pasta) ir(un, pasta.split('/').slice(0, -1).join('/')); }
    const salvarPr = (patch) => { Object.assign(pr, patch); gravarPref(so, patch); };
    const caminhoU = (u0, p) => { const u = us().find((x) => x.id === u0) || uAt(); if (String(u0)[0] === '#') return E ? E.rotuloLugar(X, u0) : u0; return win ? u.letra + '\\' + String(p || '').split('/').filter(Boolean).join('\\') : (so === 'mac' ? (u.id === PC ? '/Users/usuario' : '/Volumes/' + (u.rotulo || 'USB')) : (u.id === PC ? '/home/usuario' : '/media/usuario/' + (u.rotulo || 'USB'))) + (p ? '/' + p : ''); };
    const X = { get un() { return un; }, get pasta() { return pasta; }, sel, expand, get R() { return R; }, P, PC, ctx, so, pr, ir: (u, p) => ir(u, p), desenhar: () => desenhar(), us, nomeU, tipoDe: (it) => tipoDe(it, so), caminhoU, menu: (e, o) => menu(e, o), confirmar: (m, t, ok) => confirmar(m, t, ok), pedir: (t, v, ok) => pedir(t, v, ok), selecionados: () => selecionados(), abrirArq: (u, n, prog) => { if (E) E.abriuArquivo(X, u, n); if (window.OSArquivos) OSArquivos.abrirArquivo(ctx, u, n, prog || (E ? E.progDe(u, n) : undefined)); }, secFech: null, desfazer: null };
    const icx = (it, px) => (it.icd ? '<span class="icd375" style="font-size:' + Math.round(px * 0.82) + 'px;width:' + px + 'px">' + it.icd + '</span>' : E ? E.icone(X, it, px) : icone(it));

    /* ── cabeçalho (por sistema) ── */
    function htmlTopo() {
      const u = uAt(); const nomeP = E && E.esp(X) ? E.rotuloLugar(X, un) : pasta ? pasta.split('/').pop() : nomeU(u);
      const espc = E && E.esp(X), segs = espc ? [[E.rotuloLugar(X, un), un === '#pc' ? null : '#esp']] : (win ? [['Este Computador', null]] : []).concat([[nomeU(u), '']]).concat(pasta.split('/').filter(Boolean).map((p, i, a) => [p, a.slice(0, i + 1).join('/')]));
      const trilha = '<div class="trilha" title="Clique no espaço vazio para digitar o caminho">' + (win ? '<span>' + (E ? (espc ? (un === '#lix' ? E.ICO.lixeira(16) : un === '#rede' ? E.ICO.rede(16) : un === '#ar' ? E.ICO.rapido(16) : E.ICO.pc(16)) : E.ICO.pc(16)) : '🖴') + '</span>' : '') + segs.map(([n, p], i) => '<span class="s' + (i === segs.length - 1 ? ' at' : '') + '" data-p="' + (p == null ? '#pc' : esc(p)) + '" title="' + esc(n) + '">' + esc(n) + '</span>' + (i < segs.length - 1 ? '<span class="c">' + (win ? '›' : '/') + '</span>' : '')).join('') + '</div>';
      const bus = '<input class="busca" placeholder="' + (win ? 'Pesquisar em ' + esc(nomeP) : 'Pesquisar') + '" value="' + esc(busca) + '" title="Pesquisar nesta pasta e nas subpastas">';
      if (win) {
        const ABAS = { inicio: [['copiar', '📄', 'Copiar', 'Copiar (Ctrl+C)'], ['recortar', '✂️', 'Recortar', 'Recortar (Ctrl+X)'], ['colar', '📋', 'Colar', 'Colar (Ctrl+V)'], 'sep', ['excluir', '❌', 'Excluir', 'Excluir (Delete)'], ['renomear', '✏️', 'Renomear', 'Renomear (F2)'], 'sep', ['novapasta', '📁', 'Nova pasta', 'Nova pasta (Ctrl+Shift+N)'], ['novoitem', '📄', 'Novo item', 'Novo documento de texto'], 'sep', ['props', '🔧', 'Propriedades', 'Propriedades (Alt+Enter)'], ['abrir', '📂', 'Abrir', 'Abrir (Enter)'], 'sep', ['tudo', '☑️', 'Selecionar tudo', 'Selecionar tudo (Ctrl+A)'], ['nada', '⬜', 'Limpar seleção', 'Limpar seleção']],
          compart: [['imprimir', '🖨️', 'Imprimir', 'Imprimir o arquivo selecionado'], ['atalho', '↗️', 'Atalho', 'Criar atalho na área de trabalho'], ['email', '✉️', 'Email', 'Enviar por email (não disponível no simulador)']],
          exibir: [['navOn', '🗂️', 'Painel de navegação', 'Mostra/oculta o painel de navegação'], ['prevOn', '🖼️', 'Painel de visualização', 'Mostra/oculta o painel de visualização e detalhes'], 'sep', ['m:grandes', '🔲', 'Ícones grandes', 'Ícones grandes'], ['m:medios', '▫️', 'Ícones médios', 'Ícones médios'], ['m:lista', '☰', 'Lista', 'Lista'], ['m:detalhes', '▤', 'Detalhes', 'Detalhes'], ['m:blocos', '▦', 'Blocos', 'Blocos'], 'sep', ['ordenar', '⇅', 'Classificar por', 'Classificar por nome, data, tipo ou tamanho'], 'sep', 'ext', 'oc'] };
        const AW = E && E.abasWin(X); if (AW) Object.assign(ABAS, AW.botoes); const TABS = AW ? AW.abas : [['inicio', 'Início', 'Copiar, colar, excluir, renomear, nova pasta, propriedades'], ['compart', 'Compartilhar', 'Imprimir e atalhos'], ['exibir', 'Exibir', 'Painéis, layout, classificação, extensões']];
        if (aba && !TABS.some((t2) => t2[0] === aba)) aba = null;
        const fx = (k) => '<div class="fx' + (aba === k ? ' on' : '') + '" data-fx="' + k + '">' + ABAS[k].map((b) => (b === 'sep' ? '<span class="sep"></span>' : b === 'ext' ? '<label title="Mostra a extensão (.txt, .doc…) dos nomes"><input type="checkbox" data-op="ext"' + (pr.ext ? ' checked' : '') + '> Extensões de nomes de arquivos</label>' : b === 'oc' ? '<label title="Mostra os arquivos internos (.pasta)"><input type="checkbox" data-op="ocultos"' + (pr.ocultos ? ' checked' : '') + '> Itens ocultos</label>' : '<button data-ac="' + b[0] + '" title="' + esc(b[3]) + '" class="' + ((b[0] === 'navOn' && pr.navOn) || (b[0] === 'prevOn' && pr.prevOn) || (b[0] === 'm:' + pr.modo) ? 'on' : '') + '"><b>' + b[1] + '</b>' + esc(b[2]) + '</button>')).join('') + '</div>';
        return '<div class="rib"><button class="ab arq" data-aba="arquivo" title="Abrir nova janela, ajuda e fechar">Arquivo</button>' + TABS.map((t2) => '<button class="ab' + (aba === t2[0] ? ' on' : '') + (t2[0] === 'lixeira' || t2[0] === 'computador' ? ' ctx365' : '') + '" data-aba="' + t2[0] + '" title="' + esc(t2[2] || t2[1]) + '">' + esc(t2[1]) + '</button>').join('') + '</div>' + TABS.map((t2) => fx(t2[0])).join('')
          + '<div class="end"><button class="nb" data-ac="voltar" title="Voltar (Alt+Seta para a esquerda)"' + (hist.length ? '' : ' disabled') + '>←</button><button class="nb" data-ac="avancar" title="Avançar (Alt+Seta para a direita)"' + (fut.length ? '' : ' disabled') + '>→</button><button class="nb" data-ac="subir" title="Até ' + esc(pasta ? (pasta.split('/').slice(-2, -1)[0] || nomeU(u)) : 'Este Computador') + ' (Alt+Seta para cima)"' + (pasta ? '' : ' disabled') + '>↑</button>' + trilha + '<button class="nb" data-ac="atualizar" title="Atualizar (F5)">⟳</button>' + bus + '</div>';
      }
      if (so === 'unix') return '<div class="hb"><button data-ac="voltar" title="Voltar (Alt+←)"' + (hist.length ? '' : ' disabled') + '>‹</button><button data-ac="avancar" title="Avançar (Alt+→)"' + (fut.length ? '' : ' disabled') + '>›</button>' + trilha + bus + '<button data-ac="m:' + (pr.modo === 'detalhes' ? 'grandes' : 'detalhes') + '" title="' + (pr.modo === 'detalhes' ? 'Exibir itens como grade de ícones' : 'Exibir itens como lista') + '">' + (pr.modo === 'detalhes' ? '▦' : '☰') + '</button><button data-ac="menu" title="Menu principal: nova pasta, colar, selecionar tudo, mostrar ocultos, ordenar">☰</button></div>';
      return '<div class="hb"><button data-ac="voltar" title="Voltar"' + (hist.length ? '' : ' disabled') + '>‹</button><button data-ac="avancar" title="Avançar"' + (fut.length ? '' : ' disabled') + '>›</button><span class="tit">' + esc(nomeP) + '</span><button data-ac="m:medios" class="' + (pr.modo === 'medios' || pr.modo === 'grandes' ? 'on' : '') + '" title="Ver como ícones">▦</button><button data-ac="m:detalhes" class="' + (pr.modo === 'detalhes' ? 'on' : '') + '" title="Ver como lista">☰</button><button data-ac="m:lista" class="' + (pr.modo === 'lista' ? 'on' : '') + '" title="Ver em colunas (lista)">⫴</button><button data-ac="ordenar" title="Agrupar e ordenar">⇅</button><button data-ac="menu" title="Ações: nova pasta, colar, propriedades">⋯</button>' + bus + '</div>';
    }
    function htmlNav() {
      if (!pr.navOn) return '';
      const L = [], U = us(), base = (u) => P.arquivos(u.id);
      const no = (u, dir, nivel) => { const T3 = T(); const cont = T3 ? T3.conteudo(P, u.id, dir) : { pastas: [] }; cont.pastas.filter((p) => !/^\./.test(p)).forEach((p) => { const cam = (dir ? dir + '/' : '') + p, k = u.id + '|' + cam, tem = T3 && T3.conteudo(P, u.id, cam).pastas.length; L.push('<div class="n' + (u.id === un && cam === pasta ? ' sel' : '') + '" data-u="' + esc(u.id) + '" data-p="' + esc(cam) + '" style="padding-left:' + (8 + nivel * 14) + 'px" title="' + esc(cam) + '"><span class="tw" data-tw="' + esc(k) + '">' + (tem ? (expand.has(k) ? '▾' : '▸') : '') + '</span>' + ICO_PASTA + ' ' + esc(p) + '</div>'); if (expand.has(k)) no(u, cam, nivel + 1); }); };
      if (win && E) L.push(E.navWin(X));
      else if (win) {
        L.push('<div class="gr">⭐ Acesso rápido</div>'); ['Documentos', 'Imagens', 'Downloads', 'Área de Trabalho'].forEach((p) => { if (T() && T().conteudo(P, PC, '').pastas.includes(p)) L.push('<div class="n' + (un === PC && pasta === p ? ' sel' : '') + '" data-u="' + esc(PC) + '" data-p="' + esc(p) + '" title="' + esc(p) + '"><span class="tw"></span>' + (p === 'Imagens' ? '🖼️' : p === 'Downloads' ? '⬇️' : p === 'Documentos' ? '📄' : '🖥️') + ' ' + esc(p) + ' <span style="color:#999">📌</span></div>'); });
        L.push('<div class="gr">💻 Este Computador</div>');
        U.forEach((u) => { const k = 'u:' + u.id; L.push('<div class="n' + (u.id === un && !pasta ? ' sel' : '') + '" data-u="' + esc(u.id) + '" data-p="" title="' + esc(nomeU(u)) + '"><span class="tw" data-tw="' + esc(k) + '">' + (expand.has(k) ? '▾' : '▸') + '</span>' + (u.tipo === 'pendrive' ? '💾' : u.tipo === 'rede' ? '🌐' : u.tipo === 'optico' ? '💿' : '🖴') + ' ' + esc(nomeU(u)) + '</div>'); if (expand.has(k)) no(u, '', 1); void base; });
        L.push('<div class="gr">🌐 Rede</div>');
      } else if (so === 'unix') {
        L.push('<div class="n' + (un === PC && !pasta ? ' sel' : '') + '" data-u="' + esc(PC) + '" data-p=""><span class="tw"></span>🏠 Pasta pessoal</div>');
        (T() ? T().conteudo(P, PC, '').pastas : []).filter((p) => !/^\./.test(p)).forEach((p) => L.push('<div class="n' + (un === PC && pasta === p ? ' sel' : '') + '" data-u="' + esc(PC) + '" data-p="' + esc(p) + '"><span class="tw"></span>' + ICO_PASTA + ' ' + esc(p) + '</div>'));
        U.filter((u) => u.id !== PC).forEach((u) => L.push('<div class="n' + (u.id === un && !pasta ? ' sel' : '') + '" data-u="' + esc(u.id) + '" data-p=""><span class="tw"></span>' + (u.tipo === 'pendrive' ? '💾' : '🖴') + ' ' + esc(nomeU(u)) + ' <span title="Ejetar">⏏</span></div>'));
        if (E) L.push(E.navExtra(X)); else L.push('<div class="n" data-ac="outros"><span class="tw"></span>➕ Outros locais</div>');
      } else {
        L.push('<div class="gr">Favoritos</div>', '<div class="n" data-ac="recentes"><span class="tw"></span>🕘 Recentes</div>', '<div class="n" data-ac="apps"><span class="tw"></span>🅰️ Aplicativos</div>');
        (T() ? T().conteudo(P, PC, '').pastas : []).filter((p) => !/^\./.test(p)).forEach((p) => L.push('<div class="n' + (un === PC && pasta === p ? ' sel' : '') + '" data-u="' + esc(PC) + '" data-p="' + esc(p) + '"><span class="tw"></span>' + ICO_PASTA + ' ' + esc(p) + '</div>'));
        L.push('<div class="gr">Locais</div>'); if (E) L.push(E.navExtra(X)); U.forEach((u) => L.push('<div class="n' + (u.id === un && !pasta ? ' sel' : '') + '" data-u="' + esc(u.id) + '" data-p=""><span class="tw"></span>' + (u.tipo === 'pendrive' ? '💾' : '💽') + ' ' + esc(nomeU(u)) + '</div>'));
      }
      return '<div class="nav" style="width:' + pr.nav + 'px" title="">' + L.join('') + '</div><div class="div" data-div="nav" title="Arraste para mudar a largura do painel (duplo clique: padrão)"></div>';
    }
    function htmlLista(l) {
      if (E && E.esp(X)) return E.lista(X, l);
      if (!l.length) return '<div class="vazio">' + (busca ? 'Nenhum item corresponde à sua pesquisa.' : win ? 'Esta pasta está vazia.' : so === 'unix' ? '📂<br>A pasta está vazia' : 'Pasta vazia') + '</div>';
      const cls = (it, i) => 'it' + (sel.has(it.nome) ? ' sel' : '') + (area && area.cortar && area.un === un && area.nomes.includes(it.nome) ? ' cort' : '');
      if (pr.modo === 'detalhes') {
        const C = pr.cols, ord = (k) => (pr.ord === k ? '<span class="o">' + (pr.desc ? '▼' : '▲') + '</span>' : '');
        const th = (k, rot) => '<th data-ord="' + k + '" style="width:' + C[k] + 'px" title="Classificar por ' + rot.toLowerCase() + '">' + rot + ord(k) + '<span class="rz" data-rz="' + k + '" title="Arraste para mudar a largura da coluna"></span></th>';
        return '<table><thead><tr>' + th('nome', 'Nome') + th('data', 'Data de modificação') + th('tipo', 'Tipo') + th('tam', 'Tamanho') + '</tr></thead><tbody>' + l.map((it, i) => '<tr class="' + cls(it, i) + '" data-i="' + i + '" draggable="true" title="' + esc(it.curto + (it.local != null ? '\nLocal: ' + it.local : '') + '\nTipo: ' + it.tipo + (it.pasta ? '' : '\nTamanho: ' + tam(it.tam)) + (it.data ? '\nData de modificação: ' + fmtData(it.data) : '')) + '"><td>' + icx(it, 16) + ' ' + esc(mostraNome(it)) + '</td><td class="m">' + fmtData(it.data) + '</td><td class="m">' + esc(it.tipo) + '</td><td class="m" style="text-align:right">' + (it.pasta ? '' : tam(it.tam)) + '</td></tr>').join('') + '</tbody></table>';
      }
      const g = { grandes: 'gr', medios: 'med', lista: 'lst', blocos: 'blc' }[pr.modo] || 'med';
      return '<div class="grade ' + g + '">' + l.map((it, i) => '<div class="' + cls(it, i) + '" data-i="' + i + '" draggable="true" title="' + esc(it.curto + '\nTipo: ' + it.tipo + (it.pasta ? '' : '\nTamanho: ' + tam(it.tam)) + (it.data ? '\nData de modificação: ' + fmtData(it.data) : '')) + '"><span class="ic">' + icx(it, { gr: 72, med: 40, lst: 16, blc: 40 }[g] || 32) + '</span><span><span class="nm">' + esc(mostraNome(it)) + '</span>' + (g === 'blc' ? '<small>' + esc(it.tipo) + '</small><small>' + (it.pasta ? '' : tam(it.tam)) + '</small>' : '') + '</span></div>').join('') + '</div>';
    }
    function htmlPrev(l) {
      if (!pr.prevOn) return '';
      const s = l.filter((it) => sel.has(it.nome)); let h;
      if (s.length === 1) { const it = s[0], a = !it.pasta && P.arquivos(un).find((x) => x.nome === it.nome); h = '<div class="gi">' + icx(it, 64) + '</div><b>' + esc(it.curto) + '</b><div class="m">' + esc(it.tipo) + '</div><dl><dt>Data de modificação</dt><dd>' + fmtData(it.data) + '</dd>' + (it.pasta ? '<dt>Itens</dt><dd>' + (T() ? T().conteudo(P, un, it.nome).pastas.length + T().conteudo(P, un, it.nome).arqs.length : '') + '</dd>' : '<dt>Tamanho</dt><dd>' + tam(it.tam) + '</dd>') + '<dt>Local</dt><dd>' + esc(caminho(it.nome.split('/').slice(0, -1).join('/'))) + '</dd></dl>' + (a && /^(txt|csv|html?|css|js|json|bat|md)$/.test(extDe(it.nome)) ? '<pre>' + esc(String(a.texto).slice(0, 1500)) + '</pre>' : ''); }
      else if (s.length > 1) h = '<div class="gi">🗂️</div><b>' + s.length + ' itens selecionados</b><dl><dt>Tamanho total</dt><dd>' + tam(s.reduce((t2, it) => t2 + (it.tam || 0), 0)) + '</dd></dl>';
      else h = '<div class="m" style="text-align:center;margin-top:30px">Selecione um arquivo para visualizar.</div>';
      return '<div class="div" data-div="prev" title="Arraste para mudar a largura do painel (duplo clique: padrão)"></div><div class="prev" style="width:' + pr.prev + 'px">' + h + '</div>';
    }
    const caminho = (p) => { const u = uAt(); return win ? u.letra + '\\' + String(p || '').split('/').filter(Boolean).join('\\') : (so === 'mac' ? (u.id === PC ? '/Users/usuario' : '/Volumes/' + (u.rotulo || 'USB')) : (u.id === PC ? '/home/usuario' : '/media/usuario/' + (u.rotulo || 'USB'))) + (p ? '/' + p : ''); };
    function htmlStatus(l) {
      const s = l.filter((it) => sel.has(it.nome)), u = uAt(), tsel = s.reduce((t2, it) => t2 + (it.tam || 0), 0);
      if (win) return '<div class="sts"><span>' + l.length + ' ite' + (l.length === 1 ? 'm' : 'ns') + '</span>' + (s.length ? '<span>' + s.length + ' ite' + (s.length === 1 ? 'm selecionado' : 'ns selecionados') + (tsel ? '  ' + tam(tsel) : '') + '</span>' : '') + (area ? '<span>📋 ' + area.nomes.length + ' na área de transferência' + (area.cortar ? ' (recortado)' : '') + '</span>' : '') + '<span class="esp"></span><button data-ac="m:detalhes" class="' + (pr.modo === 'detalhes' ? 'on' : '') + '" title="Exibe informações sobre cada item na janela (Ctrl+Shift+6)">▤</button><button data-ac="m:grandes" class="' + (pr.modo === 'grandes' ? 'on' : '') + '" title="Exibe itens usando miniaturas grandes (Ctrl+Shift+2)">🔲</button></div>';
      if (so === 'mac') return '<div class="sts">' + l.length + ' ite' + (l.length === 1 ? 'm' : 'ns') + (s.length ? ', ' + s.length + ' selecionado' + (s.length > 1 ? 's' : '') : '') + ', ' + ((u && u.gb) || 930).toLocaleString('pt-BR') + ' GB disponíveis</div>';
      return '<div class="flut">' + (s.length === 1 ? '“' + esc(s[0].curto) + '” selecionado' + (s[0].pasta ? ' (contendo ' + (T() ? T().conteudo(P, un, s[0].nome).arqs.length + T().conteudo(P, un, s[0].nome).pastas.length : 0) + ' itens)' : ' (' + tamCurto(s[0].tam) + ')') : s.length ? s.length + ' itens selecionados' : l.length + ' itens, ' + ((u && u.gb) || 930) + ' GB livres') + '</div>';
    }
    let L = [];
    function desenhar() {
      L = itens(); if (pr.ocultos === false) L = L.filter((it) => !/^\./.test(it.curto) && !(E && !it.esp && E.M(un, it.nome).oc));
      const sl = (R.querySelector('.lista') || {}).scrollTop || 0;
      R.innerHTML = (E ? '<style>' + E.CSS + '</style>' : '') + htmlTopo() + '<div class="corpo">' + htmlNav() + '<div class="lista" tabindex="0">' + htmlLista(L) + '</div>' + htmlPrev(L) + '</div>' + htmlStatus(L);
      const li = R.querySelector('.lista'); li.scrollTop = sl;
      const tt = j.el.querySelector('.tt'); if (tt) tt.textContent = (win ? '📁  ' : '') + (E && E.esp(X) ? E.rotuloLugar(X, un) : pasta ? pasta.split('/').pop() : nomeU(uAt())) + (win ? '' : '');
      ligar(); if (E) { E.ligarLista(X); E.ligarNav(X); }
    }
    function ligar() {
      R.querySelectorAll('[data-ac]').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); acao(b.dataset.ac, e); }; });
      R.querySelectorAll('[data-aba]').forEach((b) => { b.onclick = (e) => { const k = b.dataset.aba; if (k === 'arquivo') { menu(e, [{ t: 'Abrir nova janela', ic: '🗔', fn: () => ctx.abrirApp('computador', { unidade: un, pasta }) }, { t: 'Abrir terminal aqui', ic: '⌨️', fn: () => ctx.abrirApp('terminal') }, '-', { t: 'Ajuda', ic: '❔', fn: () => ctx.aviso('Dica: arraste as divisórias para mudar os painéis; clique no título das colunas para classificar.') }, { t: 'Fechar', ic: '✕', fn: () => { const x = j.el.querySelector('.x'); if (x) x.click(); } }]); return; } aba = aba === k ? null : k; desenhar(); }; });
      R.querySelectorAll('[data-op]').forEach((cb) => { cb.onchange = () => { salvarPr({ [cb.dataset.op]: cb.checked }); desenhar(); }; });
      R.querySelectorAll('.nav .n[data-u]').forEach((n) => { n.onclick = (e) => { if (e.target.dataset.tw) return; nav375 = secao375(n) + '|' + n.dataset.u + '|' + n.dataset.p; ir(n.dataset.u, n.dataset.p); }; }); desenharNavSel();
      R.querySelectorAll('[data-tw]').forEach((t2) => { t2.onclick = (e) => { e.stopPropagation(); const k = t2.dataset.tw; if (expand.has(k)) expand.delete(k); else expand.add(k); desenhar(); }; });
      R.querySelectorAll('.trilha .s').forEach((s) => { s.onclick = (e) => { e.stopPropagation(); if (s.dataset.p === '#pc') { ir(E ? '#pc' : PC, ''); return; } if (s.dataset.p === '#esp') { ir(un, ''); return; } ir(un, s.dataset.p); }; });
      const tr = R.querySelector('.trilha'); if (tr) tr.onclick = () => { tr.innerHTML = '<input value="' + esc(caminho(pasta)) + '">'; const i = tr.querySelector('input'); i.focus(); i.select(); i.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Escape') desenhar(); if (e.key !== 'Enter') return; const T3 = T(); if (!T3) return; const st = T3.novoEstado(ctx); st.un = un; st.dir = pasta; let v = i.value.trim(); if (!win) v = v.replace(/^\/(home|Users)\/usuario/, '~'); const d = T3.resolver(ctx, st, v); if (d.erro || !T3.conteudo(P, d.un, d.dir).existe) { ctx.aviso((win ? 'O Vitral OS não pode encontrar \'' : 'Local não encontrado: ') + i.value + (win ? '\'. Verifique a ortografia e tente novamente.' : '')); return; } ir(d.un, d.dir); }; i.onblur = () => setTimeout(desenhar, 150); };
      const bu = R.querySelector('.busca'); if (bu) { bu.onkeydown = (e) => e.stopPropagation(); bu.oninput = () => { busca = bu.value; const pos = bu.selectionStart; desenhar(); const b2 = R.querySelector('.busca'); b2.focus(); b2.setSelectionRange(pos, pos); }; }
      R.querySelectorAll('[data-div]').forEach((d) => { d.onmousedown = (e) => arrastarDiv(e, d); d.ondblclick = () => { salvarPr(d.dataset.div === 'nav' ? { nav: win ? 190 : 170 } : { prev: 230 }); desenhar(); }; });
      R.querySelectorAll('th[data-ord]').forEach((th) => { th.onclick = (e) => { if (e.target.dataset.rz) return; const k = th.dataset.ord; salvarPr(pr.ord === k ? { desc: !pr.desc } : { ord: k, desc: false }); desenhar(); }; });
      R.querySelectorAll('[data-rz]').forEach((h) => { h.onmousedown = (e) => arrastarCol(e, h.dataset.rz); h.onclick = (e) => e.stopPropagation(); });
      const li = R.querySelector('.lista');
      /* [375ª J] "Na área de trabalho, assim como nas janelas, deve ser possível fazer a seleção por meio do retângulo de seleção" */
      li.classList.toggle('semfoco375', !!foraLista375); R.onmousedown = (e) => { const f = !!e.target.closest('.nav'); if (f !== !!foraLista375) { foraLista375 = f; const x = R.querySelector('.lista'); if (x) x.classList.toggle('semfoco375', f); } };
      li.onmousedown = (e) => {
        if (e.target.closest('.it, th, .cab, button, input') || e.button !== 0) return; if (e.offsetX > li.clientWidth && e.target === li) return;
        const soma = e.ctrlKey || e.metaKey || e.shiftKey, antes = new Set(soma ? sel : []); if (!soma) sel.clear(); marcar(); R.focus({ preventScroll: true }); if (!window.OS375) return; e.preventDefault();
        OS375.retangulo(e, li, '.it', escala(), (l) => { const t = new Set(l.map((x) => L[+x.dataset.i].nome)); sel.clear(); L.forEach((it) => { if (antes.has(it.nome) !== t.has(it.nome)) sel.add(it.nome); }); marcar(true); }, (houve) => { if (houve) marcar(); });
      };
      li.oncontextmenu = (e) => { e.preventDefault(); e.stopPropagation(); const it = e.target.closest('.it'); if (it) { const x = L[+it.dataset.i]; if (!sel.has(x.nome)) { sel.clear(); sel.add(x.nome); marcar(); } menuItem(e); } else menuFundo(e); };
      li.querySelectorAll('.it').forEach((el) => {
        const it = L[+el.dataset.i];
        el.onclick = (e) => { clicar(it, +el.dataset.i, e); };
        el.ondblclick = () => abrir(it);
        el.ondragstart = (e) => { if (!sel.has(it.nome)) { sel.clear(); sel.add(it.nome); } e.dataTransfer.setData('text/plain', JSON.stringify({ un, nomes: [...sel] })); e.dataTransfer.effectAllowed = 'move'; };
        if (it.pasta) { el.ondragover = (e) => { e.preventDefault(); el.classList.add('alvo'); }; el.ondragleave = () => el.classList.remove('alvo'); el.ondrop = (e) => { e.preventDefault(); el.classList.remove('alvo'); try { const d = JSON.parse(e.dataTransfer.getData('text/plain')); moverPara(d.un, d.nomes, it.nome, true); } catch (er) { /* ignora */ } }; }
      });
      R.querySelectorAll('.nav .n[data-u]').forEach((n) => { n.ondragover = (e) => { e.preventDefault(); n.classList.add('sel'); }; n.ondragleave = () => desenharNavSel(); n.ondrop = (e) => { e.preventDefault(); try { const d = JSON.parse(e.dataTransfer.getData('text/plain')); moverPara(d.un, d.nomes, n.dataset.p, d.un === n.dataset.u, n.dataset.u); } catch (er) { /* ignora */ } }; });
    }
    /* [375ª J] "ao clicar em algumas pastas, as três seções acabam recebendo o destaque […] Deve ser só a pasta selecionada": a mesma pasta aparece no Acesso
       rápido, em Este Computador e dentro do Disco Local, e o destaque ia para todas as linhas com o mesmo caminho. Agora só a linha clicada (ou, quando
       se chega à pasta por outro caminho, uma única: Este Computador, depois a árvore do disco, depois o Acesso rápido). */
    let nav375 = '';
    function secao375(n) { let s = 0, q = n; while ((q = q.previousElementSibling)) if (q.classList.contains('raiz365') || q.classList.contains('gr')) s++; const raiz = n.classList.contains('raiz365'); let niv = parseFloat(n.style.paddingLeft) || 0; return (raiz ? s + 1 : s) + (niv > 24 ? '.' : '') + (raiz ? 'r' : ''); }
    function desenharNavSel() {
      const l = [...R.querySelectorAll('.nav .n[data-u]')]; l.forEach((n) => n.classList.remove('sel')); const c = l.filter((n) => n.dataset.u === un && n.dataset.p === pasta); if (!c.length) return;
      const ch = (n) => secao375(n) + '|' + n.dataset.u + '|' + n.dataset.p, alvo = c.find((n) => ch(n) === nav375) || c.find((n) => /^2/.test(secao375(n))) || c[0]; alvo.classList.add('sel'); nav375 = ch(alvo);
    }
    let foraLista375 = false;
    function marcar(rapido) { R.querySelectorAll('.lista .it').forEach((el) => el.classList.toggle('sel', sel.has(L[+el.dataset.i].nome))); if (rapido) return; const st = R.querySelector('.sts, .flut'); if (st) st.outerHTML = htmlStatus(L); if (pr.prevOn) { const p = R.querySelector('.prev'); if (p) { const tmp = document.createElement('div'); tmp.innerHTML = htmlPrev(L); p.innerHTML = tmp.querySelector('.prev').innerHTML; } } R.querySelectorAll('.sts [data-ac]').forEach((b) => { b.onclick = (e) => acao(b.dataset.ac, e); }); }
    function clicar(it, i, e) { if (e.ctrlKey || e.metaKey) { if (sel.has(it.nome)) sel.delete(it.nome); else sel.add(it.nome); ancora = i; } else if (e.shiftKey && ancora != null) { sel.clear(); const [a, b] = [Math.min(ancora, i), Math.max(ancora, i)]; for (let k = a; k <= b; k++) sel.add(L[k].nome); } else { sel.clear(); sel.add(it.nome); ancora = i; } marcar(); R.focus(); }
    function abrir(it, prog) { if (it.abrir) { it.abrir(); return; } if (it.pasta) ir(un, it.nome); else X.abrirArq(un, it.nome, prog); }
    function selecionados() { return L.filter((it) => sel.has(it.nome)); }
    function moverPara(deUn, nomes, destino, mesmo, paraUn) {
      paraUn = paraUn || un; let n = 0; nomes.forEach((nm) => { if (destino === nm || destino.indexOf(nm + '/') === 0) return; const novo = (destino ? destino + '/' : '') + nm.split('/').pop(); if (novo === nm && deUn === paraUn) return; const todos = P.arquivos(deUn).filter((a) => a.nome === nm || a.nome.indexOf(nm + '/') === 0); todos.forEach((a) => P.salvarArquivo(paraUn, novo + a.nome.slice(nm.length), a.texto)); if (todos.length) { P.apagarArquivo(deUn, nm); n++; } });
      if (n) ctx.aviso(n + ' item(ns) movido(s) para ' + (destino || nomeU(us().find((u) => u.id === paraUn) || uAt()))); sel.clear(); desenhar(); void mesmo;
    }
    function colar() {
      if (!area && window.OSDesk365 && OSDesk365.area[PC]) area = OSDesk365.area[PC]; if (!area) return; let erro = null;
      area.nomes.forEach((nm) => { let destino = (pasta ? pasta + '/' : '') + nm.split('/').pop(); if (area.un === un && destino === nm) { if (area.cortar) return; const b = destino.replace(/(\.[^./]+)?$/, ' - Cópia$1'); destino = b; } if (destino.indexOf(nm + '/') === 0) { erro = 'A pasta de destino é uma subpasta da pasta de origem.'; return; } P.arquivos(area.un).filter((a) => a.nome === nm || a.nome.indexOf(nm + '/') === 0).forEach((a) => { const r = P.salvarArquivo(un, destino + a.nome.slice(nm.length), a.texto); if (!r.ok) erro = r.motivo; }); if (area.cortar) P.apagarArquivo(area.un, nm); });
      if (erro) ctx.aviso(erro); if (area.cortar) { area = null; if (window.OSDesk365) delete OSDesk365.area[PC]; } desenhar();
    }
    function excluir(perm) { if (E) { E.excluir(X, perm === true); return; } const s = selecionados(); if (!s.length) return; confirmar(win ? (s.length === 1 ? 'Tem certeza de que deseja excluir permanentemente "' + s[0].curto + '"?' : 'Tem certeza de que deseja excluir permanentemente estes ' + s.length + ' itens?') : so === 'mac' ? 'Tem certeza de que deseja apagar ' + (s.length === 1 ? '“' + s[0].curto + '”' : s.length + ' itens') + '? Esta ação não pode ser desfeita.' : 'Apagar permanentemente ' + (s.length === 1 ? '“' + s[0].curto + '”' : s.length + ' itens selecionados') + '?', win ? 'Excluir ' + (s.length === 1 ? (s[0].pasta ? 'Pasta' : 'Arquivo') : 'Vários itens') : 'Apagar', () => { s.forEach((it) => P.apagarArquivo(un, it.nome)); sel.clear(); desenhar(); }); }
    function renomear() { const s = selecionados(); if (s.length !== 1 || s[0].esp === 'desk375') return; const it = s[0]; pedir(win ? 'Renomear' : 'Renomear ' + (it.pasta ? 'pasta' : 'arquivo'), it.curto, (t) => { if (/[\\/:*?"<>|]/.test(t)) { ctx.aviso('Um nome de arquivo não pode conter nenhum dos seguintes caracteres: \\ / : * ? " < > |'); return; } const novo = (it.nome.split('/').slice(0, -1).join('/') ? it.nome.split('/').slice(0, -1).join('/') + '/' : '') + t; if (novo !== it.nome && (P.arquivos(un).some((a) => a.nome === novo || a.nome.indexOf(novo + '/') === 0))) { ctx.aviso('Já existe um arquivo com o mesmo nome neste local.'); return; } const r = P.renomearArquivo(un, it.nome, novo); if (!r.ok) ctx.aviso(r.motivo); sel.clear(); sel.add(novo); desenhar(); }); }
    function novaPasta() { const base = win ? 'Nova pasta' : 'Pasta sem título'; let n = base, k = 2; while (P.arquivos(un).some((a) => a.nome.indexOf((pasta ? pasta + '/' : '') + n + '/') === 0)) n = base + ' (' + k++ + ')'; pedir(win ? 'Nova pasta' : 'Nome da pasta', n, (t) => { const cam = (pasta ? pasta + '/' : '') + t; const r = P.novaPasta ? P.novaPasta(un, cam) : P.salvarArquivo(un, cam + '/.pasta', ''); if (r && r.ok === false) ctx.aviso(r.motivo); else if (T()) T().tocar(un, cam); sel.clear(); sel.add(cam); desenhar(); }); }
    function novoItem(ext) { const base = { txt: win ? 'Novo Documento de Texto.txt' : 'Novo documento.txt', doc: 'Novo documento.doc', planilha: 'Nova planilha.planilha', html: 'Nova página.html' }[ext || 'txt']; pedir('Nome do arquivo', base, (t) => { const cam = (pasta ? pasta + '/' : '') + t; P.salvarArquivo(un, cam, ext === 'html' ? '<!doctype html>\n<html><head><meta charset="utf-8"><title>Minha página</title></head>\n<body>\n<h1>Minha página</h1>\n</body></html>\n' : ''); sel.clear(); sel.add(cam); desenhar(); }); }
    function propriedades() {
      if (E) { E.propriedades(X); return; }
      const s = selecionados(), it = s[0], u = uAt(); const T3 = T();
      const corpo = !it ? '<dl><dt>Pasta</dt><dd>' + esc(caminho(pasta)) + '</dd><dt>Itens</dt><dd>' + L.length + '</dd><dt>Unidade</dt><dd>' + esc(nomeU(u)) + '</dd></dl>'
        : '<div style="display:flex;gap:10px;align-items:center;font-size:30px">' + icone(it) + '<input value="' + esc(it.curto) + '" readonly style="flex:1;font-size:13px"></div><hr><dl><dt>Tipo:</dt><dd>' + esc(it.tipo) + (it.pasta ? '' : ' (.' + esc(extDe(it.nome)) + ')') + '</dd>' + (it.pasta ? '' : '<dt>Abre com:</dt><dd>' + esc({ documentos: '📝 Documentos', planilhas: '📊 Planilhas', navegador: '🌍 Navegador', bloco: '🗒️ Anotador' }[(window.OSArquivos && OSArquivos.PROG(it.nome)) || 'bloco']) + '</dd>') + '<dt>Local:</dt><dd>' + esc(caminho(it.nome.split('/').slice(0, -1).join('/'))) + '</dd><dt>Tamanho:</dt><dd>' + (it.pasta ? (() => { const t2 = P.arquivos(un).filter((a) => a.nome.indexOf(it.nome + '/') === 0); return tam(t2.reduce((x, a) => x + a.tam, 0)) + ' — ' + t2.filter((a) => !/\/\.pasta$/.test(a.nome)).length + ' arquivo(s), ' + (T3 ? T3.conteudo(P, un, it.nome).pastas.length : 0) + ' pasta(s)'; })() : tam(it.tam) + ' (' + (it.tam || 0).toLocaleString('pt-BR') + ' bytes)') + '</dd><dt>Modificado em:</dt><dd>' + fmtData(it.data) + '</dd><dt>Atributos:</dt><dd>☐ Somente leitura &nbsp; ☐ Oculto</dd></dl>';
      ctx.abrirJanela({ titulo: 'Propriedades de ' + (it ? it.curto : (pasta.split('/').pop() || nomeU(u))), icone: '🔧', w: 380, h: 340, multi: true, render(cc) { cc.innerHTML = '<style>.pp3 dl{display:grid;grid-template-columns:auto 1fr;gap:6px 10px;font-size:12px}.pp3 dt{color:#555}.pp3 dd{margin:0;word-break:break-word}</style><div class="pp3">' + corpo + '<div style="text-align:right;margin-top:10px"><button class="btn p" data-ok>OK</button></div></div>'; cc.querySelector('[data-ok]').onclick = () => { const x = cc.closest('.jan').querySelector('.x'); if (x) x.click(); }; } });
    }
    function pedir(titulo, valor, ok) {
      const jj = ctx.abrirJanela({ titulo, icone: '✏️', w: 380, h: 160, multi: true, render(cc) { cc.innerHTML = '<div class="lin"><input type="text" id="v" style="flex:1" value="' + esc(valor || '') + '"></div><div class="lin"><button class="btn p" id="ok">OK</button><button class="btn" id="cc">Cancelar</button></div>'; const v = cc.querySelector('#v'), fechar = () => { try { jj.el.querySelector('.x').click(); } catch (e) { /* ignora */ } }, fim = () => { const t2 = v.value.trim(); fechar(); if (t2) ok(t2); }; setTimeout(() => { v.focus(); const i = v.value.lastIndexOf('.'); v.setSelectionRange(0, i > 0 ? i : v.value.length); }, 30); cc.querySelector('#ok').onclick = fim; v.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') fim(); if (e.key === 'Escape') fechar(); }; cc.querySelector('#cc').onclick = fechar; } });
    }
    function confirmar(msg, titulo, ok) {
      const jj = ctx.abrirJanela({ titulo, icone: '⚠️', w: 420, h: 170, multi: true, render(cc) { cc.innerHTML = '<p style="margin:6px 0 14px">' + esc(msg) + '</p><div class="lin" style="justify-content:flex-end"><button class="btn p" id="sim">' + (win ? 'Sim' : 'Apagar') + '</button><button class="btn" id="nao">' + (win ? 'Não' : 'Cancelar') + '</button></div>'; const fechar = () => { try { jj.el.querySelector('.x').click(); } catch (e) { /* ignora */ } }; cc.querySelector('#sim').onclick = () => { fechar(); ok(); }; cc.querySelector('#nao').onclick = fechar; setTimeout(() => cc.querySelector('#sim').focus(), 30); } });
    }
    function acao(k, e) {
      if (k.startsWith('m:')) { salvarPr({ modo: k.slice(2) }); desenhar(); return; }
      if (E && /^(lix|pc|rede):/.test(k)) { E.acao(X, k, e); return; }
      ({ voltar, avancar, subir, atualizar: desenhar, copiar: () => { const s = selecionados(); if (s.length) { area = { un, nomes: s.map((x) => x.nome), cortar: false }; if (window.OSDesk365) OSDesk365.area[PC] = area; desenhar(); } }, recortar: () => { const s = selecionados(); if (s.length) { area = { un, nomes: s.map((x) => x.nome), cortar: true }; if (window.OSDesk365) OSDesk365.area[PC] = area; desenhar(); } }, colar, excluir, renomear, novapasta: novaPasta, novoitem: () => novoItem('txt'), props: propriedades, abrir: () => { const s = selecionados(); if (s[0]) abrir(s[0]); }, tudo: () => { L.forEach((it) => sel.add(it.nome)); marcar(); }, nada: () => { sel.clear(); marcar(); },
        navOn: () => { salvarPr({ navOn: !pr.navOn }); desenhar(); }, prevOn: () => { salvarPr({ prevOn: !pr.prevOn }); desenhar(); },
        ordenar: () => menu(e, [['nome', 'Nome'], ['data', 'Data de modificação'], ['tipo', 'Tipo'], ['tam', 'Tamanho']].map(([o, r]) => ({ t: (pr.ord === o ? '● ' : '') + r, fn: () => { salvarPr({ ord: o }); desenhar(); } })).concat(['-', { t: (pr.desc ? '' : '● ') + 'Crescente', fn: () => { salvarPr({ desc: false }); desenhar(); } }, { t: (pr.desc ? '● ' : '') + 'Decrescente', fn: () => { salvarPr({ desc: true }); desenhar(); } }])),
        menu: () => menu(e, [{ t: 'Nova pasta…', ic: '📁', fn: novaPasta }, { t: 'Novo documento', ic: '📄', fn: () => novoItem('txt') }, { t: 'Colar', ic: '📋', off: !(area || (window.OSDesk365 && OSDesk365.area[PC])), fn: colar }, '-', { t: 'Selecionar tudo', ic: '☑️', fn: () => acao('tudo') }, { t: (pr.ocultos ? '✓ ' : '') + 'Mostrar arquivos ocultos', fn: () => { salvarPr({ ocultos: !pr.ocultos }); desenhar(); } }, { t: (pr.prevOn ? '✓ ' : '') + 'Painel de detalhes', fn: () => acao('prevOn') }, { t: (pr.navOn ? '✓ ' : '') + 'Barra lateral', fn: () => acao('navOn') }, '-', { t: 'Propriedades', ic: '🔧', fn: propriedades }, { t: 'Abrir no terminal', ic: '⌨️', fn: () => ctx.abrirApp('terminal') }]),
        imprimir: () => { const s = selecionados().filter((x) => !x.pasta); if (!s.length) { ctx.aviso('Selecione um arquivo.'); return; } const a = P.arquivos(un).find((x) => x.nome === s[0].nome), inst = P.impressorasInstaladas(PC); if (!inst.length) { ctx.aviso('Nenhuma impressora instalada (programa Impressoras).'); return; } const r = P.imprimir(PC, (inst.find((x) => x.padrao) || inst[0]).id, s[0].curto, a.texto); ctx.aviso(r.ok ? 'Enviado para ' + r.impressora : r.motivo); },
        atalho: () => { const s = selecionados().filter((x) => !x.pasta); if (!s.length) return; const pc = window.PCSim.obj(PC), at = Object.assign({}, (pc && pc.pc && pc.pc.atalhos) || {}); at[so] = (at[so] || []).concat(s.map((it) => ({ id: Math.random().toString(36).slice(2, 8), nome: it.curto, icone: icone(it), alvo: { tipo: 'arquivo', unidade: un, nome: it.nome } }))); window.PCSim.gravarPC(PC, { atalhos: at }, { rebuild: false }); ctx.desenharIcones(); ctx.aviso('Atalho criado na área de trabalho.'); },
        email: () => ctx.aviso('Enviar por email não está disponível no PC simulado.'),
        outros: () => ctx.aviso('Outros locais: as unidades deste computador e os pendrives aparecem na barra lateral.'), recentes: () => { busca = ''; ir(PC, ''); }, apps: () => ctx.aviso('Os aplicativos ficam no Dock e no Launchpad.'),
      }[k] || (() => { if (E) E.acao(X, k, e); }))();
    }
    function menu(e, ops) {
      R.querySelectorAll('.cm').forEach((m) => m.remove()); const m = document.createElement('div'); m.className = 'cm'; R.appendChild(m);
      m.innerHTML = ops.map((o, i) => (o === '-' ? '<hr>' : '<div class="i' + (o.off ? ' off' : '') + '" data-o="' + i + '" title="' + esc(o.tt || o.t) + '"><b>' + (o.ic || '') + '</b>' + esc(o.t) + '</div>')).join('');
      const r = R.getBoundingClientRect(), k = r.width / R.offsetWidth || 1; let x = (e.clientX - r.left) / k, y = (e.clientY - r.top) / k; x = Math.min(x, R.offsetWidth - 210); y = Math.min(y, R.offsetHeight - m.offsetHeight - 4); m.style.left = Math.max(0, x) + 'px'; m.style.top = Math.max(0, y) + 'px';
      m.querySelectorAll('[data-o]').forEach((d) => { d.onclick = (ev) => { ev.stopPropagation(); m.remove(); const o = ops[+d.dataset.o]; if (!o.off) o.fn(); }; });
      const fechar = (ev) => { if (!m.contains(ev.target)) { m.remove(); document.removeEventListener('mousedown', fechar, true); R.removeEventListener('mousedown', fechar, true); } }; setTimeout(() => R.addEventListener('mousedown', fechar, true), 0);
    }
    function menuItem(e) {
      if (E && E.menuItemEsp(X, e)) return;
      if (selecionados().some((x) => x.esp === 'desk375')) { const s1 = selecionados(); menu(e, [{ t: 'Abrir', ic: '📂', off: s1.length !== 1, fn: () => abrir(s1[0]) }, '-', { t: 'Mostrar na área de trabalho', ic: '🖥️', fn: () => { const m = j.el.querySelector('.mn'); if (m) m.click(); } }]); return; }
      const s = selecionados(), it = s[0], umArq = s.length === 1 && !it.pasta;
      menu(e, [{ t: 'Abrir', ic: '📂', fn: () => abrir(it) }].concat(umArq ? [['bloco', '🗒️ Anotador'], ['documentos', '📝 Documentos'], ['planilhas', '📊 Planilhas'], ['navegador', '🌍 Navegador']].map(([p, r]) => ({ t: 'Abrir com ' + r, fn: () => abrir(it, p) })) : [])
        .concat(it.pasta && s.length === 1 ? [{ t: win ? 'Abrir em nova janela' : 'Abrir em nova janela', ic: '🗔', fn: () => ctx.abrirApp('computador', { unidade: un, pasta: it.nome }) }] : [])
        .concat(['-', { t: 'Recortar', ic: '✂️', fn: () => acao('recortar') }, { t: 'Copiar', ic: '📄', fn: () => acao('copiar') }, '-', { t: 'Criar atalho', ic: '↗️', off: !umArq, fn: () => acao('atalho') }, { t: win ? 'Excluir' : so === 'mac' ? 'Mover para o Lixo' : 'Mover para a lixeira', ic: '🗑️', tt: 'Delete (Shift+Delete: excluir definitivamente)', fn: excluir }]).concat(win ? [] : [{ t: 'Excluir permanentemente…', ic: '❌', fn: () => excluir(true) }]).concat([{ t: 'Renomear', ic: '✏️', off: s.length !== 1, fn: renomear }], it.pasta && s.length === 1 && E ? [{ t: (E.fixados(X).some((f) => f.k === un + '|' + it.nome) ? 'Desafixar do' : 'Fixar no') + ' Acesso rápido', ic: '📌', fn: () => { E.alternarFixo(X, un, it.nome); desenhar(); } }] : [], ['-', { t: 'Imprimir', ic: '🖨️', off: !umArq, fn: () => acao('imprimir') }, { t: 'Propriedades', ic: '🔧', fn: propriedades }]));
    }
    /* [375ª J] 'Atualizar': some e volta com os itens nos mesmos lugares (rolagem e seleção incluídas) */
    function recarregar375() { const li = R.querySelector('.lista'); if (!li || !ctx.os375) { desenhar(); return; } li.style.opacity = '0'; setTimeout(() => { const s0 = new Set(sel); desenhar(); s0.forEach((n) => { if (L.some((it) => it.nome === n)) sel.add(n); }); const l2 = R.querySelector('.lista'); l2.style.opacity = '0'; marcar(); setTimeout(() => { l2.style.opacity = ''; }, 60); }, 90); }
    function menuFundo(e) {
      if (E && E.esp(X)) { menu(e, [{ t: 'Atualizar', ic: '⟳', fn: recarregar375 }].concat(un === '#pc' && ctx.os375 ? [{ t: 'Conectar dispositivo USB…', ic: '🔌', fn: () => ctx.os375.janelaConectar(desenhar) }] : []).concat(un === '#lix' ? ['-', { t: 'Esvaziar ' + (so === 'mac' ? 'o Lixo' : 'Lixeira'), ic: '🗑️', fn: () => E.acao(X, 'lix:esvaziar') }, { t: 'Restaurar todos os itens', ic: '↩️', fn: () => E.acao(X, 'lix:resttudo') }] : []).concat(['-', { t: 'Propriedades', ic: '🔧', fn: () => { sel.clear(); propriedades(); } }])); return; }
      menu(e, [{ t: 'Exibir: Ícones grandes', ic: '🔲', fn: () => acao('m:grandes') }, { t: 'Exibir: Ícones médios', ic: '▫️', fn: () => acao('m:medios') }, { t: 'Exibir: Lista', ic: '☰', fn: () => acao('m:lista') }, { t: 'Exibir: Detalhes', ic: '▤', fn: () => acao('m:detalhes') }, { t: 'Exibir: Blocos', ic: '▦', fn: () => acao('m:blocos') }, { t: 'Classificar por…', ic: '⇅', fn: () => setTimeout(() => acao('ordenar', e), 0) }, { t: 'Atualizar', ic: '⟳', fn: recarregar375 }, '-', { t: 'Colar', ic: '📋', off: !(area || (window.OSDesk365 && OSDesk365.area[PC])), fn: colar }, '-', { t: 'Novo: Pasta', ic: '📁', fn: novaPasta }, { t: 'Novo: Documento de Texto', ic: '📄', fn: () => novoItem('txt') }, { t: 'Novo: Documento', ic: '📝', fn: () => novoItem('doc') }, { t: 'Novo: Planilha', ic: '📊', fn: () => novoItem('planilha') }, { t: 'Novo: Página HTML', ic: '🌐', fn: () => novoItem('html') }, '-', { t: 'Abrir terminal aqui', ic: '⌨️', fn: () => ctx.abrirApp('terminal') }, { t: 'Propriedades', ic: '🔧', fn: () => { sel.clear(); propriedades(); } }]);
    }
    function escala() { const r = R.getBoundingClientRect(); return r.width / R.offsetWidth || 1; }
    function arrastarDiv(e, d) {
      e.preventDefault(); const k = escala(), x0 = e.clientX, lado = d.dataset.div, w0 = lado === 'nav' ? pr.nav : pr.prev, alvo = lado === 'nav' ? R.querySelector('.nav') : R.querySelector('.prev'); d.classList.add('arr');
      const mv = (ev) => { const dx = (ev.clientX - x0) / k; const w = Math.max(90, Math.min(R.offsetWidth - 220, lado === 'nav' ? w0 + dx : w0 - dx)); alvo.style.width = w + 'px'; pr[lado] = w; };
      const up = () => { document.removeEventListener('mousemove', mv, true); document.removeEventListener('mouseup', up, true); d.classList.remove('arr'); salvarPr({ [lado]: pr[lado] }); };
      document.addEventListener('mousemove', mv, true); document.addEventListener('mouseup', up, true);
    }
    function arrastarCol(e, col) {
      e.preventDefault(); e.stopPropagation(); const k = escala(), x0 = e.clientX, w0 = pr.cols[col], th = R.querySelector('th[data-ord="' + col + '"]');
      const mv = (ev) => { const w = Math.max(40, w0 + (ev.clientX - x0) / k); th.style.width = w + 'px'; pr.cols[col] = w; };
      const up = () => { document.removeEventListener('mousemove', mv, true); document.removeEventListener('mouseup', up, true); salvarPr({ cols: Object.assign({}, pr.cols) }); };
      document.addEventListener('mousemove', mv, true); document.addEventListener('mouseup', up, true);
    }
    R.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT') return; e.stopPropagation(); const k = e.key, s = selecionados();
      if (e.altKey && k === 'ArrowLeft') { voltar(); e.preventDefault(); return; } if (e.altKey && k === 'ArrowRight') { avancar(); e.preventDefault(); return; } if (e.altKey && k === 'ArrowUp') { subir(); e.preventDefault(); return; }
      if (e.altKey && k === 'Enter') { propriedades(); e.preventDefault(); return; }
      if (k === 'Backspace') { if (win) voltar(); else subir(); e.preventDefault(); return; }
      if (k === 'Enter') { if (s.length === 1) abrir(s[0]); else s.filter((x) => !x.pasta).forEach((x) => abrir(x)); e.preventDefault(); return; }
      if (k === 'Delete') { excluir(e.shiftKey); e.preventDefault(); return; } if (k === 'F2') { renomear(); e.preventDefault(); return; } if (k === 'F5') { desenhar(); e.preventDefault(); return; }
      if (e.ctrlKey && /^[aA]$/.test(k)) { acao('tudo'); e.preventDefault(); return; } if (e.ctrlKey && /^[cC]$/.test(k)) { acao('copiar'); e.preventDefault(); return; } if (e.ctrlKey && /^[xX]$/.test(k)) { acao('recortar'); e.preventDefault(); return; } if (e.ctrlKey && /^[vV]$/.test(k)) { colar(); e.preventDefault(); return; }
      if (e.ctrlKey && e.shiftKey && /^[nN]$/.test(k)) { novaPasta(); e.preventDefault(); return; }
      if (/^Arrow(Up|Down|Left|Right)$/.test(k) && L.length) { const grade = pr.modo !== 'detalhes', por = grade ? Math.max(1, Math.floor((R.querySelector('.grade') || R).clientWidth / ((R.querySelector('.grade .it') || { offsetWidth: 90 }).offsetWidth + 2))) : 1; let i = ancora == null ? -1 : ancora; i += k === 'ArrowDown' ? (pr.modo === 'lista' ? 1 : por) : k === 'ArrowUp' ? -(pr.modo === 'lista' ? 1 : por) : k === 'ArrowRight' ? 1 : -1; if (!grade && /Left|Right/.test(k)) return; i = Math.max(0, Math.min(L.length - 1, i)); if (!e.shiftKey) sel.clear(); sel.add(L[i].nome); ancora = i; marcar(); const el = R.querySelector('.it[data-i="' + i + '"]'); if (el) el.scrollIntoView({ block: 'nearest' }); e.preventDefault(); return; }
      if (k.length === 1 && !e.ctrlKey && !e.altKey) { const i = L.findIndex((it) => it.curto.toLowerCase().startsWith(k.toLowerCase())); if (i >= 0) { sel.clear(); sel.add(L[i].nome); ancora = i; marcar(); } }
    });
    desenhar(); setTimeout(() => R.focus(), 40);
    j.salvarEstado = () => ({ unidade: un, pasta });
    ctx.loop(j, () => { const sig = JSON.stringify([P.unidades(PC).map((u) => u.id + (u.desconectada ? '!' : '')), String(un)[0] === '#' ? (un === '#lix' || un === '#pc' ? P.unidades(PC).map((u) => P.arquivos(u.id).length) : un) : P.arquivos(un).map((a) => a.nome + a.tam)]); if (sig !== j._sig3) { const ini = j._sig3 == null; j._sig3 = sig; if (!ini && !R.querySelector('.cm') && !R.querySelector('.trilha input') && !(R.querySelector('.busca') === (R.getRootNode().activeElement))) desenhar(); } }, 1500);
  }

  OSComum.substituirApp('computador', { titulo: 'Arquivos', icone: '🗂️', w: 860, h: 520, render });
  window.Explorador363J = { render, CSS };
})();
