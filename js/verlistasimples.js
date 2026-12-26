/**
 * verlistasimples.js — Módulo separado (pedido do usuário, 26/08/2026: "O 'Ver lista
 * simples' deve ser uma função modular também, um código só para ele. Deve funcionar em
 * file:///") com TODA a janela "👁️ Ver lista simples" — antes vivia dentro de
 * settings.js (`SettingsView.showListaSimples`) — junto com os chips de "Partes de
 * informação em cada linha" (marcar/desmarcar e arrastar ⠿ pra reordenar).
 *
 * Dois jeitos de abrir esta janela:
 *  - Botão "👁️" na barra de cima (presente em toda tela) — usa a cópia leve do
 *    LocalBackup (patrimônio/tipo/descrição/setor, sem fotos, guardada no localStorage).
 *  - "Ver lista simples" de um ambiente específico, no Mapa (mapview.js) — passa
 *    `opts.items` com a lista REAL e completa daquele ambiente (direto do catálogo,
 *    IndexedDB via DB.getItemsByAmbiente), e `opts.titulo` com o nome do ambiente.
 *
 * Carregado como <script> comum (sem type="module") — o app roda direto de file:///, e
 * módulos ES6 (import/export) são bloqueados por CORS nesse protocolo. Mesmo padrão de
 * TODOS os outros arquivos do app (DB, Utils, Mapping, MapSelection, PhotoGrid,
 * AmbientePhotos...): um objeto global (`window.VerListaSimples`), carregado depois de
 * `utils.js`/`localbackup.js` (usados aqui) e antes de `app.js` no index.html.
 *
 * O arraste dos chips de "Partes de informação" usa a mesma técnica (FLIP com
 * requestAnimationFrame próprio, chip arrastado com posição própria grudada no cursor,
 * trava de nova troca até a animação anterior terminar, e — pedido do usuário, 26/08/2026:
 * "tem botões de comprimentos diferentes... o vizinho fica flipando pra um lado e outro" —
 * um "swap threshold" geométrico: só troca quando o cursor cruza a METADE do alvo no
 * sentido do movimento, não bastando "estar em cima" dele) já usada na janela "🗂️ Camadas"
 * do Mapa (mapview.js `_followDraggedLayerRow`/`_flipLayerRows`/`drag.lockedUntil`) — ver
 * comentários detalhados dentro de `show()` abaixo.
 */
const VerListaSimples = {
  /**
   * Mostra a lista simples (como no .txt) — `opts.items`: quando informado, usa esta
   * lista de itens (já carregada de DB, ex: DB.getItemsByAmbiente) em vez da cópia leve
   * do LocalBackup (usado pelo Mapa, que precisa da lista REAL e completa daquele
   * ambiente, não da rede de segurança global do LocalBackup, que só guarda o que passou
   * por pushItem e pode ficar incompleta). `opts.titulo`: rótulo do cabeçalho, quando
   * `items` é usado.
   */
  async show(opts = {}) {
    const list = (opts.items || LocalBackup.getAll()).slice()
      .sort((a, b) => (a.patrimonio || '').localeCompare(b.patrimonio || '', 'pt-BR', { numeric: true }));

    let { campos, organizarPorSetor } = await Utils.getTxtConfig();
    campos = campos.map((c) => ({ ...c })); // cópia local, editável, só salva quando muda de fato

    // CORRIGIDO (31/08/2026), pedido verbatim: "Sobre os patrimônios
    // duplicados, em qualquer lugar no app que houver a apresentação de
    // patrimônios, deve-se indicar visualmente quais estão duplicados."
    // Esta tela ainda não tinha nenhuma indicação — mesma fonte de verdade
    // usada em todo o resto do app (`DB.getDuplicatePatrimonios()`, ver
    // app.js/search.js/organizeview.js/etc.). Decisão de design: o `<pre>`
    // abaixo é `textContent` PURO (mesmo texto, caractere a caractere, que
    // vira o .TXT baixado por "📄 Baixar .TXT") — não dá pra colorir uma
    // palavra sem misturar HTML ali dentro, e mudar o CONTEÚDO do .txt em
    // si (ex.: inserindo um "⚠️" na frente de cada linha duplicada) alteraria
    // o formato do arquivo exportado, fora do escopo deste pedido. Por isso
    // a indicação aqui é um resumo separado (`#lb-dup-warn`), sem tocar no
    // texto/arquivo em si.
    const dupSet = await DB.getDuplicatePatrimonios();

    const modal = document.createElement('div');
    modal.className = 'modal-backdrop';
    modal.innerHTML = `
      <div class="modal-sheet">
        <div class="handle"></div>
        <!-- cadeado da seleção (fechado por padrão; a prévia é sempre selecionável) e filtro por tipo -->
        <div style="display:flex; align-items:flex-start; gap:6px">
          <h3 style="margin-top:0; flex:1">👁️ ${opts.titulo ? Utils.escapeHtml(opts.titulo) : 'Ver lista'} (${list.length} patrimônio(s))</h3>
          <button type="button" class="icon-btn sm" id="lb-trava363" title="" aria-pressed="false" style="flex:none"></button>
        </div>
        <p style="font-size:11.5px; color:var(--text-dim)">
          ${opts.items
            ? 'Lista completa deste ambiente, direto do catálogo — não é a cópia leve do LocalBackup.'
            : 'Cópia leve salva no localStorage deste aparelho (sem fotos) — independente do catálogo principal. Útil para conferir rapidinho o que já foi cadastrado, e para escolher como cada linha do .txt fica montada.'}
        </p>
        <div style="background:var(--bg-elev-2); border:1px solid var(--border); border-radius:10px; padding:10px; margin-bottom:10px">
          <div style="font-size:12px; font-weight:600; margin-bottom:6px">Partes de informação em cada linha (marque e arraste ⠿ para reordenar)</div>
          <div id="lb-campos" class="lb-campos-row"></div>
          <label style="display:flex; align-items:center; gap:8px; font-size:12.5px; margin-top:10px; padding-top:8px; border-top:1px solid var(--border)">
            <input type="checkbox" id="lb-organizar-setor" ${organizarPorSetor ? 'checked' : ''}>
            Organizar lista por setor / local (agrupa e ordena antes de montar, em vez da ordem de cadastro)
          </label>
        </div>
        <!-- "Deve ser possível selecionar os mapas de quais os patrimônios devem ficar na lista. Atualmente, acaba pegando de todos os mapas, sem poder selecioná-los um a um." -->
        <div id="lb-mapas352" style="display:none; background:var(--bg-elev-2); border:1px solid var(--border); border-radius:10px; padding:8px 10px; margin-bottom:10px">
          <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap; margin-bottom:4px"><b style="font-size:12px; flex:1">🗺️ Mapas na lista</b><button type="button" class="btn secondary sm" data-lbm="todos">Marcar todos</button><button type="button" class="btn secondary sm" data-lbm="nenhum">Desmarcar todos</button></div>
          <div id="lb-mapas352-l" style="display:flex; flex-wrap:wrap; gap:4px 12px; max-height:120px; overflow:auto; font-size:12.5px"></div>
        </div>
        <div style="display:flex; gap:6px; align-items:center; margin-bottom:8px; position:relative">
          <input type="text" id="lb-filter" placeholder="Filtrar por patrimônio, tipo, descrição ou setor…" style="flex:1; min-width:0">
          <button type="button" class="btn secondary sm" id="lb-tipos363" title="Escolher os TIPOS que entram na lista e no arquivo .txt (ex.: só Gabinete)" style="flex:none; white-space:nowrap">🏷️ Tipos ▾</button>
          <div id="lb-tipos363-pn" class="lb-tipos363-pn" style="display:none"></div>
        </div>
        <div id="lb-dup-warn" style="display:none; font-size:11.5px; color:#e6c8ff; background:rgba(199,125,255,.15); border:1px solid #c77dff; border-radius:6px; padding:4px 8px; margin-bottom:8px"></div>
        <div style="position:relative">
          <pre id="lb-list" class="lb-list363" style="max-height:40vh; overflow:auto; background:var(--bg-elev-2); border:1px solid var(--border); border-radius:10px; padding:10px; font-size:12px; line-height:1.6; white-space:pre-wrap; margin:0; font-family:monospace"></pre>
          <button type="button" class="icon-btn sm" id="lb-grande363" title="Abrir a prévia numa janela maior (redimensionável)" style="position:absolute; top:6px; right:14px; opacity:.85">⤢</button>
        </div>
        <div style="display:flex; gap:8px; margin-top:10px">
          <button class="btn secondary block" id="lb-download" title="Baixar esta lista como .txt, com os campos e a ordem escolhidos acima">📄 Baixar .TXT</button>
          <button class="btn block" id="lb-close" title="Fechar esta janela">Fechar</button>
        </div>
      </div>`;
    document.body.appendChild(modal);
    modal.addEventListener('mousedown', (e) => { if (e.target === modal) modal.remove(); });
    modal.querySelector('#lb-close').onclick = () => modal.remove();

    const pre = modal.querySelector('#lb-list');
    const camposBox = modal.querySelector('#lb-campos');

    const dupWarnEl = modal.querySelector('#lb-dup-warn');
    /* [352ª] escolha dos mapas (um a um): só aparece com a lista de mapas (botão 👁️ do cabeçalho) */
    const mapas = Array.isArray(opts.mapas) ? opts.mapas : null, SEM = '__sem_mapa__';
    const chaveMapa = (it) => (it.ambienteId && mapas && mapas.some((m) => m.id === it.ambienteId) ? it.ambienteId : SEM);
    const selM = new Set(VerListaSimples._mapas352 && mapas ? [...VerListaSimples._mapas352].filter((id) => id === SEM || mapas.some((m) => m.id === id)) : []);
    if (mapas && !selM.size) { mapas.forEach((m) => selM.add(m.id)); selM.add(SEM); }
    /* [363ª] filtro por TIPO (só os marcados vão para a prévia e para o .txt); os tipos desmarcados ficam lembrados nesta sessão */
    const tipoDe = (it) => String(it.tipo || '').trim() || '(sem tipo)';
    const foraT = VerListaSimples._tiposFora363 instanceof Set ? VerListaSimples._tiposFora363 : (VerListaSimples._tiposFora363 = new Set());
    const base = () => (mapas ? list.filter((it) => selM.has(chaveMapa(it))) : list).filter((it) => !foraT.has(tipoDe(it)));
    if (mapas) {
      const box = modal.querySelector('#lb-mapas352'), L = modal.querySelector('#lb-mapas352-l'); box.style.display = '';
      const cont = new Map(); list.forEach((it) => { const k = chaveMapa(it); cont.set(k, (cont.get(k) || 0) + 1); });
      const linhas = mapas.filter((m) => cont.get(m.id)).map((m) => [m.id, (window.Mapping && Mapping.displayName ? Mapping.displayName(m) : m.nome) || 'Mapa sem nome', cont.get(m.id)]);
      if (cont.get(SEM)) linhas.push([SEM, '(sem mapa)', cont.get(SEM)]);
      const desenhar = () => { L.innerHTML = linhas.map(([id, nome, n]) => `<label style="display:flex;gap:4px;align-items:center"><input type="checkbox" data-lbmid="${Utils.escapeHtml(id)}"${selM.has(id) ? ' checked' : ''}> ${Utils.escapeHtml(nome)} <span style="color:var(--text-dim)">(${n})</span></label>`).join('') || '<span style="color:var(--text-dim)">Nenhum patrimônio em mapa.</span>';
        L.querySelectorAll('[data-lbmid]').forEach((c) => { c.onchange = () => { if (c.checked) selM.add(c.dataset.lbmid); else selM.delete(c.dataset.lbmid); VerListaSimples._mapas352 = new Set(selM); renderPreview(modal.querySelector('#lb-filter').value); }; }); };
      box.querySelectorAll('[data-lbm]').forEach((b) => { b.onclick = () => { selM.clear(); if (b.dataset.lbm === 'todos') linhas.forEach(([id]) => selM.add(id)); VerListaSimples._mapas352 = new Set(selM); desenhar(); renderPreview(modal.querySelector('#lb-filter').value); }; });
      desenhar();
    }
    const h3 = modal.querySelector('h3');
    const renderPreview = (filtro) => {
      const q = (filtro || '').trim().toLowerCase(), list0 = base();
      if (h3 && mapas) h3.textContent = '👁️ ' + (opts.titulo || 'Ver lista') + ' (' + list0.length + ' de ' + list.length + ' patrimônio(s))';
      const filtered = q ? list0.filter((it) => `${it.patrimonio} ${it.tipo} ${it.descricao} ${it.setor}`.toLowerCase().includes(q)) : list0;
      try { setTimeout(() => { const g = modal._grande363; if (g && g.isConnected) g.querySelector('pre').textContent = pre.textContent; }, 0); } catch (e) { /* ignora */ }
      pre.textContent = filtered.length
        ? Utils.itemsToSimpleTxt(filtered, { campos, organizarPorSetor })
        : (list0.length ? 'Nada encontrado com esse filtro.' : (list.length ? 'Nenhum patrimônio nos mapas marcados.' : 'Nenhum item salvo ainda nesta lista local.'));
      // Ver comentário grande acima (setup do `dupSet`) — resumo à parte,
      // sem misturar com o texto puro do `<pre>`/.txt.
      const nDup = new Set(filtered.filter((it) => it.patrimonio && dupSet.has(it.patrimonio.trim())).map((it) => it.patrimonio.trim())).size;
      dupWarnEl.style.display = nDup ? '' : 'none';
      dupWarnEl.textContent = nDup ? `⚠️ ${nDup} número${nDup > 1 ? 's' : ''} de patrimônio duplicado${nDup > 1 ? 's' : ''} nesta lista (também aparece(m) em outro item do catálogo).` : '';
    };

    /** Lê a ordem final dos chips direto do DOM (pelo data-key de cada um) e
     *  reescreve o array local `campos` nessa ordem. */
    const commitCampoOrderFromDom = async () => {
      const orderedKeys = [...camposBox.children].map((c) => c.dataset.key);
      campos.sort((a, b) => orderedKeys.indexOf(a.key) - orderedKeys.indexOf(b.key));
      await Utils.setTxtConfig({ campos });
      renderPreview(modal.querySelector('#lb-filter').value);
    };

    // FLIP (First-Last-Invert-Play) + arraste-com-swap-threshold — modularizado (pedido do
    // usuário, 28/08/2026: "Modularize o flip dos botões que é usado atualmente em 'Ver
    // lista simples' de modo que seja possível usar seus atributos e métodos em outras
    // partes do código") em js/flip.js (`window.Flip.makeSortable`) — toda a técnica
    // (chip arrastado com posição própria grudada no cursor, FLIP das outras via
    // requestAnimationFrame, trava de tempo, swap threshold geométrico) foi extraída pra
    // lá; ver comentários detalhados nesse arquivo. Usado também pelo arraste de colunas
    // da "📋 Tabela" (table.js `_attachColDrag`).
    const camposSortable = Flip.makeSortable(camposBox, {
      itemSelector: '.lb-campo-chip',
      ignoreSelector: '.lb-campo-chk', // clicar no checkbox não deve iniciar arrasto
      draggingClass: 'lb-campo-chip-dragging',
      axis: 'auto', // fileira flex-wrap — decide linha-a-linha (mesmo comportamento de antes)
      onDrop: () => commitCampoOrderFromDom(),
    });

    const renderCampos = () => {
      camposBox.innerHTML = campos.map((c) => `
        <div class="lb-campo-chip" data-key="${Utils.escapeHtml(c.key)}" title="Arraste para reordenar">
          <span class="lb-campo-chip-handle">⠿</span>
          <label class="lb-campo-chip-label">
            <input type="checkbox" class="lb-campo-chk" ${c.ativo ? 'checked' : ''}>
            ${Utils.escapeHtml(Utils.TXT_CAMPO_LABELS[c.key] || c.key)}
          </label>
        </div>`).join('');

      camposBox.querySelectorAll('.lb-campo-chip').forEach((chip) => {
        const key = chip.dataset.key;
        chip.querySelector('.lb-campo-chk').onchange = async (e) => {
          const campo = campos.find((c) => c.key === key);
          if (campo) campo.ativo = e.target.checked;
          await Utils.setTxtConfig({ campos });
          renderPreview(modal.querySelector('#lb-filter').value);
        };
        camposSortable.attach(chip);
      });
    };

    renderCampos();
    renderPreview('');
    VerListaSimples._extras363(modal, { list, tipoDe, foraT, pre, render: () => renderPreview(modal.querySelector('#lb-filter').value) });
    modal.querySelector('#lb-filter').oninput = (e) => renderPreview(e.target.value);
    modal.querySelector('#lb-organizar-setor').onchange = async (e) => {
      organizarPorSetor = e.target.checked;
      await Utils.setTxtConfig({ organizarPorSetor });
      renderPreview(modal.querySelector('#lb-filter').value);
    };

    modal.querySelector('#lb-download').onclick = () => {
      Utils.downloadBlob(new Blob([Utils.itemsToSimpleTxt(base(), { campos, organizarPorSetor })], { type: 'text/plain;charset=utf-8' }), `lista-simples-${new Date().toISOString().replace(/[:.]/g, '-')}.txt`);
    };
  },

  /** [363ª] pedido verbatim: "No botão 'Ver lista simples' (botão de cabeçalho), a parte onde fica a prévia do texto deve poder ser
   *  selecionável. Deve ter um cadeado (assim como tem nas 'configurações 2D' e nas 'configurações 3D') para poder controlar a seleção de tudo
   *  que pode ser selecionável nessa janela. Por padrão, fica o cadeado fechado [...] O texto da prévia não conta nesse controle [...] coloque
   *  um botão dropdown em que é possível marcar/desmarcar checkbox dos tipos cadastradas [...] Assim só os patrimônios do tipo 'Gabinete' vão
   *  para o arquivo final. Na prévia do texto, deve ter um botão que, ao apertar, uma janela maior redimensionável e com botão de fechar
   *  aparece com o texto da prévia." */
  _extras363(modal, { list, tipoDe, foraT, pre, render }) {
    if (!document.getElementById('vls363-css')) {
      const st = document.createElement('style'); st.id = 'vls363-css';
      st.textContent = '.vls363-trava, .vls363-trava *:not(input):not(textarea):not(select){-webkit-user-select:none;user-select:none}'
        + '.vls363-trava .lb-list363, .vls363-trava .lb-list363 *, .lb-list363, .vls363-grande pre{-webkit-user-select:text!important;user-select:text!important;cursor:text}'
        + '.lb-tipos363-pn{position:absolute;right:0;top:calc(100% + 4px);z-index:5;width:min(320px,90vw);max-height:46vh;overflow:auto;background:var(--bg-elev-1,#171b21);border:1px solid var(--border,#333);border-radius:10px;padding:8px;box-shadow:0 10px 26px rgba(0,0,0,.45);font-size:12.5px}'
        + '.lb-tipos363-pn label{display:flex;gap:6px;align-items:center;padding:3px 4px;border-radius:6px;cursor:pointer}.lb-tipos363-pn label:hover{background:rgba(255,255,255,.06)}'
        + '.vls363-grande{position:fixed;left:6vw;top:7vh;width:min(900px,88vw);height:min(640px,82vh);min-width:300px;min-height:200px;resize:both;overflow:hidden;z-index:2147482400;display:flex;flex-direction:column;background:var(--bg-elev-1,#171b21);color:var(--text,#e8eaed);border:1px solid var(--border,#3a3f4a);border-radius:12px;box-shadow:0 18px 44px rgba(0,0,0,.55)}'
        + '.vls363-grande header{display:flex;gap:6px;align-items:center;padding:7px 10px;border-bottom:1px solid var(--border,#333);cursor:move}.vls363-grande header b{flex:1}'
        + '.vls363-grande pre{flex:1;margin:0;overflow:auto;padding:12px;font:13px/1.6 monospace;white-space:pre-wrap}';
      document.head.appendChild(st);
    }
    const sheet = modal.querySelector('.modal-sheet') || modal;
    /* cadeado */
    const tv = modal.querySelector('#lb-trava363');
    let aberto = false; try { aberto = localStorage.getItem('vls363-cadeado') === 'aberto'; } catch (e) { /* ignora */ }
    const pintar = () => { sheet.classList.toggle('vls363-trava', !aberto); tv.textContent = aberto ? '🔓' : '🔒'; tv.setAttribute('aria-pressed', aberto ? 'true' : 'false'); tv.title = aberto ? 'Seleção de texto LIGADA nesta janela (clique para travar). A prévia é sempre selecionável.' : 'Seleção de texto TRAVADA nesta janela (clique para liberar). A prévia continua selecionável.'; };
    tv.onclick = () => { aberto = !aberto; try { localStorage.setItem('vls363-cadeado', aberto ? 'aberto' : 'fechado'); } catch (e) { /* ignora */ } pintar(); };
    pintar();
    /* tipos */
    const bt = modal.querySelector('#lb-tipos363'), pn = modal.querySelector('#lb-tipos363-pn');
    const cont = new Map(); list.forEach((it) => { const t = tipoDe(it); cont.set(t, (cont.get(t) || 0) + 1); });
    const tipos = [...cont.keys()].sort((a, b) => a.localeCompare(b, 'pt-BR'));
    const rotulo = () => { const n = tipos.filter((t) => !foraT.has(t)).length; bt.textContent = '🏷️ Tipos' + (n < tipos.length ? ' (' + n + '/' + tipos.length + ')' : '') + ' ▾'; bt.classList.toggle('active', n < tipos.length); };
    const desenhar = () => {
      pn.innerHTML = '<div style="display:flex;gap:4px;margin-bottom:6px"><b style="flex:1">Tipos na lista</b><button type="button" class="btn secondary sm" data-t="todos">Todos</button><button type="button" class="btn secondary sm" data-t="nenhum">Nenhum</button></div>'
        + (tipos.map((t) => '<label><input type="checkbox" data-tipo="' + Utils.escapeHtml(t) + '"' + (foraT.has(t) ? '' : ' checked') + '> <span style="flex:1">' + Utils.escapeHtml(t) + '</span><span style="opacity:.6">' + cont.get(t) + '</span></label>').join('') || '<div style="opacity:.7">Nenhum tipo cadastrado.</div>');
    };
    bt.onclick = (e) => { e.stopPropagation(); const ab = pn.style.display === 'none'; pn.style.display = ab ? '' : 'none'; if (ab) desenhar(); };
    pn.addEventListener('click', (e) => { e.stopPropagation(); const b = e.target.closest('[data-t]'); if (!b) return; foraT.clear(); if (b.dataset.t === 'nenhum') tipos.forEach((t) => foraT.add(t)); desenhar(); rotulo(); render(); });
    pn.addEventListener('change', (e) => { const c = e.target.closest('[data-tipo]'); if (!c) return; if (c.checked) foraT.delete(c.dataset.tipo); else foraT.add(c.dataset.tipo); rotulo(); render(); });
    modal.addEventListener('mousedown', (e) => { if (pn.style.display !== 'none' && !pn.contains(e.target) && e.target !== bt) pn.style.display = 'none'; });
    rotulo();
    /* janela grande */
    modal.querySelector('#lb-grande363').onclick = () => {
      let g = modal._grande363; if (g && g.isConnected) { g.remove(); modal._grande363 = null; return; }
      g = document.createElement('div'); g.className = 'vls363-grande';
      g.innerHTML = '<header><b>👁️ Prévia da lista simples</b><button type="button" class="icon-btn sm" data-g="copiar" title="Copiar todo o texto">📋 Copiar</button><button type="button" class="icon-btn sm" data-g="x" title="Fechar">✕</button></header><pre></pre>';
      g.querySelector('pre').textContent = pre.textContent; document.body.appendChild(g); modal._grande363 = g;
      g.addEventListener('mousedown', (e) => e.stopPropagation());
      g.querySelector('[data-g="x"]').onclick = () => { g.remove(); modal._grande363 = null; };
      g.querySelector('[data-g="copiar"]').onclick = async () => { const t = g.querySelector('pre').textContent; try { await navigator.clipboard.writeText(t); Utils.toast('📋 Texto copiado.'); } catch (e) { const r = document.createRange(); r.selectNodeContents(g.querySelector('pre')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); Utils.toast('Texto selecionado — Ctrl+C para copiar.'); } };
      const cab = g.querySelector('header'); cab.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; const r = g.getBoundingClientRect(), ox = e.clientX - r.left, oy = e.clientY - r.top;
        const mv = (ev) => { g.style.left = Math.max(0, Math.min(innerWidth - 80, ev.clientX - ox)) + 'px'; g.style.top = Math.max(0, Math.min(innerHeight - 40, ev.clientY - oy)) + 'px'; };
        const up = () => { document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); }; document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up); });
      const obs = new MutationObserver(() => { if (!modal.isConnected) { g.remove(); obs.disconnect(); } }); obs.observe(document.body, { childList: true });
    };
  },
};
// Pedido do usuário, 26/08/2026: "O botão não está funcionando" — ERA ISTO. `const
// VerListaSimples = {...}` sozinho NÃO cria `window.VerListaSimples` (declaração de
// nível-topo com `const`/`let` fica no "escopo léxico global" do script, não vira
// propriedade do objeto `window` — só `var`/`function` de nível-topo viram). Chamadas
// dentro do PRÓPRIO arquivo (ex: `VerListaSimples.show()` sem `window.` na frente, em
// settings.js) enxergavam o objeto normalmente — só as chamadas de OUTRO arquivo escritas
// como `window.VerListaSimples?.show?.()` (mapview.js) é que silenciosamente não achavam
// nada (o `?.` engole o "undefined" sem erro nenhum — daí o botão "não fazer nada").
// Mesma convenção de TODOS os outros módulos do app (ver final de mapview.js
// `window.MapView = MapView`, settings.js `window.SettingsView = SettingsView`, unify.js
// `window.UnifyView = UnifyView`) — só esqueci de repetir aqui na hora de extrair este
// módulo. Essencial pra file:///: sem servidor/módulos ES6, é assim que um arquivo
// carregado via <script> comum expõe algo pros outros lerem.
window.VerListaSimples = VerListaSimples;
