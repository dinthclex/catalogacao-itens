/* ============================================================================================================================================
 * js/pdf-352.js — [352ª rodada] PDF NO APP: A DOCUMENTAÇÃO EM PDF, O PROGRAMA 📕 PDF DO ESCRITÓRIO E O APP 📕 PDF DOS PCs SIMULADOS (window.PDF352)
 *
 * Pedido literal: "Deve ter um botão para poder baixar a documentação em PDF. Busque por APIs de PDF para integrar ao app. Coloque este recurso
 * nos apps do sistema simulado de PCs e como mais um app também."
 *
 * API escolhida: jsPDF 2.5.2 (MIT, lib/jspdf.umd.min.js — um arquivo só, sem módulo, funciona em file:///). Carregado só quando um PDF é
 * pedido (≈ 360 KB fora da abertura do app). Alternativas vistas (nota de pesquisa 170): pdf-lib (MIT; ótima para EDITAR PDFs, mais baixo
 * nível para texto corrido), pdfmake (MIT; documento declarativo, mas leva as fontes junto — ≈ 1 MB) e o window.print() (depende da janela
 * de impressão; não gera o arquivo). Para LER um PDF, o app usa o leitor de PDF do próprio navegador (o arquivo num <iframe> por blob:).
 *
 * O que faz:
 *  • PDF352.gerar({ titulo, blocos:[{ t:'h1'|'h2'|'h3'|'p'|'li'|'meta', x:'texto' }] }) → Blob: A4, margens de 18 mm, quebra de linha e de
 *    página automáticas, título e número da página no rodapé. Fontes padrão do PDF (Helvetica, WinAnsi: acentos do português ok; emojis e
 *    símbolos fora da tabela saem do texto, setas viram "->").
 *  • Documentação (📖 › ⬇️ PDF): a documentação inteira (ou só a seção aberta, no modo "uma seção por vez"): áreas, grupos, cada botão/opção
 *    com o tipo, a descrição e as opções, e as dicas.
 *  • Escritório: 📕 PDF na escolha de programas — "Gerar PDF de um arquivo…" (Documento, Planilha, Anotador/.txt, Desenho) e "Abrir um PDF
 *    do computador…" (mostra no leitor do navegador).
 *  • PCs simulados: o app 📕 PDF no menu Iniciar (ler os PDFs do PC e gerar o PDF de .txt/.doc/.planilha/.desenho do PC, salvo em
 *    Documentos/*.pdf).
 * JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.PDF352) return;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = (m, t) => { try { if (window.Utils && Utils.toast) Utils.toast(m, { type: t || 'ok', duration: 3000 }); } catch (e) { /* ignora */ } };
  let carregando = null;
  function carregar() {
    if (window.jspdf && window.jspdf.jsPDF) return Promise.resolve(window.jspdf.jsPDF);
    if (carregando) return carregando;
    carregando = new Promise((ok, falha) => { const s = document.createElement('script'); s.src = 'lib/jspdf.umd.min.js'; s.onload = () => (window.jspdf && window.jspdf.jsPDF ? ok(window.jspdf.jsPDF) : falha(new Error('jsPDF não carregou'))); s.onerror = () => { carregando = null; falha(new Error('não achei lib/jspdf.umd.min.js')); }; document.head.appendChild(s); });
    return carregando;
  }
  /* WinAnsi (cp1252): o que as fontes padrão do PDF desenham */
  const CP1252 = '€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ';
  function limpar(t) {
    return String(t == null ? '' : t).replace(/[→⟶➜➔]/g, '->').replace(/[←⟵]/g, '<-').replace(/[↑]/g, '^').replace(/[↓]/g, 'v').replace(/[✓✔]/g, 'ok').replace(/[✕✖×]/g, 'x').replace(/[▶►]/g, '>').replace(/[◀◄]/g, '<').replace(/ /g, ' ')
      .split('').filter((c) => { const k = c.charCodeAt(0); return (k >= 32 && k <= 126) || (k >= 160 && k <= 255) || k === 10 || CP1252.indexOf(c) >= 0; }).join('').replace(/[ \t]+/g, ' ').replace(/^ +| +$/gm, '');
  }
  async function gerar(doc0) {
    const JS = await carregar(), d = new JS({ unit: 'mm', format: 'a4' }), W = 210, H = 297, M = 18, larg = W - 2 * M; let y = M;
    const ESTILO = { h1: [18, 'bold', 9], h2: [14, 'bold', 7], h3: [11.5, 'bold', 5.6], p: [10, 'normal', 4.6], li: [10, 'normal', 4.6], meta: [8.5, 'italic', 4] };
    const tit = limpar(doc0.titulo || 'Documento');
    const pagina = () => { d.addPage(); y = M; };
    (doc0.blocos || []).forEach((b) => {
      const [tam, peso, alt] = ESTILO[b.t] || ESTILO.p, txt = limpar(b.x); if (!txt) return;
      d.setFont('helvetica', peso); d.setFontSize(tam);
      if (b.t === 'h1' || b.t === 'h2') y += b.t === 'h1' ? 2 : 3;
      const recuo = b.t === 'li' ? 5 : 0, linhas = d.splitTextToSize(txt, larg - recuo);
      if ((b.t === 'h2' || b.t === 'h3') && y + alt * (linhas.length + 2) > H - M) pagina();   /* título não fica sozinho no pé da página */
      linhas.forEach((l, i) => { if (y + alt > H - M) pagina(); if (b.t === 'li' && i === 0) d.text('•', M + 1, y); d.text(l, M + recuo, y); y += alt; });
      if (b.t === 'h1') { d.setDrawColor(37, 99, 235); d.setLineWidth(0.5); d.line(M, y - 2, W - M, y - 2); y += 2; } else if (b.t === 'h2') y += 1; else y += b.t === 'p' ? 1.2 : 0.4;
    });
    const n = d.getNumberOfPages();
    for (let i = 1; i <= n; i++) { d.setPage(i); d.setFont('helvetica', 'normal'); d.setFontSize(8); d.setTextColor(120); d.text(tit.slice(0, 90), M, H - 8); d.text(i + ' / ' + n, W - M, H - 8, { align: 'right' }); d.setTextColor(0); }
    d.setProperties({ title: tit, creator: 'catalogacao-itens', subject: doc0.assunto || '' });
    return d.output('blob');
  }
  function baixar(blob, nome) { if (window.Utils && Utils.downloadBlob) Utils.downloadBlob(blob, nome); else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; document.body.appendChild(a); a.click(); a.remove(); } }

  /* ─────────────── documentação ─────────────── */
  function blocosDocumentacao(soArea) {
    const DD = window.DOC_APP_DADOS || { AREAS: [], DICAS: [] }, DA = window.DocApp, B = [{ t: 'h1', x: 'Documentação do app — catalogacao-itens' }, { t: 'meta', x: 'Gerado em ' + new Date().toLocaleString('pt-BR') + (window.Utils && Utils.APP_VERSION ? ' · versão ' + Utils.APP_VERSION : '') }];
    let its = []; try { its = DA && DA.itens ? DA.itens() : []; } catch (e) { its = []; }
    const TIPO = { botao: 'botão', checkbox: 'liga/desliga', radio: 'opção (escolha uma)', select: 'lista de opções', number: 'número', range: 'controle deslizante', color: 'cor', text: 'texto', texto: 'texto', objeto: 'tipo de objeto', secao: 'seção' };
    (DD.AREAS || []).forEach((A) => {
      if (soArea && A.id !== soArea) return;
      const doA = its.filter((it) => it.area === A.id), dicas = (DD.DICAS || []).filter((d) => (d.areas || [d.area]).indexOf(A.id) >= 0 || (A.id === 'dicas'));
      if (!doA.length && !A.texto && !(A.id === 'dicas' && dicas.length)) return;
      B.push({ t: 'h2', x: A.titulo }); if (A.texto) B.push({ t: 'p', x: A.texto });
      if (A.id === 'dicas') dicas.forEach((d) => { B.push({ t: 'h3', x: 'Dica: ' + d.titulo }); B.push({ t: 'p', x: d.texto }); });
      const grupos = new Map(); doA.forEach((it) => { const g = it.grupo || '—'; if (!grupos.has(g)) grupos.set(g, []); grupos.get(g).push(it); });
      grupos.forEach((L, g) => { if (g !== '—') B.push({ t: 'h3', x: g }); let sub = null; L.forEach((it) => { if ((it.sub || '') !== sub) { sub = it.sub || ''; if (sub) B.push({ t: 'meta', x: sub }); } B.push({ t: 'li', x: it.rotulo + ' (' + (TIPO[it.tipo] || it.tipo || '') + ')' + (it.desc && it.desc !== it.rotulo ? ': ' + it.desc : '') + (it.opcoes && it.opcoes.length ? ' — opções: ' + it.opcoes.join(', ') : '') }); }); });
    });
    return B;
  }
  async function documentacao(soArea) {
    try { const blob = await gerar({ titulo: 'Documentação do app' + (soArea ? ' — ' + soArea : ''), blocos: blocosDocumentacao(soArea) }); baixar(blob, 'documentacao-catalogacao' + (soArea ? '-' + soArea : '') + '.pdf'); toast('📕 PDF da documentação gerado.'); return blob; }
    catch (e) { console.warn('[352ª] pdf', e); toast('Não deu para gerar o PDF: ' + e.message, 'error'); return null; }
  }

  /* ─────────────── conteúdo dos arquivos (Escritório e PCs) em blocos ─────────────── */
  function blocosDeConteudo(nome, dados, tipo) {
    const B = [{ t: 'h1', x: String(nome || 'Documento').split('/').pop() }];
    try {
      if (tipo === 'txt' || typeof dados === 'string' && !/^\s*[{[]/.test(dados)) { String(dados || '').split(/\r?\n/).forEach((l) => B.push({ t: 'p', x: l || ' ' })); return B; }
      const o = typeof dados === 'string' ? JSON.parse(dados) : dados || {};
      const doc = o.documento || (o.blocos || o.paragrafos ? o : null), pl = o.planilha || (o.celulas || o.cel ? o : null), placa = o.placa || (o.tipo === 'placa' ? o : null);
      if (doc) { const L = doc.blocos || doc.paragrafos || []; L.forEach((p) => { const tx = typeof p === 'string' ? p : (p.texto != null ? p.texto : (p.runs || p.trechos || []).map((r) => r.t || r.texto || '').join('')); const est = p.estilo || p.tipo || ''; B.push({ t: /t[ií]tulo\s*1|h1/i.test(est) ? 'h2' : /t[ií]tulo|h2|h3/i.test(est) ? 'h3' : /lista|li/i.test(est) ? 'li' : 'p', x: tx || ' ' }); }); if (B.length > 1) return B; }
      if (pl) { const C = pl.celulas || pl.cel || {}, ref = Object.keys(C); const lin = new Map(); ref.forEach((r) => { const m = /^([A-Z]+)(\d+)$/.exec(r); if (!m) return; const n = +m[2]; if (!lin.has(n)) lin.set(n, []); const c = C[r], v = c && typeof c === 'object' ? (c.v != null ? c.v : c.valor != null ? c.valor : c.f || '') : c; lin.get(n).push([m[1], v]); }); [...lin.keys()].sort((a, b) => a - b).forEach((n) => B.push({ t: 'p', x: n + ': ' + lin.get(n).sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([c, v]) => c + '=' + v).join('   ') })); if (B.length > 1) return B; }
      if (placa) { (placa.linhas || []).forEach((L) => (L.celulas || []).forEach((c) => (c.linhas || []).forEach((l) => B.push({ t: 'p', x: l.texto || '' })))); (placa.formas || []).forEach((f) => { if (f.texto) B.push({ t: 'p', x: f.texto }); }); if (B.length > 1) return B; }
      B.push({ t: 'p', x: JSON.stringify(o, null, 1).slice(0, 20000) });
    } catch (e) { B.push({ t: 'p', x: String(dados || '').slice(0, 20000) }); }
    return B;
  }
  /* janela simples do programa 📕 PDF (Escritório do app) */
  function abrirPrograma() {
    const f = document.createElement('div'); f.style.cssText = 'position:fixed;inset:0;z-index:100150;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;padding:12px';
    f.innerHTML = '<div style="width:min(860px,100%);height:min(640px,calc(100vh - 24px));display:flex;flex-direction:column;background:var(--surface,#1e2128);color:var(--text,#e8eaed);border:1px solid var(--border,#3a3f4a);border-radius:12px;overflow:hidden;font:14px system-ui,sans-serif"><div style="display:flex;gap:6px;align-items:center;padding:8px 10px;border-bottom:1px solid var(--border,#3a3f4a)"><b style="flex:1">📕 PDF</b><button type="button" data-p="gerar" class="btn sm" title="Escolher um Documento, Planilha, Desenho ou .txt do Escritório e gerar o PDF dele">🖨️ Gerar PDF de um arquivo…</button><button type="button" data-p="doc" class="btn sm secondary" title="A documentação do app em PDF">📖 PDF da documentação</button><button type="button" data-p="abrir" class="btn sm secondary" title="Abrir um .pdf do computador no leitor do navegador">📂 Abrir PDF do computador…</button><button type="button" data-p="x" class="icon-btn sm" title="Fechar">✕</button></div><div data-p="vista" style="flex:1;display:flex;align-items:center;justify-content:center;opacity:.8;padding:16px;text-align:center">Gere o PDF de um arquivo do Escritório ou abra um PDF do computador para ver aqui.</div></div>';
    document.body.appendChild(f);
    const vista = f.querySelector('[data-p="vista"]'); let url = null;
    const mostrar = (blob) => { if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(blob); vista.style.padding = '0'; vista.innerHTML = '<iframe title="PDF" src="' + url + '" style="width:100%;height:100%;border:0;background:#fff"></iframe>'; };
    f.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-p]'); if (!b) return; const k = b.dataset.p;
      if (k === 'x') { if (url) URL.revokeObjectURL(url); f.remove(); return; }
      if (k === 'doc') { const bl = await documentacao(); if (bl) mostrar(bl); return; }
      if (k === 'abrir') { const i = document.createElement('input'); i.type = 'file'; i.accept = 'application/pdf,.pdf'; i.onchange = () => { const fl = i.files && i.files[0]; if (fl) mostrar(fl); }; i.click(); return; }
      if (k === 'gerar') {
        const D = window.DialogoArquivos350, A = window.ArquivosApp350; if (!D || !A) { toast('A janela de arquivos não está nesta versão.', 'error'); return; }
        D.abrir({ modo: 'abrir', titulo: 'Gerar PDF de…', filtros: [{ rotulo: 'Documentos (*.doc; *.planilha; *.csv; *.desenho; *.txt)', exts: ['doc', 'planilha', 'csv', 'desenho', 'txt'] }], aoEscolher: async ({ unidade, caminho }) => {
          const it = A.item(unidade, caminho); if (!it) return false; const ext = A.EXT(caminho); const dados = it.tipo === 'conteudo' ? it.dados : it.tipo === 'documento' ? { documento: it.dados } : it.tipo === 'planilha' ? { planilha: it.dados } : it.dados;
          try { const bl = await gerar({ titulo: caminho.split('/').pop(), blocos: blocosDeConteudo(caminho, dados, ext === 'txt' || ext === 'csv' ? 'txt' : '') }); mostrar(bl); baixar(bl, caminho.split('/').pop().replace(/\.[^.]+$/, '') + '.pdf'); } catch (er) { toast('Não deu para gerar o PDF: ' + er.message, 'error'); }
          return true;
        } });
      }
    });
  }
  /* no Escritório: 📕 PDF entre os programas */
  function ganchoEscritorio() {
    const E = window.EscritorioApps350, OS = window.OfficeSuite; if (!E || E._pdf352) return !!(E && E._pdf352);
    E._pdf352 = true;
    const obs = new MutationObserver(() => { const box = document.getElementById('escritorioEscolha'); if (!box || box.querySelector('[data-p="pdf352"]')) return; const ref = box.querySelector('[data-p]'); if (!ref) return; const b = ref.cloneNode(false); b.dataset.p = 'pdf352'; b.innerHTML = '<span style="font-size:22px">📕</span> <b>PDF</b><br><small>Gerar PDF de um arquivo e ler PDFs</small>'; b.title = 'PDF: gerar o PDF de um Documento/Planilha/Desenho/.txt e abrir PDFs do computador'; b.addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); const fund = box.closest('.modal-backdrop') || box; try { fund.remove(); } catch (er) { /* ignora */ } abrirPrograma(); }, true); ref.parentNode.appendChild(b); });
    obs.observe(document.body, { childList: true, subtree: false });
    void OS; return true;
  }
  /* nos PCs simulados: o app 📕 PDF */
  function registrarPC() {
    if (!window.OSComum || !OSComum.registrarApp) return false;
    OSComum.registrarApp('pdf352', { titulo: 'PDF', icone: '📕', w: 820, h: 600, multi: true, render(c, j, extra, ctx) {
      const { P, PC } = ctx; c.style.cssText += ';display:flex;flex-direction:column;padding:0;background:#fff;color:#1d2330';
      c.innerHTML = '<div style="display:flex;gap:6px;align-items:center;padding:6px 8px;border-bottom:1px solid #dde3ec;font-size:12px"><button data-a="abrir" title="Abrir um .pdf deste PC">📂 Abrir PDF</button><button data-a="gerar" title="Gerar o PDF de um .txt, .doc ou .planilha deste PC (fica em Documentos)">🖨️ Gerar PDF de…</button><span class="msg" style="margin-left:auto;color:#15803d"></span></div><div class="vista" style="flex:1;display:flex;align-items:center;justify-content:center;color:#64748b;text-align:center;padding:12px">Abra um PDF do PC ou gere o PDF de um documento.</div>';
      const q = (s) => c.querySelector(s), msg = (t, ok) => { q('.msg').textContent = t; q('.msg').style.color = ok === false ? '#b91c1c' : '#15803d'; };
      let url = null; const mostrar = (blob) => { if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(blob); q('.vista').style.padding = '0'; q('.vista').innerHTML = '<iframe title="PDF" src="' + url + '" style="width:100%;height:100%;border:0"></iframe>'; };
      const D = window.DialogoArquivos350;
      const deDataUrl = (u) => { const m = /^data:application\/pdf;base64,(.*)$/.exec(String(u || '')); if (!m) return null; const bin = atob(m[1]), a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return new Blob([a], { type: 'application/pdf' }); };
      const paraDataUrl = (blob) => new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(blob); });
      q('[data-a="abrir"]').onclick = () => { if (!D) return; D.abrir({ modo: 'abrir', P, PC, filtros: [{ rotulo: 'PDF (*.pdf)', exts: ['pdf'] }], aoEscolher: ({ arquivo }) => { const b = deDataUrl(arquivo && arquivo.texto); if (b) mostrar(b); else msg('Não é um PDF deste app.', false); return true; } }); };
      q('[data-a="gerar"]').onclick = () => { if (!D) return; D.abrir({ modo: 'abrir', P, PC, filtros: [{ rotulo: 'Documentos (*.txt; *.doc; *.planilha; *.desenho)', exts: ['txt', 'doc', 'planilha', 'desenho', 'csv'] }], aoEscolher: async ({ unidade, caminho, arquivo }) => {
        const ext = String(caminho).split('.').pop().toLowerCase(); try { const blob = await gerar({ titulo: caminho.split('/').pop(), blocos: blocosDeConteudo(caminho, arquivo ? arquivo.texto : '', ext === 'txt' || ext === 'csv' ? 'txt' : '') }); const destino = 'Documentos/' + caminho.split('/').pop().replace(/\.[^.]+$/, '') + '.pdf'; const r = P.salvarArquivo(unidade || PC, destino, await paraDataUrl(blob)); mostrar(blob); msg(r && r.ok ? 'PDF salvo em ' + destino : 'PDF gerado (não deu para salvar no PC)', !!(r && r.ok)); } catch (e) { msg('Falhou: ' + e.message, false); }
        return true; } }); };
    } });
    return true;
  }
  let n = 0; const iv = setInterval(() => { let a = false, b = false; try { a = ganchoEscritorio(); } catch (e) { /* ignora */ } try { b = registrarPC(); } catch (e) { /* ignora */ } if ((a && b) || ++n > 80) clearInterval(iv); }, 400);
  window.PDF352 = { carregar, gerar, limpar, baixar, documentacao, blocosDocumentacao, blocosDeConteudo, abrirPrograma };
})();
