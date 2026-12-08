/* =====================================================================================================================
 * js/os-simulators/app-office-core/OfficeSuite.js — [253ª] INTEGRAÇÃO DA SUÍTE DE ESCRITÓRIO COM O APP (window.OfficeSuite).
 *
 * Os módulos de escritório (OfficeCore, OfficeTextureEngine, DocWriter, SheetCalc, EditorConteudo) são JavaScript puro e rodam sozinhos numa
 * página HTML; este arquivo é a "cola" com o resto do app:
 *   - PCs SIMULADOS: os programas "📝 Documento" e "📊 Planilha" do Vitral/Raiz/Pomar OS passam a ser o DocWriter e o SheetCalc (abrir/salvar
 *     arquivos .doc/.planilha/.csv nas unidades do PC; imprimir pela fila de impressão de sempre — PrintServerManager → PrinterEngine — e a folha
 *     que sai na bandeja recebe a PÁGINA FORMATADA como textura, não só o texto);
 *   - FOLHA DE PAPEL: `obj.conteudo = { dataUrl, resolucao, doc }` (mesmo contrato dos murais/placas) vira a textura do topo da folha;
 *   - NO PRÓPRIO APP: botão "📝 Escritório" na janela Ferramentas do 2D e no cabeçalho do Ver em 3D (editor com as abas Documento/Planilha/
 *     Placa/Imagem, biblioteca de documentos do mapa, baixar PNG, imprimir);
 *   - PERSISTÊNCIA: a biblioteca fica em `map.escritorio.documentos` (estado em RAM do mapa; o PersistenceStateManager grava em lote, com o
 *     debounce de sempre — PCSim.salvar / MapView._saveMap);
 *   - SCRIPTS: `app.office` (novoDocumento, novaPlanilha, abrirEditor, imprimir, paraTextura, aplicarEm, biblioteca…).
 * ===================================================================================================================== */
(function () {
  'use strict';
  const C = window.OfficeCore, E = window.OfficeTextureEngine;
  if (!C || !E || !window.DocWriter || !window.SheetCalc) { console.warn('[Escritório] módulos ausentes'); return; }
  const esc = C.esc;
  const toast = (m, t) => { try { if (window.Utils && Utils.toast) Utils.toast(m, { type: t || 'ok', duration: 2400 }); } catch (e) { /* ignora */ } };

  // ─────────────────────────── mapa, objetos e gravação ───────────────────────────
  function mapaAtivo() { if (window.PCSim && PCSim.mapaAtivo) return PCSim.mapaAtivo(); return (window.MapView && MapView._map) || (window.View3D && View3D._map) || null; }
  function mapas() { const out = []; [window.MapView && MapView._map, window.View3D && View3D._map].forEach((m) => { if (m && out.indexOf(m) < 0) out.push(m); }); return out; }
  function salvarMapa(map) {
    map = map || mapaAtivo(); if (!map) return;
    if (window.PCSim && PCSim.salvar) { PCSim.salvar(map); return; }
    try { if (window.MapView && MapView._map === map && MapView._saveMap) MapView._saveMap('escritorio'); else if (window.DB && DB.saveMap) DB.saveMap(map); } catch (e) { console.warn('[Escritório] salvar:', e); }
  }
  function objPorId(id) { for (const m of mapas()) { const o = (m.objects || []).find((x) => x.id === id); if (o) return o; } return null; }
  /** Objeto a partir de objeto do mapa, id, ou proxy da API de scripts (tem .id ou ._ref). */
  function resolverObj(x) {
    if (!x) return null; if (typeof x === 'string' || typeof x === 'number') return objPorId(x);
    if (x._ref && x._ref.id != null) return x._ref; if (x.tipo && x.id != null) return objPorId(x.id) || x;
    if (x.id != null) return objPorId(x.id); return null;
  }
  /** Grava `patch` no objeto em todas as cópias abertas do mapa (2D e 3D), reconstrói a malha 3D e salva. */
  function gravarObjeto(obj, patch) {
    const id = obj.id; let achou = false;
    mapas().forEach((m) => { (m.objects || []).forEach((o) => { if (o.id === id) { Object.assign(o, patch); achou = true; } }); });
    if (!achou) Object.assign(obj, patch);
    try { const v = window.View3D, eng = v && v._engine; if (eng && v._map) { const o = (v._map.objects || []).find((x) => x.id === id); if (o && eng.rebuildObjectIncremental) eng.rebuildObjectIncremental(o); } } catch (e) { console.warn('[Escritório] 3D:', e); }
    try { if (window.MapView) MapView._redrawDirty = true; } catch (e) { /* ignora */ }
    mapas().forEach((m) => salvarMapa(m));
  }

  // ─────────────────────────── folha de papel com documento ───────────────────────────
  const hash = (s) => (window.PlacasConteudo && PlacasConteudo.hashCurto) ? PlacasConteudo.hashCurto(s) : String(s.length) + '_' + s.slice(-24);
  const FolhaPapelDoc = {
    _mat: new Map(), _lado: new Map(),
    tem(obj) { return !!(obj && obj.conteudo && typeof obj.conteudo.dataUrl === 'string' && /^data:image\//.test(obj.conteudo.dataUrl)); },
    lado(T, bg) { let m = this._lado.get(bg); if (!m) { m = new T.MeshStandardMaterial({ color: new T.Color(bg), roughness: 0.92 }); m.userData.compartilhado = true; this._lado.set(bg, m); } return m; },
    /** Material do topo: textura de canvas (desenhada uma vez quando a imagem carrega). Cache por hash do dataUrl. */
    material(T, obj) {
      const u = obj.conteudo.dataUrl, k = hash(u); let m = this._mat.get(k); if (m) return m;
      const w = C.clamp(Math.round(C.num(obj.conteudo.resolucao, 1024)), 128, 4096), cv = document.createElement('canvas'); cv.width = w; cv.height = Math.round(w * 297 / 210);
      const g = cv.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, cv.width, cv.height);
      const tex = new T.CanvasTexture(cv); if (T.SRGBColorSpace) tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8; tex.userData = { compartilhado: true };
      m = new T.MeshStandardMaterial({ map: tex, roughness: 0.88 }); m.userData.compartilhado = true;
      const im = new Image(); im.onload = () => { cv.width = im.naturalWidth; cv.height = im.naturalHeight; const g2 = cv.getContext('2d'); g2.fillStyle = '#ffffff'; g2.fillRect(0, 0, cv.width, cv.height); g2.drawImage(im, 0, 0); tex.dispose(); tex.needsUpdate = true; }; im.src = u;
      this._mat.set(k, m); while (this._mat.size > 80) { const k0 = this._mat.keys().next().value; this._mat.delete(k0); }
      return m;
    },
  };
  window.FolhaPapelDoc = FolhaPapelDoc;

  // ─────────────────────────── envelope a partir de qualquer coisa ───────────────────────────
  /** DocWriter / SheetCalc / modelo de documento / planilha / placa / envelope → envelope do EditorConteudo + medidas da face (m). */
  function envelopeDe(x, opc) {
    opc = opc || {}; let env;
    if (x && typeof x.getDocumento === 'function') env = { modo: 'documento', documento: x.getDocumento() };
    else if (x && typeof x.getPlanilha === 'function') env = { modo: 'planilha', planilha: x.getPlanilha() };
    else if (x && x.editor === 'conteudo') env = C.copia(x);
    else if (x && x.tipo === 'placa') env = { modo: 'placa', placa: C.copia(x) };
    else if (x && (x.tipo === 'planilha' || x.celulas)) env = { modo: 'planilha', planilha: C.copia(x) };
    else env = { modo: 'documento', documento: window.DocWriter.normalizar(x) };
    env.editor = 'conteudo'; env.folha = Object.assign({ formato: 'face', resolucao: 1024, encaixe: 'ajustar' }, env.folha || {}, opc.folha || {});
    if (opc.resolucao) env.folha.resolucao = +opc.resolucao;
    const modelo = env.modo === 'documento' ? env.documento : env.modo === 'planilha' ? env.planilha : null;
    let largura = C.num(opc.largura, 0), altura = C.num(opc.altura, 0);
    if ((!largura || !altura) && modelo && modelo.pagina) { largura = C.num(modelo.pagina.largura, 210) / 1000; altura = C.num(modelo.pagina.altura, 297) / 1000; }
    if (!largura || !altura) { largura = 0.297; altura = 0.21; }
    return { env, largura, altura };
  }
  async function paraTextura(x, resolucao, opc) {
    const { env, largura, altura } = envelopeDe(x, Object.assign({}, opc, { resolucao }));
    return new E().paraTextura(env, { largura, altura, resolucao: env.folha.resolucao });
  }

  // ─────────────────────────── impressão (fila de impressão existente) ───────────────────────────
  let pendente = null;
  function instalarImpressao() {
    const PE = window.PrinterEngine; if (!PE || PE._officePatch) return !!PE; PE._officePatch = true;
    const enf = PE.enfileirar;
    PE.enfileirar = function (id, job) {
      if (pendente && job && !job.docOffice) job = Object.assign({}, job, { docOffice: pendente.env, paginas: pendente.paginas });
      return enf.call(this, id, job);
    };
    const UI = window.PrinterUI;
    if (UI && typeof UI.saidaFolha === 'function' && !UI._officePatch) {
      UI._officePatch = true; const s0 = UI.saidaFolha;
      UI.saidaFolha = function (o, job, n) {
        const antes = new Set(); mapas().forEach((m) => (m.objects || []).forEach((x) => { if (x.tipo === 'folha-papel') antes.add(x); }));
        const r = s0.apply(this, arguments);
        if (job && job.docOffice) {
          const novas = []; mapas().forEach((m) => (m.objects || []).forEach((x) => { if (x.tipo === 'folha-papel' && !antes.has(x)) novas.push(x); }));
          if (novas.length) paginaNaFolha(novas[0], job.docOffice, n || 1).catch((e) => console.warn('[Escritório] folha impressa:', e));
        }
        return r;
      };
    }
    return true;
  }
  /** Desenha a página n (1…) do documento/planilha e grava na folha impressa. */
  async function paginaNaFolha(folha, env, n) {
    let url;
    if (env.modo === 'documento' && env.documento) { const R = await new E().paginaDocumento(env.documento, 1024, n - 1); url = E.codificar(R.canvas); }
    else { const R = await new E().gerar(Object.assign({}, env, { folha: Object.assign({}, env.folha, { formato: 'A4', orientacao: (env.planilha && env.planilha.pagina && env.planilha.pagina.largura > env.planilha.pagina.altura) ? 'paisagem' : 'retrato', encaixe: 'ajustar' }) }), { largura: 0.21, altura: 0.297, resolucao: 1024 }); url = R.dataUrl; }
    gravarObjeto(folha, { conteudo: { dataUrl: url, resolucao: 1024, pagina: n } });
  }
  /** Nº de páginas que o trabalho vai ter. */
  async function paginasDe(env) { if (env.modo === 'documento' && env.documento) return E.contarPaginas(env.documento); return 1; }
  /** Imprime pelo PC simulado (fila do PC: impressora padrão instalada nele). */
  async function imprimirPeloPC(ctx, titulo, x) {
    const P = ctx.P, inst = P.impressorasInstaladas(ctx.PC); if (!inst.length) return { ok: false, motivo: 'Nenhuma impressora instalada (programa Impressoras).' };
    const { env } = envelopeDe(x); const paginas = await paginasDe(env);
    const texto = env.modo === 'planilha' ? new window.SheetCalc({ planilha: env.planilha }).texto() : window.DocWriter.paraTexto(env.documento);
    pendente = { env, paginas }; instalarImpressao();
    try { return P.imprimir(ctx.PC, (inst.find((i) => i.padrao) || inst[0]).id, titulo, texto); } finally { pendente = null; }
  }
  /** Imprime direto numa impressora do mapa (app/scripts): opc.impressora = id; sem id, a primeira impressora do mapa. */
  async function imprimir(x, opc) {
    opc = opc || {}; const PE = window.PrinterEngine, map = mapaAtivo(); if (!PE || !map) return { ok: false, motivo: 'Sem impressoras neste mapa.' };
    const imp = opc.impressora ? (map.objects || []).find((o) => o.id === opc.impressora) : (map.objects || []).find((o) => PE.ehImpressora && PE.ehImpressora(o));
    if (!imp) return { ok: false, motivo: 'Nenhuma impressora no mapa.' };
    const { env } = envelopeDe(x); const paginas = await paginasDe(env);
    const texto = env.modo === 'planilha' ? new window.SheetCalc({ planilha: env.planilha }).texto() : env.modo === 'documento' ? window.DocWriter.paraTexto(env.documento) : '[imagem]';
    pendente = { env, paginas }; instalarImpressao();
    let job; try { job = PE.enfileirar(imp.id, { titulo: opc.titulo || 'Documento', texto, origemNome: opc.origem || 'app' }); } finally { pendente = null; }
    return { ok: !!job, impressora: imp.nome || imp.tipo, jobId: job && job.id, paginas };
  }

  // ─────────────────────────── biblioteca de documentos do mapa ───────────────────────────
  const Biblioteca = {
    lista(map) { map = map || mapaAtivo(); return (map && map.escritorio && map.escritorio.documentos) || []; },
    /** salvar({ id?, nome, tipo:'documento'|'planilha'|'conteudo', dados }) → item (mesmo id = substitui). */
    salvar(item) {
      const map = mapaAtivo(); if (!map) return null; const it = Object.assign({ id: 'doc_' + C.uid(), nome: 'Documento', tipo: 'conteudo' }, item, { alterado: Date.now() });
      mapas().filter((m) => m.id === map.id).forEach((m) => { m.escritorio = m.escritorio || {}; const L = m.escritorio.documentos = m.escritorio.documentos || []; const i = L.findIndex((x) => x.id === it.id); if (i >= 0) L[i] = C.copia(it); else L.push(C.copia(it)); });
      salvarMapa(map); return it;
    },
    abrir(id) { return C.copia(this.lista().find((x) => x.id === id || x.nome === id) || null); },
    excluir(id) { const map = mapaAtivo(); if (!map) return false; let ok = false; mapas().filter((m) => m.id === map.id).forEach((m) => { const L = (m.escritorio && m.escritorio.documentos) || []; const i = L.findIndex((x) => x.id === id); if (i >= 0) { L.splice(i, 1); ok = true; } }); if (ok) salvarMapa(map); return ok; },
  };
  function escolherNaBiblioteca(cb) {
    const L = Biblioteca.lista(); const f = document.createElement('div'); f.className = 'ec-fundo'; f.style.zIndex = '100060';
    f.innerHTML = `<div class="ec-jan" style="width:min(560px,94vw);height:auto;max-height:80vh"><div class="ec-cab"><span class="tt">📂 Documentos deste mapa</span><span class="esp"></span><button class="bt x" data-x>✕</button></div><div style="overflow:auto;padding:8px">${L.length ? L.map((d) => `<div style="display:flex;gap:8px;align-items:center;padding:6px;border-bottom:1px solid #e3e7ee"><span style="flex:1">${d.tipo === 'planilha' ? '📊' : d.tipo === 'documento' ? '📝' : '🪧'} <b>${esc(d.nome)}</b> <span style="color:#6b7484;font-size:11px">${new Date(d.alterado || 0).toLocaleString('pt-BR')}</span></span><button class="bt sec" data-ab="${esc(d.id)}" style="background:#2563eb;color:#fff;border:0;border-radius:5px;padding:4px 10px;cursor:pointer">Abrir</button><button data-ex="${esc(d.id)}" style="border:0;background:#fee2e2;border-radius:5px;padding:4px 8px;cursor:pointer" title="Excluir">🗑</button></div>`).join('') : '<p style="color:#6b7484">Nenhum documento salvo neste mapa ainda.</p>'}</div></div>`;
    document.body.appendChild(f); ['keydown', 'mousedown', 'click', 'wheel'].forEach((e) => f.addEventListener(e, (ev) => ev.stopPropagation()));
    f.querySelector('[data-x]').onclick = () => f.remove();
    f.querySelectorAll('[data-ab]').forEach((b) => { b.onclick = () => { f.remove(); cb(Biblioteca.abrir(b.dataset.ab)); }; });
    f.querySelectorAll('[data-ex]').forEach((b) => { b.onclick = () => { if (Biblioteca.excluir(b.dataset.ex)) { f.remove(); escolherNaBiblioteca(cb); } }; });
  }

  // ─────────────────────────── editor no próprio app ───────────────────────────
  /** Abre o editor de conteúdo: com objeto (mural, placa, quadro, folha) aplica nele; sem objeto, editor solto com biblioteca/PNG/impressão. */
  function abrirEditor(alvo, opc) {
    opc = opc || {}; const obj = resolverObj(alvo); const EC = window.EditorConteudo; if (!EC) return null;
    if (obj) {
      const face = opc.face || 'conteudo'; let dims = null;
      if (window.PlacasConteudo && PlacasConteudo.tipos.indexOf(obj.tipo) >= 0) dims = PlacasConteudo.faceDe(obj, face);
      else if (obj.tipo === 'folha-papel') dims = { largura: 0.21, altura: 0.297 };
      else dims = { largura: C.num(obj.largura, 1), altura: C.num(obj.altura, 1) };
      return EC.abrir({ obj, face, largura: dims.largura, altura: dims.altura, salvar: (c) => gravarObjeto(obj, { [face]: c }) });
    }
    let atual = { id: null, nome: opc.nome || 'Documento' };
    const h = EC.abrir({ titulo: 'Escritório — ' + atual.nome, envelope: opc.envelope || null, largura: C.num(opc.largura, 0.21), altura: C.num(opc.altura, 0.297), acoes: [
      { rotulo: '💾 Salvar', titulo: 'Salvar na biblioteca de documentos deste mapa', fn: (env, gerar, ui) => { const n = window.prompt('Nome do documento:', atual.nome); if (!n) return; atual.nome = n; const it = Biblioteca.salvar({ id: atual.id || undefined, nome: n, tipo: 'conteudo', dados: env }); if (it) { atual.id = it.id; ui.msg('Salvo no mapa: ' + n, true); } else ui.msg('Abra um mapa para salvar.'); } },
      { rotulo: '📂 Abrir', titulo: 'Abrir um documento da biblioteca do mapa', fn: (env, gerar, ui) => escolherNaBiblioteca((d) => { if (!d) return; ui.fechar(); const env2 = d.tipo === 'conteudo' ? d.dados : envelopeDe(d.dados).env; abrirEditor(null, { envelope: env2, nome: d.nome }); }) },
      { rotulo: '⬇ PNG', titulo: 'Baixar a folha gravada (na resolução escolhida) como imagem', fn: async (env, gerar) => { const R = await gerar(env.folha.resolucao); C.baixar((atual.nome || 'documento') + (/webp/.test(R.dataUrl.slice(0, 20)) ? '.webp' : '.png'), R.dataUrl); } },
      { rotulo: '🖨️', titulo: 'Imprimir na primeira impressora do mapa (a folha sai na bandeja com a página formatada)', fn: async (env, gerar, ui) => { const r = await imprimir(env, { titulo: atual.nome }); if (r.ok) ui.msg('Enviado para ' + r.impressora + ' (' + r.paginas + ' página(s)).', true); else ui.msg(r.motivo); } },
    ] });
    return h;
  }

  // ─────────────────────────── programas dos PCs simulados ───────────────────────────
  const CSS_PC = `.ofc-pc-arq{display:flex;gap:6px;align-items:center;padding:4px 8px;border-bottom:1px solid #dde3ec;background:#fff;font-size:12px}.ofc-pc-arq input{flex:1;min-width:80px}.ofc-pc-host{flex:1;min-height:0;position:relative;display:flex;flex-direction:column}.ofc-pc-host>*{flex:1;min-height:0}`;
  function janelaOffice(c, j, extra, ctx, tipo) {
    const { P, PC } = ctx; extra = extra || {};
    let nome = extra.nome || (tipo === 'doc' ? 'Documento.doc' : 'Planilha.planilha'), un = extra.unidade || PC;
    c.style.cssText += ';display:flex;flex-direction:column;padding:0';
    c.innerHTML = `<div class="ofc-pc-arq"><span>📄</span><input type="text" class="nm" title="Nome do arquivo"><select class="un" title="Unidade"></select><span class="msg mut"></span></div><div class="ofc-pc-host"></div>`;
    C.injetarCSS(c, 'office-pc', CSS_PC);
    const q = (s) => c.querySelector(s), host = q('.ofc-pc-host');
    const msg = (t, ok) => { q('.msg').innerHTML = `<span class="${ok ? 'ok' : 'err'}">${esc(t)}</span>`; };
    const unidades = () => { q('.un').innerHTML = P.unidades(PC).map((u) => `<option value="${esc(u.id)}"${u.id === un ? ' selected' : ''}>${esc(u.letra + ' ' + u.rotulo)}</option>`).join(''); };
    q('.nm').value = nome; unidades();
    let ed = null, conhecido = extra.nome != null;   /* [350ª] já tem nome/unidade (aberto ou salvo uma vez): Salvar grava direto */
    const conteudo = () => (tipo === 'doc' ? JSON.stringify(ed.getDocumento()) : /\.csv$/i.test(nome) ? ed.csv() : JSON.stringify(ed.getPlanilha()));
    /* [350ª] "o salvar e o abrir deve aparecer uma janela como no SO e com recurso de árvore de pastas, Área de trabalho, sistemática de extensões
       de arquivo e ícones" — Abrir e Salvar como usam a janela de arquivos (js/os-simulators/app-office-core/arquivos-dialogo-350.js) */
    const EA = window.EscritorioApps350, FILT = tipo === 'doc' ? [{ rotulo: 'Documento (*.doc)', exts: ['doc'] }] : [{ rotulo: 'Planilha (*.planilha)', exts: ['planilha'] }, { rotulo: 'Valores separados por ";" (*.csv)', exts: ['csv'] }];
    const gravarComo = () => EA && EA.salvarNoPC(ctx, FILT, nome, un, (u, n) => { const r = P.salvarArquivo(u, n, (tipo !== 'doc' && /\.csv$/i.test(n)) ? ed.csv() : (tipo === 'doc' ? JSON.stringify(ed.getDocumento()) : JSON.stringify(ed.getPlanilha()))); if (r.ok) { un = u; nome = r.nome; conhecido = true; q('.nm').value = nome; unidades(); msg('Salvo como ' + r.nome + '.', true); } else msg(r.motivo); return r; });
    const acoes = {
      novo: () => { nome = tipo === 'doc' ? 'Documento.doc' : 'Planilha.planilha'; q('.nm').value = nome; if (tipo === 'doc') ed.setDocumento(window.DocWriter.novo()); else ed.setPlanilha({}); },
      abrir: () => (EA && EA.abrirNoPC(ctx, FILT.concat([{ rotulo: 'Todos os documentos', exts: ['doc', 'planilha', 'csv', 'txt'] }]), (u, n) => { conhecido = true; const a = P.arquivos(u).find((x) => x.nome === n); if (!a) return; un = u; nome = n; q('.nm').value = n; unidades(); if (tipo === 'doc') ed.setDocumento(window.DocWriter.deArquivo(a.texto)); else ed.setPlanilha(window.SheetCalc.deArquivo(a.texto, n)); msg('Aberto: ' + n, true); })) || (window.OSArquivos && OSArquivos.escolherArquivo(ctx, (u, n) => { const a = P.arquivos(u).find((x) => x.nome === n); if (!a) return; un = u; nome = n; q('.nm').value = n; unidades(); if (tipo === 'doc') ed.setDocumento(window.DocWriter.deArquivo(a.texto)); else ed.setPlanilha(window.SheetCalc.deArquivo(a.texto, n)); msg('Aberto: ' + n, true); })),
      salvar: () => { if (!conhecido && EA) { gravarComo(); return; } let n = q('.nm').value.trim() || nome; if (!/\.[a-z0-9]+$/i.test(n)) n += tipo === 'doc' ? '.doc' : '.planilha'; nome = n; un = q('.un').value; const r = P.salvarArquivo(un, n, conteudo()); if (r.ok) { nome = r.nome; q('.nm').value = nome; msg('Salvo como ' + r.nome + '.', true); } else msg(r.motivo); },
      imprimir: async () => { const r = await imprimirPeloPC(ctx, nome.replace(/\.[a-z0-9]+$/i, ''), ed); r.ok ? msg('Enviado para ' + r.impressora + '.', true) : msg(r.motivo); },
      extras: [{ rotulo: '💾 Salvar como…', titulo: 'Salvar com outro nome, pasta ou tipo (janela de arquivos)', fn: () => gravarComo() }].concat(tipo === 'doc' ? [] : [{ rotulo: '⬇ CSV', titulo: 'Exportar CSV (separador ";")', fn: () => { un = q('.un').value; const n = (q('.nm').value.trim() || 'Planilha').replace(/\.[a-z0-9]+$/i, '') + '.csv'; const r = P.salvarArquivo(un, n, ed.csv()); r.ok ? msg('Exportado: ' + r.nome, true) : msg(r.motivo); } }]),
    };
    if (tipo === 'doc') { ed = new window.DocWriter({ documento: extra.texto != null ? window.DocWriter.deArquivo(extra.texto) : null, acoes }); }
    else ed = new window.SheetCalc({ planilha: extra.texto != null ? window.SheetCalc.deArquivo(extra.texto, nome) : null, acoes, linhas: 100, colunas: 26 });
    ed.montar(host);
    j.salvarEstado = () => ({ unidade: un, nome: q('.nm').value, texto: conteudo() });
    const f0 = j.fim; j.fim = () => { try { ed.desmontar(); } catch (e) { /* ignora */ } if (f0) f0(); };
    j.office = ed;
    setTimeout(() => { try { ed.focar(); } catch (e) { /* ignora */ } }, 60);
  }
  function registrarPC() {
    if (!window.OSComum || !OSComum.registrarApp) return false;
    OSComum.registrarApp('documentos', { titulo: 'Documento', icone: '📝', w: 920, h: 640, multi: true, render(c, j, extra, ctx) { janelaOffice(c, j, extra, ctx, 'doc'); } });
    OSComum.registrarApp('planilhas', { titulo: 'Planilha', icone: '📊', w: 920, h: 600, multi: true, render(c, j, extra, ctx) { janelaOffice(c, j, extra, ctx, 'planilha'); } });
    return true;
  }
  registrarPC();

  /* [313ª] pedido verbatim: "A app de texto, que acabamos de fazer, deve ficar disponível por meio do botão 'Escritório' na janela
     'Ferramentas'." — o botão 📝 Escritório (Ferramentas do 2D e cabeçalho do 3D) agora pergunta qual programa abrir: o editor de
     documentos/planilhas/placas de sempre ou o 🗒️ Anotador (texto simples, js/os-simulators/os-anotador.js → window.Anotador). */
  function abrirEscritorio() {
    /* [350ª] programas separados (Documento, Planilha, Desenho, Imagem, Anotador) — js/os-simulators/app-office-core/escritorio-apps-350.js */
    if (window.EscritorioApps350 && EscritorioApps350.escolher) { EscritorioApps350.escolher(); return; }
    /* [314ª] versão exportada com só alguns programas de escritório (window.ESCRITORIO_PROGRAMAS): o Anotador só aparece se estiver nela */
    const PR = Array.isArray(window.ESCRITORIO_PROGRAMAS) ? window.ESCRITORIO_PROGRAMAS : null, temAnot = !PR || PR.indexOf('anotador') >= 0, temEd = !PR || PR.some((x) => x !== 'anotador');
    if (!temEd && window.Anotador && window.Anotador.abrir) { window.Anotador.abrir({}); return; }
    if (!temAnot || !window.Anotador || !window.Anotador.abrir) { abrirEditor(null); return; }
    const ja = document.getElementById('escritorioEscolha'); if (ja) { ja.remove(); return; }
    const f = document.createElement('div'); f.id = 'escritorioEscolha'; f.style.cssText = 'position:fixed;inset:0;z-index:100060;background:rgba(10,14,22,.55);display:flex;align-items:center;justify-content:center;font:13px "Segoe UI",system-ui,sans-serif';
    const bt = 'border:1px solid #c9d2df;background:#f7f9fc;border-radius:8px;cursor:pointer;color:#1d2330;font:inherit';
    f.innerHTML = '<div style="width:min(460px,94vw);background:#fff;color:#1d2330;border-radius:12px;box-shadow:0 18px 50px rgba(0,0,0,.45);overflow:hidden"><div style="display:flex;align-items:center;padding:10px 12px;border-bottom:1px solid #e3e7ee;font-weight:600"><span style="flex:1">📝 Escritório</span><button data-x style="' + bt + ';padding:2px 9px">✕</button></div>'
      + '<div style="display:flex;flex-direction:column;gap:8px;padding:12px">'
      + '<button data-p="editor" style="' + bt + ';text-align:left;padding:10px 12px"><b>📝 Documentos, planilhas e placas</b><br><small style="opacity:.75">Editor formatado; grava em textura nos murais, placas e folhas; biblioteca do mapa, PNG e impressão.</small></button>'
      + '<button data-p="anotador" style="' + bt + ';text-align:left;padding:10px 12px"><b>🗒️ ' + ((window.Anotador && Anotador.NOME) || 'Anotador') + '</b><br><small style="opacity:.75">Texto simples, como o bloco de notas: arquivo, editar, localizar/substituir, fonte, zoom e barra de status.</small></button>'
      + '</div></div>';
    document.body.appendChild(f); ['keydown', 'mousedown', 'click', 'wheel'].forEach((e) => f.addEventListener(e, (ev) => ev.stopPropagation()));
    f.addEventListener('mousedown', (e) => { if (e.target === f) f.remove(); });
    f.querySelector('[data-x]').onclick = () => f.remove();
    f.querySelectorAll('[data-p]').forEach((b) => { b.onclick = () => { f.remove(); if (b.dataset.p === 'anotador') window.Anotador.abrir({}); else abrirEditor(null); }; });
  }

  // ─────────────────────────── botões no 2D e no 3D ───────────────────────────
  function instalarBotoes() {
    const MV = window.MapView;
    if (MV && Array.isArray(MV.PTOOLS) && !MV.PTOOLS.some((t) => t.id === 'escritorio')) {
      MV.PTOOLS.push({ id: 'escritorio', icon: '📝', label: 'Escritório', title: 'Escritório: processador de texto, planilha e editor de placas/murais (grava em textura com a resolução escolhida; documentos salvos no mapa)' });
      if (typeof MV._setPTool === 'function' && !MV._officePatch) { MV._officePatch = true; const s0 = MV._setPTool; MV._setPTool = function (tool) { if (tool === 'escritorio') { abrirEscritorio(); return; } return s0.apply(this, arguments); }; }
    }
    const V = window.View3D;
    if (V && !V._officePatch) {
      V._officePatch = true;
      if (Array.isArray(V._FERRAMENTAS_CABECALHO) && !V._FERRAMENTAS_CABECALHO.includes('v3d-escritorio')) V._FERRAMENTAS_CABECALHO = V._FERRAMENTAS_CABECALHO.concat('v3d-escritorio');
      const mount = V.mount;
      V.mount = async function () {
        const r = await mount.apply(this, arguments);
        try { const c = this._container, bar = this._v3dTopbar || c, ref = (bar && (bar.querySelector('#v3d-hud') || bar.querySelector('#v3d-subsolo'))) || document.getElementById('v3d-subsolo'); if (ref && !document.getElementById('v3d-escritorio')) { const b = document.createElement('button'); b.type = 'button'; b.className = 'icon-btn sm v3d-btn-ferr'; b.id = 'v3d-escritorio'; b.title = 'Escritório: processador de texto, planilha e editor de placas/murais'; b.textContent = '📝 Escritório'; ref.insertAdjacentElement('afterend', b); } } catch (e) { /* ignora */ }
        return r;
      };
      document.addEventListener('click', (e) => { const b = e.target && e.target.closest && e.target.closest('#v3d-escritorio'); if (!b) return; e.stopPropagation(); abrirEscritorio(); }, true);
    }
    instalarImpressao();
    return !!(MV && V);
  }
  if (!instalarBotoes()) { const t = setInterval(() => { if (instalarBotoes()) clearInterval(t); }, 300); setTimeout(() => clearInterval(t), 20000); }
  document.addEventListener('DOMContentLoaded', instalarBotoes);

  // ─────────────────────────── API (app.office) ───────────────────────────
  const API = {
    /** Documento novo, sem tela (adicionarParagrafo, adicionarTabela, adicionarForma, texto()…). opc = { documento } */
    novoDocumento(opc) { const d = new window.DocWriter(opc && opc.getDocumento ? { documento: opc.getDocumento() } : (opc && (opc.blocos || opc.tipo)) ? { documento: opc } : opc || {}); d.paraTextura = (res) => paraTextura(d, res); d.imprimir = (o) => imprimir(d, o); return d; },
    /** Planilha nova, sem tela: p.definir('B2', '=SOMA(A1:A3)'); p.celula('B2').valor. */
    novaPlanilha(opc) { const p = new window.SheetCalc(opc && (opc.celulas || opc.tipo) ? { planilha: opc } : opc || {}); p.paraTextura = (res) => paraTextura(p, res); p.imprimir = (o) => imprimir(p, o); return p; },
    /** Placa de sinalização a partir de um modelo ('direcional', 'quadro', 'aviso', 'saida', 'sala', 'branco'). */
    novaPlaca(modelo) { return window.EditorConteudo ? EditorConteudo.novaPlaca(modelo) : null; },
    abrirEditor, imprimir, paraTextura, envelopeDe,
    /** Grava um documento/planilha/placa como textura numa face de objeto (mural, placa suspensa, quadro, folha). */
    async aplicarEm(alvo, x, opc) {
      opc = opc || {}; const obj = resolverObj(alvo); if (!obj) throw new Error('Objeto não encontrado.'); const face = opc.face || 'conteudo';
      let dims = obj.tipo === 'folha-papel' ? { largura: 0.21, altura: 0.297 } : (window.PlacasConteudo && PlacasConteudo.faceDe(obj, face)) || { largura: 1, altura: 1 };
      const { env } = envelopeDe(x, { folha: opc.folha, resolucao: opc.resolucao });
      const R = await new E().gerar(env, { largura: dims.largura, altura: dims.altura, resolucao: env.folha.resolucao });
      const c = { dataUrl: R.dataUrl, resolucao: R.largura, doc: env, px: [R.largura, R.altura] }; gravarObjeto(obj, { [face]: c }); return c;
    },
    biblioteca: Biblioteca,
    DocWriter: window.DocWriter, SheetCalc: window.SheetCalc, OfficeTextureEngine: E, get EditorConteudo() { return window.EditorConteudo; },
    PRESETS: E.PRESETS,
    help() { return 'app.office: novoDocumento(), novaPlanilha(), novaPlaca(modelo), abrirEditor(obj?), imprimir(doc, {impressora, titulo}), paraTextura(doc, resolucao), aplicarEm(obj, doc, {face, resolucao}), biblioteca.{lista, salvar, abrir, excluir}'; },
  };
  function anexar() { const a = window.app || (window.app = {}); a.office = Object.assign(a.office || {}, API); }
  anexar(); window.addEventListener('load', anexar); setTimeout(anexar, 3000);

  window.OfficeSuite = { API, Biblioteca, abrirEditor, abrirEscritorio, imprimir, imprimirPeloPC, paraTextura, gravarObjeto, resolverObj, envelopeDe, paginaNaFolha, registrarPC };
})();
