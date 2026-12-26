/**
 * search.js — Janela de busca dedicada: ao encontrar um item, mostra o
 * flashcard com as informações + a posição espacial (planta 2D) no mapa
 * montado durante a catalogação. Ao buscar outro item, transição suave
 * (x,y) até a nova posição. A busca só pesquisa e exibe os resultados (em
 * lista) + a posição 2D do item selecionado — o antigo alternador "2D/3D"
 * (que também permitia abrir aqui o visualizador 3D em primeira pessoa) foi
 * removido a pedido do usuário; o "Ver em 3D" continua disponível normalmente
 * a partir da tela Mapa (ver js/mapview.js, App.openView3D).
 */

const SearchView = {
  _container: null,
  _renderer2d: null,
  _currentItem: null,
  _mapsCache: {},
  _query: '',
  // NOVO (03/09/2026), pedido verbatim (item 4): "Deve poder escolher se vai
  // ser 2D ou 3D a visualização." — lembrado entre buscas nesta mesma
  // sessão (não persistido no banco — decisão de UX: escolha rápida, não
  // uma configuração permanente como as de ⚙️).
  _viewMode: '2d',
  // NOVO (03/09/2026) — controla se a lista de sugestões está "recolhida"
  // (ver item 4: "ao clicar em uma das sugestões de busca, ela preenche o
  // campo de busca. E as sugestões são recolhidas."). `true` = recolhida.
  _suggestionsCollapsed: false,

  async mount(container) {
    this._container = container;
    container.innerHTML = `
      <div class="search-shell">
        <div class="search-top" style="display:flex; gap:8px; align-items:center">
          <input type="search" id="srch-input" placeholder="Patrimônio, descrição, setor — ou objeto do mapa por nome, IP, MAC…" autofocus title="Busca itens catalogados (patrimônio, descrição, tipo, setor) e, nos mapas, objetos (PC, monitor, projetor, impressora…), salas, prédios, pastas e camadas pelo nome, tipo, IP, MAC, nome na rede ou qualquer texto guardado no objeto" value="${Utils.escapeHtml(this._query)}" style="flex:1">
          <!-- NOVO (03/09/2026), pedido verbatim (item 4): "Deve poder
               escolher se vai ser 2D ou 3D a visualização." -->
          <div class="seg-toggle" id="srch-viewmode" style="display:flex; border:1px solid var(--border); border-radius:8px; overflow:hidden; flex:none">
            <button type="button" class="btn secondary sm" id="srch-viewmode-2d" style="border-radius:0">2D</button>
            <button type="button" class="btn secondary sm" id="srch-viewmode-3d" style="border-radius:0">3D</button>
          </div>
        </div>
        <div class="search-results" id="srch-results"></div>
        <div class="search-stage" id="srch-stage">
          <canvas id="srch-canvas" style="width:100%;height:100%;display:block"></canvas>
          <div id="srch-empty" class="empty-state" style="position:absolute; inset:0; display:flex; flex-direction:column; align-items:center; justify-content:center;">
            <div class="ic">🔎</div>Busque um item para ver sua posição no mapa.
          </div>
        </div>
      </div>
    `;

    // Ícone do item (sem foto) desenhado em SVG na hora — ver avatar.js.
    this._iconState = await Avatar.loadIconState();

    const canvas = container.querySelector('#srch-canvas');
    // [301ª] MUDADO — pedido verbatim: "Se a 'Planta baixa' não for selecionada, então, o app fica só com o modo de
    // operação 'Conferência de patrimônios' [...] o 2D e 3D também ficariam de fora." — sem a Planta baixa
    // (Map2DRenderer é do mapview.js) a busca fica só com a lista e o cartão do item: sem prévia do mapa e sem 2D/3D.
    if (window.ModulosApp && !window.ModulosApp.tem('planta')) {
      this._renderer2d = null;
      canvas.style.display = 'none';
      // [302ª] com o 3D (e sem a Planta baixa) fica só o botão "3D", que leva o item para o Ver em 3D
      if (window.ModulosApp.tem('ver3d')) { container.querySelector('#srch-viewmode-2d').style.display = 'none'; this._viewMode = '3d'; }
      else container.querySelector('#srch-viewmode').style.display = 'none';
      const vazio = container.querySelector('#srch-empty');
      if (vazio) vazio.innerHTML = '<div class="ic">🔎</div>Busque um item para ver os dados dele.';
    } else {
      this._renderer2d = new Map2DRenderer(canvas);
      // [302ª] sem o 3D, a prévia 2D fica sem o botão "3D"
      if (window.ModulosApp && !window.ModulosApp.tem('ver3d')) { container.querySelector('#srch-viewmode').style.display = 'none'; this._viewMode = '2d'; }
    }
    // [26/09/2026] NOVO -- pedido verbatim: "o mapa 2D, que aparece logo em
    // baixo da entrada de busca, fica travado não dando para movê-lo." Esta
    // prévia nunca teve NENHUM fio de pan/zoom (confirmado por busca no
    // arquivo inteiro) -- só `animateTo` (mapview.js) move a câmera, e só
    // sozinha, ao selecionar um item. Adaptado o padrão mínimo já usado em
    // `OrganizeView._wireGridLiveMap` (organizeview.js) -- que já resolve a
    // mesma necessidade (arrastar pra fazer pan + roda do mouse ancorada no
    // cursor pra zoom, sobre um `Map2DRenderer` isolado) -- em vez do
    // `MapView._attachPanZoom`, gigante e amarrado a estado só do Mapa.
    if (this._renderer2d) this._wireCanvasPanZoom(canvas, this._renderer2d); // [301ª] sem renderer numa versão sem a Planta baixa

    // NOVO (03/09/2026), pedido verbatim (item 4): "Inserir um novo item de
    // busca ou refazer a mesma (tirar algum caractere e colocar o mesmo de
    // novo), faz as sugestões aparecerem (se houver)." — QUALQUER digitação
    // (mesmo resultando no mesmo texto de antes, ex.: apagar 1 caractere e
    // digitar de novo) reabre a lista recolhida por um clique de sugestão
    // anterior; `_doSearch` decide sozinho se sobra algo pra mostrar.
    container.querySelector('#srch-input').addEventListener('input', Utils.debounce((e) => {
      this._suggestionsCollapsed = false;
      this._doSearch(e.target.value);
    }, 200));
    // NOVO (04/09/2026), pedido verbatim (item 6): "No 'Buscar', se na busca
    // aparecer apenas um item como sugestão e der ENTER, então, é o mesmo
    // que clicar na sugestão." — só age quando sobra EXATAMENTE 1 linha na
    // lista de resultados (`#srch-results .search-result-row[data-id]`);
    // com 0 ou 2+ linhas, Enter não faz nada (não há "a sugestão" única pra
    // escolher sozinho). Dispara o MESMO clique de sempre (`_pickSuggestion`
    // — preenche o campo, recolhe a lista, segue pro fluxo normal de
    // seleção), nunca um atalho separado que pudesse divergir do clique.
    container.querySelector('#srch-input').addEventListener('keydown', (e) => {
      if (e.key !== 'Enter') return;
      const rows = this._container?.querySelectorAll('#srch-results .search-result-row[data-id], #srch-results .search-result-row[data-obj340]');   /* [340ª] + resultados "nos mapas" */
      if (rows && rows.length === 1) { e.preventDefault(); rows[0].click(); }
    });

    this._updateViewModeButtons();
    // ATUALIZADO (07/09/2026), pedido verbatim: "No 'Buscar', a apresentação
    // da busca deve ser feita ao clicar no botão 2D e 3D, não somente quando
    // for clicado na sugestão de busca." -- antes, clicar em "2D"/"3D" só
    // trocava a cor do botão (`_updateViewModeButtons`) e ficava esperando o
    // usuário clicar de novo numa sugestão pra, só aí, mostrar o item na
    // visualização escolhida -- ou seja, trocar de 2D pra 3D com um item JÁ
    // selecionado não fazia NADA visível até re-clicar na lista. Agora, se
    // já há um item selecionado (`_currentItem`), o próprio clique no botão
    // 2D/3D já reapresenta ELE MESMO no modo recém-escolhido (mesmo funil de
    // sempre, `_selectItem` -- reaproveita o `verNoMapa3D`/prévia 2D, sem
    // duplicar lógica); sem item selecionado ainda, o clique só troca o modo
    // mesmo (comportamento de sempre, nada pra apresentar ainda).
    container.querySelector('#srch-viewmode-2d').onclick = () => {
      this._viewMode = '2d';
      this._updateViewModeButtons();
      if (this._currentItem) this._selectItem(this._currentItem.id);
      else if (this._atualObj340) this._pickObj340(this._atualObj340);   /* [340ª] o achado "nos mapas" também é reapresentado ao trocar 2D/3D */
    };
    container.querySelector('#srch-viewmode-3d').onclick = () => {
      this._viewMode = '3d';
      this._updateViewModeButtons();
      if (this._currentItem) this._selectItem(this._currentItem.id);
      else if (this._atualObj340) this._pickObj340(this._atualObj340);   /* [340ª] o achado "nos mapas" também é reapresentado ao trocar 2D/3D */
    };

    // Restaura o estado da busca ao voltar para esta aba (query, resultados e
    // item selecionado) — sem isso, trocar de aba e voltar reiniciava a busca
    // do zero.
    if (this._query) this._doSearch(this._query);
    // [26/09/2026] CORRIGIDO -- pedido verbatim: "ao clicar em 'Sair do
    // 3D', acaba voltando para o 'Ver em 3D' em um loop." CAUSA RAIZ: esta
    // restauração chamava `_selectItem` incondicionalmente ao remontar a
    // aba -- e isso também acontecia quando `App.closeView3D()` remontava
    // 'Buscar' como tela de retorno (ver app.js). Com `_viewMode` ainda
    // '3d' (nunca resetado ao sair do 3D), a própria restauração
    // reexecutava o bloco que chama `App.verNoMapa3D`, reabrindo o 3D --
    // um loop fechado 'Sair do 3D' <-> 'Ver em 3D'. Corrigido: a
    // restauração passa `{ isRestore: true }`, que `_selectItem` usa pra
    // NUNCA navegar de volta pro 3D nesta chamada (só mostra o flashcard e
    // deixa a prévia 2D pronta por baixo).
    if (this._currentItem) await this._selectItem(this._currentItem.id, { isRestore: true });

    this._running = true;
    this._loop();
    SyncModule.pull().catch(() => {}); // puxa o que outros aparelhos catalogaram, se houver servidor configurado
  },

  unmount() {
    this._running = false;
    this._container = null;
  },

  /** [26/09/2026] NOVO -- pan (arrastar) + zoom (roda do mouse, ancorado no
   *  cursor) para a prévia 2D embutida (`#srch-canvas`). Padrão adaptado de
   *  `OrganizeView._wireGridLiveMap` (organizeview.js): mutua diretamente
   *  `renderer.view.{cx,cy,zoom}` -- o mesmo objeto que `animateTo` já usa
   *  --, convertendo delta de tela pra pixels INTERNOS do canvas via
   *  `getBoundingClientRect()` (funciona igual mesmo se o CSS redimensionar
   *  o canvas). Sem `baseZoom` aqui (esta prévia não tem um "zoom de
   *  encaixe" calculado como a miniatura do Organizar) -- usa limites fixos
   *  de px-por-metro, generosos o bastante pra qualquer planta baixa
   *  catalogada. */
  _wireCanvasPanZoom(canvas, renderer) {
    const ZOOM_MIN = 4, ZOOM_MAX = 400;
    let dragging = false, lastX = 0, lastY = 0;
    canvas.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      dragging = true;
      lastX = e.clientX; lastY = e.clientY;
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const view = renderer.view;
      const rect = canvas.getBoundingClientRect();
      const dx = (e.clientX - lastX) * (canvas.width / rect.width);
      const dy = (e.clientY - lastY) * (canvas.height / rect.height);
      lastX = e.clientX; lastY = e.clientY;
      view.cx -= dx / view.zoom;
      view.cy -= dy / view.zoom;
    });
    const endDrag = () => { dragging = false; };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      const view = renderer.view;
      const rect = canvas.getBoundingClientRect();
      const sx = (e.clientX - rect.left) * (canvas.width / rect.width);
      const sy = (e.clientY - rect.top) * (canvas.height / rect.height);
      const worldBefore = renderer.screenToWorld(sx, sy);
      view.zoom = Utils.clamp(view.zoom * (e.deltaY > 0 ? 0.9 : 1.1), ZOOM_MIN, ZOOM_MAX);
      view.cx = worldBefore.x - (sx - canvas.width / 2) / view.zoom;
      view.cy = worldBefore.y - (sy - canvas.height / 2) / view.zoom;
    }, { passive: false });
  },

  _loop() {
    const step = () => {
      if (!this._running) return;
      /* [378ª] a prévia do mapa era redesenhada 60× por segundo mesmo parada (60 % da CPU desta tela). Agora: quadro a quadro enquanto a vista
         muda (voo até o item, arrastar, roda) e até 1,5 s depois do último gesto; parada, 2× por segundo (relógios, imagens que chegam). */
      const R = this._renderer2d, v = R && R.view, cv = R && R.canvas, ass = v ? v.cx + '|' + v.cy + '|' + v.zoom + '|' + (v.rot || 0) + '|' + (cv ? cv.width + 'x' + cv.height : '') + '|' + (R.map ? R.map.id : '') : '', t = performance.now();
      const mexe = ass !== this._ass378; this._ass378 = ass;
      if (R && (mexe || !window.Repouso378 || t - Repouso378.ultimoGesto() < 1500 || t - (this._des378 || 0) > 450)) { this._des378 = t; R.render(); }
      if (window.Repouso378 && !mexe) Repouso378.quadroPreguicoso(step, 500); else requestAnimationFrame(step);
    };
    step();
  },

  /** NOVO (03/09/2026) — reflete `_viewMode` nos botões 2D/3D (ver mount). */
  _updateViewModeButtons() {
    // NOTA (03/09/2026): sem classe CSS dedicada pra "selecionado" nesta
    // rodada (css/style.css não fazia parte do escopo tocado) — estilo
    // inline simples (mesma cor de destaque `--accent` já usada no resto
    // do app) só pra indicar visualmente qual dos dois está ativo.
    const b2 = this._container?.querySelector('#srch-viewmode-2d');
    const b3 = this._container?.querySelector('#srch-viewmode-3d');
    const on = 'background:var(--accent,#4a9eff); color:#fff; border-radius:0';
    const off = 'border-radius:0';
    if (b2) b2.style.cssText = this._viewMode === '2d' ? on : off;
    if (b3) b3.style.cssText = this._viewMode === '3d' ? on : off;
  },

  async _doSearch(query) {
    this._query = query;
    const list = this._container.querySelector('#srch-results');
    // NOVO (03/09/2026), pedido verbatim (item 4): "ao clicar em uma das
    // sugestões de busca [...] as sugestões são recolhidas" — enquanto
    // recolhida (até a próxima digitação, ver listener 'input' em mount),
    // a lista fica vazia mesmo que ainda haja resultados pra mostrar.
    if (this._suggestionsCollapsed) { list.innerHTML = ''; return; }
    const results = container_safe(this._container) ? await DB.searchItems(query, { limit: 60 }) : [];
    if (!query.trim()) { list.innerHTML = ''; return; }
    /* [340ª] "Nos botões de busca que tem no app (rodapé do app e na tela 'Ver em 3D' [...]) deve ser simples buscar um gabinete (pc), monitor, projetor, impressora, sala, prédio pelo número de ip, mac, nome, alguma característica que tenha no objeto": além dos patrimônios, a aba Buscar procura nos objetos, salas, prédios, pastas e camadas de TODOS os mapas gravados (js/busca-geral.js). */
    let obj340 = { total: 0, linhas: [] };
    try { if (window.BuscaGeral340 && (!window.ModulosApp || window.ModulosApp.tem('planta') || window.ModulosApp.tem('ver3d'))) obj340 = await BuscaGeral340.buscarEmTodos(query, { limite: 60 }); } catch (e) { console.warn('[Buscar] objetos dos mapas:', e); }
    if (query !== this._query) return;   /* chegou uma consulta mais nova enquanto esta procurava */
    this._obj340 = obj340.linhas;
    const htmlObj340 = () => {
      if (!obj340.linhas.length) return '';
      let h = `<div class="search-count-281" style="padding:6px 10px;font-size:12px;color:var(--text-dim);position:sticky;top:0;background:var(--bg,#111);z-index:1">🗺️ Nos mapas: ${obj340.total} resultado${obj340.total === 1 ? '' : 's'}${obj340.total > obj340.linhas.length ? ' (mostrando ' + obj340.linhas.length + ')' : ''} — objetos, salas, prédios, pastas e camadas</div>`;
      obj340.linhas.forEach((l, i) => { h += `
      <div class="search-result-row" data-obj340="${i}" title="Clique para ver no mapa (2D ou 3D, conforme o seletor acima)">
        <span class="thumb-svg" style="font-size:24px;display:flex;align-items:center;justify-content:center;width:40px;height:40px">${Utils.escapeHtml(l.e.icone)}</span>
        <div style="flex:1">
          <div style="font-weight:600; font-size:13.5px">${Utils.escapeHtml(l.e.rotulo)}</div>
          <div style="font-size:11.5px; color:var(--text-dim)">${Utils.escapeHtml(l.sub)}</div>
          <div style="font-size:10.5px; color:var(--text-dim)">🗺️ ${Utils.escapeHtml(l.map.nome || 'Mapa')}</div>
        </div>
        <span class="badge">📍 no mapa</span>
      </div>`; });
      return h;
    };
    const ligarObj340 = () => { list.querySelectorAll('.search-result-row[data-obj340]').forEach((row) => { row.onclick = () => this._pickObj340(this._obj340[+row.dataset.obj340]); }); };
    if (results.length === 0) { list.innerHTML = (obj340.linhas.length ? '' : `<div class="search-count-281" style="padding:6px 10px;font-size:12px;color:var(--text-dim)">🔎 0 resultados para “${Utils.escapeHtml(query.trim())}”</div><div class="search-result-row">Nenhum item encontrado.</div>`) + htmlObj340(); ligarObj340(); return; }
    /* [281ª] "Deve aparecer o número de resultados encontrados para a pesquisa feita": a lista mostra até 60; o total vem de uma 2ª consulta sem limite
       (só quando bateu no limite) */
    let total281 = results.length;
    if (results.length >= 60) { try { total281 = (await DB.searchItems(query, { limit: 1e9 })).length; } catch (e) { total281 = results.length; } }
    // Duplicado = o patrimônio deste item também aparece em outro item em
    // QUALQUER lugar do catálogo (não só nestes resultados) — mesmo conceito
    // usado na tabela, no detalhe do item e nos orbs (ver DB.getDuplicatePatrimonios).
    const dupSet = await DB.getDuplicatePatrimonios();

    // Agrupa por número de patrimônio: se vários aparelhos catalogaram o MESMO
    // patrimônio, nenhum é descartado — todos ficam numa lista sob o mesmo
    // cabeçalho, cada um mostrando de qual aparelho veio.
    const groups = new Map();
    results.forEach((it) => {
      const key = (it.patrimonio || '').trim().toLowerCase() || `__sem-patrimonio__${it.id}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(it);
    });

    let html = `<div class="search-count-281" style="padding:6px 10px;font-size:12px;color:var(--text-dim);position:sticky;top:0;background:var(--bg,#111);z-index:1">🔎 ${total281} resultado${total281 === 1 ? '' : 's'} encontrado${total281 === 1 ? '' : 's'} para “${Utils.escapeHtml(query.trim())}”${total281 > results.length ? ' (mostrando os ' + results.length + ' primeiros)' : ''}</div>`;
    for (const itens of groups.values()) {
      if (itens.length > 1) {
        html += `<div class="search-group-header">🔁 Patrimônio ${Utils.escapeHtml(itens[0].patrimonio || '—')} — ${itens.length} catálogos recebidos</div>`;
      }
      itens.forEach((it) => {
        const duplicado = !!(it.patrimonio && dupSet.has(it.patrimonio.trim()));
        const iconSvg = Avatar.itemIconSvg(it, this._iconState, { size: 40 });
        html += `
      <div class="search-result-row" data-id="${it.id}">
        <span class="thumb-svg">${iconSvg}</span>
        <div style="flex:1">
          <div style="font-weight:600; font-size:13.5px">${duplicado ? '<span style="color:#c77dff" title="Patrimônio duplicado — também está em outro item">⚠️ </span>' : ''}${Utils.escapeHtml(it.descricao || '(sem descrição)')}</div>
          <div style="font-size:11.5px; color:var(--text-dim); font-family:monospace">${Utils.escapeHtml(it.patrimonio || '—')} · ${Utils.escapeHtml(it.setor || '')}</div>
          ${it.origemSessaoLabel ? `<div style="font-size:10.5px; color:var(--text-dim)">📱 ${Utils.escapeHtml(it.origemSessaoLabel)}</div>` : ''}
        </div>
        ${typeof it.mapaX === 'number' ? '<span class="badge">📍 mapeado</span>' : '<span class="badge">sem posição</span>'}
      </div>`;
      });
    }
    list.innerHTML = html + htmlObj340();
    list.querySelectorAll('.search-result-row[data-id]').forEach((row) => {
      row.onclick = () => this._pickSuggestion(row.dataset.id);
    });
    ligarObj340();
  },

  /** [340ª] Clique num resultado "nos mapas" (objeto, sala, prédio, pasta ou camada): no modo 2D mostra o mapa dele na prévia desta tela, com a vista indo até lá; no modo 3D abre o Ver em 3D daquele mapa e voa até o achado. */
  async _pickObj340(l) {
    if (!l) return;
    const input = this._container.querySelector('#srch-input');
    if (input) input.value = l.e.rotulo; this._query = l.e.rotulo;
    this._suggestionsCollapsed = true; this._container.querySelector('#srch-results').innerHTML = '';
    this._container.querySelector('#srch-empty').style.display = 'none';
    const e = l.e, map = l.map;
    this._currentItem = null; this._atualObj340 = l;
    if (this._viewMode === '3d' && window.ModulosApp?.tem('ver3d') !== false && window.App?.verNoMapa3D) {
      await App.verNoMapa3D({ x: e.x, y: e.z, ambienteId: map.id });
      /* já no 3D: troca o voo padrão pelo da busca (pousa perto, olhando para o achado, no andar dele) */
      try { for (let i = 0; i < 40 && !(window.View3D && View3D._camera && View3D._map && View3D._map.id === map.id); i++) await new Promise((r) => setTimeout(r, 100)); if (window.View3D && View3D._map && View3D._map.id === map.id) BuscaGeral340.irPara3D(View3D, e); } catch (er) { /* fica com o voo padrão */ }
      return;
    }
    if (!this._renderer2d) { if (window.App?.verNoMapa2D) await App.verNoMapa2D({ x: e.x, y: e.z, ambienteId: map.id }); return; }
    try { const allItems = await DB.getItemsByAmbiente(map.id); map.itens = allItems.filter((it) => typeof it.mapaX === 'number').map((it) => ({ id: it.id, x: it.mapaX, y: it.mapaY, piso: it.mapaPiso || 0, label: it.patrimonio })); } catch (er) { /* sem pinos */ }
    this._renderer2d.setMapData(map);
    this._renderer2d.selectedItemId = null;
    this._renderer2d.selectedObjectId = e.kind === 'object' ? e.id : null;
    this._renderer2d.animateTo(e.x, e.z);
    Utils.toast(`${e.icone} ${e.rotulo} — ${map.nome || 'mapa'}${l.sub ? ' · ' + l.sub : ''}`, { type: 'ok' });
  },

  /** NOVO (03/09/2026), pedido verbatim (item 4): "ao clicar em uma das
   *  sugestões de busca, ela preenche o campo de busca. E as sugestões são
   *  recolhidas." — chamado pelo clique numa linha da lista (antes ia
   *  direto pra `_selectItem`); preenche o campo, RECOLHE a lista (ver
   *  `_suggestionsCollapsed`/`_doSearch`) e só então segue pro mesmo fluxo
   *  de sempre (`_selectItem`). */
  async _pickSuggestion(id) {
    const item = await DB.getItem(id);
    if (!item) return;
    const input = this._container.querySelector('#srch-input');
    const texto = item.patrimonio || item.descricao || '';
    if (input) input.value = texto;
    this._query = texto;
    this._suggestionsCollapsed = true;
    this._container.querySelector('#srch-results').innerHTML = '';
    await this._selectItem(id);
  },

  async _selectItem(id, opts = {}) {
    const item = await DB.getItem(id);
    if (!item) return;
    this._atualObj340 = null;   /* [340ª] */
    await DB.touchLastConsulted(id);
    this._currentItem = item;
    this._container.querySelector('#srch-empty').style.display = 'none';

    // [301ª] sem a Planta baixa não há mapa para mostrar: só o cartão do item
    if (!this._renderer2d && !(this._viewMode === '3d' && window.ModulosApp?.tem('ver3d'))) { this._showFlashcardOverlay(item); return; }
    if (!item.ambienteId || typeof item.mapaX !== 'number') {
      Utils.toast('Este item ainda não tem posição registrada no mapa.', { type: 'warn' });
      this._showFlashcardOverlay(item);
      return;
    }
    // NOVO (03/09/2026), pedido verbatim (item 4): "Deve poder escolher se
    // vai ser 2D ou 3D a visualização. Se a informação estiver em outros
    // mapas, o mapa correspondente é o que deve aparecer." — modo '3d'
    // sai desta tela de busca (que só tem uma prévia 2D embutida, ver
    // `_renderer2d`/`srch-canvas`) e navega pra Visualização 3D DE
    // VERDADE, reaproveitando os MESMOS helpers dos itens 1/2 (App.
    // verNoMapa3D já troca pro mapa certo via `ambienteId`, exatamente a
    // troca de mapa pedida aqui). Modo '2d' continua com a prévia embutida
    // desta tela (comportamento de sempre), só que agora pelo mesmo
    // funil — ver App.verNoMapa2D pra troca de mapa quando for de fato
    // navegar pra "Mapa"/Planta baixa (não usado AQUI de propósito, porque
    // a busca já tem sua própria prévia sem precisar sair da aba).
    if (this._viewMode === '3d' && !opts.isRestore) {
      this._showFlashcardOverlay(item);
      await App.verNoMapa3D({ x: item.mapaX, y: item.mapaY, ambienteId: item.ambienteId });
      return;
    }

    this._showFlashcardOverlay(item);

    let map = this._mapsCache[item.ambienteId];
    if (!map) { map = await DB.getMap(item.ambienteId); this._mapsCache[item.ambienteId] = map; }
    if (!map) return;
    const allItems = await DB.getItemsByAmbiente(map.id);
    map.itens = allItems.filter((it) => typeof it.mapaX === 'number').map((it) => ({
      id: it.id, x: it.mapaX, y: it.mapaY, piso: it.mapaPiso || 0, label: it.patrimonio,
    }));

    if (!this._renderer2d) return;   // [302ª]
    this._renderer2d.setMapData(map);
    this._renderer2d.selectedItemId = item.id;
    this._renderer2d.animateTo(item.mapaX, item.mapaY); // transição suave em x,y
  },

  _showFlashcardOverlay(item) {
    let el = this._container.querySelector('#srch-flashcard');
    if (!el) {
      el = document.createElement('div');
      el.id = 'srch-flashcard';
      el.className = 'flashcard3d-overlay';
      el.style.top = 'auto';
      el.style.bottom = '14px';
      el.style.left = '14px';
      el.style.right = 'auto';
      el.style.transform = 'none';
      this._container.querySelector('#srch-stage').appendChild(el);
    }
    const iconSvg = Avatar.itemIconSvg(item, this._iconState, { size: 56 });
    // NOVO (04/09/2026), pedido verbatim: "No 'Buscar', deve ser possível
    // ter acesso as informações do patrimônio (assim como aparece quando se
    // clica em uma linha que tenha patrimônio no 'Tabela')... Pode ser por
    // um botão de informações do patrimônio no card que fica em baixo à
    // esquerda (mantenha o texto que já aparece ali)." — mesmo texto de
    // sempre (patrimônio/descrição/tipo/setor), só com um botão "ℹ️" novo
    // ao lado, abrindo a MESMA ficha de detalhe da Tabela (App.
    // showItemDetail — nenhuma tela nova, reaproveitado 100%).
    el.innerHTML = `
      <div style="display:flex; gap:10px; align-items:center">
        <span style="width:56px;height:56px;flex:none;display:inline-flex;border-radius:12px;overflow:hidden">${iconSvg}</span>
        <div style="flex:1; min-width:0">
          <div style="font-family:monospace; font-size:11px; color:var(--text-dim)">${Utils.escapeHtml(item.patrimonio || '—')}</div>
          <div style="font-weight:700; font-size:14px">${Utils.escapeHtml(item.descricao || '(sem descrição)')}</div>
          <div style="font-size:11.5px; color:var(--text-dim)">${Utils.escapeHtml(item.tipo || '')} · ${Utils.escapeHtml(item.setor || '')}</div>
        </div>
        <button type="button" class="icon-btn sm" id="srch-flashcard-info" title="Ver informações completas deste patrimônio" style="flex:none">ℹ️</button>
      </div>`;
    el.querySelector('#srch-flashcard-info').onclick = () => App.showItemDetail(item.id);
  },
};

function container_safe(c) { return !!c; }

window.SearchView = SearchView;
