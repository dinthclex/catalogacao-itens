/* js/mapa-entrada.js — tela de entrada do 🗺️ Mapa e a janela "🗺️ Mapas" (trocar/criar/renomear/excluir mapa), compartilhadas
 * pela Planta baixa (js/mapview.js) e pelas Fotos do ambiente sem a Planta (js/telas-modulos.js, TelasModulos.mapaFotos).
 *
 * [303ª] NOVO (movido de js/mapview.js e js/cards/map-dynamic-cards.js) — pedido verbatim: "Ao exportar uma versão do
 * app, deixando marcado apenas 'Fotos do ambiente' e 'VanishCam', a parte de seleção de mapa ficou sem o estilo e botões
 * que tem. Não dá acesso a 'Planta baixa', porém dá acesso a 'Fotos', que está ligada a um mapa/ambiente."
 * Antes, a entrada e a janela de mapas moravam dentro do MapView (módulo Planta baixa); a versão só com as Fotos tinha uma
 * cópia simplificada (um <select>). Agora as duas usam o MESMO código, com o mesmo estilo e os mesmos botões.
 * Os métodos usam `this` = a tela dona (MapView ou TelasModulos.mapaFotos), que precisa ter: `_map`, `_rootEl`,
 * `_displayName(map)` e `_showScreen('entry')`. Uso: `MapaEntrada.abrirTrocaDeMapa.call(tela)`.
 * Corpo idêntico ao de antes (ver histórico nos comentários abaixo); só mudaram os nomes e os ícones (MapaEntrada.*).
 * Módulo: configMapa (vai com Planta baixa, Fotos, Organizar e 3D — ver js/modulos-app.js).
 */
(function () {
  'use strict';
  const MapaEntrada = {
    /** HTML da tela de entrada (antes: MapDynamicCards.mountEntryScreen). `unsorted` = PhotoGrid.getUnsorted(). */
    htmlEntrada(unsorted) {
      return `
        <div class="mapa-entry-wrap view-pad">
          <button type="button" class="btn secondary sm mapa-entry-switch" id="mapa-entry-switch" title="Trocar de mapa, criar um novo, renomear ou excluir">
            🗺️ ${Utils.escapeHtml(this._displayName(this._map))} <span aria-hidden="true">▾</span>
            <!-- Pedido do usuário (rodada 52): "Enquanto os arquivos estão
                 sendo processados (os que vieram pelo botão de importação),
                 no botão de lista de mapas em 'Mapa' deve aparecer um ícone
                 com mensagem avisando que está carregando ainda." — objetos
                 .obj importados (ver js/objimport.js: isBusy/onBusyChange);
                 começa escondido, _wireObjImportBusyBadge abaixo liga/
                 desliga a classe .visible ao vivo. -->
            <span class="mapa-entry-importing" id="mapa-entry-importing" title="Importando objeto(s) .obj em segundo plano...">⏳ importando objetos…</span>
          </button>
          <!-- "🗂️ Organizar" mudou pra cá (pedido do usuário, rodada 51:
               "Remova o botão 'Organizar' dali [Planta baixa] e coloque em
               'Mapa', ao lado do botão de seleção do mapa.") — antes vivia
               dentro da Planta baixa (ver #tbm-organize-btn/#map-organize,
               removidos de lá). MESMO método de sempre (_openOrganizeView). -->
          <button type="button" class="btn secondary sm" id="mapa-entry-organize" title="Ver como patrimônios/mapas/fotos/vínculos se relacionam, num desenho único">🗂️ Organizar</button>
          <button type="button" class="mapa-entry-caixa" id="mapa-entry-caixa" title="Itens e fotos ainda sem lugar definido no mapa">
            📦 Caixa <span class="badge mapa-entry-caixa-badge" id="mapa-entry-caixa-badge">${unsorted.total}</span>
          </button>
          <div class="mapa-entry-btns">
            <button type="button" class="mapa-entry-btn so-planta" id="mapa-entry-planta" title="Editar a planta baixa 2D: paredes, câmeras, objetos e itens posicionados">
              ${MapaEntrada.iconePlanta()}
              <span>Planta baixa</span>
            </button>
            <!-- [15/09/2026 UTC] MUDADO — pedido verbatim: "Mudar nome do
                 botão 'Foto' ('Mapa'->'Foto') para 'Fotos'. Preserve o
                 ícone." Ícone (_photoIconSvg) intocado, só o texto. -->
            <button type="button" class="mapa-entry-btn" id="mapa-entry-foto" title="Ver todas as fotos do ambiente numa grade, com os orbs já marcados em cada uma">
              ${MapaEntrada.iconeFotos()}
              <span>Fotos</span>
            </button>
          </div>
        </div>
      `;
    },

    /** Aviso "⏳ importando objetos…" no botão do mapa (antes: MapView._wireObjImportBusyBadge). */
    ligarAvisoImportacao(container) {
      if (!window.ObjImport) return;
      if (this._objImportBusyListener) window.ObjImport.offBusyChange(this._objImportBusyListener);
      const badge = container.querySelector('#mapa-entry-importing');
      const aplicar = (busy) => badge?.classList.toggle('visible', !!busy);
      aplicar(window.ObjImport.isBusy());
      this._objImportBusyListener = aplicar;
      window.ObjImport.onBusyChange(this._objImportBusyListener);
    },

    /** Janela "🗺️ Mapas" (antes: MapView._openMapSwitcherModal). */
    async abrirTrocaDeMapa() {
      let atualId = this._map?.id;
      const modal = document.createElement('div');
      modal.className = 'modal-backdrop';
      modal.innerHTML = `
        <div class="modal-sheet">
          <div class="handle"></div>
          <!-- [270ª] "ao lado do texto 'Mapas', à direita, coloque, também ali, os botões de importar e exportar (mesmos botões que tem nas
               'configurações do app' em 'Catálogo' sem o texto ' backup')" — mapas, fotos e patrimônios vêm juntos (backup completo) -->
          <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-top:0"><h3 style="margin:0; flex:1">🗺️ Mapas</h3>
            <label class="btn secondary sm" style="cursor:pointer" title="Importar backups .json (pode selecionar vários de uma vez) e/ou mapas em texto .txt (tags ou planta ASCII — o formato é detectado sozinho); mapas, fotos e patrimônios">⬆️ Importar
              <input type="file" id="map-switch-import" accept="application/json,.json,.txt,text/plain,.zip,.7z,.rar,.tar,.gz,.tgz,.xz,.bz2" multiple class="hidden"></label>
            <button type="button" class="btn secondary sm" id="map-switch-export" title="Exportar: aba .json (patrimônios, imagens, mapas — backup completo) e aba .txt (mapa em texto com tags ou em planta ASCII)">⬇️ Exportar</button></div>
          <p style="font-size:11.5px; color:var(--text-dim)">Escolha um mapa para editar, ou crie um novo — cada mapa tem ${window.ModulosApp && !ModulosApp.tem('planta') ? 'suas próprias fotos e itens' : 'sua própria planta baixa, fotos e itens posicionados'}.   <!-- [303ª] sem a Planta baixa, não fala dela --></p>
          <div id="map-switch-list" style="max-height:50vh; overflow:auto; display:flex; flex-direction:column; gap:6px; margin:10px 0"></div>
          <button type="button" class="btn block" id="map-switch-novo" title="Criar um novo mapa vazio">➕ Novo mapa</button>
          <button type="button" class="btn block danger" id="map-switch-del-todos" style="margin-top:8px" title="Excluir TODOS os mapas de uma vez (as plantas baixas são perdidas; itens e fotos não são apagados). Fica um mapa vazio novo.">🗑 Excluir todos os mapas</button>
          <!-- [359ª] "O botão '🗄️ Bancos do app neste navegador (recuperar / excluir)' (na janela de troca de mapas) acaba por aparecer depois.
               Verifique se é carregado depois, faça com que já esteja ali, assim como os botões 'Novo mapa' e 'Excluir todos os mapas'" — era
               inserido por um setInterval de 500 ms em js/bancos-indexeddb-354.js; agora nasce junto, no próprio HTML da janela. -->
          <button type="button" class="btn block secondary bancos354-btn" style="margin-top:8px" title="Os bancos IndexedDB do app neste navegador: ver, recuperar mapas de um banco antigo, baixar como backup e excluir (inclusive o em uso)" onclick="window.Bancos354 && Bancos354.abrirJanela()">🗄️ Bancos do app neste navegador (recuperar / excluir)</button>
        </div>`;
      document.body.appendChild(modal);
      const close = () => modal.remove();
      modal.addEventListener('mousedown', (e) => { if (e.target === modal) close(); });
      { /* [270ª] importar / exportar (os mesmos do Catálogo nas configurações do app) */
        const SV = (typeof SettingsView !== 'undefined' && SettingsView) || window.SettingsView;
        modal.querySelector('#map-switch-export')?.addEventListener('click', () => { try { SV._openExportModal(); } catch (e) { console.warn('[270ª] exportar', e); } });
        modal.querySelector('#map-switch-import')?.addEventListener('change', async (e) => { try { await SV._importarArquivos(e); } catch (er) { console.warn('[270ª] importar', er); } try { render(await DB.getAllMaps()); } catch (_) { /* a lista se atualiza ao reabrir */ } });
      }

      const listEl = modal.querySelector('#map-switch-list');
      const render = (lista) => {
        listEl.innerHTML = lista.map((m) => `
          <div class="map-switch-row" style="display:flex; align-items:center; gap:6px; padding:8px 10px; border:1px solid var(--border); border-radius:10px; ${m.id === atualId ? 'border-color:var(--accent)' : ''}">
            <button type="button" class="map-switch-pick" data-id="${m.id}" style="flex:1; text-align:left; background:none; border:none; color:inherit; font:inherit; cursor:pointer; padding:0">${m.id === atualId ? '✅ ' : ''}${Utils.escapeHtml(this._displayName(m))}</button>
            <!-- [25/09/2026] NOVO -- pedido verbatim: "Ao lado esquerdo de
                 'Renomear' coloque um botão para exportar. Ao clicar nele,
                 vai-se para a janela do 'Exportar backup' com o mapa
                 respectivo marcado, as fotos deste mapa e os patrimônios
                 deste mapa (ou seja, tudo deste mapa)." — reaproveita a MESMA
                 janela/mecanismo já usado pelo botão análogo em Organizar
                 (ver organizeview.js, classe organize-map-export-btn, que já
                 chama SettingsView._openExportModal com onlyMapId). -->
            <button type="button" class="icon-btn sm map-switch-export" data-id="${m.id}" title="Exportar apenas este mapa (planta, patrimônios e fotos dele)">⬇️🗺️</button>
            <button type="button" class="icon-btn sm map-switch-rename" data-id="${m.id}" title="Renomear este mapa">✏️</button>
            <button type="button" class="icon-btn sm map-switch-del" data-id="${m.id}" title="Excluir este mapa (a planta baixa dele é perdida; itens e fotos NÃO são apagados, só ficam sem mapa até serem posicionados de novo)" ${lista.length <= 1 ? 'disabled' : ''}>🗑️</button>
          </div>`).join('');

        listEl.querySelectorAll('.map-switch-export').forEach((btn) => {
          btn.onclick = () => {
            close();
            window.SettingsView?._openExportModal?.({ onlyMapId: btn.dataset.id });
          };
        });

        listEl.querySelectorAll('.map-switch-pick').forEach((btn) => {
          btn.onclick = async () => {
            const id = btn.dataset.id;
            if (id === this._map?.id) { close(); return; }
            await DB.setCurrentMap(id);
            close();
            await this._showScreen('entry');
          };
        });
        listEl.querySelectorAll('.map-switch-rename').forEach((btn) => {
          btn.onclick = async () => {
            const id = btn.dataset.id;
            const m = await DB.getMap(id);
            const novoNome = window.PedirTexto352 ? await PedirTexto352.pedir('Novo nome para este mapa:', this._displayName(m)) : prompt('Novo nome para este mapa:', this._displayName(m));   // [352ª] o teclado do celular recolhe no OK
            if (novoNome === null || !novoNome.trim()) return;
            // [26/09/2026] CORRIGIDO -- pedido verbatim: "Logo que se clica em 'Renomear este mapa', e, depois, ao
            // clicar em 'Ok', os outros botões devem funcionar imediatamente. [...] cliquei no botão 'Exportar
            // apenas este mapa', parece que não funciona por algum tempo [...] só quando a mensagem 'Salvo -
            // IndexedDB' [...] desaparece, é que o botão passa a funcionar de imediato." CAUSA: `DB.saveMap` sem
            // `immediate:true` entra na janela de debounce de edição interativa (1s por padrão, ver comentário
            // grande em db.js) -- o `await` abaixo só resolve quando essa janela flush, e é só DEPOIS dele que
            // `render()` roda de novo. Renomear aqui é uma ação isolada (não uma rajada de edição em rascunho),
            // então não precisa (e não deve) esperar o debounce -- `immediate:true` grava na hora.
            await DB.saveMap({ ...m, nome: novoNome.trim() }, { immediate: true });
            window.OrganizeView?.invalidate?.(); // ver comentário grande em utils.js importMapsWithConflictUI
            if (id === this._map?.id) {
              this._map = await DB.getMap(id);
              // Pedido do usuário (27/08/2026): "ao trocar o nome do mapa, o
              // botão lá em cima não está trocando instantaneamente" — o botão
              // "🗺️ {nome} ▾" já foi desenhado quando a tela de entrada
              // montou, ANTES desta janela abrir, então só re-renderizar a
              // LISTA aqui dentro (render() logo abaixo) não alcança ele; como
              // ele fica por trás desta janela (mesmo `this._rootEl`), dá pra
              // atualizar seu texto direto, sem precisar remontar a tela
              // inteira nem esperar fechar esta janela.
              const switchBtn = this._rootEl?.querySelector('#mapa-entry-switch');
              if (switchBtn) switchBtn.innerHTML = `🗺️ ${Utils.escapeHtml(this._displayName(this._map))} <span aria-hidden="true">▾</span>`;
              // Mesma correção, agora pro botão "🗺️ {nome}" do cabeçalho da
              // Planta baixa (#tbm-map-nome, ver _mountTopbarMapa) — vive em
              // #topbar-mapa, FORA de `this._rootEl` (por isso não é achado
              // pela busca acima), e só existe enquanto a Planta baixa está
              // montada.
              const tbmNomeBtn = document.getElementById('tbm-map-nome');
              if (tbmNomeBtn) tbmNomeBtn.textContent = `🗺️ ${this._displayName(this._map)}`;
            }
            render(await DB.getAllMaps());
          };
        });
        listEl.querySelectorAll('.map-switch-del').forEach((btn) => {
          btn.onclick = async () => {
            const id = btn.dataset.id;
            const m = await DB.getMap(id);
            if (!confirm(`Excluir o mapa "${this._displayName(m)}"? A planta baixa dele (paredes/objetos) é perdida — itens e fotos vinculados a ele NÃO são apagados, só ficam sem mapa até serem posicionados de novo.`)) return;
            const eraAtual = id === this._map?.id;
            await DB.deleteMap(id);
            window.OrganizeView?.invalidate?.();
            const restantes = await DB.getAllMaps();
            const listaFinal = restantes.length ? restantes : [await DB.getOrCreateSingleMap()];
            // [26/09/2026] CORRIGIDO -- pedido verbatim: "ao excluir um mapa, deve permanecer nesta janela.
            // Atualmente, a janela é fechada." CAUSA: ao excluir o mapa ATUAL, fechava esta janela e ia direto
            // pra tela de entrada (`close(); await this._showScreen('entry')`) -- agora só troca o mapa atual
            // (pro 1º da lista restante, mesma ideia de excluir todos) e atualiza a tela POR BAIXO desta janela
            // (que continua em `document.body`, independente do container da tela), sem fechar nada; `atualId`
            // (usado por `render` pra marcar "✅" o mapa atual) é reatribuído pra já refletir a troca.
            if (eraAtual) {
              const novoAtual = listaFinal[0];
              await DB.setCurrentMap(novoAtual.id);
              this._map = await DB.getMap(novoAtual.id);
              atualId = novoAtual.id;
              await this._showScreen('entry');
            }
            render(listaFinal);
          };
        });
      };
      render(await DB.getAllMaps());

      modal.querySelector('#map-switch-del-todos').onclick = async () => {
        const todos = await DB.getAllMaps();
        if (!todos.length) return;
        if (!confirm(`Excluir TODOS os ${todos.length} mapa(s)? As plantas baixas (paredes/objetos) são perdidas — itens e fotos vinculados NÃO são apagados, só ficam sem posição no mapa. Esta ação não pode ser desfeita. Um mapa vazio novo será criado.`)) return;
        for (const m of todos) await DB.deleteMap(m.id);
        window.OrganizeView?.invalidate?.();
        const novo = await DB.getOrCreateSingleMap();
        await DB.setCurrentMap(novo.id);
        Utils.toast?.(`${todos.length} mapa(s) excluído(s).`, { type: 'ok' });
        close();
        await this._showScreen('entry');
      };

      modal.querySelector('#map-switch-novo').onclick = async () => {
        const nome = window.PedirTexto352 ? await PedirTexto352.pedir('Nome do novo mapa:', '') : prompt('Nome do novo mapa:', '');   // [352ª] o teclado do celular recolhe no OK
        if (nome === null) return;
        const novo = await DB.addMap({ nome });
        window.OrganizeView?.invalidate?.();
        await DB.setCurrentMap(novo.id);
        this._map = novo;
        // [26/09/2026] CORRIGIDO -- pedido verbatim: "ao ir no botão para 'Trocar de mapa, criar um novo,
        // renomear ou excluir', [...] ao excluir um mapa, deve permanecer nesta janela." (mesmo pedido reaplicado
        // pra criar): antes, criar fechava esta janela e ia direto pra tela de entrada. Agora, igual ao 'excluir',
        // a tela de entrada é atualizada POR BAIXO desta janela (que continua aberta) e a lista é re-renderizada
        // já com o novo mapa marcado como atual.
        atualId = novo.id;
        await this._showScreen('entry');
        render(await DB.getAllMaps());
      };
    },


    /** Ícones da entrada (antes: MapView._floorplanIconSvg / _photoIconSvg). */
    iconePlanta() {
      return '<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
        + '<rect x="3" y="3" width="18" height="18" rx="1.5"/>'
        + '<path d="M3 13h8"/><path d="M11 13v8"/>'
        + '<circle cx="17" cy="8" r="1.4" fill="currentColor" stroke="none"/>'
        + '</svg>';
    },

    /** Ícone de "Foto" (SVG inline, mesmo estilo do acima): moldura + sol/
     *  montanha, o glifo universal de imagem — reconhecível de longe, sem
     *  precisar do rótulo de texto ao lado. */
    iconeFotos() {
      return '<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
        + '<rect x="3" y="4" width="18" height="16" rx="1.5"/>'
        + '<circle cx="8.5" cy="9.5" r="1.6" fill="currentColor" stroke="none"/>'
        + '<path d="M3 16l5.5-5 4 4 3-3L21 16"/>'
        + '</svg>';
    },

  };
  window.MapaEntrada = MapaEntrada;
})();
