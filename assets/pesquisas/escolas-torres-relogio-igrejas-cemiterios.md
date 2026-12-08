# Pesquisa 50 — [237ª rodada, 13/10/2026] Escolas, torres do relógio, igrejas e cemitérios: tipologias, funcionamento, composição arquitetônica e projeto

Cada tipo virou um objeto à parte no catálogo (categoria "Cidade: escolas, igrejas, cemitérios e torres do relógio"). Pedido do prompt-IA: escola montada de forma modular a partir do ASCIIMapParser com sirene ligada ao TimeManager; torre com escadas transitáveis pelo grafo dos robôs, mecanismo móvel (tique-taque/contínuo) e martelo em Tween; igreja com vitrais que respondem ao Sol, bancos, capela, Bíblia (BookEntity) por assento e voz "Está escrito:" em intervalo parametrizável; cemitério com portões, lápides, cruzes e a cerimônia (TaskQueue) `triggerBurialCeremony()`; estado na RAM (activeState) gravado em lote no IndexedDB.

## 1. Escolas
| Tipo | Composição e peculiaridades |
|---|---|
| Educação infantil (EMEI/creche) | Térrea; salas maiores com solário/varanda coberta; banheiros infantis; parquinho (escorregador, balanços, gangorra, gira-gira, tanque de areia); mobiliário coletivo (mesas sextavadas com cadeirinhas); sinal suave (musical). |
| Ensino fundamental (padrão FNDE) | Pavilhões de salas (~7,2 × 7,2 m para 35 alunos; janelas de um lado e porta para a circulação do outro), pátio coberto, refeitório e cozinha, biblioteca, laboratório de informática, secretaria/direção; quadra poliesportiva coberta com arquibancada; estacionamento; mastro. |
| Escola vertical urbana | Lote pequeno: vários pavimentos com corredor central, escada (rampa/elevador para acessibilidade), pátio sob pilotis/coberto no térreo e quadra na cobertura com alambrado. |
| Escola técnica (ensino médio técnico / IF) | Salas + oficinas e laboratórios (bancadas, máquinas) com telhado em shed (iluminação natural uniforme), auditório, quadra coberta, estacionamento grande; três turnos. |
| Escola rural multisseriada | Uma ou duas salas com várias séries ao mesmo tempo (grupos por série), cozinha, varanda, cisterna e caixa d'água, campo de terra, cerca de madeira e porteira; sineta tocada à mão. |
- Orientação de projeto: luz natural pela esquerda do aluno (o quadro fica na parede perpendicular às janelas); salas com ventilação cruzada; circulações cobertas; acessibilidade (NBR 9050); quadra 28 × 15 m para futsal/handebol com basquete e vôlei sobrepostos.
- Horários: aulas de 50 min, recreio de 20 min (manhã 7:00–11:30, tarde 13:00–17:30; noite 19:00–22:15 nas técnicas). A sirene/campainha marca entrada, trocas, recreio e saída.
- Aplicado: grade ASCII gerada por módulos (fileira de salas, bloco, zona) e lida pelas rotinas do ASCIIMapParser (paredes `+ - |`, portas `p`, janelas `jj`); zonas por letra; o cabeçalho "grade [C x L] = [W x D]" usa as medidas do objeto. Sirene (`class SireneEscolar`) ouvindo o `onTick` do TimeManager e emitindo `onSchoolBell`; som procedural (OscillatorNode quadrada/serrilhada/senoidal) pelo UnifiedAudioManager com distância de referência do tamanho do lote.

## 2. Torres do relógio
| Tipo | Arquitetura | Máquina |
|---|---|---|
| Vitoriana (neogótica, como a Elizabeth Tower, 1859) | Fuste de calcário com painéis, 4 mostradores de vidro opalino iluminados, campanário com arcos ogivais, flecha de ferro fundido com pináculos | Três trens (marcha, horas, quartos); escape de gravidade de três pernas duplo (E. B. Denison, 1854): o pêndulo recebe impulso constante dos braços de gravidade, isolado das variações de força do trem (vento/gelo nos ponteiros); pêndulo de ~3,9 m, 2 s por batida; Carrilhão de Westminster nos quartos |
| Campanário medieval italiano | Fuste de tijolos esbelto com lesenas, cela sineira, coroamento com merlões | Verge e foliot (séc. XIV): roda de coroa + eixo com paletas + barra oscilante regulada por pesos; mostrador de 24 h com um só ponteiro (horas itálicas) |
| Estação ferroviária (inglesa, ex.: Estação da Luz, 1901) | Tijolo aparente com faixas/cunhais de pedra, 4 mostradores, pirâmide de ardósia com lanternim e cata-vento | Escape de âncora (recuo), pêndulo de 2,24 m (1,5 s) |
| Art déco de praça | Concreto com aletas e recuos escalonados, mostradores de traços | Relógio elétrico mestre–escravo: impulso a cada 30 s (catraca de 120 dentes), carrilhão eletrônico por cornetas |
| Neomourisca / otomana (ex.: Esmirna, 1901) | Octogonal, andares com arcos em ferradura, faixas alternadas, cúpula, fonte na base | Escape de âncora, pêndulo de 1 m; horas e meia hora |
- Componentes: trem de marcha (corda/peso → rodas → escape), trem de batida com roda contadora (count wheel) e volante de aletas (freio de ar que regula a cadência), trem dos quartos com tambor de pinos, alavanca e martelo, hastes de transmissão (leading-off) com engrenagens cônicas até cada mostrador (motion work), pesos com cabos descendo pelo poço; corda semanal (8 dias).
- Aplicado: escada em lances retos junto às paredes com patamares (rampas/lajes de colisão) e grafo de nós [x, z, y] para o relojoeiro (GuiaRobo); máquina com rodas extrudadas, escapes animados por tipo; `movementType` 'tic_tac' (ponteiros e trens avançam a cada batida, acumulando o delta do quadro) ou 'continuous'; martelo com Tween.js; som do sino = parciais senoidais amortecidas (hum 0,5 · prime 1 · terça 1,2 · quinta 1,5 · nominal 2…) + reverberação, por THREE.PositionalAudio.

## 3. Igrejas
| Tipo | Planta, estrutura e peculiaridades |
|---|---|
| Românica (séc. XI–XII) | Basílica de três naves, arcos plenos sobre pilares, abóbada de berço (paredes grossas, janelas pequenas), abside semicircular, torre-campanário, portal com arquivoltas, piso de lajes. |
| Gótica (séc. XII–XV) | Cruz latina com transepto, arcos ogivais, abóbada de nervuras; contrafortes e arcobotantes levam o empuxo para fora e liberam as paredes para vitrais altos; rosácea; torres com flechas; abside poligonal; piso em xadrez. |
| Barroca colonial mineira (séc. XVIII) | Nave única + capela-mor estreita, fachada com frontão de volutas, portada em pedra-sabão e torres com coruchéus; retábulo em talha dourada, púlpitos, forro pintado em perspectiva; sepultamentos sob o tabuado (campas numeradas); adro com escadaria e cruzeiro. |
| Bizantina / ortodoxa | Cruz grega sob cúpula sobre pendentes e tambor com janelas; iconóstase com as Portas Reais separa nave e santuário; mosaicos dourados; fiéis de pé, assentos junto às paredes (stasidia). |
| Modernista (anos 1940–60) | Casca de concreto em parábola (parede e cobertura numa peça), painel de azulejos, campanário separado ligado por marquise, vitrais em faixas, granilite. |
| Templo evangélico | Auditório voltado para o púlpito; palco, batistério de imersão, coral e instrumentos, som; sem imagens, cruz vazia; cadeiras estofadas. |
| Capela rural | Nave única, frontão triangular, espadana (parede sineira), ladrilho hidráulico, cruzeiro. |
- Elementos comuns de projeto: nártex/entrada, nave, presbitério elevado com altar e ambão, capela lateral (do Santíssimo / parecclesion / sala de oração), coro alto com órgão, pia batismal, sacristia; acústica longa (tempo de reverberação de ~2 s num templo de palavra a 6–8 s numa catedral gótica).
- Aplicado: vitrais em CanvasTexture com chumbo, um material por orientação de fachada — o brilho acompanha o ângulo entre a face e o Sol (`_sunDir`) e manchas coloridas aditivas são projetadas no piso ao longo da direção da luz; com "Vidros = físico", MeshPhysicalMaterial com transmissão e IOR 1,52 (refração). Bancos/cadeiras e Bíblias em InstancedMesh (uma `BookEntity` por assento). Voz `class ChurchScriptureVoice` com intervalo do painel; com a flag de desempenho "interiores = 0" ou a câmera fora, a voz congela e o interior é descartado (`dispose`).
- Textos bíblicos: ARC e NTLH são traduções da Sociedade Bíblica do Brasil, protegidas por direito autoral — o app traz referências e paráfrases próprias e permite colar os textos; links para cada versículo em bibliaonline.com.br (fonte indicada pelo usuário) e bible.com.

## 4. Cemitérios
| Tipo | Composição |
|---|---|
| Tradicional / monumental | Muros altos, portão com pilares e frontão, alamedas em cruz, quadras de jazigos (alvenaria revestida de mármore/granito, lápides, cruzes, anjos), mausoléus de família, capela-velório, ossuário, ciprestes. |
| Cemitério-parque (jardim) | Gramado contínuo com placas de bronze niveladas ao solo, árvores e lago, capela ecumênica; manutenção mecanizada; baixador mecânico do caixão. |
| Vertical | Prédio de lóculos (gavetas) em galerias abertas e ventiladas; ocupa fração da área; elevador. |
| Paroquial / rural | Junto à capela; muro baixo de pedra; portão coberto (lychgate); lápides verticais de pedra, cruzes de madeira e ferro; sino que dobra. |
| Militar | Lápides brancas idênticas em fileiras (cruz latina ou estrela de Davi), mastro com a bandeira a meio mastro, cenotáfio; honras com salva de três tiros e toque de silêncio. |
- Projeto/licenciamento: Resolução CONAMA 335/2003 (cemitérios horizontais e verticais: distância do lençol freático, drenagem, sistema de tratamento de efluentes nos verticais).
- Aplicado: `class BurialCeremony` com `class TaskQueue` (cortejo → posicionar → despedida → descer → fechar → saída); os 6 carregadores mantêm o lugar em volta do caixão (formação rígida); descida em −Y com Tween.js; Mesh de terra nova e lápide com ID dinâmico; túmulos em `obj.cemiterio.tumulos` (activeState → IndexedDB em lote).

Fontes: Science Museum Group — "Three train flatbed turret clock by E. Dent with double three-legged gravity escapement" e coleção de relógios de torre; Royal Museums Greenwich — "Eight-day duration bell-striking turret clock"; National Trust Collections — turret clock; FirgelliAuto — "Double Three-legged Gravity Escapement: How Denison's Turret Clock Mechanism Works"; St Peter's Chertsey — "Clock and Carillon Handbook"; FNDE — projetos padrão de escolas (memoriais descritivos publicados por prefeituras, ex.: Sobral/CE e São Gonçalo do Amarante/CE); Prefeitura de São Paulo (FabLab Livre SP) — "Projeto escola: programa de necessidades"; Revista Projetar (UFRN) — artigos sobre arquitetura escolar; Boundless Art History — nave, transepto e nártex; Lexicon of Architectural Terms (Illinois Wesleyan University); Resolução CONAMA nº 335, de 3/4/2003 (MMA); bibliaonline.com.br (ARC e NTLH, consulta dos textos); bible.com (versões 212 ARC e 211 NTLH).
