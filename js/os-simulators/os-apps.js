/* js/os-simulators/os-apps.js — [166ª rodada, 05/10/2026] Programas novos dos 3 sistemas simulados (Vitral, Raiz e Pomar OS).
 *
 * Pedido: "Deve haver um sistema de arquivos nos 3 sistemas, um leitor/editor de documentos, um leitor/editor de tabelas e um navegador, instalados;
 * deve ser possível colocar atalhos, trocar nome de programas, trocar o nome do PC. Acessar os conteúdos das unidades de armazenamento, etc."
 *   - 🗂️ Arquivos (substitui o antigo "Computador"): unidades (cada disco instalado vira C:, D:…; pendrives; pastas de rede do NAS), PASTAS,
 *     navegação com voltar/acima, novo arquivo/pasta, renomear, copiar/recortar/colar (inclusive entre unidades), excluir, "Abrir com…",
 *     atalho na área de trabalho, propriedades. Abre cada tipo no programa certo (.txt → Bloco de notas, .doc → Documentos, .csv/.planilha →
 *     Planilhas, .html → Navegador).
 *   - 📝 Documentos: editor de texto formatado (negrito, itálico, sublinhado, tachado, títulos, listas, alinhamento, tamanho e cor da letra, desfazer),
 *     página "A4", contagem de palavras, salvar/abrir em qualquer unidade (.doc = HTML do documento), imprimir na impressora padrão.
 *   - 📊 Planilhas: grade A–L × 50 linhas, barra de fórmulas, fórmulas no padrão brasileiro (=SOMA(A1:A5); =MÉDIA; MÍN; MÁX; CONT.NÚM; SE; ARRED;
 *     ABS; operadores + − * / ^ & e comparações; vírgula decimal), referências e intervalos, detecção de referência circular, salvar .planilha
 *     (com fórmulas) ou exportar .csv (";"), abrir .csv, imprimir.
 *   - 🌍 Navegador: endereço, voltar/avançar/recarregar/início. Navega na REDE SIMULADA do mapa: http://NAS01 (pastas compartilhadas), http://IP da
 *     impressora (página de status), servidor DNS, firewall, câmeras; arquivos .html dos discos (file:///C:/pagina.html); e uma "internet simulada"
 *     (buscador, notícias, enciclopédia) que só abre com cabo, gateway e DNS funcionando — sem rede aparece o diagnóstico do erro.
 *   - ⚙️ Sistemas instalados: renomear sistemas, definir o padrão, desinstalar e reinstalar (o mesmo do gerenciador de inicialização).
 * Atalhos, renomear programas e renomear o computador: botão direito na área de trabalho/ícones (js/os-simulators/os-comum.js).
 */
(function () {
  'use strict';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  window.OS_CSS_EXTRA = `
.ctxmenu{position:absolute;z-index:7000;min-width:220px;background:#fff;color:#1d2330;border-radius:8px;padding:5px;display:none;box-shadow:0 10px 30px rgba(0,0,0,.35);font-size:13px}
.ctxmenu.aberto{display:block}.ctxmenu .item{display:flex;gap:8px;align-items:center;padding:6px 9px;border-radius:5px;cursor:pointer}.ctxmenu .item:hover{background:#e8eefb}.ctxmenu .item.off{opacity:.45;cursor:default}
.ctxmenu .item b{font-weight:normal;width:20px;text-align:center}.ctxmenu hr{border:0;border-top:1px solid #e3e7ee;margin:4px 0}
.ico .seta{position:absolute;left:24px;top:30px;font-style:normal;font-size:12px;background:#fff;color:#2563eb;border-radius:3px;padding:0 2px;line-height:1.1}
.fm{display:flex;height:100%;gap:0;margin:-10px}.fm-lado{width:170px;background:#eef2f7;border-right:1px solid #dde3ec;padding:8px 6px;overflow:auto;flex:none}
.fm-lado .u{padding:6px 8px;border-radius:6px;cursor:pointer;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.fm-lado .u.sel,.fm-lado .u:hover{background:#dbe6f6}
.fm-main{flex:1;display:flex;flex-direction:column;min-width:0}.fm-bar{display:flex;gap:4px;align-items:center;padding:6px;border-bottom:1px solid #dde3ec;flex-wrap:wrap}
.fm-cam{flex:1;min-width:120px;padding:4px 8px;border:1px solid #c9d2df;border-radius:5px;background:#fff;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fm-lista{flex:1;overflow:auto;padding:4px}.fm-lista table td{cursor:default}.fm-lista tr.sel td{background:#dbe6f6}.fm-lista tr:hover td{background:#eef3fb}
.fm-rod{padding:4px 8px;border-top:1px solid #dde3ec;font-size:12px;color:#6b7484}
.doc-bar{display:flex;gap:3px;flex-wrap:wrap;align-items:center;padding:4px;border-bottom:1px solid #dde3ec;background:#f7f9fc}.doc-bar button{min-width:28px;padding:3px 6px;border:1px solid transparent;background:transparent;border-radius:4px;cursor:pointer;font:inherit;font-size:13px}.doc-bar button:hover{background:#e3e9f3;border-color:#c9d2df}
.doc-fundo{flex:1;overflow:auto;background:#9aa3b0;padding:16px}.doc-pag{background:#fff;min-height:1000px;width:min(720px,100%);margin:0 auto;padding:60px 64px;box-shadow:0 2px 10px rgba(0,0,0,.3);outline:none;font:15px Georgia,"Times New Roman",serif;color:#111;user-select:text;line-height:1.5}
.pl-grade{flex:1;overflow:auto;border-top:1px solid #dde3ec}.pl-grade table{border-collapse:collapse;width:auto;font-size:12px}.pl-grade td,.pl-grade th{border:1px solid #d5dbe5;padding:0 4px;height:22px;min-width:78px;max-width:160px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pl-grade th{background:#eef2f7;color:#475063;font-weight:600;text-align:center;position:sticky;top:0;z-index:1}.pl-grade th.ln{position:sticky;left:0;min-width:34px;z-index:2}.pl-grade td.sel{outline:2px solid #2563eb;outline-offset:-2px}.pl-grade td.num{text-align:right}.pl-grade td.erro{color:#b91c1c}
.nav-bar{display:flex;gap:4px;align-items:center;padding:5px;background:#eef2f7;border-bottom:1px solid #dde3ec}.nav-fav{display:flex;gap:2px;align-items:center;padding:2px 6px;background:#f6f8fb;border-bottom:1px solid #dde3ec;overflow-x:auto;white-space:nowrap;font:12px system-ui,sans-serif}.nav-fav a{color:#1f2937;padding:2px 8px;border-radius:5px;cursor:pointer;text-decoration:none}.nav-fav a:hover{background:#e2e8f0}.nav-fav a:active{background:#cbd5e1}.nav-con.aberto{min-height:42px}.nav-pg iframe{display:block;width:100%;height:100%;border:0;background:#fff}.nav-con{max-height:130px;overflow:auto;font:12px ui-monospace,Consolas,monospace;background:#0f172a;color:#e2e8f0;padding:4px 8px;display:none}.nav-con.aberto{display:block}.nav-dev{display:none;flex:none;height:170px;min-height:70px;flex-direction:column;border-top:2px solid #334155;background:#0f172a}.nav-dev.aberto{display:flex}.nav-dev-cab{display:flex;align-items:center;gap:6px;padding:2px 6px;background:#1e293b;color:#e2e8f0;font:12px system-ui,sans-serif;cursor:ns-resize;user-select:none}.nav-dev-cab .btn{padding:0 6px;min-height:0;line-height:18px}.nav-dev-cab .mut{color:#94a3b8}.nav-dev .nav-con{display:block;flex:1;max-height:none;min-height:0}.nav-con .r{color:#93c5fd}.nav-dev-in{display:flex;gap:6px;align-items:center;padding:3px 8px;background:#0b1220;color:#93c5fd;font:12px ui-monospace,Consolas,monospace;border-top:1px solid #1e293b}.nav-dev-in input{flex:1;background:transparent;border:0;outline:0;color:#e2e8f0;font:inherit}.nav-con .e{color:#fca5a5}.nav-con .w{color:#fde68a}.nav-bar input{flex:1}.nav-pg{flex:1;overflow:auto;background:#fff;color:#111;user-select:text}
.nav-pg .pg{padding:18px 26px;font:14px system-ui,sans-serif;line-height:1.5}.nav-pg a{color:#1a4fd6;cursor:pointer;text-decoration:underline}.nav-pg h1{font-size:24px;margin:4px 0 10px}.nav-pg .erro{padding:50px;text-align:center;color:#444}.nav-pg .erro b{display:block;font-size:20px;margin:10px 0}
`;

  // ─────────────────────────── utilidades de arquivo ───────────────────────────
  const EXT = (n) => { const m = String(n).toLowerCase().match(/\.([a-z0-9]+)$/); return m ? m[1] : ''; };
  const ICONE = (n) => { const e = EXT(n); return /^(doc|docx|odt|rtf)$/.test(e) ? '📝' : /^(csv|xls|xlsx|ods|planilha)$/.test(e) ? '📊' : /^(html?|url)$/.test(e) ? '🌐' : /^(png|jpe?g|gif|bmp)$/.test(e) ? '🖼️' : /^(mp3|wav|ogg)$/.test(e) ? '🎵' : /^(zip|rar|7z)$/.test(e) ? '🗜️' : '📄'; };
  const PROG = (n) => { const e = EXT(n); return /^desenho$/.test(e) ? 'desenho' : /^(png|jpe?g|gif|bmp|webp|zip)$/.test(e) ? 'visualizador365' : /^(doc|docx|odt|rtf)$/.test(e) ? 'documentos' : /^(csv|xls|xlsx|ods|planilha)$/.test(e) ? 'planilhas' : /^(html?)$/.test(e) ? 'navegador' : 'bloco'; };
  const TAM = (b) => (b < 1024 ? b + ' B' : (b / 1024).toFixed(1).replace('.', ',') + ' KB');
  const OSArquivos = {
    EXT, ICONE, PROG,
    abrirArquivo(ctx, unidade, nome, prog) {
      const a = ctx.P.arquivos(unidade).find((x) => x.nome === nome); if (!a) { ctx.aviso('Arquivo não encontrado (unidade removida?).'); return; }
      const k = prog || PROG(nome), app = ctx.APPS[k] || ctx.APPS.bloco;
      if (k === 'navegador') return ctx.abrirJanela(app, { url: 'file:///' + this.letra(ctx, unidade) + '/' + nome });
      return ctx.abrirJanela(app, { unidade, nome, texto: a.texto });
    },
    letra(ctx, unidade) { const u = ctx.P.unidades(ctx.PC).find((x) => x.id === unidade); return u ? u.letra : '?:'; },
    /** Caixa "Escolher arquivo" simples (lista de todas as unidades). cb(unidade, nome) */
    escolherArquivo(ctx, cb) {
      const j = ctx.abrirJanela({ titulo: 'Escolher arquivo', icone: '📂', w: 460, h: 360, multi: true, render(c) {
        const us = ctx.P.unidades(ctx.PC); let h = '';
        us.forEach((u) => { const l = ctx.P.arquivos(u.id).filter((a) => !/\/\.pasta$/.test(a.nome)); if (!l.length) return; h += `<div class="mut" style="margin-top:6px">${esc(u.letra + ' ' + u.rotulo)}</div>` + l.map((a) => `<div class="lin" style="cursor:pointer" data-u="${esc(u.id)}" data-n="${esc(a.nome)}">${ICONE(a.nome)} ${esc(a.nome)}</div>`).join(''); });
        c.innerHTML = h || '<p class="mut">Nenhum arquivo em nenhuma unidade.</p>';
        c.querySelectorAll('[data-n]').forEach((d) => { d.onclick = () => { cb(d.dataset.u, d.dataset.n); try { j.el.querySelector('.x').click(); } catch (e) { /* ignora */ } }; });
      } });
    },
  };
  window.OSArquivos = OSArquivos;
  const imprimir = (ctx, titulo, texto) => { const inst = ctx.P.impressorasInstaladas(ctx.PC); if (!inst.length) return { ok: false, motivo: 'Nenhuma impressora instalada (programa Impressoras).' }; return ctx.P.imprimir(ctx.PC, (inst.find((x) => x.padrao) || inst[0]).id, titulo, texto); };
  const htmlParaTexto = (h) => { const d = document.createElement('div'); d.innerHTML = String(h || '').replace(/<\/(p|div|h[1-6]|li|tr)>/gi, '\n').replace(/<br\s*\/?>/gi, '\n'); return d.textContent.replace(/\n{3,}/g, '\n\n').trim(); };

  // ─────────────────────────── 🗂️ Arquivos ───────────────────────────
  OSComum.substituirApp('computador', { titulo: 'Arquivos', icone: '🗂️', w: 760, h: 470, render(c, j, extra, ctx) {
    const { P, PC, $, aviso } = ctx; let un = (extra && extra.unidade) || PC, pasta = (extra && extra.pasta) || '', sel = null, area = null; const hist = [];
    const sep = ctx.CONF.so === 'win' ? '\\' : '/';
    const ir = (u, p, semHist) => { if (!semHist) hist.push([un, pasta]); un = u; pasta = p; sel = null; desenhar(); };
    function itens() {
      const pre = pasta ? pasta + '/' : '', pastas = new Set(), arqs = [];
      P.arquivos(un).forEach((a) => { if (pre && a.nome.indexOf(pre) !== 0) return; const resto = a.nome.slice(pre.length); const i = resto.indexOf('/'); if (i >= 0) pastas.add(resto.slice(0, i)); else if (resto && resto !== '.pasta') arqs.push(Object.assign({}, a, { curto: resto })); });
      return [...pastas].sort().map((p) => ({ pasta: true, nome: pre + p, curto: p })).concat(arqs.sort((a, b) => a.curto.localeCompare(b.curto, 'pt')));
    }
    function desenhar() {
      const us = P.unidades(PC); if (!us.find((u) => u.id === un)) { un = PC; pasta = ''; }
      const u = us.find((x) => x.id === un) || us[0]; if (pasta && !P.arquivos(un).some((a) => a.nome.indexOf(pasta + '/') === 0)) pasta = ''; const l = itens();
      const caminho = (ctx.CONF.so === 'win' ? u.letra + '\\' : '/' + (u.letra || '').replace(':', '') + '/') + pasta.split('/').filter(Boolean).join(sep);
      c.innerHTML = `<div class="fm"><div class="fm-lado">${us.map((x) => `<div class="u${x.id === un ? ' sel' : ''}" data-u="${esc(x.id)}" title="${esc(x.rotulo)}">${x.tipo === 'pendrive' ? '💾' : x.tipo === 'rede' ? '🌐' : x.tipo === 'optico' ? '💿' : '🖴'} ${esc(x.letra)} ${esc(x.rotulo)}${x.tipo === 'optico' ? ` <button class="btn" data-ej="${esc(x.id)}" title="Ejetar (abre/fecha a gaveta do drive)" style="padding:0 5px">⏏</button>` : ''}</div>`).join('')}</div>
        <div class="fm-main"><div class="fm-bar"><button class="btn" id="vt" title="Voltar">←</button><button class="btn" id="up" title="Pasta acima">↑</button><div class="fm-cam">${esc(caminho)}</div>
        <button class="btn" id="np" title="Nova pasta">📁＋</button><select id="na"><option value="">＋ Novo arquivo…</option><option value="txt">📄 Texto (.txt)</option><option value="doc">📝 Documento (.doc)</option><option value="planilha">📊 Planilha (.planilha)</option><option value="html">🌐 Página (.html)</option><option value="site">🌐 Site de exemplo (pastas: css, js, img, dados)</option></select><button class="btn" id="cl" ${area ? '' : 'disabled'} title="Colar">📋 Colar</button></div>
        <div class="fm-lista"><table><tr><th>Nome</th><th>Tipo</th><th>Tamanho</th></tr>${l.map((it, i) => `<tr data-i="${i}" class="${sel === it.nome ? 'sel' : ''}"><td>${it.pasta ? '📁' : ICONE(it.nome)} ${esc(it.curto)}</td><td class="mut">${it.pasta ? 'Pasta' : (EXT(it.nome) || 'arquivo').toUpperCase()}</td><td class="mut">${it.pasta ? '' : TAM(it.tam)}</td></tr>`).join('') || '<tr><td colspan="3" class="mut">Pasta vazia. Botão direito para criar arquivos e pastas.</td></tr>'}</table></div>
        <div class="fm-rod">${l.length} item(ns) · ${esc(u.letra + ' ' + u.rotulo)}${u.tipo === 'optico' ? (u.semDisco ? (u.aberta ? ' — gaveta aberta' : ' — sem disco: abra a gaveta (⏏) e ponha um disco') : ' — somente leitura') : u.tipo === 'pendrive' ? ' — ' + u.gb + ' GB (USB)' : u.tipo === 'rede' ? ' — pasta de rede (SMB)' + (u.desconectada ? ' · ⚠ ' + esc(u.desconectada) : '') : u.disco ? ' — ' + esc(u.disco) : ''}${area ? ' · na área de transferência: ' + esc(area.nome.split('/').pop()) + (area.cortar ? ' (recortado)' : '') : ''}</div></div></div>`;
      const q = (s) => c.querySelector(s);
      c.querySelectorAll('[data-u]').forEach((d) => { d.onclick = () => ir(d.dataset.u, ''); });
      c.querySelectorAll('[data-ej]').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); const r = P.ejetar ? P.ejetar(b.dataset.ej) : null; if (r && r.ok === false && r.motivo) aviso(r.motivo); setTimeout(desenhar, 400); }; });   /* [273ª] ⏏ da unidade de DVD */
      q('#vt').onclick = () => { const h = hist.pop(); if (h) ir(h[0], h[1], true); };
      q('#up').onclick = () => { if (pasta) ir(un, pasta.split('/').slice(0, -1).join('/')); };
      q('#np').onclick = () => pedir('Nova pasta', 'Nova pasta', (t) => { const r = P.novaPasta ? P.novaPasta(un, (pasta ? pasta + '/' : '') + t) : P.salvarArquivo(un, (pasta ? pasta + '/' : '') + t + '/.pasta', ''); if (r && r.ok === false) aviso(r.motivo); desenhar(); });
      q('#na').onchange = (e) => { const t = e.target.value; e.target.value = ''; if (!t) return; if (t === 'site') { const r = window.Site361 ? Site361.criar(P, un, pasta) : null; aviso(r ? '🌐 Site de exemplo criado em ' + r + ' — abra o index.html (Navegador).' : 'Indisponível.'); desenhar(); return; }   /* [361ª] */ const base = { txt: 'Novo texto.txt', doc: 'Novo documento.doc', planilha: 'Nova planilha.planilha', html: 'Nova página.html' }[t]; pedir('Nome do arquivo', base, (n) => { const conteudo = t === 'html' ? '<!doctype html>\n<html><head><meta charset="utf-8"><title>Minha página</title>\n<style>body { font-family: Arial, sans-serif; padding: 16px; }</style></head>\n<body>\n<h1>Minha página</h1>\n<p>Escreva aqui. <a href="http://www.buscador.com">Buscador</a></p>\n<button id="bt">Clique</button> <span id="n">0</span>\n<script>\n/* [273ª] o JavaScript roda de verdade (abra no Navegador; o 🐞 mostra o console) */\nlet n = 0;\ndocument.getElementById("bt").onclick = () => { n++; document.getElementById("n").textContent = n; console.log("cliques:", n); };\n</script>\n</body></html>' : t === 'doc' ? '<!--documento--><p></p>' : t === 'planilha' ? '{"celulas":{}}' : ''; const r = P.salvarArquivo(un, (pasta ? pasta + '/' : '') + n, conteudo); if (!r.ok) { aviso(r.motivo); return; } desenhar(); }); };
      q('#cl').onclick = colar;
      c.querySelectorAll('[data-i]').forEach((tr) => {
        const it = l[+tr.dataset.i];
        tr.onclick = () => { sel = it.nome; c.querySelectorAll('tr.sel').forEach((x) => x.classList.remove('sel')); tr.classList.add('sel'); };
        tr.ondblclick = () => abrir(it);
        tr.oncontextmenu = (e) => { e.preventDefault(); e.stopPropagation(); sel = it.nome; menu(e, it); };
      });
      q('.fm-lista').oncontextmenu = (e) => { if (e.target.closest('tr[data-i]')) return; e.preventDefault(); e.stopPropagation(); menuFundo(e); };
    }
    function abrir(it, prog) { if (it.pasta) ir(un, it.nome); else OSArquivos.abrirArquivo(ctx, un, it.nome, prog); }
    function pedir(titulo, valor, ok) {
      const jj = ctx.abrirJanela({ titulo, icone: '✏️', w: 380, h: 170, multi: true, render(cc) { cc.innerHTML = `<div class="lin"><input type="text" id="v" style="flex:1" value="${esc(valor || '')}"></div><div class="lin"><button class="btn p" id="ok">OK</button><button class="btn" id="cc">Cancelar</button></div>`; const v = cc.querySelector('#v'), fim = () => { const t = v.value.trim(); fechar(); if (t) ok(t); }, fechar = () => { try { jj.el.querySelector('.x').click(); } catch (e) { /* ignora */ } }; setTimeout(() => { v.focus(); const i = v.value.lastIndexOf('.'); v.setSelectionRange(0, i > 0 ? i : v.value.length); }, 30); cc.querySelector('#ok').onclick = fim; v.onkeydown = (e) => { if (e.key === 'Enter') fim(); }; cc.querySelector('#cc').onclick = fechar; } });
    }
    function colar() {
      if (!area) return; const destino = (pasta ? pasta + '/' : '') + area.nome.split('/').pop();
      if (area.un === un && area.nome === destino) { aviso('Já está nesta pasta.'); return; }
      const todos = P.arquivos(area.un).filter((a) => a.nome === area.nome || a.nome.indexOf(area.nome + '/') === 0); let erro = null;
      todos.forEach((a) => { const novo = destino + a.nome.slice(area.nome.length); const r = P.salvarArquivo(un, novo, a.texto); if (!r.ok) erro = r.motivo; });
      if (erro) { aviso(erro); return; }
      if (area.cortar) { P.apagarArquivo(area.un, area.nome); area = null; }
      desenhar();
    }
    function menu(e, it) {
      const progs = [['bloco', '🗒️ Anotador'], ['documentos', '📝 Documentos'], ['planilhas', '📊 Planilhas'], ['navegador', '🌍 Navegador']];   /* [312ª] o bloco de notas virou o 🗒️ Anotador (js/os-simulators/os-anotador.js) */
      ctxMenu(e, [{ t: 'Abrir', ic: '📂', fn: () => abrir(it) }].concat(it.pasta ? [] : progs.map(([k, r]) => ({ t: 'Abrir com ' + r, fn: () => abrir(it, k) })))
        .concat(['-', { t: 'Copiar', ic: '📄', fn: () => { area = { un, nome: it.nome, cortar: false }; desenhar(); } }, { t: 'Recortar', ic: '✂️', fn: () => { area = { un, nome: it.nome, cortar: true }; desenhar(); } },
          { t: 'Renomear', ic: '✏️', fn: () => pedir('Renomear', it.curto, (t) => { const r = P.renomearArquivo ? P.renomearArquivo(un, it.nome, (pasta ? pasta + '/' : '') + t) : { ok: false, motivo: 'Indisponível.' }; if (!r.ok) aviso(r.motivo); desenhar(); }) },
          { t: 'Excluir', ic: '🗑', fn: () => { P.apagarArquivo(un, it.nome); desenhar(); } }, '-',
          { t: 'Criar atalho na área de trabalho', ic: '↗', off: it.pasta, fn: () => { const pc = window.PCSim.obj(PC), at = Object.assign({}, (pc && pc.pc && pc.pc.atalhos) || {}); at[ctx.CONF.so] = (at[ctx.CONF.so] || []).concat([{ id: Math.random().toString(36).slice(2, 8), nome: it.curto, icone: ICONE(it.nome), alvo: { tipo: 'arquivo', unidade: un, nome: it.nome } }]); window.PCSim.gravarPC(PC, { atalhos: at }, { rebuild: false }); ctx.desenharIcones(); aviso('Atalho criado na área de trabalho.'); } },
          { t: 'Imprimir', ic: '🖨️', off: it.pasta, fn: () => { const a = P.arquivos(un).find((x) => x.nome === it.nome); const tx = /^(doc|html?)$/.test(EXT(it.nome)) ? htmlParaTexto(a.texto) : a.texto; const r = imprimir(ctx, it.curto, tx); aviso(r.ok ? 'Enviado para ' + r.impressora : r.motivo); } }]));
    }
    function menuFundo(e) { ctxMenu(e, [{ t: 'Nova pasta', ic: '📁', fn: () => c.querySelector('#np').click() }, { t: 'Colar', ic: '📋', off: !area, fn: colar }, { t: 'Atualizar', ic: '↻', fn: desenhar }]); }
    function ctxMenu(e, ops) {
      let m = c.querySelector('.ctxmenu'); if (!m) { m = document.createElement('div'); m.className = 'ctxmenu'; c.appendChild(m); }
      const r = c.getBoundingClientRect(), k = r.width / c.offsetWidth || 1; m.style.left = Math.min(c.offsetWidth - 230, (e.clientX - r.left) / k) + 'px'; m.style.top = Math.min(c.offsetHeight - ops.length * 28 - 10, (e.clientY - r.top) / k) + 'px';
      m.innerHTML = ops.map((o, i) => (o === '-' ? '<hr>' : `<div class="item${o.off ? ' off' : ''}" data-o="${i}"><b>${o.ic || ''}</b>${esc(o.t)}</div>`)).join(''); m.classList.add('aberto');
      m.querySelectorAll('[data-o]').forEach((d) => { d.onclick = (ev) => { ev.stopPropagation(); m.classList.remove('aberto'); const o = ops[+d.dataset.o]; if (!o.off) o.fn(); }; });
      const fechar = (ev) => { if (!m.contains(ev.target)) { m.classList.remove('aberto'); c.removeEventListener('mousedown', fechar, true); } }; c.addEventListener('mousedown', fechar, true);
    }
    c.style.position = 'relative'; desenhar();
    j.salvarEstado = () => ({ unidade: un, pasta });
    ctx.loop(j, () => { const sig = JSON.stringify([P.unidades(PC).map((u) => u.id + (u.desconectada ? '!' : '')), P.arquivos(un).map((a) => a.nome + a.tam)]); if (sig !== j._sigU) { const ini = j._sigU == null; j._sigU = sig; if (!ini && !(c.querySelector('.ctxmenu.aberto'))) desenhar(); } }, 1500);
  } });

  // ─────────────────────────── 📝 Documentos ───────────────────────────
  OSComum.registrarApp('documentos', { titulo: 'Documentos', icone: '📝', w: 820, h: 560, multi: true, render(c, j, extra, ctx) {
    const { P, PC, $ } = ctx; extra = extra || {}; let nome = extra.nome || 'Documento.doc', un = extra.unidade || PC;
    c.style.cssText += ';display:flex;flex-direction:column;padding:0';
    const B = (cmd, rot, tit, val) => `<button data-c="${cmd}"${val ? ` data-v="${val}"` : ''} title="${tit}">${rot}</button>`;
    c.innerHTML = `<div class="doc-bar"><button id="nv" title="Novo">🗋</button><button id="ab" title="Abrir…">📂</button><button id="sv" title="Salvar">💾</button><span style="width:6px"></span>
      ${B('undo', '↶', 'Desfazer')}${B('redo', '↷', 'Refazer')}<span style="width:6px"></span>
      <select id="bl" title="Estilo"><option value="p">Normal</option><option value="h1">Título 1</option><option value="h2">Título 2</option><option value="h3">Título 3</option></select>
      <select id="ts" title="Tamanho"><option value="2">Pequeno</option><option value="3" selected>Normal</option><option value="4">Médio</option><option value="5">Grande</option><option value="6">Muito grande</option></select>
      ${B('bold', '<b>N</b>', 'Negrito')}${B('italic', '<i>I</i>', 'Itálico')}${B('underline', '<u>S</u>', 'Sublinhado')}${B('strikeThrough', '<s>T</s>', 'Tachado')}<input type="color" id="cor" value="#111111" title="Cor da letra" style="width:30px;height:24px;padding:0;border:0">
      ${B('justifyLeft', '⯇', 'Alinhar à esquerda')}${B('justifyCenter', '≡', 'Centralizar')}${B('justifyRight', '⯈', 'Alinhar à direita')}${B('justifyFull', '☰', 'Justificar')}
      ${B('insertUnorderedList', '•', 'Lista')}${B('insertOrderedList', '1.', 'Lista numerada')}${B('insertHorizontalRule', '―', 'Linha')}<button id="pr" title="Imprimir">🖨️</button></div>
      <div class="lin" style="padding:4px 8px;margin:0"><input type="text" id="nm" style="flex:1"><select id="un"></select><span id="msg" class="mut"></span></div>
      <div class="doc-fundo"><div class="doc-pag" contenteditable="true" spellcheck="false"></div></div><div class="fm-rod" id="cont"></div>`;
    const ed = $('.doc-pag', c), q = (s) => c.querySelector(s);
    const carregar = (texto) => { const t = String(texto || ''); ed.innerHTML = /^\s*<!--documento-->|<\/(p|h\d|div|ul|ol|b|i)>/i.test(t) ? t.replace(/^\s*<!--documento-->/, '').replace(/<script[\s\S]*?<\/script>/gi, '') : t.split('\n').map((l) => '<p>' + (esc(l) || '<br>') + '</p>').join(''); };
    const unidades = () => { const us = P.unidades(PC); q('#un').innerHTML = us.map((u) => `<option value="${esc(u.id)}"${u.id === un ? ' selected' : ''}>${esc(u.letra + ' ' + u.rotulo)}</option>`).join(''); };
    const contar = () => { const t = ed.textContent.trim(); q('#cont').textContent = (t ? t.split(/\s+/).length : 0) + ' palavra(s) · ' + t.length + ' caractere(s)'; };
    q('#nm').value = nome; unidades(); carregar(extra.texto); contar();
    const cmd = (k, v) => { ed.focus(); try { document.execCommand('styleWithCSS', false, true); document.execCommand(k, false, v || null); } catch (e) { /* ignora */ } contar(); };
    c.querySelectorAll('[data-c]').forEach((b) => { b.onmousedown = (e) => e.preventDefault(); b.onclick = () => cmd(b.dataset.c, b.dataset.v); });
    q('#bl').onchange = (e) => cmd('formatBlock', e.target.value); q('#ts').onchange = (e) => cmd('fontSize', e.target.value); q('#cor').onchange = (e) => cmd('foreColor', e.target.value);
    ed.addEventListener('input', contar);
    const msg = (t, ok) => { q('#msg').innerHTML = `<span class="${ok ? 'ok' : 'err'}">${esc(t)}</span>`; };
    q('#sv').onclick = () => { let n = q('#nm').value.trim() || 'Documento.doc'; if (!/\.[a-z0-9]+$/i.test(n)) n += '.doc'; un = q('#un').value; const r = P.salvarArquivo(un, n, '<!--documento-->' + ed.innerHTML); if (r.ok) { nome = r.nome; q('#nm').value = nome; msg('Salvo como ' + r.nome + '.', true); } else msg(r.motivo); };
    q('#nv').onclick = () => { ed.innerHTML = '<p><br></p>'; nome = 'Documento.doc'; q('#nm').value = nome; contar(); };
    q('#ab').onclick = () => OSArquivos.escolherArquivo(ctx, (u, n) => { const a = P.arquivos(u).find((x) => x.nome === n); if (!a) return; un = u; nome = n; q('#nm').value = n; unidades(); carregar(a.texto); contar(); });
    q('#pr').onclick = () => { const r = imprimir(ctx, nome.replace(/\.[a-z0-9]+$/i, ''), htmlParaTexto(ed.innerHTML)); r.ok ? msg('Enviado para ' + r.impressora + '.', true) : msg(r.motivo); };
    ed.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); q('#sv').click(); } });
    j.salvarEstado = () => ({ unidade: un, nome: q('#nm').value, texto: '<!--documento-->' + ed.innerHTML });
    setTimeout(() => ed.focus(), 60);
  } });

  // ─────────────────────────── 📊 Planilhas ───────────────────────────
  const COLS = 'ABCDEFGHIJKL'.split(''), LINHAS = 50;
  const Formula = {
    /** Avalia `expr` (sem o "="). get(ref) devolve o valor de outra célula. */
    avaliar(expr, get) {
      const tk = this.tokens(expr); let i = 0;
      const ver = () => tk[i], prox = () => tk[i++], espera = (v) => { if (!tk[i] || tk[i].v !== v) throw new Error('#ERRO!'); i++; };
      const num = (x) => { if (Array.isArray(x)) x = x[0]; if (typeof x === 'number') return x; if (typeof x === 'string' && /^#(ERRO|VALOR|DIV\/0|NOME|REF|CICLO)[!?]$/.test(x)) throw new Error(x); if (x === '' || x == null) return 0; if (typeof x === 'boolean') return x ? 1 : 0; const n = parseFloat(String(x).replace(/\./g, '').replace(',', '.')); if (isNaN(n)) throw new Error('#VALOR!'); return n; };
      const plano = (args) => [].concat(...args.map((a) => (Array.isArray(a) ? a : [a])));
      const FUN = {
        SOMA: (a) => plano(a).reduce((s, x) => s + (typeof x === 'number' ? x : 0), 0),
        'MÉDIA': (a) => { const n = plano(a).filter((x) => typeof x === 'number'); if (!n.length) throw new Error('#DIV/0!'); return n.reduce((s, x) => s + x, 0) / n.length; },
        'MÍN': (a) => Math.min(...plano(a).filter((x) => typeof x === 'number')), 'MÁX': (a) => Math.max(...plano(a).filter((x) => typeof x === 'number')),
        'CONT.NÚM': (a) => plano(a).filter((x) => typeof x === 'number').length, 'CONT.VALORES': (a) => plano(a).filter((x) => x !== '' && x != null).length,
        SE: (a) => (num(a[0]) ? (a[1] === undefined ? true : a[1]) : (a[2] === undefined ? false : a[2])), ARRED: (a) => { const f = Math.pow(10, num(a[1] || 0)); return Math.round(num(a[0]) * f) / f; }, ABS: (a) => Math.abs(num(a[0])), RAIZ: (a) => Math.sqrt(num(a[0])), 'MULT': (a) => plano(a).filter((x) => typeof x === 'number').reduce((s, x) => s * x, 1),
        HOJE: () => new Date().toLocaleDateString('pt-BR'), 'CONCATENAR': (a) => plano(a).join(''),
      };
      FUN.MEDIA = FUN['MÉDIA']; FUN.MIN = FUN['MÍN']; FUN.MAX = FUN['MÁX']; FUN['CONT.NUM'] = FUN['CONT.NÚM']; FUN.CONT = FUN['CONT.NÚM'];
      const prim = () => {
        const t = prox(); if (!t) throw new Error('#ERRO!');
        if (t.t === 'num') return t.v; if (t.t === 'str') return t.v;
        if (t.v === '(') { const v = comp(); espera(')'); return v; }
        if (t.v === '-') return -num(pot()); if (t.v === '+') return num(pot());
        if (t.t === 'id') {
          const nm = t.v.toUpperCase();
          if (ver() && ver().v === '(') { i++; const args = []; if (!(ver() && ver().v === ')')) { args.push(comp()); while (ver() && ver().v === ';') { i++; args.push(comp()); } } espera(')'); const f = FUN[nm]; if (!f) throw new Error('#NOME?'); return f(args); }
          if (/^[A-L]\d+$/.test(nm)) { if (ver() && ver().v === ':') { i++; const fim = prox(); if (!fim || !/^[A-L]\d+$/i.test(fim.v)) throw new Error('#REF!'); return Formula.intervalo(nm, fim.v.toUpperCase()).map((r) => get(r)); } return get(nm); }
          if (nm === 'VERDADEIRO') return true; if (nm === 'FALSO') return false;
          throw new Error('#NOME?');
        }
        throw new Error('#ERRO!');
      };
      const pot = () => { let a = prim(); while (ver() && ver().v === '^') { i++; a = Math.pow(num(a), num(prim())); } return a; };
      const mul = () => { let a = pot(); while (ver() && (ver().v === '*' || ver().v === '/')) { const o = prox().v, b = num(pot()); if (o === '*') a = num(a) * b; else { if (b === 0) throw new Error('#DIV/0!'); a = num(a) / b; } } return a; };
      const som = () => { let a = mul(); while (ver() && (ver().v === '+' || ver().v === '-')) { const o = prox().v, b = num(mul()); a = o === '+' ? num(a) + b : num(a) - b; } return a; };
      const conc = () => { let a = som(); while (ver() && ver().v === '&') { i++; a = String(Array.isArray(a) ? a[0] : a) + String(som()); } return a; };
      const comp = () => { let a = conc(); while (ver() && ['=', '<>', '<', '>', '<=', '>='].indexOf(ver().v) >= 0) { const o = prox().v, b = conc(), x = typeof a === 'number' || typeof b === 'number' ? num(a) : a, y = typeof a === 'number' || typeof b === 'number' ? num(b) : b; a = o === '=' ? x == y : o === '<>' ? x != y : o === '<' ? x < y : o === '>' ? x > y : o === '<=' ? x <= y : x >= y; } return a; };   // eslint-disable-line eqeqeq
      const v = comp(); if (i < tk.length) throw new Error('#ERRO!'); return Array.isArray(v) ? v[0] : v;
    },
    tokens(s) {
      const out = []; let i = 0;
      while (i < s.length) {
        const ch = s[i];
        if (/\s/.test(ch)) { i++; continue; }
        if (/\d/.test(ch) || (ch === ',' && /\d/.test(s[i + 1] || ''))) { let j = i; while (j < s.length && /[\d,.]/.test(s[j])) j++; const raw = s.slice(i, j); out.push({ t: 'num', v: parseFloat(raw.replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.')) }); i = j; continue; }
        if (ch === '"') { let j = i + 1; while (j < s.length && s[j] !== '"') j++; out.push({ t: 'str', v: s.slice(i + 1, j) }); i = j + 1; continue; }
        if (/[A-Za-zÀ-ú_]/.test(ch)) { let j = i; while (j < s.length && /[A-Za-zÀ-ú0-9_.]/.test(s[j])) j++; out.push({ t: 'id', v: s.slice(i, j) }); i = j; continue; }
        const dois = s.slice(i, i + 2); if (['<>', '<=', '>='].indexOf(dois) >= 0) { out.push({ t: 'op', v: dois }); i += 2; continue; }
        out.push({ t: 'op', v: ch }); i++;
      }
      return out;
    },
    intervalo(a, b) { const pa = this.pos(a), pb = this.pos(b), out = []; for (let r = Math.min(pa.r, pb.r); r <= Math.max(pa.r, pb.r); r++) for (let c = Math.min(pa.c, pb.c); c <= Math.max(pa.c, pb.c); c++) out.push(COLS[c] + (r + 1)); return out; },
    pos(ref) { const m = /^([A-L])(\d+)$/.exec(ref); return { c: COLS.indexOf(m[1]), r: +m[2] - 1 }; },
  };
  window.OSFormula = Formula;
  const fmt = (v) => (typeof v === 'number' ? (Number.isInteger(v) ? v.toLocaleString('pt-BR') : v.toLocaleString('pt-BR', { maximumFractionDigits: 6 })) : typeof v === 'boolean' ? (v ? 'VERDADEIRO' : 'FALSO') : String(v == null ? '' : v));
  OSComum.registrarApp('planilhas', { titulo: 'Planilhas', icone: '📊', w: 860, h: 540, multi: true, render(c, j, extra, ctx) {
    const { P, PC } = ctx; extra = extra || {}; let nome = extra.nome || 'Planilha.planilha', un = extra.unidade || PC, cel = {}, sel = 'A1';
    const carregar = (texto, n) => { cel = {}; const t = String(texto || ''); if (/\.csv$/i.test(n || '') && !/^\s*\{\s*"celulas"/.test(t)) { t.split(/\r?\n/).forEach((l, r) => { if (r >= LINHAS) return; l.split(';').forEach((v, ci) => { if (ci < COLS.length && v !== '') cel[COLS[ci] + (r + 1)] = v.replace(/^"|"$/g, ''); }); }); } else { try { cel = (JSON.parse(t || '{}').celulas) || {}; } catch (e) { cel = {}; } } };
    carregar(extra.texto, nome);
    c.style.cssText += ';display:flex;flex-direction:column;padding:0';
    c.innerHTML = `<div class="doc-bar"><button id="nv" title="Nova">🗋</button><button id="ab" title="Abrir…">📂</button><button id="sv" title="Salvar">💾</button><button id="csv" title="Exportar CSV (;)">⬇ CSV</button><button id="pr" title="Imprimir">🖨️</button><span style="width:8px"></span><b id="ref" style="width:46px;text-align:center"></b><input type="text" id="fx" style="flex:1" placeholder="valor ou =SOMA(A1:A5)"></div>
      <div class="lin" style="padding:4px 8px;margin:0"><input type="text" id="nm" style="flex:1"><select id="un"></select><span id="msg" class="mut"></span></div><div class="pl-grade" tabindex="0"></div>`;
    const q = (s) => c.querySelector(s), grade = q('.pl-grade');
    const unidades = () => { q('#un').innerHTML = P.unidades(PC).map((u) => `<option value="${esc(u.id)}"${u.id === un ? ' selected' : ''}>${esc(u.letra + ' ' + u.rotulo)}</option>`).join(''); };
    const valores = () => {   // recalcula tudo (com detecção de referência circular)
      const val = {}, est = {};
      const get = (ref) => { if (est[ref] === 1) throw new Error('#CICLO!'); if (ref in val) return val[ref]; const raw = cel[ref]; if (raw == null || raw === '') return ''; est[ref] = 1; let v; if (String(raw)[0] === '=') { try { v = Formula.avaliar(String(raw).slice(1), get); } catch (e) { v = { erro: e.message && e.message[0] === '#' ? e.message : '#ERRO!' }; } } else { const n = String(raw).trim(); v = /^-?\d{1,3}(\.\d{3})*(,\d+)?$|^-?\d+(,\d+)?$|^-?\d+\.\d+$/.test(n) ? parseFloat(n.replace(/\.(?=\d{3})/g, '').replace(',', '.')) : raw; } est[ref] = 2; val[ref] = v && v.erro ? v.erro : v; return val[ref]; };
      COLS.forEach((cc) => { for (let r = 1; r <= LINHAS; r++) { try { get(cc + r); } catch (e) { val[cc + r] = e.message; est[cc + r] = 2; } } });
      return val;
    };
    function desenhar() {
      const v = valores(); let h = '<table><tr><th class="ln"></th>' + COLS.map((x) => `<th>${x}</th>`).join('') + '</tr>';
      for (let r = 1; r <= LINHAS; r++) { h += `<tr><th class="ln">${r}</th>` + COLS.map((x) => { const k = x + r, vv = v[k], erro = typeof vv === 'string' && /^#[A-Z/!?Í]+/.test(vv) && String(cel[k] || '')[0] === '='; return `<td data-k="${k}" class="${k === sel ? 'sel ' : ''}${typeof vv === 'number' ? 'num' : ''}${erro ? ' erro' : ''}">${esc(fmt(vv))}</td>`; }).join('') + '</tr>'; }
      grade.innerHTML = h + '</table>'; q('#ref').textContent = sel; if (document.activeElement !== q('#fx')) q('#fx').value = cel[sel] || '';
      grade.querySelectorAll('td[data-k]').forEach((td) => { td.onmousedown = () => { sel = td.dataset.k; marcar(); }; td.ondblclick = () => { q('#fx').focus(); }; });
    }
    const marcar = () => { grade.querySelectorAll('td.sel').forEach((t) => t.classList.remove('sel')); const td = grade.querySelector(`td[data-k="${sel}"]`); if (td) { td.classList.add('sel'); td.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } q('#ref').textContent = sel; q('#fx').value = cel[sel] || ''; };
    const mover = (dc, dr) => { const p = Formula.pos(sel), c2 = Math.max(0, Math.min(COLS.length - 1, p.c + dc)), r2 = Math.max(0, Math.min(LINHAS - 1, p.r + dr)); sel = COLS[c2] + (r2 + 1); marcar(); };
    const gravar = (v) => { if (v === '' || v == null) delete cel[sel]; else cel[sel] = v; desenhar(); };
    q('#fx').onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); gravar(q('#fx').value); mover(e.key === 'Tab' ? 1 : 0, e.key === 'Enter' ? 1 : 0); grade.focus(); } else if (e.key === 'Escape') { q('#fx').value = cel[sel] || ''; grade.focus(); } };
    grade.addEventListener('keydown', (e) => {
      const k = e.key;
      if (k === 'ArrowUp') { mover(0, -1); e.preventDefault(); } else if (k === 'ArrowDown' || k === 'Enter') { mover(0, 1); e.preventDefault(); } else if (k === 'ArrowLeft') { mover(-1, 0); e.preventDefault(); } else if (k === 'ArrowRight' || k === 'Tab') { mover(1, 0); e.preventDefault(); }
      else if (k === 'Delete' || k === 'Backspace') { gravar(''); e.preventDefault(); }
      else if (k === 'F2') { q('#fx').focus(); e.preventDefault(); }
      else if (k.length === 1 && !e.ctrlKey && !e.metaKey) { q('#fx').value = ''; q('#fx').focus(); }   // digitar começa a editar a célula
      e.stopPropagation();
    });
    const msg = (t, ok) => { q('#msg').innerHTML = `<span class="${ok ? 'ok' : 'err'}">${esc(t)}</span>`; };
    const csv = () => { let max = 0, mc = 0; Object.keys(cel).forEach((k) => { const p = Formula.pos(k); max = Math.max(max, p.r + 1); mc = Math.max(mc, p.c + 1); }); const v = valores(), l = []; for (let r = 1; r <= max; r++) l.push(COLS.slice(0, mc).map((x) => { const s = fmt(v[x + r]); return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(';')); return l.join('\n'); };
    q('#nm').value = nome; unidades();
    q('#sv').onclick = () => { let n = q('#nm').value.trim() || 'Planilha.planilha'; if (!/\.[a-z0-9]+$/i.test(n)) n += '.planilha'; un = q('#un').value; const r = P.salvarArquivo(un, n, /\.csv$/i.test(n) ? csv() : JSON.stringify({ celulas: cel })); if (r.ok) { nome = r.nome; q('#nm').value = nome; msg('Salvo como ' + r.nome + '.', true); } else msg(r.motivo); };
    q('#csv').onclick = () => { un = q('#un').value; const n = (q('#nm').value.trim() || 'Planilha').replace(/\.[a-z0-9]+$/i, '') + '.csv'; const r = P.salvarArquivo(un, n, csv()); r.ok ? msg('Exportado: ' + r.nome + ' (separador ";")', true) : msg(r.motivo); };
    q('#nv').onclick = () => { cel = {}; nome = 'Planilha.planilha'; q('#nm').value = nome; sel = 'A1'; desenhar(); };
    q('#ab').onclick = () => OSArquivos.escolherArquivo(ctx, (u, n) => { const a = P.arquivos(u).find((x) => x.nome === n); if (!a) return; un = u; nome = n; q('#nm').value = n; unidades(); carregar(a.texto, n); sel = 'A1'; desenhar(); });
    q('#pr').onclick = () => { const r = imprimir(ctx, nome.replace(/\.[a-z0-9]+$/i, ''), csv().replace(/;/g, '\t')); r.ok ? msg('Enviado para ' + r.impressora + '.', true) : msg(r.motivo); };
    j.salvarEstado = () => ({ unidade: un, nome: q('#nm').value, texto: JSON.stringify({ celulas: cel }) });
    desenhar(); setTimeout(() => grade.focus(), 60);
  } });

  // ─────────────────────────── 🌍 Navegador ───────────────────────────
  const SITES = {
    'www.buscador.com': () => window.SearchEngineInterpreter ? SearchEngineInterpreter.paginaHTML('') : `<div class="pg" style="text-align:center;padding-top:60px"><div style="font-size:42px;font-weight:700;letter-spacing:1px"><span style="color:#2563eb">Busca</span><span style="color:#16a34a">dor</span></div><div class="mut" style="margin:6px 0 18px">buscador da internet simulada</div><form data-busca="1"><input type="text" name="q" style="width:60%;font-size:15px;padding:8px" placeholder="Pesquisar…"> <button class="btn p">Pesquisar</button></form><p class="mut" style="margin-top:30px">Experimente: rede, cabo, IP, DNS, energia, impressora</p></div>`,
    'noticias.exemplo.com.br': () => `<div class="pg"><h1>📰 Notícias (internet simulada)</h1><p><b>Tecnologia:</b> escolas investem em laboratórios de redes com cabeamento estruturado Cat6.</p><p><b>Energia:</b> horário de ponta vai das 18 h às 21 h nos dias úteis — a tarifa é mais cara.</p><p><b>Segurança:</b> redes de proteção em janelas devem ser trocadas a cada 3 a 5 anos.</p><p><a href="http://www.buscador.com">← Buscador</a> · <a href="http://wiki.exemplo.org">Enciclopédia</a></p></div>`,
    'wiki.exemplo.org': (q) => { const T = { rede: 'Rede de computadores: computadores ligados por cabos (par trançado Cat5e/Cat6, até 100 m por canal) ou Wi-Fi a um switch.', ip: 'Endereço IP: número que identifica o aparelho na rede (ex.: 192.168.1.100). A máscara diz quais IPs estão na mesma rede; o gateway leva para fora dela.', dns: 'DNS: o "catálogo" que traduz nomes (nas01.empresa.local, www.buscador.com) para endereços IP.', cabo: 'Cabo de rede: pares trançados com conectores RJ45. O canal completo (patch cords + cabo horizontal) não deve passar de 100 m.', energia: 'Energia elétrica: o quadro de distribuição alimenta os circuitos; cada circuito tem um disjuntor que desarma em sobrecarga.', impressora: 'Impressora de rede: usa IP fixo; os computadores instalam pelo IP ou pela fila do servidor de impressão.' }; const k = Object.keys(T).find((x) => (q || '').toLowerCase().indexOf(x) >= 0); return `<div class="pg"><h1>📚 Enciclopédia${k ? ' — ' + k.toUpperCase() : ''}</h1>${k ? '<p>' + esc(T[k]) + '</p>' : Object.keys(T).map((x) => `<p><a href="http://wiki.exemplo.org/?q=${x}">${x.toUpperCase()}</a> — ${esc(T[x].slice(0, 70))}…</p>`).join('')}<p><a href="http://www.buscador.com">← Buscador</a></p></div>`; },
    'www.ruidario.com.br': () => `<div class="pg" style="padding:10px 12px"><h1 style="margin:0 0 6px">🎛️ Ruidário — estúdio de efeitos sonoros</h1><p class="mut" style="margin:0 0 8px">Gere sons de jogo (estilo Bfxr), toque o sintetizador, monte batidas e guarde seus sons. Também instalado como programa neste PC.</p><div data-ruidario-site="1" style="height:520px;border-radius:8px;overflow:hidden"></div></div>`,   /* [222ª] */
    /* [360ª] "No sistema de pcs simulados do app, deve ser possível acessar as notícias e acontecimentos da cidade fictícia ou cenário do app": o jornal do cenário (js/noticias-360.js) */
    'www.diariodocatalogo.com.br': () => (window.Noticias360 ? Noticias360.paginaHTML() : '<div class="pg"><h1>📰 Diário do Catálogo</h1><p class="mut">Redação fora do ar.</p></div>'),
    'loja.exemplo.com.br': () => `<div class="pg"><h1>🛒 Loja (internet simulada)</h1><table><tr><th>Produto</th><th>Preço</th></tr><tr><td>Cabo de rede Cat6 (caixa 305 m)</td><td>R$ 980,00</td></tr><tr><td>Switch 24 portas gigabit</td><td>R$ 1.800,00</td></tr><tr><td>Pendrive 64 GB</td><td>R$ 45,00</td></tr></table><p class="mut">Simulação: nada é vendido de verdade.</p></div>`,
  };
  const BUSCA = (q) => window.SearchEngineInterpreter ? SearchEngineInterpreter.paginaHTML(q || '') : BUSCA0(q);   /* [233ª] buscador com interpretador semântico local */
  const BUSCA0 = (q) => { const t = (q || '').toLowerCase(), res = [['Enciclopédia — ' + q, 'http://wiki.exemplo.org/?q=' + encodeURIComponent(q)], ['Diário do Catálogo — notícias do cenário', 'http://www.diariodocatalogo.com.br'], ['Notícias', 'http://noticias.exemplo.com.br'], ['Loja de informática', 'http://loja.exemplo.com.br'], ['Ruidário — efeitos sonoros', 'http://www.ruidario.com.br']]; return `<div class="pg"><div style="font-size:22px;font-weight:700"><span style="color:#2563eb">Busca</span><span style="color:#16a34a">dor</span></div><p class="mut">Resultados para "${esc(q)}" (internet simulada)</p>${res.map(([n, u]) => `<p><a href="${esc(u)}">${esc(n)}</a><br><span class="mut">${esc(u)}</span></p>`).join('')}${t ? '' : ''}</div>`; };
  /* [363ª] barra de favoritos (nos 3 sistemas): o 1º é o buscador; o Diário do Catálogo é o site de notícias do cenário */
  const FAVS = [['Buscador', 'http://www.buscador.com', '🔎'], ['Diário do Catálogo', 'http://www.diariodocatalogo.com.br', '📰'], ['Enciclopédia', 'http://wiki.exemplo.org', '📚'], ['Notícias', 'http://noticias.exemplo.com.br', '🗞️'], ['Ruidário', 'http://www.ruidario.com.br', '🎛️'], ['Loja', 'http://loja.exemplo.com.br', '🛒'], ['Ajuda do app', 'http://ajuda.catalogo.com.br', '❔']];
  OSComum.registrarApp('navegador', OSComum._naveg376 = { titulo: 'Navegador', icone: '🌍', w: 860, h: 560, multi: true, render(c, j, extra, ctx) {
    const { P, PC } = ctx; extra = extra || {}; const hist = [], fut = [];
    const INICIO = 'inicio://';
    c.style.cssText += ';display:flex;flex-direction:column;padding:0';
    c.innerHTML = `<div class="nav-bar"><button class="btn" id="vt">←</button><button class="btn" id="av">→</button><button class="btn" id="rc">↻</button><button class="btn" id="hm">🏠</button><input type="text" id="url"><button class="btn p" id="ir">Ir</button><button class="btn" id="cod" title="Ver/editar o código-fonte da página (arquivo .html)">&lt;/&gt;</button><button class="btn" id="dbg" title="Console da página (console.log e erros do JavaScript)">🐞<span id="ndbg"></span></button></div><div class="nav-fav" title="Barra de favoritos">${FAVS.map(([n, u, i]) => `<a data-fav="${esc(u)}" title="${esc(u)}">${i} ${esc(n)}</a>`).join('')}</div><div class="nav-pg"></div><div class="nav-dev"><div class="nav-dev-cab" title="Arraste esta barra para mudar a altura do console"><b>🐞 Console</b><span class="mut" id="dinfo"></span><span style="flex:1"></span><button class="btn" id="dlimpa" title="Limpar o console">🚫</button><button class="btn" id="dfecha" title="Fechar o console">✕</button></div><div class="nav-con"></div><div class="nav-dev-in"><span>›</span><input id="deval" spellcheck="false" placeholder="JavaScript para rodar na página (Enter) — páginas .html do disco"></div></div>`;
    const q = (s) => c.querySelector(s), pg = q('.nav-pg');
    let atual = extra.url || INICIO;
    const erro = (tit, txt, cod) => `<div class="erro"><div style="font-size:50px">${cod === 'rede' ? '🔌' : cod === 'dns' ? '❓' : '🚫'}</div><b>${esc(tit)}</b><div>${esc(txt)}</div></div>`;
    const sanitizar = (h) => String(h || '').replace(/<script[\s\S]*?<\/script>/gi, '').replace(/\son\w+="[^"]*"/gi, '').replace(/\son\w+='[^']*'/gi, '').replace(/javascript:/gi, '');
    if (extra.paginas376) { extra.paginas376(pagina); return; }   /* [376ª] o navegador do celular usa as mesmas páginas (internet simulada, rede local e arquivos) */
    function intranet(host, caminho) {
      const NM = window.NetworkManager, NS = window.NetServices, S = window.PCSim, map = S.mapaAtivo() || NetworkManager.SEM_MAPA375, eu = S.obj(PC, map); if (!NM || !eu) return erro('Rede indisponível', 'Sem pilha de rede.', 'rede');
      const e = NM.estado(map, eu); if (!e.link) return erro('Sem conexão', 'Cabo de rede desconectado (ou Wi-Fi desligado). Confira o cabo até a tomada de rede/switch.', 'rede');
      let ip = host; if (!NM.ipValido(host)) { if (!NS) return erro('Não foi possível encontrar ' + host, 'Sem servidor DNS na rede.', 'dns'); const r = NS.resolver(map, eu, host); if (!r.ok) return erro('Não foi possível encontrar o site ' + host, r.motivo, 'dns'); ip = r.ip; }
      const alvo = (window.Rede376 && Rede376.apPorIp(map, ip)) || NM.tabela(map).find((x) => x.e.ip === ip && x.o.id !== PC); if (!alvo) return erro('Este site não pode ser acessado', 'Nenhum aparelho responde em ' + ip + ' (tempo esgotado).', 'rede');
      if (!NM.alcanca(map, eu, alvo.o)) { const pg2 = NM.ping(map, eu, ip); return erro('Este site não pode ser acessado', (pg2 && pg2.motivo) || 'Sem rota até ' + ip + '.', 'rede'); }
      const o = alvo.o, tipo = o.tipo, cl = S.classeDe(tipo), nomeH = alvo.e.hostname || o.nome || ip;
      if (alvo.ap376) return '<div data-ap376="' + esc(o.id) + '" style="min-height:100%"></div>';   /* [376ª] página de administração do Access Point */
      if (cl === 'impressora' && window.PrinterEngine) { const PE = PrinterEngine, d = PE.dados(o), f = PE.familia(o); return `<div class="pg"><h1>🖨️ ${esc(o.nome || f.rotulo)}</h1><p class="mut">Servidor web embutido da impressora · ${esc(ip)}</p><table><tr><td>Estado</td><td><b>${esc(PE.status(o))}</b></td></tr><tr><td>Modelo</td><td>${esc(f.rotulo)}</td></tr><tr><td>${esc(f.consumivel || 'toner')}</td><td>${d.toner} %</td></tr><tr><td>Papel</td><td>${d.papel} folhas</td></tr><tr><td>Trabalhos na fila</td><td>${(d.fila || []).filter((t) => t.status !== 'impresso').length}</td></tr><tr><td>Páginas impressas</td><td>${d.contador}</td></tr></table></div>`; }
      if (tipo === 'nas_storage' && NS) { const cfg = NS.nasCfg(o), sh = caminho.replace(/^\/+/, '').split('/')[0]; if (sh) { const s = cfg.compartilhamentos.find((x) => x.nome === sh); if (!s) return erro('404', 'Compartilhamento inexistente.'); const fs = Object.keys(cfg.arquivos[sh] || {}); return `<div class="pg"><h1>🗄️ ${esc(nomeH)} / ${esc(sh)}</h1><p><a href="http://${esc(host)}/">← compartilhamentos</a></p>${fs.map((n) => `<p>📄 ${esc(n)} <span class="mut">${String(cfg.arquivos[sh][n] || '').length} B</span></p>`).join('') || '<p class="mut">Vazio.</p>'}</div>`; } return `<div class="pg"><h1>🗄️ ${esc(nomeH)} — painel do NAS</h1><p class="mut">${cfg.discos} × ${cfg.tbPorDisco} TB em ${esc(cfg.raid)}</p>${cfg.compartilhamentos.map((s) => `<p>📁 <a href="http://${esc(host)}/${esc(s.nome)}">${esc(s.nome)}</a> <span class="mut">${s.acesso === 'ro' ? 'somente leitura' : 'leitura e gravação'}</span></p>`).join('')}</div>`; }
      if (tipo === 'servidor_dns' && NS) { const rg = NS.registros(map, o); return `<div class="pg"><h1>🌐 ${esc(nomeH)} — DNS</h1><p class="mut">Zona ${esc(NS.dnsCfg(o).zona)}</p><table><tr><th>Nome</th><th>Endereço</th></tr>${rg.map((x) => `<tr><td>${esc(x.nome)}</td><td>${esc(x.ip)}</td></tr>`).join('')}</table></div>`; }
      if (tipo === 'firewall_utm' && NS) return `<div class="pg"><h1>🧱 ${esc(nomeH)} — Firewall</h1><p>Painel de administração. ${NS.fwCfg(o).regras.length} regra(s) · política padrão: ${esc(NS.fwCfg(o).padrao)}.</p><p class="mut">Login de administrador necessário para alterar (use o programa "Serviços de Rede").</p></div>`;
      if (window.CameraEngine && CameraEngine.ehCamera && CameraEngine.ehCamera(tipo)) return `<div class="pg"><h1>📹 Câmera IP — ${esc(nomeH)}</h1><p>Vídeo ao vivo por RTSP (porta 554). Use a <b>Central CFTV</b> para ver a imagem.</p></div>`;
      if (cl === 'desktop' || cl === 'notebook') return erro('Conexão recusada', nomeH + ' (' + ip + ') não tem servidor web (porta 80 fechada).');
      return `<div class="pg"><h1>${esc(nomeH)}</h1><p>Página de configuração do aparelho (${esc(ip)}).</p></div>`;
    }
    function internet(host, caminho, busca, par) {
      const NM = window.NetworkManager, S = window.PCSim, map = S.mapaAtivo() || NetworkManager.SEM_MAPA375, eu = S.obj(PC, map), e = NM.estado(map, eu);
      if (!e.link) return erro('Sem internet', 'Cabo de rede desconectado.', 'rede');
      if (!e.ip || /^169\.254/.test(e.ip)) return erro('Sem internet', 'O computador não recebeu IP (DHCP não respondeu).', 'rede');
      if (!e.gateway || !NM.ping(map, eu, NM.lan(map).gateway).ok) return erro('Sem internet', 'Sem rota até o gateway ' + (e.gateway || '(não configurado)') + '.', 'rede');
      if (!e.dns) return erro('Não foi possível encontrar ' + host, 'Nenhum servidor DNS configurado.', 'dns');
      const NS = window.NetServices, srv = NS && NS.servidoresDns(map).find((s) => window.InfraRede.rede(s).ip === e.dns);
      if (srv && !(NS.dnsCfg(srv).ligado && NS.ativo(map, srv))) return erro('Não foi possível encontrar ' + host, 'O servidor DNS ' + e.dns + ' não respondeu.', 'dns');
      if (window.Web375) { const h375 = Web375.pagina(host, caminho, par); if (h375) return h375; }   /* [375ª J] buscador, Enciclopédia, Ajuda, Diário e Notícias com páginas de verdade (js/web-375.js) */
      const f = SITES[host]; if (!f) return erro('Não foi possível encontrar o site ' + host, 'O DNS respondeu: domínio inexistente (na internet simulada só existem www.buscador.com, www.diariodocatalogo.com.br, noticias.exemplo.com.br, wiki.exemplo.org, loja.exemplo.com.br, ajuda.catalogo.com.br e www.ruidario.com.br).', 'dns');
      return busca != null && host === 'www.buscador.com' ? BUSCA(busca) : f(busca);
    }
    function pagina(url) {
      if (url === INICIO) { const NM = window.NetworkManager, S = window.PCSim, map = S.mapaAtivo() || NetworkManager.SEM_MAPA375, objs = (map.objects || []); const intr = []; objs.forEach((o) => { if (/^(nas_storage|servidor_dns|firewall_utm)$/.test(o.tipo) && window.InfraRede) intr.push([InfraRede.rede(o).hostname, 'http://' + InfraRede.rede(o).hostname.toLowerCase()]); else if (S.classeDe(o.tipo) === 'impressora' && window.PrinterEngine && PrinterEngine.familia(o).rj45) intr.push([(o.nome || 'Impressora'), 'http://' + PrinterEngine.dados(o).ip]); });
        return `<div class="pg"><h1>🏠 Página inicial</h1><p><b>Internet (simulada)</b></p><p><a href="http://www.buscador.com">www.buscador.com</a> · <a href="http://www.diariodocatalogo.com.br">📰 www.diariodocatalogo.com.br</a> · <a href="http://noticias.exemplo.com.br">noticias.exemplo.com.br</a> · <a href="http://wiki.exemplo.org">wiki.exemplo.org</a> · <a href="http://www.ruidario.com.br">www.ruidario.com.br</a> · <a href="http://loja.exemplo.com.br">loja.exemplo.com.br</a></p><p><b>Intranet (aparelhos da rede do mapa)</b></p>${intr.map(([n, u]) => `<p><a href="${esc(u)}">${esc(n)}</a> <span class="mut">${esc(u)}</span></p>`).join('') || '<p class="mut">Nenhum servidor/impressora de rede no mapa.</p>'}<p><b>Arquivos</b>: digite file:///C:/pagina.html para abrir uma página salva nos discos.</p></div>`; }
      let m = /^file:\/\/\/?([A-Za-z]:)\/(.*)$/.exec(url);
      if (m) { const u = P.unidades(PC).find((x) => x.letra.toUpperCase() === m[1].toUpperCase()); if (!u) return erro('Arquivo não encontrado', 'Unidade ' + m[1] + ' inexistente.'); const a = P.arquivos(u.id).find((x) => x.nome === decodeURIComponent(m[2])); if (!a) return erro('Arquivo não encontrado', decodeURIComponent(m[2])); return /\.html?$/i.test(a.nome) ? '<div class="pg">' + sanitizar(a.texto) + '</div>' : '<pre class="pg">' + esc(a.texto) + '</pre>'; }
      m = /^(https?):\/\/([^/?#]+)([^?#]*)(\?[^#]*)?/i.exec(url); if (!m) return erro('Endereço inválido', url);
      const host = m[2].toLowerCase(), caminho = m[3] || '/', busca = m[4] ? new URLSearchParams(m[4]).get('q') : null; if (m[4] && window.BuscadorDocs363) { const av = new URLSearchParams(m[4]).get('avancada'); if (av != null) BuscadorDocs363.definirAvancada(av === '1'); }
      if (/\.(com|org|br|net|gov|edu)$/.test(host) && !/\.local$/.test(host)) return internet(host, caminho, busca, new URLSearchParams(m[4] || ''));
      return intranet(host, caminho);
    }
    function ir(url, semHist) {
      url = String(url || '').trim(); if (!url) return; if (!/^[a-z]{2,}:/i.test(url)) url = /^[A-Za-z]:[\\/]/.test(url) ? 'file:///' + url.replace(/\\/g, '/') : /\s/.test(url) ? 'http://www.buscador.com/?q=' + encodeURIComponent(url) : 'http://' + url;
      if (!semHist && atual) { hist.push(atual); fut.length = 0; } atual = url; q('#url').value = url === INICIO ? '' : url;
      pg.innerHTML = '<div class="pg mut">Carregando…</div>';
      const mF = /^file:\/\/\/?([A-Za-z]:)\/(.*)$/.exec(url); arqAtual = null; limparCon(); logCon('info', 'Navegou para ' + (url === INICIO ? 'a página inicial' : url) + ' — ' + new Date().toLocaleTimeString('pt-BR'));
      if (mF && /\.html?$/i.test(decodeURIComponent(mF[2]).split(/[?#]/)[0])) { setTimeout(() => { try { if (!paginaArquivo(mF[1], decodeURIComponent(mF[2]).split(/[?#]/)[0])) pg.innerHTML = erro('Arquivo não encontrado', decodeURIComponent(mF[2])); } catch (e) { pg.innerHTML = erro('Erro', e.message); } ctx.$('.tt', j.el).textContent = '🌍  ' + url + ' — ' + ctx.nomeApp('navegador', 'Navegador'); }, 120); return; }   /* [273ª] página .html local: FUNCIONAL (JavaScript/DOM de verdade, numa moldura isolada) */
      setTimeout(() => { let h; try { h = pagina(url); } catch (e) { h = erro('Erro', e.message); } pg.innerHTML = h; pg.scrollTop = 0; if (window.Rede376) Rede376.montarPagina(pg, PC); if (window.Ruidario) pg.querySelectorAll('[data-ruidario-site]').forEach((el) => Ruidario.montar(el, { compacto: true }));   /* [222ª] site do Ruidário */ ctx.$('.tt', j.el).textContent = '🌍  ' + (url === INICIO ? 'Página inicial' : url) + ' — ' + ctx.nomeApp('navegador', 'Navegador'); }, 180);
    }
    /* [273ª] "deve ser possível fazer arquivos .htm/.html funcionais. O próprio interpretador do javascript/DOM pode ser usado para renderizar":
       a página do disco simulado roda no próprio navegador, num <iframe sandbox="allow-scripts allow-forms"> SEM allow-same-origin (origem opaca:
       o script da página não alcança o app nem os dados do mapa). Antes de montar, os <link rel="stylesheet" href> e <script src> que apontam
       para arquivos da MESMA unidade são embutidos (e <img src> com arquivo cujo texto é um data: URL). Um script de apoio, posto antes de tudo,
       manda para o navegador: cliques em links (outra página .html do disco, http://… da internet/intranet simulada), envio de formulários,
       console.log/erros (painel 🐞) e Esc (sair da tela); troca alert/confirm/prompt por avisos dentro da página (os modais nativos travariam o
       app) e dá localStorage/sessionStorage em memória (a origem opaca não tem armazenamento). */
    let arqAtual = null, nErros = 0;
    const con = q('.nav-con'), limparCon = () => { con.innerHTML = ''; nErros = 0; q('#ndbg').textContent = ''; };
    const logCon = (k, txt) => { const d = document.createElement('div'); d.className = k === 'error' ? 'e' : k === 'warn' ? 'w' : k === 'result' || k === 'cmd' ? 'r' : ''; d.textContent = (k === 'error' ? '✖ ' : k === 'warn' ? '⚠ ' : k === 'cmd' ? '» ' : k === 'result' ? '← ' : '› ') + txt; con.appendChild(d); con.scrollTop = con.scrollHeight; if (k === 'error') { nErros++; q('#ndbg').textContent = ' ' + nErros; } };
    /* [363ª] o 🐞 abria uma faixa vazia (0 px de altura, parecia que nada acontecia): agora mostra a navegação, os avisos e o que a página
       escreveu, com uma linha explicando quando ainda não há nada */
    /* [363ª J] "o botão 'Console da página' não está aparecendo o console": o painel virou um console de verdade (como o das ferramentas
       do desenvolvedor): faixa própria embaixo da página com título, 🚫 limpar, ✕ fechar, altura arrastável e uma linha para rodar JavaScript
       na página (.html do disco) — o resultado volta como "←". O número de erros continua no 🐞. */
    const dev = q('.nav-dev'); con.classList.add('aberto');
    q('#dlimpa').onclick = () => { limparCon(); };
    q('#dfecha').onclick = () => { dev.classList.remove('aberto'); q('#dbg').classList.remove('p'); };
    q('.nav-dev-cab').addEventListener('mousedown', (e) => { if (e.target.closest('button')) return; e.preventDefault(); const r = c.getBoundingClientRect(), k = r.height / c.offsetHeight || 1, y0 = e.clientY, h0 = dev.offsetHeight; const mv = (ev) => { dev.style.height = Math.max(70, Math.min(c.offsetHeight - 120, h0 - (ev.clientY - y0) / k)) + 'px'; }; const up = () => { document.removeEventListener('mousemove', mv, true); document.removeEventListener('mouseup', up, true); }; document.addEventListener('mousemove', mv, true); document.addEventListener('mouseup', up, true); });
    q('#deval').addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key !== 'Enter') return; const code = e.target.value; if (!code.trim()) return; e.target.value = ''; logCon('cmd', code); const fr = pg.querySelector('iframe'); if (!fr || !fr.contentWindow) { logCon('warn', 'Esta página não tem JavaScript (sites da internet simulada); abra uma página .html do disco (file:///…).'); return; } try { fr.contentWindow.postMessage({ __pc363eval: code }, '*'); } catch (er) { logCon('error', String(er)); } });
    q('#dbg').onclick = () => { const ab = dev.classList.toggle('aberto'); q('#dbg').classList.toggle('p', ab); if (ab) setTimeout(() => { try { q('#deval').focus(); } catch (e) { /* ignora */ } }, 30); if (ab && !con.children.length) logCon('info', 'Console vazio — nenhum console.log nem erro nesta página' + (arqAtual ? '' : ' (os sites da internet simulada não têm JavaScript; as páginas .html do disco, file:///…, mostram aqui o que escrevem)') + '.'); };
    c.querySelector('.nav-fav').addEventListener('click', (e) => { const a = e.target.closest('[data-fav]'); if (!a) return; e.preventDefault(); ir(a.dataset.fav); });
    q('#cod').onclick = () => { if (!arqAtual) { ctx.aviso('Só para páginas .html do disco (file:///…).'); return; } const a = P.arquivos(arqAtual.un).find((x) => x.nome === arqAtual.nome); if (a) ctx.abrirJanela(ctx.APPS.bloco, { unidade: arqAtual.un, nome: a.nome, texto: a.texto }); };
    const APOIO = '<script>(function(){var P=function(m){try{m.__pc273=1;parent.postMessage(m,"*")}catch(e){}};'
      + '["log","info","warn","error"].forEach(function(k){var o=console[k];console[k]=function(){var a=[].map.call(arguments,function(x){try{return typeof x==="object"?JSON.stringify(x):String(x)}catch(e){return String(x)}}).join(" ");P({t:"log",k:k,a:a});if(o)o.apply(console,arguments)}});'
      + 'window.addEventListener("error",function(e){P({t:"log",k:"error",a:(e.message||"erro")+(e.lineno?" (linha "+e.lineno+")":"")})});'
      + 'var caixa=function(t){var d=document.createElement("div");d.setAttribute("data-pcaviso","1");d.style.cssText="position:fixed;left:50%;top:"+(18+document.querySelectorAll("[data-pcaviso]").length*60)+"px;transform:translateX(-50%);z-index:2147483647;max-width:80%;background:#1f2937;color:#f9fafb;font:14px Arial,sans-serif;padding:10px 14px;border-radius:8px;box-shadow:0 6px 24px rgba(0,0,0,.4);white-space:pre-wrap";d.textContent=t;var b=document.createElement("button");b.textContent="OK";b.style.cssText="margin-left:12px";b.onclick=function(){d.remove()};d.appendChild(b);(document.body||document.documentElement).appendChild(d);setTimeout(function(){d.remove()},6000)};'
      + 'window.alert=function(m){caixa(String(m))};window.confirm=function(m){caixa(String(m)+"\\n(confirmação simulada: OK)");return true};window.prompt=function(m,d){var r=d==null?"":String(d);caixa(String(m)+"\\n(resposta simulada: "+r+")");return r};'
      + 'var mem=function(){var o={};return{getItem:function(k){return Object.prototype.hasOwnProperty.call(o,k)?o[k]:null},setItem:function(k,v){o[k]=String(v)},removeItem:function(k){delete o[k]},clear:function(){o={}},key:function(i){return Object.keys(o)[i]||null},get length(){return Object.keys(o).length}}};'
      + '["localStorage","sessionStorage"].forEach(function(k){var ok=false;try{ok=!!window[k]}catch(e){}if(!ok)try{Object.defineProperty(window,k,{value:mem(),configurable:true})}catch(e){}});'
      + 'window.addEventListener("click",function(e){if(e.defaultPrevented)return;var a=e.target&&e.target.closest&&e.target.closest("a[href]");if(!a)return;var h=a.getAttribute("href");if(!h||h.charAt(0)==="#"||/^javascript:/i.test(h))return;e.preventDefault();P({t:"nav",href:h})});'
      + 'window.addEventListener("submit",function(e){if(e.defaultPrevented)return;e.preventDefault();var f=e.target,act=f.getAttribute("action")||"",q="";try{q=new URLSearchParams(new FormData(f)).toString()}catch(x){}P({t:"nav",href:(act||"")+(q?(act.indexOf("?")>=0?"&":"?")+q:"")})});'
      + 'window.addEventListener("contextmenu",function(e){if(e.defaultPrevented)return;e.preventDefault();var a=e.target&&e.target.closest&&e.target.closest("a[href]");P({t:"ctx375",x:e.clientX,y:e.clientY,sel:String(getSelection()),link:a?a.getAttribute("href"):""})});window.addEventListener("mousedown",function(){P({t:"md375"})});window.addEventListener("message",function(e){if(e.data&&e.data.__pc375==="tudo"){window.focus();getSelection().selectAllChildren(document.body)}});'
      + 'window.addEventListener("keydown",function(e){if(e.key==="Escape")P({t:"tecla",key:"Escape"})});'
      + 'window.addEventListener("message",function(e){var d=e.data;if(!d||d.__pc363eval==null)return;try{var r=(0,eval)(d.__pc363eval);var t;try{t=typeof r==="object"&&r!==null?JSON.stringify(r):String(r)}catch(x){t=String(r)}P({t:"log",k:"result",a:t})}catch(x){P({t:"log",k:"error",a:String(x)})}});'
      + '})();<\/script>';
    const juntarCaminho = (dir, rel) => { const partes = (dir ? dir.split('/') : []).concat(String(rel).replace(/\\/g, '/').split('/')), out = []; partes.forEach((x) => { if (!x || x === '.') return; if (x === '..') out.pop(); else out.push(x); }); return out.join('/'); };
    /* [361ª, lote I] "Certifique-se de que arquivos .html são interpretados [...] HTML, CSS, JavaScript distribuído em arquivos e em pastas": além
       de embutir <link>/<script src>, agora: url(...) e @import dentro do CSS (relativos à PASTA DO CSS), <img>/<source>/<video>/<audio>/<link rel=icon>
       com qualquer arquivo do disco (SVG em texto vira data: URL), e um DISCO VIRTUAL dentro da página — fetch('dados/itens.json') e XMLHttpRequest
       com caminho relativo leem os arquivos da mesma unidade (a página continua isolada: iframe sem allow-same-origin). */
    function montarDocumento(un, nome, texto) {
      const dir = nome.indexOf('/') >= 0 ? nome.slice(0, nome.lastIndexOf('/')) : '', arqs = P.arquivos(un);
      const acharEm = (d, rel) => { rel = String(rel || '').trim(); if (!rel || /^[a-z]+:/i.test(rel) || /^\/\//.test(rel) || rel.charAt(0) === '#') return null; let n; try { n = juntarCaminho(rel.charAt(0) === '/' ? '' : d, decodeURIComponent(rel.split(/[?#]/)[0])); } catch (e) { n = juntarCaminho(d, rel.split(/[?#]/)[0]); } return arqs.find((a) => a.nome === n || a.nome.toLowerCase() === n.toLowerCase()) || null; };
      const achar = (rel) => acharEm(dir, rel), dirDe = (n) => (n.indexOf('/') >= 0 ? n.slice(0, n.lastIndexOf('/')) : '');
      const MIME = { svg: 'image/svg+xml', json: 'application/json', css: 'text/css', js: 'text/javascript', txt: 'text/plain', html: 'text/html', htm: 'text/html', csv: 'text/csv', xml: 'application/xml' };
      const dataUrl = (a) => { const t = String(a.texto || ''); if (/^data:/.test(t.trim())) return t.trim(); const ext = (a.nome.split('.').pop() || '').toLowerCase(); return 'data:' + (MIME[ext] || 'text/plain') + ';charset=utf-8,' + encodeURIComponent(t); };
      const cssFix = (css, d, nivel) => String(css || '').replace(/@import\s+(?:url\()?\s*["']?([^"')]+)["']?\s*\)?\s*;/gi, (m0, rel) => { const a = acharEm(d, rel); return a && nivel < 5 ? cssFix(a.texto, dirDe(a.nome), nivel + 1) : m0; })
        .replace(/url\(\s*(["']?)([^"')]+)\1\s*\)/gi, (m0, q, rel) => { const a = acharEm(d, rel); return a ? 'url("' + dataUrl(a).replace(/"/g, '%22') + '")' : m0; });
      let h = String(texto || '');
      h = h.replace(/<link\b[^>]*rel=["']?stylesheet["']?[^>]*>/gi, (tag) => { const m = /href=["']([^"']+)["']/i.exec(tag), a = m && achar(m[1]); return a ? '<style>\n' + cssFix(a.texto, dirDe(a.nome), 0).replace(/<\/style/gi, '<\\/style') + '\n</style>' : tag; });
      h = h.replace(/(<style\b[^>]*>)([\s\S]*?)(<\/style>)/gi, (m0, a1, css, a2) => a1 + cssFix(css, dir, 0) + a2);
      h = h.replace(/<script\b([^>]*)\bsrc=["']([^"']+)["']([^>]*)>\s*<\/script>/gi, (tag, a1, src, a2) => { const a = achar(src); return a ? '<script' + a1 + a2 + '>\n' + String(a.texto).replace(/<\/script/gi, '<\\/script') + '\n</script>' : tag; });
      h = h.replace(/(<(?:img|source|video|audio|embed)\b[^>]*\b(?:src|poster)=["'])([^"']+)(["'])/gi, (tag, a1, src, a2) => { const a = achar(src); return a ? a1 + dataUrl(a) + a2 : tag; });
      h = h.replace(/(<link\b[^>]*rel=["']?(?:icon|shortcut icon)["']?[^>]*href=["'])([^"']+)(["'])/gi, (tag, a1, src, a2) => { const a = achar(src); return a ? a1 + dataUrl(a) + a2 : tag; });
      h = h.replace(/(\sstyle=["'])([^"']*url\([^"']*)(["'])/gi, (m0, a1, css, a2) => a1 + cssFix(css, dir, 0).replace(/"/g, "'") + a2);
      /* disco virtual para fetch/XHR (até ~3 MB de texto) */
      const vfs = {}; let tot = 0; arqs.forEach((a) => { const t = String(a.texto || ''); if (tot + t.length > 3e6 || /\.(html?)$/i.test(a.nome) && a.nome === nome) return; tot += t.length; vfs[a.nome] = t; });
      const VFS = '<script>(function(){var V=' + JSON.stringify(vfs).replace(/<\/script/gi, '<\\/script') + ',D=' + JSON.stringify(dir) + ';'
        + 'function J(d,r){var p=(r.charAt(0)==="/"?"":d).split("/").concat(r.split(/[?#]/)[0].split("/")),o=[];p.forEach(function(x){if(!x||x===".")return;if(x==="..")o.pop();else o.push(x)});return o.join("/")}'
        + 'function A(u){u=String(u);if(/^[a-z][a-z0-9+.-]*:/i.test(u)||/^\\/\\//.test(u))return null;try{u=decodeURIComponent(u)}catch(e){}var n=J(D,u);if(Object.prototype.hasOwnProperty.call(V,n))return{n:n,t:V[n]};var k=Object.keys(V).filter(function(x){return x.toLowerCase()===n.toLowerCase()})[0];return k?{n:k,t:V[k]}:null}'
        + 'var M={json:"application/json",css:"text/css",js:"text/javascript",txt:"text/plain",html:"text/html",svg:"image/svg+xml",csv:"text/csv",xml:"application/xml"};'
        + 'var F=window.fetch;window.fetch=function(u,o){var s=typeof u==="string"?u:(u&&u.url)||"";var a=A(s);if(!a){if(!/^[a-z][a-z0-9+.-]*:/i.test(s))return Promise.resolve(new Response("Arquivo não encontrado no disco: "+s,{status:404,statusText:"Not Found"}));return F?F.apply(this,arguments):Promise.reject(new Error("sem rede"))}'
        + 'var t=a.t;if(/^data:[^,]*;base64,/.test(t)){var b=atob(t.split(",")[1]),z=new Uint8Array(b.length);for(var i=0;i<b.length;i++)z[i]=b.charCodeAt(i);return Promise.resolve(new Response(z,{status:200,headers:{"Content-Type":t.slice(5,t.indexOf(";"))}}))}'
        + 'return Promise.resolve(new Response(t,{status:200,headers:{"Content-Type":(M[(a.n.split(".").pop()||"").toLowerCase()]||"text/plain")+";charset=utf-8"}}))};'
        + 'var X=XMLHttpRequest.prototype,o0=X.open,s0=X.send;X.open=function(m,u){this.__u=u;return o0.apply(this,arguments)};X.send=function(){var a=this.__u!=null&&A(this.__u),x=this;if(!a)return s0.apply(this,arguments);'
        + 'setTimeout(function(){["readyState","status","statusText","responseText","response"].forEach(function(k,i){try{Object.defineProperty(x,k,{configurable:true,value:[4,200,"OK",a.t,a.t][i]})}catch(e){}});try{x.onreadystatechange&&x.onreadystatechange()}catch(e){}try{x.onload&&x.onload()}catch(e){}try{x.dispatchEvent(new Event("load"))}catch(e){}},0)};'
        + 'window.__discoPC361=V;})();<\/script>';
      if (/<head[^>]*>/i.test(h)) h = h.replace(/<head[^>]*>/i, (m) => m + APOIO + VFS); else if (/<html[^>]*>/i.test(h)) h = h.replace(/<html[^>]*>/i, (m) => m + '<head>' + APOIO + VFS + '</head>'); else h = '<!doctype html><html><head><meta charset="utf-8">' + APOIO + VFS + '</head><body>' + h + '</body></html>';
      return h;
    }
    function paginaArquivo(letra, nome) {
      const u = P.unidades(PC).find((x) => x.letra.toUpperCase() === letra.toUpperCase()); if (!u) return false;
      const a = P.arquivos(u.id).find((x) => x.nome === nome); if (!a) return false;
      arqAtual = { un: u.id, nome, letra: u.letra };
      const fr = document.createElement('iframe'); fr.setAttribute('sandbox', 'allow-scripts allow-forms'); fr.setAttribute('title', nome); fr.srcdoc = montarDocumento(u.id, nome, a.texto);
      pg.innerHTML = ''; pg.appendChild(fr); pg.scrollTop = 0; j._frame = fr; return true;
    }
    const aoMsg = (e) => {
      const fr = j._frame, d = e.data; if (!fr || !fr.isConnected || e.source !== fr.contentWindow || !d || !d.__pc273) return;
      if (d.t === 'log') logCon(d.k, String(d.a || ''));
      else if (d.t === 'tecla' && d.key === 'Escape') document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true }));
      else if (d.t === 'md375') pg.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, composed: true }));
      else if (d.t === 'ctx375') { const r = fr.getBoundingClientRect(), k = r.width / fr.offsetWidth || 1; menu375({ clientX: r.left + d.x * k, clientY: r.top + d.y * k }, { link: String(d.link || ''), sel: String(d.sel || '') }); }
      else if (d.t === 'nav') {
        const href = String(d.href || ''); if (/^[a-z][a-z0-9+.-]*:/i.test(href)) { ir(href); return; }
        if (!arqAtual) return; const dir = arqAtual.nome.indexOf('/') >= 0 ? arqAtual.nome.slice(0, arqAtual.nome.lastIndexOf('/')) : '', alvo = href.charAt(0) === '?' ? arqAtual.nome : juntarCaminho(dir, href.split(/[?#]/)[0]);
        ir('file:///' + arqAtual.letra + '/' + alvo);
      }
    };
    window.addEventListener('message', aoMsg);
    { const f0 = j.fim; j.fim = () => { window.removeEventListener('message', aoMsg); if (f0) f0(); }; }
    pg.addEventListener('click', (e) => { const a = e.target.closest('a'); if (!a) return; e.preventDefault(); const href = a.getAttribute('href'); if (!href) return;
      if (href.charAt(0) === '#') { const x = pg.querySelector('[id="' + href.slice(1).replace(/"/g, '') + '"]'); if (x) x.scrollIntoView(); return; } if (window.Web375 && Web375.abrir(href)) return; if (e.ctrlKey || e.metaKey) { ctx.abrirApp('navegador', { url: href }); return; } ir(href); });
    pg.addEventListener('submit', (e) => { const f = e.target; if (f.dataset.ir) { e.preventDefault(); if (f.avancada && window.BuscadorDocs363) BuscadorDocs363.definirAvancada(f.avancada.checked); const p = new URLSearchParams(); f.querySelectorAll('input[name]').forEach((i) => { if (i.type !== 'checkbox') p.set(i.name, i.value); }); ir(f.dataset.ir + '?' + p.toString().replace(/\+/g, '%20')); return; } if (f.dataset.busca) { e.preventDefault(); ir('http://www.buscador.com/?q=' + encodeURIComponent(f.q.value) + (f.avancada ? '&avancada=' + (f.avancada.checked ? '1' : '0') : '')); } });   /* [363ª J] + caixa Busca avançada */
    /* [375ª J] "se não tiver algum menu espesífico definido para o botão direito do mouse, deve aparecer o menu dele […] não está sendo possível,
       por exemplo, 'copiar' o coneúdo dos site. Certifique-se de que o CTRL-C, também, está funcionando": o sistema cancelava o botão direito em
       tudo que não fosse campo de texto e não punha nada no lugar; e o texto não recebia o foco, então Ctrl+C ia para o app por baixo. */
    const copiar375 = (t) => { if (!t) return; const velho = () => { const x = document.createElement('textarea'); x.value = t; x.style.cssText = 'position:fixed;left:-999px'; document.body.appendChild(x); x.select(); try { document.execCommand('copy'); } catch (er) { /* ignora */ } x.remove(); pg.focus({ preventScroll: true }); }; try { navigator.clipboard.writeText(t).catch(velho); } catch (er) { velho(); } };
    const selecao375 = () => { const r = pg.getRootNode(), s = r.getSelection ? r.getSelection() : getSelection(); return s && s.rangeCount ? s : null; };
    const textoSel375 = () => { const s = selecao375(); return s && pg.contains(s.anchorNode) ? String(s) : ''; };
    const tudo375 = () => { const r = document.createRange(), s = selecao375() || getSelection(); r.selectNodeContents(pg); s.removeAllRanges(); s.addRange(r); };
    function menu375(e, d) {
      const link = d.link && !/^#/.test(d.link) ? d.link : '', sl = String(d.sel || '').trim(), fr = pg.querySelector('iframe'), web = link && !/^estudo:/.test(link), it = [];
      if (link) it.push({ t: 'Abrir link', ic: '↗', fn: () => { if (!(window.Web375 && Web375.abrir(link))) ir(link); } }, { t: 'Abrir link em nova janela', off: !web, fn: () => ctx.abrirApp('navegador', { url: link }) }, { t: 'Copiar endereço do link', fn: () => copiar375(link) }, '-');
      if (d.campo) it.push({ t: 'Recortar', at: 'Ctrl+X', off: !sl, fn: () => { copiar375(sl); const c1 = d.campo, a = c1.selectionStart; c1.setRangeText('', a, c1.selectionEnd, 'end'); c1.dispatchEvent(new Event('input', { bubbles: true })); } });
      it.push({ t: 'Copiar', ic: '📄', at: 'Ctrl+C', off: !sl, fn: () => copiar375(d.sel) }); if (d.campo) it.push({ t: 'Colar', at: 'Ctrl+V', fn: () => { try { navigator.clipboard.readText().then((t) => { d.campo.focus(); d.campo.setRangeText(t, d.campo.selectionStart, d.campo.selectionEnd, 'end'); d.campo.dispatchEvent(new Event('input', { bubbles: true })); }).catch(() => ctx.aviso('Use Ctrl+V para colar.')); } catch (er) { ctx.aviso('Use Ctrl+V para colar.'); } } });
      if (sl) it.push({ t: 'Pesquisar “' + (sl.length > 24 ? sl.slice(0, 24) + '…' : sl).replace(/\s+/g, ' ') + '” no Buscador', ic: '🔎', fn: () => ir('http://www.buscador.com/?q=' + encodeURIComponent(sl.slice(0, 200))) });
      it.push({ t: 'Selecionar tudo', at: 'Ctrl+A', fn: () => { if (d.campo) { d.campo.focus(); d.campo.select(); } else if (fr) fr.contentWindow.postMessage({ __pc375: 'tudo' }, '*'); else { pg.focus({ preventScroll: true }); tudo375(); } } }, '-', { t: 'Voltar', ic: '←', off: !hist.length, fn: () => q('#vt').click() }, { t: 'Avançar', ic: '→', off: !fut.length, fn: () => q('#av').click() }, { t: 'Recarregar', ic: '↻', fn: () => ir(atual, true) }, '-', { t: 'Copiar endereço da página', off: atual === INICIO, fn: () => copiar375(atual) }, { t: 'Exibir código-fonte', off: !arqAtual, fn: () => q('#cod').click() }, { t: 'Console da página', ic: '🐞', fn: () => q('#dbg').click() });
      ctx.menu375(e, it);
    }
    pg.tabIndex = 0; pg.style.outline = 'none'; pg.style.userSelect = 'text';
    pg.addEventListener('contextmenu', (e) => { if (e.defaultPrevented) return; e.preventDefault(); e.stopPropagation(); const a = e.target.closest('a[href]'), cp = e.target.closest('input[type=text],input[type=search],input:not([type]),textarea'); menu375(e, { link: a && a.getAttribute('href'), sel: cp ? cp.value.slice(cp.selectionStart, cp.selectionEnd) : textoSel375(), campo: cp }); });
    pg.addEventListener('keydown', (e) => { if (!(e.ctrlKey || e.metaKey) || e.altKey || e.target.closest('input,textarea')) return; const k = e.key.toLowerCase(); if (k === 'a') { e.preventDefault(); e.stopPropagation(); tudo375(); } else if (k === 'c') { e.stopPropagation(); const t = textoSel375(); if (t) { e.preventDefault(); copiar375(t); } } });
    q('#ir').onclick = () => ir(q('#url').value); q('#url').onkeydown = (e) => { if (e.key === 'Enter') ir(q('#url').value); };
    q('#vt').onclick = () => { const u = hist.pop(); if (u) { fut.push(atual); ir(u, true); } }; q('#av').onclick = () => { const u = fut.pop(); if (u) { hist.push(atual); ir(u, true); } };
    q('#rc').onclick = () => ir(atual, true); q('#hm').onclick = () => ir(INICIO);
    j.salvarEstado = () => ({ url: atual });
    ir(atual, true);
  } });

  // ─────────────────────────── ⚙️ Sistemas instalados ───────────────────────────
  OSComum.registrarApp('sistemas', { titulo: 'Sistemas instalados', icone: '⚙️', w: 600, h: 400, render(c, j, extra, ctx) {
    const { P, PC, aviso } = ctx; let prog = {};
    const desenhar = () => {
      const l = P.sistemas ? P.sistemas(PC) : []; const r = (window.PCSim.rt[PC] || {});
      c.innerHTML = `<div class="mut">Este computador inicia pelo gerenciador de inicialização (dual boot). Em uso agora: <b>${r.so ? esc(P.nomeSO ? P.nomeSO(PC, r.so) : r.so) : '—'}</b>.</div><table><tr><th>Sistema</th><th>Situação</th><th></th></tr>${l.map((s) => `<tr><td><b>${esc(s.nome)}</b>${s.padrao ? ' <span class="mut">(padrão)</span>' : ''}<br><span class="mut">${esc(window.PCSessao ? PCSessao.NOME_PADRAO[s.base] : s.base)}</span></td><td>${s.instalando ? 'Instalando… ' + Math.round((prog[s.base] || 0) * 100) + ' %' : s.instalado ? '<span class="ok">instalado</span>' : '<span class="err">não instalado</span>'}</td><td style="white-space:nowrap">${s.instalado && !s.instalando ? `<button class="btn" data-ren="${s.base}">✏️ Renomear</button> ${s.padrao ? '' : `<button class="btn" data-pad="${s.base}">★ Padrão</button> `}<button class="btn" data-des="${s.base}">🗑</button> <button class="btn" data-rei="${s.base}">↻</button>` : s.instalando ? '' : `<button class="btn p" data-rei="${s.base}">⬇ Instalar</button>`}</td></tr>`).join('')}</table>
        <div class="lin" style="margin-top:8px"><button class="btn" id="rs">↻ Reiniciar e escolher o sistema</button></div><div class="mut">🗑 desinstalar · ↻ reinstalar (apaga janelas, atalhos e nomes de programas daquele sistema; os arquivos dos discos ficam).</div>`;
      c.querySelectorAll('[data-ren]').forEach((b) => { b.onclick = () => { const s = l.find((x) => x.base === b.dataset.ren); const jj = ctx.abrirJanela({ titulo: 'Renomear sistema', icone: '✏️', w: 360, h: 160, multi: true, render(cc) { cc.innerHTML = `<div class="lin"><input type="text" id="v" style="flex:1" maxlength="32" value="${esc(s.nome)}"><button class="btn p" id="ok">OK</button></div>`; const v = cc.querySelector('#v'); setTimeout(() => v.select(), 30); const ok = () => { P.renomearSO(PC, s.base, v.value); try { jj.el.querySelector('.x').click(); } catch (e) { /* ignora */ } desenhar(); }; cc.querySelector('#ok').onclick = ok; v.onkeydown = (e) => { if (e.key === 'Enter') ok(); }; } }); }; });
      c.querySelectorAll('[data-pad]').forEach((b) => { b.onclick = () => { P.padraoSO(PC, b.dataset.pad); desenhar(); }; });
      c.querySelectorAll('[data-des]').forEach((b) => { b.onclick = () => { if (b.dataset.des === r.so) aviso('Desinstalado. O sistema em uso continua até reiniciar.'); P.desinstalarSO(PC, b.dataset.des); desenhar(); }; });
      c.querySelectorAll('[data-rei]').forEach((b) => { b.onclick = () => { const k = b.dataset.rei; P.reinstalarSO(PC, k, (p) => { prog[k] = p; desenhar(); }); }; });
      c.querySelector('#rs').onclick = () => P.reiniciar(PC);
    };
    desenhar();
  } });
})();
