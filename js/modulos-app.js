/* js/modulos-app.js — mapa dos MÓDULOS do app (funcionalidade → arquivos).
 *
 * [301ª] NOVO — pedido verbatim: "O que ainda não é modular no app torne
 * modular primeiro, de modo que continue a funcionar em 'file:///'.
 * Implemente, no app, a capacidade de poder exportar uma versão do app,
 * usando os próprios arquivos, de forma comprimida. Deve ser possível
 * selecionar funcionalidades do app, por exemplo, todo o app, exceto o
 * acesso a 'Planta baixa', deste modo todos os arquivos que seriam usados
 * para isso não precisam ser carregados. [...] Só os arquivos necessários
 * devem ser exportados para que aquelas funcionalidades selecionadas
 * funcionem."
 *
 * [302ª] REORGANIZADO — pedidos verbatim: "Dentro de 'Mapa' (botão no rodapé
 * do app), tem 'Planta baixa' e 'Fotos'. Ao desativar a 'Planta baixa', não
 * deveria impossibilitar o acesso ao 'Fotos' ('Mapa'->'Fotos'). Deve ser
 * possível apenas exportar o 3D ('Ver em 3D'), apenas a 'Planta baixa' (2D),
 * apenas o 'Ruidário', apenas o 'vanishCam', sem ter um que 'sempre vai
 * junto'." e "Deve ser possível habilitar/desabilitar o Organizar
 * ('Mapa'->'Organizar'), todas as dependência ativadas para que funcione
 * devem ser marcadas."
 *  - Nenhuma funcionalidade é obrigatória: a Conferência de patrimônios virou
 *    uma funcionalidade como as outras; Planta baixa (2D), Fotos, Organizar
 *    e Ver em 3D ficaram separados.
 *  - O que é infraestrutura (banco de dados, configurações, layout, backup,
 *    importar/exportar) é o módulo INTERNO 'base', que vai em qualquer versão
 *    (sem ele não há app para abrir). Os módulos internos 'configMapa'
 *    (Configurações 2D/3D) e 'motor' (motor 3D, catálogo de objetos, três.js)
 *    vão sozinhos quando alguma funcionalidade marcada precisa deles.
 *
 * COMO FUNCIONA (sem import()/fetch, para seguir funcionando em file:///):
 *  - Cada módulo é dono de uma lista de arquivos (scripts do index.html e
 *    "outros" lidos sob demanda: bibliotecas, modelos, texturas, páginas).
 *  - O index.html completo carrega tudo (é o app inteiro). Uma versão
 *    EXPORTADA (js/exportar-app.js) leva um index.html só com as tags dos
 *    módulos dela e js/funcionalidades-ativas.js com a seleção.
 *  - O código nunca depende "na marra" de um módulo opcional: pergunta
 *    ModulosApp.tem(id) (ou testa se o objeto global existe) antes de usar.
 *  - Arquivo NOVO no index.html: coloque o caminho na lista do módulo dele.
 *    Script que não aparece em lista nenhuma é do 'motor'.
 */
(function () {
  'use strict';

  /** Funcionalidades selecionáveis, na ordem da janela de exportação.
   *  `depende` = todas precisam ir junto; `dependeUm` = pelo menos uma delas
   *  (marcar esta marca a 1ª se nenhuma estiver marcada). Marcar uma
   *  funcionalidade marca o que ela pede; desmarcar uma dependência desmarca
   *  quem precisa dela. */
  const FUNCIONALIDADES = [
    { id: 'conferencia', icone: '📋', rotulo: 'Conferência de patrimônios',
      descricao: 'Modo "Conferência de patrimônios": Tabela, Cartões, Buscar e Unificar (a Foto do rodapé vai com esta ou com as Fotos).' },
    { id: 'planta', icone: '📐', rotulo: 'Planta baixa (2D)',
      descricao: 'Mapa › Planta baixa: o editor 2D com paredes, portas, janelas, pisos, objetos, camadas e medidas.' },
    { id: 'fotos', icone: '🖼️', rotulo: 'Fotos do ambiente',
      descricao: 'Mapa › Fotos e a 📦 Caixa: fotos do ambiente, marcações (bolinhas) dos patrimônios nas fotos e o que ainda não tem lugar.' },
    { id: 'organizar', icone: '🗂️', rotulo: 'Organizar', depende: ['planta', 'fotos'],
      descricao: 'Mapa › Organizar: todos os mapas lado a lado (patrimônios, miniatura da planta e fotos), arrastar entre mapas e mesclar. Precisa da Planta baixa e das Fotos.' },
    { id: 'ver3d', icone: '🧊', rotulo: 'Ver em 3D',
      descricao: 'O ambiente em 3D, em primeira pessoa (botão 3D do rodapé e "Ver em 3D").' },
    { id: 'pcs', icone: '🖥️', rotulo: 'PCs montáveis e bancada de hardware', dependeUm: ['ver3d', 'planta'],
      descricao: 'Computadores montáveis peça a peça, simulação do PC, testador de fonte, conectores, sistemas operacionais simulados, impressora e telefonia.' },
    { id: 'office', icone: '📝', rotulo: 'Editor de texto e planilha', dependeUm: ['ver3d', 'planta'],
      descricao: 'Editor de documentos e planilhas: conteúdo das folhas de papel e dos quadros, e os aplicativos de escritório dos PCs simulados.' },
    { id: 'metro', icone: '🚇', rotulo: 'Metrô', dependeUm: ['ver3d', 'planta'],
      descricao: 'Simulador de metrô (rede, trens, estações e mapa).' },
    { id: 'renderRealista', icone: '📸', rotulo: 'Render realista', depende: ['ver3d'],
      descricao: 'Botão "Render" do 3D (traçado de caminhos com BVH, HDRI e denoiser).' },
    { id: 'ruidario', icone: '🔊', rotulo: 'Ruidário (efeitos sonoros)',
      descricao: 'Estúdio de efeitos sonoros: gerador, sintetizador, sequenciador e banco de sons. Sozinho, vira uma tela do rodapé.' },
    { id: 'vanishcam', icone: '📐', rotulo: 'VanishCam',
      descricao: 'Calibração de câmera por pontos de fuga (linhas de referência das fotos). Sozinho, vira uma tela do rodapé.' },
  ];

  /** Módulos INTERNOS: não aparecem para marcar; vão quando precisam. */
  const INTERNOS = [
    { id: 'base', icone: '⚙️', rotulo: 'Base do app', descricao: 'Banco de dados, configurações, layout, backup, importar/exportar, ajuda.' },
    { id: 'configMapa', icone: '🛠️', rotulo: 'Dados e configurações do mapa', descricao: 'Modelo de dados do mapa, câmeras das fotos e preferências 2D/3D, usados pelo Mapa, pelas Fotos e pelo 3D.' },
    { id: 'motor', icone: '🧩', rotulo: 'Motor 3D e catálogo de objetos', descricao: 'three.js, tipos de objeto, modelos e texturas — desenham os objetos no 2D e no 3D.' },
  ];
  /** Quais funcionalidades puxam cada módulo interno ('base' vai sempre). */
  const INTERNOS_PRECISA = {
    configMapa: ['planta', 'fotos', 'organizar', 'ver3d', 'pcs', 'office', 'metro', 'renderRealista'],
    motor: ['planta', 'organizar', 'ver3d', 'pcs', 'office', 'metro', 'renderRealista'],
  };

  /** Arquivos de APOIO (não são funcionalidades em execução; vão só se marcados). */
  const APOIO = [
    { id: 'servidor', icone: '🖧', rotulo: 'Servidor (PHP/Node) para sincronização', padrao: true,
      descricao: 'Pasta server/ (receive.php e receive.js), index.php (abertura rápida em pacotes) e iniciar-servidor.bat para rodar o app com um servidor local. A pasta storage/ (dados recebidos por este servidor) não vai.',
      outros: ['server/', 'index.php', 'iniciar-servidor.bat'] },   /* [322ª] */
    { id: 'exemplos', icone: '🗺️', rotulo: 'Mapas de exemplo', padrao: false,
      descricao: 'Pasta assets/exemplos/ (≈ 33 MB) — mapas para importar e scripts de exemplo.',
      outros: ['assets/exemplos/'] },
    { id: 'pesquisas', icone: '🔎', rotulo: 'Pesquisas de cada rodada', padrao: false,
      descricao: 'Pasta assets/pesquisas/ — anotações e fontes do desenvolvimento.',
      outros: ['assets/pesquisas/'] },
    { id: 'ferramentas', icone: '🛠️', rotulo: 'Ferramentas de geração de modelos (Node)', padrao: false,
      descricao: 'Pasta js/gerador-glb/ — scripts de linha de comando que geram as malhas .js dos modelos.',
      outros: ['js/gerador-glb/'] },
  ];

  /** scripts = caminhos EXATOS das tags <script src> do index.html;
   *  prefixos = começo do caminho; outros = arquivos/pastas (terminadas em "/") lidos sob demanda. */
  const ARQUIVOS = {
    base: {
      scripts: [
        'js/previa-exportacao.js', 'js/personalizar-botoes.js',   // [303ª] pré-visualização do exportador e botões escondidos
        'js/funcionalidades-ativas.js', 'js/console-app.js', 'js/modulos-app.js', 'js/lib/tweenengine.js', 'js/audio.js',
        'js/relogio-mundo.js', 'js/dbmonitor.js', 'js/persistence-state.js', 'js/core/ResilientIndexedDBWatchdog.js',
        'js/db.js', 'js/core/PontosRestauracao.js', 'js/saveindicator.js', 'js/utils.js', 'js/windowmanager.js',
        'js/modulehost.js', 'js/flip.js', 'js/botoeslayout.js', 'js/eventlog.js', 'js/icons.js',
        'js/devicefingerprint.js', 'js/session.js', 'js/geo.js', 'js/perf.js', 'js/history.js', 'js/avatar.js',
        'js/barcode.js', 'js/libloader.js', 'js/cardsystem.js', 'js/cards/object-card.js',
        'js/cards/confirm-card.js', 'js/cards/changelog-card.js', 'js/cards/download-app-card.js',
        'js/arrastar-rolagem.js', 'js/email.js', 'js/autosave.js', 'js/sync.js', 'js/autoexport.js',
        'js/serverprefs.js', 'js/servidor-app.js', 'js/p2p.js', 'js/localbackup.js', 'js/storagestatus.js', 'js/capture.js',
        'js/exportdeps.js', 'js/serverbundles/receive-php-bundle.js', 'js/serverbundles/receive-node-bundle.js',
        'js/core/ArchiveCodec.js', 'js/settings.js', 'js/classicmode.js', 'js/arquivos-app.js', 'js/exportar-app.js', 'js/menu-ajuda.js',
        'js/telas-modulos.js', 'js/importar-modulos.js', 'js/app.js', 'js/bsplayout.js', 'js/infobar.js',
        'js/titulos-opcoes-seletores.js',
      ],
      outros: ['index.html', 'sw.js', 'manifest.json', 'LICENSE', 'README.md', 'css/style.css', 'js/cards/cards.css',
        'js/cards/README.md', 'lib/jszip.min.js', 'lib/quagga.min.js'],
    },
    conferencia: {
      scripts: ['js/table.js', 'js/flashcards.js', 'js/search.js', 'js/unify.js', 'js/verlistasimples.js'],
    },
    fotos: {
      scripts: ['js/photogrid.js', 'js/ambientephotos.js', 'js/ambientephotos-extras.js', 'js/cards/foto-pin-card.js', 'js/foto-json.js'],   // [304ª] + foto com as informações em .json
    },
    organizar: { scripts: ['js/organizeview.js'] },
    planta: {
      scripts: ['js/cards/map-panel-cards.js', 'js/cards/map-dynamic-cards.js', 'js/cotas-2d.js',
        'js/map2d-depth-renderer.js', 'js/piso-custom-edit.js', 'js/mapselection.js', 'js/mapview.js',
        'js/mapview-camadas.js', 'js/mapa2d-utilidades.js', 'js/mapa2d-reedicao-segura.js', 'js/mapa2d-desempenho.js', 'js/empilhar-ao-mover.js',
        'js/camadas-trava.js', 'js/camadas/GridMatrixParser.js', 'js/camadas/LayerTree.js',
        'js/camadas/GroupLayerSettings.js', 'js/camadas/LayerPanelManager.js', 'js/camadas/camadas-estrutura.js', 'js/mover-tudo-junto.js',
        'js/altura-y.js', 'js/colar-imediato.js', 'js/ui-ajustes.js', 'js/agrupar.js',
        'js/bandeja-lateral.js', 'js/camadas-selecao.js', 'js/clipboard-abas.js', 'js/medida-extras.js',
        'js/bezier-editor.js', 'js/parede-pontas.js', 'js/parede-vinculos.js', 'js/parede-uniao.js', 'js/parede-vertices.js', 'js/perpendicular.js',
        'js/mapview-rede-2d.js', 'js/debug-visao-corte-2d.js', 'js/cabletray/ct-draw.js', 'js/importar-arrastando.js'],
    },
    ver3d: {
      scripts: ['js/view3d.js', 'js/view3d-rede.js', 'js/building-baking.js', 'js/subsolo.js', 'js/interacao.js',
        'js/sessao-gravador.js', 'js/atualizacao-incremental-3d.js', 'js/camadas-3d.js', 'js/hud-3d.js',
        'js/sem-texturas.js', 'js/minimapa-3d.js', 'js/trena3d-icons.js', 'js/trena3d.js', 'js/cinema-tour.js', 'js/cinema-diretor-timeline.js', 'js/cinema-render-video.js', 'js/animacao-filme.js', 'js/trilho-editor.js',
        'js/reproducao-3d.js', 'js/filme-construcao.js', 'js/construcao-mapa-pronto.js', 'js/demonstracoes.js', 'js/tela-espera.js', 'js/simulador-corte-3d.js', 'js/config3d-relacoes-corte.js',
        'js/debug-visao-corte.js', 'js/rotulos3d.js', 'js/personagem-recarga.js', 'js/personagem-mapa.js',
        'js/voltar-celular.js'],
      outros: ['css/trena3d.css', 'assets/demos/'],   // [312ª] mapas de demonstração (js/demonstracoes.js)
    },
    configMapa: { scripts: ['js/mapconfig.js', 'js/mapping.js', 'js/objecttypes/camera.js', 'js/mapa-entrada.js'] }, // [303ª] + entrada do Mapa e janela 🗺️ Mapas (js/mapa-entrada.js)
    // configurações 2D/3D, modelo de dados do mapa (Mapping) e câmeras/fotos do mapa (CameraPin)
    motor: {
      scripts: '*', // tudo o que não estiver em outra lista
      outros: ['css/modeler3d.css', 'lib/three.global.js', 'lib/three.module.js', 'lib/RectAreaLightUniformsLib.global.js',
        'lib/codemirror/', 'assets/modelos/', 'assets/texturas/', 'assets/docs/', 'assets/docs/', 'js/data/BandeirasSVG.js', 'assets/biblia/'],   // [320ª] + texto da Bíblia (Almeida Recebida, lido sob demanda)
    },
    pcs: {
      prefixos: ['js/pc/', 'js/bios/', 'js/os-simulators/system-', 'js/os-simulators/os-'],   /* [377ª] + js/bios/ */
      scripts: ['js/core/TerminalEngine.js', 'js/core/PrinterEngine.js', 'js/core/PrintServerManager.js',
        'js/objetos/od-bancada-hardware.js', 'js/objetos/tv-monitor-crt-funcionais.js', 'js/objetos/crt-sistemas-tv.js', 'js/objetos/tv-canal-educativo.js', 'js/objetos/tv-tela-crt-gpu.js', 'js/objetos/crt-estudo-extras.js', 'js/objetos/tv-assistir.js'],   /* [322ª] Canal Saber */   // [314ª] + padrões de vídeo e modo estudo do tubo
      outros: ['js/os-simulators/os-comum.css'],
    },
    office: { prefixos: ['js/os-simulators/app-'], scripts: ['js/escritorio-sozinho.js'] },   // [314ª] + tela inicial do "só os programas de escritório"
    metro: { prefixos: ['js/metro/'], scripts: ['js/objetos/od-empresa-metro.js'] },
    renderRealista: { scripts: ['js/render-realista.js'] },
    ruidario: { prefixos: ['vendor/ruidario/'] },
    vanishcam: { prefixos: ['vendor/vanishcam/'], scripts: ['js/vanishcam-foto.js'] },
  };
  // Ficaram DENTRO do motor (testado na 301ª: são usados pelo próprio 2D/3D, não dá para tirar sem quebrar):
  // o modelador 3D (js/modeler/ — malhas próprias, Texto 3D e piso personalizado usam o Modeler3D) e a documentação
  // embutida (o ObjDocs também é o "estúdio" que desenha as miniaturas dos objetos no 2D, na galeria e na tela de espera).

  const _porId = {};
  FUNCIONALIDADES.forEach((f) => { _porId[f.id] = f; });
  INTERNOS.forEach((f) => { _porId[f.id] = Object.assign({ interno: true }, f); });
  APOIO.forEach((a) => { _porId[a.id] = Object.assign({ apoio: true }, a); });
  const ehFunc = (id) => FUNCIONALIDADES.some((f) => f.id === id);

  /** Módulo dono de um caminho (relativo à raiz do app, com "/"). */
  function classificar(caminho) {
    const c = String(caminho || '').replace(/^\.\//, '');
    for (const id of Object.keys(ARQUIVOS)) {
      if (id === 'motor') continue;
      const a = ARQUIVOS[id];
      if (Array.isArray(a.scripts) && a.scripts.includes(c)) return id;
      if ((a.outros || []).some((o) => (o.endsWith('/') ? c.startsWith(o) : c === o))) return id;
      if ((a.prefixos || []).some((p) => c.startsWith(p))) return id;
    }
    if ((ARQUIVOS.motor.outros || []).some((o) => (o.endsWith('/') ? c.startsWith(o) : c === o))) return 'motor';
    return 'motor';
  }

  /** Fecha a seleção pelas dependências (marcar uma marca o que ela pede) e
   *  acrescenta os módulos internos necessários. Devolve um Set. */
  function resolver(ids) {
    const s = new Set((ids || []).filter((id) => ehFunc(id)));
    let mudou = true;
    while (mudou) {
      mudou = false;
      for (const id of [...s]) {
        const f = _porId[id];
        (f.depende || []).forEach((d) => { if (!s.has(d)) { s.add(d); mudou = true; } });
        if (f.dependeUm && !f.dependeUm.some((d) => s.has(d))) { s.add(f.dependeUm[0]); mudou = true; }
      }
    }
    s.add('base');
    Object.entries(INTERNOS_PRECISA).forEach(([interno, quem]) => { if (quem.some((q) => s.has(q))) s.add(interno); });
    return s;
  }

  /** Desmarcar `id`: tira também quem depende dele (direta ou indiretamente). */
  function semDependentes(ids, id) {
    const s = new Set(ids); s.delete(id);
    let mudou = true;
    while (mudou) {
      mudou = false;
      for (const x of [...s]) {
        const f = _porId[x]; if (!f || !ehFunc(x)) continue;
        if ((f.depende || []).some((d) => !s.has(d)) || (f.dependeUm && !f.dependeUm.some((d) => s.has(d)))) { s.delete(x); mudou = true; }
      }
    }
    return s;
  }

  // Seleção ativa: a versão exportada define window.FUNCIONALIDADES_ATIVAS
  // (ver js/funcionalidades-ativas.js); o app completo tem todas.
  // [303ª] na pré-visualização do exportador (js/previa-exportacao.js) vale a seleção da prévia
  const previa = window.__PREVIA_EXPORTACAO || null;
  const definidas = previa ? previa.funcs : (Array.isArray(window.FUNCIONALIDADES_ATIVAS) ? window.FUNCIONALIDADES_ATIVAS : null);
  const ATIVAS = resolver(definidas || FUNCIONALIDADES.map((f) => f.id));

  /** Objeto global declarado com `const` num <script> clássico não vira
   *  propriedade de window — este teste enxerga os dois casos. */
  function global(nome) {
    if (window[nome] !== undefined) return window[nome];
    try { return Function('return typeof ' + nome + ' !== "undefined" ? ' + nome + ' : undefined')(); } catch (e) { return undefined; }
  }

  const tem = (id) => ATIVAS.has(id);
  window.ModulosApp = {
    FUNCIONALIDADES, INTERNOS, APOIO, ARQUIVOS,
    /** true = versão recortada (exportada com parte das funcionalidades). */
    recortado: !!definidas && FUNCIONALIDADES.some((f) => !ATIVAS.has(f.id)),
    ativas: () => [...ATIVAS].filter(ehFunc),
    tem,
    info: (id) => _porId[id] || null,
    ehFuncionalidade: ehFunc,
    classificar, resolver, semDependentes, global,
    /** [302ª] modos de operação possíveis nesta versão: 'conferencia' (Tabela/Cartões/Buscar) e 'mapeamento'
     *  (Mapa/Fotos/3D). Com nenhum dos dois (ex.: só o Ruidário), o app fica no modo 'ferramentas'. */
    temConferencia: () => tem('conferencia'),
    temMapeamento: () => tem('planta') || tem('fotos') || tem('ver3d'),
    /** [303ª] a versão guarda patrimônios/mapas/fotos (Conferência, Planta, Fotos ou 3D)? Só com o Ruidário e/ou o
     *  VanishCam, não — as Configurações escondem o que é desses dados (catálogo, backup automático, identificação…). */
    temDados: () => tem('conferencia') || tem('planta') || tem('fotos') || tem('ver3d'),
    /** [303ª] arquivo de apoio marcado na exportação (ex.: 'servidor'). App completo e versões de antes da 303ª
     *  (sem window.APOIO_ATIVOS): todos. */
    temApoio: (id) => (previa ? previa.apoio.includes(id) : (!definidas || !Array.isArray(window.APOIO_ATIVOS) || window.APOIO_ATIVOS.includes(id))),
    /** [303ª] true dentro da pré-visualização do exportador (iframe). */
    previa: !!previa,
  };

  // Marca o <html> (CSS esconde o que é de um módulo ausente: html.sem-<id> .so-<id>).
  try {
    FUNCIONALIDADES.forEach((f) => { if (!ATIVAS.has(f.id)) document.documentElement.classList.add('sem-' + f.id.toLowerCase()); });
    if (!window.ModulosApp.temMapeamento()) document.documentElement.classList.add('sem-mapeamento');
    if (!tem('motor')) document.documentElement.classList.add('sem-motor');
    // [303ª] "As opções das 'configurações do app' devem ser de acordo com os recursos disponíveis também." (css/style.css)
    const MA = window.ModulosApp, cl = document.documentElement.classList;
    if (!MA.temDados()) cl.add('sem-dados');
    if (!MA.temDados() || !MA.temApoio('servidor')) cl.add('sem-servidor');
    if (!(MA.temConferencia() && MA.temMapeamento())) cl.add('um-modo');
    if (!tem('conferencia') && !tem('fotos')) cl.add('sem-captura');   // [302ª] sem Planta e sem 3D: some o que é dos mapas em texto (.txt), etc.
  } catch (e) { /* sem DOM: segue */ }
})();
