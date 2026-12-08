# Filme da construção de um mapa pronto (sequenciamento de obra) e trajetos guardados do Diretor (310ª rodada)

## 1. O problema

Dado um mapa já pronto (paredes, portas, janelas e objetos), mostrar como ele seria construído. O filme precisa de:

- quais são as construções;
- o que entra primeiro;
- a sequência de colocação;
- a finalização;

tudo em várias cenas, como o "Filme de demonstração" (🎬, na aba lateral Ferramentas do "Ver em 3D").

## 2. Algoritmos do gênero (pesquisa)

- **Sequenciamento automático a partir do modelo (BIM 4D):** os elementos de um modelo pronto e as suas relações topológicas são extraídos, e o modelo é transformado num **grafo dirigido acíclico** de elementos. Uma **busca em profundidade com ordenação topológica** gera as sequências possíveis de construção.
  - Relações usadas: conexão, adjacência, contenção, separação e interseção.
- **Raciocínio espacial baseado em regras:** a partir das relações topológicas entre componentes, gera-se uma sequência que respeita a estrutura, as camadas de material, o acesso ao trabalho, a prática comum de obra e a hierarquia dos elementos. Depois as atividades são ligadas aos objetos do modelo para a visualização 4D.
- **Ligações lógicas entre objetos e tarefas** automatizam o cronograma, e a visualização 4D mostra a obra avançando.
- **Planejamento de montagem (robótica):** "montar desmontando" (busca a ordem de desmontagem e inverte), sempre com **estabilidade sob a gravidade** de cada montagem parcial. Uma heurística geométrica de "fora para dentro" escolhe a próxima peça.
- **Instruções de montagem de blocos:** instruções **camada por camada**, cada passo mostrando a camada nova com a de baixo sombreada para orientar o encaixe.

## 3. O que o app faz (js/construcao-mapa-pronto.js)

1. **Peças → caixas.** Cada parede, porta, janela e objeto tem:
   - pegada x/z;
   - base e topo em metros (andar × pé-direito + elevação);
   - andar: o declarado no objeto; nas portas e janelas, o da parede; numa laje de andar, `lajeDoAndar`.
2. **Fases pelas regras de obra** (pelo tipo; a categoria do catálogo desempata):
   1. terreno;
   2. vias e infraestrutura;
   3. edificação pronta (prédios que são um objeto só);
   4. estrutura (piso, laje, pilar, viga, escada, rampa…);
   5. paredes e vedações;
   6. portas e janelas;
   7. cobertura e forros;
   8. instalações (luminárias, tomadas, eletrocalhas, tubulações, ar…);
   9. acabamentos (louças, quadros, guarda-corpos, revestimentos…);
   10. mobília e equipamentos;
   11. exterior e paisagismo (veículos, pessoas, robôs e árvores fora das construções).
3. **Identificar as construções** (como a conexão/adjacência do grafo de elementos):
   - as peças de obra (paredes, estrutura, cobertura, edificações) que se tocam são unidas (*union-find* com grade espacial de 6 m);
   - cada grupo vira uma construção;
   - as outras peças entram na menor construção que as contém (porta/janela vai com a parede); o resto fica no exterior.
   - **Nome:** a pasta/aba mais funda da janela Camadas com ≥ 60 % das peças; senão a camada; senão "Construção N"; um prédio inteiro usa o nome dele.
4. **Ordem dentro de cada construção:** andar por andar (estrutura → paredes → portas e janelas do andar; o andar de cima só depois do de baixo). Depois cobertura, instalações, acabamentos e mobília, por andar.
5. **Grafo de apoio + ordenação topológica (Kahn).** Dentro de cada etapa, A apoia B quando:
   - o topo de A encosta na base de B (−12 cm a +8 cm);
   - e as pegadas se cruzam.

   O que apoia vem antes; a prioridade é a base (de baixo para cima) e a **frente de obra** (varredura ao longo do lado maior). Luminárias, portas e janelas não "seguram" nada. Ciclos raros caem na prioridade simples.
   - No mapa 310, o balcão do quiosque vem antes do monitor e do teclado que estão sobre ele; conferido: 4 apoios, 0 fora de ordem.
6. **Cenas (capítulos) e takes:**
   - "O projeto": o mapa pronto, depois o terreno vazio;
   - "Terreno e vias";
   - um capítulo por construção (até 8; as demais juntas), com takes cortados em pedaços contíguos da varredura, o número de takes proporcional ao número de peças e ao ritmo (curto/médio/longo);
   - "Exterior e paisagismo";
   - "Finalização": órbita do conjunto, uma órbita por construção pronta e o plano final.

   Cada take tem o plano de câmera da fase (baixo para estrutura, órbita para paredes, perto para aberturas e mobília, aéreo para cobertura e exterior) centrado na construção da vez. Etapas não detalhadas entram num take só.
7. **Sem mexer no mapa.** As peças são escondidas só no desenho, com o mesmo "olho" do Outliner (`Engine3D._olOcultos`), e reaparecem take a take. Ao sair (ou ao fechar o 3D) tudo volta, e o que o Outliner já escondia continua escondido.
   - O robô operário andando ganhou `userData.idDono`, para o olho achá-lo.
   - O player é o do "Filme de demonstração": capítulos, ◀ ▶ ⏯ ⟲, câmera fixa ou personagem.
   - Opção ⏺ grava em vídeo (WebM, tempo real) com tarjas, cartões de capítulo e legendas, sem os controles.

**Onde fica:** botão 🏗️ ao lado do 🎬 no cabeçalho do 3D, e na aba lateral **Ferramentas**. O painel mostra as construções identificadas com as peças por fase, a ordem de obra, o ritmo, o que detalhar e a câmera.

## 4. Trajetos guardados no Diretor

- **🛸 Trajetos (Diretor):**
  - "🎲 Novo trajeto aleatório" (semente sorteada, anotada) e "⚙️ gerar com a semente";
  - lista de até 40 trajetos; os ⭐ fixados nunca saem, os mais antigos não fixados saem primeiro;
  - cada um pode ser renomeado e: **✓ usar** (vira o trajeto atual), **＋ Tomada** (o trajeto inteiro no cursor, na duração natural), **✨ Filme** (monta o filme por ele; Ctrl+Z desfaz), **🛸 voar** e **🗑 apagar** (recusado se alguma tomada usa o trajeto).
- **Trilhos, liga/desliga (gravados no mapa):**
  - 🛤️ trilho do tour (trajeto atual, 3D e 2D) — antes aparecia sempre durante o voo;
  - 〰️ trilho da câmera do **filme**: por onde a câmera passa em todas as tomadas, na cor de cada tomada, com cortes entre tomadas. Some durante a prévia e a renderização.

## Fontes

- Dawood, Kassem et al. — Construction sequencing using an Elemental Graph Data Model (EG-ICE 2017; grafo acíclico, DFS e ordenação topológica): https://www.nottingham.ac.uk/conference/fac-eng/eg-ice2017/documents/papers/52-abstract.pdf
- Weldu & Knapp — Automated generation of 4D building information models through spatial reasoning (CRC 2012): https://repository.lsu.edu/mechanical_engineering_pubs/1482
- Automated Generation of Construction Sequences using Building Information Models (CORE): https://core.ac.uk/works/100948135
- Tian et al. — ASAP: Automated Sequence Planning for Complex Robotic Assembly with Physical Feasibility (montar desmontando, estabilidade sob gravidade): https://ar5iv.labs.arxiv.org/html/2309.16909
- Testuz, Schwartzburg & Pauly — Automatic Generation of Constructable Brick Sculptures (instruções camada por camada): https://infoscience.epfl.ch/record/189856/files/lego.pdf
