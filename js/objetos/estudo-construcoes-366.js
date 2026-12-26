/* js/objetos/estudo-construcoes-366.js — [366ª, lote 8] MODO ESTUDO DAS CONSTRUÇÕES (window.EstudoConstrucoes366)
 *
 * Pedido: "Pesquise sobre a história das construções, projetos ousados, problemas e soluções aplicadas a eles, construções na antiguidade e as
 * que mais se destacaram até os dias atuais. Problemas de engenharia e tecnologias que foram sendo descobertas e utilizadas nas construções.
 * Faça o modo estudo sobre as construções, colocando os exemplos em lista explicando os problemas e soluções, além das tecnologias da época
 * [...] do mesmo jeito que foi feito para o objeto televisão de tubo e carro, tão ou mais detalhado e cuidadoso."
 *
 * Mesma janela dos estudos (window.EstudoLab357, organização do estudo da TV de tubo): abas, velocidade/pausa, palco animado e texto, roteiro
 * guiado com voz. Abas:
 *  🏛️ Linha do tempo — 26 obras (Gizé → Sphere): escolha na lista; o palco mostra a linha do tempo e a silhueta na escala real (com uma pessoa
 *     e o chalé para comparar) e o texto traz local, época, medidas, câmaras/partes, O PROBLEMA, A SOLUÇÃO e AS TECNOLOGIAS DA ÉPOCA.
 *  ⚖️ Problemas e soluções — 7 problemas clássicos animados com "sem solução / com solução": empuxo do arco e da abóbada (contraforte e
 *     arcobotante), cúpula sem cimbre (anéis, espinha de peixe, casca dupla), recalque da fundação (Pisa), vento nos arranha-céus (recuos,
 *     amortecedor), vão da ponte (pênsil e estaiada), peso próprio e altura (aço, concreto de alto desempenho, elevador com freio) e
 *     terremoto (pendentes, isoladores).
 *  🔺 Tesoura do telhado — esforços na tesoura (empena comprimida, linha tracionada) com carga e inclinação; nomes das peças do telhado.
 *  🪵 Montando o chalé — o chalé do catálogo etapa por etapa (porão, assoalho, paredes, sótão, frechal, tesouras, terças, caibros, ripas,
 *     telhas) e o porquê de cada escolha.
 *  🧱 Tecnologias — dos blocos de pedra ao BIM: quando cada técnica apareceu e a altura máxima construída em cada época (gráfico).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  if (window.EstudoConstrucoes366) return;
  const TAU = Math.PI * 2;
  /* ═════════════ as obras ═════════════ */
  const O = [
    { k: 'piramide', n: 'Grande Pirâmide de Gizé', l: 'Egito', a: -2560, ep: 'c. 2560 a.C. (4ª dinastia, faraó Quéops/Khufu)', h: 146.6, w: 230.3, f: 'piramide', cor: '#e2c48a',
      med: 'Base de 230,3 m de lado, altura original de 146,6 m (hoje ~138,5 m, sem o revestimento de calcário branco). Cerca de 2,3 milhões de blocos, em média ~2,5 t.',
      par: 'Câmara do Rei (granito de Assuã) com 5 câmaras de alívio por cima; Câmara da Rainha; câmara subterrânea escavada na rocha; Grande Galeria (8,6 m de altura, 46,7 m de comprimento) e dutos estreitos.',
      pr: 'O peso de milhares de toneladas de pedra sobre o teto plano da câmara do Rei poderia partir as vigas de granito. E como alinhar e nivelar uma base de 5 hectares sem instrumentos ópticos?',
      so: 'Câmaras de alívio empilhadas e um telhado em "V" de grandes blocos de calcário desviam a carga para os lados. A base foi nivelada (erro de poucos centímetros) e orientada aos pontos cardeais com erro menor que 1/15 de grau — provavelmente com observação de estrelas e canais de água.',
      te: 'Ferramentas de cobre e de pedra dura (dolerito), trenós puxados sobre areia molhada, rampas, alavancas; barcos e canais: os papiros de Merer (Wadi al-Jarf) contam o transporte do calcário de Tura pelo Nilo.' },
    { k: 'partenon', n: 'Partenon', l: 'Atenas, Grécia', a: -438, ep: '447–432 a.C. (dedicado em 438 a.C.; Ictino e Calícrates, Fídias)', h: 13.7, w: 69.5, f: 'templo', cor: '#efe6d2',
      med: '69,5 × 30,9 m no estilóbato; 46 colunas dóricas externas de 10,4 m de altura.',
      par: 'Peristilo, pronaos, naos (cela com a estátua de Atena) e o opistódomo (tesouro); frisos e frontões esculpidos.',
      pr: 'Linhas perfeitamente retas e horizontais, vistas de longe, parecem "afundar" e as colunas parecem finas no meio.',
      so: 'Refinamentos ópticos: o estilóbato é curvo (sobe ~6 cm no meio dos lados curtos e ~11 cm nos longos), as colunas têm êntase (barriga leve) e inclinam um pouco para dentro; as das quinas são mais grossas.',
      te: 'Mármore pentélico cortado com precisão, sem argamassa: tambores das colunas centrados por pinos de madeira (empólios) e blocos presos com grampos de ferro em "duplo T" selados com chumbo derretido (contra a ferrugem e os terremotos).' },
    { k: 'coliseu', n: 'Coliseu (Anfiteatro Flávio)', l: 'Roma, Itália', a: 80, ep: '70–80 d.C. (Vespasiano e Tito)', h: 48, w: 189, f: 'coliseu', cor: '#d9c29a', cat: true,
      med: 'Elipse de 189 × 156 m, 48 m de altura; ~50 mil espectadores.',
      par: 'Arena de madeira sobre o hipogeu (túneis, jaulas e elevadores), cávea em setores, 80 arcos de entrada numerados, vomitórios, velário (toldo).',
      pr: 'Colocar e tirar 50 mil pessoas em minutos e sustentar arquibancadas altas sobre um terreno que fora um lago.',
      so: 'Anéis de arcos e abóbadas de berço radiais (galerias que são ao mesmo tempo estrutura e circulação), fundação em anel de concreto de 12 m de profundidade, ordens sobrepostas (toscana, jônica, coríntia).',
      te: 'Concreto romano (cal + pozolana vulcânica) no núcleo, travertino nos pilares, tijolo e tufo; guindastes de roda movidos por pessoas; grampos de ferro (os buracos que se veem hoje são de quem os arrancou na Idade Média).' },
    { k: 'panteao', n: 'Panteão', l: 'Roma, Itália', a: 125, ep: 'c. 113–125 d.C. (Adriano)', h: 43.3, w: 43.3, f: 'cupula', cor: '#cbb89a',
      med: 'Cúpula de 43,3 m de diâmetro — a altura até o óculo é a mesma (cabe uma esfera inteira dentro); óculo de 8,2 m.',
      par: 'Rotunda, pórtico de 16 colunas de granito egípcio, bloco de transição; caixotões (5 anéis de 28).',
      pr: 'Uma cúpula de concreto sem armadura tão grande ficaria pesada demais e racharia por tração nos anéis de baixo.',
      so: 'Concreto mais leve para cima: travertino na base, depois tufo e tijolo, e pedra-pomes no topo; a casca afina de ~6,4 m para ~1,2 m; caixotões tiram peso; anéis de "degraus" por fora seguram a base. É até hoje a maior cúpula de concreto não armado do mundo.',
      te: 'Concreto pozolânico, cimbramento de madeira gigante, tijolos de arco embutidos (arcos de descarga) nas paredes de 6 m.' },
    { k: 'muralha', n: 'Grande Muralha da China', l: 'norte da China', a: 1500, ep: 'séc. VII a.C. – XVII d.C. (trechos de tijolo: dinastia Ming, 1368–1644)', h: 8, w: 3000, f: 'muralha', cor: '#a8a08c',
      med: 'Todas as seções somam ~21 196 km (levantamento de 2012); muros de 6 a 8 m de altura, ~5 m de largura no topo nos trechos Ming.',
      par: 'Muro, ameias, torres de vigia e de sinais (fumaça de dia, fogo à noite), passos fortificados (Shanhaiguan, Jiayuguan), quartéis.',
      pr: 'Atravessar montanhas, desertos e planícies com o material que houvesse no lugar, por milhares de quilômetros.',
      so: 'Taipa (terra socada em formas, camada por camada) nos desertos, pedra nas montanhas e, nos Ming, tijolo cozido com argamassa de cal e arroz glutinoso — a amilopectina do arroz deixa a argamassa mais forte e impermeável.',
      te: 'Fornos de tijolo, taipa de pilão, padronização de tijolos com selo do fabricante (controle de qualidade).' },
    { k: 'hagia', n: 'Santa Sofia (Hagia Sophia)', l: 'Istambul, Turquia', a: 537, ep: '532–537 (Justiniano; Antêmio de Trales e Isidoro de Mileto)', h: 55.6, w: 82, f: 'basilica', cor: '#c79a7a',
      med: 'Cúpula de ~31 m de diâmetro a 55,6 m do chão; nave de ~82 × 73 m.',
      par: 'Cúpula central com 40 janelas na base, duas semicúpulas, pendentes, galerias, nártex; minaretes otomanos (séc. XV–XVI).',
      pr: 'Apoiar uma cúpula redonda sobre um quadrado de 4 pilares e aguentar terremotos: a primeira cúpula caiu em 558.',
      so: 'Pendentes (triângulos esféricos que passam do quadrado ao círculo), semicúpulas que escoram a central; reconstrução em 562 mais alta (menos empuxo) e contrafortes. As janelas da base fazem a cúpula parecer flutuar.',
      te: 'Tijolos finos com juntas grossas de argamassa (flexíveis em sismos), mármores de todo o império, mosaicos dourados.' },
    { k: 'notre', n: 'Catedral de Notre-Dame de Paris', l: 'Paris, França', a: 1345, ep: '1163–1345; restaurada após o incêndio de 2019 e reaberta em dezembro de 2024', h: 69, w: 128, f: 'catedral', cor: '#b9b2a2',
      med: '128 m de comprimento, abóbadas a 33 m, torres de 69 m; rosáceas de ~13 m.',
      par: 'Nave com abóbadas de nervuras, transepto, coro, deambulatório, duas torres, flecha, a "floresta" (telhado de carvalho do séc. XIII).',
      pr: 'Paredes altas e finas, cheias de vitrais, empurradas para fora pelo empuxo das abóbadas.',
      so: 'Arco ogival (empurra menos para os lados que o de volta inteira), abóbadas de nervuras e ARCOBOTANTES (dos primeiros em grande escala, ~1180) que levam o empuxo a contrafortes fora do prédio. Em 2019 o fogo destruiu a floresta e a flecha; a reconstrução usou carvalho trabalhado à mão com técnicas medievais.',
      te: 'Gabaritos de madeira, guindastes de roda, vitral com chumbo, ferro em tirantes; canteiro organizado por corporações de ofício.' },
    { k: 'florenca', n: 'Cúpula de Santa Maria del Fiore', l: 'Florença, Itália', a: 1436, ep: '1420–1436 (Filippo Brunelleschi)', h: 114.5, w: 45.5, f: 'cupula8', cor: '#c4673f',
      med: 'Vão de ~45,5 m (octógono), 114,5 m até o topo da lanterna; ~37 mil toneladas e mais de 4 milhões de tijolos.',
      par: 'Casca interna e casca externa com escada entre elas, 8 nervuras de canto e 16 intermediárias, lanterna de mármore.',
      pr: 'Não existia madeira (nem técnica) para um cimbramento capaz de sustentar uma cúpula desse vão enquanto a argamassa secava.',
      so: 'Construir SEM cimbre: tijolos em espinha de peixe (fiadas verticais que travam as horizontais enquanto secam), casca dupla mais leve, anéis de pedra e de madeira com grampos de ferro contra a tração, perfil de "quinto agudo".',
      te: 'Guindaste reversível movido por bois (Brunelleschi patenteou um barco de carga), tijolos em formatos especiais, tirantes.' },
    { k: 'humayun', n: 'Túmulo de Humayun', l: 'Délhi, Índia', a: 1572, ep: '1565–1572 (Mirak Mirza Ghiyas, para a viúva Bega Begum)', h: 47, w: 91, f: 'mausoleu', cor: '#b0553d',
      med: 'Plataforma de ~91 m de lado e 7 m de altura; cúpula dupla persa de ~42,5 m.',
      par: 'Câmara central octogonal com cenotáfio (o túmulo fica embaixo), 124 celas na plataforma, jardim charbagh em quatro partes com canais.',
      pr: 'Fazer um mausoléu imperial que impressionasse de longe e, por dentro, tivesse proporção humana.',
      so: 'Cúpula DUPLA: a de fora alta (silhueta) e a de dentro baixa (espaço); primeiro jardim-túmulo do subcontinente — modelo do Taj Mahal.',
      te: 'Arenito vermelho com mármore branco, arcos persas (iwans), alvenaria de pedra com argamassa de cal.' },
    { k: 'itimad', n: 'Túmulo de Itimad-ud-Daulah ("Pequeno Taj")', l: 'Agra, Índia', a: 1628, ep: '1622–1628 (Nur Jahan, para o pai)', h: 21, w: 21, f: 'mausoleu2', cor: '#ece3d0',
      med: 'Edifício de ~21 m de lado sobre plataforma, quatro torres octogonais nos cantos.',
      par: 'Câmara central com cenotáfios, pavilhão no telhado, jardim com canais.',
      pr: 'Decorar o mármore com desenhos coloridos que não desbotassem nem descolassem.',
      so: 'PIETRA DURA: pedras semipreciosas (cornalina, jaspe, lápis-lazúli, ônix) cortadas e encaixadas em sulcos no mármore — o primeiro grande exemplo mogol, antes do Taj.',
      te: 'Marchetaria de pedra, treliças de mármore (jali) para ventilar e filtrar a luz.' },
    { k: 'xa', n: 'Mesquita do Xá (Mesquita do Imã)', l: 'Isfahan, Irã', a: 1629, ep: '1611–1629 (xá Abbas I)', h: 52, w: 140, f: 'mesquita', cor: '#2f7fb0',
      med: 'Cúpula dupla de ~52 m de altura; minaretes de 42 m; portal na praça Naqsh-e Jahan.',
      par: 'Portal (iwan) com muqarnas, pátio com 4 iwans, sala de oração sob a cúpula, madraças laterais.',
      pr: 'O portal tinha de ficar alinhado com a praça, mas a sala de oração precisa olhar para Meca (45° de diferença); e cobrir tudo de azulejo levaria décadas.',
      so: 'Um vestíbulo em ângulo gira o eixo entre o portal e a mesquita. Azulejo HAFT-RANGI (sete cores pintadas num ladrilho só, queimado de uma vez) em vez do mosaico de peças cortadas — muito mais rápido. A cúpula tem um eco múltiplo famoso no centro.',
      te: 'Cúpula dupla com câmara de ar (isolamento térmico), muqarnas, cerâmica vidrada.' },
    { k: 'registan', n: 'Praça Registan', l: 'Samarcanda, Uzbequistão', a: 1660, ep: 'Madraça de Ulugh Beg (1417–1420), Sher-Dor (1619–1636), Tilya-Kori (1646–1660)', h: 33, w: 120, f: 'madrassa', cor: '#3c8fb5',
      med: 'Três madraças em "U" em volta da praça; portais (pishtaq) de ~35 m; minaretes de ~33 m.',
      par: 'Pátios com celas de estudantes em dois andares, salas de aula, mesquita (Tilya-Kori, com interior dourado).',
      pr: 'Terremotos inclinaram os minaretes e racharam portais ao longo dos séculos.',
      so: 'Em 1932 o engenheiro Vladimir Shukhov endireitou o minarete da madraça de Ulugh Beg com cabos e macacos, sem desmontá-lo; restaurações refizeram os mosaicos de azulejo.',
      te: 'Azulejo em mosaico (faiança cortada), tijolo cozido, cúpulas nervuradas timúridas; Ulugh Beg era astrônomo (observatório com sextante de 40 m).' },
    { k: 'taj', n: 'Taj Mahal', l: 'Agra, Índia', a: 1653, ep: '1632–1653 (Shah Jahan, para Mumtaz Mahal; Ustad Ahmad Lahauri)', h: 73, w: 95, f: 'taj', cor: '#f2efe6',
      med: 'Plataforma de 95 m de lado; mausoléu de ~57 m de lado; altura total ~73 m; minaretes de ~40 m.',
      par: 'Câmara octogonal com cenotáfios e os túmulos verdadeiros embaixo, cúpula dupla (a interna bem mais baixa), quatro minaretes, mesquita e casa de hóspedes simétricas, jardim charbagh de 300 m.',
      pr: 'Um edifício pesado de mármore na margem de um rio (Yamuna) e minaretes altos ao lado do túmulo.',
      so: 'Fundação em poços de alvenaria cheios de entulho e pedra; os minaretes são levemente inclinados para FORA — se caíssem, cairiam longe do túmulo. Simetria e ilusões (as letras do Corão aumentam com a altura para parecerem do mesmo tamanho).',
      te: 'Mármore de Makrana trazido por ~1 000 elefantes, pietra dura com 28 tipos de pedra, andaimes de tijolo, sistema hidráulico de fontes.' },
    { k: 'azul', n: 'Mesquita Azul (do Sultão Ahmed)', l: 'Istambul, Turquia', a: 1616, ep: '1609–1616 (Sedefkâr Mehmed Ağa)', h: 43, w: 72, f: 'mesquita2', cor: '#5f87b3',
      med: 'Cúpula de 23,5 m de diâmetro e 43 m de altura; seis minaretes; ~72 × 64 m.',
      par: 'Cúpula central, quatro semicúpulas, pátio com fonte, mihrab de mármore; mais de 20 mil azulejos de Iznik; 260 janelas.',
      pr: 'Abrir um salão grande e claro sem pilares no meio, em zona de terremoto.',
      so: 'Quatro pilares "pés de elefante" (~5 m de diâmetro) e semicúpulas em cascata que distribuem o empuxo da cúpula até o chão.',
      te: 'Azulejos de Iznik (fritas de quartzo), chumbo nas coberturas, alvenaria de pedra lavrada.' },
    { k: 'eiffel', n: 'Torre Eiffel', l: 'Paris, França', a: 1889, ep: '1887–1889 (Gustave Eiffel; engenheiros Koechlin e Nouguier, arquiteto Sauvestre)', h: 330, w: 125, f: 'eiffel', cor: '#7a5a3a',
      med: '300 m na inauguração (330 m hoje, com antenas); base de 125 m; 18 038 peças de ferro pudlado e ~2,5 milhões de rebites; ~7 300 t de ferro.',
      par: '3 plataformas, elevadores nos pilares inclinados, escadas (1 665 degraus até o topo).',
      pr: 'O vento: uma torre de 300 m de treliça leve precisava resistir a rajadas fortes e ser montada sem acidentes, no prazo da Exposição Universal.',
      so: 'A curva dos pilares segue o momento do vento (forma calculada); treliças abertas deixam o vento passar. Peças pré-fabricadas e furadas na fábrica com precisão de 0,1 mm, montagem por guindastes que subiam pela própria torre.',
      te: 'Ferro pudlado, rebites a quente, cálculo gráfico (estática gráfica), elevadores hidráulicos.' },
    { k: 'empire', n: 'Empire State Building', l: 'Nova York, EUA', a: 1931, ep: '1930–1931 (Shreve, Lamb & Harmon)', h: 443, w: 129, f: 'arranha', cor: '#9aa3ad',
      med: '381 m até o teto (443 m com a antena), 102 andares; ~57 mil t de aço; construído em ~410 dias.',
      par: 'Núcleo com 73 elevadores, mirantes do 86º e do 102º andar, mastro (pensado para dirigíveis).',
      pr: 'Prazo: erguer o prédio mais alto do mundo em pouco mais de um ano, com a logística no meio de Manhattan.',
      so: 'Linha de montagem vertical: aço pré-cortado chegava na hora certa, trilhos e vagonetes em cada andar, até 4,5 andares por semana; estrutura de aço com vigas rebitadas e recuos exigidos pela lei de zoneamento de 1916.',
      te: 'Aço laminado, elevadores elétricos com freio de segurança (Otis, 1853/57), concreto e calcário de Indiana no revestimento.' },
    { k: 'golden', n: 'Ponte Golden Gate', l: 'São Francisco, EUA', a: 1937, ep: '1933–1937 (Joseph Strauss, Charles Ellis, Leon Moisseiff)', h: 227, w: 2737, f: 'ponte', cor: '#c0362c',
      med: 'Vão central de 1 280 m (o maior do mundo até 1964), torres de 227 m, cabos de 0,92 m com 27 572 fios cada; 2 737 m no total.',
      par: 'Duas torres, dois cabos principais, pendurais, tabuleiro treliçado, ancoragens de concreto.',
      pr: 'Correntes fortes, neblina e vento no estreito; trabalho perigoso em altura.',
      so: 'Ponte PÊNSIL: os cabos (tração) levam o peso às torres (compressão) e às ancoragens. Uma rede de segurança sob o tabuleiro salvou 19 operários. Depois do colapso da ponte de Tacoma (1940), o tabuleiro ganhou contraventamento (1954).',
      te: 'Fiação dos cabos no local (fio por fio), aço de alta resistência, tinta "laranja internacional" contra a maresia.' },
    { k: 'brasilia', n: 'Catedral Metropolitana de Brasília', l: 'Brasília, Brasil', a: 1970, ep: 'estrutura 1959–1960; inaugurada em 1970 (Oscar Niemeyer; cálculo de Joaquim Cardozo)', h: 40, w: 60, f: 'hiperboloide', cor: '#e8edf0',
      med: '16 pilares de concreto de ~90 t; 60 m de diâmetro; 40 m de altura; nave abaixo do nível do chão.',
      par: 'Pilares em forma de hiperboloide de revolução, vitrais (Marianne Peretti, 1990), anjos suspensos, batistério e campanário separados.',
      pr: 'Pilares finos e curvos que se juntam no alto tendem a abrir (para fora) embaixo e a se esmagar no topo.',
      so: 'Anel de compressão no alto e anel de tração (laje) na base equilibram os pilares; o hiperboloide pode ser feito com fôrmas de linhas retas.',
      te: 'Concreto armado moldado no local, pré-moldados, cálculo à mão; Brasília inteira (plano de Lucio Costa) foi erguida em ~41 meses.' },
    { k: 'sydney', n: 'Ópera de Sydney', l: 'Sydney, Austrália', a: 1973, ep: '1959–1973 (Jørn Utzon; engenharia Ove Arup)', h: 65, w: 183, f: 'concha', cor: '#f4f1ea',
      med: 'Conchas de até 65 m; 183 × 120 m; mais de 1 milhão de azulejos suecos.',
      par: 'Salas de concerto e de ópera sob as conchas, pódio de concreto com as áreas técnicas.',
      pr: 'As conchas desenhadas livremente não tinham geometria calculável nem construível: anos de impasse e o custo foi de 7 para 102 milhões de dólares australianos.',
      so: 'A "solução esférica" (1961): todas as conchas são gomos de uma MESMA esfera de 75,2 m de raio — as nervuras viram peças pré-moldadas iguais, montadas com uma treliça-guia.',
      te: 'Um dos primeiros usos de computador na análise estrutural, concreto pré-moldado protendido, azulejos Höganäs autolimpantes.' },
    { k: 'pisa', n: 'Torre de Pisa', l: 'Pisa, Itália', a: 1372, ep: '1173–1372', h: 56, w: 15.5, f: 'pisa', cor: '#ece6d6', cat: true,
      med: '56 m de altura, ~14 500 t; inclinação que chegou a ~5,5° e hoje é ~3,97°.',
      par: 'Poço central, escada helicoidal de 294 degraus, 8 andares de arcadas, cela dos sinos.',
      pr: 'Fundação rasa (3 m) sobre argila mole: a torre começou a afundar de um lado já no 3º andar.',
      so: 'As obras pararam ~100 anos (o solo adensou e ganhou força); os andares de cima foram feitos curvos para compensar. De 1990 a 2001, a SUBESCAVAÇÃO tirou ~38 m³ de solo sob o lado alto e reduziu a inclinação ~0,5°.',
      te: 'Alvenaria de mármore; contrapesos de chumbo e cabos temporários no reforço moderno; monitoramento por instrumentos.' },
    { k: 'millau', n: 'Viaduto de Millau', l: 'Millau, França', a: 2004, ep: '2001–2004 (Michel Virlogeux e Norman Foster)', h: 343, w: 2460, f: 'estaiada', cor: '#dfe3e6',
      med: '2 460 m de comprimento; pilar P2 de 245 m (o mais alto do mundo); topo do mastro a 343 m; tabuleiro a 270 m do rio Tarn.',
      par: '7 pilares de concreto que se dividem em dois no alto, 7 mastros com estais, tabuleiro de aço de 36 000 t.',
      pr: 'Vencer um vale fundo e largo, com ventos fortes, sem apoios no meio dos vãos de 342 m.',
      so: 'Ponte ESTAIADA multivãos; o tabuleiro de aço foi LANÇADO (empurrado) dos dois lados por macacos hidráulicos controlados por computador e GPS, sobre pilares provisórios; para-ventos de 3 m protegem os carros.',
      te: 'Concreto de alto desempenho em fôrmas deslizantes, perfil aerodinâmico testado em túnel de vento, estais de aço galvanizado.' },
    { k: 'burj', n: 'Burj Khalifa', l: 'Dubai, Emirados Árabes Unidos', a: 2010, ep: '2004–2010 (SOM: Adrian Smith e Bill Baker)', h: 828, w: 80, f: 'burj', cor: '#c9d6df',
      med: '828 m, 163 andares; radier sobre 192 estacas de ~1,5 m × 43 m.',
      par: 'Núcleo hexagonal com três "asas" (planta em Y), residências, hotel, escritórios, mirantes a 555 m.',
      pr: 'O vento: em prédios muito altos, os redemoinhos (vórtices) se soltam de um lado e do outro e fazem o prédio balançar.',
      so: 'NÚCLEO COM CONTRAFORTES (as três asas escoram o núcleo) e recuos em espiral a cada poucos andares — "confundir o vento": os vórtices não se organizam. Dezenas de testes em túnel de vento.',
      te: 'Concreto de alto desempenho bombeado a ~600 m de altura (recorde), concretagem noturna com gelo na mistura, elevadores de dois andares.' },
    { k: 'hzmb', n: 'Ponte Hong Kong–Zhuhai–Macau', l: 'delta do rio das Pérolas, China', a: 2018, ep: '2009–2018', h: 163, w: 55000, f: 'ponteTunel', cor: '#8fa3b1',
      med: '55 km no total; 29,6 km de pontes estaiadas, túnel imerso de 6,7 km entre duas ilhas artificiais.',
      par: 'Três pontes estaiadas, ilhas leste e oeste, túnel de 33 elementos.',
      pr: 'Cruzar a rota de navios e o cone de aproximação do aeroporto (sem pontes altas), em mar com tufões, por 120 anos.',
      so: 'Trecho em TÚNEL IMERSO: elementos de 180 m e ~80 000 t, pré-fabricados e afundados numa vala dragada; ilhas feitas com 120 cilindros de aço gigantes cravados no fundo.',
      te: 'Fábricas de pré-moldados, posicionamento por GPS submarino, concreto marinho de longa duração.' },
    { k: 'sphere', n: 'Sphere', l: 'Las Vegas, EUA', a: 2023, ep: '2018–2023 (Populous)', h: 112, w: 157, f: 'esfera', cor: '#30343a',
      med: '157 m de diâmetro, 112 m de altura; exosfera com ~1,2 milhão de "discos" de LED (~54 000 m²); tela interna de 16K × 16K (~15 000 m²).',
      par: 'Arena para ~17 500 pessoas sob uma cúpula-tela, estrutura de aço, sistema de som com ~167 mil alto-falantes.',
      pr: 'Fazer imagens perfeitas numa superfície curva enorme, por dentro e por fora, e som nítido em qualquer assento.',
      so: 'Estrutura de aço em treliça esférica com painéis de LED fixados na casca; som por "beamforming" (cada feixe é dirigido); imagem distribuída para uma tela curva calibrada.',
      te: 'LEDs, computação gráfica em tempo real, impressão 3D de peças, BIM.' },
    { k: 'enxaimel', n: 'Casas em enxaimel (imigração alemã)', l: 'Santa Catarina e Rio Grande do Sul, Brasil', a: 1870, ep: 'séc. XIX (Pomerode, Blumenau, São Leopoldo)', h: 9, w: 10, f: 'enxaimel', cor: '#8c5a32',
      med: 'Casas de 1 a 2 pavimentos, telhado íngreme (~45°–60°).',
      par: 'Esqueleto de madeira (baldrame, esteios, travessas e mãos-francesas) com preenchimento de tijolos; sótão para guardar grãos.',
      pr: 'Construir rápido, com a madeira da mata e a técnica trazida da Europa, num clima de chuva forte.',
      so: 'Estrutura de madeira encaixada (malhete, cavilhas) e paredes de tijolo nos vãos; telhado íngreme e beirais largos; porão de pedra para isolar a madeira da umidade do chão — a mesma lógica do chalé deste catálogo.',
      te: 'Carpintaria de encaixe, olarias locais, telhas francesas (Marselha) a partir do fim do séc. XIX.' },
    { k: 'chale', n: 'Chalé de madeira da serra', l: 'serra gaúcha e catarinense, Brasil', a: 1950, ep: 'séc. XX (inspirado nos chalés alpinos)', h: 10, w: 9, f: 'chale', cor: '#a8703f',
      med: 'O do catálogo: corpo de 7,2 × 9,0 m, porão de 2,25 m, térreo de 2,85 m, sótão sob telhado de 45° (cumeeira a ~9,7 m).',
      par: 'Porão de pedra, assoalho sobre barrotes, paredes de tábuas, sótão com a estrutura do telhado à mostra, varanda.',
      pr: 'Frio, chuva e às vezes geada/neve; madeira apodrece com umidade; aproveitar o volume do telhado.',
      so: 'Porão de pedra que afasta a madeira do chão úmido; telhado íngreme (escoa a água e a neve) com tacaniças; sótão habitável; beirais largos protegem as paredes.',
      te: 'Madeira de pinho/araucária e eucalipto tratado, tábuas macho-e-fêmea, tesouras de linha alta, telhas francesas.' },
  ];
  O.sort((p, q) => p.a - q.a);
  const OBRA = (k) => O.find((x) => x.k === k) || O[0];
  const fmtAno = (a) => (a < 0 ? (-a) + ' a.C.' : a + '');

  /* ═════════════ desenho das silhuetas (normalizadas: largura w, altura h em metros) ═════════════ */
  const LONGA = { muralha: 1, ponte: 1, ponteTunel: 1, estaiada: 1 };
  function silhueta(g, ob, x, base, esc, t, wMax) {
    const h = ob.h * esc, w = Math.min(ob.w * esc, wMax || 1e9), c = ob.cor; g.save(); g.translate(x, base); g.fillStyle = c; g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 1;
    const P = (pts) => { g.beginPath(); pts.forEach(([a, b], i) => (i ? g.lineTo(a, -b) : g.moveTo(a, -b))); g.closePath(); g.fill(); g.stroke(); };
    const R = (a, b, ww, hh) => { g.fillRect(a, -b - hh, ww, hh); g.strokeRect(a, -b - hh, ww, hh); };
    const dome = (cx, b, r, k) => { g.beginPath(); g.ellipse(cx, -b, r, r * (k || 1), 0, Math.PI, TAU); g.closePath(); g.fill(); g.stroke(); };
    switch (ob.f) {
      case 'piramide': P([[-w / 2, 0], [w / 2, 0], [0, h]]); break;
      case 'templo': R(-w / 2, 0, w, h * 0.12); for (let i = 0; i < 8; i++) R(-w / 2 + w * (0.04 + i * 0.123), h * 0.12, w * 0.05, h * 0.62); R(-w / 2, h * 0.74, w, h * 0.1); P([[-w / 2, h * 0.84], [w / 2, h * 0.84], [0, h]]); break;
      case 'coliseu': R(-w / 2, 0, w, h); g.fillStyle = 'rgba(0,0,0,.35)'; for (let r = 0; r < 3; r++) for (let i = 0; i < 10; i++) g.fillRect(-w / 2 + w * (0.03 + i * 0.097), -(h * (0.05 + r * 0.24)) - h * 0.16, w * 0.06, h * 0.16); break;
      case 'cupula': R(-w / 2, 0, w, h * 0.45); dome(0, h * 0.45, w / 2, 0.55 * h / (w / 2) * 0.95 > 1 ? 1 : 1.1 * (h * 0.55) / (w / 2)); R(-w * 0.62, 0, w * 0.22, h * 0.5); break;
      case 'muralha': { g.beginPath(); g.moveTo(-w / 2, 0); for (let i = 0; i <= 60; i++) { const xx = -w / 2 + w * i / 60; g.lineTo(xx, -h * (1 + 0.5 * Math.sin(i * 0.7)) - (i % 6 === 0 ? h * 0.6 : 0)); } g.lineTo(w / 2, 0); g.closePath(); g.fill(); g.stroke(); break; }
      case 'basilica': R(-w / 2, 0, w, h * 0.5); dome(0, h * 0.5, w * 0.2, 1.15); dome(-w * 0.22, h * 0.45, w * 0.12, 0.8); dome(w * 0.22, h * 0.45, w * 0.12, 0.8); [-0.48, 0.48].forEach((f) => R(w * f - 1, 0, 2, h * 1.0)); break;
      case 'catedral': R(-w / 2, 0, w * 0.65, h * 0.5); P([[-w / 2, h * 0.5], [w * 0.15, h * 0.5], [-w * 0.18, h * 0.62]]); R(-w / 2, 0, w * 0.15, h); R(-w * 0.3, 0, w * 0.15, h); P([[w * 0.0, h * 0.5], [w * 0.04, h * 0.5], [w * 0.02, h * 1.3]]); for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(w * 0.17 + i * w * 0.08, -h * 0.05); g.quadraticCurveTo(w * 0.12 + i * w * 0.08, -h * 0.45, w * 0.06 + i * w * 0.08, -h * 0.45); g.stroke(); } break;
      case 'cupula8': R(-w * 1.2, 0, w * 2.4, h * 0.45); P([[-w / 2, h * 0.45], [w / 2, h * 0.45], [w * 0.38, h * 0.72], [w * 0.12, h * 0.86], [-w * 0.12, h * 0.86], [-w * 0.38, h * 0.72]]); R(-w * 0.05, h * 0.86, w * 0.1, h * 0.14); break;
      case 'mausoleu': R(-w / 2, 0, w, h * 0.15); R(-w * 0.32, h * 0.15, w * 0.64, h * 0.45); dome(0, h * 0.6, w * 0.17, 1.6); break;
      case 'mausoleu2': R(-w / 2, 0, w, h * 0.7); [-0.5, 0.42].forEach((f) => R(w * f, 0, w * 0.08, h)); R(-w * 0.15, h * 0.7, w * 0.3, h * 0.2); break;
      case 'mesquita': case 'mesquita2': R(-w / 2, 0, w, h * 0.35); dome(0, h * 0.35, w * 0.2, ob.f === 'mesquita' ? 1.6 : 1.05); if (ob.f === 'mesquita2') { dome(-w * 0.25, h * 0.33, w * 0.1, 0.9); dome(w * 0.25, h * 0.33, w * 0.1, 0.9); [-0.46, -0.3, 0.3, 0.46].forEach((f) => { const mw = w * 0.012; R(w * f - mw, 0, mw * 2, h * 1.3); P([[w * f - mw * 1.3, h * 1.3], [w * f + mw * 1.3, h * 1.3], [w * f, h * 1.48]]); }); } else [-0.3, 0.3].forEach((f) => R(w * f - 1.2, 0, 2.4, h * 0.85)); break;
      case 'madrassa': for (let k = -1; k <= 1; k++) { const cx = k * w * 0.36; R(cx - w * 0.14, 0, w * 0.28, h * 0.6); R(cx - w * 0.07, 0, w * 0.14, h * 1.05); [-0.15, 0.15].forEach((f) => R(cx + w * f - 1, 0, 2, h)); if (k) dome(cx, h * 0.6, w * 0.06, 1.3); } break;
      case 'taj': R(-w / 2, 0, w, h * 0.09); R(-w * 0.3, h * 0.09, w * 0.6, h * 0.36); g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(-w * 0.09, -h * 0.4, w * 0.18, h * 0.28); g.fillStyle = c; R(-w * 0.12, h * 0.45, w * 0.24, h * 0.06); g.beginPath(); g.moveTo(-w * 0.12, -h * 0.51); g.bezierCurveTo(-w * 0.2, -h * 0.7, -w * 0.1, -h * 0.86, 0, -h * 0.9); g.bezierCurveTo(w * 0.1, -h * 0.86, w * 0.2, -h * 0.7, w * 0.12, -h * 0.51); g.closePath(); g.fill(); g.stroke(); R(-w * 0.005, h * 0.9, w * 0.01, h * 0.1); [-0.22, 0.22].forEach((f) => { R(w * f - w * 0.03, h * 0.45, w * 0.06, h * 0.05); dome(w * f, h * 0.5, w * 0.03, 1.2); }); [-0.47, 0.47].forEach((f) => { R(w * f - w * 0.012, h * 0.09, w * 0.024, h * 0.46); dome(w * f, h * 0.55, w * 0.02, 1.4); }); break;
      case 'eiffel': { g.beginPath(); g.moveTo(-w / 2, 0); g.quadraticCurveTo(-w * 0.12, -h * 0.25, -w * 0.04, -h * 0.75); g.lineTo(-1, -h); g.lineTo(1, -h); g.lineTo(w * 0.04, -h * 0.75); g.quadraticCurveTo(w * 0.12, -h * 0.25, w / 2, 0); g.lineTo(w * 0.28, 0); g.quadraticCurveTo(0, -h * 0.17, -w * 0.28, 0); g.closePath(); g.fill(); g.stroke(); R(-w * 0.3, h * 0.19, w * 0.6, h * 0.02); R(-w * 0.12, h * 0.38, w * 0.24, h * 0.015); break; }
      case 'arranha': R(-w / 2, 0, w, h * 0.2); R(-w * 0.38, h * 0.2, w * 0.76, h * 0.45); R(-w * 0.25, h * 0.65, w * 0.5, h * 0.16); R(-w * 0.12, h * 0.81, w * 0.24, h * 0.06); R(-1, h * 0.87, 2, h * 0.13); break;
      case 'ponte': case 'estaiada': case 'ponteTunel': { const L = Math.min(w, 1e9); R(-L / 2, h * 0.25, L, Math.max(2, h * 0.02)); const tw = ob.f === 'ponte' ? [-0.23, 0.23] : ob.f === 'estaiada' ? [-0.42, -0.28, -0.14, 0, 0.14, 0.28, 0.42] : [-0.2, 0.05]; tw.forEach((f) => { R(L * f - 2, 0, 4, h); g.strokeStyle = '#cbd5e1'; g.lineWidth = 1; if (ob.f !== 'ponte') for (let i = 1; i <= 4; i++) { g.beginPath(); g.moveTo(L * f, -h * 0.95); g.lineTo(L * f - i * L * 0.016, -h * 0.26); g.moveTo(L * f, -h * 0.95); g.lineTo(L * f + i * L * 0.016, -h * 0.26); g.stroke(); } }); if (ob.f === 'ponte') { g.strokeStyle = c; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-L / 2, -h * 0.3); g.quadraticCurveTo(-L * 0.36, -h * 1.1, -L * 0.23, -h); g.quadraticCurveTo(0, -h * 0.05, L * 0.23, -h); g.quadraticCurveTo(L * 0.36, -h * 1.1, L / 2, -h * 0.3); g.stroke(); } break; }
      case 'hiperboloide': { for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + t * 0.2, xa = Math.cos(a) * w / 2; g.beginPath(); g.moveTo(xa, 0); g.quadraticCurveTo(xa * 0.25, -h * 0.55, xa * 0.55, -h); g.lineWidth = 3; g.strokeStyle = c; g.stroke(); } g.lineWidth = 1; break; }
      case 'concha': [[-0.4, 0.8], [-0.15, 1], [0.12, 0.85], [0.35, 0.6]].forEach(([f, k]) => { g.beginPath(); g.moveTo(w * f - w * 0.12, -h * 0.25); g.quadraticCurveTo(w * f + w * 0.02, -h * (0.25 + 0.75 * k) - h * 0.1, w * f + w * 0.12, -h * 0.25); g.closePath(); g.fill(); g.stroke(); }); R(-w / 2, 0, w, h * 0.25); break;
      case 'pisa': g.rotate(4 * Math.PI / 180); R(-w / 2, 0, w, h); g.fillStyle = 'rgba(0,0,0,.3)'; for (let r = 0; r < 7; r++) g.fillRect(-w / 2, -h * (0.12 + r * 0.12), w, 1); break;
      case 'burj': [[0.5, 0.22], [0.4, 0.38], [0.3, 0.55], [0.2, 0.7], [0.12, 0.82], [0.06, 0.92]].forEach(([f, k], i, A) => R(-w * f, (i ? A[i - 1][1] : 0) * h, w * f * 2, (k - (i ? A[i - 1][1] : 0)) * h)); R(-1, 0.92 * h, 2, 0.08 * h); break;
      case 'esfera': g.beginPath(); g.rect(-w, -h - 2, w * 2, h + 2); g.clip(); g.beginPath(); g.arc(0, -h + w / 2, w / 2, 0, TAU); g.fill(); g.save(); g.clip(); { const n = 14, cw = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const v = 0.5 + 0.5 * Math.sin(i * 0.6 + j * 0.45 + t * 1.5); g.fillStyle = 'hsl(' + ((200 + i * 9 + t * 25) % 360) + ',75%,' + (25 + 35 * v) + '%)'; g.fillRect(-w / 2 + i * cw, -h + j * cw, cw - 0.5, cw - 0.5); } } g.restore(); g.stroke(); break;
      case 'enxaimel': case 'chale': R(-w / 2, 0, w, h * (ob.f === 'chale' ? 0.25 : 0.12)); R(-w / 2, h * (ob.f === 'chale' ? 0.25 : 0.12), w, h * 0.33); P([[-w / 2 - 1, h * (ob.f === 'chale' ? 0.58 : 0.45)], [w / 2 + 1, h * (ob.f === 'chale' ? 0.58 : 0.45)], [0, h]]); if (ob.f === 'enxaimel') { g.strokeStyle = '#3b2410'; g.lineWidth = Math.max(1, esc * 0.25); for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(-w / 2 + i * w / 4, -h * 0.12); g.lineTo(-w / 2 + i * w / 4, -h * 0.45); g.stroke(); } g.beginPath(); g.moveTo(-w / 2, -h * 0.12); g.lineTo(-w / 4, -h * 0.45); g.moveTo(w / 2, -h * 0.12); g.lineTo(w / 4, -h * 0.45); g.stroke(); } break;
      default: R(-w / 2, 0, w, h);
    }
    g.restore();
  }
  function pessoa(g, x, base, esc) { const h = 1.75 * esc; if (h < 2) return; g.fillStyle = '#facc15'; g.beginPath(); g.arc(x, base - h * 0.9, h * 0.1, 0, TAU); g.fill(); g.fillRect(x - h * 0.08, base - h * 0.8, h * 0.16, h * 0.45); g.fillRect(x - h * 0.06, base - h * 0.35, h * 0.05, h * 0.35); g.fillRect(x + h * 0.01, base - h * 0.35, h * 0.05, h * 0.35); }

  /* ═════════════ aba: linha do tempo ═════════════ */
  const xAno = (a, x0, W) => { const f = 1 - Math.log(2040 - a) / Math.log(2040 + 2700); return x0 + f / (1 - Math.log(15) / Math.log(4740)) * W; };
  function desLinha(g, W, H, st) {
    const ob = OBRA(st.obra), y0 = 44, x0 = 20, LW = W - 40; g.font = '11px system-ui'; g.textAlign = 'center';
    g.strokeStyle = '#334155'; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + LW, y0); g.stroke();
    [-2500, 0, 1000, 1500, 1800, 1900, 1950, 2000].forEach((a) => { const x = xAno(a, x0, LW); g.fillStyle = '#64748b'; g.fillRect(x - 0.5, y0 - 5, 1, 10); g.fillText(a < 0 ? -a + ' a.C.' : a, x, y0 + 18); });
    const ult = [-1e9, -1e9], xs = xAno(ob.a, x0, LW), selX = Math.min(W - 90, Math.max(90, xs)); g.font = 'bold 12px system-ui'; const selW = g.measureText(ob.n).width / 2 + 8; g.font = '9px system-ui';
    O.forEach((o) => { const x = xAno(o.a, x0, LW), sel = o.k === ob.k; g.fillStyle = sel ? '#fde68a' : o.cor; g.beginPath(); g.arc(x, y0, sel ? 7 : 4, 0, TAU); g.fill(); if (sel) return; const nm = o.n.split(' (')[0].slice(0, 18), lw = g.measureText(nm).width; for (let r = 0; r < 2; r++) { if (x - lw / 2 > ult[r] + 4 && (r === 1 || Math.abs(x - selX) > selW + lw / 2)) { ult[r] = x + lw / 2; g.fillStyle = 'rgba(148,163,184,.75)'; g.fillText(nm, x, r ? y0 + 32 : y0 - 12); break; } } });
    g.fillStyle = '#fde68a'; g.font = 'bold 12px system-ui'; g.fillText(ob.n, selX, y0 - 12); g.font = '11px system-ui';
    /* silhueta na escala, com pessoa e chalé */
    const base = H - 40, hDisp = base - y0 - 80, wDisp = W - 90, fh = ob.f === 'mesquita2' ? 1.48 : ob.f === 'basilica' ? 1.05 : ob.f === 'cupula8' ? 1 : 1, esc = LONGA[ob.f] ? Math.min(hDisp / ob.h, ob.f === 'muralha' ? 1e9 : hDisp / ob.h) * (ob.f === 'muralha' ? 0.25 : 1) : Math.min(hDisp / Math.max(ob.h * fh, 2), wDisp / Math.max(ob.w, 2));
    g.fillStyle = '#1e293b'; g.fillRect(0, base, W, 2); silhueta(g, ob, W / 2, base, esc, st.t, LONGA[ob.f] ? wDisp : 0);
    const ch = O.find((o) => o.k === 'chale'); if (ob.k !== 'chale' && ch.h * esc > 3) { g.globalAlpha = 0.85; silhueta(g, ch, W / 2 + Math.min(ob.w * esc / 2, wDisp / 2) + 14, base, esc, 0); g.globalAlpha = 1; }
    pessoa(g, 30, base, esc);
    /* régua de altura */
    const passo = [1, 2, 5, 10, 20, 50, 100, 200, 500].find((p) => p * esc > 40) || 1000; g.strokeStyle = '#94a3b8'; g.fillStyle = '#94a3b8'; g.textAlign = 'left'; g.font = '10px system-ui';
    for (let m = 0; m * esc < hDisp + 30; m += passo) { const y = base - m * esc; g.beginPath(); g.moveTo(W - 22, y); g.lineTo(W - 14, y); g.stroke(); g.fillText(m + ' m', W - 58, y + 3); }
    g.textAlign = 'center'; g.fillStyle = '#e2e8f0'; g.font = 'bold 13px system-ui'; g.fillText(ob.n + ' — ' + (ob.h >= 100 ? Math.round(ob.h) : ob.h) + ' m', W / 2, base + 20);
    if (LONGA[ob.f]) { g.font = '10px system-ui'; g.fillStyle = '#94a3b8'; g.fillText('(comprimento fora de escala — só um trecho)', W / 2, base + 33); }
  }
  const txtObra = (st) => { const o = OBRA(st.obra); return '<h4>' + o.n + '</h4><p><b>' + o.l + '</b> · ' + o.ep + '</p><p>📏 ' + o.med + '</p><p>🏛️ <b>Partes e câmaras:</b> ' + o.par + '</p><h4>⚠️ O problema</h4><p>' + o.pr + '</p><h4>✅ A solução</h4><p>' + o.so + '</p><h4>🛠️ Tecnologias da época</h4><p>' + o.te + '</p>' + (o.cat ? '<p style="opacity:.8">🏛️ Esta obra está no catálogo (Construções / Cultura).</p>' : ''); };

  /* ═════════════ aba: problemas e soluções ═════════════ */
  const PROB = {
    arco: { n: 'Empuxo do arco e da abóbada', ex: 'Notre-Dame, Coliseu, aquedutos',
      t: 'Um arco transforma o peso em COMPRESSÃO, mas empurra os apoios para FORA (empuxo horizontal) — quanto mais achatado, maior o empuxo. Uma parede alta e fina tomba. <b>Soluções:</b> arco ogival (mais alto, menos empuxo), paredes grossas (romanos), CONTRAFORTES e ARCOBOTANTES (góticos), ou um tirante de ferro que segura as duas pontas.' },
    cupula: { n: 'Cúpula sem cimbre', ex: 'Panteão, Florença, Santa Sofia',
      t: 'Numa cúpula, os "meridianos" ficam comprimidos, mas os "paralelos" de baixo (abaixo de ~52° do topo) ficam TRACIONADOS e abrem rachaduras verticais. <b>Soluções:</b> anéis/correntes de ferro, pedra e madeira (Florença), concreto mais leve no alto e paredes grossas embaixo (Panteão), pendentes e semicúpulas (Santa Sofia) e, em Florença, tijolos em espinha de peixe que dispensaram o cimbramento.' },
    fundacao: { n: 'Recalque da fundação', ex: 'Torre de Pisa, Cidade do México, Santos (SP)',
      t: 'Solo mole (argila) adensa com o peso e afunda devagar; se afunda mais de um lado (recalque diferencial), o prédio inclina — e a inclinação aumenta o peso daquele lado (efeito que se realimenta). <b>Soluções:</b> fundações profundas (estacas até a rocha), radier, pré-carregamento do solo e, em Pisa, a SUBESCAVAÇÃO: tirar solo do lado alto.' },
    vento: { n: 'Vento nos arranha-céus', ex: 'Burj Khalifa, Taipei 101, Citicorp',
      t: 'O vento empurra o prédio e solta redemoinhos (vórtices) alternados dos dois lados, que fazem o topo oscilar de lado — desconfortável e perigoso. <b>Soluções:</b> núcleo rígido e contrafortes, recuos e torções que "confundem o vento" (Burj Khalifa), cantos chanfrados e AMORTECEDORES DE MASSA SINTONIZADA (Taipei 101: esfera de 660 t que oscila ao contrário).' },
    ponte: { n: 'Vencer um vão grande', ex: 'Golden Gate, Millau, Rio–Niterói',
      t: 'Viga simples: o momento cresce com o QUADRADO do vão. <b>Soluções:</b> treliça (barras só em tração/compressão), arco, ponte PÊNSIL (cabos em tração levam o peso às torres e às ancoragens — os maiores vãos, ~2 km), ESTAIADA (estais retos do mastro ao tabuleiro, sem ancoragem externa) e, para o mar, túnel imerso.' },
    altura: { n: 'Peso próprio e altura', ex: 'Pirâmide, Monadnock (1891), Empire State, Burj Khalifa',
      t: 'Em alvenaria, cada andar a mais exige paredes mais grossas embaixo (o Monadnock, em Chicago, tem paredes de 1,8 m no térreo com 16 andares). <b>Soluções:</b> ESQUELETO de aço (Home Insurance, 1885), concreto armado e de alto desempenho, ELEVADOR com freio de segurança (Otis, 1853/1857) — sem ele ninguém subiria 100 andares.' },
    sismo: { n: 'Terremoto', ex: 'Santa Sofia, mesquitas otomanas, Japão',
      t: 'O chão se move e a inércia do prédio quer ficar parada: aparecem forças laterais e torções. <b>Soluções:</b> juntas de argamassa grossas (flexíveis), grampos de metal (Partenon), estruturas simétricas, ISOLADORES de base (camadas de borracha e aço), amortecedores e estruturas dúcteis que deformam sem romper.' },
  };
  function seta(g, x0, y0, x1, y1, cor, l) { g.strokeStyle = cor; g.fillStyle = cor; g.lineWidth = l || 3; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); const a = Math.atan2(y1 - y0, x1 - x0); g.beginPath(); g.moveTo(x1, y1); g.lineTo(x1 - 10 * Math.cos(a - 0.4), y1 - 10 * Math.sin(a - 0.4)); g.lineTo(x1 - 10 * Math.cos(a + 0.4), y1 - 10 * Math.sin(a + 0.4)); g.closePath(); g.fill(); }
  function desProb(g, W, H, st) {
    const k = st.prob, sol = st.sol, t = st.t, cx = W / 2, b = H - 50; g.fillStyle = '#334155'; g.fillRect(0, b, W, 50); g.font = '12px system-ui'; g.textAlign = 'center';
    g.fillStyle = sol ? '#86efac' : '#fca5a5'; g.fillText(sol ? '✅ com a solução' : '⚠️ sem a solução', cx, 22);
    if (k === 'arco') {
      const r = Math.min(W, H) * 0.25, hw = 0.06 * W, hp = r * 1.3, tomb = sol ? 0 : Math.min(0.25, (t % 6) * 0.06);
      [-1, 1].forEach((s) => { g.save(); g.translate(cx + s * (r + hw / 2), b); g.rotate(s * tomb); g.fillStyle = '#a8a29e'; g.fillRect(-hw / 2, -hp, hw, hp); g.restore(); });
      g.strokeStyle = '#d6d3d1'; g.lineWidth = 18; g.beginPath(); g.arc(cx, b - hp, r, Math.PI, TAU); g.stroke();
      const pk = 0.5 + 0.5 * Math.sin(t * 3); seta(g, cx, b - hp - r - 50, cx, b - hp - r - 10, '#fbbf24'); [-1, 1].forEach((s) => seta(g, cx + s * r, b - hp, cx + s * (r + 40 + 20 * pk), b - hp, sol ? '#86efac' : '#f87171'));
      if (sol) [-1, 1].forEach((s) => { g.strokeStyle = '#a8a29e'; g.lineWidth = 12; g.beginPath(); g.moveTo(cx + s * (r + hw), b - hp + 10); g.quadraticCurveTo(cx + s * (r + hw + 70), b - hp + 10, cx + s * (r + hw + 90), b - hp * 0.45); g.stroke(); g.fillStyle = '#a8a29e'; g.fillRect(cx + s * (r + hw + 90) - 18, b - hp * 0.55, 36, hp * 0.55); g.fillStyle = '#e2e8f0'; g.fillText('arcobotante → contraforte', cx + s * (r + hw + 60), b - hp - 20); });
    } else if (k === 'cupula') {
      const r = Math.min(W * 0.3, H * 0.5); g.lineWidth = 14; for (let i = 0; i < 18; i++) { const a0 = Math.PI + i * Math.PI / 18, a1 = a0 + Math.PI / 18, ang = Math.abs((a0 + a1) / 2 - 1.5 * Math.PI); g.strokeStyle = ang > 52 * Math.PI / 180 ? (sol ? '#86efac' : '#f87171') : '#93c5fd'; g.beginPath(); g.arc(cx, b, r, a0, a1); g.stroke(); }
      if (!sol) for (let i = 0; i < 6; i++) { const x = cx + (i - 2.5) * r * 0.32, cr = Math.min(1, (t % 5) / 3); g.strokeStyle = '#f87171'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, b); g.lineTo(x + 4, b - r * 0.4 * cr); g.stroke(); }
      else { g.strokeStyle = '#fbbf24'; g.lineWidth = 4; [0.15, 0.3].forEach((f) => { g.beginPath(); g.ellipse(cx, b - r * f, Math.sqrt(1 - f * f) * r, 10, 0, 0, TAU); g.stroke(); }); g.fillStyle = '#e2e8f0'; g.fillText('anéis/correntes seguram a tração dos paralelos de baixo', cx, b - r - 20); for (let i = 0; i < 9; i++) { const x = cx - 80 + i * 20, y = b - r * 0.7; g.fillStyle = i % 3 ? '#c2410c' : '#9a3412'; g.fillRect(x, y, i % 3 ? 16 : 6, i % 3 ? 6 : 16); } g.fillText('espinha de peixe (Florença)', cx, b - r * 0.7 - 14); }
      g.fillStyle = '#93c5fd'; g.fillText('azul: compressão · vermelho: tração', cx, b + 30);
    } else if (k === 'fundacao') {
      const inc = sol ? Math.max(3.97, 5.5 - (t % 8) * 0.25) : Math.min(8, 1 + (t % 10) * 0.8), hT = H * 0.55, wT = 50; g.fillStyle = '#78716c'; g.fillRect(0, b, W, 50); g.fillStyle = '#57534e'; g.fillRect(cx - 160, b + 6, 320, 40);
      g.save(); g.translate(cx, b + 6); g.rotate(inc * Math.PI / 180); g.fillStyle = '#ece6d6'; g.fillRect(-wT / 2, -hT, wT, hT); for (let i = 1; i < 8; i++) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(-wT / 2, -hT * i / 8, wT, 1); } g.restore();
      g.fillStyle = '#e2e8f0'; g.fillText('inclinação ' + inc.toFixed(2).replace('.', ',') + '°', cx, 44); if (sol) { g.fillStyle = '#86efac'; g.fillText('subescavação: tirar solo do lado alto (brocas inclinadas)', cx, b + 30); for (let i = 0; i < 4; i++) { g.strokeStyle = '#86efac'; g.beginPath(); g.moveTo(cx - 160 - i * 10, b - 10); g.lineTo(cx - 60 - i * 8, b + 30); g.stroke(); } } else { g.fillStyle = '#f87171'; g.fillText('argila mole adensa mais de um lado', cx, b + 30); }
    } else if (k === 'vento') {
      const hT = H * 0.65, amp = sol ? 2 : 14, osc = Math.sin(t * 2.5) * amp; g.fillStyle = '#94a3b8';
      g.beginPath(); g.moveTo(cx - 30, b); if (sol) { g.lineTo(cx - 30, b - hT * 0.3); g.lineTo(cx - 20, b - hT * 0.3); g.lineTo(cx - 20 + osc * 0.5, b - hT * 0.6); g.lineTo(cx - 10 + osc * 0.7, b - hT * 0.6); g.lineTo(cx - 4 + osc, b - hT); g.lineTo(cx + 4 + osc, b - hT); g.lineTo(cx + 10 + osc * 0.7, b - hT * 0.6); g.lineTo(cx + 20 + osc * 0.5, b - hT * 0.6); g.lineTo(cx + 20, b - hT * 0.3); g.lineTo(cx + 30, b - hT * 0.3); } else { g.lineTo(cx - 30 + osc, b - hT); g.lineTo(cx + 30 + osc, b - hT); } g.lineTo(cx + 30, b); g.closePath(); g.fill();
      for (let i = 0; i < 7; i++) { const y = b - hT * (0.1 + i * 0.13), x = ((t * 120 + i * 60) % (cx - 40)); seta(g, x, y, x + 30, y, '#7dd3fc', 2); }
      for (let i = 0; i < 4; i++) { const ph = (t * 1.2 + i * 0.5) % 2, x = cx + 50 + ph * 140, y = b - hT * (0.3 + 0.15 * i) + (i % 2 ? -1 : 1) * (sol ? 4 : 18) * Math.sin(ph * Math.PI); g.strokeStyle = sol ? 'rgba(125,211,252,.4)' : '#f87171'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, sol ? 6 : 12, 0, TAU * 0.8); g.stroke(); }
      g.fillStyle = '#e2e8f0'; g.fillText(sol ? 'recuos e torções desorganizam os vórtices (Burj Khalifa); amortecedor de massa no topo' : 'vórtices alternados fazem o topo balançar de lado', cx, b + 30); if (sol) { g.fillStyle = '#fbbf24'; g.beginPath(); g.arc(cx - osc * 2, b - hT * 0.92, 6, 0, TAU); g.fill(); }
    } else if (k === 'ponte') {
      const L = W * 0.8, x0 = (W - L) / 2, yD = b - 70, hT = 120, carga = 0.5 + 0.5 * Math.sin(t);
      g.fillStyle = '#0ea5e9'; g.fillRect(0, b, W, 50); g.fillStyle = '#94a3b8';
      if (!sol) { const fl = 40 * carga; g.strokeStyle = '#f87171'; g.lineWidth = 8; g.beginPath(); g.moveTo(x0, yD); g.quadraticCurveTo(W / 2, yD + fl * 2, x0 + L, yD); g.stroke(); g.fillRect(x0 - 10, yD, 20, b - yD); g.fillRect(x0 + L - 10, yD, 20, b - yD); g.fillStyle = '#f87171'; g.fillText('viga simples: o momento cresce com o quadrado do vão', W / 2, yD - 20); }
      else { g.strokeStyle = '#94a3b8'; g.lineWidth = 6; g.beginPath(); g.moveTo(x0, yD); g.lineTo(x0 + L, yD); g.stroke(); [0.25, 0.75].forEach((f) => { g.fillRect(x0 + L * f - 6, yD - hT, 12, hT + (b - yD)); }); g.strokeStyle = '#86efac'; g.lineWidth = 3; g.beginPath(); g.moveTo(x0 - 20, yD + 10); g.quadraticCurveTo(x0 + L * 0.12, yD - hT * 0.6, x0 + L * 0.25, yD - hT); g.quadraticCurveTo(W / 2, yD - 10 + 8 * carga, x0 + L * 0.75, yD - hT); g.quadraticCurveTo(x0 + L * 0.88, yD - hT * 0.6, x0 + L + 20, yD + 10); g.stroke(); g.lineWidth = 1; for (let i = 1; i < 20; i++) { const x = x0 + L * 0.25 + i * L * 0.5 / 20, u = (x - W / 2) / (L * 0.25), y = yD - 10 + 8 * carga - (hT - 10) * u * u; g.beginPath(); g.moveTo(x, y); g.lineTo(x, yD); g.stroke(); } g.fillStyle = '#e2e8f0'; g.fillText('pênsil: cabos em tração (verde) → torres em compressão → ancoragens', W / 2, yD - hT - 14); }
      seta(g, W / 2, yD - 60, W / 2, yD - 8, '#fbbf24');
    } else if (k === 'altura') {
      const n = 16, hA = (H - 110) / n; for (let i = 0; i < n; i++) { const y = b - (i + 1) * hA; if (!sol) { const e = 6 + (n - i) * 2.2; g.fillStyle = '#a8a29e'; g.fillRect(cx - 120, y, e, hA - 1); g.fillRect(cx + 120 - e, y, e, hA - 1); } else { g.fillStyle = '#64748b'; g.fillRect(cx - 120, y, 6, hA - 1); g.fillRect(cx + 114, y, 6, hA - 1); g.fillRect(cx - 3, y, 6, hA - 1); g.fillStyle = 'rgba(148,163,184,.4)'; g.fillRect(cx - 120, y + hA - 3, 240, 3); } }
      if (sol) { const ye = b - ((Math.sin(t * 0.6) * 0.5 + 0.5) * (n - 1) + 1) * hA; g.fillStyle = '#fbbf24'; g.fillRect(cx + 30, ye, 26, hA - 3); g.fillText('elevador com freio (Otis)', cx + 110, ye + 10); }
      g.fillStyle = '#e2e8f0'; g.fillText(sol ? 'esqueleto de aço/concreto armado: paredes finas em todos os andares' : 'alvenaria portante: paredes cada vez mais grossas embaixo (Monadnock: 1,8 m)', cx, 44);
    } else if (k === 'sismo') {
      const dx = Math.sin(t * 7) * 18, hP = H * 0.45; g.fillStyle = '#78716c'; g.fillRect(dx - 20, b, W + 40, 50);
      const top = sol ? dx * 0.15 : dx * 1.6, base0 = sol ? dx * 0.1 : dx; g.fillStyle = '#cbd5e1'; g.beginPath(); g.moveTo(cx - 70 + base0, b - (sol ? 14 : 0)); g.lineTo(cx - 70 + top, b - hP); g.lineTo(cx + 70 + top, b - hP); g.lineTo(cx + 70 + base0, b - (sol ? 14 : 0)); g.closePath(); g.fill();
      if (sol) { for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? '#111827' : '#9ca3af'; g.fillRect(cx - 70 + dx * (i / 10), b - 14 + i * 2.8, 140, 2.8); } g.fillStyle = '#86efac'; g.fillText('isoladores de base (borracha + aço) desacoplam o prédio do chão', cx, 44); } else { g.fillStyle = '#f87171'; g.fillText('o prédio "chicoteia": forças laterais grandes no topo', cx, 44); }
    }
  }

  /* ═════════════ aba: tesoura ═════════════ */
  function desTesoura(g, W, H, st) {
    const th = st.ang * Math.PI / 180, P = st.carga, b = H - 60, L = Math.min(W * 0.8, (H - 120) / Math.tan(th) * 2 * 0.95), hT = L / 2 * Math.tan(th), x0 = W / 2 - L / 2, x1 = W / 2 + L / 2, yA = b - hT;
    const C = P / (2 * Math.sin(th)), Tt = P / (2 * Math.tan(th)), mx = Math.max(C, Tt), lw = (v) => 3 + 10 * v / mx;
    g.lineCap = 'round'; g.strokeStyle = '#f87171'; g.lineWidth = lw(C); g.beginPath(); g.moveTo(x0, b); g.lineTo(W / 2, yA); g.lineTo(x1, b); g.stroke();
    g.strokeStyle = '#60a5fa'; g.lineWidth = lw(Tt); g.beginPath(); g.moveTo(x0, b); g.lineTo(x1, b); g.stroke();
    if (st.completa) { g.strokeStyle = '#a3a3a3'; g.lineWidth = 4; g.beginPath(); g.moveTo(W / 2, yA); g.lineTo(W / 2, b); g.moveTo(W / 2, b); g.lineTo(W / 2 - L / 4, b - hT / 2); g.moveTo(W / 2, b); g.lineTo(W / 2 + L / 4, b - hT / 2); g.stroke(); }
    const pk = Math.sin(st.t * 3) * 4; seta(g, W / 2, yA - 70 + pk, W / 2, yA - 10 + pk, '#fbbf24'); [x0, x1].forEach((x) => seta(g, x, b + 55, x, b + 12, '#a3e635', 2));
    g.fillStyle = '#e2e8f0'; g.font = '12px system-ui'; g.textAlign = 'center'; g.fillText('P = ' + P + ' kN no topo', W / 2, yA - 76);
    g.fillStyle = '#fca5a5'; g.textAlign = 'right'; g.fillText('empenas: compressão ' + C.toFixed(1).replace('.', ',') + ' kN', W / 2 - L / 4 - 14, b - hT / 2 - 14); g.textAlign = 'center'; g.fillStyle = '#93c5fd'; g.fillText('linha: tração ' + Tt.toFixed(1).replace('.', ',') + ' kN', W / 2, b + 22);
    g.fillStyle = '#94a3b8'; g.fillText('apoios (paredes/frechal): ' + (P / 2) + ' kN cada', W / 2, b + 40);
  }
  const txtTesoura = (st) => { const th = st.ang * Math.PI / 180, C = st.carga / (2 * Math.sin(th)), Tt = st.carga / (2 * Math.tan(th)); return '<h4>Como a tesoura trabalha</h4><p>A carga do telhado (telhas, vento, chuva) desce pelas <b>empenas</b> (as pernas inclinadas), que ficam <b>COMPRIMIDAS</b>. Elas querem abrir as paredes para fora; quem segura é a <b>LINHA</b> (a barra de baixo), que fica <b>TRACIONADA</b> — por isso a tesoura empurra as paredes só para baixo.</p><p>Com ' + st.ang + '° e P = ' + st.carga + ' kN: empenas ' + C.toFixed(1).replace('.', ',') + ' kN, linha ' + Tt.toFixed(1).replace('.', ',') + ' kN. <b>Quanto mais baixo o telhado, maior a tração na linha</b> (a 15° ela é ~3,7 × P/2).</p>'
    + '<h4>As peças do telhado (como no chalé)</h4><p><b>Frechal</b>: viga sobre o alto das paredes, onde apoiam as tesouras e os caibros. <b>Tesoura</b>: empenas + linha + pendural (barra vertical do meio) + escoras (diagonais). No chalé a linha é ALTA (2,5 m acima do piso do sótão) para dar altura útil — a "tesoura de linha alta". <b>Terças</b>: vigas ao longo da casa, apoiadas nas tesouras. <b>Cumeeira</b>: a terça do topo. <b>Caibros</b>: peças inclinadas a cada ~50 cm, do topo ao beiral, sobre as terças. <b>Ripas</b>: sarrafos horizontais sobre os caibros, na distância das telhas (~33 cm na telha francesa). <b>Espigão</b>: a aresta inclinada onde duas águas se encontram para FORA (nas tacaniças do chalé e na casa de 4 águas); rincão é a aresta para dentro. <b>Testeira</b>: tábua que arremata a ponta dos caibros no beiral (e no oitão). <b>Tacaniça</b>: a água triangular nas pontas de um telhado de 4 águas (ou a "meia-água" no alto do oitão do chalé).</p>'; };

  /* ═════════════ aba: montando o chalé ═════════════ */
  const ETAPAS = [
    ['Fundação e porão de pedra', 'Muros de pedra argamassada (30 cm) com pé-direito de 2,25 m e uma laje de concreto. O porão afasta a madeira do chão úmido, guarda lenha e ferramentas e tem porta e basculantes para ventilar.'],
    ['Viga central, barrotes e assoalho', 'Uma viga de madeira sobre pilares de pedra no meio do porão diminui o vão; sobre ela e os muros vêm os BARROTES (a cada 50 cm) e o assoalho de tábuas macho-e-fêmea.'],
    ['Paredes de tábuas', 'Paredes de tábuas horizontais encaixadas (macho-e-fêmea), com cantoneiras nas quinas; vãos de portas e janelas com batentes. A parede da frente e a dos fundos sobem em OITÃO (o triângulo do telhado).'],
    ['Vigas do sótão', 'Vigas aparentes a cada 60 cm formam o forro do térreo e o piso do sótão; a abertura da escada tem vigas de borda (cabeceiras) e guarda-corpo.'],
    ['Frechal', 'Sobre o alto das paredes laterais (a 6 m), o FRECHAL recebe e distribui a carga do telhado.'],
    ['Tesouras de linha alta', 'Quatro tesouras (a cada 1,8 m): empenas do frechal à cumeeira, linha alta, pendural e escoras, com chapas de aço nas ligações. A linha alta deixa o sótão livre para andar em pé.'],
    ['Terças, cumeeira e espigões', 'Terças apoiadas nas tesouras e nos oitões, a CUMEEIRA no topo e, nas tacaniças das pontas, os ESPIGÕES.'],
    ['Caibros e testeiras', 'Caibros a cada ~50 cm do topo ao beiral (60 cm além da parede) e TESTEIRAS que arrematam as pontas.'],
    ['Ripas', 'Ripas horizontais a cada ~33 cm (a galga da telha francesa).'],
    ['Telhas', 'Telhas francesas encaixadas nas ripas, com capotes na cumeeira e nos espigões; 45° de inclinação escoam bem a chuva da serra.'],
  ];
  function desChale(g, W, H, st) {
    const e = Math.round(st.etapa), s = Math.min((W - 60) / 12, (H - 60) / 11), cx = W / 2, b = H - 30, X = (x) => cx + x * s, Y = (y) => b - y * s, R = (x0, y0, x1, y1, c) => { g.fillStyle = c; g.fillRect(X(x0), Y(y1), (x1 - x0) * s, (y1 - y0) * s); };
    g.fillStyle = '#3f2d1d'; g.fillRect(0, b, W, 30);
    if (e >= 1) { R(-3.6, 0, -3.3, 2.03, '#7c7468'); R(3.3, 0, 3.6, 2.03, '#7c7468'); R(-3.6, 0, 3.6, 0.06, '#9b9891'); R(-0.15, 0.06, 0.15, 1.83, '#7c7468'); }
    if (e >= 2) { R(-0.08, 1.83, 0.08, 2.03, '#9b6b3d'); R(-3.6, 2.03, 3.6, 2.23, '#9b6b3d'); R(-3.6, 2.23, 3.6, 2.25, '#c4935c'); }
    if (e >= 3) { R(-3.6, 2.25, -3.48, 5.85, '#a8703f'); R(3.48, 2.25, 3.6, 5.85, '#a8703f'); g.strokeStyle = 'rgba(40,20,5,.5)'; for (let y = 2.4; y < 5.85; y += 0.15) { g.beginPath(); g.moveTo(X(-3.6), Y(y)); g.lineTo(X(-3.48), Y(y)); g.moveTo(X(3.48), Y(y)); g.lineTo(X(3.6), Y(y)); g.stroke(); } }
    if (e >= 4) { R(-3.48, 4.88, 3.48, 5.1, '#9b6b3d'); g.fillStyle = '#020617'; g.fillRect(X(-3.48), Y(5.1), 0.95 * s, 0.22 * s); }
    if (e >= 5) { R(-3.6, 5.85, -3.46, 6.0, '#5a3a22'); R(3.46, 5.85, 3.6, 6.0, '#5a3a22'); }
    const YR = 9.741; g.lineCap = 'round';
    if (e >= 6) { g.strokeStyle = '#9b6b3d'; g.lineWidth = 0.16 * s; g.beginPath(); g.moveTo(X(-3.45), Y(5.88)); g.lineTo(X(0), Y(9.33)); g.lineTo(X(3.45), Y(5.88)); g.stroke(); g.lineWidth = 0.12 * s; g.beginPath(); g.moveTo(X(-1.8), Y(7.6)); g.lineTo(X(1.8), Y(7.6)); g.moveTo(X(0), Y(7.5)); g.lineTo(X(0), Y(9.3)); g.moveTo(X(0), Y(7.75)); g.lineTo(X(-0.95), Y(8.43)); g.moveTo(X(0), Y(7.75)); g.lineTo(X(0.95), Y(8.43)); g.stroke(); }
    if (e >= 7) { [-2.5, -1.2, 1.2, 2.5].forEach((x) => R(x - 0.04, YR - 0.14 - Math.abs(x) - 0.16, x + 0.04, YR - 0.14 - Math.abs(x), '#7c4a22')); R(-0.04, YR - 0.34, 0.04, YR - 0.14, '#7c4a22'); }
    if (e >= 8) { g.strokeStyle = '#b07a46'; g.lineWidth = 0.1 * s; g.beginPath(); g.moveTo(X(-4.2), Y(YR - 4.2 - 0.07)); g.lineTo(X(0), Y(YR - 0.07)); g.lineTo(X(4.2), Y(YR - 4.2 - 0.07)); g.stroke(); R(-4.23, YR - 4.2 - 0.17, -4.2, YR - 4.2 + 0.05, '#3b2410'); R(4.2, YR - 4.2 - 0.17, 4.23, YR - 4.2 + 0.05, '#3b2410'); }
    if (e >= 9) { g.fillStyle = '#c4935c'; for (let x = 0.15; x < 4.2; x += 0.233) [-1, 1].forEach((k) => g.fillRect(X(k * x) - 2, Y(YR - x + 0.03) - 2, 4, 4)); }
    if (e >= 10) { g.strokeStyle = '#b4532f'; g.lineWidth = 0.09 * s; g.beginPath(); g.moveTo(X(-4.25), Y(YR - 4.25 + 0.1)); g.lineTo(X(0), Y(YR + 0.12)); g.lineTo(X(4.25), Y(YR - 4.25 + 0.1)); g.stroke(); g.fillStyle = '#7f3e2c'; g.beginPath(); g.arc(X(0), Y(YR + 0.15), 0.1 * s, 0, TAU); g.fill(); }
    if (e >= 3) { g.fillStyle = 'rgba(250,204,21,.9)'; g.beginPath(); g.arc(X(1.2), Y(4.3), 3, 0, TAU); g.fill(); }
    if (e >= 6) { g.fillStyle = 'rgba(250,204,21,' + (0.6 + 0.4 * Math.sin(st.t * 4)) + ')'; g.beginPath(); g.arc(X(0), Y(6.6), 4, 0, TAU); g.fill(); }
    pessoa(g, X(e >= 2 ? 1.8 : 4.6), Y(e >= 2 ? 2.25 : 0), s); if (e >= 4) pessoa(g, X(-0.8), Y(5.1), s);
    g.fillStyle = '#e2e8f0'; g.font = 'bold 13px system-ui'; g.textAlign = 'center'; g.fillText('Etapa ' + e + ' de ' + ETAPAS.length + ': ' + ETAPAS[e - 1][0], W / 2, 22);
  }

  /* ═════════════ aba: tecnologias ═════════════ */
  const TEC = [[-8000, 'Tijolo de barro seco ao sol (adobe) e taipa'], [-3000, 'Tijolo cozido; argamassa de cal'], [-2600, 'Blocos de pedra cortados; rampas, alavancas, trenós'], [-1200, 'Arco verdadeiro (Mesopotâmia)'], [-450, 'Grampos de ferro chumbados; ordens clássicas'], [-200, 'Concreto romano (pozolana); abóbadas e cúpulas'], [530, 'Pendentes (cúpula sobre planta quadrada)'], [1150, 'Arco ogival, abóbada de nervuras, arcobotante'], [1420, 'Cúpula sem cimbre (Brunelleschi); perspectiva'], [1779, 'Ferro fundido em pontes (Iron Bridge)'], [1824, 'Cimento Portland'], [1853, 'Elevador com freio de segurança (Otis)'], [1855, 'Aço barato (Bessemer)'], [1867, 'Concreto armado (Monier; Hennebique 1892)'], [1885, 'Esqueleto de aço (Home Insurance, Chicago)'], [1928, 'Concreto protendido (Freyssinet)'], [1950, 'Ponte estaiada moderna; pré-moldados'], [1960, 'Análise por computador; elementos finitos'], [1980, 'CAD; amortecedores; isoladores sísmicos'], [2000, 'Concreto de alto desempenho; BIM'], [2015, 'Impressão 3D de construções; drones; sensores']];
  const ALT = [[-2560, 147], [1311, 160], [1884, 169], [1889, 300], [1930, 319], [1931, 381], [1974, 442], [1998, 452], [2004, 508], [2010, 828]];
  function desTec(g, W, H, st) {
    const x0 = 50, x1 = W - 20, y0 = 30, y1 = H - 40, a2x = (a) => xAno(a, x0, x1 - x0), h2y = (h) => y1 - h / 900 * (y1 - y0);
    g.strokeStyle = '#334155'; g.beginPath(); g.moveTo(x0, y1); g.lineTo(x1, y1); g.moveTo(x0, y0); g.lineTo(x0, y1); g.stroke(); g.fillStyle = '#94a3b8'; g.font = '10px system-ui'; g.textAlign = 'right'; [0, 200, 400, 600, 800].forEach((h) => g.fillText(h + ' m', x0 - 4, h2y(h) + 3)); g.textAlign = 'center'; [-2500, 0, 1000, 1500, 1900, 2000].forEach((a) => g.fillText(a < 0 ? -a + ' a.C.' : a, a2x(a), y1 + 14));
    g.strokeStyle = '#fbbf24'; g.lineWidth = 2; g.beginPath(); ALT.forEach(([a, h], i) => { const x = a2x(a), y = h2y(h); if (i) { g.lineTo(x, g._py); } i ? g.lineTo(x, y) : g.moveTo(x, y); g._py = y; }); g.lineTo(x1, g._py); g.stroke();
    ALT.forEach(([a, h]) => { g.fillStyle = '#fbbf24'; g.beginPath(); g.arc(a2x(a), h2y(h), 3, 0, TAU); g.fill(); });
    const sel = Math.max(0, Math.min(TEC.length - 1, Math.round(st.tec))); TEC.forEach(([a, n], i) => { const x = a2x(Math.max(-2700, a)); g.fillStyle = i === sel ? '#7dd3fc' : 'rgba(125,211,252,.35)'; g.fillRect(x - 1, y1 - 8 - (i % 5) * 4, 2, 8 + (i % 5) * 4); });
    const [a, n] = TEC[sel]; g.fillStyle = '#7dd3fc'; g.font = 'bold 13px system-ui'; g.fillText((a < 0 ? -a + ' a.C.' : a) + ' — ' + n, W / 2, 20); g.font = '10px system-ui'; g.fillStyle = '#fbbf24'; g.fillText('linha amarela: altura da construção mais alta do mundo', W / 2, y1 - (y1 - y0) * 0.55);
  }

  const base = (f) => (g, W, H, st, dt) => { g.save(); g.textBaseline = 'alphabetic'; g.lineCap = 'butt'; try { f(g, W, H, st, dt); } finally { g.restore(); } };
  /* [369ª lote 8] "a aba Tecnologias precisa de um botão próxima etapa (fica presa em '200 a.C.') e os itens com etapas não avançam com o play":
     nas abas com etapas (Montando o chalé, Tecnologias), com o ▶ (sem pausa) e "avançar sozinho" marcado, a etapa avança a cada 4 s do tempo do
     estudo (segue a velocidade; parado no ⏸); o texto, o controle deslizante e o número acompanham. */
  let S369 = null;
  function auto369(k, min, max, des) {
    return (g, W, H, st, dt) => {
      if (st.auto369 && dt > 0) { st._t369 = (st._t369 || 0) + dt; if (st._t369 >= 4) { st._t369 = 0; st[k] = Math.round(st[k]) >= max() ? min : Math.round(st[k]) + 1; sinc369(k, st); } }
      des(g, W, H, st, dt);
    };
  }
  function sinc369(k, st) {
    const S = S369; if (!S || !S.el || !S.aba) return;
    try { const tx = S.el.querySelector('.txt'); if (tx && typeof S.aba.texto === 'function') tx.innerHTML = S.aba.texto(st); } catch (e) { /* ignora */ }
    try { const c = (S.aba.ctl || []).filter((x) => !x.tipo); const ri = S.el.querySelectorAll('[data-ctl2] input[type=range]'); c.forEach((cc, i) => { if (cc.k !== k || !ri[i]) return; ri[i].value = st[k]; const sp = ri[i].parentElement.querySelector('span'); if (sp) sp.textContent = cc.fmt ? cc.fmt(st[k], st) : String(Math.round(st[k])); }); } catch (e) { /* ignora */ }
  }
  /* ═════════════ abrir ═════════════ */
  function abrir(opc) {
    const L = window.EstudoLab357; if (!L) { try { Utils.toast('Modo estudo indisponível (EstudoLab357 não carregou).'); } catch (e) { /* ignora */ } return; }
    opc = opc || {};
    S369 = L.abrir({ titulo: 'Construções: história, problemas e soluções', icone: '🏛️', st: { obra: opc.obra || 'panteao', prob: 'arco', sol: false, ang: 45, carga: 10, completa: true, etapa: 1, tec: 5, auto369: true },
      abas: [
        { k: 'linha', rot: '🏛️ Linha do tempo', ctl: [{ k: 'obra', rot: 'Obra', tipo: 'select', ops: O.map((o) => [o.k, fmtAno(o.a) + ' — ' + o.n]) }, { rot: '◀ anterior', tipo: 'botao', acao: (st) => { const i = O.findIndex((o) => o.k === st.obra); st.obra = O[(i - 1 + O.length) % O.length].k; } }, { rot: 'próxima ▶', tipo: 'botao', acao: (st) => { const i = O.findIndex((o) => o.k === st.obra); st.obra = O[(i + 1) % O.length].k; } }], texto: txtObra, desenhar: base(desLinha) },
        { k: 'prob', rot: '⚖️ Problemas e soluções', ctl: [{ k: 'prob', rot: 'Problema', tipo: 'select', ops: Object.keys(PROB).map((k) => [k, PROB[k].n]) }, { k: 'sol', rot: 'mostrar a solução', tipo: 'check' }], texto: (st) => { const p = PROB[st.prob]; return '<h4>' + p.n + '</h4><p><i>Exemplos: ' + p.ex + '</i></p><p>' + p.t + '</p><p style="opacity:.8">Marque "mostrar a solução" para ver a diferença.</p>'; }, desenhar: base(desProb) },
        { k: 'tesoura', rot: '🔺 Tesoura do telhado', ctl: [{ k: 'ang', rot: 'Inclinação (°)', min: 10, max: 60, step: 1 }, { k: 'carga', rot: 'Carga P (kN)', min: 2, max: 40, step: 1 }, { k: 'completa', rot: 'pendural e escoras', tipo: 'check' }], texto: txtTesoura, desenhar: base(desTesoura) },
        { k: 'chale', rot: '🪵 Montando o chalé', ctl: [{ k: 'etapa', rot: 'Etapa', min: 1, max: ETAPAS.length, step: 1 }, { rot: 'próxima etapa ▶', tipo: 'botao', acao: (st) => { st.etapa = st.etapa >= ETAPAS.length ? 1 : Math.round(st.etapa) + 1; st._t369 = 0; } }, { k: 'auto369', rot: 'avançar sozinho com o ▶ (a cada 4 s)', tipo: 'check' }], texto: (st) => { const e = Math.round(st.etapa); return '<h4>' + e + '. ' + ETAPAS[e - 1][0] + '</h4><p>' + ETAPAS[e - 1][1] + '</p><h4>Todas as etapas</h4><ol>' + ETAPAS.map((x, i) => '<li' + (i + 1 === e ? ' style="color:#fde68a"' : '') + '>' + x[0] + '</li>').join('') + '</ol><p style="opacity:.8">No catálogo: Construções › Casa de madeira detalhada › Chalé. Entre pela varanda, suba a escada junto à parede e veja a estrutura no sótão (E nos interruptores acende as lâmpadas).</p>'; }, desenhar: auto369('etapa', 1, () => ETAPAS.length, base(desChale)) },
        { k: 'tec', rot: '🧱 Tecnologias', ctl: [{ k: 'tec', rot: 'Marco', min: 0, max: TEC.length - 1, step: 1, fmt: (v) => { const a = TEC[Math.round(v)][0]; return a < 0 ? -a + ' a.C.' : String(a); } }, { rot: '◀ etapa anterior', tipo: 'botao', acao: (st) => { st.tec = Math.round(st.tec) <= 0 ? TEC.length - 1 : Math.round(st.tec) - 1; st._t369 = 0; } }, { rot: 'próxima etapa ▶', tipo: 'botao', acao: (st) => { st.tec = Math.round(st.tec) >= TEC.length - 1 ? 0 : Math.round(st.tec) + 1; st._t369 = 0; } }, { k: 'auto369', rot: 'avançar sozinho com o ▶ (a cada 4 s)', tipo: 'check' }], texto: (st) => { const i = Math.round(st.tec); return '<h4>' + (TEC[i][0] < 0 ? -TEC[i][0] + ' a.C.' : TEC[i][0]) + ' — ' + TEC[i][1] + '</h4><ul>' + TEC.map((x, j) => '<li' + (j === i ? ' style="color:#7dd3fc"' : '') + '><b>' + (x[0] < 0 ? -x[0] + ' a.C.' : x[0]) + '</b>: ' + x[1] + '</li>').join('') + '</ul><p>A curva amarela mostra a construção mais alta do mundo em cada época: a Grande Pirâmide reinou por ~3 800 anos (até a catedral de Lincoln, ~1311); o salto veio com o ferro e o aço (Torre Eiffel, 1889) e com o concreto de alto desempenho e o elevador (Burj Khalifa, 2010).</p>'; }, desenhar: auto369('tec', 0, () => TEC.length - 1, base(desTec)) },
      ],
      roteiro: [
        { aba: 'linha', st: { obra: 'piramide' }, txt: 'Há 4 500 anos, a Grande Pirâmide: pedra empilhada e câmaras de alívio para o peso. Foi a construção mais alta do mundo por quase 4 mil anos.' },
        { aba: 'prob', st: { prob: 'arco', sol: false }, txt: 'O arco: transforma peso em compressão, mas empurra os apoios para fora. Sem ajuda, as paredes tombam.' },
        { aba: 'prob', st: { prob: 'arco', sol: true }, txt: 'Os góticos levaram esse empuxo para fora do prédio com arcobotantes e contrafortes — e as paredes puderam virar vitrais.' },
        { aba: 'linha', st: { obra: 'panteao' }, txt: 'O Panteão: concreto romano cada vez mais leve para cima e caixotões. Até hoje é a maior cúpula de concreto sem armadura.' },
        { aba: 'prob', st: { prob: 'cupula', sol: true }, txt: 'Em toda cúpula, os anéis de baixo ficam tracionados. Correntes, anéis e a espinha de peixe de Brunelleschi resolveram isso em Florença.' },
        { aba: 'linha', st: { obra: 'taj' }, txt: 'O Taj Mahal: cúpula dupla, fundação em poços junto ao rio e minaretes inclinados para fora, para cair longe do túmulo.' },
        { aba: 'tec', st: { tec: 11 }, txt: 'Com o aço barato e o elevador com freio, os prédios puderam subir sem paredes gigantes embaixo.' },
        { aba: 'prob', st: { prob: 'vento', sol: true }, txt: 'Nos arranha-céus o inimigo é o vento: o Burj Khalifa usa recuos para confundir os redemoinhos.' },
        { aba: 'prob', st: { prob: 'ponte', sol: true }, txt: 'Nas pontes, cabos em tração vencem vãos de mais de um quilômetro, como na Golden Gate.' },
        { aba: 'tesoura', st: { ang: 45, carga: 10 }, txt: 'Numa casa, o mesmo raciocínio: na tesoura do telhado as empenas comprimem e a linha segura a tração.' },
        { aba: 'chale', st: { etapa: 10 }, txt: 'E o chalé do catálogo, montado etapa por etapa: porão de pedra, paredes de tábuas e o telhado à mostra no sótão.' },
      ] }, { aba: opc.aba });
  }
  (function reg(n) { const L = window.EstudoLab357; if (!L || !L.registrar) { if (n < 60) setTimeout(() => reg(n + 1), 500); return; } ['casa-madeira366', 'coliseu', 'torre-pisa', 'paroquia362', 'monumento366'].forEach((t) => L.registrar(t, 'Construções: história, problemas e soluções', () => abrir())); })(0);
  window.EstudoConstrucoes366 = { abrir, O, PROB, ETAPAS, TEC, silhueta };
})();
