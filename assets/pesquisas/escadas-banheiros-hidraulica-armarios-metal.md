# Escadas, banheiros, água e esgoto no editor de prédios; armários de metal pela furação; modo estudo do armário — [339ª]

Notas da 339ª rodada (10/11/2026). Medidas reais, em metros; marcas fictícias.

## 1. As abas "escadas" e "rampa" do IF-mapa

**Aba "escadas" (um andar de 3,66 m):**

- 2 lances de 11 degraus, 1,55 m de largura e 3,30 m de comprimento (pisada de 30 cm, espelho de 17 cm), um para cada lado: 1,87 m + 1,79 m;
- patamar de granilite a 1,835 m, apoiado em paredes de grés de 24,5 cm e em vigas de 20 × 40 cm;
- guarda-corpo amarelo de alumínio redondo, com as alturas acompanhando os lances;
- 4 pilares com reentrância (0,6 × 0,2 × 6,4 m), canteiro de blocos e o patamar de chegada encostado no prédio.

**Aba "rampa":**

- duas rampas de 10,61 × 1,75 m nos dois sentidos, com vigas longitudinais;
- patamar a 1,835 m;
- estrutura de vigas a 6 m, abóbadas de berço e cúpula de fechamento.

**Duas correções feitas na extração:**

- o piso do patamar das escadas estava a 6,40 m; foi para 1,835 m, como o da rampa;
- o canteiro estava a 1,87 m; foi para o chão.

As peças viraram modelos relativos ao patamar de chegada (`js/editor-edificio-modelos-if.js`). O editor põe uma cópia por andar e ajusta as alturas ao piso a piso.

## 2. Escadas: regras usadas

- **Espelho e pisada.** Espelho de até 18 cm; pisada de 28 a 32 cm (padrão 30 cm, como no IF). A fórmula de Blondel (2 espelhos + 1 pisada ≈ 63–64 cm) aparece no título do campo.
- **Lances por andar.** Cada lance vence altura ÷ lances; os degraus saem dessa altura.
  - **Vai e volta (U):** os lances alternam de lado, com patamar na largura toda a cada virada.
  - **Reta:** lances em linha com patamares; o andar seguinte sobe no sentido contrário, por cima, com pé-direito livre igual ao piso a piso.
  - **Em L / quadrada:** vira 90° a cada lance, com patamar no canto.
- **Rampa.** Até 8,33 % (1:12) por padrão.
- **Patamar.** Pelo menos a largura do lance e 1,20 m.
- **Escada dentro do prédio.** O vão marcado 🪜 em dois andares seguidos tem a laje recortada. A porta do corredor cai na zona de saída do lance daquele andar.
- **Guarda-corpo.** Os postes ficam na altura do trajeto (modo manual). Assim não "sobem" até a laje ou o telhado que ficam por cima, o que acontecia ao procurar o piso mais alto sob cada poste. Nos modelos do IF, o piso sob o poste só vale até 40 cm acima do trajeto.

## 3. Banheiros

**Peças novas:**

- **cabine sanitária:**
  - divisória TS de 1,80 m com 15 cm livres embaixo (topo a 1,95 m), cabine de 0,90 × 1,50 m e porta de 0,60 m;
  - cabine PCD de 1,60 × 1,70 m com porta de 0,90 m abrindo para fora e barra de apoio;
  - box de chuveiro de 0,90 × 1,00 m: TS, vidro de 8 mm de correr ou cortina, com soleira;
- **banco de vestiário:** ripas a 45 cm do chão; de parede ou central; com cabideiro de 1,80 m;
- **placa de 15 × 20 cm:** pictograma e texto, a cerca de 1,50 m do chão, ao lado da porta (do lado da maçaneta) ou no meio da folha.

**Disposições:**

- cabines na fachada (pias e mictórios no corredor);
- cabines na parede do fundo (pias na fachada);
- cabines dos dois lados (pias na parede da porta).

**Opções:**

- o box com chuveiro substitui o vaso nas N cabines do fundo ou da entrada;
- os armários (roupeiros) e os bancos vão no meio ou na parede. No meio, só se o corredor livre couber; se não couber, vão para a parede e aparece um aviso.

## 4. Água e esgoto

**Esgoto:**

- cada peça tem o seu ramal, com o DN da peça;
- o coletor DN 100 corre junto da fachada (a saída do vaso fica a cerca de 25 cm da parede);
- **no térreo:** tudo enterrado, até a caixa de inspeção do lado de fora. As peças ficam ligadas ao sistema 🚽 Esgoto do app, que refaz as ligações ao mover;
- **nos andares de cima:** desce na vertical na parede, corre sob a laje e vai até o tubo de queda no canto do banheiro. A ventilação passa acima do telhado;
- as caixas se ligam entre si e ao destino (rede pública, fossa + filtro ou biodigestor) com 1 % de declividade.

**Água:** reservatório na cobertura, barrilete e prumadas DN 50 com registro, e ramais DN 25/32 junto do teto.

## 5. Armários de metal pela furação

Em estantes de aço desmontáveis o padrão é o parafuso de 1/4" × 1/2" com porca sextavada (cerca de 6,35 mm). Por isso o furo circular de 7 mm é o padrão.

**Formas de furo:**

| forma | medida |
| --- | --- |
| circular | Ø 7 mm |
| oval/oblongo | 7 × 16 mm |
| quadrado | 7 × 7 mm (o do parafuso francês, de pescoço quadrado) |
| retangular | 6 × 14 mm |

**Fixadores:** parafuso sextavado com arruela, francês, Philips de cabeça panela, Allen de cabeça abaulada, porca borboleta, rebite de repuxo, rebite maciço e pino de prateleira.

**Como o furo aparece no 3D.** O furo é vazado: uma máscara (alphaMap + alphaTest) desenhada na medida real da forma e na largura de cada aba.

**Armários de aço fechados** (2 portas, baixo e roupeiro):

- 4 cremalheiras por vão, com um furo a cada 5 cm;
- a quantidade de prateleiras e o furo de cada uma podem ser escolhidos;
- pinos (ou parafusos/rebites) nos furos usados.

## 6. Modo estudo do armário — história

| época | marco |
| --- | --- |
| Egito | arcas de tábuas com tampa |
| Roma | **armarium**: armário fechado de livros e imagens, que dá nome a "armário" e "armoire"; bibliotecas antigas guardavam livros em armaria etiquetados |
| Idade Média | nicho de livros no claustro; no renascimento carolíngio vira uma salinha |
| ~1200 | armário pintado na catedral de Halberstadt; nas casas, só no século XIV |
| fim do séc. XV | aumbry e livery cupboard com furos de ventilação |
| séc. XVI | quadro e painel, entalhe, intarsia e court cupboard |
| séc. XVII | o armário substitui a arca; kast holandês; press |
| séc. XVIII | armoire e guarda-roupa |
| 1892–1916 | móveis de aço à prova de fogo e de pó (Office Specialty, 1892; Allsteel da General Fireproofing, 1916); arquivo de gavetas por volta de 1900 |
| 1901 | roupeiros de aço (Lyon) |
| 1947 | cantoneira perfurada Dexion, de Demetrius Comino |
| pós-guerra | sistema 32 mm: furos de 5 mm a cada 32 mm, a 37 mm da borda |
| anos 1970 | estantes industriais de vários níveis |

## 7. Ver em 3D: minimapa, tecla E e tela de espera

- **Minimapa.** Botão 🗺️ redondo ao lado do 🐞, no canto de baixo à esquerda. Liga e desliga a mesma opção das Configurações 3D › Minimapa.
- **Tecla E.** Reúne todas as ações do que está na mira:
  - com uma ação só, faz direto;
  - com mais de uma, abre uma lista (1–9 escolhem, E faz a primeira, Esc fecha);
  - "ligar cabo de rede" (L) também entra na lista;
  - em telas de toque há um botão E.
- **Tela de espera.** Antes, o estúdio da tela herdava só o teto de pixels (Alta/Média/Baixa) e ignorava a resolução personalizada (L × A). Agora, com "Usar as configurações de desempenho atuais", ele usa a mesma resolução e o mesmo encaixe do Ver em 3D: caber, esticar ou original.

## Fontes

- [Cupboard — Britannica](https://www.britannica.com/topic/cupboard)
- [Armoire — Britannica](https://www.britannica.com/topic/armoire)
- [Armaria — Wikipedia](https://en.wikipedia.org/wiki/Armaria)
- [A Short History of Cupboards — Fine Woodworking](https://www.finewoodworking.com/2005/09/14/a-short-history-of-cupboards)
- [Slotted angle — Wikipedia](https://en.wikipedia.org/wiki/Slotted_angle)
- [Demetrius Comino — Wikipedia](https://en.wikipedia.org/wiki/Demetrius_Comino)
- [Dexion — história](https://www.dexion.co.uk/company/about-us/history/)
- [32 mm cabinetmaking system — Wikipedia](https://en.wikipedia.org/wiki/32_mm_cabinetmaking_system)
- [Get Organized: Looking Back at Office Storage of the Past — Architect Magazine](https://www.architectmagazine.com/technology/get-organized-looking-back-at-office-storage-of-the-past_o/)
- [125 Years of Lyon — Lyon Workspace](https://www.lyonworkspace.com/knowledge-hub/lyon-125-year-anniversary/)
- [Manual de montagem de estante de aço (parafuso 1/4" × 1/2" e porca sextavada) — MadeiraMadeira](https://product-hub-prd.madeiramadeira.com.br/901806/documents/6a7da61b-c3c1-4502-975e-124d0f91a08d445Estante2020Linha20Light.pdf)
