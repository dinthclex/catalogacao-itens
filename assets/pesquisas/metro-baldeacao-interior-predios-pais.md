# Pesquisa 269 — Passagens de baldeação, linhas na mesma via, render só do interior e prédios por país

**Rodada:** 269ª (21/10/2026)

**Pedido:** "Resolva quanto as limitações: as baldeações ter passagem física entre as caixas das duas linhas. sobre as linhas diferentes na mesma via, aplique o que é implementado no mercado, se sim, sim, se não, não. Tente otimizar os renders do metrô. Ao descer as escadarias para baixo da terra até pegar o metrô subterrâneo (catracas, trilhos, túneis, vagões, banheiros, paredes características) deve renderizar só o ambiente interior. Quanto aos estilos das cidades da França, EUA e Brasil deve haver diversos modelos de construções."

## 1. Linhas diferentes na mesma via ("interlining")

O mercado faz isso, então o app também passou a fazer.

- **Nova York** opera com *interlining* em toda a rede: vários serviços (letras/números) correm nos mesmos trilhos de um tronco e se separam nas junções. Exemplos:
  - IND Queens Boulevard: E/F no expresso, M/R no local.
  - IND Sixth Avenue: B/D no expresso, F/M no local.
  - IND Eighth Avenue: A/C/E.

  A crítica conhecida é o "deinterlining": as junções viram gargalo. Por isso o app usa o sinal de bloco e o CBTC para espaçar os trens no trecho comum.
- **Paris:** o RER B e o RER D dividem o túnel Châtelet-Les Halles ↔ Gare du Nord (o *tronc commun*), que é o trecho mais carregado da rede. No metrô "clássico" de Paris cada linha tem a sua via; as exceções históricas são ramais.
- **São Paulo:** no metrô cada linha tem a sua via. O compartilhamento só aparece na CPTM (trens metropolitanos), em trechos de serviços expressos.

**No app:**

- A linha **Q** (amarela, estilo Nova York divisão A) roda nos MESMOS trilhos da linha 4 entre 7 estações. Depois se separa numa junção e segue por um ramal próprio de 4 estações até um terminal de ilha.
- A rede detecta o trecho comum: são pares de estações consecutivas que também são consecutivas numa linha anterior. Nesse trecho, a linha nova não constrói túnel, trilho nem estação. Ela usa os da linha "dona" do corredor, e as estações compartilhadas são a MESMA plataforma.
- A simulação mapeia cada trem para a via física (`fis`), e a ocupação dos blocos e das células de 25 m usa essa via. O bloco de 300 m e o CBTC enxergam trens de outras linhas à frente, inclusive além da junção.
- Teste de 1 h simulada: 78 trens e nenhum conflito.

## 2. Passagem física entre as caixas das linhas (baldeação)

- **Referências:**
  - Em Paris, as correspondências são corredores, às vezes longos: Châtelet e Montparnasse-Bienvenüe têm esteiras rolantes.
  - Em Nova York, as transferências são passagens dentro da área paga, muitas vezes em mezaninos intermediários.
  - Em São Paulo, Sé, Paraíso e Consolação ligam plataformas e mezaninos por corredores e escadas dentro da área paga.
- **No app:**
  - Cada nível de baldeação (mais fundo) ganha um corredor de 3 m, sempre dentro da área paga. Ele vai do mezanino da ponta do nível fundo até o mezanino do nível de cima (abertura na parede lateral) ou até a plataforma da estação rasa (abertura na parede da caixa, com verga).
  - O piso desce em rampa leve.
  - O corredor tem azulejo, faixa de cor, forro, luminárias e placas "↔ BALDEAÇÃO" com as bolinhas das linhas.
  - São 28 a 30 passagens na cidade gerada, e todas as baldeações ficaram ligadas.

## 3. Sanitários

- São Paulo tem sanitários em várias estações, com listas publicadas pela imprensa. Em Nova York e Paris eles são raros.
- O mezanino das estações média e profunda ganhou sanitários masculino e feminino: pias com espelho, cabines com bacia e mictórios no masculino, placas e luz própria. Ficam na área livre de uma ponta e dá para entrar e andar dentro deles.

## 4. Render só do interior (otimização)

- Todo objeto do metrô (estações, túneis, trens, passagens, sanitários, luzes) é marcado numa camada própria do three.js (camada 7).
- Ao descer a escada da rua e chegar ao piso do metrô (câmera abaixo de −1,6 m e já fora do topo da escada), a câmera passa a desenhar SÓ essa camada. A cidade inteira sai do quadro e das sombras: prédios, ruas, árvores, céu e chão. Os trens "de longe" (instanciados) também somem.
- Ao subir, a câmera volta ao normal.
- Teste: na calçada a máscara da câmera é 1; no mezanino é 128 (só a camada 7). Na passagem e no sanitário continua 128, e ao voltar à superfície volta a 1.

## 5. Prédios por país (tipo "Prédio por país", Objetos da cidade)

### França

- **Haussmann** (Paris, 1853–1870): pedra de cantaria; térreo e sobreloja comerciais; 2º andar "nobre" com varanda corrida de ferro; outra varanda corrida no 5º; cornija; telhado de mansarda de zinco com lucarnas e chaminés nas empenas. A esquina tem a quina chanfrada (*pan coupé*).
- **Modelos:** haussmanniano, haussmanniano de esquina (com cúpula), prédio de faubourg (reboco colorido e persianas), pavilhão de subúrbio (pedra moleira e telha) e torre dos anos 1970.
- **Quadra:** *îlot* fechado, com prédios contíguos em todo o perímetro, esquinas chanfradas e pátio no miolo.

### EUA

- **Brownstone** (casa geminada de arenito, cerca de 20 pés de frente): o "stoop" sobe até o andar nobre.
- **Tenement:** lojas no térreo e escada de incêndio na fachada, exigida desde a lei de 1867; cornija com mísulas.
- **Modelos:** brownstone, tenement, loft de ferro fundido (SoHo), arranha-céu Art Déco com recuos escalonados e coroa, torre de vidro e casa de subúrbio de madeira com varanda.
- **Quadras:**
  - centro: torres e lofts;
  - residencial: tenements;
  - bairro: fileiras de brownstones;
  - periferia: casas soltas.

### Brasil

- **Modernismo:** pilotis, brise-soleil, cobogó e pastilhas.
- **Modelos:** comercial dos anos 50 (marquise sobre a calçada), torre comercial com heliponto, residencial com varandas, pilotis, guarita e grade, lâmina modernista com brise e cobogó, sobrado geminado colorido com platibanda, "predinho" de 4 andares e casa térrea com muro e portão.
- **Quadras:**
  - centro: lotes com torres;
  - residencial: residenciais, predinhos e lâminas;
  - bairro: sobrados;
  - periferia: casas.

### Uso

- No Mundo procedural: opção "Arquitetura" (Genérica, EUA, França, Brasil ou Misto).
- Na empresa do metrô: "País da cidade". EUA usa o metrô de Nova York, França o de Paris e Brasil o de São Paulo.

### Otimização dos prédios

Cada fachada é uma textura de um módulo (1 vão × 1 andar), repetida um número inteiro de vezes nas faces, para que nenhuma janela fique cortada na quina. Só a silhueta é geometria (varandas, cornijas, mansardas, escadas de incêndio, marquises, brises), juntada por material.

## Fontes

- [Pourquoi les immeubles haussmanniens n'ont un balcon filant qu'aux 2e et 5e étages ? — Paris ZigZag](https://www.pariszigzag.fr/insolite/histoire-insolite-paris/immeubles-haussmanniens-paris/)
- [Paris architecture: how to spot a Haussmannian building — Paris Property Group](https://parispropertygroup.com/news/paris-architecture-how-to-spot-a-hausmannian-building/)
- [Haussmannian architecture — Galeries Lafayette Haussmann](https://haussmann.galerieslafayette.com/en/haussmannian-architecture/)
- [IND Queens Boulevard Line — Wikipedia](https://en.wikipedia.org/wiki/IND_Queens_Boulevard_Line)
- [IND Sixth Avenue Line — Wikipedia](https://en.wikipedia.org/wiki/IND_Sixth_Avenue_Line)
- [How Deinterlining Can Improve New York City Transit — Pedestrian Observations](https://pedestrianobservations.com/2018/06/12/how-deinterlining-can-improve-new-york-city-transit/)
- [RER B — Wikipedia](https://en.wikipedia.org/wiki/RER_B)
- [New York State Tenement House Act — Wikipedia](https://en.wikipedia.org/wiki/New_York_State_Tenement_House_Act)
- [Old Law Tenement — Wikipedia](https://en.wikipedia.org/wiki/Old_Law_Tenement)
- [The Fire Escapes of New York — 3 Quarks Daily](https://3quarksdaily.com/?p=33895)
- [Grelhas (cobogós e brises) — Docomomo Brasil](https://docomomobrasil.com/wp-content/uploads/2021/12/grelhas.pdf)
- [São Paulo, Brazil: Modern Buildings and Climate — The Architect's Take](https://thearchitectstake.com/?p=4810)
- [Onde usar o banheiro na CPTM e no Metrô de São Paulo — Diário do Transporte](https://diariodotransporte.com.br/2021/12/19/onde-usar-o-banheiro-na-cptm-e-no-metro-de-sao-paulo-confira-a-lista-atualizada/amp/)
- [Veja onde tem banheiros nas linhas de trem e metrô de São Paulo — Catraca Livre](https://catracalivre.com.br/cidadania/veja-onde-tem-banheiros-nas-linhas-de-trem-e-metro-de-sao-paulo/)
