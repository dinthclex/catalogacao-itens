/* js/objetos/madeiras-361.js — [361ª, lote F] MADEIRAS: 24 ESPÉCIES/CHAPAS NA BIBLIOTECA DE MATERIAIS, AS ÁRVORES COMO OBJETOS, PEÇAS DE MADEIRA
 * (PRANCHA/TÁBUA MACHO-FÊMEA, SARRAFO, CAIBRO, RIPA, TERÇA, VIGA, TORA, CHAPAS) E O MODO ESTUDO DAS MADEIRAS (window.Madeiras361).
 *
 * Pedido (verbatim): "Madeiras: tipos ipê, maçaranduba, jequitibá-rosa, garapa, angelim, cumaru, roxinho, freijó, peroba mica, cedro, itaúba,
 * madeira nobre, compensado, MDF, MDP, pinus, carvalho, nogueira, castanheiro-europeu, faia, oliveira, cerejeira, freixo. Cada uma com sua
 * textura, que deve estar na biblioteca de materiais, e objetos no catálogo. As árvores também devem ser objetos do catálogo. Deve haver um modo
 * estudo: coleta, corte, história, reflorestamento, regiões (como o Cedro do Líbano). Também prancha macho-fêmea, sarrafos, caibros, ripas, terças."
 *
 * O QUE FAZ
 *  • ESPECIES: os dados de cada madeira (nome científico, família, densidade aparente aproximada a 12 % de umidade, cores do cerne e do
 *    alburno, desenho dos veios, onde ocorre, usos, situação de conservação, coleta, história, reflorestamento e a forma da árvore adulta).
 *    Inclui o Cedro-do-líbano (Cedrus libani) ao lado do cedro brasileiro (Cedrela fissilis), por causa do exemplo do pedido.
 *  • BIBLIOTECA DE MATERIAIS (js/objetos/biblioteca-materiais.js › 🪵 Madeiras): as 24 entram como materiais 'bib:mad361-<id>' (o carvalho, a
 *    nogueira, o pinus e o compensado que já estavam continuam com os ids antigos), com desenhos novos: veios retos, anéis marcados, raios
 *    (carvalho), figurado (oliveira), fibras (MDF), partículas (MDP) e lâminas (compensado). Qualquer objeto pode usar.
 *  • OBJETOS: "Árvore (madeiras)" — um modelo por espécie, na altura adulta típica (a Forma redimensiona); "Peça de madeira" — tábua/assoalho/
 *    lambri/prancha macho-fêmea (perfil com macho e fêmea de verdade), tábua, deck, sarrafo, caibro, ripa, terça, viga, pontalete, tora (anéis
 *    no topo) e chapas de compensado, MDF e MDP; o campo "Espécie" troca a madeira (textura em metros). A "Madeira de telhado" e a "Estrutura de
 *    cobertura" (lote E) ganham o mesmo campo.
 *  • MODO ESTUDO (🔬 no painel e na 📖 Documentação): A árvore · Madeira (anéis, cerne e alburno) · Coleta e manejo · Corte e peças ·
 *    História · Reflorestamento · Regiões (mapa-múndi com as áreas de ocorrência), com roteiro guiado e voz opcional.
 * Valores de densidade e altura são médias aproximadas de literatura (variam com a procedência); o texto diz isso.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  /* pontos de ocorrência [lon, lat] */
  const R = { amz: [-62, -4], para: [-52, -4], amapa: [-52, 1], acre: [-69, -9], ro: [-63, -11], mt: [-56, -12], cerr: [-48, -15], caat: [-40, -8], ba: [-39.5, -14], es: [-40.5, -19.5], mg: [-44, -19], rj: [-43, -22], sp: [-47.5, -22.5], pr: [-51, -25], sc: [-50, -27], rs: [-53, -29], py: [-56, -24], ar: [-58, -27], bo: [-64, -16], pe: [-75, -9], gui: [-58, 5], ve: [-64, 6], ca: [-84, 10], mx: [-92, 17],
    eua_le: [-80, 37], eua_ce: [-90, 40], eua_se: [-84, 32], can: [-76, 45], pt: [-8, 40], es_: [-4, 40], fr: [2, 47], it: [12, 43], de: [10, 51], uk: [-2, 53], pl: [19, 52], bal: [21, 43], gr: [22, 39], tr: [33, 39], lb: [35.9, 34.2], sy: [36.5, 35.5], ma: [-6, 33], tn: [9, 35], cau: [44, 42], ir: [53, 36], asi: [70, 40] };
  /* [id, nome, científico, família, tipo, cerne, alburno, densidade kg/m³, desenho, rugosidade, forma da árvore, altura adulta (m), cor da copa, cor da flor, cor do tronco, regiões, texto da região,
      usos, conservação, coleta, história [[ano, fato]], reflorestamento {ciclo (anos) e texto}] */
  const E = [
    ['ipe', 'Ipê', 'Handroanthus spp. (ipê-amarelo, ipê-roxo…)', 'Bignoniaceae', 'nativa', 0x6b4a2b, 0xd9c9a3, 1050, 'veiosRetos', 0.5, 'florida', 20, 0x5d7f2c, 0xf2c400, 0x5a4a3c,
      ['amz', 'para', 'cerr', 'caat', 'mg', 'sp', 'ba', 'bo', 'py'], 'Amazônia, Cerrado, Caatinga e Mata Atlântica; também em outros países da América tropical.',
      'Decks, pisos, pergolados, estruturas externas, pontes, cabos de ferramenta — muito dura e durável ao tempo.',
      'Desde a decisão da CoP19 da CITES (2022), os gêneros do ipê (Handroanthus, Tabebuia, Roseodendron) estão no Apêndice II — exportar exige licença (no Brasil, do Ibama). Alvo frequente de extração ilegal.',
      'Árvores esparsas na floresta: entra só por plano de manejo (corte seletivo, inventário árvore a árvore) e rastreio da tora até o pátio.',
      [[1500, 'Usada por povos indígenas em arcos (o nome "ipê" vem do tupi: "árvore de casca grossa").'], [1960, 'Floração em agosto–setembro vira símbolo das cidades do Cerrado; o ipê-amarelo é tido popularmente como a flor do Brasil.'], [2000, 'O deck de ipê vira produto de exportação para EUA e Europa.'], [2024, 'Entra em vigor a listagem do ipê no Apêndice II da CITES.']],
      { ciclo: 30, txt: 'Crescimento lento (algumas dezenas de anos até o corte). Plantios comerciais são raros; as mudas são muito usadas em restauração e arborização urbana.' }],
    ['macaranduba', 'Maçaranduba', 'Manilkara huberi', 'Sapotaceae', 'nativa', 0x7a2e22, 0xcdb08c, 1100, 'veiosRetos', 0.5, 'arredondada', 35, 0x3f6b2a, null, 0x4f3a30,
      ['amz', 'para', 'amapa', 'gui'], 'Amazônia (Pará, Amapá, Amazonas) e Guianas.',
      'Estruturas pesadas, vigas, dormentes, pontes, decks e mourões. Pesada, vermelho-escura; racha se secar rápido.',
      'Não está em listas de ameaça globais, mas depende do manejo legal (DOF / Sinaflor no Brasil).',
      'Corte seletivo em plano de manejo; tora pesada (afunda na água) — vai por estrada, não por flutuação.',
      [[1900, 'O látex (balata) foi extraído na Amazônia para correias e bolas de golfe.'], [1970, 'Ganha mercado como madeira estrutural em pontes e cais.']],
      { ciclo: 35, txt: 'Lenta; regeneração natural na floresta manejada. Ciclos de corte de 25–35 anos na mesma área (manejo florestal sustentável na Amazônia).' }],
    ['jequitiba', 'Jequitibá-rosa', 'Cariniana legalis', 'Lecythidaceae', 'nativa', 0xc98a6b, 0xe3c7a8, 560, 'veios', 0.6, 'umbela', 40, 0x4a7a33, null, 0x6b5a4a,
      ['sp', 'rj', 'mg', 'es', 'ba', 'pr'], 'Mata Atlântica (do sul da Bahia ao Paraná) — uma das maiores árvores do bioma.',
      'Historicamente: móveis, lambris, forros, lâminas e compensados; madeira leve, rosada, fácil de trabalhar.',
      'Ameaçada (listas nacionais de flora ameaçada); exploração muito restrita — hoje vale mais em pé.',
      'Hoje praticamente fora do mercado legal de madeira nativa; árvores em parques são protegidas.',
      [[1900, 'Derrubado em massa na expansão do café em SP e MG.'], [1970, 'O "Patriarca" de Vassununga (SP), com idade estimada em milhares de anos (as estimativas variam), vira símbolo da Mata Atlântica.']],
      { ciclo: 60, txt: 'Crescimento moderado; usado em restauração da Mata Atlântica (espécie de final de sucessão). Não há ciclo comercial prático.' }],
    ['garapa', 'Garapa', 'Apuleia leiocarpa', 'Fabaceae', 'nativa', 0xc89a4a, 0xe8d6a8, 830, 'veiosRetos', 0.55, 'arredondada', 25, 0x5a8a32, null, 0x8a7a64,
      ['amz', 'mt', 'ba', 'mg', 'sp', 'pr', 'rs', 'ar'], 'Ampla: Amazônia, Mata Atlântica e Sul do Brasil, até a Argentina.',
      'Pisos, decks, esquadrias, carrocerias, tacos — amarelo-dourada que escurece ao sol.',
      'Vulnerável em partes da área de ocorrência; exploração legal por manejo.',
      'Corte seletivo; secagem cuidadosa (tende a rachar).', [[1950, 'Popular em tacos e assoalhos de casas no Sul e Sudeste.']],
      { ciclo: 30, txt: 'Crescimento moderado; usada em reflorestamentos mistos.' }],
    ['angelim', 'Angelim', 'Dinizia excelsa (angelim-vermelho) e Hymenolobium spp. (angelim-pedra)', 'Fabaceae', 'nativa', 0x8a4a35, 0xd4b48c, 1050, 'veiosRetos', 0.55, 'umbela', 50, 0x47712f, null, 0x7a6a5a,
      ['amz', 'para', 'amapa', 'gui'], 'Amazônia (sobretudo a oriental) e Guianas.',
      'Estruturas, vigas, pontes, dormentes, construção naval e pesada.',
      'Exploração legal por manejo; árvores gigantes protegidas em unidades de conservação.',
      'Corte seletivo; a tora é enorme — transporte com carregadeira e caminhão de tora.',
      [[2019, 'Pesquisadores medem um angelim-vermelho de cerca de 88 m no vale do Jari (Amapá/Pará), a árvore mais alta conhecida da Amazônia.']],
      { ciclo: 35, txt: 'Lenta; emergente (passa acima do dossel). Regeneração natural na floresta manejada.' }],
    ['cumaru', 'Cumaru', 'Dipteryx odorata', 'Fabaceae', 'nativa', 0x8b5e34, 0xd8c09a, 1070, 'veiosRetos', 0.5, 'arredondada', 30, 0x4b7a2d, 0xd98ad0, 0x7a6450,
      ['amz', 'para', 'acre', 'ro', 've', 'gui'], 'Amazônia e norte da América do Sul.',
      'Decks, pisos, escadas, estruturas — substituto frequente do ipê.',
      'Exploração legal por manejo; muito procurado depois da restrição ao ipê.',
      'Corte seletivo; as sementes (fava-tonka, com cumarina) também são coletadas.',
      [[1820, 'A cumarina é isolada da fava-tonka (semente do cumaru) — base de perfumes.'], [2010, 'Cresce a exportação de decks de cumaru.']],
      { ciclo: 30, txt: 'Lenta; plantada em sistemas agroflorestais pelas sementes.' }],
    ['roxinho', 'Roxinho', 'Peltogyne spp.', 'Fabaceae', 'nativa', 0x6b2d4a, 0xd8c4a4, 950, 'veiosRetos', 0.45, 'arredondada', 30, 0x4f7a34, null, 0x6a5a4e,
      ['amz', 'para', 'mt', 'gui'], 'Amazônia e Guianas ("purpleheart").',
      'Marchetaria, pisos, cabos, tornearia, instrumentos — roxa (escurece com a luz).',
      'Exploração legal por manejo.', 'Corte seletivo.', [[1900, 'Exportada como "purpleheart" para marchetaria e tacos de bilhar.']],
      { ciclo: 35, txt: 'Lenta; regeneração natural.' }],
    ['freijo', 'Freijó', 'Cordia goeldiana', 'Boraginaceae', 'nativa', 0xa8865a, 0xd7c19a, 590, 'veios', 0.6, 'arredondada', 25, 0x5a8a3a, 0xf5f0e0, 0x8a7a68,
      ['para', 'amz'], 'Amazônia oriental (Pará).',
      'Móveis finos, lambris, barcos, lâminas — dourado, leve e estável.',
      'Exploração legal; plantada em sistemas agroflorestais.', 'Corte seletivo ou de plantios.', [[1960, 'Torna-se madeira de móveis de design brasileiros.']],
      { ciclo: 20, txt: 'Crescimento relativamente rápido para uma nativa; bom candidato a plantio comercial.' }],
    ['peroba', 'Peroba-mica', 'Aspidosperma spp. (grupo das perobas; "peroba-mica" é nome comercial regional)', 'Apocynaceae', 'nativa', 0xc8a06a, 0xe2cfa6, 780, 'veios', 0.55, 'arredondada', 30, 0x557c33, null, 0x6f6456,
      ['pr', 'sp', 'mg', 'ba', 'py'], 'Mata Atlântica do interior (Paraná, São Paulo, Minas) e Paraguai.',
      'Vigas, tacos, esquadrias, móveis rústicos (madeira de demolição muito procurada).',
      'A peroba-rosa (A. polyneuron) está ameaçada; o mercado usa muito madeira de demolição.',
      'Hoje sobretudo reaproveitamento de demolição.', [[1930, 'As florestas de peroba do norte do Paraná viram fazendas de café; a madeira vai para casas e ferrovias.']],
      { ciclo: 50, txt: 'Lenta; usada em restauração.' }],
    ['cedro', 'Cedro (cedro-rosa)', 'Cedrela fissilis', 'Meliaceae', 'nativa', 0xb5704a, 0xdcc0a0, 530, 'veios', 0.6, 'arredondada', 30, 0x5d8f35, null, 0x7a6a58,
      ['amz', 'mg', 'sp', 'pr', 'sc', 'rs', 'ba', 'ar', 'bo'], 'América do Sul tropical e subtropical (Mata Atlântica, Amazônia).',
      'Móveis, esquadrias, instrumentos musicais, caixas de charuto, entalhe — aromática, leve.',
      'As populações neotropicais de Cedrela estão no Apêndice II da CITES (decisão de 2019).',
      'Corte seletivo; plantios sofrem com a broca-do-cedro (Hypsipyla).', [[1700, 'Madeira de altares e imagens barrocas entalhadas.']],
      { ciclo: 25, txt: 'Moderado; plantio puro é atacado pela broca — melhor em consórcio com outras espécies.' }],
    ['cedro-libano', 'Cedro-do-líbano', 'Cedrus libani', 'Pinaceae', 'exotica', 0xb08a5c, 0xe0cba4, 560, 'aneis', 0.6, 'camadas', 30, 0x2f5a3a, null, 0x5a4e46,
      ['lb', 'sy', 'tr'], 'Montanhas do Líbano, oeste da Síria e montes Tauro (Turquia).',
      'Templos, palácios e navios na Antiguidade; resina aromática. Hoje praticamente não é explorado.',
      'Florestas remanescentes protegidas; o vale de Qadisha e a Floresta dos Cedros de Deus são Patrimônio Mundial da UNESCO (1998).',
      'Não há coleta comercial no Líbano; sementes coletadas para viveiros de reflorestamento.',
      [[-2100, 'Na Epopeia de Gilgamesh, a "Floresta de Cedros" é guardada por Humbaba.'], [-950, 'Fenícios fornecem cedro para o Templo de Jerusalém; madeira de navios e palácios do Egito à Mesopotâmia.'], [1943, 'O cedro vai para o centro da bandeira do Líbano independente.'], [1998, 'Qadisha e a Floresta dos Cedros de Deus entram na lista do Patrimônio Mundial.']],
      { ciclo: 80, txt: 'Muito lento. Programas de reflorestamento no Líbano plantam mudas em encostas altas; o aquecimento do clima empurra a espécie para cima.' }],
    ['itauba', 'Itaúba', 'Mezilaurus itauba', 'Lauraceae', 'nativa', 0x7a6a3a, 0xc8b88c, 950, 'veiosRetos', 0.5, 'arredondada', 30, 0x4a7530, null, 0x6a5d4f,
      ['amz', 'para', 'mt', 'ro'], 'Amazônia.',
      'Cascos de barcos, estruturas, dormentes, pontes e esquadrias — resiste à água e a cupins.',
      'Vulnerável; exploração por manejo.', 'Corte seletivo.', [[1800, 'Madeira tradicional dos estaleiros ribeirinhos da Amazônia.']],
      { ciclo: 35, txt: 'Lenta; regeneração natural.' }],
    ['nobre', 'Madeira nobre (mogno/jacarandá — categoria)', 'categoria comercial: ex.: mogno (Swietenia macrophylla), jacarandá-da-bahia (Dalbergia nigra), imbuia (Ocotea porosa)', 'várias', 'categoria', 0x5a2e1e, 0xc9a17a, 700, 'veios', 0.4, null, 0, 0, null, 0,
      ['amz', 'ba', 'pr', 'sc', 'ca'], 'Depende da espécie (mogno na Amazônia e América Central; jacarandá na Mata Atlântica; imbuia no Sul).',
      'Móveis finos, instrumentos, revestimentos — "nobre" é rótulo de mercado: bonita, estável e durável.',
      'Mogno no Apêndice II da CITES; jacarandá-da-bahia no Apêndice I (comércio internacional proibido).',
      'Muito restrita; boa parte vem de reaproveitamento ou de plantios.', [[1700, 'Mogno vira a madeira dos móveis ingleses.'], [1992, 'Jacarandá-da-bahia vai para o Apêndice I da CITES.']],
      { ciclo: 40, txt: 'Mogno-africano (Khaya) é plantado no Brasil como alternativa.' }],
    ['compensado', 'Compensado', 'lâminas de pinus, eucalipto ou virola coladas em camadas cruzadas', 'chapa', 'industrial', 0xd1ad7e, 0xd1ad7e, 550, 'laminas', 0.7, null, 0, 0, null, 0,
      ['pr', 'sc', 'rs'], 'Indústria concentrada no Sul do Brasil (pinus) e no Norte (virola e outras).',
      'Fôrmas de concreto, móveis, caixas, embalagens, pisos de caminhão; o naval resiste à água.',
      'Depende da origem das lâminas (de plantio = reflorestamento).', 'Toras laminadas no torno desenrolador (lâminas de 1–3 mm).',
      [[1865, 'Patente americana de madeira laminada colada.'], [1930, 'Colas sintéticas tornam o compensado à prova d\'água (naval).']],
      { ciclo: 15, txt: 'Vem de plantios de pinus/eucalipto.' }],
    ['mdf', 'MDF', 'Medium Density Fiberboard — fibras de pinus/eucalipto + resina, prensadas a quente', 'chapa', 'industrial', 0xb8946a, 0xb8946a, 750, 'fibras', 0.65, null, 0, 0, null, 0,
      ['pr', 'sc', 'rs', 'sp', 'mg'], 'Fábricas no Sul e Sudeste, ao lado dos plantios.',
      'Móveis planejados (com melamina), portas, painéis usinados; bordas lisas para pintar e fresar.',
      'Feito de reflorestamento.', 'Cavacos → desfibrador → fibras secas com resina → colchão → prensa contínua.',
      [[1965, 'Primeiras fábricas de MDF nos EUA.'], [1997, 'Primeira fábrica de MDF no Brasil.']], { ciclo: 7, txt: 'Eucalipto (≈ 7 anos) e pinus (≈ 15) de plantio.' }],
    ['mdp', 'MDP', 'Medium Density Particleboard — partículas em 3 camadas (finas nas faces, grossas no miolo)', 'chapa', 'industrial', 0xc6a77a, 0xc6a77a, 630, 'particulas', 0.7, null, 0, 0, null, 0,
      ['pr', 'sc', 'rs', 'sp', 'mg'], 'Fábricas no Sul e Sudeste.',
      'Móveis retos (laterais, prateleiras, tampos) com melamina — mais barato que o MDF; não serve para usinar formas.',
      'Feito de reflorestamento e resíduos de serraria.', 'Picador → partículas classificadas → 3 camadas → prensa.',
      [[1940, 'Aglomerado na Alemanha do pós-guerra.'], [2000, 'O MDP substitui o aglomerado antigo nos móveis seriados.']], { ciclo: 7, txt: 'Eucalipto e pinus de plantio.' }],
    ['pinus', 'Pinus', 'Pinus elliottii e P. taeda', 'Pinaceae', 'plantada', 0xdcb57e, 0xead2a4, 480, 'aneis', 0.7, 'conica', 25, 0x2e5b34, null, 0x6a4a36,
      ['pr', 'sc', 'rs', 'sp', 'eua_se'], 'Originário do sudeste dos EUA; plantado no Sul e Sudeste do Brasil.',
      'Construção leve, fôrmas, pallets, móveis, chapas (MDF/MDP/compensado), papel e celulose; precisa de tratamento (autoclave) para uso externo.',
      'Espécie exótica plantada; pode virar invasora em campos nativos.', 'Corte raso do talhão com harvester e forwarder, e replantio.',
      [[1950, 'Incentivos fiscais aos plantios de pinus no Sul do Brasil.']], { ciclo: 18, txt: 'Rápido: desbastes a partir de ~8 anos e corte final entre 15 e 25 anos.' }],
    ['carvalho', 'Carvalho', 'Quercus robur (europeu) e Q. alba (branco americano)', 'Fagaceae', 'exotica', 0xb98b5a, 0xdcc7a4, 720, 'raios', 0.6, 'arredondada', 25, 0x4f7f34, null, 0x5e544a,
      ['uk', 'fr', 'de', 'pl', 'bal', 'eua_le', 'eua_ce'], 'Europa e leste da América do Norte.',
      'Barris de vinho e uísque, assoalhos, móveis, vigas, navios — raios medulares bem visíveis no corte radial.',
      'Comum; manejo florestal antigo na Europa.', 'Corte seletivo e regeneração; toras nobres vão para lâminas e barris.',
      [[1500, 'Navios de guerra europeus consomem florestas inteiras de carvalho.'], [1805, 'O HMS Victory, de carvalho, lutou em Trafalgar.']], { ciclo: 120, txt: 'Muito lento: 100–150 anos até o corte para madeira de qualidade.' }],
    ['nogueira', 'Nogueira', 'Juglans regia (europeia) e J. nigra (negra americana)', 'Juglandaceae', 'exotica', 0x5e3c26, 0xd3bd9a, 640, 'veios', 0.5, 'arredondada', 20, 0x4e7a32, null, 0x5d554e,
      ['fr', 'it', 'tr', 'asi', 'eua_ce', 'eua_le'], 'Europa, Ásia Central e América do Norte.',
      'Móveis finos, coronhas, painéis de carros, lâminas.', 'Comum; muito plantada também pelas nozes.', 'Corte seletivo; raízes e nós dão lâminas figuradas.',
      [[1600, 'Móveis renascentistas de nogueira na Itália e na França.']], { ciclo: 60, txt: 'Moderado; plantios para nozes e madeira.' }],
    ['castanheiro', 'Castanheiro-europeu', 'Castanea sativa', 'Fagaceae', 'exotica', 0xa8794a, 0xd8c4a0, 580, 'veios', 0.6, 'arredondada', 25, 0x55803a, 0xe8e0a0, 0x6a5e52,
      ['pt', 'es_', 'fr', 'it', 'gr', 'tr', 'cau'], 'Sul da Europa, Ásia Menor e Cáucaso.',
      'Vigas, estacas, barris, móveis rústicos — resiste ao tempo; além das castanhas.',
      'Afetado por doenças (cancro do castanheiro e doença da tinta).', 'Talhadia: corta-se rente e a cepa rebrota.',
      [[100, 'Romanos espalham o castanheiro pela Europa.'], [1900, 'O cancro do castanheiro devasta castanhais.']], { ciclo: 20, txt: 'Na talhadia, rebrota e é cortado de novo a cada ~15–25 anos.' }],
    ['faia', 'Faia', 'Fagus sylvatica', 'Fagaceae', 'exotica', 0xd8b48a, 0xe6cfae, 710, 'veios', 0.55, 'oval', 30, 0x4f8a36, null, 0x8a8a84,
      ['de', 'fr', 'pl', 'uk', 'bal'], 'Europa Central e Ocidental.',
      'Cadeiras de madeira curvada a vapor, brinquedos, utensílios, compensado, pisos.', 'Comum; dominante em muitas florestas europeias.', 'Corte seletivo e regeneração natural.',
      [[1859, 'A cadeira Thonet nº 14, de faia curvada a vapor, vira um dos móveis mais vendidos da história.']], { ciclo: 100, txt: 'Lento: 80–140 anos.' }],
    ['oliveira', 'Oliveira', 'Olea europaea', 'Oleaceae', 'exotica', 0xc9b07a, 0xe2d4ae, 900, 'figurado', 0.45, 'oliveira', 8, 0x7f9a6e, 0xf4f1dc, 0x7a7266,
      ['pt', 'es_', 'it', 'gr', 'tr', 'lb', 'ma', 'tn'], 'Bacia do Mediterrâneo.',
      'Utensílios de cozinha, tábuas, tornearia, peças decorativas — veios figurados escuros.', 'Comum; a madeira vem de podas e árvores improdutivas.', 'Podas e substituição de árvores velhas dos olivais.',
      [[-3000, 'Domesticada no Mediterrâneo oriental.'], [2000, 'Há oliveiras com idade estimada em mais de mil anos ainda produzindo.']], { ciclo: 50, txt: 'Lenta; a árvore vale pela azeitona — a madeira é subproduto.' }],
    ['cerejeira', 'Cerejeira', 'Prunus avium / P. serotina; no Brasil também a cerejeira-amburana (Amburana cearensis)', 'Rosaceae', 'exotica', 0xa45a38, 0xdcc0a0, 600, 'veios', 0.5, 'arredondada', 20, 0x55853a, 0xf6d2dc, 0x6e4a44,
      ['de', 'fr', 'uk', 'eua_le', 'caat', 'mg'], 'Europa e América do Norte; a amburana, no Nordeste e Centro do Brasil.',
      'Móveis, marcenaria fina; a amburana dá barris de cachaça.', 'Comum (Prunus); a amburana está ameaçada.', 'Corte seletivo; Prunus também de pomares.',
      [[1700, 'Móveis coloniais americanos de black cherry.']], { ciclo: 60, txt: 'Moderado.' }],
    ['freixo', 'Freixo', 'Fraxinus excelsior', 'Oleaceae', 'exotica', 0xe0c9a0, 0xece0c4, 690, 'aneis', 0.55, 'oval', 30, 0x5a8f3c, null, 0x8a857c,
      ['uk', 'fr', 'de', 'pl', 'bal', 'tr'], 'Europa.',
      'Cabos de ferramentas, tacos de hóquei, raquetes, remos, carrocerias de carro — elástico e resistente a impacto.',
      'Ameaçado pela "morte do freixo" (fungo Hymenoscyphus fraxineus), que se espalhou pela Europa desde os anos 1990.', 'Corte seletivo; árvores doentes são retiradas.',
      [[1000, 'Lanças e cabos medievais.'], [1990, 'Começa a "morte do freixo" na Polônia; chega ao Reino Unido em 2012.']], { ciclo: 70, txt: 'Moderado; a seleção de árvores resistentes ao fungo é a esperança.' }],
  ];
  const ESP = {}; E.forEach((a) => { const [id, nome, cient, fam, tipo, cerne, alburno, dens, des, rug, forma, alt, copa, flor, tronco, reg, regTxt, usos, cons, coleta, hist, reflor] = a;
    ESP[id] = { id, nome, cient, fam, tipo, cerne, alburno, dens, des, rug, forma, alt, copa, flor, tronco, reg, regTxt, usos, cons, coleta, hist, reflor }; });
  const BIB_ANTIGO = { carvalho: 'carvalho', nogueira: 'nogueira', pinus: 'pinus', compensado: 'compensado' };
  const bibId = (id) => BIB_ANTIGO[id] || ('mad361-' + id);
  const hexCss = (c) => '#' + (c >>> 0).toString(16).padStart(6, '0');

  /* ─────────── desenhos (tons de cinza para a biblioteca; linhas AO LONGO do x do canvas) ─────────── */
  const DES = {
    veiosRetos(g, N, r) { g.fillStyle = '#e8e8e8'; g.fillRect(0, 0, N, N); for (let y = 0; y < N; y++) { const v = 196 + Math.sin(y * 0.6 + Math.sin(y * 0.05) * 3) * 16 + (r() * 16 - 8) | 0; g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; g.fillRect(0, y, N, 1); }
      for (let i = 0; i < 260; i++) { const v = 150 + r() * 40 | 0; g.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',0.5)'; g.fillRect(r() * N, r() * N, 6 + r() * 30, 1); } },
    aneis(g, N, r) { g.fillStyle = '#ececec'; g.fillRect(0, 0, N, N); for (let k = 0; k < 9; k++) { const y0 = (k + r() * 0.4) * N / 9, a = 4 + r() * 8; g.strokeStyle = 'rgba(120,120,120,0.55)'; g.lineWidth = 2 + r() * 3; g.beginPath(); for (let x = 0; x <= N; x += 4) { const y = y0 + Math.sin(x / N * Math.PI * 2 + k) * a; if (x) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke(); g.lineWidth = 6 + r() * 6; g.strokeStyle = 'rgba(170,170,170,0.25)'; g.stroke(); } },
    raios(g, N, r) { DES.veiosRetos(g, N, r); for (let i = 0; i < 90; i++) { const v = 240 + r() * 15 | 0; g.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',0.7)'; g.fillRect(r() * N, r() * N, 8 + r() * 26, 2 + r() * 3); } },
    figurado(g, N, r) { g.fillStyle = '#ededed'; g.fillRect(0, 0, N, N); for (let k = 0; k < 14; k++) { g.strokeStyle = 'rgba(70,60,50,' + (0.2 + r() * 0.4) + ')'; g.lineWidth = 1 + r() * 4; g.beginPath(); let y = r() * N; g.moveTo(0, y); for (let x = 0; x <= N; x += 8) { y += (r() - 0.5) * 14 + Math.sin(x * 0.03 + k) * 3; g.lineTo(x, y); } g.stroke(); } },
    fibras(g, N, r) { g.fillStyle = '#e2e2e2'; g.fillRect(0, 0, N, N); for (let i = 0; i < 7000; i++) { const v = 185 + r() * 70 | 0; g.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',0.45)'; g.fillRect(r() * N, r() * N, 1 + r() * 3, 1); } },
    particulas(g, N, r) { g.fillStyle = '#dedede'; g.fillRect(0, 0, N, N); for (let i = 0; i < 2600; i++) { const v = 150 + r() * 100 | 0; g.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',0.7)'; g.save(); g.translate(r() * N, r() * N); g.rotate(r() * Math.PI); g.fillRect(0, 0, 2 + r() * 7, 1 + r() * 2.5); g.restore(); } },
    laminas(g, N, r) { DES.veiosRetos(g, N, r); for (let k = 0; k < 3; k++) { const x0 = r() * N; for (let i = 0; i < 5; i++) { g.strokeStyle = 'rgba(110,110,110,0.25)'; g.lineWidth = 2; g.beginPath(); g.ellipse(x0, N / 2, 20 + i * 18, 60 + i * 30, 0, 0, Math.PI * 2); g.stroke(); } } },
  };
  function rnd(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; }
  const semente = (id) => { let h = 7; for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0; return h; };
  /* desenho colorido (cor do cerne × desenho) para as peças */
  function desenharEsp(g, N, e) {
    const DS = DES[e.des] || (window.BibliotecaMateriais && BibliotecaMateriais.DES && BibliotecaMateriais.DES[e.des]) || DES.veiosRetos;
    const cv = document.createElement('canvas'); cv.width = cv.height = N; const q = cv.getContext('2d');
    if (e.des === 'veios' && !DES.veios) { q.save(); q.translate(N, 0); q.rotate(Math.PI / 2); DS(q, N, rnd(semente(e.id))); q.restore(); } else DS(q, N, rnd(semente(e.id)));
    g.fillStyle = hexCss(e.cerne); g.fillRect(0, 0, N, N); g.globalCompositeOperation = 'multiply'; g.drawImage(cv, 0, 0); g.globalCompositeOperation = 'source-over';
    g.fillStyle = 'rgba(255,255,255,0.06)'; g.fillRect(0, 0, N, N);
  }
  /* biblioteca de materiais */
  (function biblioteca(n) {
    const B = window.BibliotecaMateriais; if (!B || !B.adicionar) { if (n < 200) setTimeout(() => biblioteca(n + 1), 300); return; }
    B.adicionar(E.filter((a) => !BIB_ANTIGO[a[0]]).map((a) => { const e = ESP[a[0]]; return ['mad361-' + e.id, e.nome.replace(/ \(.*\)$/, '') + (e.tipo === 'industrial' ? ' (chapa)' : ''), 'madeira', e.cerne, e.rug, 0, e.des, e.tipo === 'industrial' ? 0.8 : 0.5]; }),
      { veiosRetos: DES.veiosRetos, aneis: DES.aneis, raios: DES.raios, figurado: DES.figurado, fibras: DES.fibras, particulas: DES.particulas, laminas: DES.laminas });
  })(0);

  /* ─────────── material das peças (textura em metros, por espécie) ─────────── */
  function matEsp(c, id, ex) {
    const e = ESP[id] || ESP.pinus, OD = window.ObjDet;
    if (!OD || !OD.texMetro || !c.engine) return c.K.madeira(e.cerne);
    return OD.texMetro(c, 'mad361-' + e.id, (g, w) => desenharEsp(g, w, e), e.tipo === 'industrial' ? 0.6 : 1.2, e.tipo === 'industrial' ? 0.6 : 0.3, Object.assign({ roughness: e.rug }, ex || {}), 256);
  }
  function matTopo(c, id) {   /* topo da tora: anéis, cerne e alburno, casca */
    const e = ESP[id] || ESP.pinus;
    return c.K.textura('topo361' + e.id, (g, w, h) => {
      const cx = w / 2, cy = h / 2, R0 = w / 2, rr = rnd(semente(e.id) + 3);
      g.fillStyle = hexCss(e.tronco || 0x5a4a3c); g.fillRect(0, 0, w, h);
      g.fillStyle = hexCss(e.alburno); g.beginPath(); g.arc(cx, cy, R0 * 0.94, 0, 7); g.fill();
      g.fillStyle = hexCss(e.cerne); g.beginPath(); g.arc(cx, cy, R0 * 0.72, 0, 7); g.fill();
      for (let k = 1; k < 26; k++) { g.strokeStyle = 'rgba(40,25,10,' + (0.12 + rr() * 0.18) + ')'; g.lineWidth = 1 + rr() * 1.5; g.beginPath(); g.ellipse(cx + (rr() - 0.5) * 3, cy + (rr() - 0.5) * 3, R0 * 0.94 * k / 26, R0 * 0.94 * k / 26 * (0.96 + rr() * 0.06), 0, 0, 7); g.stroke(); }
      g.strokeStyle = 'rgba(40,25,10,0.35)'; g.lineWidth = 2; for (let i = 0; i < 3; i++) { const a = rr() * 7; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * R0 * 0.5, cy + Math.sin(a) * R0 * 0.5); g.stroke(); }   /* rachaduras de secagem */
    }, 256, 256, { roughness: 0.8 });
  }
  function matCasca(c, e) {
    return c.K.textura('casca361' + e.id, (g, w, h) => {
      const rr = rnd(semente(e.id) + 9); g.fillStyle = hexCss(e.tronco || 0x5a4a3c); g.fillRect(0, 0, w, h);
      for (let i = 0; i < 70; i++) { g.strokeStyle = 'rgba(20,15,10,' + (0.2 + rr() * 0.35) + ')'; g.lineWidth = 1 + rr() * 3; const x = rr() * w; g.beginPath(); g.moveTo(x, 0); let xx = x; for (let y = 0; y <= h; y += 12) { xx += (rr() - 0.5) * 6; g.lineTo(xx, y); } g.stroke(); }
      for (let i = 0; i < 160; i++) { const v = rr() < 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.1)'; g.fillStyle = v; g.fillRect(rr() * w, rr() * h, 2 + rr() * 6, 4 + rr() * 14); }
    }, 128, 256, { roughness: 0.95 });
  }

  /* ─────────── ÁRVORES ─────────── */
  function arvore(P, c, e) {
    const { K, T, W, H } = c, r = rnd(semente(e.id) + 1), casca = matCasca(c, e), folha = K.pintado(e.copa), flor = e.flor ? K.pintado(e.flor) : null;
    const obj = c.obj || {}, floresOn = e.forma === 'florida' ? obj.floracao361 !== false : !!(e.flor && obj.floracao361);
    const Rh = W / 2, blob = (x, y, z, rx, ry, rz, m) => P.esfera(1, x, y, z, m, { seg: 7, segV: 5, sx: rx, sy: ry, sz: rz });
    let TR = { h: 1, r0: 0.1, r1: 0.05 }; const raioTronco = (y) => TR.r0 + (TR.r1 - TR.r0) * Math.min(1, Math.max(0, y / TR.h));
    const tronco = (h, r0, r1, x, z) => { TR = { h, r0, r1 }; return P.cil(r1, r0, h, x || 0, h / 2, z || 0, casca, { seg: 10 }); };
    /* [363ª G] pedido: "faça a transição entre o tronco e os ramos ser de modo mais natural. Para que não pareça um ramo cortado perfeitamente
       e apenas colocado naquela posição, mas sim seja algo que está partindo (tendo origem) no tronco da árvore." — causa: cada galho era um
       tubo de raio constante que começava no eixo do tronco (a junção era o corte reto do cilindro atravessando a casca). Agora o galho nasce
       DENTRO do tronco, sobe junto da casca e só depois se abre (como o lenho real), é mais grosso na base e afina em 3 trechos (Bézier), e na
       junção há o "colar" do galho (o inchaço da casca em volta da base do ramo). */
    const galhos = (y0, n, comp, sobe, esp) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + r() * 0.6, L = comp * (0.7 + r() * 0.4), ca = Math.cos(a), sa = Math.sin(a), e0 = esp * (0.6 + r() * 0.3), rt = raioTronco(y0), eb = Math.max(e0 * 1.7, rt * 0.55);
      const p0 = [ca * rt * 0.15, y0 - eb * 3, sa * rt * 0.15], p1 = [ca * rt * 0.75, y0 - eb * 0.4, sa * rt * 0.75], p2 = [ca * (rt + L * 0.18), y0 + sobe * 0.25, sa * (rt + L * 0.18)], p3 = [ca * L * 0.55, y0 + sobe * 0.65, sa * L * 0.55], p4 = [ca * L, y0 + sobe, sa * L];
      P.tubo([p0, p1, p2], eb, casca, { curvo: true, seg: 7 }); P.tubo([p1, p2, p3], (eb + e0) / 2, casca, { curvo: true, seg: 7 }); P.tubo([p2, p3, p4], e0 * 0.75, casca, { curvo: true, seg: 6 });
      P.esfera(1, ca * rt * 0.92, y0 - eb * 0.2, sa * rt * 0.92, casca, { seg: 8, segV: 6, sx: eb * 1.25, sy: eb * 2.1, sz: eb * 1.25, ry: -a });   /* colar do galho */
      const a2 = a + (r() - 0.5) * 1.2; P.tubo([p3, [p3[0] + Math.cos(a2) * L * 0.2, p3[1] + sobe * 0.4 + L * 0.08, p3[2] + Math.sin(a2) * L * 0.2]], e0 * 0.45, casca, { seg: 5 });   /* ramo secundário */ } };
    if (e.forma === 'conica') {
      tronco(H * 0.97, H * 0.016, H * 0.006);
      for (let i = 0; i < 6; i++) { const f = i / 6, y = H * (0.35 + f * 0.6), rr = Rh * (1 - f * 0.85); P.cil(0.02, rr, H * 0.2, 0, y, 0, folha, { seg: 9 }); }
    } else if (e.forma === 'camadas') {   /* cedro-do-líbano: andares horizontais, topo achatado */
      tronco(H * 0.75, H * 0.028, H * 0.014); galhos(H * 0.3, 5, Rh * 0.8, H * 0.05, H * 0.008);
      for (let i = 0; i < 5; i++) { const f = i / 5, y = H * (0.32 + f * 0.15 * 4), rr = Rh * (1 - f * 0.55); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + i; blob(Math.cos(a) * rr * 0.55, y, Math.sin(a) * rr * 0.55, rr * 0.5, H * 0.035, rr * 0.5, folha); } }
    } else if (e.forma === 'oliveira') {   /* tronco retorcido em duas pernas, copa cinza-esverdeada irregular */
      [[-1, 0.3], [1, -0.2]].forEach(([s, z]) => P.tubo([[s * 0.15, 0, z * 0.3], [s * 0.4, H * 0.2, z * 0.6], [s * 0.2, H * 0.4, z], [s * 0.6, H * 0.55, z * 1.2]], H * 0.045, casca, { curvo: true, seg: 9 }));
      galhos(H * 0.45, 6, Rh * 0.7, H * 0.15, H * 0.012);
      for (let i = 0; i < 18; i++) { const a = r() * 7, d = Rh * (0.2 + r() * 0.65); blob(Math.cos(a) * d, H * (0.6 + r() * 0.3), Math.sin(a) * d, Rh * 0.28, H * 0.12, Rh * 0.28, folha); }
    } else {
      const umb = e.forma === 'umbela', oval = e.forma === 'oval', yT = H * (umb ? 0.72 : oval ? 0.35 : 0.45);
      tronco(yT + H * 0.05, H * (umb ? 0.025 : 0.03), H * 0.014);
      if (umb) for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; P.caixa(0.08, H * 0.06, Rh * 0.12, Math.cos(a) * Rh * 0.05, H * 0.03, Math.sin(a) * Rh * 0.05, casca, { ry: -a + Math.PI / 2 }); }   /* sapopemas */
      galhos(yT, umb ? 5 : 6, Rh * (umb ? 0.75 : 0.55), H * (umb ? 0.1 : 0.2), H * 0.01);
      const yc = umb ? H * 0.86 : oval ? H * 0.62 : H * 0.7, ry = umb ? H * 0.07 : oval ? H * 0.32 : H * 0.24, n = umb ? 16 : 22;
      for (let i = 0; i < n; i++) {
        const a = r() * 7, u = r(), d = Rh * (umb ? 0.25 + u * 0.6 : 0.15 + u * 0.55), y = yc + (r() - 0.5) * ry * (umb ? 1 : 1.3), rb = Rh * (umb ? 0.3 : 0.32) * (0.7 + r() * 0.5);
        const m = floresOn && (e.forma === 'florida' ? r() < 0.8 : r() < 0.25) ? flor : folha;
        blob(Math.cos(a) * d, y, Math.sin(a) * d, rb, rb * (umb ? 0.55 : 0.85), rb, m);
      }
    }
  }
  /* ─────────── PEÇAS ─────────── */
  function perfilMF(T, b, e, lt, chanfro) {   /* seção macho-fêmea: largura b (x), espessura e (y); macho em +x, fêmea em −x */
    const s = new T.Shape(), m = e / 3, ch = chanfro ? Math.min(0.003, e * 0.2) : 0;
    s.moveTo(-b / 2, -e / 2); s.lineTo(b / 2, -e / 2); s.lineTo(b / 2, -m / 2); s.lineTo(b / 2 + lt, -m / 2); s.lineTo(b / 2 + lt, m / 2); s.lineTo(b / 2, m / 2);
    s.lineTo(b / 2, e / 2 - ch); s.lineTo(b / 2 - ch, e / 2); s.lineTo(-b / 2 + ch, e / 2); s.lineTo(-b / 2, e / 2 - ch);
    s.lineTo(-b / 2, m / 2 + 0.0005); s.lineTo(-b / 2 + lt + 0.0005, m / 2 + 0.0005); s.lineTo(-b / 2 + lt + 0.0005, -m / 2 - 0.0005); s.lineTo(-b / 2, -m / 2 - 0.0005); s.lineTo(-b / 2, -e / 2);
    return s;
  }
  const especieDe = (c, pad) => { const o = c.obj || {}; return ESP[o.especie361] ? o.especie361 : pad; };
  const PECAS = {
    'tabua-mf': ['Tábua macho-fêmea 10 × 2 cm (assoalho)', 3, 0.10, 0.02, 'mf', 'ipe'],
    'prancha-mf': ['Prancha macho-fêmea 20 × 4 cm', 3, 0.20, 0.04, 'mf', 'cumaru'],
    'lambri-mf': ['Lambri / forro macho-fêmea 10 × 1 cm (com chanfro)', 3, 0.10, 0.01, 'mfc', 'pinus'],
    deck: ['Régua de deck 14 × 2,5 cm (bordas arredondadas)', 3, 0.14, 0.025, 'deck', 'ipe'],
    tabua: ['Tábua 30 × 2,5 cm', 3, 0.30, 0.025, 'caixa', 'pinus'],
    prancha: ['Prancha 30 × 7 cm', 3, 0.30, 0.07, 'caixa', 'macaranduba'],
    sarrafo: ['Sarrafo 2,5 × 10 cm', 3, 0.10, 0.025, 'caixa', 'pinus'],
    caibro: ['Caibro 5 × 6 cm', 3, 0.05, 0.06, 'caixa', 'garapa'],
    ripa: ['Ripa 1,5 × 5 cm', 3, 0.05, 0.015, 'caixa', 'pinus'],
    terca: ['Terça 6 × 12 cm', 4, 0.06, 0.12, 'caixa', 'macaranduba'],
    viga: ['Viga 6 × 16 cm', 4, 0.06, 0.16, 'caixa', 'angelim'],
    pontalete: ['Pontalete 7,5 × 7,5 cm', 3, 0.075, 0.075, 'caixa', 'pinus'],
    tora: ['Tora Ø 50 cm (anéis no topo)', 3, 0.5, 0.5, 'tora', 'jequitiba'],
    'chapa-compensado': ['Chapa de compensado 2,20 × 1,60 m × 18 mm', 2.2, 1.6, 0.018, 'chapa', 'compensado'],
    'chapa-mdf': ['Chapa de MDF 2,75 × 1,83 m × 15 mm', 2.75, 1.83, 0.015, 'chapa', 'mdf'],
    'chapa-mdp': ['Chapa de MDP 2,75 × 1,85 m × 15 mm', 2.75, 1.85, 0.015, 'chapa', 'mdp'],
  };
  function peca(P, c, k) {
    const [, , , , forma, pad] = PECAS[k], { T, W, D, H } = c, id = especieDe(c, pad), m = matEsp(c, id);
    if (forma === 'mf' || forma === 'mfc') { const lt = Math.min(0.008, H * 0.5); P.extrudar(perfilMF(T, D - lt, H, lt, forma === 'mfc'), W, -lt / 2, H / 2, 0, m, { ry: Math.PI / 2 }); }
    else if (forma === 'deck') { P.caixa(W, H, D, 0, H / 2, 0, m, { r: Math.min(0.005, H / 3) }); for (let i = -1; i <= 1; i += 2) P.caixa(W, 0.002, 0.004, 0, H + 0.0005, i * D * 0.25, c.K.madeira(0x3a2a1a), { semArred: true }); }   /* frisos antiderrapantes */
    else if (forma === 'tora') { const r = Math.min(D, H) / 2, casca = matCasca(c, ESP[id] || ESP.pinus), topo = matTopo(c, id); P.cilDeitado(r, W, 'x', 0, r, 0, casca, { seg: 24, aberto: true });
      [-1, 1].forEach((s) => P.add(new T.CircleGeometry(r, 32), topo, s * W / 2, r, 0, { ry: s * Math.PI / 2 })); }
    else P.caixa(W, H, D, 0, H / 2, 0, m, { semArred: true });
  }

  /* ─────────── MODO ESTUDO ─────────── */
  const MUNDO = [
    [[-80, 10], [-72, 12], [-60, 10], [-50, 0], [-35, -6], [-39, -15], [-48, -28], [-58, -38], [-65, -42], [-68, -55], [-74, -50], [-72, -35], [-71, -18], [-81, -5]],
    [[-168, 66], [-140, 70], [-95, 72], [-80, 63], [-60, 55], [-53, 47], [-70, 42], [-76, 35], [-81, 25], [-90, 30], [-97, 26], [-97, 18], [-88, 15], [-83, 9], [-78, 8], [-90, 14], [-105, 20], [-112, 30], [-118, 34], [-124, 40], [-124, 48], [-135, 58], [-150, 60], [-165, 62]],
    [[-10, 36], [-9, 43], [-2, 44], [-5, 48], [3, 51], [8, 54], [5, 58], [10, 63], [20, 70], [30, 70], [40, 67], [45, 55], [40, 45], [29, 41], [26, 38], [23, 37], [20, 40], [14, 42], [16, 38], [12, 44], [8, 44], [3, 43], [-5, 36]],
    [[-17, 15], [-17, 21], [-10, 30], [-6, 35], [10, 37], [20, 32], [32, 31], [35, 28], [43, 12], [51, 12], [40, -2], [40, -15], [35, -25], [20, -35], [17, -29], [12, -17], [13, -5], [8, 4], [-8, 4]],
    [[26, 38], [36, 36], [35, 32], [43, 12], [57, 25], [67, 24], [73, 20], [78, 8], [80, 15], [88, 22], [92, 22], [98, 16], [103, 1], [106, 10], [109, 20], [121, 31], [122, 40], [130, 43], [141, 48], [160, 60], [180, 66], [180, 72], [110, 77], [75, 73], [60, 70], [45, 68], [40, 67], [45, 55], [40, 45], [29, 41]],
    [[113, -22], [122, -18], [131, -12], [142, -11], [146, -19], [153, -26], [150, -37], [141, -38], [131, -31], [115, -34]],
  ];
  function abrirEstudo(id0, aba) {
    const L = window.EstudoLab357; if (!L) { try { Utils.toast('Modo estudo indisponível (EstudoLab357 não carregou).', { type: 'error' }); } catch (er) { /* ignora */ } return null; }
    const D = L.D, ops = E.map((a) => [a[0], a[1]]), cur = (st) => ESP[st.esp] || ESP.ipe;
    const selEsp = { k: 'esp', rot: 'Madeira', tipo: 'select', ops };
    const cab = (e) => '<h4>' + esc(e.nome) + '</h4><p><i>' + esc(e.cient) + '</i> — ' + esc(e.fam) + '</p>';
    const fmtDens = (e) => e.dens.toLocaleString('pt-BR') + ' kg/m³ (aprox., a 12 % de umidade; varia com a procedência)';
    function desArvore(g, x0, yb, hpx, e, t) {
      const Hm = e.alt || 10, k = hpx / Math.max(Hm, 2), Rh = Hm * 0.3 * k, rr = rnd(semente(e.id));
      g.fillStyle = hexCss(e.tronco || 0x6a5a4a); g.fillRect(x0 - Hm * 0.02 * k, yb - (e.forma === 'conica' ? Hm : Hm * 0.7) * k, Hm * 0.04 * k, (e.forma === 'conica' ? Hm : Hm * 0.7) * k);
      g.fillStyle = hexCss(e.copa || 0x4a7a33);
      if (e.forma === 'conica') { for (let i = 0; i < 6; i++) { const f = i / 6, y = yb - Hm * (0.35 + f * 0.6) * k, rr2 = Rh * (1 - f * 0.85); g.beginPath(); g.moveTo(x0 - rr2, y + Hm * 0.1 * k); g.lineTo(x0 + rr2, y + Hm * 0.1 * k); g.lineTo(x0, y - Hm * 0.12 * k); g.fill(); } }
      else if (e.forma === 'camadas') { for (let i = 0; i < 5; i++) { const f = i / 5, y = yb - Hm * (0.32 + f * 0.6) * k, w = Rh * (1 - f * 0.55); g.beginPath(); g.ellipse(x0, y, w, Hm * 0.035 * k, 0, 0, 7); g.fill(); } }
      else { const umb = e.forma === 'umbela', oval = e.forma === 'oval', yc = yb - Hm * (umb ? 0.86 : oval ? 0.62 : 0.7) * k;
        for (let i = 0; i < 26; i++) { const a = rr() * 7, d = rr(), w = Rh * (umb ? 1 : 0.8); g.fillStyle = e.forma === 'florida' && rr() < 0.75 ? hexCss(e.flor) : hexCss(e.copa); g.beginPath(); g.arc(x0 + Math.cos(a) * d * w, yc + Math.sin(a) * d * Hm * (umb ? 0.06 : oval ? 0.3 : 0.2) * k, Rh * 0.3, 0, 7); g.fill(); } }
      if (e.forma === 'florida') { g.fillStyle = hexCss(e.flor); for (let i = 0; i < 18; i++) { const u = (t * 0.15 + i / 18) % 1; g.fillRect(x0 + Math.sin(i * 3.1 + t) * Rh * 1.2, yb - Hm * 0.8 * k + u * Hm * 0.8 * k, 3, 3); } }
    }
    function pessoa(g, x, yb, k) { const h = 1.75 * k; g.fillStyle = '#e2e8f0'; g.beginPath(); g.arc(x, yb - h * 0.92, h * 0.08, 0, 7); g.fill(); g.fillRect(x - h * 0.06, yb - h * 0.84, h * 0.12, h * 0.45); g.fillRect(x - h * 0.05, yb - h * 0.4, h * 0.04, h * 0.4); g.fillRect(x + h * 0.01, yb - h * 0.4, h * 0.04, h * 0.4); }
    const def = {
      titulo: 'Madeiras do Brasil e do mundo', icone: '🪵', st: { esp: ESP[id0] ? id0 : 'ipe', idade: 40, padrao: 'tangencial', mapa: 'mundo', anos: 0 },
      abas: [
        { k: 'arvore', rot: '🌳 A árvore', ctl: [selEsp], texto: (st) => { const e = cur(st); return cab(e) + (e.alt ? '<p>Árvore adulta típica: <b>≈ ' + e.alt + ' m</b> de altura (a pessoa ao lado tem 1,75 m).</p>' : '<p><b>Chapa industrial</b> — não é uma árvore: veja as abas "Corte e peças" (fabricação) e "Reflorestamento" (de onde vem a matéria-prima).</p>') + '<p><b>Onde ocorre:</b> ' + esc(e.regTxt) + '</p><p><b>Conservação:</b> ' + esc(e.cons) + '</p>'; },
          desenhar(g, W, H, st) { const e = cur(st), yb = H - 30; g.fillStyle = '#14532d'; g.fillRect(0, yb, W, 30); if (e.alt) { desArvore(g, W * 0.45, yb, H * 0.8, e, st.t); pessoa(g, W * 0.45 + e.alt * 0.35 * (H * 0.8 / e.alt), yb, H * 0.8 / e.alt); D.texto(g, '≈ ' + e.alt + ' m', 12, 18, '#fde68a', 14); } else { const cw = Math.min(W * 0.7, 360), ch = cw * 0.66; for (let i = 0; i < 6; i++) { g.fillStyle = hexCss(e.cerne); g.globalAlpha = 0.5 + i * 0.08; g.fillRect(W / 2 - cw / 2 + i * 8, H / 2 - ch / 2 - i * 8, cw, ch); } g.globalAlpha = 1; D.texto(g, e.nome + ' — chapas empilhadas', W / 2, H / 2 + ch / 2 + 20, '#e2e8f0', 13, 'center'); } } },
        { k: 'madeira', rot: '🪵 Madeira', ctl: [selEsp, { k: 'idade', rot: 'Idade (anos)', tipo: 'range', min: 5, max: 200, step: 1, fmt: (v) => Math.round(v) + ' anos' }],
          texto: (st) => { const e = cur(st); return cab(e) + '<p><b>Densidade:</b> ' + fmtDens(e) + '.</p><p><b>Usos:</b> ' + esc(e.usos) + '</p><p>Na seção da tora: a <b>casca</b>, o <b>alburno</b> (madeira nova, clara, que conduz a seiva — menos durável) e o <b>cerne</b> (madeira morta, impregnada de extrativos: mais escura e resistente). Cada <b>anel</b> é um ano de crescimento: lenho claro de primavera e escuro de verão. Nas árvores tropicais os anéis são menos nítidos (crescimento quase contínuo).</p><p>No 3D: objeto "Peça de madeira" › Tora mostra o topo com os anéis desta espécie.</p>'; },
          desenhar(g, W, H, st) { const e = cur(st), cx = W * 0.3, cy = H / 2, R0 = Math.min(W * 0.27, H * 0.42), n = Math.round(st.idade), rr = rnd(semente(e.id));
            g.fillStyle = hexCss(e.tronco || 0x5a4a3c); g.beginPath(); g.arc(cx, cy, R0, 0, 7); g.fill(); g.fillStyle = hexCss(e.alburno); g.beginPath(); g.arc(cx, cy, R0 * 0.93, 0, 7); g.fill(); g.fillStyle = hexCss(e.cerne); g.beginPath(); g.arc(cx, cy, R0 * 0.93 * Math.min(0.85, 0.3 + n / 300), 0, 7); g.fill();
            for (let i = 1; i <= Math.min(n, 120); i++) { g.strokeStyle = 'rgba(40,25,10,' + (e.tipo === 'nativa' ? 0.12 : 0.3) + ')'; g.lineWidth = 1; g.beginPath(); g.arc(cx + (rr() - 0.5) * 2, cy, R0 * 0.93 * i / Math.min(n, 120), 0, 7); g.stroke(); }
            D.texto(g, 'casca', cx + R0 + 6, cy - R0 * 0.95, '#e2e8f0', 12); D.texto(g, 'alburno', cx + R0 * 0.85, cy + R0 * 0.75, '#fde68a', 12); D.texto(g, 'cerne', cx - 16, cy, '#fff', 12, 'center');
            const bx = W * 0.62, bw = W * 0.34, bh = H * 0.5; g.save(); g.beginPath(); g.rect(bx, cy - bh / 2, bw, bh); g.clip(); const cv = document.createElement('canvas'); cv.width = cv.height = 128; desenharEsp(cv.getContext('2d'), 128, e); g.drawImage(cv, bx, cy - bh / 2, bw, bh); g.restore(); D.texto(g, 'face da tábua (veios)', bx + bw / 2, cy + bh / 2 + 14, '#e2e8f0', 12, 'center'); } },
        { k: 'coleta', rot: '🪓 Coleta e manejo', ctl: [selEsp],
          texto: (st) => { const e = cur(st); return cab(e) + '<p>' + esc(e.coleta) + '</p><h4>Floresta nativa (manejo florestal sustentável — Brasil)</h4><p>1) <b>Plano de Manejo</b> aprovado pelo órgão ambiental; 2) <b>inventário 100 %</b>: cada árvore comercial é medida, numerada e mapeada; 3) <b>corte seletivo</b> de parte das árvores grandes, deixando porta-sementes e as protegidas; 4) <b>abate direcional</b> (entalhe + corte de abate, para a árvore cair onde estraga menos); 5) arraste por trilhas planejadas até o pátio; 6) transporte com documento de origem (DOF / Sinaflor), rastreável da floresta à serraria; 7) a área descansa um <b>ciclo de corte de 25 a 35 anos</b>.</p><h4>Plantios (pinus, eucalipto)</h4><p>Colheita do talhão inteiro com harvester e forwarder, e replantio logo depois.</p>'; },
          desenhar(g, W, H, st) { const e = cur(st), yb = H - 26, t = st.t % 14; g.fillStyle = '#14532d'; g.fillRect(0, yb, W, 26);
            for (let i = 0; i < 9; i++) { const x = 30 + i * (W - 60) / 8; if (i === 4) continue; g.fillStyle = '#3f2d20'; g.fillRect(x - 3, yb - 90, 6, 90); g.fillStyle = i % 3 ? '#2f6b2f' : '#3d7a35'; g.beginPath(); g.arc(x, yb - 100, 28, 0, 7); g.fill(); g.fillStyle = '#fde047'; g.fillRect(x - 6, yb - 50, 12, 8); }
            const x = 30 + 4 * (W - 60) / 8, ang = t < 4 ? 0 : Math.min(Math.PI / 2, (t - 4) * (t - 4) * 0.25);
            g.save(); g.translate(x, yb); g.rotate(ang); g.fillStyle = hexCss(e.tronco || 0x5a4a3c); g.fillRect(-4, -150, 8, 150); g.fillStyle = hexCss(e.flor && e.forma === 'florida' ? e.flor : (e.copa || 0x3d7a35)); g.beginPath(); g.arc(0, -160, 34, 0, 7); g.fill(); g.restore();
            D.texto(g, t < 4 ? '1) inventário e entalhe direcional' : t < 8 ? '2) abate direcional (cai para o lado planejado)' : t < 11 ? '3) arraste até o pátio' : '4) transporte com documento de origem', 12, 18, '#fde68a', 14);
            if (t >= 8) { const u = Math.min(1, (t - 8) / 3); g.fillStyle = hexCss(e.tronco || 0x5a4a3c); g.fillRect(x + 20 + u * (W - x - 150), yb - 14, 110, 12); }
            if (t >= 11) { g.fillStyle = '#475569'; g.fillRect(W - 140, yb - 40, 120, 26); g.fillStyle = '#1e293b'; [W - 125, W - 45].forEach((wx) => { g.beginPath(); g.arc(wx, yb - 12, 10, 0, 7); g.fill(); }); } } },
        { k: 'corte', rot: '🪚 Corte e peças', ctl: [selEsp, { k: 'padrao', rot: 'Desdobro', tipo: 'select', ops: [['tangencial', 'Tangencial (comum)'], ['radial', 'Radial (quarter sawn)'], ['vigas', 'Vigas + caibros + ripas']] }],
          texto: (st) => { const e = cur(st); if (e.tipo === 'industrial') return cab(e) + '<p><b>Fabricação:</b> ' + esc(e.coleta) + '</p><p>Densidade da chapa: ' + fmtDens(e) + '.</p><p>' + esc(e.usos) + '</p>';
            return cab(e) + '<p><b>Tangencial</b> (tábuas paralelas): aproveita mais a tora, mas a tábua tende a empenar. <b>Radial</b> (tábuas na direção do centro): mais estável e mostra os raios (o "espelhado" do carvalho), com mais perda. <b>Vigas + caibros + ripas</b>: o miolo vira peça estrutural e as costaneiras viram peças menores.</p>'
              + '<h4>Peças serradas (medidas comerciais usuais — NBR 7203 / NBR 14807 trazem a nomenclatura)</h4><p>Prancha ≈ 30 × 7 cm · Tábua ≈ 30 × 2,5 cm · Viga ≈ 6 × 16 cm · Terça ≈ 6 × 12 cm · Caibro ≈ 5 × 6 cm · Pontalete 7,5 × 7,5 cm · Sarrafo ≈ 2,5 × 10 cm · Ripa ≈ 1,5 × 5 cm · Tábua/prancha <b>macho-fêmea</b>: um lado com a lingueta (macho), o outro com o canal (fêmea), para encaixar sem frestas (assoalho, forro, lambri).</p><p>Todas estão no catálogo: "Peça de madeira" (com o campo Espécie).</p>'; },
          desenhar(g, W, H, st) { const e = cur(st), cx = W / 2, cy = H / 2, R0 = Math.min(W, H) * 0.38, t = st.t % 6;
            if (e.tipo === 'industrial') { const et = ['toras/lâminas', e.id === 'compensado' ? 'lâminas cruzadas + cola' : e.id === 'mdf' ? 'fibras + resina' : 'partículas em 3 camadas', 'prensa a quente', 'chapa'], k = Math.floor(st.t / 2) % 4;
              et.forEach((s, i) => { D.caixa(g, 20 + i * (W - 40) / 4, cy - 30, (W - 40) / 4 - 14, 60, i === k ? '#0369a1' : '#1e293b', '#38bdf8'); D.texto(g, s, 20 + i * (W - 40) / 4 + ((W - 40) / 4 - 14) / 2, cy, '#e2e8f0', 12, 'center'); if (i < 3) D.seta(g, 20 + (i + 1) * (W - 40) / 4 - 14, cy, 20 + (i + 1) * (W - 40) / 4, cy, '#94a3b8'); }); return; }
            g.fillStyle = hexCss(e.alburno); g.beginPath(); g.arc(cx, cy, R0, 0, 7); g.fill(); g.fillStyle = hexCss(e.cerne); g.beginPath(); g.arc(cx, cy, R0 * 0.75, 0, 7); g.fill();
            g.strokeStyle = '#f8fafc'; g.lineWidth = 2; const linhas = [];
            if (st.padrao === 'tangencial') for (let y = -R0 * 0.85; y <= R0 * 0.86; y += R0 * 0.17) linhas.push([[-R0, y], [R0, y]]);
            else if (st.padrao === 'radial') for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; linhas.push([[0, 0], [Math.cos(a) * R0, Math.sin(a) * R0]]); linhas.push([[Math.cos(a + 0.2) * R0 * 0.2, Math.sin(a + 0.2) * R0 * 0.2], [Math.cos(a + 0.2) * R0, Math.sin(a + 0.2) * R0]]); }
            else { const v = R0 * 0.45; linhas.push([[-v, -v], [v, -v]], [[v, -v], [v, v]], [[v, v], [-v, v]], [[-v, v], [-v, -v]], [[-v, 0], [v, 0]]); [[-R0, -v - 12], [-R0, v + 12], [-v - 12, -R0], [v + 12, -R0]].forEach(([a, b]) => linhas.push(Math.abs(a) === R0 ? [[-R0, b], [R0, b]] : [[a, -R0], [a, R0]])); }
            const nL = Math.min(linhas.length, Math.floor(t / 4 * linhas.length) + 1);
            g.save(); g.beginPath(); g.arc(cx, cy, R0, 0, 7); g.clip(); linhas.slice(0, nL).forEach(([a, b]) => { g.beginPath(); g.moveTo(cx + a[0], cy + a[1]); g.lineTo(cx + b[0], cy + b[1]); g.stroke(); }); g.restore();
            D.texto(g, st.padrao === 'vigas' ? 'viga no miolo, caibros e ripas nas bordas' : st.padrao === 'radial' ? 'radial: estável, mostra os raios' : 'tangencial: mais aproveitamento', W / 2, H - 16, '#fde68a', 13, 'center'); } },
        { k: 'historia', rot: '📜 História', ctl: [selEsp],
          texto: (st) => { const e = cur(st); return cab(e) + e.hist.map(([a, f]) => '<p><b>' + (a < 0 ? (-a) + ' a.C.' : a) + '</b> — ' + esc(f) + '</p>').join(''); },
          desenhar(g, W, H, st) { const e = cur(st), hs = e.hist, y = H / 2; if (!hs.length) return; const a0 = Math.min.apply(null, hs.map((h) => h[0])) - 50, a1 = Math.max(2030, Math.max.apply(null, hs.map((h) => h[0])) + 20), X = (a) => 30 + (a - a0) / (a1 - a0) * (W - 60);
            g.strokeStyle = '#64748b'; g.lineWidth = 3; g.beginPath(); g.moveTo(30, y); g.lineTo(W - 30, y); g.stroke(); const k = Math.floor(st.t / 3) % hs.length;
            hs.forEach(([a, f], i) => { const x = X(a); g.fillStyle = i === k ? '#fbbf24' : '#38bdf8'; g.beginPath(); g.arc(x, y, i === k ? 9 : 6, 0, 7); g.fill(); D.texto(g, a < 0 ? (-a) + ' a.C.' : String(a), x, y + (i % 2 ? 24 : -24), '#e2e8f0', 12, 'center'); });
            const f = hs[k][1]; g.font = '13px system-ui'; const pal = f.split(' '); let lin = '', yy = 28; pal.forEach((p) => { if (g.measureText(lin + p).width > W - 40) { D.texto(g, lin, 20, yy, '#fde68a', 13); yy += 18; lin = ''; } lin += p + ' '; }); D.texto(g, lin, 20, yy, '#fde68a', 13); } },
        { k: 'reflor', rot: '🌱 Reflorestamento', ctl: [selEsp],
          texto: (st) => { const e = cur(st); return cab(e) + '<p>' + esc(e.reflor.txt) + '</p><p>Ciclo usado no gráfico: <b>≈ ' + e.reflor.ciclo + ' anos</b> (ordem de grandeza). A curva de crescimento é a típica em "S": lenta no começo, rápida na juventude e estabilizando na maturidade — o corte comercial fica perto do ponto em que o crescimento anual médio é máximo.</p><p>Na floresta nativa, "reflorestar" é sobretudo <b>deixar regenerar</b> (manejo) e restaurar áreas degradadas com mudas de várias espécies; em plantios, o talhão é replantado após cada colheita.</p>'; },
          desenhar(g, W, H, st) { const e = cur(st), c = e.reflor.ciclo, tm = c * 1.6, x0 = 50, y0 = H - 40, w = W - 80, h = H - 90, f = (a) => 1 / (1 + Math.exp(-(a - c * 0.45) / (c * 0.15)));
            D.grade(g, x0, y0 - h, w, h, 8, 4); g.strokeStyle = '#4ade80'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i <= 100; i++) { const a = tm * i / 100, x = x0 + w * i / 100, y = y0 - f(a) * h; if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke();
            const xc = x0 + w * c / tm; g.strokeStyle = '#f87171'; g.setLineDash([6, 4]); g.beginPath(); g.moveTo(xc, y0); g.lineTo(xc, y0 - h); g.stroke(); g.setLineDash([]); D.texto(g, 'corte ≈ ' + c + ' anos', xc + 4, y0 - h + 12, '#f87171', 12);
            const a = (st.t * c / 10) % tm, xa = x0 + w * a / tm; g.fillStyle = '#fbbf24'; g.beginPath(); g.arc(xa, y0 - f(a) * h, 6, 0, 7); g.fill(); D.texto(g, Math.round(a) + ' anos', xa, y0 + 16, '#e2e8f0', 12, 'center'); D.texto(g, 'volume / altura', 6, y0 - h - 10, '#94a3b8', 11);
            for (let i = 0; i < 8; i++) { const s = Math.min(1, f(a)) * 22 + 4, x = x0 + 20 + i * (w - 40) / 7; g.fillStyle = '#3f2d20'; g.fillRect(x - 1, 40 - s * 0.2 + 20 - s, 2, s); g.fillStyle = hexCss(e.copa || 0x3d7a35); g.beginPath(); g.arc(x, 60 - s * 1.1, s * 0.4, 0, 7); g.fill(); } } },
        { k: 'regioes', rot: '🗺️ Regiões', ctl: [selEsp, { k: 'mapa', rot: 'Mapa', tipo: 'select', ops: [['mundo', 'Mundo'], ['sul', 'América do Sul'], ['euro', 'Europa e Mediterrâneo']] }],
          texto: (st) => { const e = cur(st); return cab(e) + '<p><b>Ocorrência:</b> ' + esc(e.regTxt) + '</p><p>Os pontos pulsando marcam as regiões principais (mapa esquemático, não é limite exato de distribuição).</p>' + (e.id === 'cedro-libano' ? '<p>O <b>Cedro-do-líbano</b> sobrevive em manchas nas montanhas do Líbano (acima de ~1 000 m), na Síria e nos montes Tauro, na Turquia. A Floresta dos Cedros de Deus, no vale de Qadisha, é Patrimônio Mundial desde 1998.</p>' : ''); },
          desenhar(g, W, H, st) { const e = cur(st), V = st.mapa === 'sul' ? [-85, -58, -30, 15] : st.mapa === 'euro' ? [-15, 28, 50, 62] : [-180, -60, 180, 80], X = (lo) => (lo - V[0]) / (V[2] - V[0]) * W, Y = (la) => (V[3] - la) / (V[3] - V[1]) * H;
            g.fillStyle = '#0c4a6e'; g.fillRect(0, 0, W, H); g.fillStyle = '#365314'; g.strokeStyle = '#84cc16'; g.lineWidth = 1;
            MUNDO.forEach((p) => { g.beginPath(); p.forEach(([lo, la], i) => (i ? g.lineTo(X(lo), Y(la)) : g.moveTo(X(lo), Y(la)))); g.closePath(); g.fill(); g.stroke(); });
            const pul = 6 + 4 * Math.sin(st.t * 4); e.reg.forEach((k) => { const p = R[k]; if (!p) return; g.fillStyle = 'rgba(251,191,36,.35)'; g.beginPath(); g.arc(X(p[0]), Y(p[1]), pul * 2.2, 0, 7); g.fill(); g.fillStyle = '#fbbf24'; g.beginPath(); g.arc(X(p[0]), Y(p[1]), 4, 0, 7); g.fill(); });
            D.texto(g, e.nome, 10, 16, '#fde68a', 14); } },
      ],
      roteiro: [{ aba: 'arvore', txt: 'Cada madeira vem de uma árvore — o porte adulto varia de 8 m (oliveira) a mais de 50 m (angelim).' }, { aba: 'madeira', txt: 'Na seção da tora: casca, alburno claro e cerne escuro; os anéis contam a idade.' }, { aba: 'coleta', txt: 'Madeira nativa legal sai de plano de manejo: inventário, corte seletivo, abate direcional e documento de origem.' }, { aba: 'corte', txt: 'O desdobro da tora define as peças: prancha, tábua, viga, caibro, sarrafo, ripa e as macho-fêmea.' }, { aba: 'historia', st: { esp: 'cedro-libano' }, txt: 'O cedro-do-líbano atravessa a história: Gilgamesh, os fenícios e a bandeira do Líbano.' }, { aba: 'regioes', st: { esp: 'cedro-libano', mapa: 'euro' }, txt: 'Ele sobrevive nas montanhas do Líbano, da Síria e da Turquia.' }, { aba: 'reflor', st: { esp: 'pinus' }, txt: 'Plantios de ciclo curto (pinus, eucalipto) abastecem chapas como MDF e MDP; nativas levam décadas.' }],
    };
    return L.abrir(def, { aba: aba || 'arvore' });
  }

  /* ─────────── registro dos objetos ─────────── */
  const ESP_OPS = () => E.map((a) => '<option value="' + a[0] + '">' + esc(a[1]) + '</option>').join('');
  const painelEsp = (obj, pad) => '<div class="map-panel-section mad361"><label class="map-panel-field" title="Troca a madeira (textura em metros, cor do cerne). Também pela 📚 Biblioteca de materiais (Material 3D)."><span>🪵 Espécie</span><select class="mad361-esp">'
    + ESP_OPS().replace('value="' + (ESP[obj.especie361] ? obj.especie361 : pad) + '"', 'value="' + (ESP[obj.especie361] ? obj.especie361 : pad) + '" selected') + '</select></label>'
    + '<div style="font-size:11px;opacity:.8" class="mad361-info"></div><button type="button" class="mad361-estudo" style="margin-top:4px">🔬 Modo estudo desta madeira</button></div>';
  const info = (id) => { const e = ESP[id]; return e ? esc(e.cient) + ' · ' + e.dens.toLocaleString('pt-BR') + ' kg/m³ (aprox.)' : ''; };
  const ligarEsp = (panel, obj, salvar, pad) => { const s = panel.querySelector('.mad361-esp'), inf = panel.querySelector('.mad361-info'); if (!s) return; inf.textContent = info(s.value);
    s.addEventListener('change', () => { inf.textContent = info(s.value); salvar({ especie361: s.value }); });
    const b = panel.querySelector('.mad361-estudo'); if (b) b.onclick = () => abrirEstudo(s.value || pad); };
  (function registrar(n) {
    const OD = window.ObjDet; if (!OD || !OD.registrar) { if (n < 200) setTimeout(() => registrar(n + 1), 300); return; } if (OD.REG['arvore-madeira361']) return;
    const modA = {}; E.forEach((a) => { const e = ESP[a[0]]; if (!e.forma) return; const w = Math.max(2, e.alt * (e.forma === 'conica' ? 0.32 : e.forma === 'umbela' ? 0.7 : e.forma === 'oliveira' ? 0.9 : e.forma === 'oval' ? 0.45 : 0.6));
      modA[e.id] = { rotulo: e.nome + ' — árvore adulta ≈ ' + e.alt + ' m', info: e.cient, w, d: w, h: e.alt, build: (P, c) => arvore(P, c, e) }; });
    OD.registrar('arvore-madeira361', { rotulo: 'Árvore (madeiras: ipê, cedro-do-líbano, pinus, carvalho…)', padrao: 'ipe', icone: '🌳', modelos: modA,
      painelExtra: (obj) => { const e = ESP[OD.modeloDe(obj)]; return '<div class="map-panel-section mad361">' + (e && e.flor ? '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" class="mad361-flor"' + ((e.forma === 'florida' ? obj.floracao361 !== false : !!obj.floracao361) ? ' checked' : '') + ' style="width:auto"> <span>🌸 Em floração</span></label>' : '') + '<button type="button" class="mad361-estudo">🔬 Modo estudo desta madeira</button></div>'; },
      wireExtra: (panel, obj, ctx, salvar) => { const f = panel.querySelector('.mad361-flor'); if (f) f.addEventListener('change', () => salvar({ floracao361: f.checked })); const b = panel.querySelector('.mad361-estudo'); if (b) b.onclick = () => abrirEstudo(OD.modeloDe(obj)); } });
    const modP = {}; Object.keys(PECAS).forEach((k) => { const [rot, w, d, h, , pad] = PECAS[k]; modP[k] = { rotulo: rot, info: 'Espécie padrão: ' + ESP[pad].nome + ' (campo Espécie)', w, d, h, build: (P, c) => peca(P, c, k) }; });
    OD.registrar('peca-madeira361', { rotulo: 'Peça de madeira (macho-fêmea, sarrafo, caibro, ripa, terça, viga, tora, chapas)', padrao: 'tabua-mf', icone: '🪵', modelos: modP,
      painelExtra: (obj) => painelEsp(obj, PECAS[OD.modeloDe(obj)] ? PECAS[OD.modeloDe(obj)][5] : 'pinus'), wireExtra: (panel, obj, ctx, salvar) => ligarEsp(panel, obj, salvar, 'pinus') });
    /* madeira de telhado / estrutura de cobertura (lote E): o mesmo campo Espécie troca o K.madeira dos modelos */
    (function telhado(k) { if (!OD.REG['madeira-telhado361'] && k < 100) { setTimeout(() => telhado(k + 1), 300); return; }
    ['madeira-telhado361', 'estrutura-cobertura361'].forEach((tp) => { const d = OD.REG[tp]; if (!d || d._mad361) return; d._mad361 = true;
      Object.keys(d.modelos).forEach((k) => { const m = d.modelos[k], b0 = m.build; m.build = (P, c) => { const id = c.obj && ESP[c.obj.especie361] ? c.obj.especie361 : null; if (!id) return b0(P, c); const K2 = Object.create(c.K); K2.madeira = () => matEsp(c, id); return b0(P, Object.assign({}, c, { K: K2 })); }; });
      const pe = d.painelExtra, we = d.wireExtra; d.painelExtra = (obj) => (pe ? pe(obj) || '' : '') + painelEsp(obj, 'pinus'); d.wireExtra = (panel, obj, ctx, salvar) => { if (we) we(panel, obj, ctx, salvar); ligarEsp(panel, obj, salvar, 'pinus'); }; }); })(0);
    if (window.EstudoLab357) { EstudoLab357.registrar('arvore-madeira361', 'Madeiras: árvore, coleta, corte, história, reflorestamento e regiões', () => abrirEstudo('ipe')); EstudoLab357.registrar('peca-madeira361', 'Madeiras: árvore, coleta, corte, história, reflorestamento e regiões', () => abrirEstudo('pinus')); }
  })(0);
  window.Madeiras361 = { ESP, E, DES, abrirEstudo, matEsp, perfilMF, bibId, PECAS };
})();
