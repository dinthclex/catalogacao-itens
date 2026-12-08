/**
 * settings.js — Painel de configurações: envio por email/servidor, e
 * backup/restauração dos dados.
 *
 * ---------------------------------------------------------------------
 * [11/09/2026] CABEÇALHO COM ÍNDICE DE FUNÇÕES (pedido recorrente do
 * usuário, "evitar buscas exaustivas") — `SettingsView` é um objeto único
 * (`const SettingsView = {...}`). Listado na ordem em que aparece no
 * arquivo; agrupado por assunto pra facilitar a busca visual.
 *
 * Estado/dados: `_container`, `SETTINGS_CATS` (as 4 abas do painel),
 * `_activeSettingsCat`.
 *
 * Ciclo de vida do painel:
 * - mount(container) — MÉTODO PRINCIPAL, monta o HTML inteiro da tela de
 *   configurações (os ~17 `.settings-section` agrupados nas 4 abas) e liga
 *   todos os handlers — a maior parte do arquivo (linhas ~129-1498) vive
 *   dentro dela.
 * - unmount() — limpeza ao sair da tela (cancela listeners/timers abertos
 *   por mount).
 * - _wireSettingsCats(container) — liga os botões das 4 abas de categoria
 *   à troca de `_activeSettingsCat`/visibilidade dos cards.
 * - _resetarPadroesDoApp() — botão "redefinir padrões" (zera todas as
 *   configurações de todos os menus do app pro valor de fábrica).
 *
 * Permissões do navegador (câmera/geolocalização):
 * - _permLabel(concedida) — rótulo textual (✅/❌) de um estado de permissão.
 * - _cameraPermissionState()/_cameraPermissionGranted() — consulta o
 *   estado atual da permissão de câmera.
 * - _requestGeoPermission()/_requestCameraPermission() — dispara o prompt
 *   nativo do navegador pra pedir cada permissão.
 *
 * Sincronização/servidor/rede:
 * - _renderLastSync() — mostra a data/hora da última sincronização.
 * - _renderServerPrefsStatus() — status atual das preferências de servidor
 *   local/conexão direta.
 * - _wireGuardarDestinos(container) / _syncGuardarServidorUI(container,
 *   checked) — liga os checkboxes de "onde guardar" (local/servidor) e
 *   sincroniza a UI dependente deles.
 * - _serverInstructions(cenario) / _cenarioTexto(cenario) — texto de ajuda
 *   passo-a-passo pra cada cenário de configuração de servidor
 *   (HTTPS local, mkcert, etc.).
 * - _svgTerminal() — ícone SVG usado nas instruções de terminal/servidor.
 * - _wireServerTabs(container) / _wireNodeSubTabs(contentEl) — liga as
 *   abas da seção "Servidor" e as sub-abas do guia Node.
 * - _serverTabContent(tab) / _nodeSubTabContent(sub) — HTML de cada
 *   aba/sub-aba do guia de servidor.
 * - _downloadServerBundle() / _downloadServerBundleNode() /
 *   _downloadServerBundleNodeSimples() / _downloadServerGuideText() —
 *   geram/baixam os pacotes de arquivos e o guia em texto do servidor
 *   local (versões PHP/Node completo/Node simples).
 *
 * Armazenamento/estrutura de arquivos:
 * - _renderStorageSection() — monta a seção com a árvore de uso de
 *   armazenamento.
 * - _abrirModalEstruturaArquivos() — abre o modal explicando a estrutura
 *   de pastas/arquivos usada pelo app.
 * - _renderArvoreStorage(no, profundidade) — desenha recursivamente um nó
 *   da árvore de armazenamento.
 * - _formatBytes(n) — formata um tamanho em bytes pra texto legível
 *   (KB/MB/GB).
 *
 * Exportação/importação/backup:
 * - _downloadFullCatalog() — baixa o catálogo inteiro (backup completo).
 * - _slugify(s) — normaliza um texto pra nome de arquivo seguro.
 * - _pickerRowHtml(id, checked, label, thumbUrl) — HTML de uma linha do
 *   seletor de itens a exportar.
 * - _openExportModal(opts) — abre o modal de exportação (escolha de
 *   itens/formato/destino) — bloco grande, concentra boa parte da lógica
 *   de exportação.
 * - showEventLog() — abre a janela do log de eventos do catálogo.
 * - _importApplyAll(itens, onDuplicate) — aplica um import inteiro de uma
 *   vez, tratando duplicados conforme `onDuplicate`.
 * - _importReviewOneByOne(itens) — fluxo de revisão de import item a item
 *   (confirmar/pular cada um manualmente).
 * ---------------------------------------------------------------------
 */

const SettingsView = {
  _container: null,

  /** Pedido do usuário: "defina abas por categoria, para haver agrupamentos,
   *  de modo que os cards não fiquem soltos" — os ~17 cards
   *  (`.settings-section`) da tela ficavam todos soltos, um embaixo do
   *  outro, numa lista só. Cada card ganhou `data-cat` (ver o HTML montado
   *  em `mount()`) com uma destas 4 chaves; a aba ativa decide quais cards
   *  aparecem (ver `_wireSettingsCats`) — o conteúdo de cada card em si não
   *  muda nada, só agrupa visualmente o que já existia. A última aba ("🗺️
   *  Mapa, 3D e aparelho") termina com os cards HUD/Desfazer/Permissões/
   *  Identificação NESSA ordem — pedido à parte do usuário ("colocados
   *  nessa ordem no final das configurações"), que continua valendo dentro
   *  da aba já que ela é a última. */
  SETTINGS_CATS: [
    { key: 'catalogo', label: '📦 Catálogo', title: 'Catálogo, conferência, ícones e log de eventos' },
    { key: 'backup', label: '💾 Backup e exportação', title: 'Exportação automática, salvamento em arquivo e email' },
    { key: 'servidor', label: '🖥️ Servidor e rede', title: 'Servidor local, conexão direta e sincronização entre aparelhos' },
    { key: 'mapa', label: '🗺️ Mapa, 3D e aparelho', title: 'HUD, desfazer/refazer, permissões e identificação' },
  ],
  _activeSettingsCat: 'catalogo',

  /** [303ª] NOVO — pedido verbatim: "As opções das 'configurações do app' devem ser de acordo com os recursos disponíveis
   *  também. [...] as 'configurações do app' devem ser ajustadas para ter 'configurações do app' de acordo com o que tem
   *  disponível de recursos." Rótulo/título de cada aba conforme a versão: sem patrimônios/mapas/fotos (ex.: só o
   *  VanishCam ou só o Ruidário) o "📦 Catálogo" vira "⚙️ Geral" e o "💾 Backup e exportação" vira "💾 Exportação";
   *  sem a Planta baixa e sem o 3D, "🗺️ Mapa, 3D e aparelho" vira "📱 Aparelho". As seções somem pelo CSS (.so-*). */
  _rotuloCat303(c, campo) {
    const M = window.ModulosApp;
    if (!M || !M.recortado) return c[campo];
    const semDados = M.temDados && !M.temDados();
    if (c.key === 'catalogo' && semDados) return campo === 'label' ? '⚙️ Geral' : 'Atualização, layout e log de eventos';
    if (c.key === 'backup' && semDados) return campo === 'label' ? '💾 Exportação' : 'Exportar uma versão do app';
    if (c.key === 'mapa' && !M.tem('planta') && !M.tem('ver3d')) return campo === 'label' ? '📱 Aparelho' : c.title;   // [302ª]
    return c[campo];
  },

  /** NOVO (01/09/2026), item #4 do pedido de 12 itens, verbatim: "Nas
   *  'configurações do app' deve ter um botão para redefinir os padrões do
   *  app (deve afetar todas as opções de todos os menus do app)." Botão
   *  "↩️ Redefinir padrões do app" (barra de fechar, em cima das abas —
   *  ver mount()).
   *
   *  O QUE É RESETADO (todas as chaves abaixo são REMOVIDAS da store
   *  `settings`, via `DB.deleteSetting` — ver comentário grande em db.js
   *  explicando por que remover em vez de reescrever cada uma com seu
   *  valor padrão: evita duplicar ~35 defaults num 2º lugar que pode
   *  ficar dessincronizado do original):
   *  - Todas as chaves "soltas" (uma opção por chave) desta tela
   *    (SettingsView): cenário servidor/rede, salvamento automático em
   *    arquivo (ativo/modo/formato extra), email (destino/assunto/texto/
   *    modo), servidor local (url/incluir imagens), sincronização
   *    automática, exportação automática (ativo/intervalo/destinos/
   *    incluir imagens), captura de IP, velocidade de salvamento do mapa,
   *    HUD, "desfazer sempre visível", grade/réguas/snap do mapa 2D
   *    (`mapa2dGrade`/`mapa2dReguas`/`mapa2dSnapGrade`/`mapa2dSnapGradeM`),
   *    ordem de exibição dos mapas em "Mapa" (`organizeOrder`), ícones
   *    (ativo/baixar da internet/aliases/modo de reserva).
   *  - `mapa3dConfig` (js/mapconfig.js) — o painel "⚙️ Configurações
   *    2D/3D" aberto de DENTRO do mapa (fora desta tela, mas é um "menu do
   *    app" tanto quanto os outros) tem ~45 sub-opções guardadas num único
   *    objeto; removendo a chave inteira, `MapConfig.get()` volta a
   *    devolver só `MapConfig.DEFAULTS` na próxima leitura.
   *  - `catalogo_localbackup_ativo` (localStorage) — preferência de ligar/
   *    desligar o backup leve automático (mesmo sem ter um checkbox nesta
   *    tela hoje, ainda é uma opção configurável, não um dado).
   *
   *  O QUE É DELIBERADAMENTE PRESERVADO (o pedido diz "todas as opções",
   *  mas nem toda entrada salva é uma OPÇÃO — algumas são estado/dado/
   *  identidade, e apagá-las teria efeito colateral destrutivo, não de
   *  "voltar ao padrão"):
   *  - `ambienteAtualId` — qual mapa está selecionado agora; é navegação,
   *    não uma preferência de configuração.
   *  - `conferenciaNome` (e o `conferenciaId`, derivado dela na hora) —
   *    identifica a qual conferência os itens deste aparelho pertencem;
   *    resetar quebraria a unificação entre aparelhos da mesma conferência.
   *  - `_migAutoSaveModoUnico27ago` — flag interna de migração one-shot,
   *    não uma escolha do usuário.
   *  - `catalogo_device_id`/`catalogo_device_label` (localStorage) —
   *    identidade do aparelho (rastreio de quem cadastrou o quê).
   *  - `catalogo_localbackup_v1` (localStorage) e o log de eventos
   *    (`EventLog`) — são DADOS (cópia leve dos itens / histórico), não
   *    configurações; já têm seus próprios botões de limpeza/backup.
   *  - `cameraPermissaoConcedida`/`geoPermissaoConcedida` — cache local da
   *    ÚLTIMA resposta de permissão do navegador, não uma preferência
   *    escolhida; apagar só faria a tela mostrar "não autorizada" enganosamente
   *    enquanto a permissão real concedida ao site continuaria valendo.
   *  - `iconesSvgBaixados` (cache de ícones já baixados da internet) e os
   *    timestamps operacionais `syncUltimaEm`/`autoExportUltimoEm`/
   *    `serverPrefsUltimaEm`/`serverBackupUltimaEm` (estes 2 últimos, NOVOS
   *    — ver js/serverprefs.js) — cache/histórico, não opções escolhidas.
   *  - Itens, tipos, setores, mapas, fotos e backups em si (nada disto é
   *    tocado — só preferências, nunca dados cadastrados).
   *
   *  Depois de resetar, recarrega a página inteira (`location.reload()`,
   *  mesmo padrão já usado em app.js após importar backup/atualizar o
   *  app) em vez de só remontar esta tela: várias telas guardam a config
   *  em CACHE na memória (ex: `MapConfig._cache`, `Perf.enabled`,
   *  `History._alwaysShow`) que não seria invalidado só apagando o valor
   *  no banco — só um reload garante que TODAS elas releiam os padrões
   *  do zero, sem ter que caçar e invalidar cache por cache, módulo por
   *  módulo. */
  // MOVIDO pra fora de `_resetarPadroesDoApp` (01/09/2026), item GRANDE #3
  // do pedido de 12 itens: "As configurações e opções de menu devem ser
  // guardadas em um arquivo a parte". A gravação automática dessas
  // preferências no servidor local (ver js/serverprefs.js,
  // `ServerPrefs.scheduleSync`) precisa da MESMA lista de "isto é
  // preferência de configuração de verdade, aquilo é estado/dado/
  // identidade" já usada pelo botão "Redefinir padrões do app" — hoisted
  // pra uma propriedade compartilhada em vez de uma `const` local, pra não
  // duplicar essa lista (e as duas ficarem desincronizadas) em dois lugares
  // do código. Ver o comentário grande acima (`_resetarPadroesDoApp`) pra a
  // explicação completa do que entra/não entra e por quê.
  CHAVES_PREFERENCIA: [
    'cenarioServidor', 'autoSaveModoArquivo', 'emailDestino', 'emailAssunto', 'emailTextoPadrao', 'emailModo',
    'servidorUrl', 'servidorIncluirImagens', 'guardarIndexedDB', 'autoSaveAtivo', 'autoSaveFormatoExtra', 'syncAutoAtivo',
    'historySempreVisivel', 'mapa2dGrade', 'mapa2dReguas', 'mapa2dSnapGrade', 'mapa2dSnapGradeM', 'imaMagnetPx',
    'render3dModo', 'paredeUniaoDist', 'geoAtivo', 'mapaModoPadrao', 'hudAtivo', 'organizeOrder',
    'mapSaveDebounceMs', 'capturarIpPublico',
    'avisoNomeConferencia', // [305ª] habilitador do aviso amarelo do nome da conferência (Catálogo › 🗂️ Conferência de patrimônio)
    'dbMonitorConfig', // [01/10/2026] NOVO — config do monitor do IndexedDB (js/dbmonitor.js); "Redefinir padrões" devolve ao padrão
    'autoExportAtivo', 'autoExportIntervaloMin', 'autoExportDestinos', 'autoExportIncluirImagens',
    'iconesSvgAtivo', 'iconesSvgBaixarInternet', 'iconesSvgAliases', 'iconesSvgFallback',
    'mapa3dConfig',
    // [30/09/2026] CORRIGIDO (11ª rodada) — chaves "soltas" legadas (de quando estas 3 opções moravam em
    // settings.js) que MapConfig.get() reherda quando mapa3dConfig não existe: sem apagá-las aqui, o
    // reset trazia de volta 'separada' (valor antigo) em vez do padrão 'atual'. Ver MapConfig.get().
    'desempenho2DModoRedesenho', 'desempenho2DBufferSecundario', 'camada3DNovosItens',
    // [30/09/2026] NOVO (14ª rodada) — modo da busca na janela 'Objetos' do mapa 2D (padrão 'compacto'); "Redefinir padrões" também o devolve ao padrão.
    'mapa2dObjPickerBuscaModo',
    // NOVO (09/09/2026) — ver js/classicmode.js: qual dos 2 modos de
    // apresentação (Workspace/BSP OU Clássico) o app deve abrir da
    // próxima vez. Resetar volta pro padrão ([25/09/2026] MUDADO: layout Clássico -- pedido verbatim "O padrão
    // de fábrica do app o 'layout clássico'").
    'layoutMode',
    // [10/09/2026] — ver js/classicmode.js: liga/desliga a Tela de
    // Abertura aparecer sozinha a cada boot. Resetar volta pro padrão
    // (ligada — `cfg.splashSempreAoAbrir !== false`, ver checkbox acima).
    'splashSempreAoAbrir',
  ],

  async _resetarPadroesDoApp() {
    if (!confirm('Redefinir TODAS as opções de TODOS os menus do app para os valores de fábrica?\n\nIsto NÃO apaga itens, tipos, setores, mapas, fotos nem backups — só as preferências (servidor, email, salvamento automático, ícones, mapa 2D/3D, HUD, etc). A página vai recarregar em seguida.')) return;
    for (const chave of this.CHAVES_PREFERENCIA) {
      try { await DB.deleteSetting(chave); } catch (e) { /* segue tentando as outras — uma falha isolada não deve travar o reset inteiro */ }
    }
    try { localStorage.removeItem('catalogo_localbackup_ativo'); } catch (e) { /* ignora */ }
    // [141ª rodada] preferência do app/lente da câmera (Utils.cameraPrefs) volta ao padrão (a de fábrica já limpa todo o localStorage)
    try { localStorage.removeItem('catalogo_camera_modo'); localStorage.removeItem('catalogo_camera_dev'); localStorage.removeItem('catalogo_camera_pkg'); } catch (e) { /* ignora */ }
    // [25/09/2026] NOVO -- também o espelho síncrono do layout (ver classicmode.js readCachedPref): sem isto, quem
    // estava no Workspace continuava abrindo nele no 1o boot depois do reset, em vez do padrão de fábrica (Clássico).
    try { localStorage.removeItem('catalogo_layoutMode'); } catch (e) { /* ignora */ }
    try { localStorage.removeItem('padroesAppAplicados'); } catch (e) { /* ignora */ }   // [305ª] versão exportada: as preferências de tela dos padrões dela voltam no recarregamento (js/db.js)
    Utils.toast('Padrões do app restaurados ✓ Recarregando...', { type: 'ok' });
    setTimeout(() => location.reload(), 600);
  },

  _abrirFabrica() {
    if (document.getElementById('st-fabrica-ov')) return;
    const ov = document.createElement('div');
    ov.id = 'st-fabrica-ov';
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;z-index:2147483600;padding:16px';
    ov.innerHTML = `<div style="background:var(--bg-card,#1e222b);color:var(--text,#e8ecf3);max-width:480px;width:100%;border-radius:12px;padding:20px;box-shadow:0 10px 40px rgba(0,0,0,.5)">
      <h3 style="margin:0 0 10px">🏭 Carregar Configurações de Fábrica</h3>
      <p style="margin:0 0 8px">Tudo será restaurado ao <b>padrão de fábrica</b>: preferências, opções de todos os menus e dados locais do app.</p>
      <p style="margin:0 0 8px">Os arquivos salvos no navegador (<b>IndexedDB</b>: itens, mapas, fotos etc.) serão <b>desvinculados do app</b> — o app abrirá vazio. Os dados antigos continuam no navegador, mas sem uso pelo app.</p>
      <p style="margin:0 0 14px;opacity:.8;font-size:.9em">Backups em arquivo que você exportou não são afetados. Esta ação não pode ser desfeita pelo app.</p>
      <div style="display:flex;gap:8px;justify-content:flex-end">
        <button class="btn secondary sm" id="st-fab-cancel">Cancelar</button>
        <button class="btn sm" id="st-fab-ok" style="background:#c0392b;color:#fff">Restaurar de fábrica</button>
      </div></div>`;
    document.body.appendChild(ov);
    // [24/09/2026] CORRIGIDO -- pedido verbatim: "às vezes, ao clicar em
    // 'Carregar Configurações de Fábrica', o botão não executa a sua
    // função. Ele sempre deve apresentar a janela informando o que vai
    // acontecer e os botões que ficam nesta janela." Causa raiz: `ov` já
    // nasce com `z-index:2147483600` (inline, acima de TUDO — de propósito,
    // já que é a última confirmação antes de apagar tudo), mas
    // `WindowManager.register(id, { el })`, SEM passar `zIndex`, sempre
    // sobrescreve `el.style.zIndex` por um valor DINÂMICO da faixa
    // "floating-panels" (base 961, crescente a cada painel — ver
    // `_nextBaseZ()`/KNOWN_LAYERS em windowmanager.js). Isso jogava o
    // z-index de 2147483600 pra ~961+, e qualquer painel flutuante do Mapa
    // (Ferramentas/Camadas/Histórico) já aberto/focado antes — ou aberto
    // depois — podia acabar com um z-index dinâmico MAIOR, cobrindo esta
    // janela de confirmação por cima: o clique em "Restaurar de fábrica"
    // (ou até em "Carregar Configurações de Fábrica" de novo) parecia não
    // fazer nada, porque a janela abria de verdade, só que escondida atrás
    // de outra coisa. Corrigido passando `zIndex: 2147483600` explícito no
    // `register()`, preservando o valor inline (o único jeito de garantir
    // "sempre acima de tudo" nesta janela, que é a confirmação mais crítica
    // do app — apaga o vínculo com todos os dados salvos).
    if (window.WindowManager) { try { WindowManager.register('st-fabrica', { el: ov, kind: 'modal', label: 'Configurações de fábrica', zIndex: 2147483600 }); } catch (e) { /* ignora */ } }
    ov.querySelector('#st-fab-cancel').onclick = () => ov.remove();
    ov.querySelector('#st-fab-ok').onclick = () => {
      try {
        const ks = [];
        for (let i = 0; i < localStorage.length; i++) ks.push(localStorage.key(i));
        ks.forEach((k) => { if (k !== 'catalogo_db_sufixo') localStorage.removeItem(k); });
        localStorage.setItem('catalogo_db_sufixo', '_' + Date.now());
        // [26/09/2026] NOVO -- pedido verbatim: "ao clicar no botão 'Carregar Configurações de Fábrica', o padrão do
        // app (no modo de operação) é o 'Mapeamento de ambientes', inclusive o HTML que fica ao fundo da tela
        // (enquanto ainda está carregando a página) atrás da Tela de Abertura." -- espelho síncrono do modo de
        // operação já nasce 'mapeamento' (rodapé 3D/Caixa/Foto/Mapa/Buscar e tela 'Caixa' desde o 1o paint).
        localStorage.setItem('catalogo_opMode', 'mapeamento');
      } catch (e) { /* ignora */ }
      try { sessionStorage.clear(); } catch (e) { /* ignora */ }
      Utils.toast('Configurações de fábrica carregadas ✓ Recarregando...', { type: 'ok' });
      setTimeout(() => location.reload(), 600);
    };
  },

  /** [243ª] Importação de arquivos do app (antes: o onchange anônimo de #st-import). `e` = { target: { files, value } } — também chamado
   *  pelo painel de importação que abre ao arrastar arquivos para a janela (js/importar-arrastando.js). */
  async _importarArquivos(e) {
      let files = Array.from(e.target.files || []);
      if (!files.length) return;
      /* [235ª] compactados (.zip/.7z/.rar/.tar/.gz/.xz) são abertos e TODO arquivo (inclusive .json/.txt soltos) é classificado: backup do
         app, mapa em .json, mapa em texto ou outro conteúdo (não é mapa → ignorado). */
      try { const prep = await this._prepararImportacao(files); if (!prep) { e.target.value = ''; return; } files = prep.json.concat(prep.txt); if (!files.length) { e.target.value = ''; Utils.toast('Nenhum arquivo de mapa ou backup do app encontrado.', { type: 'warn', duration: 5000 }); return; } }
      catch (err) { console.error('[importar] verificação do conteúdo:', err); }
      /* [223ª] um só botão para .json e .txt: os .txt (mapa em texto com tags ou planta ASCII) vão para o importador de texto, um por vez;
         o que sobrar (.json) segue o fluxo de backup de sempre. */
      const txts = files.filter((f) => /\.txt$/i.test(f.name || '') || (f.type === 'text/plain' && !/\.json$/i.test(f.name || '')));
      if (txts.length) {
        files = files.filter((f) => !txts.includes(f));
        if (!window.TextMapas) Utils.toast(window.ModulosApp && !ModulosApp.tem('motor') ? 'Mapas em texto (.txt) precisam da Planta baixa ou do 3D, que não fazem parte desta versão do app.' : 'Módulo de mapas em texto não carregou.', { type: window.ModulosApp && !ModulosApp.tem('motor') ? 'warn' : 'danger' });   // [302ª]
        else for (const f of txts) { try { await TextMapas.importarArquivo(f); } catch (err) { console.error(err); Utils.toast('Erro ao importar ' + f.name + ': ' + err.message, { type: 'danger' }); } }
        if (!files.length) { e.target.value = ''; return; }
      }
      // Aceita vários arquivos de uma vez, de propósito — desde que "Exportar
      // backup" também pode gerar um .json PARA CADA item (em vez de um
      // arquivo único), importar precisa juntar todos eles numa só operação.
      // FASE 1: só lê e junta tudo (nenhuma escrita ainda) — os itens de
      // TODOS os arquivos entram numa lista única antes de decidir o que
      // fazer com duplicados, pra perguntar UMA vez só, não por arquivo.
      let todosOsItens = [];
      let falhasLeitura = 0;
      // Mapas encontrados nos arquivos (`dump.maps`) — pedido do usuário
      // (28/08/2026): "o botão importar tem que ter a nova interpretação das
      // coisas. Agora há a possibilidade de criar mais de um mapa e fotos
      // são atreladas a cada mapa, além dos patrimônios." Até aqui,
      // `dump.maps` era simplesmente IGNORADO na importação (fundido/perdido
      // no único mapa "atual" do aparelho) — agora cada mapa do backup é
      // importado de verdade (ver DB.importMaps, FASE 2 abaixo), preservando
      // seu id pra itens/fotos que apontam pra ele (`ambienteId`) serem
      // reencaixados no mapa CERTO, não mais "o mapa atual". Dedup por id —
      // o mesmo mapa pode aparecer em mais de um arquivo selecionado (ex.:
      // "Um arquivo por item" gera um .json por mapa); a última ocorrência
      // lida vale.
      const mapasPorId = new Map();
      // Tipos/setores/fotos de ambiente de TODOS os arquivos, juntados aqui
      // (em vez de chamar DB.importSupplementary por arquivo, como antes) —
      // as fotos só podem ser reencaixadas no mapa certo DEPOIS que os mapas
      // acima forem resolvidos (FASE 2), então a mesclagem de verdade fica
      // pra depois (FASE 3).
      let todosOsTypes = [], todosOsSetores = [], todasMapPhotos = [], todasFotosAmbiente = [];
      // [26/09/2026] NOVO -- scripts globais de automação (`AutomationManager`,
      // js/automation.js) num backup (`dump.scripts`, pedido do usuário: "no
      // botão dos scripts coloque os exemplos funcionais já implementados" —
      // um mapa de exemplo entregue como backup precisa poder trazer os
      // próprios scripts junto, não só o mapa, já que scripts são globais
      // (guardados fora de qualquer mapa). Dedup por id igual a `mapasPorId`
      // acima -- ver `scriptsPorId`/`AutomationManager.importScripts` abaixo.
      let todosOsScripts = [];
      const especiais302 = [], ignorados302 = [];   // [302ª] ver js/importar-modulos.js
      // Pedido do usuário (v310): "se são 7 arquivos, deve aparecer algo como
      // 'Salvando (1/7)...' e uma barrinha" + "enquanto as informações estão
      // sendo processadas... deve aparecer no canto da tela uma barrinha...
      // às vezes, sem ter um recurso visual, do nada, aparece uma janela
      // perguntando se deseja substituir os arquivos" — liga o "modo em
      // lote" do selo (ver App.setBulkSaveStatus em app.js) JÁ NESTA FASE de
      // leitura/parse (antes de qualquer pergunta de conflito aparecer), pra
      // deixar visualmente claro, do início ao fim, que algo está em
      // andamento. Continua ativo durante as FASES 2-5 abaixo (mapas,
      // complementos, itens) — só desliga no fim do fluxo inteiro (ou em
      // qualquer `return` de cancelamento/erro no meio do caminho).
      App.setBulkSaveStatus?.(`📥 Lendo arquivo (1/${files.length})…`, { current: 0, total: files.length });
      let _loteConcluido = false;
      try {
      let _i = 0;
      for (const file of files) {
        _i++;
        App.setBulkSaveStatus?.(`📥 Lendo arquivo (${_i}/${files.length})…`, { current: _i - 1, total: files.length });
        try {
          const text = await file.text();
          const dump = JSON.parse(text);
          // [302ª] pedido verbatim: "Ao importar .json, o app deverá implementar o que conseguir ler naquela versão reduzida em que
          // se encontra." — banco do Ruidário/projeto do VanishCam vão para o módulo deles; do backup/mapa fica só o que esta versão
          // usa (ver js/importar-modulos.js); o que ficou de fora é avisado no fim.
          const esp302 = window.ImportarModulos ? await ImportarModulos.especial(dump, file.name) : null;
          if (esp302) { especiais302.push(esp302); continue; }
          const filtrado302 = window.ImportarModulos ? ImportarModulos.filtrar(Array.isArray(dump) ? { versao: 1, items: dump } : dump) : { dados: dump, ignorados: [] };
          ignorados302.push(...filtrado302.ignorados);
          const normalizado = Array.isArray(filtrado302.dados) ? { versao: 1, items: filtrado302.dados } : filtrado302.dados;
          if (Array.isArray(normalizado.items)) todosOsItens = todosOsItens.concat(normalizado.items);
          if (Array.isArray(normalizado.maps)) normalizado.maps.forEach((m) => { if (m?.id) mapasPorId.set(m.id, m); });
          if (Array.isArray(normalizado.types)) todosOsTypes = todosOsTypes.concat(normalizado.types);
          if (Array.isArray(normalizado.sectors)) todosOsSetores = todosOsSetores.concat(normalizado.sectors);
          if (Array.isArray(normalizado.mapPhotos)) todasMapPhotos = todasMapPhotos.concat(normalizado.mapPhotos);
          // `fotosDeAmbiente` (chave usada pelo formato categorizado de "⬇️
          // Exportar" — ver _openExportModal) tem o MESMO formato de registro
          // de `mapPhotos` (backup completo) — pedido do usuário: "Exportei
          // os mapas e fotos ligadas a eles, depois importei, porém não
          // aparecem": esta chave não era lida aqui antes desta correção, um
          // backup exportado só com a categoria "Imagens" simplesmente não
          // trazia nenhuma foto de volta na importação.
          if (Array.isArray(normalizado.fotosDeAmbiente)) todasFotosAmbiente = todasFotosAmbiente.concat(normalizado.fotosDeAmbiente);
          if (Array.isArray(normalizado.scripts)) todosOsScripts = todosOsScripts.concat(normalizado.scripts);
        } catch (err) {
          falhasLeitura++;
          console.warn(`Falha ao ler "${file.name}":`, err);
        }
      }
      e.target.value = '';
      const mapasEncontrados = [...mapasPorId.values()];
      // Importa os scripts globais do backup (best-effort — nunca trava o
      // resto da importação por causa disto). Dedup por id: a última
      // ocorrência entre os arquivos selecionados vale, igual a `mapasPorId`.
      if (todosOsScripts.length) {
        const scriptsPorId = new Map();
        todosOsScripts.forEach((s) => { if (s?.id) scriptsPorId.set(s.id, s); });
        try { await window.AutomationManager?.importScripts?.([...scriptsPorId.values()]); } catch (e) { console.warn('Falha ao importar scripts:', e); }
      }
      // [26/09/2026] NOVO -- pedido verbatim: "Às vezes, dois mapas têm os mesmos exatos patrimônios. Ao carregar estes mapas pelo 'Importar backup', acaba ficando como patrimônios duplicados. Deve haver algum jeito de identificar que se trata de patrimônios exatamente iguais [...] e não ficar dois patrimônios (ou mais vezes, caso os mesmos exatos patrimônios estejam em vários mapas) extamente iguais dizendo que estão duplicados." 
      // (1) Dentro do próprio lote: o MESMO patrimônio (mesmo id e mesma impressão digital -- ver DB.fpItem) vindo
      // em vários arquivos entra UMA vez só. Antes, o 2o em diante colidia por id com o 1o e virava "cópia" com id
      // novo (daí os duplicados). Mesmo id com conteúdo DIFERENTE continua como antes (vira conflito normal).
      // O mesmo vale pras fotos (mesmo id + mesmo conteúdo = uma só).
      let itensIdenticosNoLote = 0;
      {
        const vistos = new Map(); // id -> [fp já aceitos]
        todosOsItens = todosOsItens.filter((it) => {
          if (!it || !it.id) return true;
          const fp = DB.fpItem(it);
          const lista = vistos.get(it.id) || [];
          if (lista.includes(fp)) { itensIdenticosNoLote++; return false; }
          lista.push(fp); vistos.set(it.id, lista);
          return true;
        });
        const dedupFotos = (arr) => {
          const vistasF = new Map();
          return arr.filter((f) => {
            if (!f || !f.id) return true;
            const fp = DB.fpFoto(f);
            const lista = vistasF.get(f.id) || [];
            if (lista.includes(fp)) return false;
            lista.push(fp); vistasF.set(f.id, lista);
            return true;
          });
        };
        todasMapPhotos = dedupFotos(todasMapPhotos);
        todasFotosAmbiente = dedupFotos(todasFotosAmbiente);
      }
      const fotosImportadasPorId = new Map([...todasMapPhotos, ...todasFotosAmbiente].filter((f) => f && f.id).map((f) => [f.id, f]));

      if (window.ImportarModulos) ImportarModulos.avisar(especiais302, ignorados302);   // [302ª] o que foi aplicado/ficou de fora nesta versão
      if (!todosOsItens.length && !mapasEncontrados.length && !todasMapPhotos.length && !todasFotosAmbiente.length && !todosOsTypes.length && !todosOsSetores.length) {
        if (especiais302.length || ignorados302.length) return;   // [302ª] já avisado acima (o finally desliga o aviso de gravação)
        if (falhasLeitura) { Utils.toast(`Não foi possível ler ${falhasLeitura} arquivo(s) — veja o console.`, { type: 'danger' }); return; }
        Utils.toast('Nenhum item, mapa ou foto encontrado nos arquivos selecionados.', { type: 'warn' });
        return;
      }

      // FASE 2 (mapas): pergunta o que fazer com mapas que colidem com um
      // mapa já local (mesmo id — normalmente reimportando o próprio backup
      // no mesmo aparelho), só se houver algum. Sem conflito nenhum, cada
      // mapa do backup já entra direto como um mapa NOVO (ver DB.importMaps).
      // Pedido do usuário (28/08/2026): "Deve haver a possibilidade de
      // mesclar mapas e fotos. Também na importação..." — agora reusa o
      // helper compartilhado `Utils.importMapsWithConflictUI` (ver
      // utils.js), que além de manter/substituir/ambos/cancelar também
      // oferece "🔀 Mesclar — escolher mapa a mapa" (revisão individual,
      // com contagem de itens/fotos/objetos de cada lado).
      let mapIdRemap = new Map();
      let rMaps = { criados: 0, atualizados: 0, mantidos: 0, criadosMaps: [], atualizadosAntes: [], idRemap: new Map() };
      if (mapasEncontrados.length) {
        const resultado = await Utils.importMapsWithConflictUI(mapasEncontrados, {
          countNewSide: (m) => ({
            itens: todosOsItens.filter((it) => it?.ambienteId === m.id).length,
            fotos: [...todasMapPhotos, ...todasFotosAmbiente].filter((p) => p?.ambienteId === m.id).length,
          }),
          // [26/09/2026] NOVO -- resumo + hash (planta / tudo) do lado do backup, pra janela "Mapas já existentes
          // encontrados" mostrar patrimônios/fotos de cada mapa e se ele é IDÊNTICO ao do aparelho.
          identidadeNovoLado: (m) => DB.resumoIdentidadeMapa(m, todosOsItens, [...todasMapPhotos, ...todasFotosAmbiente]),
          // [26/09/2026] NOVO -- dados CRUS (não só contagem) dos patrimônios/fotos deste mapa vindos no backup,
          // pedido verbatim: "deve aparecer um botão que informa tudo em detalhes o que há de diferente entre os
          // dois mapas [...] deve exibir o que está diferente" -- usado pelo botão "🔍 Detalhes" da janela de
          // mesclagem (Utils.showMapDiffDetalheModal / DB.diferencasMapa) pra comparar campo a campo.
          rawNovoLado: (m) => ({
            itens: todosOsItens.filter((it) => it?.ambienteId === m.id),
            fotos: [...todasMapPhotos, ...todasFotosAmbiente].filter((p) => p?.ambienteId === m.id),
          }),
        });
        if (!resultado) { Utils.toast('Importação cancelada — nada foi alterado.', { type: 'warn' }); return; }
        rMaps = resultado;
        mapIdRemap = rMaps.idRemap;
        // [26/09/2026] NOVO -- guarda/aplica o personagem que veio junto com cada mapa (ver js/personagem-mapa.js).
        try { await window.PersonagemMapa?.aoImportarMapas?.(rMaps); } catch (e) { console.warn('[Importar] personagem dos mapas:', e); }
        if (rMaps.criados || rMaps.atualizados) App._refreshCurrentView?.();
      }
      /* [352ª] mapa com o mesmo id mas NOME diferente entrou como mapa novo (DB.importMaps): os patrimônios e fotos dele também ganham ids
         próprios — senão seriam "idênticos" aos do outro mapa e ficariam só lá */
      if (rMaps.copiasPorNome && rMaps.copiasPorNome.size) {
        const C = rMaps.copiasPorNome, nid = (pre) => pre + Date.now().toString(36) + Math.random().toString(36).slice(2, 9), fotoRemap = new Map(), itemRemap = new Map();
        todosOsItens.forEach((it) => { if (it && it.id && C.has(it.ambienteId)) itemRemap.set(it.id, nid('item_')); });
        const fotoNova = (f) => { if (!f || !C.has(f.ambienteId)) return f; const id = fotoRemap.get(f.id) || nid('foto_'); if (f.id) fotoRemap.set(f.id, id); return { ...f, id, orbs: (f.orbs || []).map((o) => (o && itemRemap.has(o.itemId) ? { ...o, itemId: itemRemap.get(o.itemId) } : o)) }; };
        todasMapPhotos = todasMapPhotos.map(fotoNova); todasFotosAmbiente = todasFotosAmbiente.map(fotoNova);
        todosOsItens = todosOsItens.map((it) => (it && itemRemap.has(it.id) ? { ...it, id: itemRemap.get(it.id), fotoAnexadaId: fotoRemap.get(it.fotoAnexadaId) || it.fotoAnexadaId } : it));
      }

      // FASE 3: tipos/setores/fotos de ambiente — sem conflito de duplicado
      // aqui; as fotos são reencaixadas no mapa CERTO via `mapIdRemap` (o
      // mapa de onde vieram no backup), não mais forçadas no mapa "atual"
      // do aparelho (ver DB.importSupplementary).
      // [25/09/2026] NOVO -- pedido verbatim: "Durante todo o processo deve ter algum ícone animado, informando
      // visualmente que está sendo processado o 'importar backup'." -- texto próprio desta fase (antes silenciosa).
      App.setBulkSaveStatus?.('🖼️ Salvando mapas, tipos e fotos…');
      await DB.importSupplementary(
        { types: todosOsTypes, sectors: todosOsSetores, mapPhotos: todasMapPhotos, fotosDeAmbiente: todasFotosAmbiente },
        { mapIdRemap },
      );

      if (!todosOsItens.length) {
        const partes = [];
        if (rMaps.criados) partes.push(`${rMaps.criados} mapa(s) novo(s)`);
        if (rMaps.atualizados) partes.push(`${rMaps.atualizados} mapa(s) com a planta substituída`);
        if (rMaps.mantidos) partes.push(`${rMaps.mantidos} mapa(s) mantido(s) como já estavam`);
        { // [26/09/2026] CORRIGIDO -- fotos de patrimônio (tipo 'patrimonio') contadas à parte, não como "de ambiente"
          const _fotosImp = todasMapPhotos.concat(todasFotosAmbiente);
          const _nFotoPat = _fotosImp.filter((f) => f && f.tipo === 'patrimonio').length;
          if (_fotosImp.length - _nFotoPat) partes.push(`${_fotosImp.length - _nFotoPat} foto(s) de ambiente`);
          if (_nFotoPat) partes.push(`${_nFotoPat} foto(s) de patrimônio`);
        }
        if (falhasLeitura) partes.push(`${falhasLeitura} arquivo(s) não lido(s)`);
        Utils.toast(`Backup importado ✓ — ${partes.join(', ') || 'nada a fazer'}.`, { type: 'ok', duration: 5500 });
        EventLog.log(`Backup importado (sem patrimônios): ${partes.join(', ') || 'nada a fazer'} (${files.length} arquivo(s)).`, { tipo: 'ok' });
        // [25/09/2026] MUDADO -- espera de verdade as gravações/atualizações terminarem antes do finally
        // desligar o ícone girando (ver comentário grande no fim do fluxo).
        App.setBulkSaveStatus?.('⏳ Finalizando importação…');
        try { await DB.flushPendingMapSaves?.(); } catch (e) { /* melhor esforço */ }
        try { await App._refreshCurrentView?.(); } catch (e) { /* melhor esforço */ }
        try { await window.AmbientePhotos?.refreshIfOpen?.(); } catch (e) { /* melhor esforço */ }
        return;
      }

      // Reencaixa `item.ambienteId` no mapa CERTO (o de onde o item veio no
      // backup — via `mapIdRemap`, resolvido na FASE 2 acima), em vez de
      // forçar tudo no mapa "atual" do aparelho como antes desta correção. Um
      // ambienteId que não está no remapeamento mas já bate com um mapa
      // LOCAL válido (ex.: reimportando neste mesmo aparelho, sem mudança de
      // mapa nenhuma) é mantido como está; só cai pro mapa "atual" como
      // último recurso quando não sobra nenhuma das duas opções (backup
      // antigo/de outro aparelho sem informação de mapa nenhuma).
      if (todosOsItens.some((it) => it?.ambienteId)) {
        const mapasLocaisIds = new Set((await DB.getAllMaps()).map((m) => m.id));
        let singleMap = null;
        const remapeados = [];
        for (const it of todosOsItens) {
          if (!it || !it.ambienteId) { remapeados.push(it); continue; }
          let destino = mapIdRemap.get(it.ambienteId) || (mapasLocaisIds.has(it.ambienteId) ? it.ambienteId : null);
          if (!destino) {
            if (!singleMap) singleMap = await DB.getOrCreateSingleMap();
            destino = singleMap.id;
          }
          remapeados.push(destino === it.ambienteId ? it : { ...it, ambienteId: destino });
        }
        todosOsItens = remapeados;
      }

      // [26/09/2026] NOVO -- (2) contra o banco local: patrimônio EXATAMENTE igual ao já cadastrado aqui (mesmo id,
      // mesma impressão digital e, havendo as duas, mesma foto anexada) não é conflito nem cópia -- é o mesmo
      // registro; simplesmente não entra de novo (contado como "idêntico(s), sem alteração" no resumo).
      let itensIdenticosAoLocal = 0;
      {
        const restantes = [];
        for (const it of todosOsItens) {
          if (await DB.itemIdenticoAoLocal(it, fotosImportadasPorId)) itensIdenticosAoLocal++;
          else restantes.push(it);
        }
        todosOsItens = restantes;
      }
      if (!todosOsItens.length) {
        const partes = [];
        if (itensIdenticosAoLocal + itensIdenticosNoLote) partes.push(`${itensIdenticosAoLocal + itensIdenticosNoLote} patrimônio(s) idêntico(s) — sem alteração`);
        if (rMaps.criados) partes.push(`${rMaps.criados} mapa(s) novo(s)`);
        if (rMaps.atualizados) partes.push(`${rMaps.atualizados} mapa(s) com a planta substituída`);
        if (rMaps.mantidos) partes.push(`${rMaps.mantidos} mapa(s) mantido(s) como já estavam`);
        if (falhasLeitura) partes.push(`${falhasLeitura} arquivo(s) não lido(s)`);
        Utils.toast(`Backup importado ✓ — ${partes.join(', ') || 'nada a fazer'}.`, { type: 'ok', duration: 5500 });
        EventLog.log(`Backup importado: ${partes.join(', ') || 'nada a fazer'} (${files.length} arquivo(s)).`, { tipo: 'ok' });
        App.setBulkSaveStatus?.('⏳ Finalizando importação…');
        try { await DB.flushPendingMapSaves?.(); } catch (e) { /* melhor esforço */ }
        try { await App._refreshCurrentView?.(); } catch (e) { /* melhor esforço */ }
        try { await window.AmbientePhotos?.refreshIfOpen?.(); } catch (e) { /* melhor esforço */ }
        return;
      }

      // FASE 4: pergunta o que fazer com duplicados, SÓ SE houver algum (mesmo
      // ID ou mesmo patrimônio já cadastrado aqui) — um backup 100% novo não
      // interrompe o usuário com pergunta nenhuma.
      const conflitos = await DB.countImportConflicts(todosOsItens);
      let onDuplicate = 'ambos';
      let aplicarATodos = true;
      if (conflitos > 0) {
        const resultado = await Utils.showChoiceModal({
          title: 'Itens já existentes encontrados',
          message: `${conflitos} de ${todosOsItens.length} item(ns) deste backup já existem aqui (mesmo ID ou mesmo número de patrimônio). Quer manter os dois (item importado vira uma entrada separada) ou atualizar os já existentes com os dados importados?`,
          choices: [
            { value: 'ambos', label: '➕ Manter os dois' },
            { value: 'atualizar', label: '🔁 Atualizar os já existentes', secondary: true },
            { value: 'cancelar', label: 'Cancelar importação', secondary: true },
          ],
          checkbox: { label: 'Aplicar esta escolha a todos os conflitos (desmarque para revisar um por um)', defaultChecked: true, autoSubmitOnUncheck: true },
        });
        if (!resultado || !resultado.value || resultado.value === 'cancelar') { Utils.toast('Importação cancelada — nada foi alterado.', { type: 'warn' }); return; }
        onDuplicate = resultado.value;
        aplicarATodos = resultado.checked;
      }

      // FASE 5: aplica de fato.
      //  - "Aplicar a todos" marcado (padrão): _importApplyAll() aplica o
      //    lote inteiro de uma vez, com a MESMA regra escolhida acima —
      //    "manter os dois" gera ID novo só quando o ID batia (mantém como
      //    está quando só o patrimônio batia); "atualizar" mescla campo a
      //    campo no item existente, sem apagar o que este backup não trouxe.
      //  - Desmarcado: revisa CADA conflito individualmente (_importReviewOneByOne),
      //    perguntando manter os dois / atualizar / pular para cada um, com
      //    opção de parar a revisão a qualquer momento (o que já foi
      //    aplicado até ali permanece).
      // Em ambos os casos, o resultado inclui os itens criados/o "antes" dos
      // atualizados — dá pra desfazer a importação INTEIRA de uma vez (Ctrl+Z),
      // mesmo sendo várias mutações separadas no banco.
      try {
        const r = aplicarATodos
          ? await this._importApplyAll(todosOsItens, onDuplicate)
          : await this._importReviewOneByOne(todosOsItens);
        const partes = [];
        if (r.criados) partes.push(`${r.criados} novo(s)`);
        if (r.atualizados) partes.push(`${r.atualizados} atualizado(s)`);
        if (r.ignorados) partes.push(`${r.ignorados} ignorado(s) (sem dados suficientes)`);
        if (itensIdenticosAoLocal + itensIdenticosNoLote) partes.push(`${itensIdenticosAoLocal + itensIdenticosNoLote} idêntico(s) — sem alteração`);   // [26/09/2026] NOVO
        // Pedido do usuário (28/08/2026): mapas/fotos de ambiente entram no
        // MESMO resumo dos patrimônios quando o backup trouxer as duas
        // coisas juntas (ver FASE 2/3 acima) — antes desta rodada, mapas
        // eram simplesmente ignorados na importação, então nunca apareciam
        // aqui nem em lugar nenhum.
        if (rMaps.criados) partes.push(`${rMaps.criados} mapa(s) novo(s)`);
        if (rMaps.atualizados) partes.push(`${rMaps.atualizados} mapa(s) com a planta substituída`);
        if (rMaps.mantidos) partes.push(`${rMaps.mantidos} mapa(s) mantido(s) como já estavam`);
        { // [26/09/2026] CORRIGIDO -- fotos de patrimônio (tipo 'patrimonio') contadas à parte, não como "de ambiente"
          const _fotosImp = todasMapPhotos.concat(todasFotosAmbiente);
          const _nFotoPat = _fotosImp.filter((f) => f && f.tipo === 'patrimonio').length;
          if (_fotosImp.length - _nFotoPat) partes.push(`${_fotosImp.length - _nFotoPat} foto(s) de ambiente`);
          if (_nFotoPat) partes.push(`${_nFotoPat} foto(s) de patrimônio`);
        }
        if (falhasLeitura) partes.push(`${falhasLeitura} arquivo(s) não lido(s)`);
        Utils.toast(`Backup importado ✓ — ${partes.join(', ') || 'nada a fazer'}.`, { type: 'ok', duration: 5500 });
        EventLog.log(`Backup importado: ${partes.join(', ') || 'nada a fazer'} (${files.length} arquivo(s)).`, { tipo: 'ok' });
        if (r.criadosItens?.length || r.atualizadosAntes?.length) {
          const criadosItens = r.criadosItens, atualizadosAntes = r.atualizadosAntes;
          History.push({
            label: `importar ${criadosItens.length + atualizadosAntes.length} item(ns)`,
            undo: async () => {
              for (const it of criadosItens) await DB.deleteItem(it.id);
              for (const a of atualizadosAntes) await DB.putItemRaw(a.before);
            },
            redo: async () => {
              for (const it of criadosItens) await DB.putItemRaw(it);
              for (const a of atualizadosAntes) await DB.updateItem(a.before.id, a.raw);
            },
          });
        }
      } catch (err) {
        console.error('Falha ao importar backup:', err);
        Utils.toast('Erro ao importar: ' + err.message, { type: 'danger', duration: 6000 });
        EventLog.log(`Falha ao importar backup: ${err.message}`, { tipo: 'erro' });
      }
      // [25/09/2026] MUDADO -- pedido verbatim: "a barrinha chega ao 100%, porém ainda vai salvar os arquivos.
      // Durante todo o processo deve ter algum ícone animado". A barrinha fica cheia (100%) e o ícone continua
      // girando enquanto as gravações adiadas (mapas) terminam e as telas são recarregadas -- só DEPOIS disso o
      // finally abaixo desliga o modo em lote (e o ícone).
      App.setBulkSaveStatus?.('⏳ Finalizando importação…', { current: 1, total: 1 });
      try { await DB.flushPendingMapSaves?.(); } catch (e) { /* melhor esforço */ }
      try { await App._refreshCurrentView?.(); } catch (e) { /* melhor esforço */ }
      try { await window.AmbientePhotos?.refreshIfOpen?.(); } catch (e) { /* melhor esforço */ }
      _loteConcluido = true;
      } finally {
        // Desliga o "modo em lote" do selo (ver App.setBulkSaveStatus) não
        // importa como o fluxo termina — sucesso, cancelamento numa das
        // perguntas (mapas/duplicados) ou erro inesperado no meio do
        // caminho (`_loteConcluido` só existe pra documentar a intenção,
        // não é usada na decisão: o finally cobre TODO caminho de saída).
        App.clearBulkSaveStatus?.();
      }
  },

  async mount(container) {
    this._container = container;
    const cfg = await DB.getAllSettings();
    // Pedido do usuário (27/08/2026): "Como salvar os arquivos" deve estar
    // selecionado, POR PADRÃO, em "Um único arquivo com o catálogo completo"
    // — já era esse o comportamento pra quem NUNCA tivesse mexido na opção
    // (ver o HTML mais abaixo e autosave.js, que já usava 'unico' como
    // padrão), mas se alguma instalação ficou com outro modo gravado de uma
    // versão anterior, corrige aqui, UMA VEZ só (a flag abaixo evita corrigir
    // de novo depois — a partir daí a pessoa é livre pra escolher qualquer
    // modo sem o app voltar a mexer nisso sozinho).
    if (!(await DB.getSetting('_migAutoSaveModoUnico27ago', false))) {
      await DB.setSetting('autoSaveModoArquivo', 'unico');
      await DB.setSetting('_migAutoSaveModoUnico27ago', true);
      cfg.autoSaveModoArquivo = 'unico';
    }
    const total = await DB.countItems();
    // O ID nunca é lido/gerado à parte — é SEMPRE um hash do nome, calculado
    // na hora (pedido do usuário, 26/08/2026 — ver DB.computeConferenciaId).
    // Muda sozinho quando o nome muda (ver #st-conf-nome onchange, abaixo).
    cfg.conferenciaId = DB.computeConferenciaId(cfg.conferenciaNome);

    // Quatro cenários: PC/Celular × com-servidor/sem-servidor (pedido do
    // usuário: "não deve ser mais PC+câmera ou celular+câmera, deve ser só
    // PC ou celular E 'com' ou 'sem' servidor" — a antiga relação de 5
    // cenários, com um cenário misto "câmera no celular, servidor no PC"
    // separado, virou só isso: onde tinha detalhe de câmera/rede, agora é
    // texto dentro do próprio cenário "com servidor", ver _cenarioTexto).
    // Migra valores antigos salvos por versões anteriores do app para as
    // novas chaves, e — sem escolha prévia salva (instalação nova, ou valor
    // antigo "nenhum") — já pré-seleciona "sem servidor" do tipo de
    // aparelho detectado, em vez de deixar em branco.
    const MIGRACAO_CENARIO = { 'pc-pc': 'pc-com-servidor', 'pc-servidor-celular-camera': 'pc-com-servidor', 'celular-celular': 'celular-com-servidor' };
    if (MIGRACAO_CENARIO[cfg.cenarioServidor]) {
      cfg.cenarioServidor = MIGRACAO_CENARIO[cfg.cenarioServidor];
      await DB.setSetting('cenarioServidor', cfg.cenarioServidor);
    }
    if (!cfg.cenarioServidor || cfg.cenarioServidor === 'nenhum') {
      cfg.cenarioServidor = Utils.isMobileDevice() ? 'celular-sem-servidor' : 'pc-sem-servidor';
      await DB.setSetting('cenarioServidor', cfg.cenarioServidor);
    }
    const semServidor = (v) => v === 'pc-sem-servidor' || v === 'celular-sem-servidor';

    // NOVO (08/09/2026), pedido verbatim: "Isso deve ser configuravel
    // em alguma secao das 'configuracoes do app', se ao selecionar a
    // tela que sera exibida, ira abrir em tela cheia ou nao."
    const wsFullscreen = cfg.workspaceFullscreenConfig || {};

    const geoConcedida = await Geo.isPermissionGranted();
    const camConcedida = await this._cameraPermissionGranted();
    const iconesAtivo = await Icons.isEnabled();
    const iconesRemoto = await Icons.remoteEnabled();
    const iconesFallback = await Icons.getFallbackMode();
    const iconAliases = await Icons.getAliases();
    const persistSuportado = typeof navigator !== 'undefined' && !!navigator.storage?.persist;
    const persistido = persistSuportado && (await DB.isStoragePersisted());
    const ipCapturaAtivo = await Session.isIpCaptureEnabled();
    const autoExportAtivo = await AutoExport.isEnabled();
    const autoExportIntervalo = await AutoExport.getIntervalMin();
    const autoExportDestinos = await AutoExport.getDestinos();
    const autoExportIncluirImagens = await AutoExport.getIncluirImagens();
    const autoExportUltimo = await AutoExport.getLastExportAt();
    // Pedido do usuário (rodada 51): "Deve ser identificado se o app está
    // rodando pelo 'file:///' (sem servidor) ou por um servidor local. Esta
    // informação deve ficar logo abaixo da versão." Reaproveita a MESMA
    // detecção já usada pelo card "🖥️ Servidor e rede" (StorageStatus,
    // `_detectEnv` — `location.protocol === 'file:'`, e um HEAD pro
    // servidor pra tentar identificar PHP/Node pelos headers), pra não
    // duplicar essa lógica num segundo lugar.
    const envInfo = await StorageStatus._detectEnv();
    const envLabel = envInfo.isFile
      ? '📄 Rodando direto do arquivo (file:///) — sem servidor'
      : `🖥️ Rodando por servidor local${envInfo.serverKind && envInfo.serverKind !== 'desconhecido' ? ' (' + (envInfo.serverKind === 'php' ? 'PHP' : envInfo.serverKind === 'node' ? 'Node' : envInfo.serverKind) + ')' : ''}`;

    const cfgTextoSelecionavel = await DB.getSetting('configAppTextoSelecionavel', false);   // [312ª] cadeado da seleção de texto
    container.innerHTML = `
      <div class="view-pad settings-raiz${cfgTextoSelecionavel ? ' settings-raiz--selecionavel' : ''}">

        <!-- Pedido do usuário (28/08/2026): "deve aparecer a versão do app
             e data da última atualização acima dos botões do topo". Ver
             Utils.APP_VERSION/APP_LAST_UPDATE (js/utils.js) — mantidos na
             mão junto com CACHE_VERSION de sw.js. -->
        <div class="settings-appversion">📦 Catalogação de Itens ${Utils.escapeHtml(Utils.APP_VERSION)} · última atualização em ${Utils.escapeHtml(Utils.APP_LAST_UPDATE)}</div>
        <!-- Pedido do usuário (rodada 51): "Deve ser identificado se o app
             está rodando pelo 'file:///' (sem servidor) ou por um servidor
             local [...] logo abaixo da versão." -->
        <div class="settings-appversion" style="margin-top:2px; opacity:0.85; font-size:12px">${envLabel}</div>

        <div class="settings-close-bar">
          <!-- NOVO (01/09/2026), item #4 do pedido de 12 itens, verbatim:
               "Nas 'configurações do app' deve ter um botão para redefinir os
               padrões do app (deve afetar todas as opções de todos os menus
               do app)." Fica na barra de fechar (fora de qualquer
               data-cat="...") de propósito — é o único lugar da tela que
               aparece em TODAS as abas ao mesmo tempo, já que o botão não
               pertence a uma categoria específica, afeta todas. Ver o
               método _resetarPadroesDoApp pra a lista completa do que é
               resetado (e o que é deliberadamente preservado: mapa atual
               selecionado, nome da conferência, identidade do aparelho,
               backups/dados cadastrados). -->
          <!-- [312ª] pedido verbatim: "Em 'configurações do app', para tudo que há, deve ter um cadeado no cabeçalho para controlar se é
               possível selecionar textualmente as coisas ou não, assim como há um cadeado que controlar a seleção das 'configurações 3D' no
               'Ver em 3D'." Mesmo comportamento do 🔒/🔓 das Configurações 3D: fechado (padrão) = textos não selecionáveis; aberto = tudo
               selecionável (títulos, opções, descrições, versão). Fica guardado no aparelho ('configAppTextoSelecionavel'). -->
          <button type="button" class="icon-btn sm" id="st-toggle-selecionavel" aria-pressed="${cfgTextoSelecionavel ? 'true' : 'false'}" title="${cfgTextoSelecionavel ? 'Desativar a seleção de texto nas Configurações do app' : 'Ativar a seleção de texto nas Configurações do app'}" style="margin-right:auto">${cfgTextoSelecionavel ? '🔓' : '🔒'}</button>
          <button class="btn secondary sm" id="st-reset-padroes" title="Redefinir TODAS as opções de TODOS os menus do app para os valores de fábrica (não apaga itens, fotos, mapas nem backups)">↩️ Redefinir padrões do app</button>
          <button class="btn secondary sm" id="st-fabrica" title="Restaura tudo ao padrão de fábrica e desvincula os dados salvos (IndexedDB) do app">🏭 Carregar Configurações de Fábrica</button>
          <button class="btn secondary sm" id="st-close" title="Fechar as configurações e voltar">✕ Fechar</button>
        </div>

        <div class="settings-cats" id="settings-cats">
          ${this.SETTINGS_CATS.map((c) => `<button type="button" class="settings-cat-tab ${c.key === 'servidor' ? 'so-servidor' : ''} ${c.key === this._activeSettingsCat ? 'active' : ''}" data-cat="${c.key}" title="${Utils.escapeHtml(this._rotuloCat303(c, 'title'))}">${this._rotuloCat303(c, 'label')}</button>`).join('')}
        </div>

        <div class="settings-section so-dados" data-cat="catalogo"><!-- [303ª] só com o que usa: so-dados -->
          <h3>📦 Catálogo</h3>
          <p style="font-size:13px; color:var(--text-dim)">${total} item(ns) cadastrado(s).</p>
          <div style="display:flex; gap:8px; flex-wrap:wrap">
            <!-- [223ª] "Deixe apenas dois botões. O botão 'Importar backup' e o botão 'Exportar backup'. O botão de importar deve reconhecer .json
                 e .txt ao mesmo tempo [...] Ao clicar no botão de exportar, deve ter 2 abas: a atual, que é a .json e uma outra para o .txt"
                 (TAGS e ASCII, cada uma com o mapa atual e o exemplo comentado) — ver _openExportModal (abas) e o #st-import abaixo. -->
            <!-- [227ª] ordem pedida: primeiro "Importar backup", depois "Exportar backup" -->
            <label class="btn secondary sm" style="cursor:pointer" title="Importar backups .json (pode selecionar vários de uma vez) e/ou mapas em texto .txt (tags ou planta ASCII — o formato é detectado sozinho)">⬆️ Importar backup
              <input type="file" id="st-import" accept="application/json,.json,.txt,text/plain,.zip,.7z,.rar,.tar,.gz,.tgz,.xz,.bz2" multiple class="hidden">
            </label>
            <button class="btn secondary sm" id="st-export" title="Exportar: aba .json (patrimônios, imagens, mapas — backup completo) e aba .txt (mapa em texto com tags ou em planta ASCII, e os exemplos comentados)">⬇️ Exportar backup</button>
          </div>
          <p style="font-size:11.5px; color:var(--text-dim); margin-top:10px" id="st-persist-status">
            ${!persistSuportado ? 'Este navegador não suporta pedir armazenamento persistente — os dados continuam salvos normalmente aqui, só sem essa garantia extra do navegador contra limpeza automática por falta de espaço.'
              : persistido ? '🔒 Armazenamento persistente ativo — o navegador evita apagar os dados deste app sozinho por falta de espaço. Uma conferência pode continuar em outro dia com os itens intactos (a não ser que os dados do site sejam limpos manualmente).'
              : '⚠️ Armazenamento ainda não confirmado como persistente.'}
          </p>
          ${persistSuportado && !persistido ? '<button class="btn secondary sm" id="st-persist-btn" title="Pedir ao navegador para não apagar os dados deste app automaticamente por falta de espaço">🔒 Ativar armazenamento persistente</button>' : ''}
        </div>

        <!-- Pedido do usuário (28/08/2026): "Arrume algum jeito de colocar
             um botão no app [...] para forçar o navegador a recarregar os
             arquivos todos, sem usar o cache. Para não precisar ficar
             excluindo, toda hora, os 'dados de navegação'." O app já tem
             atualização automática (verifica a cada 20min/ao voltar pra
             aba — ver app.js _registerServiceWorker), mas em alguns casos
             (proxy/servidor intermediário guardando uma cópia antiga,
             navegador demorando pra perceber a troca) só um recarregamento
             manual "sem cache nenhum" resolve — este botão faz na mão,
             dentro do app, o que apagar os "dados de navegação" (Service
             Worker + Cache Storage) faria no navegador, sem precisar mexer
             nas configurações dele nem perder os dados cadastrados (só o
             CACHE dos arquivos do app — nada de IndexedDB/patrimônios é
             tocado, ver App.forceHardReload em app.js). -->
        <div class="settings-section" data-cat="catalogo">
          <h3>🔄 Atualização do app</h3>
          <p style="font-size:12.5px; color:var(--text-dim)">O app já verifica sozinho se há uma versão mais nova (a cada 20 min, ou ao voltar pra esta aba) e recarrega automaticamente quando encontra. Se mesmo assim a tela parecer "presa" numa versão antiga, force uma recarga completa abaixo — refaz o download de TODOS os arquivos do app direto do servidor, sem usar nada guardado (Service Worker + cache do app). Não apaga nenhum patrimônio/foto/mapa cadastrado.</p>
          <button class="btn secondary sm" id="st-force-reload" title="Descarta o Service Worker e o cache do app, e recarrega a página do zero, direto da rede">🔄 Forçar atualização (sem cache)</button>
        </div>

        <!-- NOVO (09/09/2026), pedido verbatim: "Coloque o antigo método
             de apresentação das coisas sem o BSP splitter screen /
             dockable [...] Essa alteração de layout pode ser feita pelas
             'configurações do app' em uma seção para isso. Faça um
             transicionador fácil e rápido entre os dois modos de
             visualização do app BSP/dockable ou o outro jeito." — ver
             js/classicmode.js (window.ClassicMode). Este toggle é
             equivalente ao botão 🔀 do cabeçalho (mesma troca de modo,
             mesmo estado salvo em "layoutMode") — só um 2º jeito de
             acessar a mesma alternância, agora com uma explicação mais
             longa do que cada modo faz, que não cabe no atributo title
             de um ícone. -->
        <div class="settings-section" data-cat="catalogo">
          <h3>🖥️ Layout do app</h3>
          <p style="font-size:12.5px; color:var(--text-dim)">
            Como as telas do app são apresentadas. O botão 🔀 no cabeçalho (ao
            lado de "⚙️ Configurações"/"❓ Ajuda") faz a MESMA troca, a
            qualquer momento — este toggle é só mais um jeito de chegar nela.
          </p>
          <label class="radio-opt" style="margin-top:8px">
            <input type="checkbox" id="st-layout-classico" ${ClassicMode?.isActive?.() ? 'checked' : ''}>
            <span><span class="t">📱 Usar o layout Clássico (tela cheia, uma tela por vez, barra inferior)</span><br><span class="d">Desmarcado: 🧩 Workspace — blocos redimensionáveis estilo Blender, com a tela "Info"/"Botões" próprias. Marcado (padrão de fábrica): o jeito antigo — Tabela/Cartões/Fotos/Mapa/Buscar em tela cheia, um de cada vez, com barra inferior fixa (igual o app era antes do Workspace existir).</span></span>
          </label>
          <!-- [10/09/2026] Pedido verbatim: "A splash screen deve sempre
               aparecer. Uma opção nas 'configurações do app' deve servir
               para habilitar/desabilitar que sempre aparece no boot." —
               ver ClassicMode.openSplashScreen()/_SPLASH_SEMPRE_KEY em
               js/classicmode.js, chamada (sem bloquear o boot) por
               App._boot() em app.js. Desmarcar aqui NÃO apaga o modo já
               escolhido ('Conferência de patrimônios'/'Mapeamento de
               ambientes') — só para de mostrar a janela sozinha a cada
               vez que o app abre; ainda dá pra reabri-la manualmente por
               Ajuda ('?') → "Tela de Abertura" (ver js/mapview.js). -->
          <label class="radio-opt so-doismodos" style="margin-top:8px"><!-- [303ª] a Tela de Abertura só existe com os 2 modos de operação -->
            <input type="checkbox" id="st-splash-sempre" ${cfg.splashSempreAoAbrir !== false ? 'checked' : ''}>
            <span><span class="t">🎬 Mostrar a Tela de Abertura ao iniciar o app</span><br><span class="d">Marcado (padrão): a janela "Modo de operação" (Conferência de patrimônios / Mapeamento de ambientes) aparece toda vez que o app é aberto — feche com "✕" ou clicando fora dela sem precisar escolher nada. Desmarcado: o app abre direto, sem essa janela (ainda pode ser reaberta por Ajuda ('?') → "Tela de Abertura").</span></span>
          </label>
        </div>

        <div class="settings-section so-conferencia" data-cat="catalogo"><!-- [303ª] só com o que usa: so-conferencia -->
          <h3>🗂️ Conferência de patrimônio</h3>
          <p style="font-size:12.5px; color:var(--text-dim)">
            Identifica a QUAL conferência de patrimônio os itens cadastrados neste aparelho
            pertencem — todo item novo já nasce marcado com ela. Isso permite, ao juntar
            arquivos de vários celulares/PCs na ferramenta de unificação, saber que todos são
            da MESMA conferência (e avisar se algum vier de outra, por engano).
            Além disso, o ID evita conflito quando mais de uma conferência é feita ao mesmo
            tempo — por exemplo, em empresas diferentes: um mesmo número de patrimônio, como
            215513, pode existir legitimamente em ambas. Isso não é erro — cada empresa
            patrimoniou seus próprios ativos e chegou a esse número por conta própria. É o ID
            da conferência que distingue "conferência de patrimônio da empresa A" de
            "conferência de patrimônio da empresa B", mesmo quando o número do patrimônio se
            repete entre elas.
          </p>
          <!-- [305ª] pedido verbatim: "se for escolhido o 'Modo de operação' 'Conferência de patrimônios', então, aparece um botão amarelo no topo da tela
               direcionando até este campo para definir um nome. Isto deve ser controlado por um habilitador, na própria seção. Por padrão habilitado." -->
          <label class="field" style="flex-direction:row; gap:8px; align-items:center" title="Ligado (padrão): enquanto a conferência não tiver nome, aparece no topo da tela o aviso amarelo que leva até o campo abaixo. Desligado: o aviso não aparece (o nome continua podendo ser definido aqui).">
            <input type="checkbox" id="st-conf-aviso" style="width:auto"${cfg.avisoNomeConferencia === false ? '' : ' checked'}>
            <span class="lbl" style="margin:0">Mostrar o aviso amarelo no topo ("Defina o nome…") enquanto não houver nome</span>
          </label>
          <label class="field">
            <span class="lbl">Nome desta conferência</span>
            <input type="text" id="st-conf-nome" value="${Utils.escapeHtml(cfg.conferenciaNome || '')}" placeholder="ex: Conferência de patrimônio 2026 — Matriz">
          </label>
          <p style="font-size:11px; color:var(--text-dim); font-family:monospace; cursor:help" id="st-conf-id-line" title="Este ID é gerado automaticamente como um hash (uma &quot;impressão digital&quot; determinística, calculada aqui mesmo no aparelho) do NOME da conferência acima — não é sorteado nem guardado à parte. O MESMO nome, em QUALQUER aparelho, sempre gera o MESMO ID, sem precisar copiar ou sincronizar nada — é assim que a ferramenta de unificação reconhece arquivos da mesma conferência. Mudar o nome muda o ID junto.">ID da conferência: ${Utils.escapeHtml(cfg.conferenciaId)}</p>
          <!-- Botão "Unificar fontes diferentes" removido daqui (pedido do
               usuário, rodada 51: "Em 'configurações do app', exclua o
               botão 'Unificar fontes diferentes'.") — a ferramenta em si
               (js/unify.js, rota "unificar") continua existindo/acessível,
               só o atalho por este botão saiu. -->
          <div style="display:flex; gap:8px; flex-wrap:wrap">
            <button class="btn secondary sm" id="st-conf-nova" title="Limpa o nome desta conferência (o ID é sempre um hash dele — veja acima) para você digitar o nome de uma conferência DIFERENTE, sem misturar com a anterior">🔄 Iniciar nova conferência</button>
          </div>
        </div>

        <div class="settings-section so-dados" data-cat="backup"><!-- [303ª] só com o que usa: so-dados -->
          <h3>⏱️ Exportação automática periódica</h3>
          <p style="font-size:12.5px; color:var(--text-dim)">
            Gera um backup só com os itens NOVOS desde a última rodada, a cada X
            minutos, e envia para o(s) destino(s) marcado(s) abaixo. Os itens já
            vão pro servidor local (se configurado em "📡 Sincronização"), na hora
            do cadastro — isto aqui é complementar, mais um jeito de garantir
            backup. <b>Só funciona com o app aberto nesta aba</b> — se fechar,
            para (não existe segundo plano numa página web comum).
          </p>
          <label class="radio-opt">
            <input type="checkbox" id="st-autoexport-ativo" ${autoExportAtivo ? 'checked' : ''}>
            <span><span class="t">Ativar exportação automática periódica</span><br><span class="d">Desativada por padrão.</span></span>
          </label>
          <label class="field" style="margin-top:8px; max-width:200px">
            <span class="lbl">A cada quantos minutos</span>
            <input type="number" id="st-autoexport-intervalo" min="1" step="1" value="${autoExportIntervalo}">
          </label>
          <div style="margin-top:10px">
            <span style="font-size:13px; font-weight:600">Enviar para:</span>
            <label class="radio-opt" style="padding:4px 0">
              <input type="checkbox" class="autoexport-dest" value="download" ${autoExportDestinos.includes('download') ? 'checked' : ''}>
              <span class="t" style="font-size:13.5px">⬇️ Baixar arquivo neste aparelho</span>
            </label>
          </div>
          <label class="radio-opt" style="margin-top:4px">
            <input type="checkbox" id="st-autoexport-imagens" ${autoExportIncluirImagens ? 'checked' : ''}>
            <span><span class="t">Incluir fotos/ícones no backup automático</span><br><span class="d">Ativado por padrão — desative para arquivos bem menores e mais rápidos de enviar.</span></span>
          </label>
          <p style="font-size:11.5px; color:var(--text-dim); margin-top:8px">
            Última exportação automática: ${autoExportUltimo ? Utils.formatDateTime(autoExportUltimo) : 'nunca'}.
          </p>
          <button class="btn secondary sm" id="st-autoexport-now" style="margin-top:6px" title="Roda uma exportação agora mesmo, fora do horário programado">▶️ Exportar agora</button>
        </div>

        <div class="settings-section so-dados so-servidor" data-cat="backup"><!-- [303ª] só com o que usa: so-dados so-servidor -->
          <h3>💾 Salvamento automático em arquivo</h3>
          <label class="radio-opt">
            <input type="checkbox" id="st-autosave-ativo" ${cfg.autoSaveAtivo ? 'checked' : ''}>
            <span><span class="t">Salvar cada item automaticamente no servidor local</span><br><span class="d">Ao confirmar um item na captura, ele é enviado para a URL do servidor (acima) e gravado em arquivo — sem precisar exportar manualmente. Exige o servidor local configurado.</span></span>
          </label>
          <label class="field" style="margin-top:8px">
            <span class="lbl">Como salvar os arquivos</span>
            <select id="st-autosave-modo">
              <option value="individual" ${cfg.autoSaveModoArquivo === 'individual' ? 'selected' : ''}>Um arquivo por item</option>
              <option value="unico" ${(!cfg.autoSaveModoArquivo || cfg.autoSaveModoArquivo === 'unico') ? 'selected' : ''}>Um único arquivo com o catálogo completo</option>
              <option value="ambos" ${cfg.autoSaveModoArquivo === 'ambos' ? 'selected' : ''}>Ambos</option>
            </select>
          </label>
          <label class="field" style="margin-top:8px">
            <span class="lbl">Formato extra do catálogo completo (além do .json, que é sempre mantido)</span>
            <select id="st-autosave-formato">
              <option value="nenhum" ${(!cfg.autoSaveFormatoExtra || cfg.autoSaveFormatoExtra === 'nenhum') ? 'selected' : ''}>Só .json (padrão)</option>
              <option value="txt-simples" ${cfg.autoSaveFormatoExtra === 'txt-simples' ? 'selected' : ''}>+ .txt simples (setor/data + "patrimônio tipo" por linha)</option>
              <option value="csv-completo" ${cfg.autoSaveFormatoExtra === 'csv-completo' ? 'selected' : ''}>+ .csv completo (Excel/planilhas)</option>
              <option value="ambos-formatos" ${cfg.autoSaveFormatoExtra === 'ambos-formatos' ? 'selected' : ''}>+ .txt simples E .csv completo</option>
            </select>
          </label>
          <p style="font-size:12px; color:var(--text-dim); margin-top:8px">
            O arquivo <code>catalogo-unico.json</code> é sempre mantido (é o que a sincronização
            entre aparelhos usa) na mesma pasta do servidor. Escolhendo um formato extra acima,
            <code>catalogo-simples.txt</code> e/ou <code>catalogo-completo.csv</code> também são
            gerados ali, sempre atualizados com o catálogo inteiro.
          </p>
          ${!cfg.autoSaveAtivo ? `<p style="font-size:12px; color:var(--text-dim); margin-top:8px">
            Sem isso ativado, os itens ficam só no IndexedDB do navegador que os cadastrou.
            Enquanto não configurar o servidor, use o botão "⬇️ Sessão" na tela Capturar
            (ou "⬇️ Exportar backup" aqui em cima) para baixar o que já foi catalogado.
          </p>` : ''}
        </div>

        <div class="settings-section so-dados" data-cat="backup"><!-- [303ª] só com o que usa: so-dados -->
          <h3>✉️ Envio das informações por email</h3>
          <label class="field">
            <span class="lbl">Email de destino</span>
            <input type="email" id="st-email-to" value="${Utils.escapeHtml(cfg.emailDestino || '')}" placeholder="ex: equipe@empresa.com">
          </label>
          <label class="field">
            <span class="lbl">Assunto padrão</span>
            <input type="text" id="st-email-subject" value="${Utils.escapeHtml(cfg.emailAssunto || 'Catalogação de itens')}">
          </label>
          <label class="field">
            <span class="lbl">Texto pré-gravado (pode editar na hora do envio também)</span>
            <textarea id="st-email-text">${Utils.escapeHtml(cfg.emailTextoPadrao || 'Segue a catalogação de itens exportada do app.')}</textarea>
          </label>

          <label class="radio-opt">
            <input type="radio" name="emailmode" value="mailto" ${(!cfg.emailModo || cfg.emailModo === 'mailto') ? 'checked' : ''}>
            <span><span class="t">Só mailto (recomendado)</span><br><span class="d">Abre seu programa de email já preenchido; você confere e clica em enviar. Não precisa de servidor.</span></span>
          </label>
          <label class="radio-opt">
            <input type="radio" name="emailmode" value="servidor" ${cfg.emailModo === 'servidor' ? 'checked' : ''}>
            <span><span class="t">Só servidor (automático)</span><br><span class="d">Envia os dados via POST para o servidor local (acima), que pode disparar o email automaticamente.</span></span>
          </label>
          <label class="radio-opt">
            <input type="radio" name="emailmode" value="ambos" ${cfg.emailModo === 'ambos' ? 'checked' : ''}>
            <span><span class="t">Ambos</span><br><span class="d">Abre o mailto E também envia para o servidor configurado.</span></span>
          </label>

          <button class="btn block" id="st-save-email" style="margin-top:14px" title="Salvar as configurações de email e servidor">Salvar configurações</button>
        </div>

        <!-- [301ª] NOVO — pedido verbatim: "Implemente, no app, a capacidade de poder exportar uma versão do app,
             usando os próprios arquivos, de forma comprimida. Deve ser possível selecionar funcionalidades do app [...]
             Só os arquivos necessários devem ser exportados para que aquelas funcionalidades selecionadas funcionem."
             Seção própria (o card 📦 Catálogo tem "apenas dois botões" por pedido da 223ª) — ver js/exportar-app.js. -->
        <div class="settings-section" data-cat="backup">
          <h3>📦 Exportar uma versão do app</h3>
          <p style="font-size:12.5px; color:var(--text-dim); line-height:1.5">
            Gera um arquivo .zip com o próprio app — inteiro ou só com as funcionalidades que você escolher
            (por exemplo, tudo menos a Planta baixa). Só os arquivos necessários entram no pacote; basta
            descompactar e abrir o <b>index.html</b>.
            ${window.ModulosApp && window.ModulosApp.recortado ? '<br>Esta cópia já é uma versão com parte das funcionalidades: dá para exportar só o que ela tem.' : ''}
          </p>
          <button class="btn secondary sm" id="st-exportar-app" title="Escolher as funcionalidades e gerar o .zip do app">📦 Exportar versão do app…</button>
        </div>

        <div class="settings-section so-dados" data-cat="catalogo"><!-- [303ª] só com o que usa: so-dados -->
          <h3>🖼️ Ícones para itens sem foto</h3>
          <p style="font-size:12.5px; color:var(--text-dim)">
            Quando não há foto (câmera bloqueada, sem câmera disponível, ou cadastro
            manual), o app tenta usar um ícone pronto com base no tipo E na descrição
            digitados — útil para itens comuns de conferência de patrimônio (informática,
            mobiliário de escritório, etc.). Sem nenhum ícone específico compatível,
            a opção abaixo decide o que aparece no lugar.
          </p>
          <label class="radio-opt">
            <input type="checkbox" id="st-icones-ativo" ${iconesAtivo ? 'checked' : ''}>
            <span><span class="t">Usar ícones prontos quando não há foto</span><br><span class="d">Ativado por padrão. As palavras-chave abaixo definem quando cada ícone é escolhido — edite à vontade.</span></span>
          </label>
          <div id="icones-lista" style="max-height:280px; overflow-y:auto; margin-top:10px; padding-right:4px; ${iconesAtivo ? '' : 'opacity:.45; pointer-events:none'}">
            ${Object.keys(Icons.LIBRARY).map((key) => `
              <div style="display:flex; align-items:center; gap:8px; padding:5px 0; border-bottom:1px solid var(--border)">
                <span style="width:24px; height:24px; flex:none; display:inline-flex; align-items:center; justify-content:center; color:var(--text-dim)">${Icons.svgForKey(key)}</span>
                <span style="width:96px; flex:none; font-size:11px">${Utils.escapeHtml(Icons.LIBRARY[key].label)}</span>
                <input type="text" class="icon-alias-input" data-key="${key}" value="${Utils.escapeHtml(Icons.aliasesToText(iconAliases[key]))}" placeholder="palavras-chave separadas por vírgula" style="flex:1; font-size:11px">
              </div>`).join('')}
          </div>
          <div style="display:flex; gap:8px; margin-top:10px">
            <button class="btn secondary sm" id="st-icones-reset" title="Restaura as palavras-chave de todos os ícones para o padrão de fábrica">↩️ Restaurar padrões</button>
          </div>

          <div style="margin-top:14px; padding-top:10px; border-top:1px solid var(--border)">
            <span class="t" style="font-size:13px; font-weight:600">Se NÃO achar um ícone específico para o tipo/descrição:</span>
            <label class="radio-opt" style="margin-top:4px">
              <input type="radio" name="st-icones-fallback" id="st-icones-fallback-descritivo" value="descritivo" ${iconesFallback === 'descritivo' ? 'checked' : ''}>
              <span><span class="t">Ícone descritivo</span><br><span class="d">Iniciais da descrição/tipo + formas geométricas decorativas — marcado por padrão.</span></span>
            </label>
            <label class="radio-opt">
              <input type="radio" name="st-icones-fallback" id="st-icones-fallback-padrao" value="padrao" ${iconesFallback === 'padrao' ? 'checked' : ''}>
              <span><span class="t">Ícone padrão</span><br><span class="d">Um ícone genérico de caixa/pacote, igual para qualquer item sem correspondência.</span></span>
            </label>
          </div>

          <label class="radio-opt" style="margin-top:14px; padding-top:10px; border-top:1px solid var(--border)">
            <input type="checkbox" id="st-icones-internet" ${iconesRemoto ? 'checked' : ''}>
            <span><span class="t">Tentar baixar ícones extras de um repositório gratuito na internet</span><br><span class="d">Só quando o tipo digitado não bate com nenhum ícone pronto acima. Usa o serviço público Iconify (api.iconify.design), precisa de internet, e vem DESATIVADO por padrão. Se não conseguir baixar, fica registrado no "🧾 Log de eventos" abaixo — o item continua salvo normalmente, só sem esse ícone extra.</span></span>
          </label>
        </div>

        <div class="settings-section" data-cat="catalogo">
          <h3>🧾 Log de eventos</h3>
          <p style="font-size:12.5px; color:var(--text-dim)">
            Registro em sequência dos principais eventos deste aparelho (itens
            cadastrados/editados/excluídos, permissões, conexões, ícones baixados,
            erros ao salvar, etc.) — útil para conferir o que aconteceu sem precisar
            reproduzir o problema de novo. Guardado só neste aparelho, no IndexedDB (banco próprio do log), <b>sem limite</b> de quantidade
            — inclui também a abertura do app e erros de JavaScript não tratados. <!-- [312ª] era localStorage com no máximo 500 -->
          </p>
          <div style="display:flex; gap:8px; flex-wrap:wrap">
            <button class="btn secondary sm" id="st-eventlog-view" title="Ver o log de eventos deste aparelho">📜 Ver log de eventos (<span id="st-eventlog-count">${EventLog.count()}</span>)</button>
            <button class="btn danger sm" id="st-eventlog-clear" title="Apaga o log de eventos — não afeta o catálogo nem nenhum item">🗑️ Limpar log</button>
          </div>
        </div>

        

        

        <!-- Pedido do usuário (25/08/2026): "diminua para 1s o tempo para
             mandar tudo para o SSD/HD/banco de dados. Deve ter uma opção nas
             configurações do app para isso." Era uma constante fixa de
             3000ms em db.js (MAP_SAVE_DEBOUNCE_MS), agora configurável (ver
             DB.getMapSaveDebounceMs/setMapSaveDebounceMs) — PADRÃO NOVO:
             1s (era 3s). Só afeta a gravação do MAPA (walls/portas/objetos/
             etc, ver db.js saveMap — a tela com mais mutações seguidas do
             app inteiro); o catálogo de ITENS já grava na hora, sem
             debounce nenhum, não tem opção equivalente aqui porque não
             precisa (addItem/updateItem não passam por essa fila). -->
        <div class="settings-section so-mapa2d3d" data-cat="mapa"><!-- [301ª/302ª] some numa versão sem a Planta baixa e sem o 3D (ver css/style.css) -->
          <h3>⏱️ Velocidade de salvamento do mapa</h3>
          <p style="font-size:12.5px; color:var(--text-dim)">
            Editar o mapa (arrastar parede/câmera/objeto, digitar um campo etc.) já grava
            cada mudança na hora na memória — nada se perde ao fechar a aba. A gravação DE
            VERDADE no disco/banco de dados (IndexedDB) é que espera um pouco antes de
            acontecer, pra juntar uma rajada de mudanças rápidas numa gravação só, em vez de
            martelar o disco a cada tecla/arrasto. Este é esse tempo de espera — quanto menor,
            mais rápido os dados chegam no disco de verdade, mas mais gravações acontecem.
            A contagem recomeça a cada nova alteração e, quando vence, só os blocos do mapa que
            mudaram são gravados, numa única transação. O botão 💾 Salvar (ou Ctrl+S) grava na hora.
          </p>
          <label class="field" style="max-width:240px">
            <span class="lbl">Tempo de espera antes de gravar no disco (segundos)</span>
            <input type="number" id="st-mapsavedebounce" step="0.1" min="${DB.MAP_SAVE_DEBOUNCE_MIN_MS / 1000}" max="${DB.MAP_SAVE_DEBOUNCE_MAX_MS / 1000}" value="${(cfg.mapSaveDebounceMs ?? DB.MAP_SAVE_DEBOUNCE_DEFAULT_MS) / 1000}">
          </label>
          <p style="font-size:11.5px; color:var(--text-dim)">
            Padrão: ${DB.MAP_SAVE_DEBOUNCE_DEFAULT_MS / 1000}s. Mínimo ${DB.MAP_SAVE_DEBOUNCE_MIN_MS / 1000}s, máximo ${DB.MAP_SAVE_DEBOUNCE_MAX_MS / 1000}s.
          </p>
        </div>

        <!-- Pedido do usuário (27/08/2026): a seção "Conexão direta com outro
             aparelho (Wi-Fi, sem servidor)" foi REMOVIDA daqui (era a
             PRIMEIRA seção desta aba, ver histórico da rodada anterior no
             project.md) — js/p2p.js (P2PModule) continua no disco e
             app.js ainda tenta usá-lo oportunisticamente ao salvar um item
             (P2PModule.pushItem), mas sem esta UI não há mais como abrir
             uma conexão, então isso nunca mais dispara de fato; não removido
             do app inteiro de propósito, pra não mexer em mais arquivos do
             que o pedido pedia. -->
        <!-- REORGANIZADO (07/09/2026), pedido verbatim: "separe o que é
             servidor no sentido de o app estar rodando em um servidor local
             e guardando arquivos localmente da ideia de servidor no sentido
             de interagir com outros aparelhos." Antes desta rodada, um único
             card "🖥️ Servidor local (opcional)" misturava 3 ideias
             diferentes: (a) a CONEXÃO em si (URL, como montar o servidor);
             (b) ARMAZENAMENTO em arquivo por este servidor (pasta de dados,
             restaurar backup, estrutura de arquivos, IndexedDB duplo) —
             pedido do usuário: "não depende do IndexedDB [de OUTROS
             aparelhos], só pelo fato de não depender do IndexedDB [deste
             aparelho]"; (c) SINCRONIZAÇÃO com outros aparelhos (já era um
             card à parte). Viram 3 cards agora: (a) e (c) continuam com os
             mesmos nomes de sempre; (b) é o card novo "💾 Armazenamento no
             servidor" logo abaixo deste. -->
        <div class="settings-section so-servidor" data-cat="servidor"><!-- [303ª] só com o que usa: so-servidor -->
          <h3>🖥️ Servidor local (opcional)</h3>
          <!-- [322ª] pedido verbatim: "Nas 'configurações do app', em 'Servidor e rede', as explicações sobre os métodos usados de como
               montar um servidor devem aparecer ao clicar de um botão, assim como na janela de importação de objetos [...] há o botão
               'Passo a passo e detalhes'. Ao rodar por um servidor, todas as coisas devem estar preparadas, simples e intuitivas para que
               funcionem. Por exemplo, um link ou explicação rápida como 'para acessar o servidor use este link na sua rede local'."
               #st-srv322: o estado em uma olhada (preenchido por _desenharServidor322) — rodando pelo servidor?, links da rede local para
               os celulares/outros PCs, pasta de dados, guardar na pasta e o que o app faz sozinho. As explicações longas foram para
               "📖 Passo a passo e detalhes" (#st-srv-detalhes322). -->
          <div id="st-srv322" class="st-srv322"></div>
          <div style="margin:6px 0 10px"><button type="button" class="btn secondary sm" id="st-srv-toggle322" title="Mostrar/ocultar como montar um servidor (PHP, XAMPP, Node.js), o campo da URL e as opções avançadas">📖 Passo a passo e detalhes</button></div>
          <div id="st-srv-detalhes322" hidden>
          <p style="font-size:12.5px; color:var(--text-dim)">
            Um site puro (HTML/CSS/JS) não acessa o disco do computador sozinho —
            sem um servidor, não dá para gravar em arquivo nem sincronizar entre
            aparelhos. Esta seção é só sobre a CONEXÃO deste aparelho com um
            servidor local (que você mesmo hospeda); o que ele guarda em arquivo
            está no card "💾 Armazenamento no servidor" logo abaixo, e o uso com
            vários aparelhos ao mesmo tempo está em "🔗 Sincronização entre
            aparelhos", mais abaixo ainda.
          </p>
          <label class="field">
            <span class="lbl">Este aparelho é PC ou celular? E vai ter servidor ou não? (detectamos automaticamente o tipo de aparelho, e já deixamos "sem servidor" marcado)</span>
            <select id="st-cenario">
              <option value="pc-sem-servidor" ${cfg.cenarioServidor === 'pc-sem-servidor' ? 'selected' : ''}>💻 PC, sem servidor</option>
              <option value="pc-com-servidor" ${cfg.cenarioServidor === 'pc-com-servidor' ? 'selected' : ''}>💻 PC, com servidor</option>
              <option value="celular-sem-servidor" ${cfg.cenarioServidor === 'celular-sem-servidor' ? 'selected' : ''}>📱 Celular, sem servidor</option>
              <option value="celular-com-servidor" ${cfg.cenarioServidor === 'celular-com-servidor' ? 'selected' : ''}>📱 Celular, com servidor</option>
            </select>
          </label>
          <div id="st-cenario-semservidor" class="${semServidor(cfg.cenarioServidor) ? '' : 'hidden'}" style="margin:4px 0 10px">
            <button class="btn secondary sm" id="st-baixar-tudo" title="Gera um arquivo para baixar com tudo que já foi catalogado neste aparelho">⬇️ Baixar tudo que já foi catalogado</button>
          </div>
          <!-- NOVO (07/09/2026), pedido verbatim: "já que estou rodando em
               um servidor local. O próprio app deve se comunicar com o
               servidor. Usar caminhos padrão e fazer configurações
               automaticamente de modo que se possa 'ligar' o app ir fazendo
               as atividades e não se preocupar em 'Configurar a URL do
               servidor local'." Ver ServerPrefs.autoDetectarServidorLocal
               (js/serverprefs.js, chamada 1x no boot — app.js) — preenche
               este campo sozinho quando o app é aberto por http(s)://  e
               existe um receive.php/js respondendo na mesma pasta. O campo
               continua editável normalmente pra quem quiser apontar pra
               OUTRO endereço (ex.: servidor rodando em outro aparelho da
               rede) — a detecção automática só age quando este campo está
               vazio, nunca sobrescreve um valor já configurado. -->
          <label class="field ${semServidor(cfg.cenarioServidor) ? 'hidden' : ''}" id="st-webhook-url-field">
            <span class="lbl">URL do servidor — ex: http://192.168.0.10/catalogo/receive.php (o mesmo campo serve tanto para um servidor rodando NESTE aparelho quanto para um servidor rodando em OUTRO aparelho da rede — veja as abas abaixo). Se este app já foi aberto por um endereço http(s):// com um servidor respondendo na mesma pasta, este campo é preenchido sozinho.</span>
            <input type="url" id="st-webhook-url" value="${Utils.escapeHtml(cfg.servidorUrl || '')}" placeholder="http://SEU-SERVIDOR/receive.php">
          </label>
          <label class="radio-opt">
            <input type="checkbox" id="st-webhook-imgs" ${cfg.servidorIncluirImagens ? 'checked' : ''}>
            <span><span class="t">Incluir fotos/avatares nos envios ao servidor</span><br><span class="d">Aumenta bastante o tamanho enviado — desative em conexões lentas.</span></span>
          </label>

          <div id="st-server-instructions" style="font-size:12.5px; color:var(--text-dim); margin-top:10px; white-space:pre-wrap; line-height:1.5; background:var(--bg-elev); border:1px solid var(--border); border-radius:10px; padding:10px"></div>

          <div id="st-servertabs-wrap" class="${semServidor(cfg.cenarioServidor) ? 'hidden' : ''}" style="margin-top:14px; padding-top:12px; border-top:1px solid var(--border)">
            <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap; margin-bottom:8px">
              <span style="font-size:13px; font-weight:600">Como montar o servidor — escolha uma forma:</span>
              <button type="button" class="btn secondary sm" id="st-download-guia-texto" title="Baixa um arquivo de texto com o passo a passo completo das 4 formas (PHP, XAMPP, Node.js completo e Node.js simples), formatado igual a um guia">📄 Baixar guia (texto)</button>
            </div>
            <div class="st-servertabs" id="st-servertabs">
              <button type="button" class="st-servertab active" data-tab="php" title="PHP embutido — usa o comando 'php -S', vem junto com qualquer instalação do PHP, sem instalar mais nada">🐘 PHP</button>
              <button type="button" class="st-servertab" data-tab="xampp" title="XAMPP — pacote pronto com PHP + Apache, com painel gráfico (só PC)">🧩 XAMPP</button>
              <button type="button" class="st-servertab" data-tab="node" title="Node.js — alternativa ao PHP, script pronto incluso neste app">🟢 Node.js</button>
            </div>
            <div id="st-servertab-content" class="st-servertab-content"></div>
          </div>
          </div><!-- /#st-srv-detalhes322 -->
        </div>

        <!-- NOVO (07/09/2026) — card separado, pedido verbatim: "O botão
             que agora é 'Restaurar tudo a partir do servidor', o botão
             'Guardar também no IndexedDB (além do servidor)', a 'Estrutura
             de arquivos do servidor' e, se tiver outra coisa relacionada a
             salvar as coisas localmente (sem a ideia de outros aparelhos,
             só pelo fato de não depender do IndexedDB), devem ficar em um
             card a parte." Também entrou aqui (mesma ideia, "não depende do
             IndexedDB deste aparelho"): status de preferências/backup
             automático e a pasta de dados no servidor — nenhum dos dois
             tem relação com OUTROS aparelhos, só com este servidor guardando
             arquivo. -->
        <!-- REMOVIDO (07/09/2026), pedido verbatim do usuário: "exclua o
             texto: 'O que o servidor local (card acima) guarda em ARQUIVO
             neste aparelho — sem nenhuma relação com outros PCs/celulares
             (isso é o card 🔗 Sincronização entre aparelhos, mais
             abaixo).'" — o parágrafo de introdução deste card foi removido;
             o comentário grande logo acima (fora deste template, ver
             "REORGANIZADO (07/09/2026)") continua documentando por que o
             card existe separado, só o TEXTO VISÍVEL na tela saiu. -->
        <div class="settings-section so-servidor ${semServidor(cfg.cenarioServidor) ? 'hidden' : ''}" data-cat="servidor" id="st-card-armazenamento">
          <h3>💾 Armazenamento no servidor</h3>
          <!-- NOVO (01/09/2026), item GRANDE #3 do pedido de 12 itens,
               verbatim: "Deve ser possível guardar direto em arquivo pelo
               servidor local, além do indexedDB [...] Deve ser possível
               guardar em uma pasta dentro do projeto (para caso se exclua
               os dados do navegador e não se tenha 'exportado', então,
               seja possível recuperar tudo). As configurações e opções de
               menu devem ser guardadas em um arquivo a parte". Ver
               js/serverprefs.js — envia sozinho, em segundo plano, sempre
               que houver URL de servidor preenchida; o botão abaixo é só
               pra RECUPERAR (nunca acontece sozinho, de propósito — é uma
               ação explícita da pessoa). -->
          <div id="st-serverprefs-status" class="${semServidor(cfg.cenarioServidor) ? 'hidden' : ''}" style="font-size:11.5px; color:var(--text-dim); margin:8px 0"></div>
          <!-- NOVO (03/09/2026) — Pedido do usuário: "deve ser possível
               configurar [a pasta onde o servidor guarda os arquivos]. Por
               padrão é em uma pasta dentro do app [...] Isto deve ficar
               claro visualmente." Campo + botão conversam com
               ServerPrefs.configurarPastaDados/statusArmazenamento (ver
               js/serverprefs.js), que por sua vez conversam com as ações
               "configurar-pasta-dados"/"status-armazenamento" novas em
               server/receive.js/receive.php. -->
          <!-- MUDADO (07/09/2026), pedido verbatim: "E já deixe o nome do
               pasta padrão. e um botão lateral para editar assim como se faz
               com o nome dos mapas. Para evitar apagar sem querer e não se
               lembrar tendo que reiniciar o app." — ANTES: um campo de
               texto (input) sempre aberto/editável (risco de apagar o
               caminho sem querer, e nada visível "de volta" até clicar
               "Salvar pasta" — se a pessoa esquecesse o valor original,
               reiniciar o app não ajudava, já que o campo não carregava
               nada sozinho). AGORA: mesmo padrão de "✏️ Renomear este mapa"
               (ver mapview.js, método _openMapSwitcherModal) — o caminho ATUAL
               (sempre consultado de verdade no servidor, nunca perdido) fica
               só como TEXTO ao lado de um botão ✏️; editar exige um clique
               explícito, que abre uma janela "prompt" JÁ PREENCHIDA com o valor
               atual (nunca em branco) — cancelar (Esc/Cancelar) não muda
               nada. -->
          <div id="st-pastadados-wrap" class="${semServidor(cfg.cenarioServidor) ? 'hidden' : ''}" style="margin-bottom:10px">
            <div class="lbl" style="margin-bottom:4px">Pasta onde o servidor guarda os arquivos</div>
            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap">
              <span id="st-pastadados-atual" style="font-size:12.5px; flex:1; min-width:140px">Consultando pasta atual no servidor…</span>
              <button type="button" class="icon-btn sm" id="st-pastadados-editar" title="Editar a pasta onde o servidor guarda os arquivos (mesmo botão usado para renomear mapas)">✏️</button>
            </div>
            <span class="d" style="display:block; margin-top:4px">Padrão: a pasta "storage" ao lado do index.html (na pasta do app, separada do programa — [322ª]; uma server/storage antiga é movida para lá sozinha). Pode apontar para outro lugar (relativo à pasta server/, ou um caminho absoluto, ex: D:\Backups\catalogacao).</span>
          </div>
          <!-- RENOMEADO (07/09/2026), pedido verbatim: "O botão 'Restaurar
               tudo do servidor' deve ter o texto trocado para 'Restaurar
               tudo a partir do servidor'." -->
          <!-- NOVO (07/09/2026), pedido verbatim: "O botão 'Restaurar tudo
               a partir do servidor' serve para carregar as informações do
               servidor e copiar para o IndexedDB? Se sim, isso deve ficar
               claro com uma descrição." — resposta: sim, exatamente isso;
               descrição adicionada abaixo do botão (antes só existia como
               "title", que exige passar o mouse por cima pra ler). -->
          <div id="st-serverprefs-actions" class="${semServidor(cfg.cenarioServidor) ? 'hidden' : ''}" style="margin-bottom:10px">
            <button class="btn secondary sm" id="st-restaurar-servidor" title="Busca o backup completo mais recente salvo pelo servidor local (itens, tipos, setores, mapas, fotos e preferências) e importa aqui — útil se os dados do navegador foram apagados sem ter exportado antes">⬇️ Restaurar tudo a partir do servidor</button>
            <p class="d" style="margin-top:6px">Busca o backup completo mais recente que o servidor tem guardado e IMPORTA para o IndexedDB deste aparelho — mesmo fluxo de "⬆️ Importar backup" (pergunta o que fazer com cada item que já existir aqui, nada é apagado sem perguntar). Útil se os dados do navegador deste aparelho foram apagados sem antes exportar/restaurar.</p>
          </div>

          <!-- MUDADO (07/09/2026), pedido verbatim: "No botão 'Guardar
               também no IndexedDB (além do servidor)', diz '...é o que faz
               a tabela/busca/mapa aparecerem na tela...'. Não tem o
               porquê disso, pois basta que as informações estejam
               acessíveis, se for do IndexedDB ou de um arquivo carregado
               via servidor não importa." + "Além da opção 'Guardar no
               IndexedDB', deve ter a opção de 'guardar no servidor'. Uma
               sempre deve ficar ativa ou as duas. Por padrão, agora, o
               IndexedDB deve ficar marcado e, mesmo rodando em um
               servidor, a opção de 'guardar no servidor' fica desmarcada
               por padrão." — ANTES: 1 único toggle "Guardar também no
               IndexedDB (além do servidor)", desligado por padrão, cuja
               descrição justificava (de forma confusa/desnecessária,
               removida agora) o IndexedDB sempre estar ativo citando
               "é o que faz a tabela/busca/mapa aparecerem". AGORA: 2
               checkboxes INDEPENDENTES — "Guardar no IndexedDB" (novo,
               ligado por padrão) e "Guardar no servidor" (reaproveita a
               MESMA chave 'autoSaveAtivo' já usada em "💾 Salvamento
               automático em arquivo", mais abaixo nas Configurações — uma
               coisa só, mostrada em 2 lugares, nunca 2 configurações
               diferentes controlando o mesmo comportamento) — com uma
               trava (ver _wireGuardarDestinos abaixo) que impede
               desmarcar as duas ao mesmo tempo. Ver db.js
               _emitSaveStatus/_saveDestinoCache. -->
          <div class="${semServidor(cfg.cenarioServidor) ? 'hidden' : ''}" id="st-guardar-destinos-field" style="margin-bottom:10px">
            <label class="radio-opt">
              <input type="checkbox" id="st-guardar-indexeddb" ${cfg.guardarIndexedDB === false ? '' : 'checked'}>
              <span><span class="t">Guardar no IndexedDB</span><br><span class="d">Ligado por padrão. Esta opção só muda se a mensagem "✅ Salvo" conta o IndexedDB (banco de dados do navegador deste aparelho) como destino oficial.</span></span>
            </label>
            <label class="radio-opt" style="margin-top:6px">
              <input type="checkbox" id="st-guardar-servidor" ${cfg.autoSaveAtivo ? 'checked' : ''}>
              <span><span class="t">Guardar no servidor</span><br><span class="d">Desligado por padrão, mesmo com um servidor configurado. Ligado, cada item confirmado na captura é enviado automaticamente para o servidor e gravado em arquivo — a MESMA opção de "💾 Salvamento automático em arquivo" mais abaixo nestas Configurações (as duas mudam a mesma coisa; marcar/desmarcar aqui já reflete lá, e vice-versa).</span></span>
            </label>
            <p class="d" style="margin-top:6px" id="st-guardar-destinos-aviso">Pelo menos uma das duas precisa ficar marcada — não é possível desmarcar as duas ao mesmo tempo.</p>
          </div>

          <!-- NOVO (07/09/2026), pedido verbatim: "Se há algo no indexedDB
               e o app está rodando em servidor e for verificado que o que
               está no indexedDB não está no servidor, uma opção para
               gravar tudo no servidor deve ficar disponível, em algum
               lugar. Neste mesmo lugar que ficar este botão, a estrutura
               de pastas deve ser mostrada (com ícones de pastas e clicável
               e interagível)." Ver ServerPrefs.itensFaltandoNoServidor/
               enviarTodosParaServidor/listarArquivos (js/serverprefs.js) e
               a ação nova "listar-arquivos" (server/receive.js/receive.php). -->
          <!-- MUDADO (07/09/2026), pedido verbatim: "Coloque a 'Estrutura
               de arquivos do servidor' em um botão que quando clicado abre
               uma janela e mostra a estrutura." — ANTES: a árvore ficava
               sempre desenhada direto na tela de Configurações (podia ficar
               grande, consultava o servidor toda vez que a tela abria,
               mesmo se a pessoa não quisesse ver isso agora). AGORA: só um
               botão aqui; a árvore é consultada e desenhada dentro de uma
               janela modal (mesmo modal-backdrop/modal-sheet usado no
               resto do app), aberta só quando a pessoa clica — ver
               _abrirModalEstruturaArquivos abaixo. -->
          <div id="st-storage-wrap" class="${semServidor(cfg.cenarioServidor) ? 'hidden' : ''}" style="margin:10px 0; padding-top:10px; border-top:1px solid var(--border)">
            <div id="st-storage-discrepancia" style="font-size:12.5px; color:var(--text-dim); margin-bottom:8px">Verificando itens no servidor…</div>
            <button type="button" class="btn secondary sm" id="st-storage-ver-arvore" title="Abre uma janela mostrando a estrutura de pastas/arquivos de verdade no servidor">📁 Ver estrutura de arquivos no servidor</button>
          </div>
        </div>

        <div class="settings-section so-servidor ${semServidor(cfg.cenarioServidor) ? 'hidden' : ''}" data-cat="servidor" id="st-card-sync">
          <h3>🔗 Sincronização entre aparelhos (vários PCs/celulares ao mesmo tempo)</h3>
          <p style="font-size:12.5px; color:var(--text-dim)">
            Com o servidor local acima configurado, cada aparelho (PC, celular etc.)
            pode catalogar AO MESMO TEMPO sem conflito — cada item já nasce com um
            ID único, então nada é sobrescrito. Se dois aparelhos catalogarem o
            <b>mesmo número de patrimônio</b>, os dois catálogos ficam salvos e, na
            busca, aparecem juntos numa lista ("N catálogos recebidos para este
            patrimônio"). Este aparelho puxa periodicamente do servidor o que os
            outros enviaram, para que a tabela e a busca mostrem o catálogo combinado.
          </p>
          <label class="field">
            <span class="lbl">Apelido deste aparelho (ajuda a identificar a origem de cada catálogo na busca)</span>
            <input type="text" id="st-device-label" value="${Utils.escapeHtml(Session?.label || '')}" placeholder="ex: Celular do Almoxarifado">
          </label>
          <p style="font-size:11.5px; color:var(--text-dim); font-family:monospace">ID deste aparelho: ${Utils.escapeHtml(Session?.id || '—')}</p>
          <label class="radio-opt">
            <input type="checkbox" id="st-sync-auto" ${cfg.syncAutoAtivo !== false ? 'checked' : ''}>
            <span><span class="t">Sincronizar automaticamente em segundo plano</span><br><span class="d">Busca no servidor a cada ~20s o que outros aparelhos cadastraram, enquanto o app estiver aberto.</span></span>
          </label>
          <div style="display:flex; align-items:center; gap:10px; margin-top:8px; flex-wrap:wrap">
            <button class="btn secondary sm" id="st-sync-now" title="Buscar agora no servidor o que outros aparelhos cadastraram">🔄 Sincronizar agora</button>
            <span id="st-sync-last" style="font-size:11.5px; color:var(--text-dim)"></span>
          </div>
        </div>

        <!-- [01/10/2026] NOVO — pedido verbatim: "Nas 'configurações do app', em 'Mapa, 3D e aparelho', coloque uma seção para esta funcionalidade, logo acima da seção '📊 HUD de performance'." Controles gerados por DBMonitor.controlsHtml (mesmos da janela do gráfico); ver js/dbmonitor.js. -->
        <div class="settings-section so-dados" data-cat="mapa"><!-- [303ª] só com o que usa: so-dados -->
          <h3>💾 Monitor do IndexedDB</h3>
          <p style="font-size:12.5px; color:var(--text-dim)">Gráfico das leituras e escritas do banco (tempo ocupado e bytes) desde que a página carregou — útil para ver quanto tempo o app passa nessa atividade. Também há um botão 💾 no rodapé da grade do mapa 2D.</p>
          <label class="radio-opt">
            <input type="checkbox" id="st-dbm-mini" ${window.DBMonitor && window.DBMonitor.getConfig().miniAtiva ? 'checked' : ''}>
            <span><span class="t">Mostrar a miniatura do gráfico</span><br><span class="d">Janelinha flutuante com o gráfico resumido (clique nela para abrir a janela completa; arraste para mover).</span></span>
          </label>
          ${window.DBMonitor ? window.DBMonitor.controlsHtml('st-dbm') : '<p style="font-size:12px;color:var(--text-dim)">Monitor indisponível (js/dbmonitor.js não carregou).</p>'}
          <div style="margin-top:8px"><button class="btn secondary sm" id="st-dbm-abrir" title="Abre a janela flutuante do gráfico">💾 Abrir a janela do gráfico</button></div>
        </div>

        <!-- [02/10/2026] NOVO — pedido verbatim: "Coloque uma seção, nas 'configurações do app', em 'Mapa, 3D e aparelho' sobre este nova funcionalidade de passos do app." Ver js/steprecorder.js. -->
        <div class="settings-section" data-cat="mapa">
          <h3>⏺ Gravador de passos</h3>
          ${window.StepRecorder ? window.StepRecorder.controlsHtml('st-steps') : '<p style="font-size:12px;color:var(--text-dim)">Gravador indisponível (js/steprecorder.js não carregou).</p>'}
        </div>
        <!-- [78ª rodada] </div> sobrando removido: fechava o contêiner antes do HUD e as seções seguintes ficavam sem o limite de largura (não eram cards). -->

        <div class="settings-section so-mapa2d3d" data-cat="mapa"><!-- [303ª] só com o que usa: so-mapa2d3d -->
          <h3>📊 HUD de performance</h3>
          <label class="radio-opt">
            <input type="checkbox" id="st-hud" ${cfg.hudAtivo ? 'checked' : ''}>
            <span><span class="t">Mostrar HUD (FPS / CPU~ / RAM)</span><br><span class="d">Sobrepõe um painel com FPS, uma estimativa de uso de CPU (tempo de frame) e uso de memória — útil para diagnosticar travamentos no mapa (2D) ou na visualização 3D.</span></span>
          </label>
        </div>

        <div class="settings-section so-dados" data-cat="mapa"><!-- [303ª] só com o que usa: so-dados -->
          <h3>↶ Desfazer/Refazer</h3>
          <label class="radio-opt">
            <input type="checkbox" id="st-history-sempre" ${cfg.historySempreVisivel ? 'checked' : ''}>
            <span><span class="t">Sempre mostrar os botões ↶/↷ na tela</span><br><span class="d">Por padrão, os botões de desfazer/refazer só aparecem quando há alguma ação recente pra desfazer ou refazer. Marque para deixá-los sempre visíveis (desabilitados quando não há nada a fazer). Funciona para: remover orb, excluir foto de ambiente, editar item, excluir item (um ou vários) e importar backup. No PC também dá pra usar Ctrl+Z / Ctrl+Y.</span></span>
          </label>
        </div>

        <div class="settings-section so-captura" data-cat="mapa"><!-- [303ª] só com o que usa: so-captura -->
          <h3>🔐 Permissões do aparelho</h3>
          <p style="font-size:12.5px; color:var(--text-dim)">
            Ative aqui, de propósito com um toque, em vez de deixar o app pedir escondido
            no meio do cadastro de cada item — a decisão fica guardada neste aparelho e o
            app não pergunta de novo a cada item.
          </p>
          <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap; margin-top:8px">
            <span style="font-size:13.5px">📍 Localização (GPS)<br><span id="perm-geo-status" style="font-size:11.5px; color:var(--text-dim)">${this._permLabel(geoConcedida)}</span></span>
            <button class="btn secondary sm" id="perm-geo-btn" title="Autorizar o uso da localização deste aparelho — pede uma vez e a decisão fica guardada">📍 Ativar geolocalização</button>
          </div>
          <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap; margin-top:10px">
            <span style="font-size:13.5px">📷 Câmera<br><span id="perm-cam-status" style="font-size:11.5px; color:var(--text-dim)">${this._permLabel(camConcedida)}</span></span>
            <button class="btn secondary sm" id="perm-cam-btn" title="Autorizar o uso da câmera deste aparelho — pede uma vez e a decisão fica guardada">📷 Ativar câmera</button>
          </div>
          <div style="margin-top:12px; padding-top:10px; border-top:1px solid var(--border)">
            <b style="font-size:13.5px">📷 Lente da câmera</b>
            <p style="font-size:12px; color:var(--text-dim); margin:4px 0 6px">Câmera ao vivo do app, usada em "Foto" (rodapé) e em Mapa › Planta baixa/Fotos › Adicionar foto. Fica guardada até "Redefinir padrões do app" ou "Carregar Configurações de Fábrica".</p>
            <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap; margin-top:8px"><span style="font-size:13px">Lente:</span>
              <select id="cam-dev" style="max-width:260px"><option value="">Automática (traseira)</option></select>
              <button class="btn secondary sm" id="cam-dev-listar" title="Lista as câmeras/lentes do aparelho (pode pedir a permissão da câmera)">🔄 Listar</button></div>
          </div>
        </div>

        <div class="settings-section so-dados" data-cat="mapa"><!-- [303ª] só com o que usa: so-dados -->
          <h3>🌐 Identificação do aparelho de origem</h3>
          <p style="font-size:12.5px; color:var(--text-dim)">
            No campo "Cadastrado por" de cada item, além do apelido do aparelho (ver "🔗
            Sincronização entre aparelhos" acima), o app já inclui automaticamente o
            sistema operacional e navegador usados (e, em alguns Android/Chrome, o modelo do
            aparelho) — sem precisar de nenhuma permissão especial, pois é a mesma informação
            que qualquer site já recebe do navegador. <b>Importante:</b> nenhum navegador, em
            nenhuma plataforma, permite que uma página web leia o NOME que a pessoa deu ao
            computador/celular (ex: "PC-ALEX") nem o endereço MAC do aparelho — isso é
            bloqueado de propósito por segurança/privacidade, então esta aplicação não tem
            como coletar essas duas informações específicas.
          </p>
          <label class="radio-opt" style="margin-top:8px; padding-top:10px; border-top:1px solid var(--border)">
            <input type="checkbox" id="st-ip-ativo" ${ipCapturaAtivo ? 'checked' : ''}>
            <span><span class="t">Incluir o IP público da rede em cada item cadastrado</span><br><span class="d">Desativado por padrão. Precisa de internet no momento do cadastro (consulta um serviço externo — api.ipify.org). É o IP do roteador/operadora, COMPARTILHADO por todos os aparelhos dessa rede — não identifica o aparelho exato, só a rede. Se não conseguir obter, fica registrado no "🧾 Log de eventos" e o item é salvo normalmente, sem essa informação.</span></span>
          </label>
        </div>

        <!-- NOVO (08/09/2026), pedido verbatim: "Isso deve ser configurável
             em alguma seção das 'configurações do app', se ao selecionar a
             tela que será exibida, irá abrir em tela cheia ou não. Para
             todas que aparecem no dropdown [do Workspace]. [...] por
             padrão, todas devem ocupar apenas o espaço da divisão, não a
             tela cheia." Só as 4 ferramentas que HOJE têm um modo "tela
             cheia" de verdade pra alternar aparecem aqui — 'Mapa 2D'/
             'Ver em 3D'/'Buscar' sempre desenham DENTRO do painel que as
             abriu (nunca tiveram um modo tela cheia pra começo de
             conversa, então não haveria o que ligar/desligar). Lido por
             js/bsplayout.js (EDITOR_TYPES.foto/organizar) e
             js/mapview.js/view3d.js ('Acessar modelos'/Modelador,
             ambos "pertencem" à tela que os abre — ver pedido verbatim
             na mesma rodada). -->
        <div class="settings-section" data-cat="mapa">
          <h3>🧩 Workspace</h3>
          <!-- [324ª] "Ao alternar do 'Clássico' para o 'Workspace' [...] Faça com que seja configurável para os dois modos." + manter a tela
               ativa à esquerda/direita + ao voltar ao Clássico (esquerda/direita/última em foco) — js/workspace-troca-layout.js. A seção agora
               aparece também no Clássico (é de lá que se alterna); as opções abaixo da linha valem com o Workspace ativo. -->
          <div id="st-ws324"></div>
          <div style="border-top:1px solid var(--border);margin:12px 0 4px"></div>
          <h4 class="st-sub">Abrir em tela cheia? <small style="font-weight:400;opacity:.7">(com o Workspace ativo)</small></h4>
          <p style="font-size:12.5px; color:var(--text-dim)">
            Quando uma divisão de tela do "🧩 Workspace" (barra inferior do app)
            está mostrando uma destas ferramentas, ela normalmente ocupa só o
            espaço daquela divisão. Marque para que, em vez disso, ela sempre
            abra por cima de tudo, cobrindo a tela inteira (como já era antes
            do Workspace existir).
          </p>
          <label class="radio-opt" style="margin-top:8px">
            <input type="checkbox" id="st-ws-fullscreen-foto" ${wsFullscreen.foto ? 'checked' : ''}>
            <span><span class="t">🖼️ Foto</span></span>
          </label>
          <label class="radio-opt">
            <input type="checkbox" id="st-ws-fullscreen-organizar" ${wsFullscreen.organizar ? 'checked' : ''}>
            <span><span class="t">🗂️ Organizar</span></span>
          </label>
          <label class="radio-opt">
            <input type="checkbox" id="st-ws-fullscreen-modelador" ${wsFullscreen.modelador ? 'checked' : ''}>
            <span><span class="t">🛠️ Modelador</span><br><span class="d">Pertence à tela "🧊 Ver em 3D" — aberto de dentro dela (botão "Editar"/duplo-clique num objeto, "🧊 Novo Cubo").</span></span>
          </label>
          <label class="radio-opt">
            <input type="checkbox" id="st-ws-fullscreen-acessarmodelos" ${wsFullscreen.acessarModelos ? 'checked' : ''}>
            <span><span class="t">🛠️ Acessar modelos</span><br><span class="d">Pertence à tela "🗺️ Mapa 2D" — aberto de dentro dela (ferramenta "🪑 Objetos" → botão "🛠️").</span></span>
          </label>
          <!-- [243ª] pedido: "Deve haver um outro subtítulo para definir se estando no modo 'Workspace', as janelas de uma Tela podem sair de
               dentro da Tela, podendo ser movidas por toda a área de telas divididas do app. Por padrão deve ficar ativada." -->
          <h4 class="st-sub" style="margin-top:14px">Janelas podem sair da Tela?</h4>
          <label class="radio-opt" style="margin-top:6px">
            <input type="checkbox" id="st-ws-janelas-livres" ${cfg.workspaceJanelasLivres !== false ? 'checked' : ''}>
            <span><span class="t">Janelas soltas por todas as divisões</span><br><span class="d">Ao arrastar uma janela (propriedades, ferramentas, camadas…) pela barra de título, ela sai de dentro da divisão de tela onde abriu e pode ir para qualquer lugar da área do app — não fica presa nem cortada pela divisão. Desmarcado: cada janela fica dentro da sua divisão, como antes.</span></span>
          </label>
        </div>

      </div>
    `;

    try { if (window.WorkspaceTroca) WorkspaceTroca.montarConfig(container); } catch (e) { console.warn('[324ª] workspace', e); }   /* [324ª] Clássico ⇄ Workspace */
    container.querySelector('#st-server-instructions').textContent = this._serverInstructions(cfg.cenarioServidor);
    /* [322ª] estado do servidor em uma olhada + "📖 Passo a passo e detalhes" */
    { const tg = container.querySelector('#st-srv-toggle322'), det = container.querySelector('#st-srv-detalhes322');
      if (tg && det) tg.onclick = () => { det.hidden = !det.hidden; tg.classList.toggle('active', !det.hidden); if (!det.hidden) det.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
      this._desenharServidor322(container); }
    container.querySelector('#st-cenario').onchange = async (e) => {
      await DB.setSetting('cenarioServidor', e.target.value);
      container.querySelector('#st-server-instructions').textContent = this._serverInstructions(e.target.value);
      container.querySelector('#st-cenario-semservidor').classList.toggle('hidden', !semServidor(e.target.value));
      container.querySelector('#st-webhook-url-field').classList.toggle('hidden', semServidor(e.target.value));
      container.querySelector('#st-servertabs-wrap').classList.toggle('hidden', semServidor(e.target.value));
      container.querySelector('#st-serverprefs-status').classList.toggle('hidden', semServidor(e.target.value));
      container.querySelector('#st-pastadados-wrap')?.classList.toggle('hidden', semServidor(e.target.value));
      container.querySelector('#st-serverprefs-actions').classList.toggle('hidden', semServidor(e.target.value));
      container.querySelector('#st-guardar-destinos-field')?.classList.toggle('hidden', semServidor(e.target.value));
      container.querySelector('#st-storage-wrap')?.classList.toggle('hidden', semServidor(e.target.value));
      // NOVO (RODADA 217) — pedido verbatim: quando "PC, sem servidor" ou
      // "Celular, sem servidor" estiver marcado, os cards inteiros "💾
      // Armazenamento no servidor" e "🔗 Sincronização entre aparelhos"
      // devem deixar de aparecer (antes só sub-blocos internos do 1o card
      // eram escondidos; o card de sincronização nunca escondia nada).
      // Reage ao 'change' do próprio select #st-cenario (mesmo handler
      // acima), então a troca é visível na hora, sem fechar/reabrir as
      // Configurações.
      container.querySelector('#st-card-armazenamento')?.classList.toggle('hidden', semServidor(e.target.value));
      container.querySelector('#st-card-sync')?.classList.toggle('hidden', semServidor(e.target.value));
      const urlInput = container.querySelector('#st-webhook-url');
      const placeholders = {
        'pc-sem-servidor': 'não se aplica neste cenário',
        'celular-sem-servidor': 'não se aplica neste cenário',
        'pc-com-servidor': 'http://localhost/catalogo/receive.php (ou http://localhost:8000/receive.php, dependendo de como você montou o servidor abaixo)',
        'celular-com-servidor': 'http://localhost:8000/receive.php (ou o IP de outro aparelho da rede que esteja com o servidor rodando)',
      };
      urlInput.placeholder = placeholders[e.target.value] || 'http://SEU-SERVIDOR/receive.php';
    };
    this._wireServerTabs(container);
    this._wireSettingsCats(container);
    // Pedido do usuário, 26/08/2026: usa App.back() (desempilha de onde
    // veio) em vez de App.navigate() direto — ver comentário grande em
    // App._navStack (app.js). A versão antiga (App._prevView, uma única
    // variável) formava um CICLO com o botão "Fechar" do Unificar: entrar em
    // Unificar e sair de novo sobrescrevia _prevView com 'unificar', então
    // o "Fechar" daqui passava a voltar pra Unificar em vez de sair de vez.
    // [09/09/2026] CORRIGIDO — bug relatado pelo usuário: "o botão 'fechar'
    // (id='st-close') nas configurações ainda não funciona." Causa raiz:
    // desde a rodada anterior (09/09/2026, `App._openSettingsFullscreen`,
    // ver app.js), SettingsView SÓ é montada dentro do overlay de tela
    // cheia `#settings-fullscreen-overlay` — nunca mais como uma view
    // normal dentro de `#view`/`App.navigate`. Este handler continuava
    // chamando `App.back('tabela')` (o caminho ANTIGO, de quando as
    // Configurações eram só mais uma view empilhável) — isso troca a view
    // por baixo (`#view`) para 'tabela', mas NUNCA remove nem fecha o
    // `<div id="settings-fullscreen-overlay">` (que fica sozinho, sem
    // nenhum código dono dele além de `_openSettingsFullscreen`/seu botão
    // próprio `#settings-fullscreen-close`) — o overlay (fixed, cobrindo a
    // tela inteira, por cima de tudo) continuava visível e intacto, dando a
    // impressão de que o clique em "✕ Fechar" simplesmente não fazia nada.
    // Corrigido chamando o fechamento de VERDADE do overlay (o mesmo botão
    // `#settings-fullscreen-close`, que já faz `SettingsView.unmount()` +
    // `el.remove()` — ver `_openSettingsFullscreen` em app.js) quando ele
    // existir; mantém `App.back('tabela')` como fallback pra qualquer
    // contexto futuro em que SettingsView volte a ser montada fora do
    // overlay (não existe mais hoje, mas evita deixar o botão sem NENHUMA
    // ação nesse caso hipotético).
    container.querySelector('#st-toggle-selecionavel')?.addEventListener('click', async (e) => {   // [312ª] cadeado da seleção de texto
      const raiz = container.querySelector('.settings-raiz'), ativo = !raiz.classList.contains('settings-raiz--selecionavel');
      raiz.classList.toggle('settings-raiz--selecionavel', ativo);
      e.currentTarget.textContent = ativo ? '🔓' : '🔒';
      e.currentTarget.title = ativo ? 'Desativar a seleção de texto nas Configurações do app' : 'Ativar a seleção de texto nas Configurações do app';
      e.currentTarget.setAttribute('aria-pressed', ativo ? 'true' : 'false');
      if (!ativo) { try { window.getSelection().removeAllRanges(); } catch (er) { /* ignora */ } }
      await DB.setSetting('configAppTextoSelecionavel', ativo);
    });
    container.querySelector('#st-close').onclick = () => {
      const fecharOverlay = document.getElementById('settings-fullscreen-close');
      if (fecharOverlay) fecharOverlay.click();
      else App.back('tabela');
    };
    container.querySelector('#st-reset-padroes').onclick = () => this._resetarPadroesDoApp();
    container.querySelector('#st-fabrica').onclick = () => this._abrirFabrica();
    container.querySelector('#st-baixar-tudo').onclick = () => this._downloadFullCatalog();
    const btnGuiaTexto = container.querySelector('#st-download-guia-texto');
    if (btnGuiaTexto) btnGuiaTexto.onclick = () => this._downloadServerGuideText();
    this._renderLastSync();
    container.querySelector('#st-restaurar-servidor').onclick = () => ServerPrefs.restaurarDoServidor(container);
    // MUDADO (07/09/2026), pedido verbatim: "E já deixe o nome do pasta
    // padrão. e um botão lateral para editar assim como se faz com o nome
    // dos mapas." — botão ✏️ (ver HTML acima) abre um `prompt()` JÁ
    // PREENCHIDO com o caminho atual de verdade (consultado no servidor via
    // `statusArmazenamento()`, nunca um valor "esquecido" de um campo em
    // branco) — mesmo padrão de `.map-switch-rename` em mapview.js
    // (`_openMapSwitcherModal`). Cancelar o prompt (Esc/Cancelar) não muda
    // nada; confirmar em branco volta pro padrão (pasta "storage").
    const btnPastaDadosEditar = container.querySelector('#st-pastadados-editar');
    if (btnPastaDadosEditar) {
      btnPastaDadosEditar.onclick = async () => {
        const status = await ServerPrefs.statusArmazenamento();
        if (!status) { Utils.toast('Não foi possível consultar o servidor agora (verifique se ele está rodando).', { type: 'warn' }); return; }
        const novaPasta = prompt('Pasta onde o servidor deve guardar os arquivos:\n\n(deixe em branco para voltar ao padrão — a pasta "storage" ao lado do index.html)', status.pastaDadosAtual || '');
        if (novaPasta === null) return; // cancelou — nada muda
        const resultado = await ServerPrefs.configurarPastaDados(novaPasta.trim());
        if (resultado) this._renderServerPrefsStatus();
      };
    }
    // MUDADO (07/09/2026), pedido verbatim: "Agora, além da a opção
    // 'Guardar no IndexedDB', deve ter a opção de 'guardar no servidor'.
    // Uma sempre deve ficar ativa ou as duas." — ANTES: um único checkbox
    // '#st-espelhar-indexeddb' (chave 'servidorEspelharIndexedDB'). AGORA:
    // dois checkboxes independentes com trava mútua (ver `_wireGuardarDestinos`
    // abaixo) e o botão que abre a árvore de arquivos em modal (ver
    // `_abrirModalEstruturaArquivos` abaixo).
    this._wireGuardarDestinos(container);
    const btnVerArvore = container.querySelector('#st-storage-ver-arvore');
    if (btnVerArvore) btnVerArvore.onclick = () => this._abrirModalEstruturaArquivos();
    this._renderServerPrefsStatus();
    this._renderStorageSection();

    container.querySelector('#perm-geo-btn').onclick = () => this._requestGeoPermission();
    container.querySelector('#perm-cam-btn').onclick = () => this._requestCameraPermission();
    const selDev = container.querySelector('#cam-dev');
    const listarCams = async (pedir) => {
      try {
        if (!navigator.mediaDevices?.enumerateDevices) return;
        let ds = await navigator.mediaDevices.enumerateDevices();
        if (pedir && !ds.some((d) => d.kind === 'videoinput' && d.label)) { const st = await navigator.mediaDevices.getUserMedia({ video: true }); st.getTracks().forEach((t) => t.stop()); ds = await navigator.mediaDevices.enumerateDevices(); }
        const atual = Utils.cameraPrefs().dev;
        selDev.innerHTML = '<option value="">Automática (traseira)</option>' + ds.filter((d) => d.kind === 'videoinput').map((d, i) => `<option value="${Utils.escapeHtml(d.deviceId)}"${d.deviceId === atual ? ' selected' : ''}>${Utils.escapeHtml(d.label || ('Câmera ' + (i + 1)))}</option>`).join('');
      } catch (e) { Utils.toast('Não foi possível listar as câmeras: ' + (e.message || e.name), { type: 'danger' }); }
    };
    if (selDev) { selDev.onchange = () => Utils.setCameraPref('dev', selDev.value); container.querySelector('#cam-dev-listar').onclick = () => listarCams(true); listarCams(false); }
    container.querySelector('#st-ip-ativo').onchange = async (e) => {
      await Session.setIpCaptureEnabled(e.target.checked);
      EventLog.log(`Captura de IP público ${e.target.checked ? 'ativada' : 'desativada'}.`, { tipo: 'info' });
    };

    container.querySelector('#st-icones-ativo').onchange = async (e) => {
      await Icons.setEnabled(e.target.checked);
      const lista = container.querySelector('#icones-lista');
      if (lista) { lista.style.opacity = e.target.checked ? '' : '.45'; lista.style.pointerEvents = e.target.checked ? '' : 'none'; }
    };
    container.querySelectorAll('.icon-alias-input').forEach((input) => {
      input.onchange = async (e) => { await Icons.setAliasesForKey(e.target.dataset.key, e.target.value); };
    });
    container.querySelector('#st-icones-reset').onclick = async () => {
      if (!confirm('Restaurar as palavras-chave de TODOS os ícones para o padrão de fábrica?')) return;
      await Icons.resetAliases();
      Utils.toast('Palavras-chave restauradas ✓', { type: 'ok' });
      // Remonta a tela pra refletir os valores restaurados — preserva o
      // scroll (pedido do usuário: rolagem não deve resetar sem ser um
      // reload de verdade), já que isto reconstrói o HTML inteiro do zero.
      const scrollTop = container.scrollTop;
      await this.mount(container);
      container.scrollTop = scrollTop;
    };
    container.querySelector('#st-icones-internet').onchange = async (e) => { await Icons.setRemoteEnabled(e.target.checked); };
    container.querySelectorAll('input[name="st-icones-fallback"]').forEach((input) => {
      input.onchange = async (e) => {
        if (!e.target.checked) return;
        await Icons.setFallbackMode(e.target.value);
        EventLog.log(`Ícone sem correspondência específica passou a usar: ${e.target.value === Icons.FALLBACK_PADRAO ? 'ícone padrão (caixa)' : 'ícone descritivo (iniciais)'}.`, { tipo: 'info' });
      };
    });

    container.querySelector('#st-eventlog-view').onclick = () => this.showEventLog();
    try { EventLog.contar && EventLog.contar().then((n) => { const el = container.querySelector('#st-eventlog-count'); if (el) el.textContent = String(n); }); } catch (e) { /* ignora */ }   // [312ª] contagem exata do IndexedDB
    container.querySelector('#st-eventlog-clear').onclick = async () => {
      const n = EventLog.contar ? await EventLog.contar() : EventLog.count();
      if (n === 0) { Utils.toast('O log já está vazio.', { type: 'warn' }); return; }
      if (!confirm(`Limpar o log de eventos deste aparelho (${n} registro(s))? Isso não afeta o catálogo nem nenhum item.`)) return;
      await EventLog.clear();
      container.querySelector('#st-eventlog-count').textContent = '0';
      Utils.toast('Log de eventos limpo ✓', { type: 'ok' });
    };

    container.querySelector('#st-persist-btn')?.addEventListener('click', async () => {
      const r = await DB.requestPersistentStorage();
      const statusEl = container.querySelector('#st-persist-status');
      if (r.persistido) {
        if (statusEl) statusEl.textContent = '🔒 Armazenamento persistente ativo — o navegador evita apagar os dados deste app sozinho por falta de espaço.';
        container.querySelector('#st-persist-btn')?.remove();
        Utils.toast('Armazenamento persistente ativado ✓', { type: 'ok' });
        EventLog.log('Armazenamento persistente concedido (pedido manual).', { tipo: 'ok' });
      } else {
        Utils.toast('O navegador não concedeu armazenamento persistente desta vez (pode depender de critérios internos dele, como o app já estar instalado/usado com frequência).', { type: 'warn', duration: 6000 });
        EventLog.log('Armazenamento persistente não concedido (pedido manual).', { tipo: 'aviso' });
      }
    });

    container.querySelector('#st-force-reload')?.addEventListener('click', async () => {
      const btn = container.querySelector('#st-force-reload');
      btn.disabled = true;
      btn.textContent = 'Recarregando…';
      EventLog.log('Atualização forçada pedida pelo usuário (sem cache).', { tipo: 'info' });
      await App.forceHardReload();
    });

    container.querySelector('#st-export').onclick = () => this._openExportModal();
    { const b301 = container.querySelector('#st-exportar-app'); if (b301) b301.onclick = () => window.ExportarApp?.abrir(); } // [301ª] ver js/exportar-app.js

    container.querySelector('#st-autoexport-ativo').onchange = async (e) => {
      await AutoExport.setEnabled(e.target.checked);
      await AutoExport.start();
    };
    container.querySelector('#st-autoexport-intervalo').onchange = async (e) => {
      await AutoExport.setIntervalMin(e.target.value);
      await AutoExport.start();
    };
    container.querySelectorAll('.autoexport-dest').forEach((chk) => {
      chk.onchange = async () => {
        const marcados = [...container.querySelectorAll('.autoexport-dest:checked')].map((c) => c.value);
        await AutoExport.setDestinos(marcados);
      };
    });
    container.querySelector('#st-autoexport-imagens').onchange = async (e) => { await AutoExport.setIncluirImagens(e.target.checked); };
    container.querySelector('#st-autoexport-now').onclick = async (ev) => {
      const btn = ev.currentTarget;
      const original = btn.textContent;
      btn.disabled = true; btn.textContent = 'Exportando…';
      try { await AutoExport.runNow(); } finally {
        btn.disabled = false; btn.textContent = original;
        const p = container.querySelector('#st-autoexport-ativo')?.closest('.settings-section')?.querySelector('p:last-of-type');
        const ultimo = await AutoExport.getLastExportAt();
        if (p) p.textContent = `Última exportação automática: ${ultimo ? Utils.formatDateTime(ultimo) : 'nunca'}.`;
      }
    };

    container.querySelector('#st-import').onchange = (e) => this._importarArquivos(e);   /* [243ª] corpo virou método (também usado ao arrastar arquivos para a janela) */

    // [223ª] importar .txt agora é pelo próprio '⬆️ Importar backup'; exportar .txt e os exemplos ficam na aba .txt do Exportar (ver _baixarTxt).

    /* [305ª] habilitador do aviso amarelo do topo (padrão: ligado) */
    const cbAviso = container.querySelector('#st-conf-aviso');
    if (cbAviso) cbAviso.onchange = async () => { await DB.setSetting('avisoNomeConferencia', !!cbAviso.checked); Utils.toast(cbAviso.checked ? 'Aviso do nome da conferência ligado ✓' : 'Aviso do nome da conferência desligado ✓', { type: 'ok' }); App._updateConfNomeBanner?.(); };
    container.querySelector('#st-conf-nome').onchange = async (e) => {
      const nome = e.target.value.trim();
      await DB.setSetting('conferenciaNome', nome);
      Utils.toast('Nome da conferência salvo ✓', { type: 'ok' });
      // Some com o aviso do cabeçalho na hora (pedido do usuário) — sem isso
      // só sumiria na próxima troca de tela (ver App._updateConfNomeBanner).
      App._updateConfNomeBanner?.();
      // Atualiza o ID exibido NA HORA (pedido do usuário, 26/08/2026: "o ID
      // da conferência deve ser um hash do nome") — sem precisar remontar a
      // tela inteira pra ver o novo hash já refletido.
      const idLine = container.querySelector('#st-conf-id-line');
      if (idLine) idLine.textContent = `ID da conferência: ${DB.computeConferenciaId(nome)}`;
    };
    container.querySelector('#st-conf-nova').onclick = async () => {
      // Pedido do usuário, 26/08/2026: "o ID da conferência deve ser um hash
      // do nome" — não existe mais um ID solto pra sortear de novo; a única
      // forma de "começar uma conferência nova" agora é dar um nome novo (ou
      // limpar o nome, o que o aviso do cabeçalho vai lembrar de preencher).
      if (!confirm('Iniciar uma nova conferência? Os itens já cadastrados continuam existindo normalmente — isso só limpa o NOME desta conferência (o ID é sempre um hash dele, veja acima) para você digitar um nome novo, e os PRÓXIMOS itens/exportações não se misturarem com a conferência anterior na hora de unificar.')) return;
      await DB.setSetting('conferenciaNome', '');
      Utils.toast('Nome limpo — defina o nome da nova conferência abaixo ✓', { type: 'ok' });
      App._updateConfNomeBanner?.();
      await this.mount(this._container);
      // Já deixa o campo pronto pra digitar o novo nome (mesmo espírito do
      // clique no aviso do cabeçalho — ver App._goToConfNomeField).
      this._container.querySelector('#st-conf-nome')?.focus();
    };

    // NOVO (09/09/2026) — ver js/classicmode.js. `ClassicMode.toggle()` já
    // cuida de mostrar/esconder tudo E salvar `layoutMode` sozinho (mesmo
    // método usado pelo botão 🔀 do cabeçalho) — este onchange só decide
    // qual direção chamar, comparando o estado atual com o que a pessoa
    // acabou de marcar/desmarcar (evita chamar enter() de novo se já
    // estava ativo, ou vice-versa, o que `toggle()` sozinho não sabe
    // distinguir de um clique duplo no checkbox).
    container.querySelector('#st-layout-classico').onchange = async (e) => {
      if (e.target.checked === !!ClassicMode?.isActive?.()) return;
      await ClassicMode?.toggle?.();
    };
    container.querySelector('#st-hud').onchange = async (e) => { await Perf.setEnabled(e.target.checked); };
    // [01/10/2026] Monitor do IndexedDB (ver seção acima e js/dbmonitor.js)
    if (window.DBMonitor) {
      await DBMonitor.carregarConfig();
      window.DBMonitor.wireControls(container, 'st-dbm');
      const miniChk = container.querySelector('#st-dbm-mini');
      if (miniChk) { miniChk.checked = !!DBMonitor.getConfig().miniAtiva; miniChk.onchange = (e) => DBMonitor.setConfig({ miniAtiva: !!e.target.checked }); }
      if (window.StepRecorder) window.StepRecorder.wireControls(container, 'st-steps'); // [65ª] gravador de passos (js/steprecorder.js)
      const abrirBtn = container.querySelector('#st-dbm-abrir'); if (abrirBtn) abrirBtn.onclick = () => DBMonitor.abrirJanela();
    }
    container.querySelector('#st-history-sempre').onchange = async (e) => { await History.setAlwaysShow(e.target.checked); };
    // [10/09/2026] Pedido verbatim: toggle "Mostrar a Tela de Abertura ao
    // iniciar o app" — ver comentário grande junto do checkbox HTML acima.
    container.querySelector('#st-splash-sempre').onchange = async (e) => { await DB.setSetting('splashSempreAoAbrir', e.target.checked); };

    // NOVO (08/09/2026), pedido verbatim: "Isso deve ser configuravel
    // em alguma secao das 'configuracoes do app', se ao selecionar a
    // tela que sera exibida, ira abrir em tela cheia ou nao. Para
    // todas que aparecem no dropdown."
    const wsFullscreenSave = async () => {
      await DB.setSetting('workspaceFullscreenConfig', {
        foto: container.querySelector('#st-ws-fullscreen-foto').checked,
        organizar: container.querySelector('#st-ws-fullscreen-organizar').checked,
        modelador: container.querySelector('#st-ws-fullscreen-modelador').checked,
        acessarModelos: container.querySelector('#st-ws-fullscreen-acessarmodelos').checked,
      });
    };
    container.querySelector('#st-ws-fullscreen-foto').onchange = wsFullscreenSave;
    container.querySelector('#st-ws-fullscreen-organizar').onchange = wsFullscreenSave;
    container.querySelector('#st-ws-fullscreen-modelador').onchange = wsFullscreenSave;
    container.querySelector('#st-ws-fullscreen-acessarmodelos').onchange = wsFullscreenSave;
    container.querySelector('#st-ws-janelas-livres').onchange = async (e) => { await DB.setSetting('workspaceJanelasLivres', !!e.target.checked); if (window.JanelasLivres) JanelasLivres.definir(!!e.target.checked); };   /* [243ª] */

    // Pedido do usuário (25/08/2026): campo em SEGUNDOS na tela (mais
    // natural pra digitar), convertido pra ms na hora de salvar — DB já
    // clampa entre MIN/MAX de novo por dentro (ver setMapSaveDebounceMs),
    // então mesmo um valor digitado fora da faixa não quebra nada, só é
    // ajustado pro limite mais próximo.
    container.querySelector('#st-mapsavedebounce').onchange = async (e) => {
      const segundos = parseFloat(e.target.value);
      const ms = await DB.setMapSaveDebounceMs((Number.isFinite(segundos) ? segundos : DB.MAP_SAVE_DEBOUNCE_DEFAULT_MS / 1000) * 1000);
      e.target.value = ms / 1000; // reflete de volta o valor já clampado, se o usuário tiver digitado algo fora da faixa
    };
    container.querySelector('#st-save-email').onclick = async () => {
      await DB.setSetting('emailDestino', container.querySelector('#st-email-to').value.trim());
      await DB.setSetting('emailAssunto', container.querySelector('#st-email-subject').value.trim());
      await DB.setSetting('emailTextoPadrao', container.querySelector('#st-email-text').value);
      await DB.setSetting('emailModo', container.querySelector('input[name=emailmode]:checked')?.value || 'mailto');
      await DB.setSetting('servidorUrl', container.querySelector('#st-webhook-url').value.trim());
      await DB.setSetting('servidorIncluirImagens', container.querySelector('#st-webhook-imgs').checked);
      Utils.toast('Configurações salvas ✓', { type: 'ok' });
    };

    // MUDADO (07/09/2026), pedido verbatim: "além da opção 'Guardar no
    // IndexedDB', deve ter a opção de 'guardar no servidor'. Uma sempre
    // deve ficar ativa ou as duas." — este checkbox (#st-autosave-ativo,
    // aqui em "Salvamento automático em arquivo") e o novo #st-guardar-
    // servidor (card "Armazenamento no servidor", mais acima) controlam a
    // MESMA chave 'autoSaveAtivo' — mudar um sincroniza o outro na hora
    // (ver `_syncGuardarServidorUI` abaixo). Trava: não deixa desmarcar
    // este se "Guardar no IndexedDB" também já estiver desmarcado.
    container.querySelector('#st-autosave-ativo').onchange = async (e) => {
      if (!e.target.checked && !(container.querySelector('#st-guardar-indexeddb')?.checked ?? true)) {
        e.target.checked = true; // reverte — não pode desmarcar as duas
        Utils.toast('Pelo menos uma das duas ("Guardar no IndexedDB" ou "Guardar no servidor") precisa ficar marcada.', { type: 'warn', duration: 4500 });
        return;
      }
      await DB.setSetting('autoSaveAtivo', e.target.checked);
      this._syncGuardarServidorUI(container, e.target.checked);
      if (e.target.checked && !(await DB.getSetting('servidorUrl', ''))) {
        Utils.toast('Configure também a URL do servidor local acima para o salvamento automático funcionar.', { type: 'warn', duration: 4500 });
      }
    };
    container.querySelector('#st-autosave-modo').onchange = async (e) => {
      await DB.setSetting('autoSaveModoArquivo', e.target.value);
    };
    container.querySelector('#st-autosave-formato').onchange = async (e) => {
      await DB.setSetting('autoSaveFormatoExtra', e.target.value);
    };

    container.querySelector('#st-device-label').onchange = (e) => {
      Session.setLabel(e.target.value);
      Utils.toast('Apelido do aparelho salvo ✓', { type: 'ok' });
    };
    container.querySelector('#st-sync-auto').onchange = async (e) => {
      await DB.setSetting('syncAutoAtivo', e.target.checked);
      if (e.target.checked) SyncModule.startAuto(); else SyncModule.stopAuto();
    };
    container.querySelector('#st-sync-now').onclick = async (e) => {
      e.target.disabled = true;
      await SyncModule.pull({ manual: true });
      this._renderLastSync();
      e.target.disabled = false;
    };
  },

  /** Liga as abas de CATEGORIA no topo das Configurações (ver SETTINGS_CATS)
   *  — clicar numa aba mostra só os `.settings-section[data-cat]` daquela
   *  categoria, escondendo os demais (`display:none`, sem remontar nada).
   *  A aba ativa fica lembrada em `_activeSettingsCat` — reabrir
   *  Configurações depois volta na mesma aba de antes, em vez de sempre
   *  voltar pra primeira. */
  _wireSettingsCats(container) {
    const tabsWrap = container.querySelector('#settings-cats');
    if (!tabsWrap) return;
    const aplicar = (cat) => {
      this._activeSettingsCat = cat;
      tabsWrap.querySelectorAll('.settings-cat-tab').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.cat === cat);
      });
      container.querySelectorAll('.settings-section[data-cat]').forEach((sec) => {
        sec.classList.toggle('hidden', sec.dataset.cat !== cat);
      });
    };
    tabsWrap.querySelectorAll('.settings-cat-tab').forEach((btn) => {
      btn.onclick = () => aplicar(btn.dataset.cat);
    });
    // [303ª] a aba lembrada pode não existir nesta versão (ex.: Servidor e rede sem o servidor): vai para a 1ª que aparece
    const visivel303 = (b) => b && getComputedStyle(b).display !== 'none';
    if (!visivel303(tabsWrap.querySelector(`.settings-cat-tab[data-cat="${this._activeSettingsCat}"]`))) {
      const primeira = [...tabsWrap.querySelectorAll('.settings-cat-tab')].find(visivel303);
      if (primeira) this._activeSettingsCat = primeira.dataset.cat;
    }
    aplicar(this._activeSettingsCat);
  },

  // ---------- Permissões do aparelho (localização / câmera) — pedidas de
  // propósito por um clique explícito aqui, em vez de escondidas no meio da
  // captura, para não ficar perguntando de novo a cada item. ----------
  _permLabel(concedida) {
    return concedida ? '🟢 Autorizada' : '⚪ Ainda não autorizada';
  },

  /** Consulta o estado ATUAL da permissão de câmera diretamente no navegador,
   *  quando suportado (Chrome/Edge; Firefox/Safari não suportam consultar
   *  "camera" pela Permissions API) — cai para o que guardamos por conta
   *  própria da última vez que o botão "Ativar câmera" foi usado. */
  async _cameraPermissionState() {
    try {
      if (navigator.permissions?.query) {
        const status = await navigator.permissions.query({ name: 'camera' });
        return status.state; // 'granted' | 'denied' | 'prompt'
      }
    } catch (e) { /* navegador não suporta consultar esta permissão especificamente */ }
    return null;
  },

  async _cameraPermissionGranted() {
    const state = await this._cameraPermissionState();
    if (state === 'granted') return true;
    if (state === 'denied') return false;
    return DB.getSetting('cameraPermissaoConcedida', false);
  },

  async _requestGeoPermission() {
    const btn = this._container?.querySelector('#perm-geo-btn');
    if (btn) { btn.disabled = true; }
    const r = await Geo.requestPermission();
    if (btn) btn.disabled = false;
    const statusEl = this._container?.querySelector('#perm-geo-status');
    if (statusEl) statusEl.textContent = this._permLabel(r.granted);
    if (r.granted) {
      Utils.toast('Localização autorizada ✓ — não vai pedir de novo a cada item.', { type: 'ok' });
    } else {
      Utils.toast('Não foi possível autorizar a localização' + (r.motivo ? ': ' + r.motivo : '') + '. Se você negou por engano, mude isso no ícone de cadeado/informações do site, na barra de endereço.', { type: 'danger', duration: 6000 });
    }
  },

  /** Só precisa abrir a câmera por um instante para o navegador registrar a
   *  decisão — desliga o stream na hora em seguida (não fica com a câmera
   *  ligada nas Configurações). */
  async _requestCameraPermission() {
    const btn = this._container?.querySelector('#perm-cam-btn');
    const motivoIndisponivel = Utils.cameraUnsupportedReason();
    if (motivoIndisponivel) { Utils.toast(motivoIndisponivel, { type: 'danger', duration: 8000 }); return; }
    if (btn) btn.disabled = true;
    let granted = false, motivo = '';
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      stream.getTracks().forEach((t) => t.stop());
      granted = true;
    } catch (e) {
      motivo = e?.name === 'NotAllowedError' || e?.name === 'SecurityError'
        ? 'permissão negada — mude isso no ícone de câmera/cadeado da barra de endereço'
        : (e.message || e.name);
    }
    await DB.setSetting('cameraPermissaoConcedida', granted);
    if (btn) btn.disabled = false;
    const statusEl = this._container?.querySelector('#perm-cam-status');
    if (statusEl) statusEl.textContent = this._permLabel(granted);
    if (granted) {
      Utils.toast('Câmera autorizada ✓ — não vai pedir de novo a cada item.', { type: 'ok' });
      EventLog.log('Permissão de câmera concedida.', { tipo: 'ok' });
    } else {
      Utils.toast('Não foi possível autorizar a câmera: ' + motivo, { type: 'danger', duration: 6000 });
      EventLog.log(`Permissão de câmera negada/indisponível: ${motivo}`, { tipo: 'aviso' });
    }
  },

  async _renderLastSync() {
    const el = this._container?.querySelector('#st-sync-last');
    if (!el) return;
    const ultima = await DB.getSetting('syncUltimaEm', null);
    el.textContent = ultima ? `Última sincronização: ${Utils.formatDateTime(ultima)}` : 'Ainda não sincronizado nesta instalação.';
  },

  /** NOVO (01/09/2026), item GRANDE #3 do pedido de 12 itens — mesmo padrão
   *  de `_renderLastSync` acima, só que pros 2 envios automáticos ao
   *  servidor local (ver js/serverprefs.js): preferências (debounced, a
   *  cada mudança) e backup completo (periódico, a cada 5min). Chamado 1x
   *  ao montar a tela — não fica se re-atualizando sozinho enquanto a tela
   *  está aberta (mesma simplificação aceita em `_renderLastSync`; reabrir
   *  Configurações mostra o horário mais recente). */
  async _renderServerPrefsStatus() {
    const el = this._container?.querySelector('#st-serverprefs-status');
    if (!el) return;
    const [prefsEm, backupEm] = await Promise.all([
      DB.getSetting('serverPrefsUltimaEm', null),
      DB.getSetting('serverBackupUltimaEm', null),
    ]);
    // NOVO (03/09/2026) — ícone de status ✅ (já salvou alguma vez) / ⏳
    // (configurado, mas ainda não salvou nada) — "isto deve ficar claro
    // visualmente", pedido do usuário.
    const icone = (backupEm || prefsEm) ? '✅' : '⏳';
    const partes = [
      `${icone} Preferências salvas no servidor: ${prefsEm ? Utils.formatDateTime(prefsEm) : 'ainda não'}`,
      `Backup completo salvo no servidor: ${backupEm ? Utils.formatDateTime(backupEm) : 'ainda não'}`,
    ];
    el.textContent = partes.join(' · ');

    // NOVO (03/09/2026) — pasta de dados ATUAL, consultada de verdade no
    // servidor (não um valor salvo localmente, que poderia estar
    // desatualizado se a pessoa editou config.json à mão) — ver
    // ServerPrefs.statusArmazenamento. Silencioso se o servidor não
    // responder (offline etc.) — mesmo espírito do resto desta tela.
    const atualEl = this._container?.querySelector('#st-pastadados-atual');
    if (atualEl && typeof ServerPrefs !== 'undefined') {
      atualEl.textContent = 'Consultando pasta atual no servidor…';
      const status = await ServerPrefs.statusArmazenamento();
      atualEl.textContent = status ? `📁 Pasta atual: ${status.pastaDadosAtual}` : '⚠️ Não foi possível consultar o servidor agora (verifique se ele está rodando).';
    }
  },

  /** NOVO (07/09/2026), pedido verbatim: "Se há algo no indexedDB e o app
   *  está rodando em servidor e for verificado que o que está no indexedDB
   *  não está no servidor, uma opção para gravar tudo no servidor deve
   *  ficar disponível [...]". Chamada 1x ao montar a tela (mesmo espírito de
   *  `_renderServerPrefsStatus`): compara IndexedDB×servidor (ver
   *  `ServerPrefs.itensFaltandoNoServidor`) e mostra "N item(ns) faltando" +
   *  botão "📤 Gravar tudo no servidor" (só aparece se houver algo faltando);
   *  "✅ tudo sincronizado" se não houver nada; aviso se não for possível
   *  consultar (servidor offline etc.).
   *
   *  MUDADO (07/09/2026), pedido verbatim: "Coloque a 'Estrutura de arquivos
   *  do servidor' em um botão que quando clicado abre uma janela e mostra a
   *  estrutura." — a árvore de pastas/arquivos SAIU desta função (que antes
   *  também desenhava em `#st-storage-tree` direto na tela) e foi para
   *  `_abrirModalEstruturaArquivos` abaixo, consultada só quando a pessoa
   *  clica no botão "📁 Ver estrutura de arquivos no servidor" (ver HTML). */
  async _renderStorageSection() {
    const elDiscrepancia = this._container?.querySelector('#st-storage-discrepancia');
    if (!elDiscrepancia) return;

    elDiscrepancia.textContent = 'Verificando itens no servidor…';

    const faltando = await ServerPrefs.itensFaltandoNoServidor();

    if (faltando === null) {
      elDiscrepancia.innerHTML = '⚠️ Não foi possível verificar agora (o servidor local está rodando?)';
    } else if (faltando.length === 0) {
      elDiscrepancia.innerHTML = '✅ Tudo que está no IndexedDB deste aparelho já está no servidor.';
    } else {
      elDiscrepancia.innerHTML = '';
      const aviso = document.createElement('span');
      aviso.textContent = `⚠️ ${faltando.length} item(ns) estão no IndexedDB deste aparelho mas ainda não no servidor. `;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn secondary sm';
      btn.textContent = '📤 Gravar tudo no servidor';
      btn.title = 'Envia cada item faltando para o servidor local agora, e atualiza o backup completo em seguida';
      // MUDADO (07/09/2026), pedido verbatim: "Também só vai guardar tudo na
      // pasta 'storage' do servidor se for clicado no botão 'guardar tudo'.
      // Se houver conflito de arquivos deve aparecer uma janela perguntando
      // se deseja substituir os arquivos. A janela deve ser no mesmo modelo
      // da janela de 'importar' do app." — antes de enviar, consulta a
      // árvore de arquivos já existente no servidor; se houver QUALQUER
      // arquivo lá (não vazio), pergunta com `Utils.showChoiceModal` (o
      // mesmo modal genérico usado em "⬆️ Importar backup") antes de
      // prosseguir. Servidor vazio → envia direto, sem perguntar nada.
      btn.onclick = async () => {
        const arquivosAtuais = await ServerPrefs.listarArquivos();
        const servidorTemArquivos = !!(arquivosAtuais && (arquivosAtuais.arvore?.filhos || []).some((f) => (f.filhos && f.filhos.length) || f.tipo === 'arquivo'));
        if (servidorTemArquivos) {
          const escolha = await Utils.showChoiceModal({
            title: '⚠️ Já existem arquivos no servidor',
            message: 'A pasta de armazenamento do servidor já tem arquivos. Enviar agora pode SUBSTITUIR arquivos com o mesmo nome (mesmo patrimônio/foto/mapa). Deseja continuar e substituir?',
            choices: [
              { label: 'Substituir e continuar', value: 'substituir' },
              { label: 'Cancelar', value: null },
            ],
          });
          if (escolha !== 'substituir') return;
        }
        btn.disabled = true;
        const textoOriginal = btn.textContent;
        const resultado = await ServerPrefs.enviarTodosParaServidor(faltando, (atual, total) => {
          btn.textContent = `Enviando (${atual}/${total})…`;
        });
        btn.textContent = textoOriginal;
        btn.disabled = false;
        Utils.toast(
          resultado.falhas
            ? `Enviado ${resultado.enviados}/${resultado.total} — ${resultado.falhas} falha(s) (servidor pode ter caído no meio; tente de novo).`
            : `✅ ${resultado.enviados} item(ns) enviado(s) ao servidor.`,
          { type: resultado.falhas ? 'warn' : 'ok' },
        );
        this._renderStorageSection();
      };
      elDiscrepancia.appendChild(aviso);
      elDiscrepancia.appendChild(btn);
    }
  },

  /** NOVO (07/09/2026), pedido verbatim: "Coloque a 'Estrutura de arquivos
   *  do servidor' em um botão que quando clicado abre uma janela e mostra a
   *  estrutura." Janela no mesmo padrão `modal-backdrop`/`modal-sheet` usado
   *  em `_downloadFullCatalog` acima — abre, consulta `ServerPrefs.
   *  listarArquivos()` na hora, desenha com `_renderArvoreStorage` (que já
   *  trata pasta vazia sem setinha — ver comentário lá), com um botão
   *  "🔄 Atualizar" pra reconsultar sem fechar/reabrir a janela. */
  async _abrirModalEstruturaArquivos() {
    const modal = document.createElement('div');
    modal.className = 'modal-backdrop';
    modal.innerHTML = `
      <div class="modal-sheet" style="text-align:left">
        <div class="handle"></div>
        <h3 style="margin-top:0">📁 Estrutura de arquivos no servidor</h3>
        <div style="display:flex; gap:8px; margin-bottom:8px">
          <button type="button" class="btn secondary sm" id="mea-atualizar" title="Consultar de novo a estrutura no servidor">🔄 Atualizar</button>
        </div>
        <div id="mea-arvore" style="max-height:min(60vh, 420px); overflow:auto; background:var(--bg-elev-2); border:1px solid var(--border); border-radius:10px; padding:8px">Consultando…</div>
        <button class="btn secondary block" id="mea-close" style="margin-top:10px" title="Fechar esta janela">Fechar</button>
      </div>`;
    document.body.appendChild(modal);
    modal.addEventListener('mousedown', (e) => { if (e.target === modal) modal.remove(); });
    modal.querySelector('#mea-close').onclick = () => modal.remove();

    const elArvore = modal.querySelector('#mea-arvore');
    const carregar = async () => {
      elArvore.textContent = 'Consultando…';
      const arquivos = await ServerPrefs.listarArquivos();
      if (!arquivos) {
        elArvore.textContent = '⚠️ Não foi possível consultar a estrutura de pastas agora (o servidor local está rodando?)';
        return;
      }
      elArvore.innerHTML = '';
      elArvore.appendChild(this._renderArvoreStorage(arquivos.arvore));
    };
    modal.querySelector('#mea-atualizar').onclick = () => carregar();
    carregar();
  },

  /** NOVO (07/09/2026) — trava mútua entre "Guardar no IndexedDB"
   *  (`#st-guardar-indexeddb`, chave nova `guardarIndexedDB`) e "Guardar no
   *  servidor" (`#st-guardar-servidor`, MESMA chave `autoSaveAtivo` já usada
   *  por `#st-autosave-ativo` em "💾 Salvamento automático em arquivo" —
   *  ver comentário grande nesse handler abaixo). Pedido verbatim: "Uma
   *  sempre deve ficar ativa ou as duas." */
  _wireGuardarDestinos(container) {
    const chkIndexedDB = container.querySelector('#st-guardar-indexeddb');
    const chkServidor = container.querySelector('#st-guardar-servidor');
    if (chkIndexedDB) {
      chkIndexedDB.onchange = async (e) => {
        if (!e.target.checked && !(chkServidor?.checked ?? false)) {
          e.target.checked = true; // reverte — não pode desmarcar as duas
          Utils.toast('Pelo menos uma das duas ("Guardar no IndexedDB" ou "Guardar no servidor") precisa ficar marcada.', { type: 'warn', duration: 4500 });
          return;
        }
        await DB.setSetting('guardarIndexedDB', e.target.checked);
      };
    }
    if (chkServidor) {
      chkServidor.onchange = async (e) => {
        if (!e.target.checked && !(chkIndexedDB?.checked ?? true)) {
          e.target.checked = true; // reverte — não pode desmarcar as duas
          Utils.toast('Pelo menos uma das duas ("Guardar no IndexedDB" ou "Guardar no servidor") precisa ficar marcada.', { type: 'warn', duration: 4500 });
          return;
        }
        await DB.setSetting('autoSaveAtivo', e.target.checked);
        // Sincroniza o outro checkbox que controla a MESMA chave, mais
        // abaixo na tela (ver `#st-autosave-ativo`/`_syncGuardarServidorUI`).
        const chkAutoSave = container.querySelector('#st-autosave-ativo');
        if (chkAutoSave) chkAutoSave.checked = e.target.checked;
        if (e.target.checked && !(await DB.getSetting('servidorUrl', ''))) {
          Utils.toast('Configure também a URL do servidor local acima para o salvamento automático funcionar.', { type: 'warn', duration: 4500 });
        }
      };
    }
  },

  /** NOVO (07/09/2026) — chamado pelo handler de `#st-autosave-ativo` (ver
   *  comentário grande lá) para refletir a mudança no `#st-guardar-servidor`
   *  correspondente (mesma chave `autoSaveAtivo`, mostrada em 2 lugares). */
  _syncGuardarServidorUI(container, checked) {
    const chk = container.querySelector('#st-guardar-servidor');
    if (chk) chk.checked = checked;
  },

  /** Desenha 1 nó da árvore devolvida por "listar-arquivos" (ver comentário
   *  grande em `_renderStorageSection` acima). Pasta COM filhos → `<details>`
   *  com o nome como `<summary>` (clique abre/fecha os filhos); pasta VAZIA
   *  → uma linha simples, SEM `<details>` (ver "BUG CORRIGIDO 07/09/2026"
   *  abaixo — sem filhos pra abrir, a setinha não faz sentido); arquivo →
   *  uma linha com tamanho formatado; nó "info" (lista truncada, ver
   *  server/receive.js/php) → um aviso em itálico, sem ícone. Recursivo —
   *  a profundidade já vem limitada pelo próprio servidor (ver
   *  `listarArvore`/`limite` lá), então não precisa limitar de novo aqui. */
  _renderArvoreStorage(no, profundidade = 0) {
    if (no.tipo === 'arquivo') {
      const div = document.createElement('div');
      div.style.cssText = 'padding-left:20px; color:var(--text-dim)';
      div.textContent = `📄 ${no.nome} (${this._formatBytes(no.tamanho)})`;
      return div;
    }
    if (no.tipo === 'info') {
      const div = document.createElement('div');
      div.style.cssText = 'padding-left:20px; font-style:italic; color:var(--text-dim)';
      div.textContent = no.nome;
      return div;
    }
    const filhos = no.filhos || [];
    // BUG CORRIGIDO (07/09/2026), pedido verbatim: "Quando as pastas
    // estiverem vazias a setinha não deve aparecer." — CAUSA RAIZ: todo nó
    // de pasta virava um `<details>` nativo do HTML, que SEMPRE desenha a
    // setinha de expandir/recolher sozinho (é o navegador quem desenha,
    // não o app), mesmo sem nenhum filho pra mostrar dentro. CORRIGIDO:
    // pasta SEM filhos agora vira uma linha simples (`<div>`, igual a um
    // arquivo), nunca um `<details>` — só pastas COM pelo menos 1 filho
    // continuam usando `<details>` (onde a setinha faz sentido de verdade).
    if (filhos.length === 0) {
      const div = document.createElement('div');
      div.style.cssText = `padding-left:${profundidade === 0 ? 0 : 20}px; margin-left:${profundidade === 0 ? 0 : 10}px; color:var(--text-dim)`;
      div.textContent = `📁 ${no.nome} (vazia)`;
      return div;
    }
    const det = document.createElement('details');
    det.open = profundidade < 2; // raiz + as 5 pastas de topo (3d/images/text/raw/app) começam abertas; mais fundo que isso, fechado (clique expande — "interagível" do pedido)
    const sum = document.createElement('summary');
    sum.textContent = `📁 ${no.nome} (${filhos.length})`;
    sum.style.cursor = 'pointer';
    det.appendChild(sum);
    filhos.forEach((filho) => det.appendChild(this._renderArvoreStorage(filho, profundidade + 1)));
    det.style.marginLeft = '10px';
    return det;
  },

  _formatBytes(n) {
    if (!n) return '0 B';
    const unidades = ['B', 'KB', 'MB', 'GB'];
    let i = 0;
    let v = n;
    while (v >= 1024 && i < unidades.length - 1) { v /= 1024; i++; }
    return `${v.toFixed(i ? 1 : 0)} ${unidades[i]}`;
  },

  unmount() {
    this._container = null;
    this._p2pWired = false; // permite religar a UI do P2P na próxima vez que a tela abrir
  },

  /**
   * Baixa um arquivo com TUDO que já foi catalogado neste aparelho — usado
   * pelos cenários "sem servidor" (PC ou celular), onde não há salvamento
   * automático em arquivo. Mesma escolha de formato (.txt simples / .csv
   * completo / .json) já oferecida na tela Capturar para a sessão atual, mas
   * aqui cobrindo o catálogo INTEIRO, não só os itens desta sessão.
   */
  async _downloadFullCatalog() {
    const itens = await DB.getAllItems();
    if (itens.length === 0) { Utils.toast('Ainda não há nenhum item catalogado neste aparelho.', { type: 'warn' }); return; }

    const modal = document.createElement('div');
    modal.className = 'modal-backdrop';
    modal.innerHTML = `
      <div class="modal-sheet" style="text-align:center">
        <div class="handle"></div>
        <h3 style="margin-top:0">Baixar ${itens.length} item(ns) catalogado(s)</h3>
        <p style="font-size:12.5px; color:var(--text-dim)">
          Sem servidor configurado, este é o jeito de garantir uma cópia de tudo que já
          foi cadastrado neste aparelho — guarde o arquivo, ou transfira para outro
          aparelho (cabo, Bluetooth, e-mail, nuvem) e use "🔗 Unificar fontes diferentes"
          lá para juntar com o que os outros catalogaram. Só 📦 patrimônios (texto) — para
          incluir também 🖼️ imagens e 🗺️ mapas, use "⬇️ Exportar backup" em "📦 Catálogo".
        </p>
        <div style="display:flex; gap:8px; margin-top:12px; flex-wrap:wrap">
          <button class="btn secondary block" id="dc-txt" title="Baixar uma lista simples de texto: setor, data, e uma linha 'patrimônio tipo' por item">📄 Baixar .TXT simples</button>
          <button class="btn secondary block" id="dc-csv" title="Baixar o catálogo completo em planilha CSV">⬇️ Baixar .CSV (Excel)</button>
          <button class="btn block" id="dc-json" title="Baixar o catálogo completo em JSON (use para unificar com outros aparelhos depois)">⬇️ Baixar .JSON</button>
        </div>
        <button class="btn secondary block" id="dc-close" style="margin-top:8px" title="Fechar esta janela">Fechar</button>
      </div>`;
    document.body.appendChild(modal);
    modal.addEventListener('mousedown', (e) => { if (e.target === modal) modal.remove(); });
    modal.querySelector('#dc-close').onclick = () => modal.remove();

    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    modal.querySelector('#dc-json').onclick = async () => {
      const dump = await DB.exportAll();
      Utils.downloadJSON(dump, `catalogacao-completo-${stamp}.json`);
    };
    modal.querySelector('#dc-csv').onclick = () => {
      Utils.downloadBlob(new Blob([Utils.itemsToCSV(itens)], { type: 'text/csv;charset=utf-8' }), `catalogacao-completo-${stamp}.csv`);
    };
    modal.querySelector('#dc-txt').onclick = async () => {
      const { campos, organizarPorSetor } = await Utils.getTxtConfig();
      Utils.downloadBlob(new Blob([Utils.itemsToSimpleTxt(itens, { campos, organizarPorSetor })], { type: 'text/plain;charset=utf-8' }), `catalogacao-completo-${stamp}.txt`);
    };
  },

  // "👁️ Ver lista simples" (janela + chips de "Partes de informação") virou um módulo
  // separado — pedido do usuário, 26/08/2026: "deve ser uma função modular também, um
  // código só para ele" — ver js/verlistasimples.js (`VerListaSimples.show(opts)`).

  _slugify(s) {
    return (s || '').toString().normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase() || 'item';
  },

  /**
   * Janela "Exportar backup": escolher QUAIS patrimônios/fotos/mapas
   * exportar (uma lista de cada categoria) e o FORMATO do arquivo (tudo
   * junto, ou um arquivo por categoria). Com tudo selecionado nas 3 listas +
   * "tudo junto", o resultado é idêntico ao backup completo de antes desta
   * janela existir.
   *
   * Pedido do usuário (27/08/2026) — duas simplificações nesta janela:
   * 1) "Quais campos de cada patrimônio" (um grupo de checkboxes que existia
   *    aqui, EXPORT_FIELD_GROUPS) foi removido: um patrimônio exportado
   *    agora SEMPRE leva o registro inteiro, sem escolha de campos.
   * 2) As 3 categorias (Patrimônios/Imagens/Mapas) usavam duas etapas —
   *    escolher entre "Todos os itens" ou "Selecionar itens específicos" e,
   *    só depois de escolher a segunda, a lista de fato aparecia. Agora a
   *    lista de cada categoria já aparece direto ao abrir as opções dela
   *    (tudo pré-marcado — deixe tudo marcado pra exportar tudo, ou
   *    desmarque só o que não quiser). A opção "Um arquivo por item, dentro
   *    desta categoria" (uma 3ª opção dentro de cada categoria) também foi
   *    removida — pra exportar UM item só agora basta desmarcar os outros
   *    na lista da categoria.
   *
   * Antes de gerar os arquivos, um manipulador de dependências entre
   * categorias (ver js/exportdeps.js) confere se algum patrimônio
   * selecionado tem uma foto vinculada (item.fotoAnexadaId) sem a categoria
   * Imagens estar marcada — nesse caso, pergunta antes de exportar só o
   * patrimônio "solto" (sem a foto referenciada).
   */
  /** Pedido do usuário: "tudo que tem haver com isso [importar/exportar]
   *  deve ter a distinção entre imagens, patrimônios e mapas (com ícones de
   *  cada um dos três)" — usa os MESMOS três emojis/nomes já usados em
   *  storagestatus.js (`_categoryBlocksHtml`), pro usuário reconhecer a
   *  mesma divisão em vários lugares do app. "Imagens" aqui reúne fotos de
   *  patrimônio (a foto vinculada a cada item, ver item.fotoAnexadaId) E
   *  fotos de ambiente — a mesma junção que já aparece no selo de
   *  armazenamento do cabeçalho. */
  EXPORT_CATEGORIAS: [
    { key: 'patrimonios', emoji: '📦', label: 'Patrimônios', desc: 'Identificação, setor, datas — texto, sem fotos.' },
    { key: 'imagens', emoji: '🖼️', label: 'Imagens', desc: 'Fotos de patrimônio (vinculadas) + fotos de ambiente.' },
    { key: 'mapas', emoji: '🗺️', label: 'Mapas', desc: 'Plantas baixas (paredes/objetos/pinos), incluindo imagens coladas nelas.' },
  ],

  /** Uma linha de checkbox+rótulo(+miniatura opcional) reutilizada pelas 3
   *  listas de seleção da janela de exportação (patrimônios/imagens/mapas). */
  _pickerRowHtml(id, checked, label, thumbUrl) {
    return `<label style="display:flex; align-items:center; gap:8px; padding:4px 2px; font-size:12px; border-bottom:1px solid var(--border)">
      <input type="checkbox" class="exp-item-chk" data-id="${id}" ${checked ? 'checked' : ''}>
      ${thumbUrl ? `<img src="${thumbUrl}" style="width:26px;height:26px;border-radius:6px;object-fit:cover;flex:none">` : ''}
      <span style="flex:1; overflow:hidden; text-overflow:ellipsis; white-space:nowrap">${label}</span>
    </label>`;
  },

  /** `opts.onlyMapId` (novo — pedido do usuário, item 12 do feedback do
   *  Organizar: "um botão de exportar deve ter em cada card: 'exportar
   *  apenas este mapa'") — pré-seleciona SÓ este mapa e os patrimônios/
   *  fotos que pertencem a ele nas 3 listas, em vez de tudo marcado (o
   *  padrão de sempre). Reaproveita esta MESMA janela em vez de duplicar a
   *  lógica de geração de arquivo/zip/subpastas — a pessoa ainda vê a
   *  janela normal (pode ajustar a seleção antes de baixar), só com o
   *  ponto de partida já filtrado pro mapa que ela clicou (ver
   *  organizeview.js `_wireCard`, botão `.organize-map-export-btn`). */
  /** [25/09/2026] NOVO -- `opts.onlyItemId` (pedido verbatim, "Tabela"):
   *  "coloque um botão para exportar. Ao clicar neste botão, vai-se para a
   *  janela 'Exportar backup' com este patrimônio marcado, a(s) foto(s) em
   *  que ele aparece e o mapa a que ele pertence (ou seja tudo relacionado a
   *  este patrimônio)." Mesmo espírito de `opts.onlyMapId` logo abaixo — só
   *  muda a seleção inicial das 3 listas, reaproveitando toda a janela. */
  /** [223ª] ações da aba .txt do "Exportar backup": 'tags' / 'ascii' (mapa atual) e 'exTags' / 'exAscii' (exemplos comentados). */
  async _baixarTxt(tipo) {
    const mapaAtual = async () => { try { return (window.PSM && PSM.mapaAtivo()) || (window.MapView && MapView._map) || await DB.getOrCreateSingleMap(); } catch (err) { return null; } };   /* [217ª] lê o estado em RAM */
    try {
      if (tipo === 'exTags') { TextMapas.baixar(TextDataBridge.exemplo(), 'exemplo-mapa-tags.txt'); Utils.toast('Exemplo (tags) baixado ✓', { type: 'ok' }); return; }
      if (tipo === 'exAscii') { TextMapas.baixar(ASCIIMapParser.exemplo(), 'exemplo-planta-ascii.txt'); Utils.toast('Exemplo (planta ASCII) baixado ✓ — abra com fonte monoespaçada e sem quebra automática de linha', { type: 'ok', duration: 6500 }); return; }
      const m = await mapaAtual(); if (!m) { Utils.toast('Nenhum mapa.', { type: 'warn' }); return; }
      if (tipo === 'tags') { new TextDataBridge().exportToTXT(m); Utils.toast('maquete_cenario.txt baixado ✓', { type: 'ok' }); }
      else if (tipo === 'ascii') { new ASCIIMapParser().exportToASCIIMap(m); Utils.toast('maquete_planta_ascii.txt baixado ✓ — abra com fonte monoespaçada', { type: 'ok', duration: 5000 }); }
    } catch (err) { console.error(err); Utils.toast('Erro ao exportar: ' + err.message, { type: 'danger' }); }
  },

  /** [235ª] monta e baixa o compactado. cs: ['json','mapasjson','tags','ascii'] → { nome, arquivos, bytes } */
  async _gerarCompactado(fmt, cs) {
    if (!window.ArchiveCodec) throw new Error('Módulo de compactados não carregou');
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-'), arqs = [], manifesto = { app: 'catalogacao-itens', tipo: 'backup-compactado', versao: 1, criadoEm: new Date().toISOString(), arquivos: [] };
    const nomeArq = (s) => String(s || 'mapa').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w.-]+/g, '_').slice(0, 60);
    const mapaAtual = async () => { try { return (window.PSM && PSM.mapaAtivo()) || (window.MapView && MapView._map) || await DB.getOrCreateSingleMap(); } catch (e) { return null; } };
    if (cs.includes('json')) { const dump = await DB.exportAll(); arqs.push({ nome: 'catalogacao-backup-' + stamp + '.json', dados: JSON.stringify(dump) }); manifesto.arquivos.push({ nome: arqs[arqs.length - 1].nome, conteudo: 'backup completo (.json)' }); }
    if (cs.includes('mapasjson')) { const maps = await DB.getAllMaps(); maps.forEach((m) => { const n = 'mapas/' + nomeArq(m.nome || m.id) + '-' + String(m.id).slice(-6) + '.json'; arqs.push({ nome: n, dados: JSON.stringify({ versao: 1, exportadoEm: new Date().toISOString(), maps: [m] }) }); manifesto.arquivos.push({ nome: n, conteudo: 'mapa (.json): ' + (m.nome || m.id) }); }); }
    if (cs.includes('tags') || cs.includes('ascii')) {
      const m = await mapaAtual(); if (!m) throw new Error('Nenhum mapa aberto para gerar o .txt');
      if (cs.includes('tags')) { const n = 'texto/' + nomeArq(m.nome) + '-tags.txt'; arqs.push({ nome: n, dados: new TextDataBridge().toText(m) }); manifesto.arquivos.push({ nome: n, conteudo: 'mapa em texto com tags' }); }
      if (cs.includes('ascii')) { const n = 'texto/' + nomeArq(m.nome) + '-planta-ascii.txt'; arqs.push({ nome: n, dados: new ASCIIMapParser().toText(m) }); manifesto.arquivos.push({ nome: n, conteudo: 'mapa em planta ASCII' }); }
    }
    if (fmt !== 'gz') arqs.push({ nome: 'catalogacao-manifesto.json', dados: JSON.stringify(manifesto, null, 2) });
    if (fmt === 'gz' && arqs.length !== 1) throw new Error('.gz guarda um arquivo só — marque um único conteúdo ou use .zip/.7z/.tar.gz');
    const blob = await ArchiveCodec.criar(fmt, arqs), nome = (fmt === 'gz' ? arqs[0].nome.split('/').pop() : 'catalogacao-backup-' + stamp) + ArchiveCodec.EXT[fmt];
    Utils.downloadBlob(blob, nome);
    return { nome, arquivos: arqs.length, bytes: blob.size };
  },

  /** [235ª] Abre compactados e classifica cada arquivo (inclusive .json/.txt soltos): o que é do app segue para a importação, o resto é
   *  listado como "não é mapa" e ignorado. Devolve { json: File[], txt: File[], lista: [{ nome, origem, tipo, rotulo, detalhe }] } ou null (cancelado). */
  async _prepararImportacao(files) {
    const A = window.ArchiveCodec, lista = [], json = [], txt = [], falhas = [];
    const tratar = async (nome, bytes, origem) => {
      if (A && A.detectar(bytes, nome)) {
        let itens; try { itens = await A.extrair(bytes, nome); } catch (e) { falhas.push(nome + ': ' + e.message); lista.push({ nome, origem, tipo: 'erro', rotulo: 'compactado que não pôde ser aberto', detalhe: e.message }); return; }
        if (itens.comprimidosIgnorados) lista.push({ nome, origem, tipo: 'aviso', rotulo: itens.comprimidosIgnorados + ' arquivo(s) comprimido(s) do .rar ignorado(s)', detalhe: 'compressão proprietária do RAR' });
        for (const it of itens) { if (/(^|\/)catalogacao-manifesto\.json$/.test(it.nome)) continue; await tratar(it.nome, it.dados, (origem ? origem + ' › ' : '') + nome); }
        return;
      }
      const c = A ? A.classificar(nome, bytes) : { tipo: /\.txt$/i.test(nome) ? 'mapa-txt' : 'backup', rotulo: '', detalhe: '' };
      lista.push(Object.assign({ nome, origem }, c));
      const base = nome.split('/').pop();
      if (c.tipo === 'backup') json.push(new File([bytes], base, { type: 'application/json' }));
      else if (c.tipo === 'mapa-json') { const m = c.mapa; if (!m.id) m.id = 'map_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); if (!m.nome) m.nome = base.replace(/\.json$/i, ''); json.push(new File([JSON.stringify({ versao: 1, maps: [m] })], base, { type: 'application/json' })); }
      else if (c.tipo === 'mapa-txt') txt.push(new File([bytes], base, { type: 'text/plain' }));
    };
    for (const f of files) await tratar(f.name || 'arquivo', new Uint8Array(await f.arrayBuffer()), '');
    const outros = lista.filter((x) => x.tipo === 'outro' || x.tipo === 'erro' || x.tipo === 'aviso'), houveCompactado = lista.some((x) => x.origem);
    if (!outros.length && !houveCompactado) {   /* tudo é do app: só informa o que foi reconhecido */
      if (lista.length) Utils.toast('Reconhecido: ' + lista.map((x) => x.nome.split('/').pop() + ' — ' + x.rotulo).join(' · '), { type: 'ok', duration: 4500 });
      return { json, txt, lista };
    }
    const ico = { backup: '📦', 'mapa-json': '🗺️', 'mapa-txt': '📄', outro: '❓', erro: '⛔', aviso: '⚠️' };
    const ok = await new Promise((resolve) => {
      const m = document.createElement('div'); m.className = 'modal-backdrop'; m.id = 'imp-conteudo';
      const linhas = lista.map((x) => '<tr class="' + (/(outro|erro|aviso)/.test(x.tipo) ? 'ign' : '') + '"><td>' + (ico[x.tipo] || '') + '</td><td><b>' + Utils.escapeHtml(x.nome.split('/').pop()) + '</b>' + (x.origem ? '<div class="d">em ' + Utils.escapeHtml(x.origem) + (x.nome.includes('/') ? ' › ' + Utils.escapeHtml(x.nome.split('/').slice(0, -1).join('/')) : '') + '</div>' : '') + '</td><td>' + Utils.escapeHtml(x.rotulo || '') + '<div class="d">' + Utils.escapeHtml(x.detalhe || '') + '</div></td><td>' + (/(outro|erro|aviso)/.test(x.tipo) ? 'ignorado' : 'importar') + '</td></tr>').join('');
      const nImp = json.length + txt.length;
      m.innerHTML = '<div class="modal-sheet" style="max-width:720px;text-align:left"><div class="handle"></div><h3 style="margin-top:0">🔎 Conteúdo identificado</h3>'
        + '<p style="font-size:12.5px;margin:4px 0 8px">O app verificou cada arquivo: o que é mapa ou backup do app pode ser importado; o resto não é mapa e fica de fora.</p>'
        + '<div style="max-height:50vh;overflow:auto"><table class="imp-tab" style="width:100%;border-collapse:collapse;font-size:12.5px">' + linhas + '</table></div>'
        + '<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px"><button class="btn secondary sm" data-a="n">Cancelar</button><button class="btn sm" data-a="s"' + (nImp ? '' : ' disabled') + '>⬆️ Importar ' + nImp + ' arquivo(s) do app</button></div></div>';
      document.body.appendChild(m);
      m.querySelectorAll('[data-a]').forEach((b) => { b.onclick = () => { m.remove(); resolve(b.dataset.a === 's'); }; });
    });
    return ok ? { json, txt, lista } : null;
  },

  async _openExportModal(opts = {}) {
    const { onlyMapId = null, onlyItemId = null } = opts;
    const onlyIds = Array.isArray(opts.onlyItemIds) && opts.onlyItemIds.length ? new Set(opts.onlyItemIds) : null;   // [352ª] Tabela › Exportar os selecionados
    const total = await DB.countItems();
    const resumo = await DB.getAllSummaries();
    const cfg = await DB.getAllSettings();
    // [26/09/2026] CORRIGIDO -- pedido verbatim: "Nas 'configurações do app', em 'Exportar backup', atualize o texto
    // exibido em 'O que vai nessa exportação:'. Pois, mesmo um mapa tendo 3 fotos (1 foto de ambiente e 2 de
    // patrimônio), acaba aparecendo: ... + 3 foto(s) de ambiente ... A parte '3 foto(s) de ambiente' deveria ser 1."
    // -- a store de fotos guarda os DOIS tipos (ambiente e patrimônio, campo tipo); a lista/contagem "de ambiente"
    // agora exclui as fotos tipo 'patrimonio' que já são a foto anexada de algum patrimônio (elas aparecem só
    // como "foto de patrimônio"). O registro dessas fotos continua indo no arquivo (em fotosDeAmbiente, que é o
    // que o importador lê) quando a "foto de patrimônio" correspondente está marcada — ver 'fotosDeAmbiente' abaixo.
    const todasFotosRegistros = await DB.getAllAmbientePhotos();
    const maps = await DB.getAllMaps();
    const itensComFotoVinculada = resumo.filter((it) => it.fotoAnexadaId);
    const idsFotosAnexadas = new Set(itensComFotoVinculada.map((it) => it.fotoAnexadaId));
    const ambientePhotos = todasFotosRegistros.filter((f) => !(f.tipo === 'patrimonio' && idsFotosAnexadas.has(f.id)));

    // Pedido do usuário (27/08/2026): "Quando não tem nenhum patrimônio
    // cadastrado, mas existem mapas e fotos, deve ser possível 'exportar'...
    // Não deve aparecer mensagens desse tipo, deve-se poder ir até a tela de
    // exportação. Ali, ao clicar nas categorias é que vai aparecer se tem ou
    // não algum arquivo." — antes, esta janela era bloqueada só com base em
    // PATRIMÔNIOS (`total === 0`), mesmo havendo mapas/fotos de ambiente pra
    // exportar. Agora só bloqueia quando as 3 categorias estão TODAS vazias;
    // dentro da janela, cada categoria já mostra sua própria contagem entre
    // parênteses (Patrimônios/Imagens/Mapas, ver mais abaixo), então dá pra
    // perceber ali mesmo o que tem ou não pra exportar.
    if (total === 0 && todasFotosRegistros.length === 0 && maps.length === 0) {
      Utils.toast('Ainda não há nenhum patrimônio, foto ou mapa catalogado para exportar.', { type: 'warn' });
      return;
    }

    const servidorAtivo = !!(cfg.autoSaveAtivo && cfg.servidorUrl);
    const situacaoTxt = location.protocol === 'file:'
      ? 'Este app está aberto via <code>file:///</code> — sem servidor configurado, os arquivos abaixo são a única cópia que sai deste navegador.'
      : (servidorAtivo
        ? 'Servidor local configurado e ativo — 📦 Patrimônios também são enviados automaticamente pra lá a cada cadastro (💾 Salvamento automático em arquivo); os arquivos abaixo continuam sendo úteis como cópia extra/portátil.'
        : 'Este app foi aberto via servidor, mas o salvamento automático não está ativo — os arquivos abaixo são a única cópia que sai deste navegador (veja "💾 Salvamento automático em arquivo" para automatizar isso).');

    // [25/09/2026] item apontado por onlyItemId (Part L) — usado logo abaixo
    // pra montar a seleção inicial "tudo relacionado a este patrimônio":
    // ele mesmo, a foto vinculada a ele (se houver) e o mapa dele (se houver).
    const onlyItem = onlyItemId ? resumo.find((it) => it.id === onlyItemId) : null;

    // Seleção inicial: TUDO marcado nas 3 listas (equivalente ao backup
    // completo de sempre, até alguém desmarcar algo) — OU, com
    // `onlyMapId`, só o mapa clicado e o que pertence a ele — OU, com
    // `onlyItemId`, só este patrimônio + a foto dele + o mapa dele.
    // [25/09/2026] NOVO -- pedido verbatim: "Em 'configurações do app', em 'Exportar backup', se a janela foi
    // acessada, então, as marcações que foram feitas nas suas opções devem permanecer até a página ser
    // recarregada. Se fechar a janela do 'Exportar backup' e ir fazer outras coisas no app, depois, voltar para
    // a janela 'Exportar backup', as mesmas marcações devem estar lá intactas." -- o estado da janela (as 4
    // seleções, categorias, "Vincular itens associados", ordenação, agrupamento e subpastas) vive em
    // SettingsView._expEstado, FORA do ciclo de vida do modal: só some ao recarregar a página (é só memória,
    // nada é gravado no banco). Aberta pelos botões "Exportar" de um mapa/patrimônio (onlyMapId/onlyItemId), a
    // pré-seleção pedida substitui as seleções guardadas (e passa a ser a nova seleção guardada); as outras
    // opções guardadas (categorias, ordenação, etc.) continuam valendo. Itens que surgiram depois da última
    // abertura (nunca vistos por esta janela) entram marcados, como no padrão de fábrica (tudo marcado).
    // [25/09/2026] NOVO -- "a(s) foto(s) em que ele aparece" (botão Exportar do patrimônio) e cascata
    // patrimônio -> foto: além da foto anexada, também as fotos de ambiente com uma marcação (orb) dele.
    const fotosAmbienteDoItem = (itemId) => ambientePhotos.filter((f) => (f.orbs || []).some((o) => o && o.itemId === itemId)).map((f) => f.id);
    const chavesAtuais = new Set([
      ...resumo.map((it) => 'p:' + it.id),
      ...itensComFotoVinculada.map((it) => 'fi:' + it.id),
      ...ambientePhotos.map((f) => 'fa:' + f.id),
      ...maps.map((m) => 'm:' + m.id),
    ]);
    let estadoExp = this._expEstado;
    if (!estadoExp) {
      estadoExp = this._expEstado = {
        sel: null, conhecidos: new Set(),
        cats: { patrimonios: true, imagens: true, mapas: true },
        vincularFlags: { patrimonios: true, imagens: true, mapas: true },
        ordem: 'criadoOriginalmenteEm', formato: 'junto', subpastas: false,
      };
    }
    let selPatrimonios, selFotosItens, selFotosAmbiente, selMapas;
    if (onlyIds) {
      /* [352ª] "Em 'Tabela' [...] deve ser possível exportar apenas aqueles patrimônios marcados com as opções de vinculação já marcadas, ou
         seja, se um patrimônio foi marcado em uma foto de ambiente, então, aquela foto já fica marcada, caso a opção para isso esteja marcada" */
      const vinc = estadoExp.vincularFlags.patrimonios !== false, its = resumo.filter((it) => onlyIds.has(it.id));
      selPatrimonios = new Set(its.map((it) => it.id));
      selFotosItens = new Set(vinc ? its.filter((it) => it.fotoAnexadaId).map((it) => it.id) : []);
      selFotosAmbiente = new Set(vinc ? its.flatMap((it) => fotosAmbienteDoItem(it.id)) : []);
      selMapas = new Set(vinc ? its.filter((it) => it.ambienteId && maps.some((m) => m.id === it.ambienteId)).map((it) => it.ambienteId) : []);
      estadoExp.sel = { selPatrimonios, selFotosItens, selFotosAmbiente, selMapas };
    } else if (onlyMapId || onlyItem || !estadoExp.sel) {
      selPatrimonios = new Set(
        onlyMapId ? resumo.filter((it) => it.ambienteId === onlyMapId).map((it) => it.id)
          : onlyItem ? [onlyItem.id]
            : resumo.map((it) => it.id));
      selFotosItens = new Set(
        onlyMapId ? itensComFotoVinculada.filter((it) => it.ambienteId === onlyMapId).map((it) => it.id)
          : onlyItem ? (onlyItem.fotoAnexadaId ? [onlyItem.id] : [])
            : itensComFotoVinculada.map((it) => it.id));
      selFotosAmbiente = new Set(
        onlyMapId ? ambientePhotos.filter((f) => f.ambienteId === onlyMapId).map((f) => f.id)
          : onlyItem ? fotosAmbienteDoItem(onlyItem.id)
            : ambientePhotos.map((f) => f.id));
      selMapas = new Set(
        onlyMapId ? maps.filter((m) => m.id === onlyMapId).map((m) => m.id)
          : onlyItem ? (onlyItem.ambienteId ? [onlyItem.ambienteId] : [])
            : maps.map((m) => m.id));
      estadoExp.sel = { selPatrimonios, selFotosItens, selFotosAmbiente, selMapas };
    } else {
      ({ selPatrimonios, selFotosItens, selFotosAmbiente, selMapas } = estadoExp.sel);
      // remove o que não existe mais; marca o que é novo (nunca visto por esta janela)
      const sincronizar = (set, prefixo, ids) => {
        const validos = new Set(ids);
        [...set].forEach((id) => { if (!validos.has(id)) set.delete(id); });
        ids.forEach((id) => { if (!estadoExp.conhecidos.has(prefixo + id)) set.add(id); });
      };
      sincronizar(selPatrimonios, 'p:', resumo.map((it) => it.id));
      sincronizar(selFotosItens, 'fi:', itensComFotoVinculada.map((it) => it.id));
      sincronizar(selFotosAmbiente, 'fa:', ambientePhotos.map((f) => f.id));
      sincronizar(selMapas, 'm:', maps.map((m) => m.id));
    }
    estadoExp.conhecidos = chavesAtuais;
    // [25/09/2026] NOVO -- pedido verbatim: "Ao exportar o backup (nas 'configurações do app'), deve ser possível
    // ordená-los assim como em 'Tabela'. Com as opções: 'Criado ↓', 'Modificado ↓', 'Última consulta ↓' e
    // 'Patrimônio A-Z'." -- MESMO critério de table.js (_sortBy): datas mais recentes primeiro; patrimônio A-Z.
    // Vale para a lista de Patrimônios, para as fotos de patrimônio (em Imagens) e para a ORDEM dos itens dentro
    // do(s) arquivo(s) exportado(s).
    const ordenarResumo = (arr) => {
      const campo = estadoExp.ordem || 'criadoOriginalmenteEm';
      return [...arr].sort((a, b) => {
        if (campo === 'patrimonio') return (a.patrimonio || '').localeCompare(b.patrimonio || '');
        const va = a[campo] || (campo === 'criadoOriginalmenteEm' ? a.criadoEm : '') || '';
        const vb = b[campo] || (campo === 'criadoOriginalmenteEm' ? b.criadoEm : '') || '';
        return vb.localeCompare(va);
      });
    };
    const onlyMapNome = onlyMapId ? Utils.escapeHtml((maps.find((m) => m.id === onlyMapId) && window.Mapping?.displayName?.(maps.find((m) => m.id === onlyMapId))) || 'este mapa') : '';
    const onlyItemLabel = onlyItem ? Utils.escapeHtml(onlyItem.patrimonio || onlyItem.descricao || '(sem número)') : '';

    const modal = document.createElement('div');
    modal.className = 'modal-backdrop';
    modal.innerHTML = `
      <div class="modal-sheet">
        <div class="handle"></div>
        <h3 style="margin-top:0">⬇️ Exportar backup${onlyMapId ? ` — ${onlyMapNome}` : (onlyItem ? ` — ${onlyItemLabel}` : '')}</h3>
        <!-- [223ª] duas abas: .json (o backup completo de sempre) e .txt (mapa em texto: TAGS e ASCII) -->
        <div class="exp-abas" role="tablist">
          <button type="button" class="exp-aba-btn active" data-aba="json" role="tab" title="Backup completo: patrimônios, imagens e mapas em .json">📦 .json</button>
          <button type="button" class="exp-aba-btn so-motor" data-aba="txt" role="tab" title="Mapa em texto: com tags (ida e volta sem perda) ou planta desenhada em caracteres (ASCII)">📄 .txt</button>
          <button type="button" class="exp-aba-btn" data-aba="zip" role="tab" title="Compactado: .zip, .7z, .tar.gz, .tar ou .gz com o backup .json e/ou os mapas em .txt">🗜️ Compactado</button>
        </div>
        <!-- [235ª] aba do COMPACTADO — "Além de .json e .txt, também, terá o compactado. Deve poder exportar/importar os arquivos compactos que mais são usados: .zip, .rar, .7z e outros." -->
        <div class="exp-aba" data-aba="zip" hidden>
          <div class="exp-txt-cat">
            <h4>🗜️ Formato</h4>
            <div class="exp-zip-fmt" style="display:flex;flex-wrap:wrap;gap:10px 16px;font-size:13px">
              <label title="Compatível com qualquer sistema (Windows abre sem programa extra)"><input type="radio" name="exp-zip-fmt" value="zip" checked> .zip</label>
              <label title="7-Zip (método Deflate, sólido) — abre no 7-Zip, WinRAR, PeaZip"><input type="radio" name="exp-zip-fmt" value="7z"> .7z</label>
              <label title="tar comprimido com gzip (Linux/macOS)"><input type="radio" name="exp-zip-fmt" value="tar.gz"> .tar.gz</label>
              <label title="tar sem compressão"><input type="radio" name="exp-zip-fmt" value="tar"> .tar</label>
              <label title="gzip de UM arquivo só (marque só um conteúdo abaixo)"><input type="radio" name="exp-zip-fmt" value="gz"> .gz</label>
              <label title="O formato RAR é proprietário: o app IMPORTA .rar com arquivos armazenados, mas não consegue criar .rar. Use .zip ou .7z." style="opacity:.55"><input type="radio" name="exp-zip-fmt" value="rar" disabled> .rar (só importar)</label>
            </div>
          </div>
          <div class="exp-txt-cat">
            <h4>📦 Arquivos dentro do compactado <span class="d">— vai junto um manifesto (catalogacao-manifesto.json) que identifica o que é cada arquivo</span></h4>
            <div style="display:flex;flex-wrap:wrap;gap:10px 16px;font-size:13px">
              <label title="Os mesmos .json da aba .json (backup reimportável)"><input type="radio" name="exp-zip-dentro" value="json" checked> .json (como na aba .json)</label>
              <label title="Os mesmos .txt da aba .txt (e as fotos em .jpg/.png)"><input type="radio" name="exp-zip-dentro" value="txt"> .txt (como na aba .txt)</label>
              <label title="Junto, cada mapa marcado em planta ASCII (.txt)"><input type="checkbox" id="exp-zip-ascii"> + mapas em planta ASCII</label>
            </div>
            <div class="exp-comum-slot" data-aba="zip"></div>
          </div>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><button type="button" class="btn sm" id="exp-zip-go" title="Gera e baixa o arquivo compactado">⬇️ Gerar compactado</button><span class="d" id="exp-zip-st" style="font-size:12px;color:var(--text-dim)"></span></div>
          <p class="d" style="font-size:11.5px; margin-top:8px">Para importar um compactado (.zip, .7z, .rar armazenado, .tar, .tar.gz, .gz, .xz), use o mesmo "⬆️ Importar backup": o app abre o compactado, diz o que é cada arquivo (backup, mapa em .json, mapa em texto ou outro conteúdo que não é mapa) e importa só o que for do app.</p>
          <div style="display:flex; gap:8px; margin-top:14px"><button class="btn secondary block" id="exp-cancel-zip" title="Fechar">Fechar</button></div>
        </div>
        <div class="exp-aba" data-aba="txt" hidden>
          <div class="exp-txt-cat">
            <h4>📦 Patrimônios, imagens e mapas em .txt <span class="d">— as mesmas categorias, listas e agrupamento da aba .json</span></h4>
            <div class="exp-comum-slot" data-aba="txt"></div>
            <label style="display:flex;gap:6px;align-items:center;font-size:12.5px;margin:8px 0" title="Além do texto com tags (ida e volta sem perda), cada mapa também em planta desenhada com caracteres"><input type="checkbox" id="exp-txt2-ascii"> Mapas também em planta ASCII</label>
            <p class="d" style="font-size:11.5px;margin:0 0 6px">Patrimônios: uma linha por patrimônio (campos separados por TAB). Imagens: a lista em .txt e cada foto no seu próprio arquivo (.jpg/.png), já que imagem não cabe em texto. Mapas: texto com tags (reimportável pelo ⬆️ Importar backup).</p>
            <button type="button" class="btn sm" id="exp-txt-go" title="Gera e baixa os .txt das categorias marcadas">⬇️ Exportar em .txt</button> <span class="d" id="exp-txt-st" style="font-size:12px;color:var(--text-dim)"></span>
          </div>
          <div class="exp-txt-cat">
            <h4>🏷️ TAGS <span class="d">— texto com tags (META/WALL/OBJ…), ida e volta sem perda</span></h4>
            <div class="exp-txt-btns">
              <button type="button" class="btn secondary sm" id="exp-txt-tags" title="Baixa o mapa atual como texto com tags (maquete_cenario.txt)">⬇️ Mapa atual em texto (tags)</button>
              <button type="button" class="btn secondary sm" id="exp-mapas-txt" title="Um .txt por mapa marcado na aba .json (lista Mapas) no formato com tags">📄 Mapas marcados (tags)</button>
              <button type="button" class="btn secondary sm" id="exp-txt-ex-tags" title="Baixa um .txt de EXEMPLO (fictício) com a explicação de cada tag em comentários">📄 Exemplo comentado (tags)</button>
            </div>
          </div>
          <div class="exp-txt-cat">
            <h4>🔤 ASCII <span class="d">— planta desenhada em caracteres (aproximada, um bloco por andar)</span></h4>
            <div class="exp-txt-btns">
              <button type="button" class="btn secondary sm" id="exp-txt-ascii" title="Baixa o mapa atual desenhado em caracteres (maquete_planta_ascii.txt)">⬇️ Mapa atual em planta ASCII</button>
              <button type="button" class="btn secondary sm" id="exp-mapas-ascii" title="Um .txt por mapa marcado na aba .json (lista Mapas) com a planta em caracteres">🔤 Mapas marcados (planta ASCII)</button>
              <button type="button" class="btn secondary sm" id="exp-txt-ex-ascii" title="Baixa um .txt de EXEMPLO (fictício) com a explicação de cada símbolo e da legenda em comentários">🔤 Exemplo comentado (planta ASCII)</button>
              <button type="button" class="btn secondary sm" id="exp-txt-corresp" title="[315ª] Janela com o texto (editável) de um lado e a planta 2D/3D do outro: o cursor no texto destaca o objeto correspondente; configura também o que fazer com arquivos sem legenda">🔍 Correspondência texto ↔ planta</button>
            </div>
          </div>
          <p class="d" style="font-size:11.5px; margin-top:8px">Para importar um .txt, use o mesmo "⬆️ Importar backup" — o formato (tags ou ASCII) é detectado sozinho.</p>
          <div style="display:flex; gap:8px; margin-top:14px"><button class="btn secondary block" id="exp-cancel-txt" title="Fechar">Fechar</button></div>
        </div>
        <div class="exp-aba" data-aba="json">
        <p style="font-size:11.5px; color:var(--text-dim)">${situacaoTxt}</p>
        ${onlyMapId ? `<p style="font-size:11.5px; color:var(--text-dim)">Pré-selecionado só o mapa "<b>${onlyMapNome}</b>" e os patrimônios/fotos dele (veio do botão "exportar apenas este mapa" em Organizar) — ajuste as listas abaixo se quiser incluir mais coisa.</p>` : ''}
        ${onlyItem ? `<p style="font-size:11.5px; color:var(--text-dim)">Pré-selecionado só o patrimônio "<b>${onlyItemLabel}</b>", a foto dele (se houver) e o mapa dele (se houver) — veio do botão "Exportar" na ficha do item — ajuste as listas abaixo se quiser incluir mais coisa.</p>` : ''}

        <!-- [352ª] "Assim como na aba '.json' tem 'O que vai nessa exportação:', nas outras abas também deve ter. [...] as 3 categorias (Patrimônios,
             Imagens e Mapas) devem estar nas outras duas abas ('.txt' e 'Compactado'). As demais opções [...] devem estar nas outras duas abas
             também." — este bloco (categorias, listas, "O que vai…" e o agrupamento) é UM só: ao trocar de aba ele vai para a aba aberta
             (as escolhas valem para as 3) -->
        <div class="exp-comum-slot" data-aba="json"><div id="exp-comum">
        <span style="display:block; font-size:12.5px; color:var(--text-dim); margin-bottom:5px; margin-top:6px">O que exportar — marque para incluir; clique no bloco para ver/escolher os itens de cada categoria</span>
        <!-- [25/09/2026] NOVO -- ordenação igual à da Tabela (ver ordenarResumo). -->
        <label style="display:flex; align-items:center; gap:8px; font-size:12.5px; color:var(--text-dim); margin-bottom:6px" title="Ordem dos patrimônios nas listas abaixo e dentro do(s) arquivo(s) exportado(s) -- as mesmas opções da Tabela">Ordenar:
          <select id="exp-ordem">
            <option value="criadoOriginalmenteEm">Criado ↓</option>
            <option value="modificadoEm">Modificado ↓</option>
            <option value="ultimaConsultaEm">Última consulta ↓</option>
            <option value="patrimonio">Patrimônio A-Z</option>
          </select>
        </label>
        <div class="exp-cats">
          <div class="exp-cat-block" data-key="patrimonios">
            <div class="exp-cat-row">
              <input type="checkbox" class="exp-cat" data-key="patrimonios" checked title="Incluir Patrimônios na exportação">
              <button type="button" class="exp-cat-btn" data-key="patrimonios" aria-expanded="false" title="Ver/escolher os patrimônios">
                <span class="exp-cat-ic" aria-hidden="true">📦${servidorAtivo ? '<span class="exp-cat-badge" title="Também enviado automaticamente ao servidor configurado">🖥️</span>' : ''}</span>
                <span class="exp-cat-txt"><b>Patrimônios</b><br><span class="d">Identificação, setor, datas — texto, sem fotos. (${total})</span></span>
                <span class="exp-cat-chevron" aria-hidden="true">▾</span>
              </button>
            </div>
            <div class="exp-cat-opts hidden" id="exp-opts-patrimonios">
              <!-- [25/09/2026] NOVO -- pedido verbatim: "Em cada uma das
                   seções 'Patrimônios', 'Imagens' e 'Mapas' deve ter uma
                   opção Vincular itens associados. Esta opção deve vir
                   habilitada por padrão." Ver exp-vincular-* nas outras 2
                   seções e a lógica de cascata logo abaixo (marcarVinculados). -->
              <label class="radio-opt" style="margin-bottom:8px"><input type="checkbox" class="exp-vincular" data-key="patrimonios" checked><span><span class="t">Vincular itens associados</span><br><span class="d">Ao marcar um patrimônio, marca também o mapa (se ele tiver posição) e a foto (se ele tiver uma) automaticamente.</span></span></label>
              <input type="text" class="exp-picker-filter" data-list="patrimonios" placeholder="Filtrar por patrimônio, descrição, tipo ou setor…" style="width:100%; margin-bottom:6px">
              <div style="display:flex; gap:8px; margin-bottom:6px">
                <button type="button" class="btn secondary sm exp-marcar-todos" data-list="patrimonios">Marcar todos</button>
                <button type="button" class="btn secondary sm exp-desmarcar-todos" data-list="patrimonios">Desmarcar todos</button>
              </div>
              <div class="exp-picker-list" id="exp-list-patrimonios" style="max-height:220px; overflow:auto; background:var(--bg-elev-2); border:1px solid var(--border); border-radius:10px; padding:6px"></div>
              <p style="font-size:11.5px; color:var(--text-dim)"><span id="exp-count-patrimonios">${selPatrimonios.size}</span> de ${resumo.length} selecionado(s)</p>
            </div>
          </div>

          <div class="exp-cat-block" data-key="imagens">
            <div class="exp-cat-row">
              <input type="checkbox" class="exp-cat" data-key="imagens" checked title="Incluir Imagens na exportação">
              <button type="button" class="exp-cat-btn" data-key="imagens" aria-expanded="false" title="Ver/escolher as fotos">
                <span class="exp-cat-ic" aria-hidden="true">🖼️</span>
                <span class="exp-cat-txt"><b>Imagens</b><br><span class="d">Fotos de patrimônio (${itensComFotoVinculada.length}) + fotos de ambiente (${ambientePhotos.length}).</span></span>
                <span class="exp-cat-chevron" aria-hidden="true">▾</span>
              </button>
            </div>
            <div class="exp-cat-opts hidden" id="exp-opts-imagens">
              <label class="radio-opt" style="margin-bottom:8px"><input type="checkbox" class="exp-vincular" data-key="imagens" checked><span><span class="t">Vincular itens associados</span><br><span class="d">Ao marcar uma foto, marca também os patrimônios marcados nela e, se ela for o objeto Câmera de um mapa, o mapa também.</span></span></label>
              <div style="display:flex; gap:8px; margin-bottom:6px">
                <button type="button" class="btn secondary sm exp-marcar-todos" data-list="imagens">Marcar todos</button>
                <button type="button" class="btn secondary sm exp-desmarcar-todos" data-list="imagens">Desmarcar todos</button>
              </div>
              <!-- [352ª] "Em 'Imagens', deve haver uma subdivisão das imagens que são de patrimônios e de ambiente, ou seja, deve haver botões 'Marcar todos' e 'Desmarcar todos' para cada subdivisão." -->
              <div class="exp-img-sub" style="display:flex; flex-direction:column; gap:4px; margin-bottom:6px; font-size:12px">
                <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap"><span style="flex:1; min-width:150px">📎 <b>Fotos de patrimônios</b> (${itensComFotoVinculada.length})</span><button type="button" class="btn secondary sm exp-marcar-sub" data-sub="item" data-v="1">Marcar todos</button><button type="button" class="btn secondary sm exp-marcar-sub" data-sub="item" data-v="0">Desmarcar todos</button></div>
                <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap"><span style="flex:1; min-width:150px">🏞️ <b>Fotos de ambiente</b> (${ambientePhotos.length})</span><button type="button" class="btn secondary sm exp-marcar-sub" data-sub="amb" data-v="1">Marcar todos</button><button type="button" class="btn secondary sm exp-marcar-sub" data-sub="amb" data-v="0">Desmarcar todos</button></div>
              </div>
              <div class="exp-picker-list" id="exp-list-imagens" style="max-height:220px; overflow:auto; background:var(--bg-elev-2); border:1px solid var(--border); border-radius:10px; padding:6px"></div>
              <p style="font-size:11.5px; color:var(--text-dim)"><span id="exp-count-imagens">${selFotosItens.size + selFotosAmbiente.size}</span> de ${itensComFotoVinculada.length + ambientePhotos.length} selecionada(s)</p>
            </div>
          </div>

          <div class="exp-cat-block" data-key="mapas">
            <div class="exp-cat-row">
              <input type="checkbox" class="exp-cat" data-key="mapas" checked title="Incluir Mapas na exportação">
              <button type="button" class="exp-cat-btn" data-key="mapas" aria-expanded="false" title="Ver/escolher os mapas/ambientes">
                <span class="exp-cat-ic" aria-hidden="true">🗺️</span>
                <span class="exp-cat-txt"><b>Mapas</b><br><span class="d">Planta baixa (paredes/objetos/pinos), incluindo imagens coladas nela. (${maps.length})</span></span>
                <span class="exp-cat-chevron" aria-hidden="true">▾</span>
              </button>
            </div>
            <!-- CORRIGIDO (01/09/2026) — pedido do usuário verbatim: "Onde
                 ficou o 'exportar' da versão de texto do mapa? Atualmente,
                 só tem o 'importar' da versão de texto." Causa raiz: o
                 contraparte de IMPORTAR ("📄 Importar mapa (.txt)") fica
                 sempre visível, ao lado de "⬆️ Importar backup", direto na
                 tela de Configurações — já este botão de EXPORTAR vivia
                 DENTRO de #exp-opts-mapas, que só aparece depois de clicar
                 no chevron "▾"/"Ver/escolher os mapas" (escondido por
                 padrão, class="hidden") — por isso passava despercebido.
                 Continua "junto do ⬇️ Exportar" (decisão já confirmada com o
                 usuário pro item GRANDE #9), só que agora FORA do bloco
                 recolhível, sempre visível assim que o modal de Exportar
                 abre — igual visibilidade do botão de importar. Continua
                 usando selMapas (que já vem com TODOS os mapas marcados
                 por padrão) — funciona igual mesmo que o usuário nunca abra
                 a lista de escolher mapas. -->
            <!-- [171ª] dois formatos novos (o antigo saiu) -->
            <div class="exp-cat-opts hidden" id="exp-opts-mapas">
              <label class="radio-opt" style="margin-bottom:8px"><input type="checkbox" class="exp-vincular" data-key="mapas" checked><span><span class="t">Vincular itens associados</span><br><span class="d">Ao marcar um mapa, marca também todas as fotos e todos os patrimônios daquele mapa.</span></span></label>
              <div style="display:flex; gap:8px; margin-bottom:6px">
                <button type="button" class="btn secondary sm exp-marcar-todos" data-list="mapas">Marcar todos</button>
                <button type="button" class="btn secondary sm exp-desmarcar-todos" data-list="mapas">Desmarcar todos</button>
              </div>
              <div class="exp-picker-list" id="exp-list-mapas" style="max-height:220px; overflow:auto; background:var(--bg-elev-2); border:1px solid var(--border); border-radius:10px; padding:6px"></div>
              <p style="font-size:11.5px; color:var(--text-dim)"><span id="exp-count-mapas">${selMapas.size}</span> de ${maps.length} selecionado(s) — também controla os botões "Mapas marcados" da aba .txt</p>
            </div>
          </div>
        </div>

        <!-- ITEM A10 (rodada 57/v311), pedido do usuário verbatim: "no
             'exportar' do app, deve aparecer uma lista do que entra na
             exportação, logo abaixo dos botões de categorias. Mapa, cada
             foto com seu grupo de patrimônios ou só os patrimônios, etc.
             Deve ser uma seção 'O que vai nessa exportação:'." Preenchida/
             atualizada por atualizarResumoExportacao() (chamada sempre que
             uma categoria ou um item de dentro dela muda de seleção — ver
             atualizarUI/atualizarContagens mais abaixo). -->
        <div id="exp-summary-wrap" style="margin-top:12px; padding:10px 12px; background:var(--bg-elev-2); border:1px solid var(--border); border-radius:10px">
          <strong style="font-size:12.5px">O que vai nessa exportação:</strong>
          <!-- [279ª] "logo após 'O que vai nessa exportação:', deve ficar o nome que ficará no arquivo. Deve ser possível alterá-lo" — e o nome
               do mapa fica no INÍCIO do nome do arquivo (preenchido sozinho; editado à mão, fica o que foi digitado) -->
          <label style="display:flex; gap:6px; align-items:center; margin:6px 0 2px; font-size:12px" title="Nome do arquivo que será baixado — pode ser alterado. Apagando tudo, volta ao nome automático (nome do mapa no início).">
            <span style="white-space:nowrap">📄 Nome do arquivo:</span>
            <input type="text" id="exp-nome-arquivo" spellcheck="false" autocomplete="off" style="flex:1; min-width:0">
            <span id="exp-nome-ext" style="color:var(--text-dim)">.json</span>
          </label>
          <div id="exp-nome-dica" style="font-size:11px; color:var(--text-dim); margin-bottom:2px"></div>
          <ul id="exp-summary-list" style="margin:6px 0 0; padding-left:18px; font-size:11.5px; color:var(--text-dim)"></ul>
        </div>

        <span style="display:block; font-size:12.5px; color:var(--text-dim); margin-bottom:5px; margin-top:14px">Como agrupar os arquivos</span>
        <label class="radio-opt"><input type="radio" name="exp-formato" value="junto" checked><span><span class="t">Tudo junto num arquivo só</span><br><span class="d">Gera um único .json: se houver mais de uma categoria marcada acima, todas entram juntas nesse mesmo arquivo; se só uma categoria estiver marcada, o arquivo único é formado só com ela. Inclui também tipos/setores salvos e configurações do app quando TODOS os patrimônios estão selecionados (backup completo).</span></span></label>

        <!-- Pedido do usuário (27/08/2026): estas duas opções + a subpasta
             abaixo ficam visualmente "presas" (borda à esquerda + recuo) pra
             deixar claro que "Salvar cada categoria numa subpasta" se aplica
             às DUAS ("Um arquivo por categoria" e "Um arquivo por item"), não
             só à primeira delas como antes. -->
        <div id="exp-formato-multi-wrap" style="border-left:2px solid var(--border); padding-left:10px; margin-top:2px">
          <label class="radio-opt" id="exp-formato-categoria-wrap"><input type="radio" name="exp-formato" value="categoria"><span><span class="t">Um arquivo por categoria</span><br><span class="d">Até 3 arquivos separados — um para Patrimônios, um para Imagens, um para Mapas (só das categorias marcadas). Só disponível com mais de uma categoria marcada acima.</span></span></label>
          <label class="radio-opt" id="exp-formato-item-wrap"><input type="radio" name="exp-formato" value="item"><span><span class="t">Um arquivo por item</span><br><span class="d">Um .json separado para cada patrimônio, cada foto e cada mapa marcados nas listas acima.</span></span></label>

          <label class="radio-opt" id="exp-subpastas-wrap" style="margin-top:6px">
            <input type="checkbox" id="exp-subpastas">
            <span><span class="t">Salvar cada categoria numa subpasta (imagens/, patrimonios/, mapas/)</span><br><span class="d">Vale para as duas opções acima ("Um arquivo por categoria" e "Um arquivo por item"). Funciona no Chrome/Edge — outros navegadores podem ignorar e salvar tudo direto na pasta Downloads.</span></span>
          </label>
        </div>
        </div></div><!-- /#exp-comum [352ª] -->

        <div style="display:flex; gap:8px; margin-top:14px">
          <button class="btn secondary block" id="exp-cancel" title="Fechar sem exportar">Cancelar</button>
          <button class="btn block" id="exp-confirm" title="Gerar e baixar o(s) arquivo(s)">⬇️ Exportar</button>
        </div>
        </div>
      </div>`;
    document.body.appendChild(modal);
    modal.addEventListener('mousedown', (e) => { if (e.target === modal) modal.remove(); });
    modal.querySelector('#exp-cancel').onclick = () => modal.remove();

    const subpastasWrap = modal.querySelector('#exp-subpastas-wrap');
    const subpastasChk = modal.querySelector('#exp-subpastas');
    const formatoCategoriaWrap = modal.querySelector('#exp-formato-categoria-wrap');
    const formatoCategoriaRadio = modal.querySelector('input[name="exp-formato"][value="categoria"]');

    // ---------- As 3 listas (patrimônios/imagens/mapas) — mesmo padrão pras
    // 3, cada uma com seu(s) Set(s) de selecionados/filtro/contagem próprios ----------
    const listas = {
      patrimonios: {
        el: modal.querySelector('#exp-list-patrimonios'), sel: selPatrimonios,
        rows: () => ordenarResumo(resumo).map((it) => ({ id: it.id, label: `${Utils.escapeHtml(it.patrimonio || '(sem número)')} — ${Utils.escapeHtml(it.descricao || it.tipo || 'sem descrição')}`, hay: `${it.patrimonio} ${it.descricao} ${it.tipo} ${it.setor}`.toLowerCase() })),
      },
      imagens: {
        el: modal.querySelector('#exp-list-imagens'), sel: null, // combina os 2 sets abaixo, um por linha (r.set)
        rows: () => [
          ...ordenarResumo(itensComFotoVinculada).map((it) => ({ id: `item:${it.id}`, realId: it.id, set: selFotosItens, label: `📎 ${Utils.escapeHtml(it.patrimonio || it.descricao || '(sem número)')} (foto vinculada)`, hay: `${it.patrimonio} ${it.descricao}`.toLowerCase(), thumb: null })),
          ...ambientePhotos.map((f) => ({ id: `amb:${f.id}`, realId: f.id, set: selFotosAmbiente, label: `🏞️ ${Utils.escapeHtml(f.nome || 'Foto de ambiente')}`, hay: `${f.nome || ''}`.toLowerCase(), thumb: f.thumbDataUrl || f.dataUrl })),
        ],
      },
      mapas: {
        el: modal.querySelector('#exp-list-mapas'), sel: selMapas,
        rows: () => maps.map((m) => ({ id: m.id, label: Utils.escapeHtml(m.nome || 'Ambiente sem nome'), hay: (m.nome || '').toLowerCase() })),
      },
    };

    const atualizarContagens = () => {
      modal.querySelector('#exp-count-patrimonios').textContent = String(selPatrimonios.size);
      modal.querySelector('#exp-count-imagens').textContent = String(selFotosItens.size + selFotosAmbiente.size);
      modal.querySelector('#exp-count-mapas').textContent = String(selMapas.size);
      atualizarResumoExportacao();
    };

    /** ITEM A10 — ver comentário grande no HTML acima (`#exp-summary-wrap`).
     *  Monta uma listinha em texto simples do que VAI SAIR desta exportação,
     *  cruzando as 3 categorias marcadas com as seleções individuais de
     *  cada uma — chamada sempre que qualquer contagem muda (categoria
     *  marcada/desmarcada, item individual marcado/desmarcado). */
    /* [279ª] nome do arquivo: o nome do(s) mapa(s) marcado(s) no início; o campo pode ser editado (fica o digitado até ser apagado) */
    /* [354ª] "Ao exportar, o nome acaba ficando com um padrão como 'Mapa_novo_criado'. Esses '_' acabam sendo inseridos. Deve ser como está no nome
       do mapa único ou com o acréscimo do texto que informa que vai mais mapas juntos" — o nome do mapa vai como está (acentos e espaços inclusive);
       só saem os caracteres que o Windows não aceita em nome de arquivo (\ / : * ? " < > |). */
    const limparNomeArq = (s) => String(s || '').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/[. ]+$/g, '').slice(0, 80);
    const limparDigitado = (s) => String(s || '').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '_').replace(/\.json$/i, '').trim().slice(0, 150);
    const dataArq = (() => { const d = new Date(), z = (n) => String(n).padStart(2, '0'); return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()) + '_' + z(d.getHours()) + '-' + z(d.getMinutes()); })();
    const nomeAutomatico = () => {
      const cats = [...modal.querySelectorAll('.exp-cat:checked')].map((c) => c.dataset.key);
      const sel = cats.includes('mapas') ? maps.filter((m) => selMapas.has(m.id)) : [];
      const pre = sel.length ? (limparNomeArq(sel[0].nome) || 'mapa') + (sel.length > 1 ? ' e mais ' + (sel.length - 1) + (sel.length - 1 === 1 ? ' mapa' : ' mapas') : '') : '';
      return (pre ? pre + '-' : '') + 'catalogacao-' + (cats.length === 1 ? { patrimonios: 'patrimonios', imagens: 'imagens', mapas: sel.length === 1 ? 'mapa' : 'mapas' }[cats[0]] : 'backup') + '-' + dataArq;
    };
    const nomeArqBase = () => { const inp = modal.querySelector('#exp-nome-arquivo'); return (inp && inp.dataset.editado === '1' && limparDigitado(inp.value)) || nomeAutomatico(); };
    const atualizarNomeArquivo = () => {
      const inp = modal.querySelector('#exp-nome-arquivo'); if (!inp) return;
      if (inp.dataset.editado !== '1' && document.activeElement !== inp) inp.value = nomeAutomatico();
      const fmt = modal.querySelector('input[name="exp-formato"]:checked')?.value || 'junto', b = nomeArqBase(), dica = modal.querySelector('#exp-nome-dica');
      const cats = [...modal.querySelectorAll('.exp-cat:checked')].map((c) => c.dataset.key);
      /* [352ª] extensão conforme a aba (.json, .txt ou o compactado) */
      const aba = modal.dataset.aba || 'json', zf = (modal.querySelector('input[name="exp-zip-fmt"]:checked') || {}).value || 'zip', dz = (modal.querySelector('input[name="exp-zip-dentro"]:checked') || {}).value || 'json';
      const ex = aba === 'txt' ? '.txt' : aba === 'zip' ? '.' + dz : '.json', ext = modal.querySelector('#exp-nome-ext'); if (ext) ext.textContent = aba === 'zip' ? (window.ArchiveCodec && ArchiveCodec.EXT ? ArchiveCodec.EXT[zf] : '.zip') : ex;
      const dentroZip = aba === 'zip' ? ' (dentro de ' + b + (window.ArchiveCodec && ArchiveCodec.EXT ? ArchiveCodec.EXT[zf] : '.zip') + ')' : '';
      if (dica) dica.textContent = (fmt === 'categoria' ? 'Um arquivo por categoria: ' + cats.map((c) => b + '-' + c + ex).join(', ')
        : fmt === 'item' ? 'Um arquivo por item: cada mapa começa com o nome dele (NomeDoMapa-catalogacao-mapa…' + ex + '); patrimônios e imagens com “catalogacao-…”.'
          : 'Arquivo: ' + b + ex) + (aba === 'txt' && cats.includes('imagens') ? ' — as fotos vão em arquivos de imagem próprios.' : '') + dentroZip;
    };
    const atualizarResumoExportacao = () => {
      const listEl = modal.querySelector('#exp-summary-list');
      if (!listEl) return;
      try { atualizarNomeArquivo(); } catch (e) { /* ignora */ }
      const cats = categoriasMarcadas ? categoriasMarcadas() : [...modal.querySelectorAll('.exp-cat:checked')].map((c) => c.dataset.key);
      const linhas = [];
      if (cats.includes('patrimonios')) {
        linhas.push(selPatrimonios.size
          ? `📦 ${selPatrimonios.size} patrimônio(s) (identificação, setor, datas — sem fotos)`
          : '📦 Patrimônios — nenhum selecionado');
      }
      if (cats.includes('imagens')) {
        const partes = [];
        if (selFotosItens.size) partes.push(`${selFotosItens.size} foto(s) de patrimônio (cada uma com o(s) patrimônio(s) vinculado(s) a ela)`);
        if (selFotosAmbiente.size) partes.push(`${selFotosAmbiente.size} foto(s) de ambiente (planta baixa) — cada uma com o grupo de patrimônios/orbs marcados nela, se houver`);
        linhas.push(partes.length ? `🖼️ ${partes.join(' + ')}` : '🖼️ Imagens — nenhuma selecionada');
      }
      if (cats.includes('mapas')) {
        linhas.push(selMapas.size
          ? `🗺️ ${selMapas.size} mapa(s) — planta baixa (paredes/objetos/portas/janelas) e os patrimônios vinculados a pontos nela`
          : '🗺️ Mapas — nenhum selecionado');
      }
      { const aba = modal.dataset.aba || 'json';   /* [352ª] o formato de cada aba */
        if (linhas.length && aba === 'txt') linhas.push('📄 Em .txt: patrimônios uma linha cada; fotos em arquivos de imagem (.jpg/.png) com a lista em .txt; mapas em texto com tags' + (modal.querySelector('#exp-txt2-ascii')?.checked ? ' + planta ASCII' : ''));
        if (linhas.length && aba === 'zip') { const zf = (modal.querySelector('input[name="exp-zip-fmt"]:checked') || {}).value || 'zip', dz = (modal.querySelector('input[name="exp-zip-dentro"]:checked') || {}).value || 'json'; linhas.push('🗜️ Tudo num ' + zf + ' com os arquivos em .' + dz + ' + o manifesto (catalogacao-manifesto.json)'); } }
      listEl.innerHTML = linhas.length
        ? linhas.map((l) => `<li>${l}</li>`).join('')
        : '<li>Nenhuma categoria marcada — nada será exportado.</li>';
    };

    // [25/09/2026] NOVO -- Parts G/H/I/J, pedido verbatim (ver os 3 checkboxes
    // "Vincular itens associados" no HTML acima, um por seção, cada um
    // habilitado por padrão e governando SÓ a cascata que a própria seção
    // dispara ao marcar um item dela — decisão de arquitetura: 3 flags
    // independentes (não uma única compartilhada) porque cada seção descreve
    // uma direção diferente de cascata (H: patrimônio->mapa/foto; I:
    // imagem->patrimônios/mapa; J: mapa->fotos/patrimônios) e isso bate
    // direto com o enunciado de cada checkbox. Mapa de fotos por id (mesma
    // coleção usada tanto pra "foto de patrimônio" quanto "foto de
    // ambiente" -- ver DB.getAllAmbientePhotos) permite achar, a partir de
    // fotoAnexadaId OU do id de uma foto de ambiente, se ela tem
    // mapaX/mapaY (ou seja, é o objeto Câmera colocado no mapa 2D -- ver
    // ambientephotos.js `temCameraAssociada`) e qual o mapa dela
    // (photo.ambienteId).
    // REGRA GERAL (as 4 partes): a cascata só MARCA, nunca desmarca nada --
    // por isso só roda dentro do `if (e.target.checked)` abaixo, nunca no
    // else (desmarcar um item nunca desmarca outro).
    const vincularFlags = estadoExp.vincularFlags;   // [25/09/2026] MUDADO -- persistente (ver estadoExp acima)
    const photoById = new Map(todasFotosRegistros.map((f) => [f.id, f]));   // [26/09/2026] MUDADO -- todas (inclui fotos de patrimônio, p/ achar mapaX da foto anexada)

    const cascadeCheck = (key, row, realId) => {
      if (key === 'patrimonios' && vincularFlags.patrimonios) {
        const it = resumo.find((x) => x.id === realId);
        if (!it) return;
        if (it.ambienteId) selMapas.add(it.ambienteId); // H: patrimônio vinculado a uma posição no mapa -> marca o mapa
        if (it.fotoAnexadaId) selFotosItens.add(it.id); // H: patrimônio vinculado a uma foto -> marca a foto (chave = id do próprio patrimônio, ver `listas.imagens`)
        fotosAmbienteDoItem(it.id).forEach((fid) => selFotosAmbiente.add(fid)); // [25/09/2026] H: fotos de ambiente em que ele está marcado (orb)
      } else if (key === 'imagens' && vincularFlags.imagens) {
        if (row?.id?.startsWith('item:')) {
          // "foto de patrimônio": realId é o id do PATRIMÔNIO dono da foto.
          const it = resumo.find((x) => x.id === realId);
          if (!it) return;
          selPatrimonios.add(it.id); // I: marcar a foto marca também o patrimônio vinculado a ela
          const foto = it.fotoAnexadaId ? photoById.get(it.fotoAnexadaId) : null;
          if (foto && typeof foto.mapaX === 'number' && foto.ambienteId) selMapas.add(foto.ambienteId); // I: foto associada a um objeto Câmera -> marca o mapa
        } else if (row?.id?.startsWith('amb:')) {
          // "foto de ambiente": realId é o id da PRÓPRIA foto.
          const foto = photoById.get(realId);
          if (!foto) return;
          (foto.orbs || []).forEach((orb) => { if (orb.itemId) selPatrimonios.add(orb.itemId); }); // I: patrimônios marcados (orbs) nela -> marca eles
          if (typeof foto.mapaX === 'number' && foto.ambienteId) selMapas.add(foto.ambienteId); // I: associada a um objeto Câmera -> marca o mapa
        }
      } else if (key === 'mapas' && vincularFlags.mapas) {
        const mapId = realId;
        resumo.forEach((it) => {
          if (it.ambienteId !== mapId) return;
          selPatrimonios.add(it.id); // J: todos os patrimônios daquele mapa
          if (it.fotoAnexadaId) selFotosItens.add(it.id); // J: ...e a foto de cada um deles
        });
        ambientePhotos.forEach((f) => { if (f.ambienteId === mapId) selFotosAmbiente.add(f.id); }); // J: todas as fotos de ambiente daquele mapa
      }
    };

    const filtros = { patrimonios: '', imagens: '', mapas: '' };
    const renderLista = (key, filtro) => {
      const L = listas[key];
      const q = (filtro || '').trim().toLowerCase();
      const rows = L.rows().filter((r) => !q || r.hay.includes(q));
      /* [352ª] imagens: as duas subdivisões (patrimônio / ambiente) com um título cada */
      const cab = (t) => `<div style="font-size:11.5px;font-weight:600;color:var(--text-dim);margin:6px 2px 2px;border-bottom:1px solid var(--border)">${t}</div>`;
      let ultGrupo = '';
      L.el.innerHTML = rows.length
        ? rows.map((r) => { let h = ''; if (key === 'imagens') { const g = String(r.id).startsWith('amb:') ? 'amb' : 'item'; if (g !== ultGrupo) { ultGrupo = g; h = cab(g === 'amb' ? '🏞️ Fotos de ambiente' : '📎 Fotos de patrimônios'); } } return h + this._pickerRowHtml(r.id, (r.set || L.sel).has(r.realId ?? r.id), r.label, r.thumb); }).join('')
        : 'Nada encontrado com esse filtro.';
      L.el.querySelectorAll('.exp-item-chk').forEach((chk) => {
        chk.onchange = (e) => {
          const row = rows.find((r) => r.id === e.target.dataset.id);
          const set = row?.set || L.sel;
          const realId = row?.realId ?? e.target.dataset.id;
          if (e.target.checked) {
            set.add(realId);
            cascadeCheck(key, row, realId); // Parts H/I/J -- só ao MARCAR, nunca ao desmarcar
            Object.keys(listas).forEach((k) => renderLista(k, filtros[k])); // reflete a cascata nas outras listas já abertas
          } else {
            set.delete(realId);
          }
          atualizarContagens();
        };
      });
    };
    Object.keys(listas).forEach((key) => renderLista(key, ''));

    modal.querySelectorAll('.exp-picker-filter').forEach((input) => {
      input.oninput = Utils.debounce((e) => { filtros[e.target.dataset.list] = e.target.value; renderLista(e.target.dataset.list, e.target.value); }, 150);
    });
    modal.querySelectorAll('.exp-vincular').forEach((chk) => {
      chk.onchange = (e) => { vincularFlags[e.target.dataset.key] = e.target.checked; };
    });
    // Pedido do usuário (27/08/2026): "Marcar visíveis" virou "Marcar todos"
    // porque tem que marcar TODOS os patrimônios cadastrados (não só as
    // linhas que aparecem depois do filtro de texto) — daí operar direto
    // sobre os dados completos de cada lista (`L.rows()`), não sobre os
    // checkboxes desenhados na tela agora, e só depois re-renderizar
    // respeitando o filtro atual (se houver). Mesma lógica pras 3 categorias
    // (Patrimônios/Imagens/Mapas), que agora têm os dois botões.
    const marcarOuDesmarcarTodos = (key, valor) => {
      const L = listas[key];
      L.rows().forEach((r) => {
        const set = r.set || L.sel;
        const realId = r.realId ?? r.id;
        if (valor) set.add(realId); else set.delete(realId);
      });
      const filtroAtual = modal.querySelector(`.exp-picker-filter[data-list="${key}"]`)?.value || '';
      renderLista(key, filtroAtual);
      atualizarContagens();
    };
    modal.querySelectorAll('.exp-marcar-sub').forEach((btn) => { btn.onclick = () => {   /* [352ª] subdivisões das Imagens */
      const pre = btn.dataset.sub === 'amb' ? 'amb:' : 'item:', valor = btn.dataset.v === '1';
      listas.imagens.rows().forEach((r) => { if (!String(r.id).startsWith(pre)) return; const realId = r.realId ?? r.id; if (valor) { r.set.add(realId); cascadeCheck('imagens', r, realId); } else r.set.delete(realId); });
      Object.keys(listas).forEach((k) => renderLista(k, filtros[k])); atualizarContagens();
    }; });
    modal.querySelectorAll('.exp-marcar-todos').forEach((btn) => {
      btn.onclick = () => marcarOuDesmarcarTodos(btn.dataset.list, true);
    });
    modal.querySelectorAll('.exp-desmarcar-todos').forEach((btn) => {
      btn.onclick = () => marcarOuDesmarcarTodos(btn.dataset.list, false);
    });

    // [171ª] exportar os mapas marcados nos dois formatos novos (TextDataBridge / ASCIIMapParser) — um arquivo por mapa.
    const _exportarTexto = async (ev, comoAscii) => {
      if (!selMapas.size) { Utils.toast('Marque ao menos um mapa na lista acima.', { type: 'warn' }); return; }
      const btn = ev.currentTarget; btn.disabled = true;
      const original = btn.textContent; btn.textContent = 'Gerando…';
      try {
        const mapas = (await Promise.all([...selMapas].map((id) => DB.getMap(id)))).filter(Boolean);
        mapas.forEach((m) => {
          const base = (m.nome || 'mapa').replace(/[^a-z0-9_-]+/gi, '_');
          const texto = comoAscii ? new ASCIIMapParser().toText(m) : new TextDataBridge().toText(m);
          TextMapas.baixar(texto, base + (comoAscii ? '_planta_ascii.txt' : '_tags.txt'));
        });
        Utils.toast(`${mapas.length} arquivo(s) .txt gerado(s) ✓`, { type: 'ok' });
      } catch (err) {
        console.error('Falha ao gerar .txt do(s) mapa(s):', err);
        Utils.toast('Erro ao gerar o(s) arquivo(s) .txt: ' + err.message, { type: 'danger' });
      } finally { btn.disabled = false; btn.textContent = original; }
    };
    modal.querySelector('#exp-mapas-txt').onclick = (ev) => _exportarTexto(ev, false);
    modal.querySelector('#exp-mapas-ascii').onclick = (ev) => _exportarTexto(ev, true);
    /* [223ª] abas .json / .txt */
    modal.querySelectorAll('.exp-aba-btn').forEach((b) => { b.onclick = () => {
      modal.querySelectorAll('.exp-aba-btn').forEach((x) => x.classList.toggle('active', x === b));
      modal.querySelectorAll('.exp-aba').forEach((d) => { d.hidden = d.dataset.aba !== b.dataset.aba; });
      /* [352ª] o bloco comum (categorias, listas, "O que vai…", agrupamento) vai para a aba aberta */
      const slot = modal.querySelector('.exp-comum-slot[data-aba="' + b.dataset.aba + '"]'), comum = modal.querySelector('#exp-comum');
      if (slot && comum && comum.parentNode !== slot) slot.appendChild(comum);
      modal.dataset.aba = b.dataset.aba; atualizarResumoExportacao();
    }; });
    modal.querySelector('#exp-txt-tags').onclick = () => this._baixarTxt('tags');
    modal.querySelector('#exp-txt-ascii').onclick = () => this._baixarTxt('ascii');
    modal.querySelector('#exp-txt-ex-tags').onclick = () => this._baixarTxt('exTags');
    modal.querySelector('#exp-txt-ex-ascii').onclick = () => this._baixarTxt('exAscii');
    modal.querySelector('#exp-txt-corresp').onclick = () => { if (window.MapaTxtCorrespondencia) { modal.remove(); MapaTxtCorrespondencia.abrir(); } };   /* [315ª] "deve ter uma janela de correspondência no estilo do exportar uma versão do app no modo detalhado" */
    modal.querySelector('#exp-cancel-txt').onclick = () => modal.remove();
    /* [235ª] compactado */
    modal.querySelector('#exp-cancel-zip').onclick = () => modal.remove();
    /* [352ª] .txt e Compactado com as mesmas categorias, listas e agrupamento da aba .json */
    const coletar352 = async (cats) => {
      const out = { patrimonios: null, imagens: null, mapas: null };
      if (cats.includes('patrimonios')) {
        const brutos = (await Promise.all(ordenarResumo(resumo).filter((it) => selPatrimonios.has(it.id)).map((it) => DB.getItem(it.id)))).filter(Boolean);
        const ic = await Avatar.loadIconState();
        out.patrimonios = brutos.map((it) => { const { avatarDataUrl, thumbDataUrl, ...resto } = it; resto.avatarSvg = it.avatarSvg || Avatar.itemIconSvg(it, ic); return resto; });
      }
      if (cats.includes('imagens')) {
        const fotosDeItens = (await Promise.all(ordenarResumo(itensComFotoVinculada).filter((it) => selFotosItens.has(it.id)).map(async (x) => { const it = (out.patrimonios || []).find((y) => y.id === x.id) || await DB.getItem(x.id); if (!it?.fotoAnexadaId) return null; const foto = await DB.getAmbientePhoto(it.fotoAnexadaId); return foto ? { itemId: it.id, patrimonio: it.patrimonio, descricao: it.descricao, nome: foto.nome, dataUrl: foto.dataUrl, thumbDataUrl: foto.thumbDataUrl } : null; }))).filter(Boolean);
        const ids = new Set(selFotosAmbiente); itensComFotoVinculada.forEach((it) => { if (selFotosItens.has(it.id) && it.fotoAnexadaId) ids.add(it.fotoAnexadaId); });
        const fotosDeAmbiente = (await Promise.all([...ids].map((id) => DB.getAmbientePhoto(id)))).filter(Boolean);
        out.imagens = { fotosDeItens, fotosDeAmbiente, soAmbiente: fotosDeAmbiente.filter((f) => selFotosAmbiente.has(f.id)) };
      }
      if (cats.includes('mapas')) { out.mapas = (await Promise.all([...selMapas].map((id) => DB.getMap(id)))).filter(Boolean); try { out.mapas = (await window.PersonagemMapa?.anexarAosMapas?.(out.mapas)) || out.mapas; } catch (e) { /* melhor esforço */ } }
      return out;
    };
    const nomeLimpo352 = (x) => String(x || 'sem-nome').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/[. ]+$/g, '').slice(0, 80) || 'sem-nome';   /* [354ª] nome como está (sem '_' inseridos) */
    const dataUrlBytes352 = (u) => { const m = /^data:([^;,]+)?(;base64)?,(.*)$/.exec(String(u || '')); if (!m) return null; const bin = m[2] ? atob(m[3]) : decodeURIComponent(m[3]), a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return { bytes: a, ext: /png/.test(m[1] || '') ? 'png' : /webp/.test(m[1] || '') ? 'webp' : 'jpg' }; };
    const txtPatrimonio352 = (it) => ['patrimonio', 'descricao', 'tipo', 'setor', 'local', 'situacao', 'observacao', 'criadoOriginalmenteEm', 'modificadoEm'].map((k) => k + ': ' + String(it[k] == null ? '' : it[k]).replace(/[\r\n\t]+/g, ' ')).join('\t');
    /** arquivos [{ nome, dados }] no formato pedido ('json' | 'txt'), com o agrupamento e as subpastas escolhidos */
    const arquivos352 = async (dentro) => {
      const cats = categoriasMarcadas(); if (!cats.length) throw new Error('Marque ao menos uma categoria (Patrimônios/Imagens/Mapas).');
      const formato = modal.querySelector('input[name="exp-formato"]:checked').value, sub = subpastasChk.checked && !subpastasChk.disabled, pasta = (c) => (sub && formato !== 'junto' ? c + '/' : '');
      const D = await coletar352(cats), em = DB.nowISO(), b = nomeArqBase(), arqs = [], J = (o) => JSON.stringify(o);
      const asciiTb = modal.dataset.aba === 'zip' ? modal.querySelector('#exp-zip-ascii')?.checked : modal.querySelector('#exp-txt2-ascii')?.checked;
      if (dentro === 'json') {
        if (formato === 'junto') { const d = { versao: 1, exportadoEm: em }; if (D.patrimonios) d.items = D.patrimonios; if (D.imagens) { d.fotosDeItens = D.imagens.fotosDeItens; d.fotosDeAmbiente = D.imagens.fotosDeAmbiente; } if (D.mapas) d.maps = D.mapas; arqs.push({ nome: b + '.json', dados: J(d) }); }
        else if (formato === 'categoria') { if (D.patrimonios) arqs.push({ nome: pasta('patrimonios') + b + '-patrimonios.json', dados: J({ versao: 1, exportadoEm: em, items: D.patrimonios }) }); if (D.imagens) arqs.push({ nome: pasta('imagens') + b + '-imagens.json', dados: J({ versao: 1, exportadoEm: em, fotosDeItens: D.imagens.fotosDeItens, fotosDeAmbiente: D.imagens.fotosDeAmbiente }) }); if (D.mapas) arqs.push({ nome: pasta('mapas') + b + '-mapas.json', dados: J({ versao: 1, exportadoEm: em, maps: D.mapas }) }); }
        else { (D.patrimonios || []).forEach((it) => arqs.push({ nome: pasta('patrimonios') + 'catalogacao-patrimonio-' + nomeLimpo352(it.patrimonio || it.id) + '.json', dados: J({ versao: 1, exportadoEm: em, items: [it] }) }));
          if (D.imagens) { D.imagens.fotosDeItens.forEach((f) => arqs.push({ nome: pasta('imagens') + 'catalogacao-imagem-item-' + nomeLimpo352(f.patrimonio || f.itemId) + '.json', dados: J({ versao: 1, exportadoEm: em, fotosDeItens: [f] }) })); D.imagens.fotosDeAmbiente.forEach((f) => arqs.push({ nome: pasta('imagens') + 'catalogacao-imagem-ambiente-' + nomeLimpo352(f.nome || f.id) + '-' + String(f.id).slice(-5) + '.json', dados: J({ versao: 1, exportadoEm: em, fotosDeAmbiente: [f] }) })); }
          (D.mapas || []).forEach((m) => arqs.push({ nome: pasta('mapas') + nomeLimpo352(m.nome || m.id) + '-catalogacao-mapa.json', dados: J({ versao: 1, exportadoEm: em, maps: [m] }) })); }
      } else {
        const tp = D.patrimonios ? '# Patrimônios — catalogacao-itens, exportado em ' + em + '\n' + D.patrimonios.map(txtPatrimonio352).join('\n') + '\n' : '';
        const fotos = D.imagens ? [...D.imagens.fotosDeItens.map((f) => ({ f, nome: 'patrimonio-' + nomeLimpo352(f.patrimonio || f.itemId), sobre: 'foto do patrimônio ' + (f.patrimonio || '') + ' — ' + (f.descricao || '') })), ...D.imagens.soAmbiente.map((f) => ({ f, nome: 'ambiente-' + nomeLimpo352(f.nome || f.id) + '-' + String(f.id).slice(-5), sobre: 'foto de ambiente "' + (f.nome || '') + '"' + ((f.orbs || []).length ? ' — patrimônios marcados: ' + f.orbs.map((o) => o.patrimonio || o.itemId).join(', ') : '') }))] : [];
        const ti = D.imagens ? '# Imagens — ' + fotos.length + ' foto(s); cada uma está no seu próprio arquivo de imagem\n' + fotos.map((x) => { const bb = dataUrlBytes352(x.f.dataUrl); x.bb = bb; return x.nome + '.' + (bb ? bb.ext : 'jpg') + '\t' + x.sobre; }).join('\n') + '\n' : '';
        const tm = (m) => new TextDataBridge().toText(m), ta = (m) => new ASCIIMapParser().toText(m);
        const fotosArqs = () => fotos.forEach((x) => { if (x.bb) arqs.push({ nome: pasta('imagens') + x.nome + '.' + x.bb.ext, dados: x.bb.bytes }); });
        if (formato === 'junto') { let t = ''; if (tp) t += tp + '\n'; if (ti) t += ti + '\n'; (D.mapas || []).forEach((m) => { t += '# ===== Mapa: ' + (m.nome || m.id) + ' (texto com tags) =====\n' + tm(m) + '\n'; if (asciiTb) t += '# ----- planta ASCII -----\n' + ta(m) + '\n'; }); arqs.push({ nome: b + '.txt', dados: t }); fotosArqs(); }
        else if (formato === 'categoria') { if (tp) arqs.push({ nome: pasta('patrimonios') + b + '-patrimonios.txt', dados: tp }); if (ti) { arqs.push({ nome: pasta('imagens') + b + '-imagens.txt', dados: ti }); fotosArqs(); } if (D.mapas) { arqs.push({ nome: pasta('mapas') + b + '-mapas.txt', dados: D.mapas.map((m) => '# ===== Mapa: ' + (m.nome || m.id) + ' =====\n' + tm(m)).join('\n') }); if (asciiTb) arqs.push({ nome: pasta('mapas') + b + '-mapas-planta-ascii.txt', dados: D.mapas.map((m) => '# ===== Mapa: ' + (m.nome || m.id) + ' =====\n' + ta(m)).join('\n') }); } }
        else { (D.patrimonios || []).forEach((it) => arqs.push({ nome: pasta('patrimonios') + 'catalogacao-patrimonio-' + nomeLimpo352(it.patrimonio || it.id) + '.txt', dados: txtPatrimonio352(it).replace(/\t/g, '\n') + '\n' })); if (ti) fotosArqs(); (D.mapas || []).forEach((m) => { arqs.push({ nome: pasta('mapas') + nomeLimpo352(m.nome || m.id) + '_tags.txt', dados: tm(m) }); if (asciiTb) arqs.push({ nome: pasta('mapas') + nomeLimpo352(m.nome || m.id) + '_planta_ascii.txt', dados: ta(m) }); }); }
      }
      if (dentro === 'json' && asciiTb && D.mapas) D.mapas.forEach((m) => arqs.push({ nome: 'texto/' + nomeLimpo352(m.nome || m.id) + '_planta_ascii.txt', dados: new ASCIIMapParser().toText(m) }));
      return { arqs, cats, formato };
    };
    modal.querySelectorAll('input[name="exp-zip-fmt"],input[name="exp-zip-dentro"],#exp-zip-ascii,#exp-txt2-ascii').forEach((el) => el.addEventListener('change', () => atualizarResumoExportacao()));
    modal.querySelector('#exp-txt-go').onclick = async (ev) => {
      const btn = ev.currentTarget, st = modal.querySelector('#exp-txt-st'); btn.disabled = true; st.textContent = 'Gerando…';
      try { const { arqs } = await arquivos352('txt'); if (!arqs.length) throw new Error('Nada marcado para exportar.');
        for (const a of arqs) { const nome = a.nome.replace(/\//g, '-'); Utils.downloadBlob(new Blob([a.dados], { type: typeof a.dados === 'string' ? 'text/plain;charset=utf-8' : 'application/octet-stream' }), nome, { notify: false }); await new Promise((r) => setTimeout(r, 150)); }
        st.textContent = '✓ ' + arqs.length + ' arquivo(s)'; Utils.toast(arqs.length + ' arquivo(s) .txt/imagem gerado(s) ✓', { type: 'ok' }); }
      catch (err) { console.error(err); st.textContent = '✗ ' + err.message; Utils.toast('Erro ao exportar em .txt: ' + err.message, { type: 'danger' }); }
      finally { btn.disabled = false; }
    };
    modal.querySelector('#exp-zip-go').onclick = async (ev) => {
      const btn = ev.currentTarget, st = modal.querySelector('#exp-zip-st'), fmt = (modal.querySelector('input[name="exp-zip-fmt"]:checked') || {}).value || 'zip', dentro = (modal.querySelector('input[name="exp-zip-dentro"]:checked') || {}).value || 'json';
      btn.disabled = true; st.textContent = 'Gerando…';
      try {
        const { arqs, cats, formato } = await arquivos352(dentro); if (!arqs.length) throw new Error('Nada marcado para exportar.');
        if (fmt !== 'gz') arqs.push({ nome: 'catalogacao-manifesto.json', dados: JSON.stringify({ app: 'catalogacao-itens', tipo: 'backup-compactado', versao: 2, criadoEm: new Date().toISOString(), categorias: cats, agrupamento: formato, dentro, arquivos: arqs.map((a) => ({ nome: a.nome })) }, null, 2) });
        if (fmt === 'gz' && arqs.length !== 1) throw new Error('.gz guarda um arquivo só — use "Tudo junto num arquivo só", ou .zip/.7z/.tar.gz');
        const blob = await ArchiveCodec.criar(fmt, arqs), nome = (fmt === 'gz' ? arqs[0].nome.split('/').pop() : nomeArqBase()) + ArchiveCodec.EXT[fmt];
        Utils.downloadBlob(blob, nome);
        st.textContent = '✓ ' + nome + ' (' + arqs.length + ' arquivo(s), ' + (blob.size / 1024).toFixed(1).replace('.', ',') + ' KB)';
      } catch (err) { console.error(err); st.textContent = '✗ ' + err.message; Utils.toast('Erro ao gerar o compactado: ' + err.message, { type: 'danger', duration: 6000 }); }
      finally { btn.disabled = false; }
    };

    // ---------- Clicar no checkbox só marca/desmarca a categoria (não
    // expande); clicar no botão largo (nome+descrição) só expande/recolhe
    // (não mexe no checkbox) — pedido do usuário: "O fato de marcar o
    // checkbox, já é escolher todos eles" (dois alvos de clique separados).
    // A lista de cada categoria já aparece direto ao expandir (pedido do
    // usuário, 27/08/2026 — ver comentário grande no topo desta função). ----------
    modal.querySelectorAll('.exp-cat-btn').forEach((btn) => {
      btn.onclick = () => {
        const key = btn.dataset.key;
        const opts = modal.querySelector(`#exp-opts-${key}`);
        const abrir = opts.classList.contains('hidden');
        opts.classList.toggle('hidden', !abrir);
        btn.setAttribute('aria-expanded', String(abrir));
        btn.classList.toggle('open', abrir);
      };
    });

    const categoriasMarcadas = () => [...modal.querySelectorAll('.exp-cat:checked')].map((c) => c.dataset.key);

    const atualizarUI = () => {
      const cats = categoriasMarcadas();
      modal.querySelectorAll('.exp-cat-block').forEach((block) => {
        block.classList.toggle('exp-cat-off', !cats.includes(block.dataset.key));
      });
      atualizarResumoExportacao(); // ITEM A10 — categoria marcada/desmarcada também muda o resumo

      // Pedido do usuário (27/08/2026): "Um arquivo por categoria" só faz
      // sentido — e só fica habilitada — quando há mais de uma categoria
      // marcada; se estava selecionada e deixou de poder ser usada, cai de
      // volta pra "junto" (igual ao que já acontecia com "Salvar cada
      // categoria numa subpasta" logo abaixo).
      const podeCategoria = cats.length > 1;
      formatoCategoriaRadio.disabled = !podeCategoria;
      formatoCategoriaWrap.style.opacity = podeCategoria ? '' : '.5';
      if (!podeCategoria && formatoCategoriaRadio.checked) {
        formatoCategoriaRadio.checked = false;
        modal.querySelector('input[name="exp-formato"][value="junto"]').checked = true;
      }

      const formato = modal.querySelector('input[name="exp-formato"]:checked').value;
      // "Salvar cada categoria numa subpasta" está atrelada tanto a "Um
      // arquivo por categoria" quanto a "Um arquivo por item" (pedido do
      // usuário, 27/08/2026) — daí o agrupamento visual dos três acima.
      const podeSubpastas = cats.length > 1 && (formato === 'categoria' || formato === 'item');
      subpastasChk.disabled = !podeSubpastas;
      subpastasWrap.style.opacity = podeSubpastas ? '' : '.5';
      if (!podeSubpastas) subpastasChk.checked = false;
    };
    // [25/09/2026] NOVO -- restaura as opções guardadas em estadoExp (ver comentário grande no topo desta
    // função) e passa a guardar cada mudança nelas, para sobreviverem a fechar/reabrir esta janela.
    modal.querySelectorAll('.exp-cat').forEach((chk) => { chk.checked = estadoExp.cats[chk.dataset.key] !== false; });
    modal.querySelectorAll('.exp-vincular').forEach((chk) => { chk.checked = vincularFlags[chk.dataset.key] !== false; });
    { const r = modal.querySelector(`input[name="exp-formato"][value="${estadoExp.formato}"]`); if (r) r.checked = true; }
    subpastasChk.checked = !!estadoExp.subpastas;
    const ordemSel = modal.querySelector('#exp-ordem');
    ordemSel.value = estadoExp.ordem || 'criadoOriginalmenteEm';
    ordemSel.onchange = () => {
      estadoExp.ordem = ordemSel.value;
      Object.keys(listas).forEach((k) => renderLista(k, filtros[k]));
    };
    const guardarOpcoes = () => {
      modal.querySelectorAll('.exp-cat').forEach((chk) => { estadoExp.cats[chk.dataset.key] = chk.checked; });
      estadoExp.formato = modal.querySelector('input[name="exp-formato"]:checked')?.value || 'junto';
      estadoExp.subpastas = subpastasChk.checked;
    };
    modal.querySelectorAll('.exp-cat').forEach((chk) => { chk.onchange = () => { atualizarUI(); guardarOpcoes(); }; });
    modal.querySelectorAll('input[name="exp-formato"]').forEach((r) => { r.onchange = () => { atualizarUI(); guardarOpcoes(); }; });
    subpastasChk.addEventListener('change', guardarOpcoes);
    atualizarUI();
    Object.keys(listas).forEach((k) => renderLista(k, filtros[k]));
    atualizarContagens();
    /* [279ª] campo do nome do arquivo */
    { const inp = modal.querySelector('#exp-nome-arquivo');
      if (inp) { inp.addEventListener('input', () => { inp.dataset.editado = inp.value.trim() ? '1' : ''; atualizarNomeArquivo(); });
        inp.addEventListener('blur', () => { if (!inp.value.trim()) { inp.dataset.editado = ''; atualizarNomeArquivo(); } });
        modal.querySelectorAll('input[name="exp-formato"], .exp-cat').forEach((r) => r.addEventListener('change', atualizarNomeArquivo)); atualizarNomeArquivo(); } }

    modal.querySelector('#exp-confirm').onclick = async (ev) => {
      const btn = ev.currentTarget;
      const cats = categoriasMarcadas();
      if (!cats.length) { Utils.toast('Marque ao menos uma categoria (Patrimônios/Imagens/Mapas).', { type: 'warn' }); return; }
      const formato = modal.querySelector('input[name="exp-formato"]:checked').value;
      const subpastas = subpastasChk.checked && !subpastasChk.disabled;

      // Pedido do usuário (28/08/2026): "se houver 0 patrimônios
      // catalogados, mesmo que a categoria patrimônios esteja marcada, não
      // deve ser exibida a mensagem '...ou desmarque a categoria
      // patrimônios', impedindo o download. Para exportar, só haverá um
      // bloqueio que é quando tiver 0 patrimônios E 0 fotos E 0 mapas." —
      // antes, cada categoria MARCADA com a lista vazia bloqueava sozinha
      // (3 checks separados) — bastava não ter NENHUM patrimônio cadastrado
      // (lista sempre vazia nesse caso) pra travar a exportação de
      // fotos/mapas mesmo com as duas outras categorias cheias. Agora só
      // bloqueia quando as TRÊS estão vazias ao mesmo tempo — do contrário,
      // uma categoria marcada mas sem nada pra exportar (0 selecionados ou
      // 0 cadastrados) simplesmente sai de fora do arquivo, sem travar as
      // outras.
      if (selPatrimonios.size === 0 && (selFotosItens.size + selFotosAmbiente.size) === 0 && selMapas.size === 0) {
        Utils.toast('Não há patrimônios, fotos nem mapas para exportar.', { type: 'warn' });
        return;
      }

      // ---------- Manipulador de dependências entre categorias (ver
      // js/exportdeps.js): patrimônio(s) selecionado(s) com uma foto
      // vinculada, sem a categoria Imagens marcada — pergunta antes de
      // seguir (pedido do usuário, 27/08/2026). ----------
      if (cats.includes('patrimonios')) {
        const itensSelecionados = resumo.filter((it) => selPatrimonios.has(it.id));
        const podeSeguir = await ExportDeps.checkPatrimonioSemFoto({
          itensParaExportar: itensSelecionados,
          imagensIncluida: cats.includes('imagens'),
        });
        if (!podeSeguir) return;
      }

      btn.disabled = true;
      const textoOriginal = btn.textContent;
      btn.textContent = 'Exportando…';
      try {
        const exportadoEm = DB.nowISO();
        const stamp = new Date().toISOString().replace(/[:.]/g, '-');
        const pasta = (cat) => (subpastas ? `${cat}/` : '');
        let totalGerado = 0;

        // ---------- Monta os dados de cada categoria marcada (só os itens
        // selecionados nas listas acima) ----------
        let patrimonios = null;
        if (cats.includes('patrimonios')) {
          // [25/09/2026] MUDADO -- na ordem escolhida em 'Ordenar' (ver ordenarResumo).
          const brutos = (await Promise.all(ordenarResumo(resumo).filter((it) => selPatrimonios.has(it.id)).map((it) => DB.getItem(it.id)))).filter(Boolean);
          // Pedido do usuário (27/08/2026): "ainda está com imagens [...]
          // idênticas entre 'avatarDataUrl' e 'thumbDataUrl'. [...] devem
          // ser eliminados. Deve haver apenas uma imagem representativa em
          // SVG no arquivo exportado." — `avatarDataUrl` (campo legado, só
          // presente em itens bem antigos) sai do arquivo; no lugar, TODO
          // patrimônio exportado leva um `avatarSvg` único (a mesma imagem
          // que a Tabela/Cartões já mostram — ver Avatar.itemIconSvg, que
          // aqui também respeita um `avatarSvg` já existente, de um item que
          // já tinha sido importado antes). Ao importar de volta (ver db.js
          // addItem), esse campo é preservado — "quando for importado,
          // então sim, o SVG é renderizado para produzir a imagem".
          const iconStateExport = await Avatar.loadIconState();
          const itensCompletos = brutos.map((it) => {
            const { avatarDataUrl, thumbDataUrl, ...resto } = it;
            resto.avatarSvg = it.avatarSvg || Avatar.itemIconSvg(it, iconStateExport);
            return resto;
          });
          patrimonios = { itensCompletos };
        }
        let imagens = null;
        if (cats.includes('imagens')) {
          const fotosDeItens = (await Promise.all(
            ordenarResumo(itensComFotoVinculada).filter((it) => selFotosItens.has(it.id)).map((x) => x.id).map(async (itemId) => {   // [25/09/2026] MUDADO -- na ordem de 'Ordenar'
              const it = (patrimonios?.itensCompletos || []).find((x) => x.id === itemId) || await DB.getItem(itemId);
              if (!it?.fotoAnexadaId) return null;
              const foto = await DB.getAmbientePhoto(it.fotoAnexadaId);
              if (!foto) return null;
              return { itemId: it.id, patrimonio: it.patrimonio, descricao: it.descricao, nome: foto.nome, dataUrl: foto.dataUrl, thumbDataUrl: foto.thumbDataUrl };
            }),
          )).filter(Boolean);
          // [26/09/2026] MUDADO -- além das fotos de ambiente marcadas, leva o REGISTRO de cada foto de patrimônio
          // marcada (tipo 'patrimonio'), pois é por fotosDeAmbiente que o importador recria a foto e mantém o
          // vínculo item.fotoAnexadaId (fotosDeItens é só uma cópia legível). Sem ids repetidos.
          const idsRegistrosFotos = new Set(selFotosAmbiente);
          itensComFotoVinculada.forEach((it) => { if (selFotosItens.has(it.id) && it.fotoAnexadaId) idsRegistrosFotos.add(it.fotoAnexadaId); });
          const fotosDeAmbiente = (await Promise.all([...idsRegistrosFotos].map((id) => DB.getAmbientePhoto(id)))).filter(Boolean);
          imagens = { fotosDeItens, fotosDeAmbiente };
        }
        let mapasExport = null;
        if (cats.includes('mapas')) mapasExport = (await Promise.all([...selMapas].map((id) => DB.getMap(id)))).filter(Boolean);
        // [26/09/2026] NOVO -- pedido verbatim: "Ao exportar o mapa, a informações do personagem devem ser guardadas junto com o mapa (posição, apontamento de câmera)." -- ver js/personagem-mapa.js.
        if (mapasExport) { try { mapasExport = (await window.PersonagemMapa?.anexarAosMapas?.(mapasExport)) || mapasExport; } catch (e) { /* melhor esforço */ } }

        if (formato === 'junto') {
          let dump = { versao: 1, exportadoEm };
          if (cats.includes('patrimonios')) dump.items = patrimonios.itensCompletos;
          if (cats.includes('imagens')) { dump.fotosDeItens = imagens.fotosDeItens; dump.fotosDeAmbiente = imagens.fotosDeAmbiente; }
          if (cats.includes('mapas')) dump.maps = mapasExport;
          // Backup completo de verdade (tipos/setores/configurações) só faz
          // sentido levando TODOS os patrimônios cadastrados — senão o
          // arquivo mistura um recorte com configurações do app inteiro.
          if (cats.includes('patrimonios') && selPatrimonios.size === resumo.length) {
            const [types, sectors, settingsAll] = await Promise.all([DB.getAllTypes(), DB.getAllSectors(), DB.getAllSettings()]);
            dump = { ...dump, types, sectors, settings: settingsAll };
            if (!dump.maps) { dump.maps = await DB.getAllMaps(); try { dump.maps = (await window.PersonagemMapa?.anexarAosMapas?.(dump.maps)) || dump.maps; } catch (e) { /* melhor esforço */ } }   // [26/09/2026] personagem junto
          }
          Utils.downloadJSON(dump, `${nomeArqBase()}.json`);   // [279ª] nome do campo (nome do mapa no início)
          totalGerado++;
        } else if (formato === 'categoria') {
          if (cats.includes('patrimonios')) { Utils.downloadJSON({ versao: 1, exportadoEm, items: patrimonios.itensCompletos }, `${pasta('patrimonios')}${nomeArqBase()}-patrimonios.json`, { notify: false }); totalGerado++; await new Promise((r) => setTimeout(r, 150)); }
          if (cats.includes('imagens')) { Utils.downloadJSON({ versao: 1, exportadoEm, fotosDeItens: imagens.fotosDeItens, fotosDeAmbiente: imagens.fotosDeAmbiente }, `${pasta('imagens')}${nomeArqBase()}-imagens.json`, { notify: false }); totalGerado++; await new Promise((r) => setTimeout(r, 150)); }
          if (cats.includes('mapas')) { Utils.downloadJSON({ versao: 1, exportadoEm, maps: mapasExport }, `${pasta('mapas')}${nomeArqBase()}-mapas.json`, { notify: false }); totalGerado++; }
        } else if (formato === 'item') {
          // Pedido do usuário (27/08/2026): "Um arquivo por item" — um .json
          // separado pra CADA registro (cada patrimônio, cada foto, cada
          // mapa) das categorias marcadas acima, não só um arquivo por
          // categoria inteira. Nome do arquivo sanitizado pra não quebrar em
          // nenhum sistema de arquivos.
          const nomeArquivo = (s) => String(s || 'sem-nome').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9-_]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 60) || 'sem-nome';
          if (cats.includes('patrimonios')) {
            for (const it of patrimonios.itensCompletos) {
              Utils.downloadJSON({ versao: 1, exportadoEm, items: [it] }, `${pasta('patrimonios')}catalogacao-patrimonio-${nomeArquivo(it.patrimonio || it.id)}-${stamp}.json`, { notify: false });
              totalGerado++;
              await new Promise((r) => setTimeout(r, 150));
            }
          }
          if (cats.includes('imagens')) {
            for (const foto of imagens.fotosDeItens) {
              Utils.downloadJSON({ versao: 1, exportadoEm, fotosDeItens: [foto] }, `${pasta('imagens')}catalogacao-imagem-item-${nomeArquivo(foto.patrimonio || foto.itemId)}-${stamp}.json`, { notify: false });
              totalGerado++;
              await new Promise((r) => setTimeout(r, 150));
            }
            for (const foto of imagens.fotosDeAmbiente) {
              Utils.downloadJSON({ versao: 1, exportadoEm, fotosDeAmbiente: [foto] }, `${pasta('imagens')}catalogacao-imagem-ambiente-${nomeArquivo(foto.nome || foto.id)}-${stamp}.json`, { notify: false });
              totalGerado++;
              await new Promise((r) => setTimeout(r, 150));
            }
          }
          if (cats.includes('mapas')) {
            for (const mapa of mapasExport) {
              Utils.downloadJSON({ versao: 1, exportadoEm, maps: [mapa] }, `${pasta('mapas')}${nomeArquivo(mapa.nome || mapa.id)}-catalogacao-mapa-${stamp}.json`, { notify: false });
              totalGerado++;
              await new Promise((r) => setTimeout(r, 150));
            }
          }
        }

        Utils.toast(`${totalGerado} arquivo(s) exportado(s) ✓`, { type: 'ok' });
        EventLog.log(`Backup exportado: categorias [${cats.join(', ')}], agrupamento "${formato}", ${totalGerado} arquivo(s).`, { tipo: 'ok' });
        modal.remove();
      } catch (err) {
        console.error('Falha ao exportar backup:', err);
        Utils.toast('Não foi possível exportar: ' + (err?.message || err), { type: 'danger', duration: 5000 });
        EventLog.log(`Falha ao exportar backup: ${err?.message || err}`, { tipo: 'erro' });
        btn.disabled = false;
        btn.textContent = textoOriginal;
      }
    };
  },


  /**
   * Mostra o log de eventos (ver eventlog.js) — tudo que o app registrou como
   * relevante neste aparelho, mais recente primeiro.
   */
  showEventLog() {
    /* [312ª] log no IndexedDB, sem limite: a janela carrega em páginas (300 por vez, do mais novo para o mais antigo, "Carregar mais"),
       filtra por texto e por tipo direto no banco, e baixa tudo em .TXT ou .JSON. */
    const cores = { ok: 'var(--ok, #3ecf8e)', aviso: 'var(--warn, #e8b339)', erro: 'var(--danger, #ef5a5a)', info: 'var(--text-dim)' };
    const icones = { ok: '✓', aviso: '⚠️', erro: '✗', info: '·' };
    const modal = document.createElement('div');
    modal.className = 'modal-backdrop';
    modal.innerHTML = `
      <div class="modal-sheet">
        <div class="handle"></div>
        <h3 style="margin-top:0">🧾 Log de eventos (<span id="ev-total">…</span>)</h3>
        <p style="font-size:11.5px; color:var(--text-dim)">Mais recente primeiro. Guardado só neste aparelho (${EventLog.modo === 'ls' ? 'localStorage — este navegador não deu acesso ao IndexedDB' : 'IndexedDB, sem limite'}).</p>
        <div style="display:flex; gap:6px; margin-bottom:8px; flex-wrap:wrap">
          <input type="text" id="ev-filter" placeholder="Filtrar por texto…" style="flex:1; min-width:160px">
          <select id="ev-tipo" title="Filtrar por tipo"><option value="">Todos os tipos</option><option value="erro">✗ Erros</option><option value="aviso">⚠️ Avisos</option><option value="ok">✓ OK</option><option value="info">· Info</option></select>
        </div>
        <div id="ev-list" style="max-height:50vh; overflow:auto; background:var(--bg-elev-2); border:1px solid var(--border); border-radius:10px; padding:10px; font-size:12px; line-height:1.7; font-family:monospace"></div>
        <div style="display:flex; gap:8px; margin-top:10px; flex-wrap:wrap">
          <button class="btn secondary" id="ev-mais" title="Carrega os 300 registros anteriores" style="display:none">⬇️ Carregar mais</button>
          <button class="btn secondary" id="ev-download" title="Baixar o log de eventos inteiro como .txt">📄 Baixar .TXT</button>
          <button class="btn secondary" id="ev-download-json" title="Baixar o log de eventos inteiro como .json">🧾 Baixar .JSON</button>
          <button class="btn" id="ev-close" title="Fechar esta janela" style="margin-left:auto">Fechar</button>
        </div>
      </div>`;
    document.body.appendChild(modal);
    modal.addEventListener('mousedown', (e) => { if (e.target === modal) modal.remove(); });
    modal.querySelector('#ev-close').onclick = () => modal.remove();
    const box = modal.querySelector('#ev-list'), mais = modal.querySelector('#ev-mais');
    let proximo = null, geracao = 0, mostrados = 0;
    const linha = (ev) => `<div style="padding:3px 0; border-bottom:1px solid var(--border)">
            <span style="color:var(--text-dim)">${ev.id != null ? '#' + ev.id + ' ' : ''}${Utils.escapeHtml(Utils.formatDateTime(ev.ts))}</span>
            <span style="color:${cores[ev.tipo] || cores.info}"> ${icones[ev.tipo] || icones.info} </span>
            ${Utils.escapeHtml(ev.mensagem)}
          </div>`;
    const carregar = async (doZero) => {
      const g = doZero ? ++geracao : geracao, q = modal.querySelector('#ev-filter').value.trim().toLowerCase(), tp = modal.querySelector('#ev-tipo').value;
      if (doZero) { proximo = null; mostrados = 0; box.innerHTML = 'Carregando…'; }
      const filtro = (q || tp) ? (ev) => (!tp || ev.tipo === tp) && (!q || String(ev.mensagem).toLowerCase().includes(q)) : null;
      const r = await EventLog.pagina({ antesDe: proximo, limite: 300, filtro });
      if (g !== geracao || !modal.isConnected) return;
      if (doZero) box.innerHTML = '';
      box.insertAdjacentHTML('beforeend', r.itens.map(linha).join(''));
      mostrados += r.itens.length; proximo = r.proximo; mais.style.display = proximo != null ? '' : 'none';
      if (!mostrados) box.innerHTML = (q || tp) ? 'Nada encontrado com esse filtro.' : 'Nenhum evento registrado ainda.';
    };
    EventLog.contar().then((n) => { const t = modal.querySelector('#ev-total'); if (t) t.textContent = String(n); });
    carregar(true);
    let tF = 0; modal.querySelector('#ev-filter').oninput = () => { clearTimeout(tF); tF = setTimeout(() => carregar(true), 200); };
    modal.querySelector('#ev-tipo').onchange = () => carregar(true);
    mais.onclick = () => carregar(false);
    const carimbo = () => new Date().toISOString().replace(/[:.]/g, '-');
    modal.querySelector('#ev-download').onclick = async () => {
      const txt = await EventLog.exportar('txt');
      Utils.downloadBlob(new Blob([txt], { type: 'text/plain;charset=utf-8' }), `log-eventos-${carimbo()}.txt`);
    };
    modal.querySelector('#ev-download-json').onclick = async () => {
      const dados = await EventLog.exportar('json');
      Utils.downloadBlob(new Blob([JSON.stringify(dados, null, 1)], { type: 'application/json' }), `log-eventos-${carimbo()}.json`);
    };
  },

  /**
   * Texto de instruções para UM cenário específico. Se "cenario" for omitido
   * ou desconhecido, devolve o guia completo com todos os cenários juntos
   * (usado no LEIA-ME.txt baixável, que precisa fazer sentido sozinho, fora
   * do app).
   */
  _serverInstructions(cenario) {
    if (cenario && this._cenarioTexto(cenario)) return this._cenarioTexto(cenario);
    const intro =
`O app funciona todo no navegador, sem precisar de nenhum servidor. Esse
servidor local é OPCIONAL, necessário só se você quiser: (a) que o envio por
email seja automático, (b) que cada item seja salvo automaticamente em
arquivo, e/ou (c) que vários aparelhos cataloguem ao mesmo tempo e vejam o
mesmo catálogo (veja "🔗 Sincronização entre aparelhos" mais abaixo).

A relação é simples: este aparelho é um PC ou um celular, e vai ter servidor
("com servidor") ou não ("sem servidor") — escolha em "Este aparelho é PC ou
celular?" no app, que a explicação certa aparece ali. Resumo dos quatro:`;
    const partes = ['pc-sem-servidor', 'pc-com-servidor', 'celular-sem-servidor', 'celular-com-servidor'].map((c) => this._cenarioTexto(c));
    const rodape =
`Formas de montar o servidor (quando "com servidor" está escolhido): PHP
embutido (comando "php -S", sem instalar mais nada além do PHP), XAMPP
(pacote com painel gráfico, só PC) ou Node.js — veja as três abas na seção
"🖥️ Servidor local" do app, cada uma com o passo a passo e os arquivos
prontos para baixar.

Observação: o config.php (aba PHP/XAMPP) é OPCIONAL — sem ele, salvamento
automático e sincronização funcionam normalmente; só o envio automático de
email fica desativado até você criar o config.php (renomeie
config.php.example). A versão Node.js (aba Node.js) ainda não envia email
automaticamente — use a versão PHP se precisar dessa função agora.`;
    return [intro, ...partes, rodape].join('\n\n');
  },

  _cenarioTexto(cenario) {
    const textos = {
      'pc-sem-servidor':
`CENÁRIO: PC, sem servidor
Uso típico: só um PC catalogando, sem configurar nada de servidor. Os itens
ficam guardados no navegador (IndexedDB) deste PC.

1. Use a câmera do PC (webcam) normalmente na tela Capturar — funciona sem
   nenhuma configuração extra.
2. De vez em quando (ou ao terminar), toque em "⬇️ Baixar tudo que já foi
   catalogado" acima para gerar um arquivo com o catálogo completo — guarde
   como backup, ou para levar a outro PC/celular.
3. Para juntar com o que foi catalogado em OUTROS aparelhos (cada um também
   sem servidor, cada um gerando seu próprio arquivo), use "🔗 Unificar fontes
   diferentes" (em "🗂️ Conferência de patrimônio", mais acima) — junta os
   arquivos de todos numa lista só, sem duplicar nem perder nada.`,

      'celular-sem-servidor':
`CENÁRIO: Celular, sem servidor
Uso típico: catalogar em campo só com o celular, sem instalar nada (sem
Termux, sem servidor nenhum). Os itens ficam guardados no navegador
(IndexedDB) deste celular.

1. Use a câmera do celular normalmente na tela Capturar.
2. De vez em quando (ou ao terminar), toque em "⬇️ Baixar tudo que já foi
   catalogado" acima — o arquivo vai para a pasta de Downloads do celular.
   Guarde/transfira esse arquivo (cabo, Bluetooth, WhatsApp, e-mail etc.) para
   juntar com outros depois.
3. Para juntar com o que foi catalogado em OUTROS aparelhos, use "🔗 Unificar
   fontes diferentes" (mais acima) em qualquer um deles.
4. Se preferir que os itens capturados no celular apareçam DIRETO no PC, sem
   precisar baixar/transferir arquivo nenhum, monte um servidor local (veja
   "🖥️ Servidor local" e "🔗 Sincronização entre aparelhos" logo abaixo) —
   os dois aparelhos passam a enxergar o mesmo catálogo pela rede Wi-Fi.`,

      'pc-com-servidor':
`CENÁRIO: PC, com servidor
Uso típico: catalogar usando a webcam do computador, com o servidor rodando
ali mesmo (nenhuma rede envolvida) — ou usando este PC como o servidor que
OUTROS aparelhos (celulares, outros PCs) também vão usar pela rede Wi-Fi.

1. Escolha uma das três formas de montar o servidor nas abas logo abaixo
   (🐘 PHP, 🧩 XAMPP ou 🟢 Node.js) e siga o passo a passo dela.
2. Nesta tela, em "URL do servidor" (acima), use o endereço indicado na aba
   escolhida — normalmente http://localhost/... ou http://localhost:8000/...
3. Abra o app (index.html) neste mesmo PC normalmente — o servidor só é
   usado para salvar em arquivo/enviar email/sincronizar, não para servir a
   página em si.
4. Use a câmera do PC (webcam) normalmente na tela Capturar.

QUER QUE OUTRO APARELHO (ex.: um celular) TAMBÉM USE ESTE SERVIDOR? Ele
precisa estar na MESMA REDE WI-FI deste PC (o servidor é local, não está na
internet — dados móveis/4G/5G não alcançam). Descubra o IP deste PC na rede
(Prompt de Comando → "ipconfig" → "Endereço IPv4", ex.: 192.168.0.10) e, no
OUTRO aparelho, em "URL do servidor", use esse IP no lugar de "localhost"
(ex.: http://192.168.0.10:8000/receive.php).

ATENÇÃO — a câmera do OUTRO aparelho pode ser bloqueada por segurança:
navegadores só liberam a câmera em "contexto seguro" (HTTPS ou "localhost").
Acessar pelo IP (http://192.168.0.10/...) NÃO conta como seguro, então o
Chrome de um celular acessando por aí pode recusar a câmera. Duas soluções:
  a) (Recomendado) Gere um certificado HTTPS local com mkcert
     (https://github.com/FiloSottile/mkcert) para o IP/nome deste PC e
     configure o servidor (Apache do XAMPP, ou o próprio PHP/Node.js) para
     usá-lo, acessando por https://192.168.0.10/....
  b) (Mais rápido, só para testes) No OUTRO aparelho, abra
     chrome://flags/#unsafely-treat-insecure-origin-as-secure , adicione
     http://192.168.0.10 (com a porta, se houver) na lista, ative a flag e
     reinicie o Chrome — ele passa a tratar esse endereço como seguro só
     naquele aparelho.

Alternativa avançada (fora da mesma Wi-Fi, dados móveis): exigiria configurar
redirecionamento de porta no roteador (expõe este PC à internet — não
recomendado) ou uma VPN pessoal tipo Tailscale/ZeroTier ligando os dois
aparelhos numa rede virtual. Foge do escopo simples deste app — para o uso
comum, mantenha os dois aparelhos na mesma Wi-Fi.`,

      'celular-com-servidor':
`CENÁRIO: Celular, com servidor
Duas formas de ter "servidor" com o celular:

(a) INSTALAR O SERVIDOR NO PRÓPRIO CELULAR (Android, via Termux) — útil para
    catalogar em campo, sem PC por perto, salvando automaticamente em
    arquivo no próprio aparelho. Veja a aba 🐘 PHP ou 🟢 Node.js logo abaixo
    — cada uma explica também a versão para Termux/Android, além da versão
    PC. Depois de rodar o servidor no celular (ex.: "php -S localhost:8000"
    ou "node receive.js" dentro do Termux), em "URL do servidor" (acima),
    use: http://localhost:8000/receive.php — como o navegador está acessando
    "localhost" nele mesmo, a câmera funciona sem exigir HTTPS. (iPhone/iOS
    não tem um equivalente direto ao Termux para isso — use a opção (b)
    abaixo.)

(b) USAR O SERVIDOR DE OUTRO APARELHO NA REDE (normalmente um PC) — mais
    simples na prática: o PC monta o servidor (veja o cenário "PC, com
    servidor" e as abas 🐘 PHP / 🧩 XAMPP / 🟢 Node.js) e este celular só
    aponta pra ele. Os dois aparelhos precisam estar na MESMA REDE WI-FI
    (dados móveis não alcançam um servidor local). Em "URL do servidor"
    (acima), use o IP do outro aparelho, ex.: http://192.168.0.10:8000/
    receive.php — veja as notas sobre câmera/HTTPS no cenário "PC, com
    servidor".

Os arquivos salvos (no caso (a)) ficam dentro da pasta que você criou no
celular (ex.: /sdcard/catalogo/catalogo-unico.json) — copie para o PC depois
(cabo USB ou enviando o arquivo) quando quiser consolidar.`,
    };
    return textos[cenario] || '';
  },

  /** Pequeno ícone de terminal (SVG genérico, mesmo estilo/traço dos ícones
   *  de storagestatus.js) — só para ilustrar as abas de "como montar o
   *  servidor" (pedido do usuário: "pequenos desenhos ilustrativos se for
   *  cabível"), nada além de decoração leve. */
  _svgTerminal() {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg">
      <rect x="2.5" y="4.5" width="19" height="15" rx="2"/>
      <path d="M6.5 9.5l3.5 3-3.5 3M12.5 15.5h5"/>
    </svg>`;
  },

  /**
   * Liga as três abas "Como montar o servidor" (🐘 PHP / 🧩 XAMPP / 🟢
   * Node.js) dentro da seção "🖥️ Servidor local" — igual a abas de
   * navegador (pedido do usuário: "seleciona a aba e o conteúdo preenche a
   * área dessa seção nas configurações, em vez de toda a tela"): clicar
   * troca só o `#st-servertab-content` desta seção, sem remontar a tela de
   * Configurações inteira. Guias simples e passo a passo, com os comandos
   * de terminal destacados (`.st-cmd`, ver css/style.css) e um botão de
   * download específico de cada forma (os arquivos .php servem tanto para a
   * aba PHP quanto para a aba XAMPP — é o mesmo servidor por baixo, só muda
   * COMO ele é ligado).
   */
  /** [322ª] Configurações › 🖥️ Servidor e rede: o estado em uma olhada. Pedido verbatim: "Ao rodar por um servidor, todas as coisas
   *  devem estar preparadas, simples e intuitivas para que funcionem. Por exemplo, um link ou explicação rápida como 'para acessar o
   *  servidor use este link na sua rede local'. Neste caso é para se conectar vários dispositivos ao servidor para enviar informações
   *  para ele em um pc [...] Ações padrão devem ser executadas para não sobrecarregar o servidor nem entupir de arquivos duplicados."
   *  Três situações: (1) aberto pelo servidor do app (receive.php/receive.js respondeu) → links da rede local com 📋 copiar, pasta de
   *  dados, "guardar mapas e fotos na pasta" (ligado), enviar agora / restaurar da pasta e o que o app faz sozinho; (2) aberto por
   *  http mas sem o servidor do app; (3) aberto pelo arquivo (file:///) → como ligar o servidor em 1 passo (iniciar-servidor.bat). */
  _desenharServidor322(container) {
    const box = container && container.querySelector('#st-srv322'); if (!box) return;
    if (!document.getElementById('st-srv322-css')) {
      const st = document.createElement('style'); st.id = 'st-srv322-css';
      st.textContent = `.st-srv322{border:1px solid var(--border);border-radius:10px;padding:10px 12px;background:var(--bg-elev);font-size:12.5px;line-height:1.55}
.st-srv322.ok{border-color:rgba(124,227,154,.55)}.st-srv322 .t{font-weight:600;font-size:13.5px;margin-bottom:4px}
.st-srv322 .lk{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:4px 0}.st-srv322 .lk code{font-size:13px;padding:3px 8px;border-radius:6px;background:rgba(79,140,255,.14);border:1px solid rgba(79,140,255,.4);user-select:all}
.st-srv322 .d{color:var(--text-dim);font-size:11.5px}.st-srv322 .linha{margin-top:8px;padding-top:8px;border-top:1px dashed var(--border)}
.st-srv322 .acoes{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}.st-srv322 ul{margin:4px 0 0 18px;padding:0}.st-srv322 li{margin:1px 0}`;
      document.head.appendChild(st);
    }
    const esc = (v) => Utils.escapeHtml(String(v == null ? '' : v));
    const S = window.ServidorApp;
    const desenhar = () => {
      if (!box.isConnected) return;
      const porHttp = /^https?:$/.test(location.protocol), r0 = S ? S.resumo() : null;
      if (!porHttp) {
        box.className = 'st-srv322' + (r0 && r0.info ? ' ok' : '');
        box.innerHTML = `<div class="t">📄 Aberto pelo arquivo (file:///)</div>
          O app funciona inteiro assim, guardando tudo neste navegador. Para gravar em arquivos na pasta do app e receber dados de celulares e outros PCs da rede:
          <ul><li>dê dois cliques em <b>iniciar-servidor.bat</b> (na pasta do app, ao lado do index.html) — ele usa o PHP ou o Node.js que estiver instalado e abre o app pelo servidor;</li>
          <li>ou veja as outras formas em <b>📖 Passo a passo e detalhes</b>.</li></ul>
          ${this._aparelhos323Html(r0, null)}`;
        this._ligarAparelhos323(box, desenhar);
        return;
      }
      const r = S ? S.resumo() : null, i = r && r.info;
      if (!i && !porHttp) return;
      if (!i) {
        box.className = 'st-srv322';
        box.innerHTML = `<div class="t">🌐 Aberto por http, mas o servidor do app não respondeu</div>
          Este endereço serve as páginas, mas não tem o <code>server/receive.php</code> (PHP) nem o <code>receive.js</code> (Node) respondendo — então nada é gravado em arquivo.
          <div class="d">Use o <b>iniciar-servidor.bat</b> da pasta do app (PHP ou Node), ou veja <b>📖 Passo a passo e detalhes</b>.</div>`;
        return;
      }
      const links = S.linksDaRede(), local = `${location.protocol}//localhost${i.porta && ![80, 443].includes(i.porta) ? ':' + i.porta : ''}${i.base || '/'}`;
      const nomeSrv = i.servidor === 'node' ? `Node.js ${esc(i.versao)}` : `PHP ${esc(i.versao)}${i.sapi === 'cli-server' ? ' (php -S)' : ''}`;
      const ult = r.ultimo ? `último envio ${new Date(r.ultimo.em).toLocaleTimeString('pt-BR')}: ${r.ultimo.mapas} mapa(s) e ${r.ultimo.fotos} foto(s) gravados${r.ultimo.iguais ? `, ${r.ultimo.iguais} já estavam iguais` : ''}` : (r.estado === 'enviando' ? 'enviando…' : 'aguardando a primeira conferência');
      const loopback = /^(localhost|127\.|\[::1\])/.test(location.hostname);
      box.className = 'st-srv322 ok';
      box.innerHTML = `<div class="t">✅ O app está rodando pelo servidor (${nomeSrv}) — já está tudo configurado</div>
        <div><b>📱 Para abrir nos celulares e outros PCs da mesma rede Wi-Fi, use:</b></div>
        ${links.length ? links.map((u) => `<div class="lk"><code>${esc(u)}</code><button type="button" class="btn secondary sm" data-copiar="${esc(u)}" title="Copiar o endereço">📋 Copiar</button></div>`).join('') : '<div class="d">Não consegui descobrir o endereço deste PC na rede (veja o IPv4 com o comando <code>ipconfig</code>).</div>'}
        <div class="d">Neste PC: <code>${esc(loopback ? location.origin + (i.base || '/') : local)}</code>. Se o celular não abrir: os dois precisam estar na mesma rede; o servidor tem de ser iniciado para a rede (<code>php -S 0.0.0.0:${esc(i.porta || 8000)}</code> — o iniciar-servidor.bat já faz isso) e o Firewall do Windows tem de permitir em "Redes privadas".</div>
        ${this._aparelhos323Html(r, i)}
        <div class="linha"><label class="radio-opt" style="margin:0"><input type="checkbox" id="st-srv-pasta322" ${r.ativo ? '' : 'disabled'}> <span><span class="t" style="font-size:12.5px">📁 Guardar os mapas e as fotos na pasta do app</span><br><span class="d">pasta <code>${esc(i.pastaDadosRel || i.pastaDados)}</code> — mapas em <code>text/mapas/</code>, fotos em <code>images/fotos/</code> (um arquivo por mapa/foto). O navegador continua com a cópia de trabalho (IndexedDB), para abrir rápido e funcionar sem rede.</span></span></label>
        <div class="d" id="st-srv-estado322">${esc(ult)}${r.erro ? ' — ⚠️ ' + esc(r.erro) : ''}</div>
        <div class="acoes"><button type="button" class="btn secondary sm" id="st-srv-agora322" title="Confere tudo agora e grava só o que mudou">🔄 Enviar agora</button>
          <button type="button" class="btn secondary sm" id="st-srv-restaurar322" title="Traz os mapas e as fotos que estão na pasta do servidor para este aparelho (pergunta o que fazer com os repetidos)">⬇️ Restaurar da pasta</button></div></div>
        <div class="linha d"><b>O que o app faz sozinho para não sobrecarregar o servidor nem encher a pasta de repetidos:</b>
          <ul><li>só manda o que mudou (cada mapa/foto tem uma impressão digital; o servidor confere de novo e não regrava o que for igual);</li>
          <li>um envio por vez, 15 s depois da última alteração; a imagem da foto só vai quando a própria imagem muda;</li>
          <li>um arquivo por mapa (sobrescrito, com o nome do mapa) — nada de cópias datadas; o backup completo guarda só os 5 últimos;</li>
          <li>mapa ou foto apagado vai para <code>storage/lixeira/</code> (o servidor nunca apaga de vez); vários aparelhos ao mesmo tempo gravam um de cada vez (trava de arquivo);</li>
          <li>a abertura pelo servidor vem em poucos pacotes (index.php) e, a partir da 2ª vez, sai do cache do navegador.</li></ul>
          ${i.servidor === 'php' && i.limites && i.limites.postBytes && i.limites.postBytes < 64 * 1048576 ? `<div>⚠️ O PHP deste servidor aceita no máximo <b>${esc(i.limites.post_max_size)}</b> por envio — mapas grandes podem não caber. O <b>iniciar-servidor.bat</b> já aumenta isso (512M).</div>` : ''}</div>`;
      box.querySelectorAll('[data-copiar]').forEach((b) => { b.onclick = async () => { const t = b.dataset.copiar; try { await navigator.clipboard.writeText(t); } catch (e) { window.prompt('Copie o endereço:', t); return; } b.textContent = '✅ Copiado'; setTimeout(() => { b.textContent = '📋 Copiar'; }, 1500); }; });
      const cb = box.querySelector('#st-srv-pasta322');
      if (cb) { S.guardarNaPasta().then((v) => { cb.checked = !!v; }); cb.onchange = () => S.definirGuardarNaPasta(cb.checked).then(() => Utils.toast(cb.checked ? '📁 Mapas e fotos serão guardados na pasta do app.' : 'Mapas e fotos não serão mais enviados para a pasta (o que já está lá continua).', { type: 'ok' })); }
      const bA = box.querySelector('#st-srv-agora322'); if (bA) bA.onclick = async () => { bA.disabled = true; try { await S.sincronizar({ avisar: true }); } finally { bA.disabled = false; } };
      this._ligarAparelhos323(box, desenhar);
      const bR = box.querySelector('#st-srv-restaurar322'); if (bR) bR.onclick = async () => { bR.disabled = true; try { await S.restaurarDaPasta(); } catch (e) { Utils.toast('⚠️ ' + ((e && e.message) || e), { type: 'warn' }); } finally { bR.disabled = false; } };
    };
    desenhar();
    if (S && S.on && !box._srvOuvinte) { box._srvOuvinte = S.on(() => { const e = box.querySelector('#st-srv-estado322'); if (!box.isConnected) return; if (!e || !S.info) desenhar(); else { const r = S.resumo(); e.textContent = (r.ultimo ? `último envio ${new Date(r.ultimo.em).toLocaleTimeString('pt-BR')}: ${r.ultimo.mapas} mapa(s) e ${r.ultimo.fotos} foto(s) gravados${r.ultimo.iguais ? `, ${r.ultimo.iguais} já estavam iguais` : ''}` : r.estado) + (r.erro ? ' — ⚠️ ' + r.erro : ''); } }); }
    if (S && /^https?:$/.test(location.protocol) && !S.info && !S._iniciado) S.iniciar().then(desenhar).catch(() => {});
  },

  /** [323ª] "deve ser possível enviar os arquivos gerados nos aparelhos para o servidor, não se conectar e usar a câmera. É só para enviar os
   *  arquivos. No caso dos patrimônios deve ser possível guardar todos os arquivos enviados separadamente por ID de aparelho. A mesclagem
   *  pode ser feita posteriormente." — no celular/outro PC: o endereço do servidor e o nome deste aparelho (envio para a pasta dele); no PC:
   *  a lista dos aparelhos que mandaram arquivos e o botão de mesclar. */
  _aparelhos323Html(r, i) {
    const esc = (v) => Utils.escapeHtml(String(v == null ? '' : v)), S = window.ServidorApp;
    const ap = (r && r.aparelho) || (S && S.aparelho) || null, ehPC = S && S.ehEstePC && S.ehEstePC() && i;
    if (ehPC) return `<div class="linha"><div class="t" style="font-size:12.5px">📱 Aparelhos que mandaram arquivos para este PC</div>
      <div class="d">Cada celular/outro PC tem a sua pasta em <code>${esc((i.pastaDadosRel || 'storage') + '/aparelhos/')}</code> (patrimônios em <code>itens/</code>, mapas, fotos) — nada se mistura com o catálogo deste PC até você mesclar.</div>
      <div id="st-ap-lista323" class="d" style="margin-top:4px">carregando…</div>
      <div class="acoes"><button type="button" class="btn secondary sm" id="st-ap-atualizar323">↻ Atualizar a lista</button><button type="button" class="btn secondary sm" id="st-ap-mesclar323" title="Traz os patrimônios e mapas de TODOS os aparelhos para o catálogo deste PC (o importador pergunta o que fazer com os repetidos)">🔀 Mesclar todos no catálogo deste PC</button></div></div>`;
    return `<div class="linha"><div class="t" style="font-size:12.5px">📤 Este aparelho envia os arquivos para um servidor da rede</div>
      <div class="d">Para usar o PC como ponto central: aqui (celular ou outro PC) você usa o app normalmente — por esta cópia ou pelo endereço do servidor — e os <b>patrimônios</b>, <b>mapas</b> e <b>fotos</b> gerados aqui são enviados para o PC, numa <b>pasta só deste aparelho</b> (identificado pelo ID abaixo). No PC, eles podem ser mesclados depois.</div>
      <label class="map-panel-field" style="margin-top:6px"><span>Endereço do servidor</span><input type="url" id="st-ap-url323" placeholder="http://192.168.0.10:8000/" value="${esc(r && r.url ? String(r.url).replace(/server\/receive\.(php|js)$/i, '') : '')}"></label>
      <label class="map-panel-field"><span>Nome deste aparelho</span><input type="text" id="st-ap-nome323" maxlength="60" placeholder="Celular do João" value="${esc(ap ? ap.nome : '')}"></label>
      <div class="d">ID deste aparelho: <code>${esc(ap ? ap.id : '(gerado ao conectar)')}</code>${r && r.info ? ' · ✅ servidor respondendo' + (r.ultimo ? ' · último envio ' + new Date(r.ultimo.em).toLocaleTimeString('pt-BR') + ': ' + (r.ultimo.itens || 0) + ' patrimônio(s), ' + r.ultimo.mapas + ' mapa(s), ' + r.ultimo.fotos + ' foto(s)' : '') : ''}</div>
      <div class="acoes"><button type="button" class="btn secondary sm" id="st-ap-conectar323">💾 Salvar e enviar agora</button></div></div>`;
  },
  _ligarAparelhos323(box, redesenhar) {
    const S = window.ServidorApp; if (!S || !box) return;
    const bC = box.querySelector('#st-ap-conectar323');
    if (bC) bC.onclick = async () => {
      bC.disabled = true;
      try {
        let u = (box.querySelector('#st-ap-url323').value || '').trim(); const nome = (box.querySelector('#st-ap-nome323').value || '').trim();
        if (u && !/^https?:\/\//i.test(u)) u = 'http://' + u;
        if (u && !/receive\.(php|js)$/i.test(u)) u = u.replace(/\/?$/, '/') + 'server/receive.php';   // o endereço da página → a API
        if (!u) { Utils.toast('Informe o endereço do servidor (ex.: http://192.168.0.10:8000/).', { type: 'warn' }); return; }
        await DB.setSetting('servidorUrl', u); if (nome) await S.definirNomeAparelho(nome);
        S._iniciado = false; S.ativo = false; S.info = null; await S.iniciar();
        if (!S.ativo) { Utils.toast('⚠️ O servidor não respondeu em ' + u + ' — confira o endereço, a rede Wi-Fi e se o iniciar-servidor.bat está aberto no PC.', { type: 'warn', duration: 6000 }); return; }
        await S.sincronizar({ avisar: true });
      } catch (e) { Utils.toast('⚠️ ' + ((e && e.message) || e), { type: 'warn' }); } finally { bC.disabled = false; try { redesenhar(); } catch (e) { /* ignora */ } }
    };
    const lista = box.querySelector('#st-ap-lista323');
    const carregar = async () => {
      if (!lista) return; lista.textContent = 'carregando…';
      try {
        const aps = await S.listarAparelhos(); const esc = (v) => Utils.escapeHtml(String(v == null ? '' : v));
        lista.innerHTML = aps.length ? '<ul>' + aps.map((a) => `<li><b>${esc(a.nome)}</b> <span class="d">(${esc(a.id)})</span> — ${a.itens} patrimônio(s), ${a.mapas} mapa(s), ${a.fotos} foto(s) · último envio ${a.ultimoEnvio ? new Date(a.ultimoEnvio).toLocaleString('pt-BR') : '—'} · <code>${esc(a.pasta)}</code> <button type="button" class="btn secondary sm" data-mesclar-ap="${esc(a.id)}">🔀 Mesclar</button></li>`).join('') + '</ul>' : 'Nenhum aparelho mandou arquivos ainda. No celular/outro PC: Configurações › Servidor e rede › 📤 Endereço do servidor.';
        lista.querySelectorAll('[data-mesclar-ap]').forEach((b) => { b.onclick = async () => { b.disabled = true; try { await S.mesclarAparelhos(b.dataset.mesclarAp); } catch (e) { Utils.toast('⚠️ ' + ((e && e.message) || e), { type: 'warn' }); } finally { b.disabled = false; } }; });
      } catch (e) { lista.textContent = '⚠️ não consegui listar: ' + ((e && e.message) || e); }
    };
    if (lista) carregar();
    const bA = box.querySelector('#st-ap-atualizar323'); if (bA) bA.onclick = carregar;
    const bM = box.querySelector('#st-ap-mesclar323'); if (bM) bM.onclick = async () => { bM.disabled = true; try { await S.mesclarAparelhos(''); } catch (e) { Utils.toast('⚠️ ' + ((e && e.message) || e), { type: 'warn' }); } finally { bM.disabled = false; } };
  },

  _wireServerTabs(container) {
    const tabsWrap = container.querySelector('#st-servertabs');
    const contentEl = container.querySelector('#st-servertab-content');
    if (!tabsWrap || !contentEl) return; // seção "sem servidor" — abas nem existem no DOM agora
    const renderTab = (tab) => {
      contentEl.innerHTML = this._serverTabContent(tab);
      contentEl.querySelectorAll('.st-download-server-php').forEach((btn) => { btn.onclick = () => this._downloadServerBundle(); });
      contentEl.querySelectorAll('.st-download-server-node').forEach((btn) => { btn.onclick = () => this._downloadServerBundleNode(); });
      contentEl.querySelectorAll('.st-download-server-node-simples').forEach((btn) => { btn.onclick = () => this._downloadServerBundleNodeSimples(); });
      if (tab === 'node') this._wireNodeSubTabs(contentEl);
    };
    tabsWrap.querySelectorAll('.st-servertab').forEach((btn) => {
      btn.onclick = () => {
        tabsWrap.querySelectorAll('.st-servertab').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        renderTab(btn.dataset.tab);
      };
    });
    renderTab('php'); // aba inicial
  },

  /**
   * Sub-abas DENTRO da aba "🟢 Node.js" (mesmo padrão de "aba de navegador"
   * das abas de fora — PHP/XAMPP/Node.js — só que um nível mais interno):
   * "💾 Servidor completo" é o script receive.js já existente (salva
   * automaticamente no disco + sincroniza aparelhos, igual ao PHP);
   * "📁 Servidor simples" é o passo a passo que o usuário mandou no arquivo
   * "passos node.js.docx" (pacote `http-server`, só serve os arquivos do
   * app pela rede — sem salvar nada sozinho). Pedido do usuário: "deixe o
   * jeito que você colocou em uma subaba e faça outra subaba do Node.js e
   * coloque os passos descritos no arquivo que te enviei".
   */
  _wireNodeSubTabs(contentEl) {
    const subTabsWrap = contentEl.querySelector('#st-nodesubtabs');
    const subContentEl = contentEl.querySelector('#st-nodesubtab-content');
    if (!subTabsWrap || !subContentEl) return;
    const renderSub = (sub) => {
      subContentEl.innerHTML = this._nodeSubTabContent(sub);
      subContentEl.querySelectorAll('.st-download-server-node').forEach((btn) => { btn.onclick = () => this._downloadServerBundleNode(); });
      subContentEl.querySelectorAll('.st-download-server-node-simples').forEach((btn) => { btn.onclick = () => this._downloadServerBundleNodeSimples(); });
    };
    subTabsWrap.querySelectorAll('.st-nodesubtab').forEach((btn) => {
      btn.onclick = () => {
        subTabsWrap.querySelectorAll('.st-nodesubtab').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        renderSub(btn.dataset.nodesub);
      };
    });
    renderSub('completo'); // sub-aba inicial
  },

  _serverTabContent(tab) {
    const icone = `<span class="st-servertab-icon" aria-hidden="true">${this._svgTerminal()}</span>`;
    if (tab === 'xampp') {
      return `
        ${icone}
        <p style="font-size:12.5px; color:var(--text-dim); margin-top:4px">Pacote pronto com PHP + Apache e painel gráfico — sem usar terminal nenhum. <b>Só para PC</b> (Windows/Mac/Linux); não existe versão para celular.</p>
        <ol class="st-steps">
          <li>Baixe e instale o XAMPP em <a href="https://www.apachefriends.org/" target="_blank" rel="noopener">apachefriends.org</a>.</li>
          <li>Baixe os arquivos prontos deste app: <button type="button" class="btn secondary sm st-download-server-php" title="Baixar receive.php e config.php prontos para colocar no seu servidor">⬇️ Baixar arquivos do servidor (.php)</button></li>
          <li>Copie os dois arquivos (receive.php e config.php) para:<div class="st-cmd">C:\\xampp\\htdocs\\catalogo\\</div>(crie a pasta "catalogo" se não existir).</li>
          <li>(Opcional) Abra config.php num editor de texto e preencha o email de destino, se for usar o envio automático por email.</li>
          <li>Abra o Painel de Controle do XAMPP e clique em "Start" ao lado de "Apache".</li>
          <li>Em "URL do servidor" (acima), use:<div class="st-cmd">http://localhost/catalogo/receive.php</div></li>
        </ol>
        <p class="st-servertab-note">Se a câmera for de um celular acessando este servidor pela mesma rede Wi-Fi, troque "localhost" pelo IP deste PC — veja o texto do cenário "PC, com servidor" logo acima para os detalhes de rede/câmera/HTTPS.</p>`;
    }
    if (tab === 'node') {
      return `
        ${icone}
        <p style="font-size:12.5px; color:var(--text-dim); margin-top:4px">Alternativa ao PHP — mesma ideia (um servidor rodando na sua máquina), usando Node.js. Duas formas de montar, escolha uma:</p>
        <div class="st-nodesubtabs" id="st-nodesubtabs">
          <button type="button" class="st-nodesubtab active" data-nodesub="completo" title="Script pronto deste app (receive.js): salva automaticamente no disco (individual/único + .txt/.csv) e sincroniza entre aparelhos, igual à versão PHP">💾 Servidor completo</button>
          <button type="button" class="st-nodesubtab" data-nodesub="simples" title="Pacote http-server: só serve os arquivos do app pela rede (ex.: abrir do celular), não salva nada sozinho no disco">📁 Servidor simples (http-server)</button>
        </div>
        <div id="st-nodesubtab-content"></div>`;
    }
    // php (aba inicial)
    return `
      ${icone}
      <p style="font-size:12.5px; color:var(--text-dim); margin-top:4px">"Servidor embutido" do próprio PHP (comando <code>php -S</code>) — não precisa instalar Apache nem nada além do PHP em si.</p>
      <div class="st-servertab-note" style="border-left:3px solid #7ce39a;padding-left:8px"><b>[322ª] O jeito mais simples (o app inteiro pelo servidor):</b> com o PHP instalado, dê dois cliques em <b>iniciar-servidor.bat</b>, na pasta do app (ao lado do index.html). Ele roda
        <div class="st-cmd">php -S 0.0.0.0:8000 -d post_max_size=512M</div>na pasta do app, abre <code>http://localhost:8000/</code> e mostra o endereço para os celulares/outros PCs da rede. Não precisa copiar nada nem preencher a URL: o app acha o <code>server/receive.php</code> sozinho, abre rápido (index.php junta os arquivos em poucos pacotes) e grava em <code>storage/</code>. Use <code>0.0.0.0</code> (e não <code>localhost</code>) para os outros aparelhos conseguirem entrar.</div>
      <p style="font-size:12px; color:var(--text-dim); margin:8px 0 2px">Só o receive.php, numa pasta separada (servidor em outro lugar):</p>
      <ol class="st-steps">
        <li>Baixe o PHP (gratuito) em <a href="https://www.php.net/downloads" target="_blank" rel="noopener">php.net/downloads</a> e instale — no Windows, descompacte o zip numa pasta (ex.: C:\\php) e adicione essa pasta ao PATH do sistema.</li>
        <li>Baixe os arquivos prontos deste app: <button type="button" class="btn secondary sm st-download-server-php" title="Baixar receive.php e config.php prontos para colocar no seu servidor">⬇️ Baixar arquivos do servidor (.php)</button></li>
        <li>Coloque os dois arquivos (receive.php e config.php) numa pasta, por exemplo <code>catalogo/</code>.</li>
        <li>Abra um terminal (Prompt de Comando/PowerShell/Terminal) DENTRO dessa pasta e rode:<div class="st-cmd">php -S localhost:8000</div>Deixe essa janela aberta enquanto for usar o app.</li>
        <li>Em "URL do servidor" (acima), use:<div class="st-cmd">http://localhost:8000/receive.php</div></li>
      </ol>
      <p class="st-servertab-note"><b>No celular (Android, via Termux):</b> instale o <a href="https://termux.dev/" target="_blank" rel="noopener">Termux</a> e rode:<div class="st-cmd">pkg install php
termux-setup-storage</div>copie os dois arquivos baixados pra uma pasta (ex.: /sdcard/catalogo/), entre nela (<code>cd /sdcard/catalogo</code>) e rode o mesmo comando <code>php -S localhost:8000</code> do passo 4. (iPhone/iOS não tem um equivalente direto ao Termux — use um PC com servidor nesse caso.)</p>
      <p class="st-servertab-note">Quer que OUTRO aparelho da mesma rede Wi-Fi (ex.: um celular) envie pra este servidor? Troque "localhost" pelo IP deste aparelho na rede (Windows: <code>ipconfig</code>; Android/Termux: <code>ip addr</code>) — ex.: http://192.168.0.10:8000/receive.php.</p>`;
  },

  /**
   * Conteúdo das 2 sub-abas dentro de "🟢 Node.js" — ver `_wireNodeSubTabs`.
   * "completo" = o passo a passo que já existia (receive.js, salva sozinho
   * no disco). "simples" = passo a passo extraído do arquivo enviado pelo
   * usuário ("passos node.js.docx": Node.js + pacote `http-server`, sem
   * script de salvamento nenhum — é só um servidor de arquivos estáticos,
   * exatamente como nos `iniciar_node.bat` que o usuário já tinha criado à
   * mão nesse mesmo formato).
   */
  _nodeSubTabContent(sub) {
    if (sub === 'simples') {
      return `
        <p style="font-size:12.5px; color:var(--text-dim); margin-top:4px">Só serve os arquivos do app pela rede (ex.: abrir o app do celular usando o endereço do PC) — <b>não</b> salva nada sozinho no disco. Para salvamento automático, use a sub-aba "💾 Servidor completo" acima.</p>
        <ol class="st-steps">
          <li>Baixe e instale o Node.js (versão LTS) em <a href="https://nodejs.org/" target="_blank" rel="noopener">nodejs.org</a>.</li>
          <li>Abra um terminal na pasta do projeto (onde está o index.html) e instale um servidor simples, uma única vez:<div class="st-cmd">npm install -g http-server</div></li>
          <li>Dentro da pasta do projeto, crie um arquivo de texto novo chamado <code>iniciar.bat</code> (mude a extensão de .txt para .bat) com o conteúdo:<div class="st-cmd">@off
echo Iniciando o Servidor Local...
start http://localhost:8080
http-server -p 8080
pause</div></li>
          <li>Pronto — dê dois cliques em <code>iniciar.bat</code>. Ele abre o servidor e o navegador automaticamente em <code>http://localhost:8080</code>.</li>
          <li>Quer abrir do celular pela mesma rede Wi-Fi? Descubra o IP do PC (Windows: <code>ipconfig</code>) e acesse, no celular:<div class="st-cmd">http://192.168.0.10:8080</div>(troque pelo IP mostrado no PC).</li>
        </ol>
        <p class="st-servertab-note"><b>No Mac:</b> crie um arquivo <code>iniciar.command</code> com o conteúdo:<div class="st-cmd">cd "$(dirname "$0")" && http-server -p 8080</div>e dê permissão de execução no terminal:<div class="st-cmd">chmod +x iniciar.command</div></p>
        <p class="st-servertab-note">Já baixe o <code>iniciar.bat</code> pronto: <button type="button" class="btn secondary sm st-download-server-node-simples" title="Baixar iniciar.bat pronto para dar dois cliques">⬇️ Baixar iniciar.bat</button></p>
        <p class="st-servertab-note"><b>Limitação:</b> essa forma não tem "salvamento automático"/sincronização entre aparelhos (não existe um receive.js/receive.php por trás) — use a exportação/backup do app normalmente. Serve principalmente para acessar o app por http:// em vez de file:// (ex.: usar a câmera do celular acessando o app do PC pela rede).</p>`;
    }
    // completo (sub-aba inicial) — conteúdo que já existia
    return `
      <p style="font-size:12.5px; color:var(--text-dim); margin-top:4px">O script já vem pronto, sem precisar instalar nenhuma biblioteca extra (só o Node.js em si).</p>
      <div class="st-servertab-note" style="border-left:3px solid #7ce39a;padding-left:8px"><b>[322ª] O jeito mais simples:</b> na pasta do app rode <div class="st-cmd">node server/receive.js</div>(ou dê dois cliques em <b>iniciar-servidor.bat</b>, que usa o Node quando não acha o PHP). O receive.js agora serve o app INTEIRO (abertura rápida em pacotes, como o index.php), grava em <code>storage/</code> e mostra os endereços para os celulares da rede. Abra <code>http://localhost:8000/</code>.</div>
      <ol class="st-steps">
        <li>Baixe e instale o Node.js (versão LTS) em <a href="https://nodejs.org/" target="_blank" rel="noopener">nodejs.org</a>.</li>
        <li>Baixe o arquivo pronto deste app: <button type="button" class="btn secondary sm st-download-server-node" title="Baixar receive.js pronto para colocar no seu servidor">⬇️ Baixar arquivo do servidor (.js)</button></li>
        <li>Coloque o arquivo numa pasta, por exemplo <code>catalogo/</code>.</li>
        <li>Abra um terminal (Prompt de Comando/PowerShell/Terminal) DENTRO dessa pasta e rode:<div class="st-cmd">node receive.js</div>Deixe essa janela aberta enquanto for usar o app.</li>
        <li>Em "URL do servidor" (acima), use:<div class="st-cmd">http://localhost:8000/receive.php</div>(o script Node responde em qualquer caminho — pode manter ".../receive.php" mesmo sendo Node por trás, só para o campo continuar com a mesma cara de sempre.)</li>
      </ol>
      <p class="st-servertab-note"><b>No celular (Android, via Termux):</b> instale o <a href="https://termux.dev/" target="_blank" rel="noopener">Termux</a> e rode:<div class="st-cmd">pkg install nodejs</div>copie o receive.js baixado pra uma pasta (ex.: /sdcard/catalogo/), entre nela (<code>cd /sdcard/catalogo</code>) e rode <code>node receive.js</code>, do mesmo jeito do passo 4.</p>
      <p class="st-servertab-note"><b>Limitação desta versão Node.js:</b> cobre salvamento automático (individual/único + formatos extras .txt/.csv) e sincronização entre aparelhos, igual à versão PHP — só não envia email automaticamente ainda (a opção "servidor" de email continua precisando da versão PHP/XAMPP por enquanto).</p>`;
  },

  _downloadServerBundle() {
    // NOVO (07/09/2026), pedido verbatim do usuario: "retire as copias
    // embutidas do js/settings.js e deixe em arquivos separados em .js
    // (arquivo com apenas uma variavel com uma string de texto gigante)
    // mesmo para funcionar em 'file:///'. E deixar mais organizado e
    // estruturado." Conteudo agora mora em
    // js/serverbundles/receive-php-bundle.js (carregado ANTES deste
    // arquivo — ver index.html), gerado programaticamente a partir do
    // server/receive.php REAL (nunca mais digitado a mao aqui — elimina
    // o risco de esta copia ficar desatualizada de novo, como estava
    // antes desta rodada). O fallback (string curta) só aparece se, por
    // algum motivo, esse arquivo não tiver sido carregado.
    const receivePhp = window.RECEIVE_PHP_BUNDLE || '<?php\n// RECEIVE_PHP_BUNDLE não carregado — verifique se js/serverbundles/receive-php-bundle.js existe e foi incluído em index.html antes de settings.js.';
    const configPhp = `<?php
// config.php — configurações do modo servidor
define('DESTINO_EMAIL', 'seuemail@exemplo.com'); // para onde enviar
define('EMAIL_REMETENTE', 'catalogo@localhost');
// Se seu provedor exigir SMTP autenticado, adapte receive.php para usar
// PHPMailer (https://github.com/PHPMailer/PHPMailer) em vez de mail().
`;
    const readme = this._serverInstructions();

    Utils.downloadBlob(new Blob([receivePhp], { type: 'text/plain' }), 'receive.php');
    setTimeout(() => Utils.downloadBlob(new Blob([configPhp], { type: 'text/plain' }), 'config.php'), 300);
    setTimeout(() => Utils.downloadBlob(new Blob([readme], { type: 'text/plain' }), 'LEIA-ME-servidor.txt'), 600);
  },

  /**
   * Versão Node.js do servidor local (aba 🟢 Node.js) — mesma API que o app
   * já fala com receive.php ("salvar-item"/"listar"), sem precisar instalar
   * NENHUMA biblioteca externa (só `http`/`fs`/`path` do próprio Node). Não
   * envia email automaticamente (precisaria de um servidor SMTP configurado
   * à parte) — quem precisar disso agora deve usar a versão PHP/XAMPP.
   */
  _downloadServerBundleNode() {
    // NOVO (07/09/2026) — mesma explicação do bloco `receivePhp` acima
    // (ver comentário grande lá). Conteúdo agora mora em
    // js/serverbundles/receive-node-bundle.js, gerado a partir do
    // server/receive.js REAL.
    const receiveJs = window.RECEIVE_NODE_BUNDLE || '// receive.js\n// RECEIVE_NODE_BUNDLE não carregado — verifique se js/serverbundles/receive-node-bundle.js existe e foi incluído em index.html antes de settings.js.';
    Utils.downloadBlob(new Blob([receiveJs], { type: 'text/plain' }), 'receive.js');
    Utils.toast('receive.js baixado — rode "node receive.js" numa pasta com esse arquivo para subir o servidor.', { type: 'ok', duration: 5500 });
  },

  /** Baixa o `iniciar.bat` pronto da sub-aba "📁 Servidor simples
   *  (http-server)" — mesmo conteúdo do arquivo enviado pelo usuário
   *  ("passos node.js.docx") e igual ao `iniciar_node.bat` que ele já tinha
   *  criado à mão (não mexo nesse arquivo do usuário, só ofereço a mesma
   *  receita pronta para quem ainda não tem). Diferente do receive.js, este
   *  NÃO salva nada sozinho — só liga o `http-server` na pasta do app. */
  _downloadServerBundleNodeSimples() {
    const iniciarBat = `@echo off
echo Iniciando o Servidor Local...
:: Abre o navegador automaticamente no endereco local
start http://localhost:8080
:: Serve os arquivos desta pasta (onde estiver o index.html) via http-server
:: Instale uma vez, se ainda nao instalou: npm install -g http-server
http-server -p 8080
pause
`;
    Utils.downloadBlob(new Blob([iniciarBat], { type: 'text/plain' }), 'iniciar.bat');
    Utils.toast('iniciar.bat baixado — coloque na pasta do app (junto do index.html) e dê dois cliques nele.', { type: 'ok', duration: 5500 });
  },

  /**
   * Botão "📄 Baixar guia (texto)" ao lado das abas "Como montar o
   * servidor" — pedido do usuário: "Assim como esse arquivo está [o docx
   * enviado], coloque um pequeno botão para baixar as explicações textuais
   * formatadas também das 3 formas (PHP, XAMPP e as duas formas do Node)".
   * Gera UM arquivo .txt só, com as 4 formas (PHP / XAMPP / Node.js —
   * completo / Node.js — simples) formatadas como um guia passo a passo
   * (títulos, passos numerados e comandos destacados em bloco), no mesmo
   * espírito do arquivo .docx que o usuário mandou — sem depender de
   * nenhuma biblioteca de geração de .docx (o app não vendoriza uma, e o
   * conteúdo em si já é só texto/passos/comandos, sem formatação rica).
   */
  _downloadServerGuideText() {
    const linha = (ch = '=') => ch.repeat(60);
    const titulo = (t) => `\n${linha()}\n${t}\n${linha()}\n`;
    const subtitulo = (t) => `\n${t}\n${'-'.repeat(t.length)}\n`;
    const passos = (lista) => lista.map((p, i) => `  ${i + 1}. ${p}`).join('\n') + '\n';
    const cmd = (c) => `\n      ${c.split('\n').join('\n      ')}\n`;

    let txt = '';
    txt += titulo('CATALOGAÇÃO DE ITENS — GUIA: COMO MONTAR O SERVIDOR LOCAL');
    txt += '\nEscolha UMA das formas abaixo (não precisa montar todas). Cada uma\n';
    txt += 'permite salvar/sincronizar o catálogo automaticamente entre aparelhos,\n';
    txt += 'exceto a "Node.js — simples", que só serve os arquivos do app pela rede.\n';

    txt += titulo('1) PHP — servidor embutido');
    txt += '"Servidor embutido" do próprio PHP (comando "php -S") — não precisa\n';
    txt += 'instalar Apache nem nada além do PHP em si.\n';
    txt += subtitulo('Passos');
    txt += passos([
      'Baixe o PHP (gratuito) em https://www.php.net/downloads e instale — no Windows, descompacte o zip numa pasta (ex.: C:\\php) e adicione essa pasta ao PATH do sistema.',
      'Baixe os arquivos prontos deste app (botão "⬇️ Baixar arquivos do servidor (.php)" na aba PHP das Configurações): receive.php e config.php.',
      'Coloque os dois arquivos numa pasta, por exemplo catalogo/.',
      'Abra um terminal DENTRO dessa pasta e rode:' + cmd('php -S localhost:8000'),
      'Em "URL do servidor" (nas Configurações), use:' + cmd('http://localhost:8000/receive.php'),
    ]);
    txt += '\nNo celular (Android, via Termux): instale o Termux (https://termux.dev/) e rode:';
    txt += cmd('pkg install php\ntermux-setup-storage');
    txt += 'copie os dois arquivos baixados pra uma pasta (ex.: /sdcard/catalogo/), entre\n';
    txt += 'nela (cd /sdcard/catalogo) e rode o mesmo comando "php -S localhost:8000".\n';
    txt += '(iPhone/iOS não tem um equivalente direto ao Termux — use um PC com servidor.)\n';

    txt += titulo('2) XAMPP — pacote pronto (PHP + Apache)');
    txt += 'Pacote pronto com PHP + Apache e painel gráfico — sem usar terminal nenhum.\n';
    txt += 'Só para PC (Windows/Mac/Linux); não existe versão para celular.\n';
    txt += subtitulo('Passos');
    txt += passos([
      'Baixe e instale o XAMPP em https://www.apachefriends.org/',
      'Baixe os arquivos prontos deste app: receive.php e config.php.',
      'Copie os dois arquivos para:' + cmd('C:\\xampp\\htdocs\\catalogo\\') + '(crie a pasta "catalogo" se não existir).',
      '(Opcional) Abra config.php num editor de texto e preencha o email de destino, se for usar o envio automático por email.',
      'Abra o Painel de Controle do XAMPP e clique em "Start" ao lado de "Apache".',
      'Em "URL do servidor", use:' + cmd('http://localhost/catalogo/receive.php'),
    ]);

    txt += titulo('3) Node.js — servidor completo (salva no disco)');
    txt += 'Alternativa ao PHP — mesma ideia, usando Node.js. O script já vem pronto,\n';
    txt += 'sem precisar instalar nenhuma biblioteca extra (só o Node.js em si).\n';
    txt += subtitulo('Passos');
    txt += passos([
      'Baixe e instale o Node.js (versão LTS) em https://nodejs.org/',
      'Baixe o arquivo pronto deste app: receive.js.',
      'Coloque o arquivo numa pasta, por exemplo catalogo/.',
      'Abra um terminal DENTRO dessa pasta e rode:' + cmd('node receive.js') + 'Deixe essa janela aberta enquanto for usar o app.',
      'Em "URL do servidor", use:' + cmd('http://localhost:8000/receive.php') + '(o script Node responde em qualquer caminho — pode manter ".../receive.php" mesmo sendo Node por trás.)',
    ]);
    txt += '\nNo celular (Android, via Termux): instale o Termux e rode:';
    txt += cmd('pkg install nodejs');
    txt += 'copie o receive.js baixado pra uma pasta (ex.: /sdcard/catalogo/), entre nela\n';
    txt += '(cd /sdcard/catalogo) e rode "node receive.js".\n';
    txt += '\nLimitação: cobre salvamento automático e sincronização entre aparelhos,\n';
    txt += 'igual à versão PHP — só não envia email automaticamente ainda.\n';

    txt += titulo('4) Node.js — servidor simples (http-server)');
    txt += 'Só serve os arquivos do app pela rede (ex.: abrir do celular usando o\n';
    txt += 'endereço do PC) — NÃO salva nada sozinho no disco. Para salvamento\n';
    txt += 'automático, use a forma "3) Node.js — servidor completo" acima.\n';
    txt += subtitulo('Passos');
    txt += passos([
      'Baixe e instale o Node.js (versão LTS) em https://nodejs.org/',
      'Abra um terminal na pasta do projeto (onde está o index.html) e instale um servidor simples, uma única vez:' + cmd('npm install -g http-server'),
      'Dentro da pasta do projeto, crie um arquivo de texto novo chamado "iniciar.bat" (mude a extensão de .txt para .bat) com o conteúdo:' + cmd('@echo off\necho Iniciando o Servidor Local...\nstart http://localhost:8080\nhttp-server -p 8080\npause'),
      'Dê dois cliques em iniciar.bat. Ele abre o servidor e o navegador automaticamente em http://localhost:8080.',
      'Para abrir do celular pela mesma rede Wi-Fi, descubra o IP do PC (Windows: ipconfig) e acesse, no celular:' + cmd('http://192.168.0.10:8080') + '(troque pelo IP mostrado no PC).',
    ]);
    txt += '\nNo Mac: crie um arquivo "iniciar.command" com o conteúdo:';
    txt += cmd('cd "$(dirname "$0")" && http-server -p 8080');
    txt += 'e dê permissão de execução no terminal:';
    txt += cmd('chmod +x iniciar.command');

    txt += `\n${linha()}\nGerado por Catalogação de Itens em ${new Date().toISOString().slice(0, 10)}\n${linha()}\n`;

    Utils.downloadBlob(new Blob([txt], { type: 'text/plain' }), 'guia-servidor-local.txt');
    Utils.toast('Guia baixado (guia-servidor-local.txt) com as 4 formas de montar o servidor.', { type: 'ok', duration: 5000 });
  },

  /** Aplica TODO o lote de uma vez, com uma única regra de conflito
   *  ("aplicar a todos") — equivalente a DB.importItems(), só que rodando
   *  item a item por aqui mesmo (em vez de dentro de db.js) para poder
   *  capturar o "antes" de cada item alterado e o registro completo de cada
   *  item criado, e assim montar UM comando de desfazer para o lote inteiro
   *  (ver o push de History em #st-import logo abaixo). */
  async _importApplyAll(itens, onDuplicate) {
    let criados = 0, atualizados = 0, ignorados = 0;
    const criadosItens = [], atualizadosAntes = [];
    const total = (itens || []).length;
    let i = 0;
    for (const raw of itens || []) {
      i++;
      // "Salvando (N/total)..." + barrinha (pedido do usuário v310, item 2) —
      // este é o loop que de fato grava cada item importado no IndexedDB.
      if (total > 1) App.setBulkSaveStatus?.(`💾 Salvando (${i}/${total})…`, { current: i - 1, total });
      if (!raw || (!raw.id && !raw.patrimonio && !raw.descricao)) { ignorados++; continue; }
      const conflito = await DB.findImportConflict(raw);
      const r = await DB.applyImportDecision(raw, conflito, onDuplicate);
      if (r.tipo === 'criado') { criados++; criadosItens.push(r.item); }
      else if (r.tipo === 'atualizado') { atualizados++; atualizadosAntes.push({ before: conflito.existente, raw }); }
      else ignorados++;
    }
    return { criados, atualizados, ignorados, criadosItens, atualizadosAntes };
  },

  /** Revisão de import ITEM A ITEM — usada quando o usuário desmarca
   *  "aplicar a todos" na tela de conflitos. Itens sem conflito nenhum
   *  entram direto (sem perguntar); só os que colidem (mesmo ID ou mesmo
   *  patrimônio) abrem um modal individual, com a opção de parar a revisão
   *  a qualquer momento (o que já foi aplicado até ali permanece salvo). */
  async _importReviewOneByOne(itens) {
    let criados = 0, atualizados = 0, ignorados = 0;
    const criadosItens = [], atualizadosAntes = [];
    for (let i = 0; i < itens.length; i++) {
      const raw = itens[i];
      if (itens.length > 1) App.setBulkSaveStatus?.(`💾 Salvando (${i + 1}/${itens.length})…`, { current: i, total: itens.length });
      if (!raw || (!raw.id && !raw.patrimonio && !raw.descricao)) { ignorados++; continue; }
      const conflito = await DB.findImportConflict(raw);
      if (!conflito) {
        const r = await DB.applyImportDecision(raw, null, 'ambos');
        criados++;
        criadosItens.push(r.item);
        continue;
      }
      const ex = conflito.existente;
      const escolha = await Utils.showChoiceModal({
        title: `Conflito ${i + 1}/${itens.length}`,
        message: `Item do backup: "${raw.descricao || raw.tipo || 'sem descrição'}" (patrimônio: ${raw.patrimonio || '—'})\nJá cadastrado aqui: "${ex.descricao || ex.tipo || 'sem descrição'}" (patrimônio: ${ex.patrimonio || '—'}, setor: ${ex.setor || '—'}).\n\nO que fazer com este item?`,
        choices: [
          { value: 'ambos', label: '➕ Manter os dois' },
          { value: 'atualizar', label: '🔁 Atualizar o já existente', secondary: true },
          { value: 'pular', label: '⏭️ Pular este item', secondary: true },
          { value: 'cancelar', label: 'Parar a revisão (mantém o que já foi feito até aqui)', secondary: true, danger: true },
        ],
      });
      if (!escolha || escolha === 'cancelar') {
        Utils.toast(`Revisão interrompida — ${criados + atualizados} item(ns) já aplicados antes de parar.`, { type: 'warn' });
        break;
      }
      const r = await DB.applyImportDecision(raw, conflito, escolha);
      if (r.tipo === 'criado') { criados++; criadosItens.push(r.item); }
      else if (r.tipo === 'atualizado') { atualizados++; atualizadosAntes.push({ before: ex, raw }); }
      else ignorados++;
    }
    return { criados, atualizados, ignorados, criadosItens, atualizadosAntes };
  },
};

window.SettingsView = SettingsView;
