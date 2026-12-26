/* =====================================================================================================================
 * js/os-simulators/app-office-core/escritorio-apps-350.js — [350ª rodada] OS PROGRAMAS DO ESCRITÓRIO SEPARADOS: 📝 Documento, 📊 Planilha,
 * ✏️ Desenho, 🖼️ Imagem e 🗒️ Anotador, cada um com Novo / Abrir… / Salvar / Salvar como… na janela de arquivos do SO (window.EscritorioApps350)
 *
 * Pedido literal: "Sobre o botão 'Escritório', faz parte do sistema simulado de PCs. Apesar de ter sido concebido tudo junto, devem ser apps
 * separados: 'Documento', 'Planilha' e o que é usada para 'Placa', na verdade deve ser um app equivalente ao Draw do LibreOffice." + "o salvar
 * e o abrir deve aparecer uma janela como no SO [...] Todos os arquivos que são salvos no app, deve aparecer ali."
 *
 * O que faz:
 *  • O botão 📝 Escritório (Ferramentas do 2D e do Ver em 3D) abre a escolha do PROGRAMA (Documento, Planilha, Desenho, Imagem, Anotador e
 *    "📂 Abrir um arquivo…"); cada programa abre na própria janela, só com ele (sem as abas dos outros).
 *  • Arquivos com extensão: .doc (Documento), .planilha e .csv (Planilha), .desenho (Desenho), .imagem (Imagem), .txt (Anotador), no disco
 *    do app (js/os-simulators/app-office-core/arquivos-dialogo-350.js: 🗺️ Este mapa e 💻 Este navegador, com Área de trabalho, Documentos,
 *    Imagens, Downloads). Abrir um arquivo de outro programa abre o programa certo.
 *  • Nos PCs simulados: Documento e Planilha usam a mesma janela de Abrir/Salvar (unidades C:, D:, pendrives, pastas) e há o programa
 *    ✏️ Desenho (.desenho) no menu Iniciar.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (window.EscritorioApps350) return;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = (m, t) => { try { if (window.Utils && Utils.toast) Utils.toast(m, { type: t || 'ok', duration: 2400 }); } catch (e) { /* ignora */ } };
  const APPS = {
    documento: { icone: '📝', nome: 'Documento', modo: 'documento', ext: 'doc', filtros: [{ rotulo: 'Documento (*.doc)', exts: ['doc'] }], d: 'Processador de texto: estilos, listas, tabelas, imagens, formas.' },
    planilha: { icone: '📊', nome: 'Planilha', modo: 'planilha', ext: 'planilha', filtros: [{ rotulo: 'Planilha (*.planilha)', exts: ['planilha'] }, { rotulo: 'Valores separados por ";" (*.csv)', exts: ['csv'] }], d: 'Células com fórmulas (ajuda ao digitar), mesclagem, bordas e impressão.' },
    desenho: { icone: '✏️', nome: 'Desenho', modo: 'placa', ext: 'desenho', filtros: [{ rotulo: 'Desenho (*.desenho)', exts: ['desenho'] }], d: 'Como o Draw: formas, setas, caixas de texto clicando na folha, células com mesclagem e placas prontas.' },
    imagem: { icone: '🖼️', nome: 'Imagem', modo: 'imagem', ext: 'imagem', filtros: [{ rotulo: 'Imagem do Escritório (*.imagem)', exts: ['imagem'] }], d: 'Uma imagem do dispositivo ocupando a folha.' },
  };
  /* [376ª] desenho à mão livre (js/os-simulators/app-office-core/pintura-376.js) */
  const PINT = { icone: '🖌️', nome: 'Pintura', d: 'Traço à mão livre com pincel, caneta, lápis e giz, texto, borracha, histórico e zoom até os pontos (.pintura, PNG).' };
  const appDoModo = (m) => (m === 'placa' ? 'desenho' : APPS[m] ? m : 'documento');
  const TODOS = [{ rotulo: 'Documentos do Escritório (*.doc; *.planilha; *.csv; *.desenho; *.pintura; *.imagem; *.txt)', exts: ['doc', 'planilha', 'csv', 'desenho', 'pintura', 'imagem', 'txt'] }];
  const A = () => window.ArquivosApp350, D = () => window.DialogoArquivos350;
  const programas = () => { const P = Array.isArray(window.ESCRITORIO_PROGRAMAS) ? window.ESCRITORIO_PROGRAMAS : null; return P ? P.map((k) => (k === 'placa' ? 'desenho' : k)) : ['documento', 'planilha', 'desenho', 'pintura', 'imagem', 'anotador']; };

  /** o que está guardado num caminho → envelope do editor (ou { texto } para o Anotador) */
  function lerArquivo(un, caminho) {
    const it = A().item(un, caminho), ext = A().EXT(caminho); if (!it) return null;
    if (it.tipo === 'conteudo') return { env: JSON.parse(JSON.stringify(it.dados)) };
    if (it.tipo === 'documento') return { env: { editor: 'conteudo', modo: 'documento', documento: it.dados } };
    if (it.tipo === 'planilha') return { env: { editor: 'conteudo', modo: 'planilha', planilha: it.dados } };
    if (ext === 'csv' && window.SheetCalc) return { env: { editor: 'conteudo', modo: 'planilha', planilha: SheetCalc.deArquivo(String(it.dados || ''), caminho) } };
    return { texto: String(it.dados == null ? '' : it.dados) };
  }
  /** abre o arquivo no programa dele */
  function abrirArquivo(un, caminho) {
    if (window.Desenho376 && A().EXT(caminho) === 'pintura') { if (Desenho376.abrirArquivo(un, caminho)) return true; toast('Arquivo não encontrado.', 'error'); return false; }
    const r = lerArquivo(un, caminho); if (!r) { toast('Arquivo não encontrado.', 'error'); return false; }
    if (r.texto != null) { if (window.Anotador && Anotador.abrir) { Anotador.abrir({ unidade: un, nome: caminho, texto: r.texto }); return true; } toast('O Anotador não está nesta versão.', 'error'); return false; }
    const k = appDoModo(r.env.modo); abrirApp(k, { env: r.env, unidade: un, caminho }); return true;
  }
  function escolherEAbrir(filtros, opc) {
    if (!D()) return; opc = opc || {};
    D().abrir({ modo: 'abrir', titulo: opc.titulo || 'Abrir', filtros: filtros || TODOS, unidade: opc.unidade, pasta: opc.pasta,
      externo: () => importarDoComputador(), aoEscolher: ({ unidade, caminho }) => { if (opc.antes) opc.antes(); return abrirArquivo(unidade, caminho); } });
  }
  /* "💽 Do computador…": um .json do Escritório (⬇ .json), .csv ou .txt baixado antes */
  function importarDoComputador() {
    const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,.csv,.txt,.doc,.planilha,.desenho,.imagem'; i.onchange = async () => {
      const f = i.files && i.files[0]; if (!f) return; const t = await f.text(), ext = A().EXT(f.name);
      try { if (ext === 'txt') { if (window.Anotador) Anotador.abrir({ nome: f.name, texto: t }); return; }
        if (ext === 'csv') { abrirApp('planilha', { env: { editor: 'conteudo', modo: 'planilha', planilha: SheetCalc.deArquivo(t, f.name) } }); return; }
        const j = JSON.parse(t), env = j.env || j; if (!env || !env.modo) throw new Error('não é um documento do Escritório'); abrirApp(appDoModo(env.modo), { env, nomeSugerido: (j.nome || f.name).replace(/\.(json|escritorio)$/i, '') });
      } catch (e) { toast('Não consegui abrir: ' + e.message, 'error'); } };
    i.click();
  }

  /** abre um programa (k = documento | planilha | desenho | imagem) — opc: { env, unidade, caminho, nomeSugerido } */
  function abrirApp(k, opc) {
    opc = opc || {}; const EC = window.EditorConteudo, def = APPS[k]; if (!EC || !def) return null;
    const atual = { un: opc.unidade || null, caminho: opc.caminho || null, sujo: false };
    const nomeArq = () => (atual.caminho ? atual.caminho.split('/').pop() : (opc.nomeSugerido || 'Sem título') + '.' + def.ext);
    const titulo = () => def.icone + ' ' + def.nome + ' — ' + nomeArq();
    const salvarEm = (un, caminho, env) => {
      let r; const ext = A().EXT(caminho);
      if (k === 'planilha' && ext === 'csv') r = A().salvarArquivo(un, caminho, new SheetCalc({ planilha: env.planilha }).csv());
      else r = A().salvarArquivo(un, caminho, null, { tipo: 'conteudo', dados: Object.assign({}, env, { editor: 'conteudo', modo: def.modo }) });
      if (r && r.ok) { atual.un = un; atual.caminho = r.nome || caminho; try { const t = h && h.fundo && h.fundo.querySelector('.ec-cab .tt'); if (t) t.textContent = '✏️ ' + titulo(); } catch (e) { /* ignora */ } }
      return r;
    };
    const salvarComo = (env, ui) => D().abrir({ modo: 'salvar', titulo: 'Salvar como — ' + def.nome, filtros: def.filtros, nome: nomeArq(), unidade: atual.un || (A().temMapa() ? 'mapa' : 'nav'), pasta: atual.caminho ? atual.caminho.split('/').slice(0, -1).join('/') : 'Documentos',
      aoEscolher: ({ unidade, caminho }) => { const r = salvarEm(unidade, caminho, env); if (r && r.ok) ui.msg('Salvo: ' + (unidade === 'mapa' ? '🗺️ ' : '💻 ') + r.nome, true); return r; } });
    const E = window.OfficeTextureEngine, C = window.OfficeCore;
    let h = null;
    const acoes = [
      { rotulo: '📄 Novo', titulo: 'Novo ' + def.nome.toLowerCase() + ' (outra janela vazia)', fn: (env, gerar, ui) => { ui.fechar(); abrirApp(k, {}); } },
      { rotulo: '📂 Abrir…', titulo: 'Abrir um arquivo (Ctrl+O) — mostra todos os documentos do mapa e deste navegador', fn: (env, gerar, ui) => escolherEAbrir(def.filtros.concat(TODOS), { titulo: 'Abrir — ' + def.nome, unidade: atual.un, antes: () => ui.fechar() }) },
      { rotulo: '💾 Salvar', titulo: 'Salvar (Ctrl+S); na 1ª vez pergunta o nome e a pasta', fn: (env, gerar, ui) => { if (atual.caminho && atual.un) { const r = salvarEm(atual.un, atual.caminho, env); ui.msg(r && r.ok ? 'Salvo: ' + r.nome : (r && r.motivo) || 'Não foi possível salvar.', !!(r && r.ok)); } else salvarComo(env, ui); } },
      { rotulo: '💾 Salvar como…', titulo: 'Salvar com outro nome, pasta ou tipo', fn: (env, gerar, ui) => salvarComo(env, ui) },
      { rotulo: '⬇ PNG', titulo: 'Baixar a folha como imagem', fn: async (env, gerar) => { const R = await gerar(env.folha.resolucao); C.baixar(nomeArq().replace(/\.[a-z0-9]+$/i, '') + (/webp/.test(R.dataUrl.slice(0, 20)) ? '.webp' : '.png'), R.dataUrl); } },
      { rotulo: '⬇ .json', titulo: 'Baixar o arquivo inteiro para reabrir em outro navegador (💽 Do computador… no Abrir)', fn: (env) => { const b = new Blob([JSON.stringify({ formato: 'escritorio-catalogacao', nome: nomeArq(), env })], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = nomeArq().replace(/\.[a-z0-9]+$/i, '') + '.escritorio.json'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000); } },
      { rotulo: '🖨️', titulo: 'Imprimir na impressora do mapa (sem mapa: pelo navegador)', fn: async (env, gerar, ui) => {
        if (window.OfficeSuite && OfficeSuite.imprimir && A().temMapa()) { const r = await OfficeSuite.imprimir(env, { titulo: nomeArq() }); if (r.ok) { ui.msg('Enviado para ' + r.impressora + ' (' + r.paginas + ' página(s)).', true); return; } }
        const R = await gerar(env.folha.resolucao), url = R.dataUrl || R, w = window.open('', '_blank'); if (!w) { ui.msg('O navegador bloqueou a janela de impressão.'); return; } w.document.write('<img src="' + url + '" style="width:100%" onload="setTimeout(function(){print()},200)">'); w.document.close(); } },
    ];
    const env = opc.env || null;
    h = EC.abrir({ titulo: titulo(), envelope: env, modo: def.modo, abas: [def.modo], largura: env && env.documento && env.documento.pagina ? env.documento.pagina.largura / 1000 : 0.21, altura: env && env.documento && env.documento.pagina ? env.documento.pagina.altura / 1000 : 0.297, acoes });
    if (h && h.fundo) {
      /* Ctrl+S / Ctrl+O / Ctrl+Shift+S, como nos programas de verdade */
      h.fundo.addEventListener('keydown', (e) => { const c = e.ctrlKey || e.metaKey; if (!c) return; const kk = e.key.toLowerCase(); const bt = (i) => h.fundo.querySelector('[data-extra="' + i + '"]'); if (kk === 's') { e.preventDefault(); (e.shiftKey ? bt(3) : bt(2)).click(); } else if (kk === 'o') { e.preventDefault(); bt(1).click(); } }, true);
      h.app350 = { k, atual };
    }
    void E; return h;
  }

  /** a escolha do programa (botão 📝 Escritório) */
  function escolher() {
    const ja = document.getElementById('escritorioEscolha'); if (ja) { ja.remove(); return; }
    const PR = programas(), f = document.createElement('div'); f.id = 'escritorioEscolha';
    f.style.cssText = 'position:fixed;inset:0;z-index:100060;background:rgba(10,14,22,.55);display:flex;align-items:center;justify-content:center;font:13px "Segoe UI",system-ui,sans-serif';
    const bt = 'border:1px solid #c9d2df;background:#f7f9fc;border-radius:10px;cursor:pointer;color:#1d2330;font:inherit;text-align:left;padding:12px;display:flex;gap:10px;align-items:flex-start';
    const lista = PR.filter((k) => APPS[k] || (k === 'anotador' && window.Anotador) || (k === 'pintura' && window.Desenho376)).map((k) => { const d = APPS[k] || (k === 'pintura' && PINT) || { icone: '🗒️', nome: (window.Anotador && Anotador.NOME) || 'Anotador', d: 'Texto simples, como o bloco de notas (.txt).' }; return `<button data-p="${k}" style="${bt}" title="Abrir o ${esc(d.nome)}"><span style="font-size:28px;line-height:1">${d.icone}</span><span><b style="font-size:14px">${esc(d.nome)}</b><br><small style="opacity:.75">${esc(d.d)}</small></span></button>`; }).join('');
    f.innerHTML = '<div style="width:min(620px,94vw);background:#fff;color:#1d2330;border-radius:12px;box-shadow:0 18px 50px rgba(0,0,0,.45);overflow:hidden"><div style="display:flex;align-items:center;padding:10px 14px;border-bottom:1px solid #e3e7ee;font-weight:600"><span style="flex:1">📝 Escritório — escolha o programa</span><button data-x style="border:0;background:#c42b1c;color:#fff;border-radius:6px;padding:3px 10px;cursor:pointer" title="Fechar">✕</button></div>'
      + '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:10px;padding:14px">' + lista + `<button data-p="abrir" style="${bt}" title="Escolher um arquivo salvo (abre no programa dele)"><span style="font-size:28px;line-height:1">📂</span><span><b style="font-size:14px">Abrir um arquivo…</b><br><small style="opacity:.75">Todos os arquivos salvos no app, com pastas, Área de trabalho e tipos.</small></span></button></div></div>`;
    document.body.appendChild(f); ['keydown', 'mousedown', 'click', 'wheel'].forEach((e) => f.addEventListener(e, (ev) => ev.stopPropagation()));
    f.addEventListener('mousedown', (e) => { if (e.target === f) f.remove(); }); f.addEventListener('keydown', (e) => { if (e.key === 'Escape') f.remove(); });
    f.querySelector('[data-x]').onclick = () => f.remove();
    f.querySelectorAll('[data-p]').forEach((b) => { b.onclick = () => { f.remove(); const k = b.dataset.p; if (k === 'anotador') window.Anotador.abrir({}); else if (k === 'pintura') window.Desenho376.programa({}); else if (k === 'abrir') escolherEAbrir(TODOS); else abrirApp(k); }; });
  }

  // ─────────────────────────── PCs simulados: janela de arquivos do SO e o programa Desenho ───────────────────────────
  /** Abrir/Salvar dos programas do PC (P = PCOS, PC = id) */
  function abrirNoPC(ctx, filtros, cb) { if (!D()) return false; D().abrir({ modo: 'abrir', P: ctx.P, PC: ctx.PC, filtros, aoEscolher: ({ unidade, caminho, arquivo }) => { cb(unidade, caminho, arquivo ? arquivo.texto : ''); return true; } }); return true; }
  function salvarNoPC(ctx, filtros, nome, unidade, cb) { if (!D()) return false; const pts = String(nome || '').split('/'); D().abrir({ modo: 'salvar', P: ctx.P, PC: ctx.PC, filtros, nome: pts.pop(), unidade, pasta: pts.join('/'), aoEscolher: ({ unidade: u, caminho }) => cb(u, caminho) }); return true; }
  function registrarDesenhoPC() {
    if (!window.OSComum || !OSComum.registrarApp || !window.EditorConteudo || !EditorConteudo.montarDesenho) return false;
    OSComum.registrarApp('desenho', { titulo: 'Desenho', icone: '✏️', w: 980, h: 660, multi: true, render(c, j, extra, ctx) {
      const { P, PC } = ctx; extra = extra || {}; let nome = extra.nome || null, un = extra.unidade || PC;
      c.style.cssText += ';display:flex;flex-direction:column;padding:0';
      c.innerHTML = '<div class="ofc-pc-arq" style="display:flex;gap:6px;align-items:center;padding:4px 8px;border-bottom:1px solid #dde3ec;background:#fff;font-size:12px;color:#1d2330"><button data-a="novo" title="Novo">📄 Novo</button><button data-a="abrir" title="Abrir… (Ctrl+O)">📂 Abrir…</button><button data-a="salvar" title="Salvar (Ctrl+S)">💾 Salvar</button><button data-a="como" title="Salvar como…">💾 Salvar como…</button><span class="nm" style="flex:1;color:#5b6474;margin-left:8px"></span><span class="msg"></span></div><div class="host" style="flex:1;min-height:0;display:flex;flex-direction:column;position:relative"></div>';
      const q = (s) => c.querySelector(s), host = q('.host');
      const msg = (t, ok) => { q('.msg').textContent = t; q('.msg').style.color = ok ? '#15803d' : '#b91c1c'; clearTimeout(msg._t); msg._t = setTimeout(() => { q('.msg').textContent = ''; }, 4000); };
      const rot = () => { q('.nm').textContent = nome ? nome : 'Sem título.desenho'; };
      let placa = null; try { if (extra.texto) { const jj = JSON.parse(extra.texto); placa = jj.tipo === 'placa' ? jj : jj.placa || null; } } catch (e) { placa = null; }
      let ed = EditorConteudo.montarDesenho(host, placa, { largura: 0.297, altura: 0.21, msg: (t) => msg(t) });
      const texto = () => JSON.stringify(ed.placa);
      const gravar = (u, n) => { const r = P.salvarArquivo(u, n, texto()); if (r && r.ok) { un = u; nome = r.nome || n; rot(); msg('Salvo: ' + nome, true); } else msg((r && r.motivo) || 'Não foi possível salvar.'); return r; };
      const F = [{ rotulo: 'Desenho (*.desenho)', exts: ['desenho'] }];
      const acao = (a) => {
        if (a === 'novo') { ed.desmontar(); host.innerHTML = ''; ed = EditorConteudo.montarDesenho(host, null, { largura: 0.297, altura: 0.21, msg: (t) => msg(t) }); nome = null; rot(); }
        else if (a === 'abrir') abrirNoPC(ctx, F, (u, n, t) => { try { const jj = JSON.parse(t); ed.desmontar(); host.innerHTML = ''; ed = EditorConteudo.montarDesenho(host, jj.tipo === 'placa' ? jj : jj.placa, { largura: 0.297, altura: 0.21, msg: (x) => msg(x) }); un = u; nome = n; rot(); msg('Aberto: ' + n, true); } catch (e) { msg('Não é um desenho.'); } });
        else if (a === 'salvar' && nome) gravar(un, nome);
        else salvarNoPC(ctx, F, nome || 'Desenho.desenho', un, (u, n) => gravar(u, n));
      };
      c.querySelectorAll('[data-a]').forEach((b) => { b.style.cssText = 'border:1px solid #c9d2df;background:#f7f9fc;border-radius:4px;padding:3px 8px;cursor:pointer;font:inherit;color:#1d2330'; b.onclick = () => acao(b.dataset.a); });
      c.addEventListener('keydown', (e) => { if (!(e.ctrlKey || e.metaKey)) return; const k = e.key.toLowerCase(); if (k === 's') { e.preventDefault(); acao(e.shiftKey ? 'como' : 'salvar'); } else if (k === 'o') { e.preventDefault(); acao('abrir'); } });
      rot(); j.salvarEstado = () => ({ unidade: un, nome, texto: texto() }); const f0 = j.fim; j.fim = () => { try { ed.desmontar(); } catch (e) { /* ignora */ } if (f0) f0(); };
    } });
    return true;
  }
  if (!registrarDesenhoPC()) { let n = 0; const iv = setInterval(() => { if (registrarDesenhoPC() || ++n > 60) clearInterval(iv); }, 300); }

  window.EscritorioApps350 = { APPS, abrirApp, abrirArquivo, escolher, escolherEAbrir, lerArquivo, abrirNoPC, salvarNoPC, programas };
})();
