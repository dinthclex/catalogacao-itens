# Pesquisa 81 — 268ª rodada (21/10/2026): simulador de metrô

## O pedido

> "Sobre os trens, pesquise sobre estações de metrô em nova iorque subterrrânes, os sistemas e desenhos de toda a malha e implemente no projeto. É um projeto mais extenso, porém torne-o funcional. Faça uma cidade, após isto, com tamanho real e toda a malha de metrô com as novas estações (inclusive subterrâneas e que cobrem os dois lados dos dois trilhos). Sistema de passagens, linhas, detalhes nas composições. Deve ser possível ver todo o mapa de metrô e, na empresa responsável, poder editá-lo em trajeto, nome, tipo de estação. Pesquise também em documentações e livros de construção de metrô e da história do metrô. Não economize recursos, será praticamente um simulador de metrô."

O usuário acrescentou dois pedidos durante a rodada:
- "Busque por outras implementações feitas no Brasil e na França e outros países também. O estilo, funcionamento e interligação de cada um."
- "a sistemática de construção deve ser colocada na empresa."

## Arquivos novos

| Arquivo | O que faz |
|---|---|
| `js/metro/metro-dados.js` (`MetroDados`) | Estilos dos sistemas, tipos de estação, níveis, métodos de obra com fases, tarifas, sinalização, cores, história e referências |
| `js/metro/metro-rede.js` (`MetroRede`) | Modelo da malha (`map.metro`), eixo das linhas, níveis e layout das estações, piso andável, rotas e o gerador da cidade |
| `js/metro/metro-sim.js` (`MetroSim`) | Trens, sinalização (bloco ou CBTC), passageiros, tarifas e a fila de obras |
| `js/metro/metro-3d-pecas.js` (`Metro3DPecas`) | Peças 3D: estações por estilo, entradas, túneis, elevado, via e composições |
| `js/metro/metro-3d.js` (`Metro3D`) | Metrô no "Ver em 3D": carregamento por distância, oclusor do chão, física, catracas, embarque, anúncios e HUD |
| `js/metro/metro-mapa.js` (`MetroMapa`) | Janela do mapa da malha com abas (mapa, editor, operação, obras, tarifas, história) e o desenho da malha na planta 2D |
| `js/objetos/od-empresa-metro.js` (`MetroEmpresa`) | Objeto `empresa-metro` (sede com CCO ao vivo), "Gerar cidade metropolitana" e a integração com o Mundo procedural e as vias |

Ganchos em arquivos existentes:
- `js/mapview.js`: desenho da malha na planta.
- `js/objetos/od-vias.js`: buraco das escadas na calçada.

---

## 1. Nova York — como são as estações subterrâneas

### Tipos de estação (IRT, 1904)
- **Estação local:** plataformas **laterais**, uma de cada lado dos dois trilhos. As locais ficavam em média a cerca de ¼ de milha (~400 m) uma da outra. As plataformas tinham ~200 pés ao sul da 96th St e ~350 pés nas demais.
- **Estação expressa:** plataformas em **ilha** entre as vias local e expressa. Havia cinco (Brooklyn Bridge, 14th St, Grand Central, 72nd St e 96th St), a ~1,5 milha uma da outra.
  - No simulador, é o tipo **"expressa"**: 4 vias, 2 ilhas e passagem de uma plataforma para a outra do outro lado.
- **Profundidade:** as locais ficavam a ~17 pés da rua, e algumas (Brooklyn Bridge, 14th St, Grand Central) a ~25 pés. As profundas (168th e 181st St) só eram acessíveis por elevador.
- **Estrutura:** colunas redondas de ferro fundido a cada 15 pés nas plataformas e mais colunas entre as vias a cada 5 pés. O teto era de concreto em abobadilhas, sobre vigas de aço.
  - O simulador usa 4,57 m (15 pés) entre colunas na plataforma e metade disso entre as vias.
- **Acabamento (Heins & LaFarge):** azulejo branco ou vidrado, rodapé de tijolo romano ou mármore, placas de cerâmica e **tabuletas de mosaico com o nome** em intervalos regulares. Havia grelhas de ventilação de bronze e quiosques de entrada desenhados pela própria firma.
  - No simulador: azulejo de 3×6", rodapé, faixa de cor, tabuletas de mosaico a cada 15 m e a entrada em "quiosque" no estilo da divisão A.
- **Entradas:** os globos sobre os postes da escada são **verdes** quando a entrada funciona 24 h e **vermelhos** quando é só saída ou de horário restrito. O simulador usa os verdes.

### Malha e cores

**Divisões.** A Divisão A (antigo IRT) usa números, e a Divisão B (BMT/IND) usa letras. Os carros e túneis do IRT são mais estreitos, por isso as duas divisões não se misturam em serviço.

**Cores.** Cada serviço leva a cor da linha tronco que usa em Manhattan, abaixo da 60th St:

| Linha tronco | Cor | Hex |
|---|---|---|
| 8ª Av. | azul | `#0039a6` |
| 6ª Av. | laranja | `#ff6319` |
| Crosstown | verde-limão | `#6cbe45` |
| Canarsie | cinza | `#a7a9ac` |
| Nassau | marrom | `#996633` |
| Broadway | amarelo | `#fccc0a` |
| Broadway–7ª Av. | vermelho | `#ee352e` |
| Lexington | verde | `#00933c` |
| Flushing | roxo | `#b933ad` |
| 2ª Av. | turquesa | `#00add0` |
| Shuttles | cinza-escuro | `#808183` |

Essas cores estão em `MetroDados.CORES`. A bolinha usa letra preta sobre o amarelo e branca nas demais cores.

### Composições

| Carro | Comprimento | Largura | Altura | Portas | Configuração |
|---|---|---|---|---|---|
| **R160 (Divisão B)** | 60 ft 2,5 in (18,35 m) | 2,98 m | 3,66 m | 8 jogos de 50" (4 por lado) | Unidades A-B-B-B-A |
| **R142 (Divisão A)** | 51 ft 4 in (15,65 m) | 2,68 m | 3,62 m | 6 jogos de 54" | Unidades de 5 carros; 10 carros = 156,46 m |

- **R160 — capacidade:** 42 sentados e 198 em pé no carro A; 44 e 202 no B.
- **R160 — desempenho:** máxima de 55 mi/h; aceleração de 2,5 mi/h/s (1,12 m/s²); frenagem de serviço de 3,0 mi/h/s (1,34 m/s²).
- **R160 — painel FIND:** LCD com mapa de faixa de LED (as próximas 10 estações).
- **R142 — piso:** 3 ft 7¾ in acima do trilho (1,11 m). Tem janelas nas pontas para ver o carro vizinho e anúncios gravados.

No simulador:
- Os estilos `ny_b` e `ny_a` usam essas medidas.
- O piso dos carros e as plataformas ficam 1,11 m acima do topo do trilho.
- As unidades de 5 carros têm cabine nas pontas, inclusive no meio do trem.

### Sinalização
- **Bloco fixo:** blocos típicos de ~1.000 pés (300 m), com circuito de via. As cores são:
  - verde: livre;
  - amarelo: o próximo sinal está vermelho;
  - vermelho: pare.

  O **trip-stop** é um braço junto ao trilho que aciona o freio de quem passa no vermelho. A rede tem cerca de 14.850 blocos e 10.104 trip-stops.
- **Sinais de tempo:** os grade timers (one-shot e two-shot) e os timers de estação.
- **CBTC (bloco móvel):**
  - Linha L (Canarsie): Siemens Trainguard MT, praticamente pronta em dezembro de 2006. A capacidade passou de 15 para 20 trens/h.
  - Linha 7 (Flushing): operação automática em 2019, com 29 trens/h.
- **No simulador:**
  - blocos de 300 m por via, com o aspecto calculado pela ocupação real;
  - sinais de 3 focos com trip-stop desenhados a cada bloco;
  - o trem para antes do vermelho e anda a 55 % no amarelo;
  - no CBTC, o trem segue o da frente com 60 m de margem;
  - a Linha L do exemplo usa CBTC.

### Passagens
- **Histórico:** 5 centavos em 1904; ficha (token) e 15 centavos em 1953; MetroCard em 1994; OMNY em 31/05/2019. O MetroCard foi encerrado em 31/12/2025.
- **Hoje:** tarifa de **US$ 3,00** desde 04/01/2026 e **teto semanal de US$ 35** no OMNY. A transferência ônibus–metrô é gratuita por 2 h 18 min.
- **Bloqueios:** catraca baixa, **HEET** (catraca giratória alta), saída alta e portões de emergência.
- **No simulador:**
  - modelos de tarifa única, por zonas ou por distância, com teto semanal;
  - a linha de bloqueios tem catracas de tripé, portão de emergência, catraca giratória de 2,2 m, bilheteria e máquinas de recarga;
  - no 3D, E na catraca cobra a passagem e libera a passagem por 7 s; E na máquina põe 20 no cartão;
  - a área paga só é atravessada pelas passagens da linha de bloqueios.

### Construção
- **Vala a céu aberto (IRT):**
  - abre-se a rua, monta-se a estrutura e a vala é coberta de novo;
  - estruturas provisórias de madeira mantinham bondes e trânsito passando por cima;
  - era mais barata que a escavação profunda e evitava o xisto de Manhattan;
  - o teto do túnel ficava ~30 polegadas abaixo da rua.
- **Rocha (linha da 6ª Av., 1938):**
  - furos com dinamite;
  - escudo protegendo os "sandhogs" na frente;
  - revestimento permanente montado atrás.
- **Sob o rio (Joralemon St, 1905):** túnel pressurizado e câmaras de descompressão.
- **Hoje:**
  - a vala é feita em trechos, com pavimento provisório (decking);
  - a tuneladora "Adi", da Second Avenue Subway, tem cabeça de 22 pés, ~485 t e avança ~50 pés por dia.
- **Livros:**
  - Clifton Hood, *722 Miles: The Building of the Subways and How They Transformed New York*;
  - Brian J. Cudahy, *Under the Sidewalks of New York*.

---

## 2. Outros sistemas: estilo, funcionamento e interligação

| Sistema | Estilo da estação | Funcionamento | Interligação |
|---|---|---|---|
| **Paris (1900)** | Abóbada elíptica de **14,1 × 5,9 m**, 2 plataformas laterais de **4 m** e entrevia de 5,3 m. A estação tinha **75 m**, depois 90 m (105 m em algumas). Azulejo **branco biselado**. Entradas Art Nouveau de Guimard (141 entre 1900 e 1912). Estilos depois: Mouton-Duvernet, Andreu-Motte, Ouï-dire, Bruno-Gaudin (luminária em onda). | Bitola de 1.435 mm, 750 V por 3º trilho. Carros de **2,4 m** de largura. Linhas 1, 4, 6, 11 e 14 **sobre pneus** (desde 1951). Linha 14 automática (1998); a Linha 1 virou automática entre 2007 e 2011. Estações a ~562 m. | Plano de Bienvenüe (1896). **RER** com a RATP: Châtelet–Les Halles reúne 5 linhas de metrô e 3 de RER. 321 estações, 61 com baldeação. |
| **São Paulo (1974)** | Concreto aparente, mezanino e plataformas. Linha 4-Amarela com **portas de plataforma** de vidro. | Linha 1-Azul: 20,2 km, 23 estações, bitola de **1.600 mm**, **750 V no 3º trilho**. CBTC (Alstom Urbalis) desde 04/07/2022. Linha 4: trens **sem condutor** (2010), em PPP até 2040. | 11 estações da Linha 4 ligam outras linhas, a CPTM, ônibus e bicicletários. A Linha 1 cruza a 2 (Paraíso) e a 3 (Sé). |
| **Rio de Janeiro (1979)** | Mezanino e plataformas. | Bitola de 1.600 mm, 750 V no 3º trilho. Tarifa única de R$ 7,90 (jan/2026). | As linhas 1/4 operam como um serviço e **dividem 5 km (10 estações) com a Linha 2** entre Central e Botafogo. Integrações com SuperVia e BRT pelo RioCard. |
| **Londres (1863)** | Linhas rasas em **vala a céu aberto** (Metropolitan Railway, a vapor, 1863) e linhas **"tube" profundas** em túneis redondos de **3,56 m** (3,10 m na City & South London de 1890). | **4º trilho**: −210 V no trilho central e +420 V no externo, 630 V no total. Oyster (2003) e cartão bancário por aproximação (2014). | Tarifa por **9 zonas**. Mapa esquemático de Harry Beck (1933). |
| **Moscou (1935)** | Estações-palácio. As profundas são em **pilono com três abóbadas** (55) ou em colunas com três abóbadas (19). Há 114 estações rasas (muitas do tipo "centopeia"). Park Pobedy é a mais funda. | — | O anel (Koltsevaya) liga as linhas radiais. Hoje há o segundo anel (Bolshaya Koltsevaya). |
| **Tóquio (1927)** | Ilhas ou laterais em vários subsolos, portas de plataforma e melodias de partida. | Estações **numeradas** (ex.: M-09, F-13, S-02). | **Serviço direto (through-running)** com ferrovias privadas: a Fukutoshin segue pelas linhas Seibu, Tobu, Tokyu e Minatomirai. A baldeação Tokyo Metro ↔ Toei passa por **duas linhas de bloqueio**. |

No simulador, cada sistema é um **estilo** (`MetroDados.ESTILOS`): `ny_b`, `ny_a`, `paris`, `sp`, `rio`, `londres`, `moscou` e `toquio`. O estilo define:
- carro: comprimento, largura e altura, portas por lado, carros por trem, capacidade, desempenho, bitola, alimentação, pneus;
- estação: azulejo ou mármore, faixa de cor, tabuletas de mosaico ou placas esmaltadas, colunas (perfil I, ferro fundido, pilar, pilono ou nenhuma), teto (plano, abobadilha, abóbada ou tubo), iluminação (tubular, linear, onda ou lustre), portas de plataforma (nenhuma, meia altura ou cheia) e o tipo de entrada;
- lado de circulação: Londres e Tóquio andam pela esquerda.

As medidas de São Paulo, Rio, Moscou e Tóquio que não aparecem nas fontes estão marcadas como "aprox." no código.

---

## 3. Como foi implementado

### Malha (`map.metro`)
- **Estrutura:** estações (x, z, nome, tipo, nível, profundidade, plataforma, método de obra, demanda, tipo por linha) e linhas (sigla, nome, cor, estilo, estações em ordem, pontos de trajeto por trecho `a>b`, trens, carros, velocidade, sinalização, circular, expresso de…).
- **Corredor:** uma linha expressa (`expressoDe`) usa o eixo da linha local e corre nas vias de fora.
- **Eixo:** trechos **retos nas estações** (plataforma + 12 m de cada lado) e curvas de **Hermite cúbicas** entre elas, passando pelos pontos de trajeto. É amostrado a cada 1 m com:
  - **greide** em rampa constante, com concordâncias suaves nos 15 % das pontas;
  - **meia-distância das vias**, que se abre em volta das ilhas;
  - **velocidade na curva** v = √(1,1 · R);
  - **tipo de estrutura** em cada metro.
- **Estrutura do trecho:**
  - ≥ 4,5 m: elevado;
  - acima de −1 m: superfície;
  - acima de −7 m: trincheira;
  - abaixo disso, túnel: vala (cobertura menor que ~12 m), tuneladora ou NATM (pelo método escolhido na empresa).
- **Níveis:** cada corredor que passa numa estação ganha um nível; o seguinte fica pelo menos **7,5 m mais fundo**. Nos elevados, o nível seguinte fica 6 m mais alto.
- **Layout de cada nível:**
  - vias e plataformas por tipo:
    - **lateral**;
    - **ilha**;
    - **espanhola**: ilha + 2 laterais, cobrindo os dois lados dos dois trilhos;
    - **expressa**: 4 vias e 2 ilhas;
    - **elevada**;
    - **superfície**;
  - caixa da estação;
  - mezanino:
    - **média e profunda:** 64 m, com área livre nas pontas e área paga no meio, 2 linhas de bloqueio e 4 escadas para a calçada;
    - **baldeação (nível ≥ 1):** um mezanino em cada ponta, com escadas rolantes;
    - **rasa:** área de controle no fim de cada plataforma lateral e escada direto da calçada (o simulador mantém essa planta do IRT de 1904, em que o sentido norte e o sul tinham entradas próprias);
  - escadas fixas: espelho de 17 cm e piso de 30 cm;
  - escadas rolantes: 30°;
  - **piso andável:** retângulos no referencial da estação, com altura linear nas escadas;
  - **buracos no chão:** as aberturas das escadas na calçada.

### Simulação (`MetroSim`)
- **Trens:** espalhados no ciclo ida e volta. A posição é o s no eixo e o sentido.
- **Cinemática:**
  - aceleração e frenagem do estilo, com arranque de tranco limitado;
  - curva de frenagem até a próxima parada, o sinal ou o trem da frente;
  - limite de velocidade nas curvas, olhando 150 m à frente.
- **Paradas:**
  - abre as portas (2,4 s);
  - desembarque e embarque: tempo ∝ passageiros ÷ (portas × 1,1 pass/s), entre 15 e 55 s;
  - "afastem-se das portas" e fecha (3 s).
- **Terminal:** aparelho de mudança de via (deslocamento lateral suave em 70 m) e volta.
- **Passageiros:**
  - demanda por estação: peso × número de linhas × proximidade do centro × perfil do dia (picos às 8 h e às 18 h);
  - destino por gravidade: peso ÷ distância^0,7;
  - rota por **Dijkstra** no grafo (linha, estação), com 180 s por baldeação;
  - os grupos esperam na plataforma do sentido certo, embarcam se houver lugar (capacidade do estilo × carros), descem na estação da perna e, se não chegaram, entram na fila da próxima linha;
  - a receita é cobrada na entrada.
- **Estatísticas:** embarques, lotação, receita por linha e estação, viagens concluídas e tempo médio, trens por hora medidos.
- **Teste em Node:** 2 h de simulação, com 72 trens e 9 linhas, levam ~6,7 s.

### No "Ver em 3D" (`Metro3D`)
- **Carregamento por distância:**
  - trechos de 200 m: até 380 m (520 m debaixo da terra; 1.300 m no elevado);
  - estações: até 340 m (900 m na elevada);
  - orçamento de ~7–9 ms por quadro.
- **Chão com furos:** um oclusor que só grava profundidade (`ShapeGeometry` com os furos) tampa tudo menos as escadas e as trincheiras. A calçada da via urbana também ganha o buraco.
- **Física:**
  - grade espacial de pisos;
  - `Mapping.alturaDoPiso` devolve o piso do metrô (debaixo do chão, a rua não puxa a câmera para cima);
  - colisão:
    - degrau de até 35 cm;
    - queda até a via de até 1,75 m;
    - teto baixo (< 1,9 m) bloqueia;
    - área livre → paga só pela catraca liberada;
    - entrar e sair do trem só pelas portas abertas;
    - não dá para cair no buraco pelo lado.
  - **Carona:** você é levado junto com o carro, na posição e no rumo.
  - A escada rolante anda a 0,5 m/s.
  - Pessoa na via faz o trem frear.
- **Trens:**
  - carro detalhado (molde compartilhado por clone) até 600 m;
  - além disso, caixas instanciadas, só fora do túnel;
  - portas abrem só do lado da plataforma;
  - faróis e lanternas mudam quando o trem inverte o sentido;
  - letreiro com a linha e o destino;
  - passageiros instanciados nos carros.
- **Estação viva:**
  - sinais (cor pela ocupação);
  - painéis de LED (próximos trens, por plataforma);
  - portas de plataforma acompanhando o trem;
  - catraca que gira;
  - multidão instanciada ∝ √(quem espera);
  - 6 luzes pontuais nas 2 estações mais próximas;
  - debaixo da terra, fundo e neblina escuros.
- **Anúncios:** voz pt-BR e legenda. "Esta é a estação… Baldeação para…", "Este é o trem da linha X, sentido… Próxima estação…" e o ding-dong com "Afastem-se das portas, por favor".

### Mapa e editor (`MetroMapa`)
- **Mapa:** esquemático ou geográfico.
  - **Esquemático:** as coordenadas viram índices de uma grade, os trechos são octilineares (0°/45°/90°) e as linhas que dividem um trecho ficam lado a lado (o expresso fica paralelo à local).
  - **Geográfico:** traçado real, grade das avenidas e escala.
  - Nos dois: trens ao vivo; nomes sem sobreposição (as baldeações têm prioridade).
- **Editor:**
  - mover estação: grade de 5 m (Shift = livre);
  - nova estação: entra na linha ativa no ponto de menor acréscimo de comprimento;
  - incluir e tirar estação da linha;
  - ponto de trajeto: arrastar move; Alt+clique apaga;
  - nova linha: clicar nas estações e Enter;
  - apagar estação;
  - painel de propriedades da estação e da linha.
- **Obras ao editar:** o que é novo ou reformado entra na fila de obras.

### Sistemática de construção (na empresa)

Cada método tem as suas fases (`MetroDados.METODOS`):

| Método | Fases | Dias / avanço |
|---|---|---|
| Vala a céu aberto | desvio de trânsito e redes, contenção, escavação com decking, estrutura, reaterro, via, sistemas, acabamento, testes | 425 dias por estação |
| Invertido (top-down) | paredes-diafragma, laje no nível da rua, escavação sob a laje | — |
| Tuneladora | poço, montagem, escavação | ≈15 m/dia |
| NATM | calota, bancada e arco invertido, revestimento | — |
| Rocha | furo e fogo | ≈5 m/dia |
| Elevado | fundações, pilares, vigas | — |
| Superfície | — | — |

A fila de obras:
- tem frentes simultâneas e "segundos por dia de obra";
- a linha só opera quando as suas estações e trechos ficam prontos.

No 3D aparecem:
- tapume com o nome da empresa;
- decking sobre a vala;
- guindaste e placa da fase;
- estrutura sem acabamento;
- a **tuneladora** (`Tuneladora.montar`) na frente de escavação, com o túnel só até onde já foi aberto.

### Cidade metropolitana
`MetroEmpresa.gerarCidade` gera:
- **Grade:** alinhada à do Mundo procedural (quadra de 80 m + rua de 13 m = 93 m; avenida a cada 5 linhas = **465 m**, que é o espaçamento das locais de Nova York).
- **Linhas:**
  - A (rasa e média);
  - 1 local + 2 expresso no corredor de 4 vias;
  - 4 (com estações espanholas);
  - L (CBTC);
  - 7 (subterrânea e depois elevada a leste, com portal de 5,5 % a 6,6 %);
  - G (profunda, tuneladora);
  - C (circular);
  - S (lançadeira).
- **Estações:** 126 no total, todas as baldeações nos cruzamentos.
- **Mundo procedural:** ligado no estilo "cidade", densidade 0,7.
- **Sede:** a sede da SUBTERRA, com o CCO e o painel da malha ao vivo.
- **Entradas:** o Mundo procedural não põe árvore, poste nem pedestre nas entradas (`Mapping.addObject`), e as colunas do elevado ficam no meio-fio.

---

## 4. Testes (t74–t79)
- **t74:** mapa da malha esquemático e geográfico, editor, obras e história; no 3D, plataforma expressa, mezanino com a linha de bloqueios, entrada (quiosque) e túnel de 4 vias.
- **t75:**
  - Estação rasa da linha A: o trem chega; entrar pela porta aberta → piso "trem"; 60 s depois a câmera andou 465 m junto com o carro.
  - Catraca: sem pagar fica em "livre"; E cobra a tarifa e libera → "paga".
  - Elevada vista da rua, escadas rolantes da estação profunda e nível de baldeação.
- **t76:** um trecho de cada estilo — Paris (abóbada, trem branco com faixa verde, lanternas vermelhas, letreiro), São Paulo (portas de plataforma cheias), Londres (tubo), Moscou (pilonos e lustre), Tóquio (meia altura), Rio (espanhola) e NY-B.
- **t77 (Mundo procedural ligado):** planta 2D com a malha de ~12 km, entrada com quiosque na calçada (com o buraco), elevado sobre a avenida com os prédios e a sede.
- **t78:** obra da estação (tapume, decking, guindaste) e a tuneladora na frente do túnel.
- **t79:** descer a escada da rua: a altura dos pés vai de 0 a −5,79 m (mezanino, área livre); pelo lado do buraco não cai; o ambiente escuro funciona.

## Fontes
- [Signaling of the New York City Subway (Wikipedia)](https://en.wikipedia.org/wiki/Signaling_of_the_New_York_City_Subway)
- [Early history of the IRT subway (Wikipedia)](https://en.wikipedia.org/wiki/Early_history_of_the_IRT_subway)
- [R160](https://en.wikipedia.org/wiki/R160_(New_York_City_Subway_car)) e [R142](https://en.wikipedia.org/wiki/R142_(New_York_City_Subway_car)) (Wikipedia)
- [New York City Subway nomenclature (Wikipedia)](https://en.wikipedia.org/wiki/New_York_City_Subway_nomenclature)
- [New York City transit fares (Wikipedia)](https://en.wikipedia.org/wiki/New_York_City_transit_fares)
- [Technology of the New York City Subway (Wikipedia)](https://en.wikipedia.org/wiki/Technology_of_the_New_York_City_Subway)
- [Subway Construction Then and Now — New York Transit Museum (PDF)](https://www.nytransitmuseum.org/wp-content/uploads/2020/04/Subway-Construction-Then-and-Now.pdf)
- Livros: [*722 Miles*](https://opac.hsp.org/Record/marc-ocn503239374/Description) e [*Under the Sidewalks of New York*](https://stoutbooks.com/products/under-the-sidewalks-of-new-york-the-story-of-the-worlds-greatest-subway-system-2718)
- [Globos verdes e vermelhos das entradas (Second Avenue Sagas)](https://secondavenuesagas.com/2012/09/20/in-red-and-green-messages-from-the-subway-globes/)
- Paris: [Architecture of the Paris Métro](https://en.wikipedia.org/wiki/Architecture_of_the_Paris_Metro) e [Paris Métro](https://en.wikipedia.org/wiki/Paris_Metro) (Wikipedia)
- São Paulo: [Line 1 (São Paulo Metro) (Wikipedia)](https://en.wikipedia.org/wiki/Line_1_(S%C3%A3o_Paulo_Metro)) e [Banco Mundial — Linha 4-Amarela](https://www.worldbank.org/pt/news/feature/2024/04/01/sao-paulo-brasil-historia-metro-linha-4.print)
- [Rio de Janeiro Metro (Wikipedia)](https://en.wikipedia.org/wiki/Rio_de_Janeiro_Metro)
- [London Underground (Wikipedia)](https://en.wikipedia.org/wiki/Tube_line)
- [List of Moscow Metro stations (Wikipedia)](https://en.wikipedia.org/wiki/List_of_Moscow_Metro_stations)
- [Shinjuku-sanchōme Station (Wikipedia)](https://en.wikipedia.org/wiki/Shinjuku-sanch%C5%8Dme_Station)
