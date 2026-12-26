/* =====================================================================================================================
 * js/bios/exportar-pc-377.js — [377ª rodada, lote 10] EXPORTAR O PC SIMULADO E O SIMULADOR DE BIOS COMO PÁGINA WEB (window.ExportarPC377)
 *
 * Pedido: "Certifique-se de que é possível exportar o sistema simulado de PCs como página web (o PC da janela 'Ferramentas', no mapa 2D).
 * Assim como poder exportar a BIOS (independentemente, como um simulador de BIOS)."
 *
 *  • 💻 PC: uma página com a tela PC (sistema, programas, arquivos, rede e BIOS) sem o resto do app. Um arquivo .html só, ou um .zip com
 *    index.html e os .js separados. Só os arquivos de ARQUIVOS entram: a lista foi achada abrindo a página e todos os programas, um por um.
 *    Lê os arquivos do app como a janela "Exportar versão do app" (js/exportar-app.js): direto no servidor; em file:/// pede a pasta do app.
 *  • 🧾 BIOS: BiosSim377.exportar() (js/bios/bios-pagina-377.js), que não precisa ler arquivo nenhum.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (window.ExportarPC377) return;
  const VID = 'pc_tela350';
  const LIBS = ['lib/jszip.min.js', 'lib/jspdf.umd.min.js'];   /* compactados e PDF: no app são carregadas só quando precisa */
  const ARQUIVOS = [
    'js/pc/pc-sozinho-377.js', 'js/dom-sem-churn-366.js', 'js/audio-compartilhado-354.js', 'js/audio.js', 'js/utils.js', 'js/core/NetworkManager.js',
    'js/core/TerminalEngine.js', 'js/core/PrinterEngine.js', 'js/core/PrintServerManager.js', 'js/pc/pc-catalogo.js', 'js/pc/pc-sistema.js', 'js/pc/pc-ui.js',
    'js/pc/pc-imersao.js', 'js/os-simulators/os-comum.js', 'js/os-simulators/os-375.js', 'js/os-simulators/system-win/script.js',
    'js/os-simulators/system-unix/script.js', 'js/os-simulators/system-mac/script.js', 'js/core/InfraUI.js', 'js/core/InfraRede.js', 'js/core/NetServices.js',
    'js/core/rede-376.js', 'js/core/rede-pares-375.js', 'js/os-simulators/os-css.js', 'js/pc/pc-sessao.js', 'js/pc/tela-pc-350.js', 'js/bios/bios-fonte-377.js',
    'js/bios/bios-nucleo-377.js', 'js/bios/bios-modelos-377.js', 'js/bios/bios-textos-pt-377.js', 'js/bios/bios-grafica-377.js', 'js/bios/bios-partida-377.js',
    'js/bios/bios-pagina-377.js', 'js/bios/bios-pc-377.js', 'js/os-simulators/os-apps.js', 'js/os-simulators/os-361.js',
    'js/os-simulators/musicas/bossa-brisa-de-vitral.js', 'js/os-simulators/musicas/samba-da-praca.js', 'js/os-simulators/musicas/rock-raiz.js',
    'js/os-simulators/musicas/eletronica-pomar.js', 'js/os-simulators/musicas/baiao-do-sertao.js', 'js/os-simulators/musicas/valsa-da-tarde.js',
    'js/os-simulators/os-anotador.js', 'js/core/AudioSynthesizer.js', 'js/os-simulators/app-office-core/office-extras.js', 'js/os-simulators/terminal-363j.js',
    'js/os-simulators/os-explorador-363j.js', 'js/os-simulators/os-explorador-365.js', 'js/os-simulators/os-desk-365.js', 'js/os-simulators/os-planilha-setor-365.js',
    'js/os-simulators/os-raiz-363j.js', 'js/core/ScriptSandboxEngine.js', 'js/core/AppRuntimeAPI.js', 'js/os-simulators/app-office-core/OfficeCore.js',
    'js/os-simulators/app-office-core/OfficeTextureEngine.js', 'js/os-simulators/app-doc-writer/DocWriter.js', 'js/os-simulators/app-sheet-calc/SheetCalc.js',
    'js/os-simulators/app-sheet-calc/planilha-funcoes-350.js', 'js/os-simulators/app-office-core/EditorConteudo.js', 'js/os-simulators/app-office-core/OfficeSuite.js',
    'js/os-simulators/app-office-core/arquivos-dialogo-350.js', 'js/os-simulators/app-office-core/pintura-376.js',
    'js/os-simulators/app-office-core/escritorio-apps-350.js', 'js/pdf-352.js', 'js/noticias-360.js', 'js/core/ArchiveCodec.js', 'vendor/ruidario/sfxr.js',
    'vendor/ruidario/audiokit.js', 'vendor/ruidario/ruidario-docs.js', 'vendor/ruidario/ruidario-ui.js',
  ];
  /* sem estes a página não abre; os outros são programas (numa versão do app sem o Escritório, por exemplo, o PC sai sem ele) */
  const PRECISA = /pc-sozinho-377|NetworkManager|pc-catalogo|pc-sistema|pc-imersao|os-comum|pc-sessao|tela-pc-350/;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const slug = (s) => String(s || 'pc-simulado').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'pc-simulado';
  const mb = (n) => (n / 1048576).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' MB';
  const texto = (u8) => new TextDecoder('utf-8').decode(u8);
  /** texto de um .js para dentro de <script>: "</script" e "<!--" não podem aparecer crus */
  const dentro = (s) => s.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--');
  const dados = (o) => JSON.stringify(o).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  const carregar = (src) => new Promise((ok, ko) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => ko(new Error('não carregou ' + src)); document.head.appendChild(s); });
  const baixar = (blob, nome) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); };

  /** o PC da tela como está agora: { so, pc } */
  function estado() {
    const T = window.TelaPC350; if (!T) return null; try { T.salvarAgora(); } catch (e) { /* ignora */ }
    if (T.pc) return JSON.parse(JSON.stringify({ so: T.estado.so, pc: T.pc.pc }));
    const s = T.lerSalvo && T.lerSalvo(); return s ? { so: s.so, pc: s.pc } : null;
  }
  /** documentos do Anotador, do Escritório e do Ruidário guardados neste navegador, e os detalhes dos arquivos SÓ deste PC */
  function guardado(docs, levar) {
    const out = {}, ler = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, por = (k, v) => { if (v != null && v !== '' && v !== '{}') out[k] = v; };
    if (docs) ['anotadorDocs313', 'escritorioDocs314', 'escritorioArquivos350', 'escritorioPastas350', 'ruidario.banco', 'ruidario.ultimo', 'anotador312.win', 'anotador312.unix', 'anotador312.mac'].forEach((k) => por(k, ler(k)));
    if (levar) ['arqMeta363j', 'explorador365meta', 'explorador365pref'].forEach((k) => { try { const o = JSON.parse(ler(k) || '{}'), f = {}; Object.keys(o).forEach((x) => { if (x.indexOf(VID) === 0) f[x] = o[x]; }); por(k, JSON.stringify(f)); } catch (e) { /* ignora */ } });
    return out;
  }

  /**
   * monta a página. opc: { titulo, formato: 'html'|'zip', levar: leva o PC como está, docs: leva os documentos do navegador, barra: mostra a barra de cima }
   * → { blob, nome, bytes, arquivos }
   */
  async function montar(opc, prog, fonte) {
    prog = prog || (() => {}); const X = window.ExportarApp;
    if (!fonte) { if (!X || !X._obterFonte) throw new Error('o leitor de arquivos do app (js/exportar-app.js) não está nesta versão'); fonte = await X._obterFonte.call(Object.assign(Object.create(X), { _status: (t) => prog(t) })); }
    if (!fonte) return null;
    const tem = new Set(fonte.caminhos), lista = LIBS.concat(ARQUIVOS).filter((p) => tem.has(p)), faltam = ARQUIVOS.filter((p) => !tem.has(p)), sem = faltam.filter((p) => PRECISA.test(p));
    if (sem.length) throw new Error('faltam arquivos do simulador de PCs em ' + fonte.descricao + ': ' + sem.join(', '));
    const agora = new Date(), titulo = String(opc.titulo || '').trim() || 'PC simulado', nome = slug(titulo), e = opc.levar !== false ? estado() : null;
    const cfg = { id: nome + '-' + agora.getTime().toString(36), titulo, barra: opc.barra !== false, exportadoEm: agora.toISOString(), estado: e, guardado: guardado(!!opc.docs, opc.levar !== false) };
    const cab = '<!DOCTYPE html>\n<html lang="pt-BR">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>' + esc(titulo) + '</title>\n<style>html,body{margin:0;height:100%;background:#0b1020;overflow:hidden}#pc{position:fixed;inset:0}</style>\n</head>\n<body>\n<div id="pc"></div>\n';
    const lidos = []; let bytes = 0, n = 0;
    for (const p of lista) { const d = await fonte.ler(p); lidos.push([p, d]); bytes += d.length; if (++n % 6 === 0) { prog('Lendo ' + n + ' de ' + lista.length + ' arquivos…'); await new Promise((r) => setTimeout(r, 0)); } }
    if (opc.formato === 'zip') {
      prog('Comprimindo…'); if (!window.JSZip) await carregar('lib/jszip.min.js'); const z = new window.JSZip(), raiz = z.folder(nome);
      lidos.forEach(([p, d]) => raiz.file(p, d)); raiz.file('estado.js', 'window.PC_SOZINHO377 = ' + dados(cfg) + ';\n');
      raiz.file('index.html', cab + ['estado.js'].concat(lista).map((p) => '<script src="' + p + '"></' + 'script>').join('\n') + '\n</body>\n</html>\n');
      const blob = await z.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } }); return { blob, nome: nome + '.zip', bytes, arquivos: lista.length + 2, faltam };
    }
    prog('Montando a página…');
    const partes = [cab, '<script>\nwindow.PC_SOZINHO377 = ' + dados(cfg) + ';\n</' + 'script>\n']; lidos.forEach(([p, d]) => partes.push('<script>/* ' + p + ' */\n' + dentro(texto(d)) + '\n</' + 'script>\n')); partes.push('</body>\n</html>\n');
    return { blob: new Blob(partes, { type: 'text/html;charset=utf-8' }), nome: nome + '.html', bytes, arquivos: 1, faltam };
  }

  /* ── janela ── */
  const CSS = '.xpc377{position:fixed;inset:0;z-index:2147482000;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:12px;box-sizing:border-box;font:14px "Segoe UI",system-ui,sans-serif}.xpc377-j{background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:12px;width:min(620px,100%);max-height:100%;overflow:auto;box-shadow:0 16px 50px rgba(0,0,0,.6);box-sizing:border-box}.xpc377-j h3{margin:0;font-size:16px;flex:1}.xpc377-t{display:flex;align-items:center;gap:8px;padding:12px 16px;border-bottom:1px solid #1f2937}.xpc377-s{padding:14px 16px;border-bottom:1px solid #1f2937}.xpc377-s h4{margin:0 0 4px;font-size:15px}.xpc377-s p{margin:4px 0 10px;color:#a8b5c8;line-height:1.45}.xpc377 label{display:flex;gap:8px;align-items:flex-start;margin:7px 0;line-height:1.35}.xpc377 label small{display:block;color:#94a3b8}.xpc377 input[type=text],.xpc377 select{flex:1;min-width:0;height:32px;border:1px solid #334155;background:#1e293b;color:#e2e8f0;border-radius:6px;padding:0 8px;font:inherit}.xpc377 label.l{align-items:center}.xpc377 label.l span{width:76px}.xpc377 button{height:34px;border:1px solid #475569;background:#1e293b;color:#e2e8f0;border-radius:8px;padding:0 13px;font:inherit;cursor:pointer}.xpc377 button:hover{background:#27364d}.xpc377 button.p{background:#2563eb;border-color:#3b82f6;color:#fff;font-weight:600}.xpc377 button:disabled{opacity:.5;cursor:default}.xpc377-b{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}.xpc377-st{min-height:20px;margin-top:8px;color:#cbd5e1}.xpc377-st.er{color:#fca5a5}.xpc377-st.ok{color:#86efac}.xpc377-sim{position:fixed;inset:0;z-index:2147482500;background:#0b1020}';
  let jan = null;
  function fechar() { if (jan) { jan.remove(); jan = null; } }
  function css() { if (document.getElementById('xpc377-css')) return; const s = document.createElement('style'); s.id = 'xpc377-css'; s.textContent = CSS; document.head.appendChild(s); }
  function isolar(el) { ['pointerdown', 'mousedown', 'keydown', 'keyup', 'keypress', 'wheel', 'click'].forEach((t) => el.addEventListener(t, (e) => e.stopPropagation())); }
  function abrir() {
    fechar(); css(); const T = window.TelaPC350, B = window.BiosSim377, temPC = !!(T && window.PCSim && window.OSComum);
    jan = document.createElement('div'); jan.className = 'xpc377'; isolar(jan);
    jan.innerHTML = '<div class="xpc377-j" role="dialog" aria-label="Exportar como página web"><div class="xpc377-t"><h3>📤 Exportar como página web</h3><button type="button" data-x title="Fechar (Esc)">✕</button></div>'
      + (temPC ? '<div class="xpc377-s"><h4>💻 PC simulado</h4><p>Uma página só com o PC da janela Ferramentas: os três sistemas, os programas, os arquivos, a rede e a BIOS. Abre com dois cliques, sem internet e sem o app.</p>'
        + '<label class="l"><span>Título</span><input type="text" data-c="titulo" value="PC simulado" maxlength="80"></label>'
        + '<label class="l"><span>Formato</span><select data-c="formato"><option value="html">Um arquivo só (.html)</option><option value="zip">Pasta compactada (.zip), com os arquivos separados</option></select></label>'
        + '<label><input type="checkbox" data-c="levar" checked><span>Levar o PC como está agora<small>Arquivos, programas instalados, sistema, rede e ajustes da BIOS (senhas da BIOS também). Desmarcado, vai um PC novo.</small></span></label>'
        + '<label><input type="checkbox" data-c="docs"><span>Levar os documentos guardados neste navegador<small>Os do Anotador e do Escritório e o banco de sons do Ruidário. Confira antes de publicar a página.</small></span></label>'
        + '<label><input type="checkbox" data-c="barra" checked><span>Mostrar a barra de cima<small>Rede, sistema, BIOS, reiniciar e desligar. Sem ela, o PC ocupa a página toda.</small></span></label>'
        + '<p style="margin-bottom:0">Não vão: os outros aparelhos do mapa e os programas que dependem dele (App Central, Planilha do setor, Conversa da rede, Registro de MAC, Drones e Robôs).' + (location.protocol === 'file:' ? ' Com o app aberto direto do computador, o navegador pede a pasta do app para ler os arquivos.' : '') + '</p>'
        + '<div class="xpc377-b"><button type="button" class="p" data-g>📤 Gerar a página do PC</button></div><div class="xpc377-st" data-st role="status"></div></div>' : '')
      + (B && B.exportar ? '<div class="xpc377-s" style="border-bottom:0"><h4>🧾 Simulador de BIOS</h4><p>Só a BIOS, independente do PC: os ' + Object.keys(B.MODELOS).length + ' modelos de tela, a partida, o menu de partida, as senhas e os ajustes. Um arquivo .html só.</p><div class="xpc377-b"><button type="button" class="p" data-gb>📤 Gerar a página da BIOS</button><button type="button" data-ab>▶ Abrir aqui</button></div></div>' : '') + '</div>';
    document.body.appendChild(jan); const J = jan, q = (s) => J.querySelector(s), st = (t, c) => { const e = q('[data-st]'); if (e) { e.textContent = t || ''; e.className = 'xpc377-st ' + (c || ''); } };
    J.addEventListener('pointerdown', (e) => { if (e.target === J) fechar(); }); J.addEventListener('keydown', (e) => { if (e.key === 'Escape') fechar(); }); q('[data-x]').onclick = fechar;
    const g = q('[data-g]'); if (g) g.onclick = async () => {
      const v = (k) => { const e = q('[data-c="' + k + '"]'); return e.type === 'checkbox' ? e.checked : e.value; }; g.disabled = true; st('Lendo os arquivos do app…');
      try { const r = await montar({ titulo: v('titulo'), formato: v('formato'), levar: v('levar'), docs: v('docs'), barra: v('barra') }, st); if (!r) { st('Cancelado: nenhuma pasta escolhida.'); return; } baixar(r.blob, r.nome); st('✅ ' + r.nome + ' (' + mb(r.blob.size) + ')' + (/\.zip$/.test(r.nome) ? '. Descompacte e abra o index.html.' : '') + (r.faltam.length ? '. Esta versão do app não tem ' + r.faltam.length + ' arquivo(s) de programas; o PC foi sem eles.' : ''), 'ok'); api._ultimo = { nome: r.nome, tamanho: r.blob.size, arquivos: r.arquivos, faltam: r.faltam }; }
      catch (e) { console.warn('[Exportar PC]', e); st('Não deu para exportar: ' + (e && e.message || e), 'er'); } finally { g.disabled = false; }
    };
    const gb = q('[data-gb]'); if (gb) gb.onclick = () => { B.exportar(); if (window.Utils && Utils.toast) Utils.toast('🧾 simulador-de-bios.html baixado.', { type: 'ok' }); };
    const ab = q('[data-ab]'); if (ab) ab.onclick = () => { fechar(); abrirBios(); };
    setTimeout(() => { const i = q('[data-c="titulo"]') || q('[data-gb]'); if (i) i.focus(); }, 30); return J;
  }
  /** o simulador de BIOS por cima do app, sem exportar */
  function abrirBios() { css(); const d = document.createElement('div'); d.className = 'xpc377-sim'; isolar(d); document.body.appendChild(d); const P = window.BiosSim377.pagina(d, { fechar: () => { P.destruir(); d.remove(); } }); return d; }

  const api = window.ExportarPC377 = { abrir, fechar, montar, estado, guardado, abrirBios, ARQUIVOS, LIBS };
})();
