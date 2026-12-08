/* ============================================================================================================================================
 * js/mapas-servidor-348.js — [348ª rodada] MAPA SIMPLES: ESCOLHER .json OU .js E GRAVAR DIRETO NA EXTENSÃO PELO SERVIDOR; MAPAS DO NAVEGADOR E
 * DO SERVIDOR LADO A LADO, COM SELO DE ORIGEM E CÓPIA NOS DOIS SENTIDOS (window.MapasServidor348)
 *
 * Pedidos (literais): "No mapa 2D, na janela 'Ferramentas', em 'Mapa simples', ao clicar nos botões 'Baixar navegável' e 'Baixar lowpoly
 * extremo', deve aparecer uma janela para escolher se deseja baixar o json ou o js. Especificamente quando o app estiver rodando em um
 * servidor, deve ser possível guardar diretamente na pasta da extensão (atualizando os arquivos necessários para carregar aquele novo mapa na
 * extensão de navegador). [...] Ao rodar por um servidor, os mapas que estão guardados no IndexedDB acabam não aparecendo. Eles devem aparecer
 * com uma flag de onde vieram (do IndexedDB (do navegador) ou da pasta do servidor storage (do app)). Os que vierem do navegador deve ter uma
 * opção para guardar no servidor (pasta storage). E mapas que estão no servidor (pasta storage) deve ter uma opção para guardar no navegador
 * (IndexedDB), ou seja, vice versa, funcionando nos dois sentidos."
 *
 * O que faz:
 *   • 🧊 Mapa simples › Baixar (navegável, lowpoly extremo, completo e "completo como está"): uma janela pergunta — 📄 .json (para abrir no
 *     visualizador ou guardar), 📜 .js (o arquivo que a extensão carrega, para a pasta extensoes/extensao-znuny/mapas), os dois, ou — com o app
 *     aberto por um servidor do app — 💾 "Gravar direto na extensão": o servidor grava mapas/if-navegavel.js (ou if-extremo / if-completo) da
 *     extensão do Znuny (e o navegável também na 2ª extensão); o visualizador já carrega esses nomes, então basta recarregar a extensão.
 *     (Objetos 3D já tinham o equivalente: "Instalar no app" grava o modelo em assets/modelos e atualiza o manifesto — ação instalar-objeto.)
 *   • Janela 🗺️ Mapas: cada mapa ganha o selo de onde está — 🌐 navegador (IndexedDB) e/ou 📁 servidor (pasta storage) — e o botão
 *     "⬆📁 Guardar no servidor"; embaixo, "📁 Só no servidor" lista os mapas da pasta storage que não estão no navegador, com
 *     "⬇🌐 Guardar no navegador" (e abrir). Observação: o IndexedDB é separado por endereço — o que foi guardado abrindo o app por
 *     file:/// fica no navegador "do file:///"; para trazê-lo, abra por file:/// e use "⬆📁 Guardar no servidor" (com o endereço do servidor em
 *     Configurações › Servidor e rede), depois "⬇🌐 Guardar no navegador" aqui.
 * JavaScript global puro; funciona em file:/// (só baixar) e por servidor.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.MapasServidor348) return;
  const SV = () => window.ServidorApp;
  const temServidor = () => !!(SV() && SV().url);
  const toast = (m, t, d) => { try { Utils.toast(m, { type: t || 'info', duration: d || 4500 }); } catch (e) { console.log(m); } };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const salvar = (arq, txt, tipo) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: tipo })); a.download = arq; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2500); };

  /* ── janela de escolha ── */
  function escolher(ms, rotulo) {
    const MS = window.MapaSimples342; if (!ms || !MS) return;
    const nome = String(ms.nome || 'mapa').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40).replace(/^-|-$/g, '') || 'mapa';
    const js = MS.comoJs(ms), arqJson = nome + '-simples-' + ms.modo + '.json', idExt = js.nome.replace(/\.js$/, '');
    const fundo = document.createElement('div'); fundo.className = 'modal-backdrop'; fundo.style.zIndex = '10080';
    fundo.innerHTML = '<div class="modal-sheet" style="max-width:520px"><h3 style="margin:4px 0 6px">🧊 Baixar o mapa simples — ' + esc(rotulo || ms.modo) + '</h3>'
      + '<p style="font-size:13px;opacity:.85;margin:0 0 10px">' + (ms.estatisticas ? (ms.estatisticas.caixasPerto + ms.estatisticas.caixasLonge) + ' caixas em ' + ms.predios.length + ' prédio(s). ' : '') + 'Qual arquivo?</p>'
      + '<div style="display:grid;gap:6px">'
      + '<button type="button" class="btn" data-a="json" style="text-align:left">📄 .json — ' + esc(arqJson) + '<br><small style="opacity:.8;line-height:1.4">Os dados do mapa. Usado ao <b>importar</b>: extensão do Znuny (aba Mapa › "Importar mapa…"), assistente "Requisitar serviços" (⚙ › "Importar mapa…") e o visualizador leve aberto sozinho. Bom para guardar, mandar por e-mail ou abrir sem mexer na pasta da extensão.</small></button>'
      + '<button type="button" class="btn" data-a="js" style="text-align:left">📜 .js — ' + esc(js.nome) + '<br><small style="opacity:.8;line-height:1.4">O mapa <b>embutido</b> na extensão: o arquivo que ela carrega sozinha ao abrir. Vai na pasta <code>extensoes\\extensao-znuny\\mapas</code> (e, o navegável, também em <code>extensao-requisitar-servicos\\mapas</code>), no lugar do que está lá; depois recarregue a extensão (chrome://extensions › ↻). Também entra no pacote do servidor Znuny.</small></button>'
      + '<button type="button" class="btn secondary" data-a="os2">Os dois</button>'
      + (temServidor() ? '<button type="button" class="btn" data-a="ext" style="background:var(--accent,#4f8cff);color:#fff">💾 Gravar direto na extensão (servidor)<br><small style="opacity:.85">grava mapas/' + esc(js.nome) + ' na pasta da extensão; depois é só recarregar a extensão</small></button>' : '<p style="font-size:12px;opacity:.7;margin:4px 0 0">Com o app aberto por um servidor do app (iniciar-servidor), aparece também "💾 Gravar direto na extensão".</p>')
      + '<button type="button" class="btn secondary sm" data-a="x">Cancelar</button></div></div>';
    document.body.appendChild(fundo);
    fundo.addEventListener('click', async (e) => {
      if (e.target === fundo) { fundo.remove(); return; } const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
      if (a === 'x') { fundo.remove(); return; }
      if (a === 'json' || a === 'os2') salvar(arqJson, JSON.stringify(ms), 'application/json');
      if (a === 'js' || a === 'os2') setTimeout(() => salvar(js.nome, js.texto, 'text/javascript'), a === 'os2' ? 600 : 0);
      if (a === 'ext') {
        b.disabled = true; b.textContent = '⏳ Gravando…';
        try { const r = await SV().post({ acao: 'gravar-extensao', id: idExt, texto: js.texto }, { prazo: 180000 }); if (r && r.ok) toast('💾 Gravado na extensão: ' + (r.arquivos || []).join(', ') + '. Recarregue a extensão (chrome://extensions › ↻) para ver.', 'success', 9000); else toast('Não deu para gravar na extensão: ' + ((r && r.erro) || 'erro do servidor'), 'error', 8000); }
        catch (er) { toast('Não deu para gravar na extensão: ' + er.message, 'error', 8000); }
      }
      fundo.remove();
    });
    return fundo;
  }
  function instalarBaixar() {
    const J = window.MapaSimplesJanela342; if (!J || !J.baixar || J.baixar._e348) return !!(J && J.baixar && J.baixar._e348);
    J.baixar = function (modo) { const ms = J._gerar && J._gerar(modo); if (!ms) { toast('Abra um mapa na Planta baixa antes.', 'warn'); return null; } escolher(ms, { navegavel: 'navegável', extremo: 'lowpoly extremo', completo: 'completo' }[modo] || modo); return { escolha: true }; };
    J.baixar._e348 = true;
    /* "📦 Baixar completo como está": também pela janela de escolha */
    const C = window.MapaComoEsta347;
    if (C && C.baixarComoEsta && !C._e348) { C._e348 = true; C._escolher348 = escolher; }
    return true;
  }
  let n0 = 0; const iv0 = setInterval(() => { if (instalarBaixar() || ++n0 > 300) clearInterval(iv0); }, 400);

  /* ── janela 🗺️ Mapas: origem e cópia nos dois sentidos ── */
  let cache = null, cacheT = 0;
  async function mapasServidor() {
    if (!temServidor()) return null; if (cache && Date.now() - cacheT < 5000) return cache;
    try { const r = await SV().post({ acao: 'listar-mapas' }, { prazo: 15000 }); cache = r && r.ok ? r.mapas || [] : null; } catch (e) { cache = null; } cacheT = Date.now(); return cache;
  }
  const slugId = (id) => String(id || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9_-]+/g, '-').slice(0, 40);
  async function marcar(lista) {
    if (lista._m348) return; lista._m348 = true;
    const srv = await mapasServidor(), DB = window.DB; const naNav = await DB.getAllMaps();
    const noSrv = (id) => !!(srv && srv.some((m) => m.id === id || slugId(m.id) === slugId(id)));
    lista.querySelectorAll('.map-switch-row').forEach((row) => {
      const id = (row.querySelector('[data-id]') || {}).dataset ? row.querySelector('[data-id]').dataset.id : null; if (!id || row.querySelector('.ms348')) return;
      const sel = document.createElement('span'); sel.className = 'ms348'; sel.style.cssText = 'font-size:11px;opacity:.85;white-space:nowrap';
      sel.textContent = '🌐' + (noSrv(id) ? ' 📁' : ''); sel.title = 'Está em: 🌐 navegador (IndexedDB)' + (noSrv(id) ? ' e 📁 servidor (pasta storage)' : '');
      row.insertBefore(sel, row.querySelector('.map-switch-export') || null);
      if (temServidor()) {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'icon-btn sm ms348-up'; b.textContent = '⬆📁'; b.title = 'Guardar este mapa no servidor (pasta storage)';
        b.addEventListener('click', async (e) => { e.stopPropagation(); b.disabled = true; try { const m = await DB.getMap(id), json = JSON.stringify(m); const r = await SV().post(SV()._ap ? SV()._ap({ acao: 'salvar-mapa', id, nome: m.nome || 'mapa', hash: '', mapaJson: json }) : { acao: 'salvar-mapa', id, nome: m.nome || 'mapa', hash: '', mapaJson: json }, { prazo: 180000 }); toast(r && r.ok ? '📁 Guardado no servidor: ' + (r.arquivo || '') : 'Não deu: ' + ((r && r.erro) || 'erro'), r && r.ok ? 'success' : 'error'); cache = null; sel.textContent = '🌐 📁'; } catch (er) { toast('Não deu: ' + er.message, 'error'); } b.disabled = false; });
        row.insertBefore(b, sel.nextSibling);
      }
    });
    if (!srv) return;
    const ids = new Set(naNav.map((m) => slugId(m.id))), so = srv.filter((m) => !ids.has(slugId(m.id)));
    if (!so.length) return;
    const box = document.createElement('div'); box.className = 'ms348-so'; box.style.cssText = 'margin-top:10px;padding-top:8px;border-top:1px dashed var(--border,#3a414b)';
    box.innerHTML = '<div style="font-weight:600;margin-bottom:6px">📁 Só no servidor (pasta storage)</div>' + so.map((m) => '<div class="map-switch-row" style="display:flex;align-items:center;gap:6px;padding:8px 10px;border:1px solid var(--border);border-radius:10px;margin-bottom:6px"><span style="flex:1">' + esc(m.nome || m.arquivo) + ' <span style="opacity:.6;font-size:11px">📁 ' + Math.round((m.bytes || 0) / 1024) + ' KB</span></span><button type="button" class="btn sm" data-arq="' + esc(m.arquivo) + '" title="Copiar este mapa para o navegador (IndexedDB) e abri-lo">⬇🌐 Guardar no navegador</button></div>').join('');
    lista.appendChild(box);
    box.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-arq]'); if (!b) return; b.disabled = true; b.textContent = '⏳';
      try {
        const r = await SV().post({ acao: 'ler-mapa', arquivo: b.dataset.arq }, { prazo: 180000 }); if (!r || !r.ok) throw new Error((r && r.erro) || 'erro');
        const j = JSON.parse(r.texto), m = (j.maps || [j])[0]; if (!m || !m.id) throw new Error('arquivo sem mapa');
        await DB.saveMap(m, { immediate: true }); toast('🌐 "' + (m.nome || 'mapa') + '" guardado no navegador.', 'success'); b.textContent = '✓ No navegador';
      } catch (er) { toast('Não deu: ' + er.message, 'error'); b.disabled = false; b.textContent = '⬇🌐 Guardar no navegador'; }
    });
  }
  setInterval(() => { const l = document.getElementById('map-switch-list'); if (!l || !l.children.length) return; if ([...l.querySelectorAll(':scope > .map-switch-row')].some((r) => !r.querySelector('.ms348'))) { l._m348 = false; const v = l.querySelector('.ms348-so'); if (v) v.remove(); } if (!l._m348) marcar(l).catch(() => { /* ignora */ }); }, 500);
  window.MapasServidor348 = { escolher, mapasServidor, marcar };
})();
