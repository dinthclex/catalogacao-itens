/* js/os-simulators/os-anotador.js — [312ª rodada, 31/10/2026] 🗒️ ANOTADOR: o bloco de notas dos sistemas simulados (Vitral, Raiz e Pomar OS).
 *
 * Pedido verbatim: "Para o sistema simulado de PCs que tem no app, faça um novo programa como o bloco de notas do Windows. Abas:
 * 'Arquivo' (Novo, Nova Janela, Abrir...., Salvar, Salvar Como..., linha horizontal, Configurar Página..., Imprimir..., linha horizontal, Sair.
 * Todos com os atalhos); 'Editar' (Desfazer, linha horizontal, Recortar, Copiar, Colar, Excluir, linha horizontal, Buscar com o Bing... (neste caso
 * não será o Bing, mas o buscador do simulador de PCs), Localizar..., Localizar próxima, Localizar Anterior, Substituir..., Ir para..., linha
 * horizontal, Selecionar tudo, Hora/data. Todos com os atalhos); 'Formatar' (Quebra automática de linha, Fonte.... Todos com os atalhos);
 * 'Exibir' (Zoom (Ampliar, Reduzir, Restaurar Zoom Padrão), Barra de status. Todos com os atalhos); 'Ajuda' (Exibir Ajuda, Enviar Comentários,
 * linha horizontal, Sobre o Bloco de notas (neste caso, será o nome do app no simulador, não 'Bloco de notas', que é o nome do app no Windows))."
 *
 * Substitui o antigo "Bloco de notas" (APPS.bloco de os-comum.js) — mesma chave 'bloco', então os .txt continuam abrindo nele (Arquivos,
 * "Abrir com…", atalhos). Nome no simulador: "Anotador".
 *  • Arquivo: Novo (Ctrl+N), Nova janela (Ctrl+Shift+N), Abrir… (Ctrl+O, arquivos das unidades do PC simulado), Salvar (Ctrl+S), Salvar como…
 *    (Ctrl+Shift+S: unidade + nome), Configurar página… (papel, orientação, margens, cabeçalho e rodapé — vão na impressão), Imprimir… (Ctrl+P,
 *    impressoras instaladas no PC simulado), Sair. Novo/Abrir/Sair/✕ perguntam se quer salvar quando há alterações (o título mostra "*").
 *  • Editar: Desfazer (Ctrl+Z; Ctrl+Y refaz), Recortar (Ctrl+X), Copiar (Ctrl+C), Colar (Ctrl+V), Excluir (Del), Buscar com o Buscador…
 *    (Ctrl+E — abre o Navegador do simulador em www.buscador.com com o texto selecionado), Localizar… (Ctrl+F), Localizar próxima (F3),
 *    Localizar anterior (Shift+F3), Substituir… (Ctrl+H), Ir para… (Ctrl+G), Selecionar tudo (Ctrl+A), Hora/data (F5).
 *  • Formatar: Quebra automática de linha (Alt+Z), Fonte… (família, estilo e tamanho, com prévia).
 *  • Exibir: Zoom ▸ Ampliar (Ctrl++), Reduzir (Ctrl+−), Restaurar zoom padrão (Ctrl+0); Barra de status (Ln, Col, zoom, fim de linha, UTF-8).
 *  • Ajuda: Exibir ajuda (F1), Enviar comentários (vai para "Comentários do Anotador.txt" na 1ª unidade), Sobre o Anotador.
 * Fonte, quebra de linha, zoom, barra de status e configuração de página ficam guardados neste navegador (localStorage), por sistema.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  if (!window.OSComum || !OSComum.substituirApp) return;
  const NOME = 'Anotador', LS = 'anotador312';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const FONTES = ['Consolas', 'Lucida Console', 'Courier New', 'Cascadia Mono', 'Arial', 'Segoe UI', 'Verdana', 'Georgia', 'Times New Roman'];
  const ESTILOS = { normal: 'Normal', italico: 'Itálico', negrito: 'Negrito', negritoItalico: 'Negrito Itálico' };
  const TAMANHOS = [8, 9, 10, 11, 12, 14, 16, 18, 20, 22, 24, 26, 28, 36, 48, 72];
  let CLIP = '';   /* área de transferência do simulador (os sistemas simulados não falam com a do Windows de verdade) */

  const CSS = `
.anot{display:flex;flex-direction:column;height:100%;margin:-10px;background:#fff;color:#1d2330;position:relative;font:13px "Segoe UI",system-ui,sans-serif}
.anot-menu{display:flex;gap:0;padding:2px 4px;border-bottom:1px solid #e3e7ee;background:#fff;user-select:none;flex:none}
.anot-menu .m{position:relative;padding:4px 10px;border-radius:4px;cursor:default}.anot-menu .m:hover,.anot-menu .m.aberto{background:#e8eefb}
.anot-dd{position:absolute;left:0;top:100%;z-index:50;min-width:270px;background:#fff;border:1px solid #d5dbe5;border-radius:8px;box-shadow:0 10px 28px rgba(0,0,0,.22);padding:4px;display:none}
.anot-menu .m.aberto>.anot-dd{display:block}
.anot-dd .it{display:flex;align-items:center;gap:10px;padding:6px 10px;border-radius:5px;white-space:nowrap;position:relative}.anot-dd .it:hover{background:#e8eefb}
.anot-dd .it .ck{width:14px;text-align:center}.anot-dd .it .rt{flex:1}.anot-dd .it .at{color:#6b7484;font-size:12px;margin-left:24px}.anot-dd .it.off{opacity:.45}
.anot-dd hr{border:0;border-top:1px solid #e3e7ee;margin:4px 2px}.anot-dd .sub>.anot-dd{left:100%;top:-5px}.anot-dd .sub:hover>.anot-dd{display:block}
.anot-tx{flex:1;resize:none;border:0;outline:none;padding:6px 8px;tab-size:8;color:#111;background:#fff;line-height:1.35}
.anot-tx.semquebra{white-space:pre;overflow-x:auto;overflow-wrap:normal}
.anot-st{display:flex;gap:0;border-top:1px solid #e3e7ee;background:#f7f9fc;font-size:12px;color:#475063;flex:none}.anot-st span{padding:3px 12px;border-left:1px solid #e3e7ee}.anot-st span:first-child{flex:1;border-left:0}
.anot-dlg-fundo{position:absolute;inset:0;background:rgba(15,23,42,.18);z-index:60;display:flex;align-items:flex-start;justify-content:center;padding-top:30px}
.anot-dlg{background:#fff;border:1px solid #c9d2df;border-radius:8px;box-shadow:0 14px 40px rgba(0,0,0,.3);min-width:340px;max-width:92%;max-height:86%;overflow:auto}
.anot-dlg .cab{padding:8px 12px;font-weight:600;border-bottom:1px solid #e3e7ee;display:flex;align-items:center}.anot-dlg .cab button{margin-left:auto;border:0;background:transparent;cursor:pointer;font-size:14px}
.anot-dlg .cp{padding:10px 12px;display:flex;flex-direction:column;gap:7px}.anot-dlg .ln{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.anot-dlg label{display:flex;gap:6px;align-items:center}
.anot-dlg input[type=text],.anot-dlg input[type=number],.anot-dlg select{padding:3px 6px;border:1px solid #c9d2df;border-radius:4px;font:inherit}
.anot-dlg .bt{display:flex;gap:6px;justify-content:flex-end;padding:8px 12px;border-top:1px solid #e3e7ee}.anot-dlg button.b{padding:4px 12px;border:1px solid #c9d2df;border-radius:4px;background:#f7f9fc;cursor:pointer;font:inherit}.anot-dlg button.b.p{background:#2563eb;border-color:#2563eb;color:#fff}
.anot-dlg .lista{border:1px solid #c9d2df;border-radius:4px;max-height:140px;overflow:auto}.anot-dlg .lista div{padding:3px 8px;cursor:pointer}.anot-dlg .lista div.sel{background:#2563eb;color:#fff}
.anot-dlg .prev{border:1px solid #c9d2df;border-radius:4px;padding:10px;min-height:44px;display:flex;align-items:center;justify-content:center;overflow:hidden}
.anot-dlg .ajuda h4{margin:8px 0 3px}.anot-dlg .ajuda p{margin:2px 0}.anot-dlg kbd{border:1px solid #c9d2df;border-bottom-width:2px;border-radius:3px;padding:0 4px;font:11px ui-monospace,monospace;background:#f7f9fc}
`;
  function prefs(so) { let p = {}; try { p = JSON.parse(localStorage.getItem(LS + '.' + so) || '{}') || {}; } catch (e) { p = {}; } return Object.assign({ fonte: 'Consolas', estilo: 'normal', tamanho: 11, quebra: false, zoom: 100, status: true, pagina: { papel: 'A4', orient: 'retrato', me: 20, md: 20, ms: 25, mi: 25, cab: '&a', rod: 'Página &p' } }, p); }
  const gravarPrefs = (so, p) => { try { localStorage.setItem(LS + '.' + so, JSON.stringify(p)); } catch (e) { /* ignora */ } };

  /* ═════════ [313ª] O ANOTADOR FORA DO PC SIMULADO — pedido verbatim: "A app de texto, que acabamos de fazer, deve ficar disponível por meio
     do botão 'Escritório' na janela 'Ferramentas'." Window.Anotador.abrir(): janela flutuante do app (arrastável) com o MESMO programa; as
     "unidades" são 📁 Documentos deste mapa (biblioteca do Escritório, gravada no mapa) e ⬇ Downloads (Salvar baixa um .txt); Abrir também
     lê um .txt do computador; Imprimir usa a impressão do navegador; "Buscar com o Buscador" mostra o buscador do app (SearchEngineInterpreter). ═════════ */
  function SOLTO(DEF) {
    const css = '.anotSolto{position:fixed;z-index:10070;left:calc(50% - 360px);top:12vh;width:min(720px,96vw);height:min(500px,80vh);background:#fff;border:1px solid #9aa3b0;border-radius:10px;box-shadow:0 18px 50px rgba(0,0,0,.45);display:flex;flex-direction:column;overflow:hidden;min-width:320px;min-height:220px;resize:both}'
      + '.anotSolto .jan-cab{display:flex;align-items:center;gap:6px;padding:6px 10px;background:#eef2f7;border-bottom:1px solid #dde3ec;cursor:move;user-select:none;color:#1d2330;font:13px "Segoe UI",system-ui,sans-serif}.anotSolto .jan-cab .tt{flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '.anotSolto .jan-cab button{border:0;background:transparent;cursor:pointer;font-size:14px;padding:2px 8px;border-radius:4px}.anotSolto .jan-cab button:hover{background:#dde3ec}.anotSolto .jan-corpo{flex:1;min-height:0;padding:10px;display:flex;flex-direction:column}.anotSolto .jan-corpo>.anot{flex:1}'
      + '.anotSolto .anot-aviso{position:absolute;left:50%;bottom:34px;transform:translateX(-50%);background:#1f2937;color:#fff;padding:6px 12px;border-radius:6px;font:12.5px system-ui,sans-serif;z-index:70}';
    const LSD = 'anotadorDocs313';
    const lerDocs = () => { const B = window.OfficeSuite && OfficeSuite.Biblioteca; if (B) { try { return B.lista().filter((d) => d.tipo === 'texto').map((d) => ({ nome: d.nome, texto: d.dados, id: d.id })); } catch (e) { /* cai no localStorage */ } } try { return JSON.parse(localStorage.getItem(LSD) || '[]'); } catch (e) { return []; } };
    const gravarDoc = (nome, texto) => { const B = window.OfficeSuite && OfficeSuite.Biblioteca; if (B) { try { const ja = lerDocs().find((d) => d.nome === nome); const it = B.salvar({ id: ja ? ja.id : undefined, nome, tipo: 'texto', dados: texto }); if (it) return { ok: true, nome }; } catch (e) { /* cai no localStorage */ } } const L = lerDocs().filter((d) => d.nome !== nome); L.push({ nome, texto }); try { localStorage.setItem(LSD, JSON.stringify(L)); return { ok: true, nome }; } catch (e) { return { ok: false, motivo: 'Sem espaço para guardar.' }; } };
    const temMapa = () => { try { const B = window.OfficeSuite && OfficeSuite.Biblioteca; return !!(B && ((window.MapView && MapView._map) || (window.View3D && View3D._map))); } catch (e) { return false; } };
    const lerNav = () => { try { return (JSON.parse(localStorage.getItem(LSD) || '[]') || []).filter((d) => d && d.nome); } catch (e) { return []; } };
    const gravarNav = (nome, texto) => { const L = lerNav().filter((d) => d.nome !== nome); L.push({ nome, texto }); try { localStorage.setItem(LSD, JSON.stringify(L)); return { ok: true, nome }; } catch (e) { return { ok: false, motivo: 'Sem espaço para guardar.' }; } };
    const baixar = (nome, texto) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([texto], { type: 'text/plain;charset=utf-8' })); a.download = /\.[a-z0-9]{1,5}$/i.test(nome) ? nome : nome + '.txt'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); return { ok: true, nome: a.download }; };
    let n = 0;
    function abrir(extra) {
      if (!document.getElementById('anotSoltoCss')) { const st = document.createElement('style'); st.id = 'anotSoltoCss'; st.textContent = css; document.head.appendChild(st); }
      const el = document.createElement('div'); el.className = 'anotSolto'; el.style.left = 'calc(50% - 360px + ' + (n % 5) * 28 + 'px)'; el.style.top = 'calc(12vh + ' + (n % 5) * 24 + 'px)'; n++;
      el.innerHTML = '<div class="jan-cab"><span class="tt"></span><button class="x" title="Fechar">✕</button></div><div class="jan-corpo"></div>';
      document.body.appendChild(el); ['keydown', 'wheel', 'pointerdown', 'mousedown'].forEach((ev) => el.addEventListener(ev, (e) => e.stopPropagation()));
      if (window.JanelaArrastavel) JanelaArrastavel.ligar(el, el.querySelector('.jan-cab'));
      const j = { el, app: DEF, k: 'bloco' };
      el.querySelector('.x').onclick = () => el.remove();
      const aviso = (t) => { const a = document.createElement('div'); a.className = 'anot-aviso'; a.textContent = t; el.appendChild(a); setTimeout(() => a.remove(), 3200); };
      const P = {
        /* [350ª] "Anotador: abrir deve permitir escolher entre vários arquivos salvos" — o Abrir só via os textos do mapa aberto; o que fora
           salvo sem mapa (neste navegador) sumia da lista. Agora são duas pastas: os documentos do mapa e os deste navegador, todos listados. */
        unidades: () => { const L = []; if (temMapa()) L.push({ id: 'mapa', letra: '📁', rotulo: 'Documentos deste mapa' }); L.push({ id: 'nav', letra: '💻', rotulo: 'Neste navegador' }, { id: 'baixar', letra: '⬇', rotulo: 'Downloads (baixa um .txt)' }); return L; },
        arquivos: (u) => (u === 'mapa' ? lerDocs() : u === 'nav' ? lerNav() : []),
        salvarArquivo: (u, nome, texto) => (u === 'baixar' ? baixar(nome, texto) : u === 'nav' ? gravarNav(nome, texto) : gravarDoc(nome, texto)),
        /* [350ª] o disco do app (com pastas e todos os arquivos do Escritório) — js/os-simulators/app-office-core/arquivos-dialogo-350.js */
        apagarArquivo: () => false,
        impressorasInstaladas: () => [], imprimir: () => ({ ok: false, motivo: 'Use Imprimir…' }),
      };
      /* [350ª] fora do PC simulado, o Anotador grava no MESMO disco dos outros programas do Escritório (🗺️ Este mapa e 💻 Este navegador, com
         Área de trabalho, Documentos, Imagens, Downloads) + ⬇ Downloads (baixa o .txt) */
      const AA = window.ArquivosApp350;
      if (AA) { P.unidades = () => AA.unidades().concat([{ id: 'baixar', letra: '⬇', rotulo: 'Downloads (baixa um .txt)', tipo: 'baixar' }]); P.arquivos = (u) => (u === 'baixar' ? [] : AA.arquivos(u)); P.salvarArquivo = (u, nome, texto) => (u === 'baixar' ? baixar(String(nome).split('/').pop(), texto) : AA.salvarArquivo(u, nome, texto, { tipo: 'texto', dados: String(texto == null ? '' : texto) })); P.apagarArquivo = (u, n) => AA.apagarArquivo(u, n); P.renomearArquivo = (u, a, b) => AA.renomearArquivo(u, a, b); P.novaPasta = (u, c) => AA.novaPasta(u, c); P._app350 = true; }
      const ctx = { P, PC: null, CONF: { so: 'app', nome: 'app' }, aviso, esc, APPS: { bloco: DEF }, nomeApp: () => NOME,
        abrirJanela: () => abrir({}), abrirApp: () => null, novaJanela: () => abrir({}),
        abrirExterno: (cb) => { const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.txt,.md,.csv,.json,.log,text/*'; inp.onchange = async () => { const f = inp.files && inp.files[0]; if (f) cb(f.name, await f.text()); }; inp.click(); },
        imprimirExterno: (nome, texto, pf) => { const fr = document.createElement('iframe'); fr.style.cssText = 'position:fixed;width:0;height:0;border:0;right:0;bottom:0'; document.body.appendChild(fr); const d = fr.contentDocument; d.open(); d.write('<!doctype html><title>' + esc(nome) + '</title><pre style="white-space:pre-wrap;font:' + (/negrito/i.test(pf.estilo) ? '700 ' : '') + pf.tamanho + 'pt \'' + esc(pf.fonte) + '\',monospace">' + esc(texto) + '</pre>'); d.close(); setTimeout(() => { try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch (e) { aviso('A impressão foi bloqueada pelo navegador.'); } setTimeout(() => fr.remove(), 4000); }, 200); },
        buscarExterno: (q) => { if (!window.SearchEngineInterpreter || !SearchEngineInterpreter.paginaHTML) { aviso('O Buscador do app não está nesta versão.'); return; } const f = document.createElement('div'); f.className = 'anot-dlg-fundo'; f.innerHTML = '<div class="anot-dlg" style="width:min(640px,92%);max-height:88%"><div class="cab">🔎 Buscador — “' + esc(q || '') + '”<button data-x title="Fechar">✕</button></div><div class="cp nav-pg" style="max-height:60vh;overflow:auto">' + SearchEngineInterpreter.paginaHTML(q || '') + '</div></div>'; el.querySelector('.anot').appendChild(f); f.querySelector('[data-x]').onclick = () => f.remove(); },
        loop: () => {}, $: (q, r) => (r || el).querySelector(q) };
      try { DEF.render(el.querySelector('.jan-corpo'), j, extra || {}, ctx); } catch (e) { el.querySelector('.jan-corpo').textContent = 'Erro no ' + NOME + ': ' + e.message; console.error(e); }
      return j;
    }
    window.Anotador = { abrir, NOME };
  }
  const DEF = { titulo: NOME, icone: '🗒️', w: 680, h: 460, multi: true, render(c, j, extra, ctx) {
    const { P, PC, CONF } = ctx; extra = extra || {};
    { const rr = (c.getRootNode && c.getRootNode()) || document; const ja = rr.getElementById ? rr.getElementById('anotador312Css') : null; if (!ja) { const st = document.createElement('style'); st.id = 'anotador312Css'; st.textContent = CSS; (rr === document ? document.head : rr).appendChild(st); } }   /* o sistema simulado vive num shadow root */
    const so = CONF.so || 'win', pf = prefs(so), crlf = so === 'win';
    const D = { unidade: extra.unidade || null, nome: extra.nome || null, salvo: String(extra.texto || '').replace(/\r\n/g, '\n'), desfazer: [], refazer: [], busca: { txt: '', maius: false, envolver: true }, ultimoSnap: null };
    const at = (k) => k;   /* rótulos de atalho */
    const MENUS = [
      ['Arquivo', [['novo', 'Novo', 'Ctrl+N'], ['novaJanela', 'Nova janela', 'Ctrl+Shift+N'], ['abrir', 'Abrir…', 'Ctrl+O'], ['salvar', 'Salvar', 'Ctrl+S'], ['salvarComo', 'Salvar como…', 'Ctrl+Shift+S'], '-', ['pagina', 'Configurar página…', ''], ['imprimir', 'Imprimir…', 'Ctrl+P'], '-', ['sair', 'Sair', '']]],
      ['Editar', [['desfazer', 'Desfazer', 'Ctrl+Z'], '-', ['recortar', 'Recortar', 'Ctrl+X'], ['copiar', 'Copiar', 'Ctrl+C'], ['colar', 'Colar', 'Ctrl+V'], ['excluir', 'Excluir', 'Del'], '-', ['buscarWeb', 'Buscar com o Buscador…', 'Ctrl+E'], ['localizar', 'Localizar…', 'Ctrl+F'], ['proxima', 'Localizar próxima', 'F3'], ['anterior', 'Localizar anterior', 'Shift+F3'], ['substituir', 'Substituir…', 'Ctrl+H'], ['irPara', 'Ir para…', 'Ctrl+G'], '-', ['tudo', 'Selecionar tudo', 'Ctrl+A'], ['horaData', 'Hora/data', 'F5']]],
      ['Formatar', [['quebra', 'Quebra automática de linha', 'Alt+Z', () => pf.quebra], ['fonte', 'Fonte…', '']]],
      ['Exibir', [['zoom', 'Zoom', '', null, [['ampliar', 'Ampliar', 'Ctrl+Mais'], ['reduzir', 'Reduzir', 'Ctrl+Menos'], ['zoomPadrao', 'Restaurar zoom padrão', 'Ctrl+0']]], ['status', 'Barra de status', '', () => pf.status]]],
      ['Ajuda', [['ajuda', 'Exibir ajuda', 'F1'], ['comentarios', 'Enviar comentários', ''], '-', ['sobre', 'Sobre o ' + NOME, '']]],
    ];
    const itHtml = (it) => { if (it === '-') return '<hr>'; const [k, r, a, ck, sub] = it; return '<div class="it' + (sub ? ' sub' : '') + '" data-a="' + k + '"><span class="ck">' + (ck && ck() ? '✓' : '') + '</span><span class="rt">' + esc(r) + '</span>' + (sub ? '<span class="at">▸</span><div class="anot-dd">' + sub.map(itHtml).join('') + '</div>' : (a ? '<span class="at">' + esc(at(a)) + '</span>' : '')) + '</div>'; };
    c.innerHTML = '<div class="anot"><div class="anot-menu">' + MENUS.map(([t, its]) => '<div class="m" data-m="' + t + '">' + t + '<div class="anot-dd">' + its.map(itHtml).join('') + '</div></div>').join('') + '</div>'
      + '<textarea class="anot-tx" spellcheck="false"></textarea><div class="anot-st"><span data-s="pos">Ln 1, Col 1</span><span data-s="zoom">100%</span><span>' + (crlf ? 'Windows (CRLF)' : 'Unix (LF)') + '</span><span>UTF-8</span></div></div>';
    const raiz = c.querySelector('.anot'), tx = c.querySelector('.anot-tx'), menu = c.querySelector('.anot-menu'), st = c.querySelector('.anot-st');
    /* [315ª] pedido verbatim: "ao desativar a 'Quebra automática de linha', quando o cursor estiver encima das barras de rolagem, tanto vertical
       quanto horizontal, deve ficar o cursor pointer também. Atualmente, está ficando o cursor de seleção de texto." — sobre as barras de
       rolagem (fora da área do texto: offsetX além de clientWidth ou offsetY além de clientHeight) o cursor vira a seta; no texto, o I. */
    { const sobreBarra = (e) => e.offsetX >= tx.clientWidth || e.offsetY >= tx.clientHeight;
      tx.addEventListener('mousemove', (e) => { const q = sobreBarra(e) ? 'default' : ''; if (tx.style.cursor !== q) tx.style.cursor = q; });
      tx.addEventListener('mouseleave', () => { tx.style.cursor = ''; }); }
    tx.value = D.salvo;

    /* ───────── aparência ───────── */
    function aplicarFonte() {
      const z = pf.zoom / 100; tx.style.fontFamily = '"' + pf.fonte + '", ui-monospace, monospace'; tx.style.fontSize = (pf.tamanho * 1.333 * z).toFixed(1) + 'px';
      tx.style.fontStyle = /talico/i.test(pf.estilo) ? 'italic' : 'normal'; tx.style.fontWeight = /negrito/i.test(pf.estilo) ? '700' : '400';
      tx.classList.toggle('semquebra', !pf.quebra); tx.wrap = pf.quebra ? 'soft' : 'off'; st.style.display = pf.status ? '' : 'none';
      st.querySelector('[data-s="zoom"]').textContent = pf.zoom + '%'; gravarPrefs(so, pf); marcarMenus();
    }
    function marcarMenus() { menu.querySelectorAll('.it').forEach((el) => { const k = el.dataset.a, ck = el.querySelector('.ck'); if (k === 'quebra') ck.textContent = pf.quebra ? '✓' : ''; if (k === 'status') ck.textContent = pf.status ? '✓' : ''; }); }
    function titulo() { const sujo = tx.value !== D.salvo; const t = j.el.querySelector('.tt'); if (t) t.textContent = '🗒️  ' + (sujo ? '*' : '') + (D.nome || 'Sem título') + ' - ' + (ctx.nomeApp ? ctx.nomeApp('bloco', NOME) : NOME); }
    function posicao() { const v = tx.value, p = tx.selectionStart, antes = v.slice(0, p), ln = antes.split('\n').length, col = p - antes.lastIndexOf('\n'); st.querySelector('[data-s="pos"]').textContent = 'Ln ' + ln + ', Col ' + col + (tx.selectionEnd > p ? '  (' + (tx.selectionEnd - p) + ' selecionado' + (tx.selectionEnd - p > 1 ? 's' : '') + ')' : ''); }

    /* ───────── desfazer ───────── */
    const snap = () => ({ v: tx.value, a: tx.selectionStart, b: tx.selectionEnd });
    let tSnap = 0; D.ultimoSnap = snap();
    function registrar(imediato) { clearTimeout(tSnap); const f = () => { const s = snap(); if (D.ultimoSnap && s.v === D.ultimoSnap.v) return; D.desfazer.push(D.ultimoSnap); if (D.desfazer.length > 300) D.desfazer.shift(); D.refazer = []; D.ultimoSnap = s; }; if (imediato) f(); else tSnap = setTimeout(f, 450); }
    function aplicarSnap(s) { tx.value = s.v; tx.setSelectionRange(s.a, s.b); D.ultimoSnap = snap(); titulo(); posicao(); }
    function desfazer() { registrar(true); const s = D.desfazer.pop(); if (!s) return; D.refazer.push(snap()); aplicarSnap(s); }
    function refazer() { const s = D.refazer.pop(); if (!s) return; D.desfazer.push(snap()); aplicarSnap(s); }
    /** troca a seleção por `t` (com desfazer) */
    function inserir(t) { registrar(true); const a = tx.selectionStart, b = tx.selectionEnd; tx.setRangeText(t, a, b, 'end'); registrar(true); titulo(); posicao(); tx.focus(); }

    /* ───────── diálogos (dentro da janela) ───────── */
    function dialogo(tit, corpo, botoes, aoMontar) {
      const f = document.createElement('div'); f.className = 'anot-dlg-fundo';
      f.innerHTML = '<div class="anot-dlg"><div class="cab">' + esc(tit) + '<button data-x title="Fechar">✕</button></div><div class="cp">' + corpo + '</div><div class="bt">' + botoes.map((b, i) => '<button class="b' + (b.p ? ' p' : '') + '" data-b="' + i + '">' + esc(b.t) + '</button>').join('') + '</div></div>';
      raiz.appendChild(f); const fechar = () => { f.remove(); tx.focus(); };
      f.querySelector('[data-x]').onclick = fechar; f.addEventListener('mousedown', (e) => { if (e.target === f) fechar(); });
      f.querySelectorAll('[data-b]').forEach((b) => { b.onclick = () => { const r = botoes[+b.dataset.b].fn ? botoes[+b.dataset.b].fn(f) : null; if (r !== false) fechar(); }; });
      f.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') fechar(); if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA') { const p = botoes.findIndex((b) => b.p); if (p >= 0) { e.preventDefault(); f.querySelector('[data-b="' + p + '"]').click(); } } });
      if (aoMontar) aoMontar(f); const pr = f.querySelector('input,select'); if (pr) setTimeout(() => { pr.focus(); if (pr.select) pr.select(); }, 20);
      return f;
    }
    /** se há alterações, pergunta (Salvar / Não salvar / Cancelar) e chama segue() */
    function confirmarDescartar(segue) {
      if (tx.value === D.salvo) { segue(); return; }
      dialogo(NOME, '<p>Deseja salvar as alterações em <b>' + esc(D.nome || 'Sem título') + '</b>?</p>', [
        { t: 'Salvar', p: true, fn: () => { salvar(false, segue); } }, { t: 'Não salvar', fn: () => { segue(); } }, { t: 'Cancelar' }]);
    }
    const unidades = () => P.unidades(PC) || [];
    function gravarEm(un, nome) { const r = P.salvarArquivo(un, nome, crlf ? tx.value.replace(/\r?\n/g, '\r\n') : tx.value); if (!r.ok) { ctx.aviso(r.motivo || 'Não foi possível salvar.'); return false; } D.unidade = un; D.nome = r.nome || nome; D.salvo = tx.value; titulo(); return true; }
    function salvar(como, depois) {
      if (!como && D.unidade && D.nome) { if (gravarEm(D.unidade, D.nome) && depois) depois(); return; }
      const us = unidades(); if (!us.length) { ctx.aviso('Nenhuma unidade de armazenamento disponível.'); return; }
      /* [350ª] janela de arquivos do SO (pastas, Área de trabalho, tipos e ícones) */
      if (window.DialogoArquivos350) { const pts = String(D.nome || 'Sem título.txt').split('/'); DialogoArquivos350.abrir({ modo: 'salvar', titulo: 'Salvar como — ' + NOME, P, PC, unidade: D.unidade || (us.find((u) => u.id !== 'baixar') || us[0]).id, pasta: pts.length > 1 ? pts.slice(0, -1).join('/') : (PC ? '' : 'Documentos'), nome: pts.pop(), filtros: [{ rotulo: 'Documento de texto (*.txt)', exts: ['txt'] }],
        aoEscolher: ({ unidade, caminho }) => { if (!gravarEm(unidade, caminho)) return false; if (depois) setTimeout(depois, 0); return true; } }); return; }
      dialogo('Salvar como', '<label>Unidade <select data-u>' + us.map((u) => '<option value="' + esc(u.id) + '"' + (u.id === D.unidade ? ' selected' : '') + '>' + esc(u.letra + ' ' + u.rotulo) + '</option>').join('') + '</select></label><label>Nome do arquivo <input type="text" data-n value="' + esc(D.nome || '*.txt'.replace('*', 'Sem título')) + '" style="flex:1;min-width:220px"></label><label>Tipo <select><option>Documentos de texto (*.txt)</option><option>Todos os arquivos (*.*)</option></select></label>',
        [{ t: 'Salvar', p: true, fn: (f) => { let n = f.querySelector('[data-n]').value.trim(); if (!n) return false; if (!/\.[a-z0-9]{1,5}$/i.test(n)) n += '.txt'; if (!gravarEm(f.querySelector('[data-u]').value, n)) return false; if (depois) setTimeout(depois, 0); return true; } }, { t: 'Cancelar' }]);
    }
    function abrir() {
      confirmarDescartar(() => {
        if (window.DialogoArquivos350) { DialogoArquivos350.abrir({ modo: 'abrir', titulo: 'Abrir — ' + NOME, P, PC, unidade: D.unidade, filtros: [{ rotulo: 'Documentos de texto (*.txt)', exts: ['txt'] }, { rotulo: 'Texto e dados (*.txt; *.csv; *.md; *.json; *.log; *.html)', exts: ['txt', 'csv', 'md', 'json', 'log', 'html', 'htm'] }],
          externo: ctx.abrirExterno ? () => ctx.abrirExterno((nome, texto) => carregar(null, nome, texto)) : null,
          aoEscolher: ({ unidade, caminho, arquivo }) => { carregar(unidade, caminho, arquivo ? arquivo.texto : ''); return true; } }); return; }
        const lista = []; unidades().forEach((u) => (P.arquivos(u.id) || []).forEach((a) => { if (!/\/\.pasta$|^\.pasta$/.test(a.nome)) lista.push({ u, a }); }));
        let sel = -1;
        dialogo('Abrir', lista.length ? '<div class="lista" data-l style="min-width:380px;max-height:220px">' + lista.map((x, i) => '<div data-i="' + i + '">' + esc((window.OSArquivos ? OSArquivos.ICONE(x.a.nome) : '📄') + ' ' + x.u.letra + '\\' + x.a.nome) + '</div>').join('') + '</div>' : '<p>Nenhum arquivo nas unidades deste computador.</p>',
          [{ t: 'Abrir', p: true, fn: () => { const x = lista[sel]; if (!x) return false; carregar(x.u.id, x.a.nome, x.a.texto); return true; } }].concat(ctx.abrirExterno ? [{ t: '📂 Do computador…', fn: () => { ctx.abrirExterno((nome, texto) => carregar(null, nome, texto)); } }] : []).concat([{ t: 'Cancelar' }]),   /* [313ª] fora do PC simulado: arquivo do computador */
          (f) => { f.querySelectorAll('[data-i]').forEach((d) => { d.onclick = () => { sel = +d.dataset.i; f.querySelectorAll('[data-i]').forEach((e) => e.classList.toggle('sel', e === d)); }; d.ondblclick = () => { sel = +d.dataset.i; f.querySelector('[data-b="0"]').click(); }; }); });
      });
    }
    function carregar(un, nome, texto) { tx.value = String(texto || '').replace(/\r\n/g, '\n'); D.unidade = un; D.nome = nome; D.salvo = tx.value; D.desfazer = []; D.refazer = []; D.ultimoSnap = snap(); tx.setSelectionRange(0, 0); titulo(); posicao(); tx.focus(); }
    function novo() { confirmarDescartar(() => carregar(null, null, '')); }
    function configurarPagina() {
      const g = pf.pagina;
      dialogo('Configurar página', '<div class="ln"><label>Papel <select data-k="papel">' + ['A4', 'A5', 'Carta', 'Ofício'].map((p) => '<option' + (g.papel === p ? ' selected' : '') + '>' + p + '</option>').join('') + '</select></label><label>Orientação <select data-k="orient"><option value="retrato"' + (g.orient === 'retrato' ? ' selected' : '') + '>Retrato</option><option value="paisagem"' + (g.orient === 'paisagem' ? ' selected' : '') + '>Paisagem</option></select></label></div>'
        + '<div class="ln">Margens (mm): <label>Esq. <input type="number" data-k="me" value="' + g.me + '" style="width:56px"></label><label>Dir. <input type="number" data-k="md" value="' + g.md + '" style="width:56px"></label><label>Sup. <input type="number" data-k="ms" value="' + g.ms + '" style="width:56px"></label><label>Inf. <input type="number" data-k="mi" value="' + g.mi + '" style="width:56px"></label></div>'
        + '<label>Cabeçalho <input type="text" data-k="cab" value="' + esc(g.cab) + '" style="flex:1"></label><label>Rodapé <input type="text" data-k="rod" value="' + esc(g.rod) + '" style="flex:1"></label><div style="font-size:11.5px;color:#6b7484">&amp;a = nome do arquivo · &amp;p = número da página · &amp;d = data · &amp;h = hora</div>',
        [{ t: 'OK', p: true, fn: (f) => { f.querySelectorAll('[data-k]').forEach((el) => { g[el.dataset.k] = el.type === 'number' ? Math.max(0, +el.value || 0) : el.value; }); gravarPrefs(so, pf); } }, { t: 'Cancelar' }]);
    }
    function imprimir() {
      if (ctx.imprimirExterno) { ctx.imprimirExterno(D.nome || 'Sem título', tx.value, pf); return; }   /* [313ª] fora do PC simulado: impressão do navegador */
      const inst = P.impressorasInstaladas(PC) || [];
      dialogo('Imprimir', inst.length ? '<label>Impressora <select data-i>' + inst.map((x) => '<option value="' + esc(x.id) + '"' + (x.padrao ? ' selected' : '') + '>' + esc(x.nome) + '</option>').join('') + '</select></label><label>Cópias <input type="number" data-c value="1" min="1" max="20" style="width:60px"></label><div style="font-size:12px;color:#6b7484">Papel ' + esc(pf.pagina.papel) + ' · ' + esc(pf.pagina.orient) + ' (Configurar página…)</div>' : '<p>Nenhuma impressora instalada neste computador (programa Impressoras).</p>',
        inst.length ? [{ t: 'Imprimir', p: true, fn: (f) => { const n = Math.max(1, Math.min(20, +f.querySelector('[data-c]').value || 1)); const agora = new Date(), sub = (s, p) => String(s || '').replace(/&a/g, D.nome || 'Sem título').replace(/&p/g, String(p)).replace(/&d/g, agora.toLocaleDateString('pt-BR')).replace(/&h/g, agora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }));
          const corpo = (sub(pf.pagina.cab, 1) ? sub(pf.pagina.cab, 1) + '\n\n' : '') + tx.value + (sub(pf.pagina.rod, 1) ? '\n\n' + sub(pf.pagina.rod, 1) : ''); let r = null; for (let i = 0; i < n; i++) r = P.imprimir(PC, f.querySelector('[data-i]').value, (D.nome || 'Sem título').replace(/\.txt$/i, ''), corpo); if (r && !r.ok) { ctx.aviso(r.motivo || 'Falha ao imprimir.'); return false; } ctx.aviso('🖨️ Enviado para ' + (r && r.impressora || 'a impressora') + (n > 1 ? ' (' + n + ' cópias)' : '') + '.'); } }, { t: 'Cancelar' }] : [{ t: 'OK', p: true }]);
    }
    /* ───────── localizar / substituir ───────── */
    function achar(dir) {
      const q = D.busca.txt; if (!q) { localizar(); return false; }
      const v = D.busca.maius ? tx.value : tx.value.toLowerCase(), qq = D.busca.maius ? q : q.toLowerCase();
      let i = dir < 0 ? v.lastIndexOf(qq, Math.max(0, tx.selectionStart - 1)) : v.indexOf(qq, tx.selectionEnd);
      if (i < 0 && D.busca.envolver) i = dir < 0 ? v.lastIndexOf(qq) : v.indexOf(qq);
      if (i < 0 || (dir < 0 && i >= tx.selectionStart && !D.busca.envolver)) { ctx.aviso('Não foi possível encontrar "' + q + '".'); return false; }
      tx.focus(); tx.setSelectionRange(i, i + q.length); posicao(); return true;
    }
    const opcoesBusca = () => '<div class="ln"><label><input type="checkbox" data-o="maius"' + (D.busca.maius ? ' checked' : '') + '> Diferenciar maiúsculas de minúsculas</label><label><input type="checkbox" data-o="envolver"' + (D.busca.envolver ? ' checked' : '') + '> Voltar ao início</label></div>';
    const lerBusca = (f) => { const i = f.querySelector('[data-q]'); if (i) D.busca.txt = i.value; f.querySelectorAll('[data-o]').forEach((c2) => { D.busca[c2.dataset.o] = c2.checked; }); };
    function localizar() {
      const selTxt = tx.value.slice(tx.selectionStart, tx.selectionEnd); if (selTxt && selTxt.indexOf('\n') < 0) D.busca.txt = selTxt;
      dialogo('Localizar', '<label>Localizar <input type="text" data-q value="' + esc(D.busca.txt) + '" style="flex:1;min-width:220px"></label>' + opcoesBusca(),
        [{ t: 'Localizar próxima', p: true, fn: (f) => { lerBusca(f); achar(1); return false; } }, { t: 'Localizar anterior', fn: (f) => { lerBusca(f); achar(-1); return false; } }, { t: 'Fechar' }]);
    }
    function substituir() {
      const selTxt = tx.value.slice(tx.selectionStart, tx.selectionEnd); if (selTxt && selTxt.indexOf('\n') < 0) D.busca.txt = selTxt;
      dialogo('Substituir', '<label>Localizar <input type="text" data-q value="' + esc(D.busca.txt) + '" style="flex:1;min-width:220px"></label><label>Substituir por <input type="text" data-r value="' + esc(D.busca.troca || '') + '" style="flex:1;min-width:190px"></label>' + opcoesBusca(),
        [{ t: 'Localizar próxima', p: true, fn: (f) => { lerBusca(f); achar(1); return false; } },
          { t: 'Substituir', fn: (f) => { lerBusca(f); D.busca.troca = f.querySelector('[data-r]').value; const s = tx.value.slice(tx.selectionStart, tx.selectionEnd); const igual = D.busca.maius ? s === D.busca.txt : s.toLowerCase() === D.busca.txt.toLowerCase(); if (igual && s) inserir(D.busca.troca); achar(1); return false; } },
          { t: 'Substituir tudo', fn: (f) => { lerBusca(f); D.busca.troca = f.querySelector('[data-r]').value; if (!D.busca.txt) return false; const re = new RegExp(D.busca.txt.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), D.busca.maius ? 'g' : 'gi'); const n = (tx.value.match(re) || []).length; if (!n) { ctx.aviso('Não foi possível encontrar "' + D.busca.txt + '".'); return false; } registrar(true); tx.value = tx.value.replace(re, () => D.busca.troca); registrar(true); titulo(); ctx.aviso(n + ' substituição(ões) feitas.'); return false; } },
          { t: 'Fechar' }]);
    }
    function irPara() {
      const total = tx.value.split('\n').length, atual = tx.value.slice(0, tx.selectionStart).split('\n').length;
      dialogo('Ir para a linha', '<label>Número da linha <input type="number" data-l min="1" max="' + total + '" value="' + atual + '" style="width:90px"></label><div style="font-size:12px;color:#6b7484">' + total + ' linha(s) no arquivo</div>',
        [{ t: 'Ir para', p: true, fn: (f) => { const n = Math.round(+f.querySelector('[data-l]').value || 0); if (n < 1 || n > total) { ctx.aviso('O número da linha está além do total de linhas.'); return false; } const L = tx.value.split('\n'); let p = 0; for (let i = 0; i < n - 1; i++) p += L[i].length + 1; tx.focus(); tx.setSelectionRange(p, p); const lh = parseFloat(getComputedStyle(tx).lineHeight) || 18; tx.scrollTop = Math.max(0, (n - 3) * lh); posicao(); } }, { t: 'Cancelar' }]);
    }
    function fonte() {
      const tmp = { fonte: pf.fonte, estilo: pf.estilo, tamanho: pf.tamanho };
      const lst = (k, itens, rot) => '<div style="flex:1;min-width:120px"><div style="font-size:12px;margin-bottom:2px">' + rot + '</div><div class="lista" data-lk="' + k + '">' + itens.map(([v, t]) => '<div data-v="' + esc(v) + '"' + (String(tmp[k]) === String(v) ? ' class="sel"' : '') + ' style="' + (k === 'fonte' ? 'font-family:\'' + esc(v) + '\'' : '') + '">' + esc(t) + '</div>').join('') + '</div></div>';
      dialogo('Fonte', '<div class="ln" style="align-items:flex-start">' + lst('fonte', FONTES.map((f) => [f, f]), 'Fonte') + lst('estilo', Object.entries(ESTILOS), 'Estilo') + lst('tamanho', TAMANHOS.map((t) => [t, t]), 'Tamanho') + '</div><div style="font-size:12px">Exemplo</div><div class="prev" data-prev>AaBbYyZz 0123 — Ação</div>',
        [{ t: 'OK', p: true, fn: () => { Object.assign(pf, tmp); aplicarFonte(); } }, { t: 'Cancelar' }],
        (f) => { const prev = () => { const p = f.querySelector('[data-prev]'); p.style.fontFamily = '"' + tmp.fonte + '"'; p.style.fontSize = Math.min(48, tmp.tamanho * 1.333) + 'px'; p.style.fontStyle = /talico/i.test(tmp.estilo) ? 'italic' : 'normal'; p.style.fontWeight = /negrito/i.test(tmp.estilo) ? '700' : '400'; };
          f.querySelectorAll('[data-lk]').forEach((l) => l.querySelectorAll('[data-v]').forEach((d) => { d.onclick = () => { const k = l.dataset.lk; tmp[k] = k === 'tamanho' ? +d.dataset.v : d.dataset.v; l.querySelectorAll('[data-v]').forEach((e) => e.classList.toggle('sel', e === d)); prev(); }; })); prev(); });
    }
    function ajuda() {
      dialogo('Ajuda do ' + NOME, '<div class="ajuda" style="max-width:520px;font-size:12.5px"><p>O ' + NOME + ' edita textos simples (.txt) nas unidades deste computador simulado.</p>'
        + '<h4>Arquivo</h4><p><kbd>Ctrl</kbd>+<kbd>N</kbd> novo · <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>N</kbd> nova janela · <kbd>Ctrl</kbd>+<kbd>O</kbd> abrir · <kbd>Ctrl</kbd>+<kbd>S</kbd> salvar · <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>S</kbd> salvar como · <kbd>Ctrl</kbd>+<kbd>P</kbd> imprimir</p>'
        + '<h4>Editar</h4><p><kbd>Ctrl</kbd>+<kbd>Z</kbd> desfazer (<kbd>Ctrl</kbd>+<kbd>Y</kbd> refaz) · <kbd>Ctrl</kbd>+<kbd>X</kbd>/<kbd>C</kbd>/<kbd>V</kbd> recortar, copiar, colar · <kbd>Del</kbd> excluir · <kbd>Ctrl</kbd>+<kbd>E</kbd> buscar no Buscador · <kbd>Ctrl</kbd>+<kbd>F</kbd> localizar · <kbd>F3</kbd>/<kbd>Shift</kbd>+<kbd>F3</kbd> próxima/anterior · <kbd>Ctrl</kbd>+<kbd>H</kbd> substituir · <kbd>Ctrl</kbd>+<kbd>G</kbd> ir para · <kbd>Ctrl</kbd>+<kbd>A</kbd> tudo · <kbd>F5</kbd> hora/data</p>'
        + '<h4>Formatar e Exibir</h4><p><kbd>Alt</kbd>+<kbd>Z</kbd> quebra automática de linha · Fonte… · <kbd>Ctrl</kbd>+<kbd>+</kbd>/<kbd>−</kbd>/<kbd>0</kbd> zoom · Barra de status (linha, coluna, zoom, fim de linha e codificação).</p>'
        + '<p style="color:#6b7484">A área de transferência é a do computador simulado (Recortar/Copiar daqui colam em qualquer programa dele).</p></div>', [{ t: 'OK', p: true }]);
    }
    function comentarios() {
      dialogo('Enviar comentários', '<p style="margin:0">O que você achou do ' + NOME + '?</p><textarea data-t style="width:420px;height:110px;font:inherit;padding:6px;border:1px solid #c9d2df;border-radius:4px"></textarea><div style="font-size:12px;color:#6b7484">Fica guardado em "Comentários do ' + NOME + '.txt" na primeira unidade deste computador.</div>',
        [{ t: 'Enviar', p: true, fn: (f) => { const t = f.querySelector('[data-t]').value.trim(); if (!t) return false; const u = unidades()[0]; if (!u) { ctx.aviso('Nenhuma unidade para guardar o comentário.'); return false; } const nome = 'Comentários do ' + NOME + '.txt', ant = ((P.arquivos(u.id) || []).find((a) => a.nome === nome) || {}).texto || ''; const r = P.salvarArquivo(u.id, nome, ant + (ant ? '\r\n\r\n' : '') + '[' + new Date().toLocaleString('pt-BR') + ']\r\n' + t); ctx.aviso(r.ok ? '💬 Obrigado! Comentário guardado em ' + u.letra + '\\' + nome + '.' : (r.motivo || 'Não foi possível guardar.')); } }, { t: 'Cancelar' }]);
    }
    function sobre() {
      dialogo('Sobre o ' + NOME, '<div style="display:flex;gap:14px;align-items:center"><div style="font-size:44px">🗒️</div><div><b style="font-size:16px">' + NOME + '</b><br>Versão 1.0 (312ª rodada)<br><span style="color:#6b7484">Editor de texto simples do ' + esc(CONF.nome || 'sistema simulado') + '.<br>Programa fictício do simulador de PCs do app.</span></div></div>', [{ t: 'OK', p: true }]);
    }

    /* ───────── ações ───────── */
    const sel = () => tx.value.slice(tx.selectionStart, tx.selectionEnd);
    function acao(k) {
      fecharMenus();
      switch (k) {
        case 'novo': novo(); break;
        case 'novaJanela': if (ctx.novaJanela) ctx.novaJanela(); else ctx.abrirJanela(ctx.APPS.bloco, {}); break;
        case 'abrir': abrir(); break;
        case 'salvar': salvar(false); break;
        case 'salvarComo': salvar(true); break;
        case 'pagina': configurarPagina(); break;
        case 'imprimir': imprimir(); break;
        case 'sair': confirmarDescartar(() => fecharDeVez()); break;
        case 'desfazer': desfazer(); break;
        case 'refazer': refazer(); break;
        case 'recortar': if (sel()) { CLIP = sel(); try { navigator.clipboard && navigator.clipboard.writeText(CLIP).catch(() => {}); } catch (e) { /* ignora */ } inserir(''); } break;
        case 'copiar': if (sel()) { CLIP = sel(); try { navigator.clipboard && navigator.clipboard.writeText(CLIP).catch(() => {}); } catch (e) { /* ignora */ } } tx.focus(); break;
        case 'colar': if (CLIP) inserir(CLIP); else { try { navigator.clipboard.readText().then((t) => { if (t) inserir(t); }).catch(() => {}); } catch (e) { /* ignora */ } } break;
        case 'excluir': if (sel()) inserir(''); else if (tx.selectionStart < tx.value.length) { tx.setSelectionRange(tx.selectionStart, tx.selectionStart + 1); inserir(''); } break;
        case 'buscarWeb': { const q = (sel() || '').trim().slice(0, 200); if (ctx.buscarExterno) { ctx.buscarExterno(q); break; } ctx.abrirApp('navegador', { url: 'http://www.buscador.com/' + (q ? '?q=' + encodeURIComponent(q) : '') }); break; }
        case 'localizar': localizar(); break;
        case 'proxima': achar(1); break;
        case 'anterior': achar(-1); break;
        case 'substituir': substituir(); break;
        case 'irPara': irPara(); break;
        case 'tudo': tx.focus(); tx.select(); posicao(); break;
        case 'horaData': { const d = new Date(); inserir(d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) + ' ' + d.toLocaleDateString('pt-BR')); break; }
        case 'quebra': pf.quebra = !pf.quebra; aplicarFonte(); tx.focus(); break;
        case 'fonte': fonte(); break;
        case 'ampliar': pf.zoom = Math.min(500, pf.zoom + 10); aplicarFonte(); break;
        case 'reduzir': pf.zoom = Math.max(10, pf.zoom - 10); aplicarFonte(); break;
        case 'zoomPadrao': pf.zoom = 100; aplicarFonte(); break;
        case 'status': pf.status = !pf.status; aplicarFonte(); break;
        case 'ajuda': ajuda(); break;
        case 'comentarios': comentarios(); break;
        case 'sobre': sobre(); break;
        default: break;
      }
    }
    /* menus: clique abre; com um aberto, passar o mouse troca */
    function fecharMenus() { menu.querySelectorAll('.m.aberto').forEach((m) => m.classList.remove('aberto')); }
    menu.addEventListener('mousedown', (e) => { const it = e.target.closest('.it'); if (it) return; const m = e.target.closest('.m'); if (!m) return; e.preventDefault(); const ab = m.classList.contains('aberto'); fecharMenus(); if (!ab) m.classList.add('aberto'); });
    menu.addEventListener('mouseover', (e) => { const m = e.target.closest('.m'); if (!m || m.classList.contains('aberto') || !menu.querySelector('.m.aberto')) return; fecharMenus(); m.classList.add('aberto'); });
    menu.addEventListener('click', (e) => { const it = e.target.closest('.it'); if (!it || it.classList.contains('sub')) return; e.stopPropagation(); acao(it.dataset.a); });
    raiz.addEventListener('mousedown', (e) => { if (!e.target.closest('.anot-menu')) fecharMenus(); });

    /* teclado (atalhos) — só com o foco nesta janela */
    raiz.addEventListener('keydown', (e) => {
      if (e.target.closest('.anot-dlg-fundo')) return;
      const k = e.key, ctrl = e.ctrlKey || e.metaKey, sh = e.shiftKey; let a = null;
      if (ctrl && !e.altKey) {
        const kk = k.length === 1 ? k.toLowerCase() : k;
        a = ({ n: sh ? 'novaJanela' : 'novo', o: 'abrir', s: sh ? 'salvarComo' : 'salvar', p: 'imprimir', z: sh ? 'refazer' : 'desfazer', y: 'refazer', x: 'recortar', c: 'copiar', v: 'colar', e: 'buscarWeb', f: 'localizar', h: 'substituir', g: 'irPara', a: 'tudo', '+': 'ampliar', '=': 'ampliar', '-': 'reduzir', '0': 'zoomPadrao' })[kk] || null;
        if (k === 'Add' || e.code === 'NumpadAdd') a = 'ampliar'; if (e.code === 'NumpadSubtract') a = 'reduzir';
      } else if (e.altKey && (k === 'z' || k === 'Z')) a = 'quebra';
      else if (k === 'F3') a = sh ? 'anterior' : 'proxima';
      else if (k === 'F5') a = 'horaData';
      else if (k === 'F1') a = 'ajuda';
      else if (k === 'Escape') fecharMenus();
      if (a) { e.preventDefault(); e.stopPropagation(); acao(a); }
    });
    raiz.addEventListener('wheel', (e) => { if (!(e.ctrlKey || e.metaKey)) return; e.preventDefault(); acao(e.deltaY < 0 ? 'ampliar' : 'reduzir'); }, { passive: false });
    tx.addEventListener('input', () => { registrar(false); titulo(); posicao(); });
    ['keyup', 'click', 'select'].forEach((ev) => tx.addEventListener(ev, posicao));

    /* ✕ da janela pergunta antes de perder alterações */
    const btX = j.el.querySelector('.jan-cab .x'), fecharOrig = btX && btX.onclick;
    function fecharDeVez() { if (fecharOrig) fecharOrig.call(btX); else j.el.remove(); }
    if (btX) btX.onclick = () => confirmarDescartar(fecharDeVez);

    j.anotador = { tx, D, acao, pf };   /* para testes */
    aplicarFonte(); titulo(); posicao(); setTimeout(() => tx.focus(), 50);
  } };
  OSComum.substituirApp('bloco', DEF);
  SOLTO(DEF);
})();
