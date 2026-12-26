/* =====================================================================================================================
 * js/os-simulators/app-office-core/arquivos-dialogo-350.js — [350ª rodada] JANELA "ABRIR / SALVAR COMO" DE SISTEMA OPERACIONAL E O DISCO DO APP
 * (window.DialogoArquivos350, window.ArquivosApp350)
 *
 * Pedido literal: "No 'Escritório', ao clicar no botão 'Abrir', na janela que aparece, o botão 'Excluir' não está funcionando. Nesses apps do
 * sistema simulado de pcs, o salvar e o abrir deve aparecer uma janela como no SO e com recurso de árvore de pastas, Área de trabalho,
 * sistemática de extensões de arquivo e ícones. Todos os arquivos que são salvos no app, deve aparecer ali."
 *
 * Causa do Excluir: a lista do 📂 Abrir era montada UMA vez com os documentos do mapa que o PCSim considerava "ativo" e apagava dos mapas
 * abertos pelo id; com o Ver em 3D e a Planta abertos ao mesmo tempo (duas cópias do mapa com o mesmo id) a lista era refeita a partir da
 * cópia que ainda não tinha sido gravada — o item voltava. E os documentos guardados "neste navegador" (versão só do Escritório, Anotador
 * sem mapa) nem apareciam nessa lista.
 *
 * O que faz:
 *  • ArquivosApp350 — o "disco" do app no mesmo formato dos discos dos PCs simulados (unidades, arquivos com caminho "pasta/nome.ext",
 *    salvarArquivo, apagarArquivo, renomearArquivo, novaPasta). Unidades: 🗺️ Este mapa (biblioteca do Escritório gravada no mapa:
 *    map.escritorio.documentos, agora com a pasta) e 💻 Este navegador (localStorage; inclui os documentos antigos do Escritório sozinho
 *    e do Anotador). Pastas de sempre: Área de trabalho, Documentos, Imagens, Downloads (+ as criadas). Documentos antigos sem pasta ficam
 *    em "Documentos"; o nome ganha a extensão pelo tipo (.doc, .planilha, .desenho, .imagem, .txt).
 *  • DialogoArquivos350.abrir({ modo:'abrir'|'salvar', P, PC, filtros, nome, aoEscolher }) — janela como a do SO: barra de título, ← → ↑,
 *    caminho clicável, busca, Nova pasta / Renomear / Excluir, modos Detalhes e Ícones grandes, árvore de pastas à esquerda (Acesso rápido
 *    com Área de trabalho, Documentos, Imagens, Downloads; cada unidade com as subpastas), arquivos com ícone e tipo pela extensão, nome do
 *    arquivo + tipo (filtro) embaixo; Enter abre/salva, Esc cancela, Del exclui, F2 renomeia, Backspace sobe, duplo clique abre a pasta ou o
 *    arquivo, botão direito abre o menu. A confirmação (excluir / substituir) é uma faixa dentro da janela — sem window.confirm, que o modo
 *    imersivo e o 3D engoliam. Funciona com o disco do app e com os discos dos PCs simulados (window.PCOS).
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (window.DialogoArquivos350) return;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const PASTAS_PADRAO = ['Área de trabalho', 'Documentos', 'Imagens', 'Downloads'];
  const ICONE_PASTA = { 'Área de trabalho': '🖥️', Documentos: '📄', Imagens: '🖼️', Downloads: '⬇️' };
  const EXT = (n) => { const m = String(n).toLowerCase().match(/\.([a-z0-9]{1,9})$/); return m ? m[1] : ''; };
  const TIPOS = {
    doc: ['📝', 'Documento'], docx: ['📝', 'Documento do Word'], odt: ['📝', 'Documento ODF'], planilha: ['📊', 'Planilha'], csv: ['📊', 'Valores separados (CSV)'], xlsx: ['📊', 'Planilha do Excel'],
    desenho: ['✏️', 'Desenho'], pintura: ['🖌️', 'Pintura'], imagem: ['🖼️', 'Imagem do Escritório'], png: ['🖼️', 'Imagem PNG'], jpg: ['🖼️', 'Imagem JPEG'], jpeg: ['🖼️', 'Imagem JPEG'], gif: ['🖼️', 'Imagem GIF'],
    txt: ['🗒️', 'Documento de texto'], md: ['🗒️', 'Markdown'], log: ['🗒️', 'Registro (log)'], json: ['🧾', 'JSON'], html: ['🌐', 'Página da web'], htm: ['🌐', 'Página da web'],
    mp3: ['🎵', 'Áudio MP3'], wav: ['🎵', 'Áudio WAV'], zip: ['🗜️', 'Arquivo compactado'], escritorio: ['🗂️', 'Documento do Escritório'], exe: ['⚙️', 'Aplicativo'], bat: ['⚙️', 'Script em lotes'], sh: ['⚙️', 'Script do shell'],
  };
  const tipoDe = (n) => TIPOS[EXT(n)] || ['📄', EXT(n) ? 'Arquivo ' + EXT(n).toUpperCase() : 'Arquivo'];
  const ICONE = (n) => tipoDe(n)[0];
  const tam = (b) => (b == null ? '' : b < 1024 ? b + ' B' : b < 1048576 ? (b / 1024).toFixed(1).replace('.', ',') + ' KB' : (b / 1048576).toFixed(1).replace('.', ',') + ' MB');
  const dataBR = (t) => { if (!t) return ''; try { const d = new Date(t); return isNaN(d) ? '' : d.toLocaleDateString('pt-BR') + ' ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } };
  const limpar = (c) => String(c || '').replace(/\\/g, '/').split('/').map((x) => x.replace(/[:*?"<>|]/g, '').trim()).filter((x) => x && x !== '.' && x !== '..').join('/');
  const pai = (c) => { const i = c.lastIndexOf('/'); return i < 0 ? '' : c.slice(0, i); };
  const base = (c) => { const i = c.lastIndexOf('/'); return i < 0 ? c : c.slice(i + 1); };

  // ═══════════════════════════════ DISCO DO APP (mapa + navegador) ═══════════════════════════════
  const LS350 = 'escritorioArquivos350', LSP = 'escritorioPastas350', LS314 = 'escritorioDocs314', LS313 = 'anotadorDocs313';
  const lsLer = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
  const lsGravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  const mapas = () => { const out = []; [window.MapView && MapView._map, window.View3D && View3D._map].forEach((m) => { if (m && out.indexOf(m) < 0) out.push(m); }); return out; };
  const mapaAtivo = () => (window.PCSim && PCSim.mapaAtivo ? PCSim.mapaAtivo() : null) || mapas()[0] || null;
  /** cópias abertas do mapa ativo (Planta e Ver em 3D podem ter cada uma a sua, com o mesmo id) */
  const copias = () => { const m = mapaAtivo(); return m ? mapas().filter((x) => x === m || x.id === m.id) : []; };
  function gravarMapa() {
    const m = mapaAtivo(); if (!m) return;
    try { if (window.PCSim && PCSim.salvar) { PCSim.salvar(m); return; } if (window.MapView && MapView._map && MapView._map.id === m.id && MapView._saveMap) MapView._saveMap('escritorio'); else if (window.DB && DB.saveMap) DB.saveMap(m); } catch (e) { console.warn('[Arquivos] salvar mapa:', e); }
  }
  const extDoItem = (it) => {
    if (it.tipo === 'texto') return 'txt'; if (it.tipo === 'documento') return 'doc'; if (it.tipo === 'planilha') return 'planilha';
    const mo = it.dados && it.dados.modo; return mo === 'planilha' ? 'planilha' : mo === 'placa' ? 'desenho' : mo === 'imagem' ? 'imagem' : mo === 'documento' ? 'doc' : 'escritorio';
  };
  const nomeComExt = (it) => (EXT(it.nome) && TIPOS[EXT(it.nome)] ? it.nome : (it.nome || 'Sem nome') + '.' + extDoItem(it));
  const caminhoDe = (it) => limpar((it.pasta != null ? it.pasta : 'Documentos') + '/' + nomeComExt(it));
  const textoDe = (it) => (it.tipo === 'texto' ? String(it.dados == null ? '' : it.dados) : JSON.stringify(it.dados == null ? {} : it.dados));
  /** texto de um arquivo → { tipo, dados } guardados */
  function deTexto(nome, texto) {
    const e = EXT(nome);
    if (/^(doc|planilha|desenho|imagem|escritorio)$/.test(e)) { try { const j = JSON.parse(texto); if (j && j.editor === 'conteudo') return { tipo: 'conteudo', dados: j }; if (j && Array.isArray(j.blocos)) return { tipo: 'documento', dados: j }; if (j && (j.celulas || j.tipo === 'planilha')) return { tipo: 'planilha', dados: j }; if (j && j.tipo === 'placa') return { tipo: 'conteudo', dados: { editor: 'conteudo', modo: 'placa', placa: j } }; } catch (er) { /* texto puro */ } }
    return { tipo: 'texto', dados: String(texto == null ? '' : texto) };
  }
  /** registros de uma unidade: [{ caminho, it, origem }] */
  function registros(u) {
    if (u === 'mapa') { const m = copias()[0]; return ((m && m.escritorio && m.escritorio.documentos) || []).map((it) => ({ caminho: caminhoDe(it), it, origem: 'mapa' })); }
    if (u === 'nav') {
      const out = lsLer(LS350, []).map((it) => ({ caminho: caminhoDe(it), it, origem: '350' }));
      lsLer(LS314, []).forEach((d) => { if (d && d.env) out.push({ caminho: caminhoDe({ nome: d.nome, pasta: 'Documentos', tipo: 'conteudo', dados: d.env }), it: { id: d.id, nome: d.nome, tipo: 'conteudo', dados: d.env, alterado: d.em }, origem: '314' }); });
      lsLer(LS313, []).forEach((d) => { if (d && d.nome) out.push({ caminho: caminhoDe({ nome: d.nome, pasta: 'Documentos', tipo: 'texto' }), it: { nome: d.nome, tipo: 'texto', dados: d.texto }, origem: '313' }); });
      return out;
    }
    return [];
  }
  function pastasDe(u) {
    const L = u === 'mapa' ? (((copias()[0] || {}).escritorio || {}).pastas350 || []) : u === 'nav' ? lsLer(LSP, []) : [];
    return PASTAS_PADRAO.concat(L.filter((p) => PASTAS_PADRAO.indexOf(p) < 0));
  }
  function gravarPastas(u, L) {
    L = L.filter((p, i) => p && L.indexOf(p) === i && PASTAS_PADRAO.indexOf(p) < 0);
    if (u === 'mapa') { copias().forEach((m) => { m.escritorio = m.escritorio || {}; m.escritorio.pastas350 = L.slice(); }); gravarMapa(); } else lsGravar(LSP, L);
  }
  function tirarLegado(r) {
    if (r.origem === '314') lsGravar(LS314, lsLer(LS314, []).filter((d) => !(d && (d.id === r.it.id || (!r.it.id && d.nome === r.it.nome)))));
    else if (r.origem === '313') lsGravar(LS313, lsLer(LS313, []).filter((d) => !(d && d.nome === r.it.nome)));
  }
  function gravarItem(u, it) {
    it.alterado = Date.now();
    if (u === 'mapa') {
      const B = window.OfficeSuite && OfficeSuite.Biblioteca; if (B && B.salvar) { const r = B.salvar(it); return !!r; }
      copias().forEach((m) => { m.escritorio = m.escritorio || {}; const L = m.escritorio.documentos = m.escritorio.documentos || []; const i = L.findIndex((x) => x.id === it.id); if (i >= 0) L[i] = JSON.parse(JSON.stringify(it)); else L.push(JSON.parse(JSON.stringify(it))); });
      gravarMapa(); return true;
    }
    const L = lsLer(LS350, []), i = L.findIndex((x) => x.id === it.id); if (i >= 0) L[i] = it; else L.push(it); return lsGravar(LS350, L);
  }
  function apagarItem(u, r) {
    if (u === 'mapa') { let ok = false; copias().forEach((m) => { const L = (m.escritorio && m.escritorio.documentos) || []; for (let i = L.length - 1; i >= 0; i--) if (L[i] === r.it || (r.it.id && L[i].id === r.it.id)) { L.splice(i, 1); ok = true; } }); if (ok) gravarMapa(); return ok; }
    if (r.origem === '350') { const L = lsLer(LS350, []); const n = L.length; const L2 = L.filter((x) => x.id !== r.it.id); lsGravar(LS350, L2); return L2.length < n; }
    tirarLegado(r); return true;
  }
  const uid = () => 'arq_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const ArquivosApp350 = {
    PASTAS_PADRAO, EXT, ICONE, tipoDe, deTexto, nomeComExt, caminhoDe,
    temMapa: () => !!mapaAtivo(),
    unidades() { const L = []; if (mapaAtivo()) L.push({ id: 'mapa', letra: '🗺️', rotulo: 'Este mapa', tipo: 'disco' }); L.push({ id: 'nav', letra: '💻', rotulo: 'Este navegador', tipo: 'disco' }); return L; },
    arquivos(u) {
      const out = registros(u).map((r) => { const o = { nome: r.caminho, alterado: r.it.alterado || null }; Object.defineProperty(o, 'texto', { get: () => textoDe(r.it), enumerable: true }); Object.defineProperty(o, 'tam', { get: () => textoDe(r.it).length, enumerable: true }); o.item = r.it; return o; });
      pastasDe(u).forEach((p) => out.push({ nome: p + '/.pasta', texto: '', tam: 0 }));
      return out;
    },
    /** o item guardado (tipo + dados) de um caminho — o Escritório abre o envelope direto, sem passar por texto */
    item(u, caminho) { caminho = limpar(caminho); const r = registros(u).find((x) => x.caminho === caminho); return r ? r.it : null; },
    salvarArquivo(u, caminho, texto, extra) {
      caminho = limpar(caminho); if (!caminho) return { ok: false, motivo: 'Nome inválido.' };
      if (/\/\.pasta$/.test(caminho)) return this.novaPasta(u, pai(caminho));
      const pasta = pai(caminho) || 'Documentos', nome = base(caminho), d = (extra && extra.tipo) ? extra : deTexto(nome, texto);
      const ja = registros(u).find((x) => x.caminho === caminho);
      const it = Object.assign({}, ja ? ja.it : {}, { id: (ja && ja.it.id && ja.origem !== '314') ? ja.it.id : uid(), nome, pasta, tipo: d.tipo, dados: d.dados });
      if (ja && ja.origem !== 'mapa' && ja.origem !== '350') tirarLegado(ja);
      if (pastasDe(u).indexOf(pasta) < 0) this.novaPasta(u, pasta);
      return gravarItem(u, it) ? { ok: true, nome: caminho } : { ok: false, motivo: u === 'nav' ? 'Sem espaço neste navegador.' : 'Abra um mapa para salvar nele.' };
    },
    apagarArquivo(u, caminho) {
      caminho = limpar(caminho); let n = 0; const pre = caminho + '/';
      registros(u).filter((r) => r.caminho === caminho || r.caminho.indexOf(pre) === 0).forEach((r) => { if (apagarItem(u, r)) n++; });
      const P = pastasDe(u).filter((p) => PASTAS_PADRAO.indexOf(p) < 0); const P2 = P.filter((p) => p !== caminho && p.indexOf(pre) !== 0); if (P2.length !== P.length) { gravarPastas(u, P2); n++; }
      return n > 0;
    },
    renomearArquivo(u, de, para) {
      de = limpar(de); para = limpar(para); if (!para) return { ok: false, motivo: 'Nome inválido.' }; if (PASTAS_PADRAO.indexOf(de) >= 0) return { ok: false, motivo: 'Esta pasta do sistema não pode ser renomeada.' };
      const pre = de + '/', R = registros(u); if (R.some((r) => r.caminho === para)) return { ok: false, motivo: 'Já existe um arquivo com esse nome.' };
      R.filter((r) => r.caminho === de || r.caminho.indexOf(pre) === 0).forEach((r) => { const novo = para + r.caminho.slice(de.length); apagarItem(u, r); const it = Object.assign({}, r.it, { id: r.origem === '314' || !r.it.id ? uid() : r.it.id, pasta: pai(novo) || 'Documentos', nome: base(novo) }); gravarItem(u, it); });
      const P = pastasDe(u).filter((p) => PASTAS_PADRAO.indexOf(p) < 0); if (P.some((p) => p === de || p.indexOf(pre) === 0)) gravarPastas(u, P.map((p) => (p === de ? para : p.indexOf(pre) === 0 ? para + p.slice(de.length) : p)));
      return { ok: true, nome: para };
    },
    novaPasta(u, caminho) {
      caminho = limpar(caminho); if (!caminho) return { ok: false, motivo: 'Nome inválido.' }; const P = pastasDe(u).filter((p) => PASTAS_PADRAO.indexOf(p) < 0);
      const partes = caminho.split('/'); for (let i = 1; i <= partes.length; i++) { const c = partes.slice(0, i).join('/'); if (P.indexOf(c) < 0 && PASTAS_PADRAO.indexOf(c) < 0) P.push(c); }
      gravarPastas(u, P); return { ok: true, nome: caminho };
    },
    impressorasInstaladas: () => [], imprimir: () => ({ ok: false, motivo: 'Use o 🖨️ do programa.' }),
  };

  // ═══════════════════════════════ A JANELA ═══════════════════════════════
  const CSS = `
.dlg350-fundo{position:fixed;inset:0;z-index:100200;background:rgba(10,14,22,.42);display:flex;align-items:center;justify-content:center;font:13px "Segoe UI",system-ui,sans-serif;color:#1d2330}
.dlg350{width:min(940px,96vw);height:min(620px,92vh);background:#fff;border:1px solid #9aa3b0;border-radius:10px;box-shadow:0 22px 60px rgba(0,0,0,.45);display:flex;flex-direction:column;overflow:hidden}
.dlg350 *{box-sizing:border-box}.dlg350 button{font:inherit;color:inherit;cursor:pointer}
.dlg350-tit{display:flex;align-items:center;gap:8px;padding:7px 10px;background:#eef2f7;border-bottom:1px solid #dde3ec;user-select:none;cursor:move}.dlg350-tit .tt{flex:1;font-weight:600}
.dlg350-tit .x{border:0;background:transparent;padding:2px 10px;border-radius:4px;font-size:15px}.dlg350-tit .x:hover{background:#c42b1c;color:#fff}
.dlg350-nav{display:flex;gap:4px;align-items:center;padding:6px 8px;border-bottom:1px solid #e3e7ee}
.dlg350-nav .bn{border:0;background:transparent;width:30px;height:28px;border-radius:5px;font-size:15px}.dlg350-nav .bn:hover:not(:disabled){background:#e8eefb}.dlg350-nav .bn:disabled{opacity:.35;cursor:default}
.dlg350-cam{flex:1;display:flex;align-items:center;gap:2px;min-width:0;height:30px;border:1px solid #cfd6e0;border-radius:5px;padding:0 6px;overflow:hidden;white-space:nowrap}
.dlg350-cam span.c{padding:2px 5px;border-radius:4px;cursor:pointer}.dlg350-cam span.c:hover{background:#e8eefb}.dlg350-cam .sep{color:#8a93a3}
.dlg350-busca{width:190px;height:30px;border:1px solid #cfd6e0;border-radius:5px;padding:0 8px;font:inherit}
.dlg350-cmd{display:flex;gap:4px;align-items:center;padding:4px 8px;border-bottom:1px solid #e3e7ee;flex-wrap:wrap}
.dlg350-cmd button{border:0;background:transparent;padding:4px 9px;border-radius:5px}.dlg350-cmd button:hover:not(:disabled){background:#e8eefb}.dlg350-cmd button:disabled{opacity:.4;cursor:default}.dlg350-cmd .esp{flex:1}.dlg350-cmd button.on{background:#dbe6f8}
.dlg350-corpo{flex:1;display:flex;min-height:0}
.dlg350-arv{width:220px;flex:none;border-right:1px solid #e3e7ee;overflow:auto;padding:6px 4px;background:#fbfcfe}
.dlg350-arv .n{display:flex;align-items:center;gap:4px;padding:3px 6px;border-radius:5px;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.dlg350-arv .n:hover{background:#e8eefb}.dlg350-arv .n.sel{background:#cfe0fb}
.dlg350-arv .tg{width:14px;flex:none;color:#6b7484;font-size:10px;text-align:center}.dlg350-arv .h{font-size:11px;color:#6b7484;padding:8px 6px 2px;text-transform:uppercase;letter-spacing:.04em}
.dlg350-lista{flex:1;min-width:0;overflow:auto;position:relative}
.dlg350-lista table{width:100%;border-collapse:collapse}.dlg350-lista th{position:sticky;top:0;background:#fff;text-align:left;font-weight:500;color:#5b6474;font-size:12px;padding:5px 8px;border-bottom:1px solid #e3e7ee;cursor:pointer;user-select:none}
.dlg350-lista td{padding:4px 8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:360px}.dlg350-lista tr.it{cursor:default}.dlg350-lista tr.it:hover td{background:#f1f5fd}.dlg350-lista tr.it.sel td{background:#cfe0fb}
.dlg350-lista td.n{display:flex;gap:6px;align-items:center}.dlg350-lista td.m{color:#6b7484;font-size:12px}
.dlg350-grade{display:flex;flex-wrap:wrap;gap:6px;padding:10px;align-content:flex-start}.dlg350-grade .it{width:104px;padding:8px 4px;border-radius:6px;text-align:center;cursor:default;border:1px solid transparent}.dlg350-grade .it:hover{background:#f1f5fd}.dlg350-grade .it.sel{background:#cfe0fb;border-color:#9dbbe9}
.dlg350-grade .ic{font-size:38px;line-height:1.1}.dlg350-grade .nm{font-size:12px;word-break:break-word;max-height:3.6em;overflow:hidden}
.dlg350-vazio{padding:30px;text-align:center;color:#6b7484}
.dlg350-faixa{display:none;align-items:center;gap:8px;padding:7px 10px;background:#fff7e0;border-top:1px solid #f0d89a}.dlg350-faixa.on{display:flex}.dlg350-faixa .t{flex:1}.dlg350-faixa button{border:1px solid #c9d2df;background:#fff;border-radius:5px;padding:4px 12px}.dlg350-faixa button.p{background:#c42b1c;color:#fff;border-color:#c42b1c}.dlg350-faixa.err{background:#fde8e8;border-color:#f1b5b5}
.dlg350-pe{display:grid;grid-template-columns:auto 1fr 230px;gap:6px 8px;align-items:center;padding:10px 12px;border-top:1px solid #e3e7ee;background:#f7f9fc}
.dlg350-pe input,.dlg350-pe select{height:30px;border:1px solid #cfd6e0;border-radius:5px;padding:0 8px;font:inherit;background:#fff;color:#1d2330;width:100%;max-width:none;margin:0}
.dlg350-pe .bts{grid-column:1/-1;display:flex;gap:8px;justify-content:flex-end}.dlg350-pe .bts button{min-width:96px;height:32px;border-radius:5px;border:1px solid #c9d2df;background:#fff}.dlg350-pe .bts button.p{background:#2563eb;color:#fff;border-color:#2563eb}.dlg350-pe .bts .esq{margin-right:auto}
.dlg350-menu{position:fixed;z-index:100210;background:#fff;border:1px solid #d5dbe5;border-radius:8px;box-shadow:0 10px 28px rgba(0,0,0,.22);padding:4px;min-width:180px}.dlg350-menu div{padding:6px 12px;border-radius:5px;cursor:pointer}.dlg350-menu div:hover{background:#e8eefb}.dlg350-menu hr{border:0;border-top:1px solid #e3e7ee;margin:4px 0}
.dlg350-ren{width:100%;height:24px;border:1px solid #2563eb;border-radius:3px;padding:0 4px;font:inherit}
@media (max-width:640px){.dlg350-arv{width:130px}.dlg350-busca{width:110px}.dlg350-pe{grid-template-columns:auto 1fr}.dlg350-pe select{grid-column:1/-1}}
`;
  function css() { if (document.getElementById('dlg350-css')) return; const s = document.createElement('style'); s.id = 'dlg350-css'; s.textContent = CSS; document.head.appendChild(s); }

  /** opc: { modo:'abrir'|'salvar', titulo, P, PC, unidade, pasta, nome, filtros:[{ rotulo, exts:['doc'] }], aoEscolher({ unidade, caminho, nome, arquivo }) → true/false (false mantém aberta),
   *        externo: fn() (botão "Do computador…"), aoCancelar } */
  function abrir(opc) {
    opc = opc || {}; css();
    const P = opc.P || ArquivosApp350, PC = opc.PC, salvar = opc.modo === 'salvar', ehApp = P === ArquivosApp350 || !!P._app350;
    const filtros = (opc.filtros && opc.filtros.length ? opc.filtros : []).concat([{ rotulo: 'Todos os arquivos (*.*)', exts: [] }]);
    const st = { un: null, pasta: '', sel: new Set(), hist: [], fut: [], vista: lsLer('dlg350_vista', 'detalhes'), filtro: 0, busca: '', abertas: new Set(), ord: { k: 'nome', d: 1 } };
    const unidades = () => P.unidades(PC) || [];
    const u0 = unidades(); st.un = (opc.unidade && u0.some((u) => u.id === opc.unidade)) ? opc.unidade : (u0[0] && u0[0].id);
    st.pasta = opc.pasta != null ? limpar(opc.pasta) : (ehApp ? 'Documentos' : '');
    const f = document.createElement('div'); f.className = 'dlg350-fundo';
    f.innerHTML = `<div class="dlg350" role="dialog" aria-label="${esc(opc.titulo || (salvar ? 'Salvar como' : 'Abrir'))}">
      <div class="dlg350-tit"><span>${salvar ? '💾' : '📂'}</span><span class="tt">${esc(opc.titulo || (salvar ? 'Salvar como' : 'Abrir'))}</span><button class="x" data-a="cancelar" title="Fechar (Esc)">✕</button></div>
      <div class="dlg350-nav"><button class="bn" data-a="voltar" title="Voltar (Alt+←)">←</button><button class="bn" data-a="avancar" title="Avançar (Alt+→)">→</button><button class="bn" data-a="subir" title="Pasta acima (Backspace)">↑</button><button class="bn" data-a="atualizar" title="Atualizar (F5)">⟳</button><div class="dlg350-cam"></div><input class="dlg350-busca" type="search" placeholder="🔍 Pesquisar nesta pasta"></div>
      <div class="dlg350-cmd"><button data-a="novaPasta" title="Criar uma pasta aqui">📁 Nova pasta</button><button data-a="renomear" title="Renomear o selecionado (F2)">✏️ Renomear</button><button data-a="excluir" title="Excluir o selecionado (Del)">🗑️ Excluir</button><span class="esp"></span><button data-a="vDet" title="Detalhes">☰ Detalhes</button><button data-a="vIco" title="Ícones grandes">▦ Ícones</button></div>
      <div class="dlg350-corpo"><div class="dlg350-arv"></div><div class="dlg350-lista" tabindex="0"></div></div>
      <div class="dlg350-faixa"><span class="t"></span><span class="b"></span></div>
      <div class="dlg350-pe"><label for="dlg350-nome">Nome do arquivo:</label><input id="dlg350-nome" class="nm" type="text" autocomplete="off" spellcheck="false"><select class="ft" title="Tipo de arquivo">${filtros.map((x, i) => `<option value="${i}">${esc(x.rotulo)}</option>`).join('')}</select>
        <div class="bts">${opc.externo ? `<button class="esq" data-a="externo" title="Escolher um arquivo deste computador (fora do sistema simulado)">💽 Do computador…</button>` : ''}<button class="p" data-a="ok">${salvar ? 'Salvar' : 'Abrir'}</button><button data-a="cancelar">Cancelar</button></div></div></div>`;
    (opc.raiz || document.body).appendChild(f);
    ['keydown', 'keyup', 'keypress', 'wheel', 'pointerdown', 'mousedown', 'click', 'dblclick', 'contextmenu'].forEach((ev) => f.addEventListener(ev, (e) => e.stopPropagation()));
    const q = (s) => f.querySelector(s), lista = q('.dlg350-lista'), arv = q('.dlg350-arv'), nm = q('.nm'), ft = q('.ft'), faixa = q('.dlg350-faixa');
    if (opc.nome) nm.value = opc.nome;
    if (opc.filtro != null) st.filtro = opc.filtro; ft.value = String(st.filtro);
    if (window.JanelaArrastavel && JanelaArrastavel.ligar) try { JanelaArrastavel.ligar(q('.dlg350'), q('.dlg350-tit')); } catch (e) { /* ignora */ }

    /* ───── dados ───── */
    let cache = null; const ler = () => { if (cache && cache.un === st.un) return cache.L; const L = (P.arquivos(st.un) || []).filter((a) => !/^\.(Lixeira365|Versoes365)\//.test(a.nome)).map((a) => Object.assign({}, a, { nome: limpar(a.nome) }));   /* [365ª] lixeira e versões anteriores ficam ocultas */ cache = { un: st.un, L }; return L; };
    const invalidar = () => { cache = null; };
    function pastasTodas() { const S = new Set(); ler().forEach((a) => { const pts = a.nome.split('/'); const lim = /\/\.pasta$/.test(a.nome) ? pts.length - 1 : pts.length - 1; for (let i = 1; i <= lim; i++) S.add(pts.slice(0, i).join('/')); }); return [...S].sort((a, b) => a.localeCompare(b, 'pt-BR')); }
    function itensDaPasta() {
      const pre = st.pasta ? st.pasta + '/' : '', vistos = new Set(), out = []; const fl = filtros[st.filtro] || { exts: [] }, b = st.busca.trim().toLowerCase();
      ler().forEach((a) => {
        if (pre && a.nome.indexOf(pre) !== 0) return; const resto = a.nome.slice(pre.length); if (!resto) return; const i = resto.indexOf('/');
        if (i >= 0) { const p = resto.slice(0, i); if (!vistos.has(p)) { vistos.add(p); out.push({ pasta: true, nome: p, caminho: pre + p }); } return; }
        if (resto === '.pasta') return; if (fl.exts.length && fl.exts.indexOf(EXT(resto)) < 0) return;
        out.push({ pasta: false, nome: resto, caminho: a.nome, a });
      });
      const L = b ? out.filter((x) => x.nome.toLowerCase().indexOf(b) >= 0) : out, k = st.ord.k, d = st.ord.d;
      return L.sort((x, y) => (x.pasta !== y.pasta ? (x.pasta ? -1 : 1) : k === 'data' ? d * ((+new Date(x.a && x.a.alterado || 0)) - (+new Date(y.a && y.a.alterado || 0))) : k === 'tipo' ? d * tipoDe(x.nome)[1].localeCompare(tipoDe(y.nome)[1], 'pt-BR') || x.nome.localeCompare(y.nome, 'pt-BR') : k === 'tam' ? d * (((x.a && x.a.tam) || 0) - ((y.a && y.a.tam) || 0)) : d * x.nome.localeCompare(y.nome, 'pt-BR', { numeric: true })));
    }
    /* ───── desenho ───── */
    const rotUn = (id) => { const u = unidades().find((x) => x.id === id); return u ? (u.letra + ' ' + u.rotulo) : id; };
    function caminhoHtml() {
      const partes = st.pasta ? st.pasta.split('/') : []; let acc = '';
      return `<span class="c" data-ir="">${esc(rotUn(st.un))}</span>` + partes.map((p) => { acc = acc ? acc + '/' + p : p; return `<span class="sep">›</span><span class="c" data-ir="${esc(acc)}">${esc((ICONE_PASTA[acc] ? ICONE_PASTA[acc] + ' ' : '') + p)}</span>`; }).join('');
    }
    function arvoreHtml() {
      let h = ''; const U = unidades(), un0 = U[0] && U[0].id;
      if (ehApp && un0) { h += '<div class="h">Acesso rápido</div>' + PASTAS_PADRAO.map((p) => `<div class="n${st.un === un0 && st.pasta === p ? ' sel' : ''}" data-un="${esc(un0)}" data-p="${esc(p)}"><span class="tg"></span>${ICONE_PASTA[p]} ${esc(p)}</div>`).join(''); }
      h += '<div class="h">' + (ehApp ? 'Locais' : 'Este computador') + '</div>';
      U.forEach((u) => {
        const ab = st.abertas.has(u.id) || u.id === st.un; h += `<div class="n${st.un === u.id && !st.pasta ? ' sel' : ''}" data-un="${esc(u.id)}" data-p=""><span class="tg" data-tg="${esc(u.id)}">${ab ? '▾' : '▸'}</span>${esc(u.letra)} ${esc(u.rotulo)}</div>`;
        if (!ab) return; const salva = st.un; st.un = u.id; invalidar(); const pts = pastasTodas(); st.un = salva; invalidar();
        const vis = (p) => { const pp = pai(p); return !pp || ((st.abertas.has(u.id + '|' + pp) || (st.un === u.id && (st.pasta === pp || st.pasta.indexOf(pp + '/') === 0))) && vis(pp)); };
        pts.forEach((p) => { if (!vis(p)) return; const n = p.split('/').length, temFilho = pts.some((x) => x.indexOf(p + '/') === 0), k = u.id + '|' + p, abP = st.abertas.has(k) || (st.un === u.id && st.pasta.indexOf(p + '/') === 0);
          h += `<div class="n${st.un === u.id && st.pasta === p ? ' sel' : ''}" data-un="${esc(u.id)}" data-p="${esc(p)}" style="padding-left:${6 + n * 14}px"><span class="tg" data-tg="${esc(k)}">${temFilho ? (abP ? '▾' : '▸') : ''}</span>${ICONE_PASTA[p] || '📁'} ${esc(base(p))}</div>`; });
      });
      return h;
    }
    function desenhar() {
      q('.dlg350-cam').innerHTML = caminhoHtml(); arv.innerHTML = arvoreHtml();
      q('[data-a="voltar"]').disabled = !st.hist.length; q('[data-a="avancar"]').disabled = !st.fut.length; q('[data-a="subir"]').disabled = !st.pasta;
      q('[data-a="vDet"]').classList.toggle('on', st.vista === 'detalhes'); q('[data-a="vIco"]').classList.toggle('on', st.vista !== 'detalhes');
      const L = itensDaPasta(); st.L = L; [...st.sel].forEach((c) => { if (!L.some((x) => x.caminho === c)) st.sel.delete(c); });
      if (!L.length) lista.innerHTML = `<div class="dlg350-vazio">${st.busca ? 'Nada encontrado com “' + esc(st.busca) + '”.' : 'Esta pasta está vazia.'}</div>`;
      else if (st.vista === 'detalhes') {
        const th = (k, r) => `<th data-ord="${k}">${r}${st.ord.k === k ? (st.ord.d > 0 ? ' ▴' : ' ▾') : ''}</th>`;
        lista.innerHTML = `<table><tr>${th('nome', 'Nome')}${th('data', 'Data de modificação')}${th('tipo', 'Tipo')}${th('tam', 'Tamanho')}</tr>${L.map((x, i) => `<tr class="it${st.sel.has(x.caminho) ? ' sel' : ''}" data-i="${i}"><td class="n"><span>${x.pasta ? (ICONE_PASTA[x.caminho] || '📁') : ICONE(x.nome)}</span><span class="nmx">${esc(x.nome)}</span></td><td class="m">${x.pasta ? '' : esc(dataBR(x.a.alterado))}</td><td class="m">${x.pasta ? 'Pasta de arquivos' : esc(tipoDe(x.nome)[1])}</td><td class="m">${x.pasta ? '' : esc(tam(x.a.tam))}</td></tr>`).join('')}</table>`;
      } else lista.innerHTML = `<div class="dlg350-grade">${L.map((x, i) => `<div class="it${st.sel.has(x.caminho) ? ' sel' : ''}" data-i="${i}" title="${esc(x.nome + (x.pasta ? '' : ' — ' + tipoDe(x.nome)[1]))}"><div class="ic">${x.pasta ? (ICONE_PASTA[x.caminho] || '📁') : ICONE(x.nome)}</div><div class="nm nmx">${esc(x.nome)}</div></div>`).join('')}</div>`;
      const um = st.sel.size === 1 ? L.find((x) => st.sel.has(x.caminho)) : null;
      q('[data-a="renomear"]').disabled = !um; q('[data-a="excluir"]').disabled = !st.sel.size;
    }
    /* ───── navegação ───── */
    function ir(un, pasta, semHist) { if (!semHist) { st.hist.push({ un: st.un, pasta: st.pasta }); st.fut.length = 0; } if (un !== st.un) invalidar(); st.un = un; st.pasta = pasta || ''; st.sel.clear(); st.busca = ''; q('.dlg350-busca').value = ''; fechaFaixa(); desenhar(); }
    function aviso(t, erro) { faixa.className = 'dlg350-faixa on' + (erro ? ' err' : ''); faixa.querySelector('.t').textContent = t; faixa.querySelector('.b').innerHTML = '<button data-f="ok">OK</button>'; faixa.querySelector('[data-f="ok"]').onclick = fechaFaixa; }
    function perguntar(t, rotulo, fn) { faixa.className = 'dlg350-faixa on'; faixa.querySelector('.t').textContent = t; faixa.querySelector('.b').innerHTML = `<button class="p" data-f="sim">${esc(rotulo)}</button> <button data-f="nao">Cancelar</button>`; faixa.querySelector('[data-f="sim"]').onclick = () => { fechaFaixa(); fn(); }; faixa.querySelector('[data-f="nao"]').onclick = () => { fechaFaixa(); lista.focus(); }; faixa.querySelector('[data-f="sim"]').focus(); }
    function fechaFaixa() { faixa.className = 'dlg350-faixa'; }
    /* ───── ações ───── */
    function excluir() {
      const L = (st.L || []).filter((x) => st.sel.has(x.caminho)); if (!L.length) return;
      perguntar(L.length === 1 ? `Excluir ${L[0].pasta ? 'a pasta' : 'o arquivo'} “${L[0].nome}”${L[0].pasta ? ' e tudo o que está dentro dela' : ''}? Não dá para desfazer.` : `Excluir os ${L.length} itens selecionados? Não dá para desfazer.`, '🗑️ Excluir', () => {
        let falhou = 0; L.forEach((x) => { if (x.pasta && ehApp && PASTAS_PADRAO.indexOf(x.caminho) >= 0) { falhou++; return; } try { const r = P.apagarArquivo(st.un, x.caminho); if (r === false) falhou++; } catch (e) { falhou++; } });
        invalidar(); st.sel.clear(); desenhar(); if (falhou) aviso(falhou === 1 ? 'Um item não pôde ser excluído (pasta do sistema ou unidade somente leitura).' : falhou + ' itens não puderam ser excluídos.', true);
      });
    }
    function renomear() {
      const x = (st.L || []).find((y) => st.sel.has(y.caminho)); if (!x) return; const i = st.L.indexOf(x), cel = lista.querySelector(`[data-i="${i}"] .nmx`); if (!cel) return;
      if (!P.renomearArquivo) { aviso('Esta unidade não permite renomear.', true); return; }
      const inp = document.createElement('input'); inp.className = 'dlg350-ren'; inp.value = x.nome; cel.replaceWith(inp); inp.focus(); const ponto = x.pasta ? -1 : x.nome.lastIndexOf('.'); inp.setSelectionRange(0, ponto > 0 ? ponto : x.nome.length);
      let feito = false; const fim = (ok) => { if (feito) return; feito = true; const v = limpar(inp.value); if (ok && v && v !== x.nome) { const r = P.renomearArquivo(st.un, x.caminho, (st.pasta ? st.pasta + '/' : '') + v); if (r && r.ok === false) aviso(r.motivo || 'Não foi possível renomear.', true); else { invalidar(); st.sel = new Set([(st.pasta ? st.pasta + '/' : '') + v]); } } desenhar(); lista.focus(); };
      inp.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); fim(true); } else if (e.key === 'Escape') { e.preventDefault(); fim(false); } });
      inp.addEventListener('blur', () => fim(true));
    }
    function novaPasta() {
      const pre = st.pasta ? st.pasta + '/' : ''; let n = 'Nova pasta', k = 2; const L = ler().map((a) => a.nome); while (L.some((a) => a === pre + n || a.indexOf(pre + n + '/') === 0)) n = 'Nova pasta (' + (k++) + ')';
      const r = P.novaPasta ? P.novaPasta(st.un, pre + n) : P.salvarArquivo(st.un, pre + n + '/.pasta', ''); if (r && r.ok === false) { aviso(r.motivo || 'Não foi possível criar a pasta.', true); return; }
      invalidar(); st.sel = new Set([pre + n]); desenhar(); renomear();
    }
    function abrirItem(x) {
      if (!x) return; if (x.pasta) { ir(st.un, x.caminho); return; }
      if (!salvar) concluir(x.caminho); else { nm.value = x.nome; ok(); }
    }
    function concluir(caminho) {
      const a = ler().find((y) => y.nome === caminho) || null;
      let r = true; try { r = opc.aoEscolher ? opc.aoEscolher({ unidade: st.un, caminho, nome: base(caminho), pasta: pai(caminho), arquivo: a, P, PC }) : true; } catch (e) { aviso('Erro: ' + (e.message || e), true); return; }
      if (r === false) return; if (r && typeof r === 'object' && r.ok === false) { aviso(r.motivo || 'Não foi possível concluir.', true); return; }
      fechar(true);
    }
    function ok() {
      const fl = filtros[st.filtro] || { exts: [] };
      if (!salvar) { const x = (st.L || []).find((y) => st.sel.has(y.caminho)); const v = limpar(nm.value); if (x && (!v || v === x.nome)) { abrirItem(x); return; } if (v) { const c = (st.pasta ? st.pasta + '/' : '') + v; const a = ler().find((y) => y.nome === c || y.nome === limpar(v)); if (a) { concluir(a.nome); return; } const p = pastasTodas().find((y) => y === c || y === limpar(v)); if (p) { ir(st.un, p); return; } aviso('Arquivo não encontrado: ' + v, true); } return; }
      let v = limpar(nm.value); if (!v) { aviso('Digite um nome para o arquivo.', true); nm.focus(); return; }
      if (fl.exts.length && fl.exts.indexOf(EXT(v)) < 0) v += '.' + fl.exts[0];
      const c = v.indexOf('/') >= 0 ? v : (st.pasta ? st.pasta + '/' : '') + v;
      if (pastasTodas().indexOf(c) >= 0) { ir(st.un, c); nm.value = ''; return; }
      if (ler().some((a) => a.nome === c)) { perguntar('“' + base(c) + '” já existe. Deseja substituí-lo?', 'Substituir', () => concluir(c)); return; }
      concluir(c);
    }
    let fechou = false;
    function fechar(escolheu) { if (fechou) return; fechou = true; try { document.querySelectorAll('.dlg350-menu').forEach((m) => m.remove()); } catch (e) { /* ignora */ } f.remove(); document.removeEventListener('keydown', teclaGlobal, true); if (!escolheu && typeof opc.aoCancelar === 'function') try { opc.aoCancelar(); } catch (e) { /* ignora */ } }
    function menu(x, ev) {
      document.querySelectorAll('.dlg350-menu').forEach((m) => m.remove()); const m = document.createElement('div'); m.className = 'dlg350-menu';
      const it = (t, fn, off) => `<div data-m="${t}"${off ? ' style="opacity:.4;pointer-events:none"' : ''}>${fn}</div>`;
      m.innerHTML = (x ? it('abrir', x.pasta ? '📂 Abrir a pasta' : (salvar ? '💾 Salvar por cima' : '📂 Abrir')) + it('renomear', '✏️ Renomear', st.sel.size !== 1) + it('excluir', '🗑️ Excluir') + '<hr>' : '') + it('novaPasta', '📁 Nova pasta') + it('atualizar', '⟳ Atualizar');
      m.style.left = Math.min(ev.clientX, innerWidth - 200) + 'px'; m.style.top = Math.min(ev.clientY, innerHeight - 180) + 'px'; document.body.appendChild(m);
      ['mousedown', 'click', 'pointerdown'].forEach((e) => m.addEventListener(e, (k) => k.stopPropagation()));
      m.addEventListener('click', (e) => { const d = e.target.closest('[data-m]'); if (!d) return; m.remove(); const k = d.dataset.m; if (k === 'abrir') abrirItem(x); else if (k === 'renomear') renomear(); else if (k === 'excluir') excluir(); else if (k === 'novaPasta') novaPasta(); else { invalidar(); desenhar(); } });
      setTimeout(() => document.addEventListener('mousedown', function fora() { m.remove(); document.removeEventListener('mousedown', fora, true); }, true), 0);
    }
    /* ───── eventos ───── */
    f.addEventListener('click', (e) => {
      const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; const a = b.dataset.a;
      if (a === 'cancelar') fechar(false); else if (a === 'ok') ok(); else if (a === 'excluir') excluir(); else if (a === 'renomear') renomear(); else if (a === 'novaPasta') novaPasta();
      else if (a === 'voltar') { const h = st.hist.pop(); if (h) { st.fut.push({ un: st.un, pasta: st.pasta }); ir(h.un, h.pasta, true); } }
      else if (a === 'avancar') { const h = st.fut.pop(); if (h) { st.hist.push({ un: st.un, pasta: st.pasta }); ir(h.un, h.pasta, true); } }
      else if (a === 'subir') { if (st.pasta) ir(st.un, pai(st.pasta)); } else if (a === 'atualizar') { invalidar(); desenhar(); }
      else if (a === 'vDet' || a === 'vIco') { st.vista = a === 'vDet' ? 'detalhes' : 'icones'; lsGravar('dlg350_vista', st.vista); desenhar(); }
      else if (a === 'externo') { fechar(true); try { opc.externo(); } catch (er) { /* ignora */ } }
    });
    q('.dlg350-cam').addEventListener('click', (e) => { const c = e.target.closest('[data-ir]'); if (c) ir(st.un, c.dataset.ir); });
    arv.addEventListener('click', (e) => {
      const tg = e.target.closest('[data-tg]'); if (tg && tg.textContent.trim()) { const k = tg.dataset.tg; if (st.abertas.has(k)) st.abertas.delete(k); else st.abertas.add(k); desenhar(); return; }
      const n = e.target.closest('[data-un]'); if (n) { st.abertas.add(n.dataset.un); ir(n.dataset.un, n.dataset.p); }
    });
    const idx = (e) => { const d = e.target.closest('[data-i]'); return d ? +d.dataset.i : -1; };
    let ultimo = -1;
    lista.addEventListener('click', (e) => {
      const th = e.target.closest('[data-ord]'); if (th) { const k = th.dataset.ord; st.ord = { k, d: st.ord.k === k ? -st.ord.d : 1 }; desenhar(); return; }
      const i = idx(e); if (i < 0) { st.sel.clear(); desenhar(); return; } const x = st.L[i];
      if (e.ctrlKey || e.metaKey) { if (st.sel.has(x.caminho)) st.sel.delete(x.caminho); else st.sel.add(x.caminho); }
      else if (e.shiftKey && ultimo >= 0) { st.sel.clear(); for (let k = Math.min(ultimo, i); k <= Math.max(ultimo, i); k++) st.sel.add(st.L[k].caminho); }
      else { st.sel = new Set([x.caminho]); if (!x.pasta) nm.value = x.nome; }
      ultimo = i; desenhar(); lista.focus();
    });
    lista.addEventListener('dblclick', (e) => { const i = idx(e); if (i >= 0) abrirItem(st.L[i]); });
    lista.addEventListener('contextmenu', (e) => { e.preventDefault(); const i = idx(e); let x = null; if (i >= 0) { x = st.L[i]; if (!st.sel.has(x.caminho)) { st.sel = new Set([x.caminho]); desenhar(); } } menu(x, e); });
    q('.dlg350-busca').addEventListener('input', (e) => { st.busca = e.target.value; desenhar(); });
    ft.addEventListener('change', () => { st.filtro = +ft.value; const fl = filtros[st.filtro]; if (salvar && fl.exts.length && nm.value) { const v = nm.value.replace(/\.[a-z0-9]{1,9}$/i, ''); nm.value = v + '.' + fl.exts[0]; } desenhar(); });
    nm.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); ok(); } else if (e.key === 'Escape') { e.preventDefault(); fechar(false); } });
    function teclaGlobal(e) {
      if (!f.isConnected) { document.removeEventListener('keydown', teclaGlobal, true); return; }
      const t = e.target, digitando = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT');
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (faixa.classList.contains('on')) fechaFaixa(); else fechar(false); return; }
      if (digitando) return;
      const k = e.key; let tratou = true;
      if (k === 'Delete') excluir(); else if (k === 'F2') renomear(); else if (k === 'F5') { invalidar(); desenhar(); }
      else if (k === 'Backspace' || (e.altKey && k === 'ArrowUp')) { if (st.pasta) ir(st.un, pai(st.pasta)); }
      else if (e.altKey && k === 'ArrowLeft') q('[data-a="voltar"]').click(); else if (e.altKey && k === 'ArrowRight') q('[data-a="avancar"]').click();
      else if (k === 'Enter') { const x = (st.L || []).find((y) => st.sel.has(y.caminho)); if (x && st.sel.size === 1) abrirItem(x); else ok(); }
      else if (k === 'ArrowDown' || k === 'ArrowUp') { const L = st.L || []; if (!L.length) return; let i = L.findIndex((y) => st.sel.has(y.caminho)); i = k === 'ArrowDown' ? Math.min(L.length - 1, i + 1) : Math.max(0, i - 1); st.sel = new Set([L[i].caminho]); if (!L[i].pasta) nm.value = L[i].nome; ultimo = i; desenhar(); }
      else if ((e.ctrlKey || e.metaKey) && k.toLowerCase() === 'a') { st.sel = new Set((st.L || []).map((y) => y.caminho)); desenhar(); }
      else tratou = false;
      if (tratou) { e.preventDefault(); e.stopPropagation(); }
    }
    document.addEventListener('keydown', teclaGlobal, true);
    desenhar(); setTimeout(() => { if (salvar) { nm.focus(); const p = nm.value.lastIndexOf('.'); nm.setSelectionRange(0, p > 0 ? p : nm.value.length); } else lista.focus(); }, 30);
    return { fechar: () => fechar(false), el: f, estado: st, excluir, renomear, novaPasta, ir, ok, atualizar: () => { invalidar(); desenhar(); } };
  }

  /** P (disco de um PC simulado ou o do app) → mesma interface, com as pastas padrão garantidas no disco do app */
  window.ArquivosApp350 = ArquivosApp350;
  window.DialogoArquivos350 = { abrir, ICONE, tipoDe, EXT, TIPOS, PASTAS_PADRAO };
  /* ícones e programas dos PCs simulados: o Desenho (.desenho) abre no app Desenho */
  function ajustarOSArquivos() {
    const O = window.OSArquivos; if (!O || O._350) return !!O; O._350 = true;
    const ic0 = O.ICONE, pr0 = O.PROG;
    O.ICONE = (n) => (/\.desenho$/i.test(n) ? '✏️' : /\.txt$/i.test(n) ? '🗒️' : ic0(n));
    O.PROG = (n) => (/\.desenho$/i.test(n) ? 'desenho' : pr0(n));
    return true;
  }
  if (!ajustarOSArquivos()) { let n = 0; const iv = setInterval(() => { if (ajustarOSArquivos() || ++n > 40) clearInterval(iv); }, 300); }
})();
