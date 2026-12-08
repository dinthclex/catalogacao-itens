/* =====================================================================================================================
 * js/importar-arrastando.js — [243ª rodada, 14/10/2026] IMPORTAR ARRASTANDO ARQUIVOS PARA A JANELA — window.ImportarArrastando.
 *
 * Pedido: "Ao arrastar um arquivo para dentro da janela, deve abrir um painel de importação. Caso o arquivo seja do app, será importado,
 * caso não, deve aparecer uma mensagem de que o arquivo não foi reconhecido."
 *
 * • Arrastando arquivos sobre o app aparece uma faixa "Solte para importar".
 * • Ao soltar, cada arquivo é verificado (ArchiveCodec: backup do app, mapa .json, mapa em texto, compactado .zip/.7z/.rar/.tar/.gz/.xz).
 * • Painel de importação: lista o que foi reconhecido e o que não foi; "Importar" usa o MESMO fluxo de Configurações › Importar
 *   (SettingsView._importarArquivos — conflitos de mapas, itens duplicados, fotos…). Nada reconhecido → só a mensagem.
 * • Continuam como antes: imagem solta no mapa 2D (vira forma "imagem") e .obj/.mtl na caixa do importador de objetos.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const temArquivos = (e) => !!(e.dataTransfer && [...(e.dataTransfer.types || [])].includes('Files'));
  let faixa = null, contador = 0;
  function mostrarFaixa(v) {
    if (v && !faixa) {
      faixa = document.createElement('div'); faixa.className = 'importarArq-faixa';
      faixa.innerHTML = '<div><b>📥 Solte para importar no app</b><span>backup, mapa (.json ou .txt), compactado (.zip, .7z, .rar, .tar, .gz) ou objeto 3D (.obj + .mtl, .json de objeto)</span></div>';
      document.body.appendChild(faixa);
    } else if (!v && faixa) { faixa.remove(); faixa = null; }
  }
  /* soltar em cima de quem já trata o arquivo: imagem no mapa 2D, .obj na caixa do importador de objetos */
  function jaTratado(e, files) {
    const t = e.target && e.target.closest ? e.target : null; if (!t) return false;
    if (t.closest('#imp-drop') || t.closest('#imp-obj-ov')) return true;   /* [322ª] a janela Importar objeto aceita soltar em qualquer parte dela */
    if (t.closest('input[type=file]')) return true;   /* [322ª] soltar em cima de um campo de arquivo: o próprio navegador preenche o campo */
    if (t.closest('.CodeMirror')) return true;        /* [322ª] o editor de código lê o arquivo de texto e insere — não importa por cima */
    if (t.closest('#map-canvas') && files.length && files.every((f) => (f.type || '').startsWith('image/'))) return true;
    return false;
  }
  async function classificar(f) {
    const A = window.ArchiveCodec, nome = f.name || 'arquivo';
    /* [322ª] modelos 3D e objetos exportados pelo app vão para a janela "📥 Importar objeto" (antes caíam em "não reconhecido") */
    if (/\.(obj|mtl)$/i.test(nome)) return { f, ok: true, objeto: true, rotulo: /\.obj$/i.test(nome) ? 'modelo 3D (.obj) → janela Importar objeto' : 'cores do modelo 3D (.mtl) → janela Importar objeto' };
    if (/\.(glb|gltf|fbx|stl|ply|dae|3ds|blend|skp)$/i.test(nome)) return { f, ok: false, rotulo: 'modelo 3D neste formato ainda não entra no app — exporte em .obj + .mtl (o app EXPORTA .glb/.stl/.ply/.dae: 📤 Exportar no painel do objeto)' };
    if (/\.json$/i.test(nome) && f.size < 200 * 1048576) {
      try {
        const j = JSON.parse(await f.text());
        if (window.ExportarObjeto && ExportarObjeto.ehJSONDoApp(j)) return { f, ok: true, objeto: true, rotulo: 'objeto exportado pelo app (' + j.objetos.length + ' objeto(s)) → janela Importar objeto' };
        /* [322ª] foto do ambiente com as informações (js/foto-json.js) — antes "outro JSON, não reconhecido" ao arrastar */
        if (j && j.formato === 'catalogacao-foto' && Array.isArray(j.fotos)) return { f, ok: true, foto: true, rotulo: 'foto do ambiente com as informações (' + j.fotos.length + ' foto(s)) → entra no mapa aberto' };
      } catch (e) { /* segue para o classificador do app */ }
    }
    if ((f.type || '').startsWith('image/') || /\.(png|jpe?g|gif|webp|bmp)$/i.test(nome)) return { f, ok: false, rotulo: 'imagem — solte em cima da Planta baixa (vira uma forma "imagem") ou use Mapa › Fotos › Adicionar foto' };
    if (/\.zip$/i.test(nome) && f.size < 300 * 1048576 && window.ArchiveCodec && ArchiveCodec.extrair) {
      /* [322ª] .zip com .obj dentro (ex.: o "OBJ + MTL (.zip)" do 📤 Exportar objeto) vai para a janela Importar objeto */
      try {
        const arqs = await ArchiveCodec.extrair(f, nome);
        if (arqs.some((a) => /\.obj$/i.test(a.nome)) && !arqs.some((a) => /\.json$/i.test(a.nome) && !/\.objeto\.json$/i.test(a.nome))) {
          const files = arqs.filter((a) => /\.(obj|mtl|json)$/i.test(a.nome)).map((a) => new File([a.dados], a.nome.split('/').pop()));
          return { f, ok: true, objeto: true, extraidos: files, rotulo: 'compactado com modelo 3D (.obj) → janela Importar objeto' };
        }
      } catch (e) { /* segue como compactado comum */ }
    }
    try {
      const bytes = new Uint8Array(await f.arrayBuffer());
      if (A && A.detectar && A.detectar(bytes, nome)) return { f, ok: true, rotulo: 'arquivo compactado (o conteúdo é conferido ao importar)' };
      const c = A && A.classificar ? A.classificar(nome, bytes) : { tipo: /\.json$/i.test(nome) ? 'backup' : 'outro', rotulo: '' };
      if (c.tipo === 'backup' || c.tipo === 'mapa-json' || c.tipo === 'mapa-txt') return { f, ok: true, rotulo: c.rotulo || c.tipo };
      return { f, ok: false, rotulo: c.rotulo || 'não é backup nem mapa do app' };
    } catch (e) { return { f, ok: false, rotulo: 'não deu para ler: ' + (e && e.message || e) }; }
  }
  function painel(lista) {
    const ok = lista.filter((x) => x.ok), nao = lista.filter((x) => !x.ok);
    const m = document.createElement('div'); m.className = 'modal-backdrop'; m.id = 'importarArq-painel';
    const linha = (x) => '<tr class="' + (x.ok ? '' : 'nao') + '"><td>' + (x.ok ? '✅' : '❓') + '</td><td><b>' + esc(x.f.name) + '</b><div class="d">' + esc(x.rotulo) + '</div></td><td class="tam">' + (x.f.size >= 1048576 ? (x.f.size / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(x.f.size / 1024)) + ' kB') + '</td></tr>';
    m.innerHTML = '<div class="modal-sheet importarArq" style="max-width:640px;text-align:left"><div class="handle"></div>'
      + '<h3 style="margin-top:0">📥 Importar arquivos</h3>'
      + (ok.length ? '<p class="d">' + (nao.length ? 'Os arquivos marcados com ❓ não foram reconhecidos e ficam de fora. ' : '') + 'O que é do app entra pelo mesmo caminho de Configurações › Importar (com a escolha do que fazer com mapas e itens que já existem).</p>'
        : '<p class="importarArq-msg">⚠️ <b>Arquivo não reconhecido.</b> ' + (lista.length > 1 ? 'Nenhum destes arquivos é' : 'Este arquivo não é') + ' backup, mapa (.json/.txt) nem compactado do app.</p>')
      + '<div style="max-height:46vh;overflow:auto"><table class="importarArq-tab">' + lista.map(linha).join('') + '</table></div>'
      + '<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px">'
      + (ok.length ? '<button class="btn secondary sm" data-a="n">Cancelar</button><button class="btn sm" data-a="s">⬆️ Importar ' + ok.length + ' arquivo(s)</button>' : '<button class="btn sm" data-a="n">Fechar</button>')
      + '</div></div>';
    document.body.appendChild(m);
    return new Promise((resolve) => {
      m.addEventListener('click', (e) => { if (e.target === m) { m.remove(); resolve(false); } });
      m.querySelectorAll('[data-a]').forEach((b) => { b.onclick = () => { m.remove(); resolve(b.dataset.a === 's'); }; });
    });
  }
  async function importar(files) {
    let lista = []; for (const f of files) lista.push(await classificar(f));
    /* [322ª] objetos (.obj/.mtl/.json de objeto) abrem direto a janela Importar objeto, já com os arquivos — o resto segue o caminho de sempre */
    const objetos = [].concat(...lista.filter((x) => x.ok && x.objeto).map((x) => x.extraidos || [x.f]));
    /* [322ª] fotos do ambiente em .json: direto no mapa aberto (FotoJson) */
    const fotos = lista.filter((x) => x.ok && x.foto);
    if (fotos.length && window.FotoJson) {
      const mapId = (window.MapView && MapView._map && MapView._map.id) || (window.DB && DB.getOrCreateSingleMap ? (await DB.getOrCreateSingleMap()).id : null);
      for (const x of fotos) { try { await FotoJson.importarArquivo(x.f, mapId); } catch (e) { if (window.Utils) Utils.toast('Falha ao importar ' + x.f.name + ': ' + (e && e.message || e), { type: 'danger' }); } }
      lista = lista.filter((x) => !(x.ok && x.foto));
      if (!lista.length && !objetos.length) return;
    }
    if (objetos.length && window.ImportarObjetoCard) {
      window.ImportarObjetoCard.open({ arquivos: objetos, onTestar: async (fs) => { const n = await window.ObjImport?.importFiles?.(fs); return n; } });
      lista = lista.filter((x) => !(x.ok && x.objeto));
      if (!lista.length) return;
    }
    const ir = await painel(lista); if (!ir) return;
    const sel = lista.filter((x) => x.ok).map((x) => x.f); if (!sel.length) return;
    const SV = window.SettingsView;
    if (!SV || typeof SV._importarArquivos !== 'function') { if (window.Utils) Utils.toast('O importador do app não carregou.', { type: 'danger' }); return; }
    await SV._importarArquivos({ target: { files: sel, value: '' } });
  }
  window.addEventListener('dragenter', (e) => { if (!temArquivos(e)) return; contador++; mostrarFaixa(true); });
  window.addEventListener('dragleave', (e) => { if (!temArquivos(e)) return; contador = Math.max(0, contador - 1); if (!contador) mostrarFaixa(false); });
  window.addEventListener('dragover', (e) => { if (!temArquivos(e)) return; e.preventDefault(); try { e.dataTransfer.dropEffect = 'copy'; } catch (er) { /* ignora */ } });
  window.addEventListener('drop', (e) => {
    contador = 0; mostrarFaixa(false);
    if (!temArquivos(e)) return;
    let files = [...(e.dataTransfer.files || [])];
    if (e.target && e.target.closest && e.target.closest('input[type=file]')) return;   /* [322ª] o navegador entrega ao campo de arquivo */
    e.preventDefault();
    if (!files.length || jaTratado(e, files)) return;
    /* [322ª] soltou imagem + outros arquivos em cima da Planta baixa: a imagem já virou forma lá (mapview) — aqui seguem só os outros */
    if (e.target && e.target.closest && e.target.closest('#map-canvas')) { const primeira = files.find((f) => (f.type || '').startsWith('image/')); if (primeira) files = files.filter((f) => f !== primeira); if (!files.length) return; }
    importar(files).catch((er) => { console.error('[importar arrastando]', er); if (window.Utils) Utils.toast('Falha ao importar: ' + (er && er.message || er), { type: 'danger' }); });
  });
  window.ImportarArrastando = { importar, classificar };
})();
