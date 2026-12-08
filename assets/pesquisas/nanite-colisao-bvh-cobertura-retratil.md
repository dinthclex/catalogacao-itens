# Geometria virtual (estilo Nanite), colisão global por BVH e cobertura retrátil de estádios — 318ª rodada

Pesquisa de apoio aos pedidos da 318ª rodada: "pesquise sobre o funcionamento do nanite da Unreal Engine e implemente uma versão
semelhante no renderizador", "centralizar globalmente as duas colisões (servir de chão e lateral)", "o gancho deve se prender às
superfícies de um objeto grande e único" e "os estádios com cobertura recolhível devem ter a animação da cobertura […] o Estádio de
Wembley tem a cobertura parcialmente recolhível".

## 1. Como o Nanite funciona (Karis, SIGGRAPH 2021)

- **Aglomerados (clusters)** de 128 triângulos. Grupos de aglomerados vizinhos são simplificados juntos para a metade dos triângulos,
  com as **bordas do grupo travadas**, e depois re-divididos em novos aglomerados: o resultado é um **DAG** de níveis de detalhe (não uma
  árvore). Como as bordas travadas mudam de nível para nível, não sobram rachaduras entre pedaços de níveis diferentes.
- **Erro**: cada aglomerado guarda o erro de simplificação (métrica de erro quádrico, QEM) e o erro do "pai". Na tela, o erro é
  projetado em pixels; desenha-se um aglomerado quando **o próprio erro é pequeno (< ~1 px) e o do pai é grande demais**. Para isso
  ser uma decisão independente por aglomerado, o erro do pai é forçado a ser ≥ ao dos filhos (monotônico).
- **Seleção na GPU**: uma BVH sobre os grupos de aglomerados é percorrida por "persistent threads" (fila de trabalho na própria GPU).
- **Oclusão em duas passadas** com HZB (pirâmide de profundidade): testa contra a profundidade do quadro anterior, desenha o que passou,
  refaz a HZB e testa de novo o que tinha sido rejeitado.
- **Rasterização em software** (compute) para triângulos pequenos (arestas < ~32 px), onde o rasterizador de hardware é ineficiente;
  os grandes vão pelo hardware.
- **Visibility buffer**: grava só (id do aglomerado, id do triângulo, profundidade) num inteiro de 64 bits; o material é avaliado
  depois, uma vez por pixel.
- **Streaming**: a geometria é paginada (páginas de ~128 KB) e só os níveis necessários ficam residentes; enquanto um nível mais fino
  não chega, desenha-se o pai (mais grosso) que já está na memória.

## 2. O que dá para fazer no navegador (WebGL 2 / three.js, sem dependências)

O WebGL não tem compute shader, nem leitura de buffer de profundidade sem cópia, nem draw indireto — então o "equivalente
arquitetônico" roda na CPU, por pedaço:

| Nanite | Versão web (js/streaming-geometrico.js) |
|---|---|
| aglomerados de 128 triângulos em DAG | pedaços de uma **octree** sobre os centróides dos triângulos (até ~6 000 triângulos ou 12 m) |
| simplificação QEM com bordas travadas | **agrupamento de vértices em grade global** (0,3 / 1,0 / 3,5 m) — a grade é a mesma para todos os pedaços, então as bordas coincidem na maior parte dos casos |
| erro projetado ~1 px | erro do nível = 0,866 × célula; `erro_px = erro × H / (2·tan(fov/2)) / distância` (limiar ajustável, padrão 2 px, histerese de 20 %) |
| seleção por GPU | percurso dos pedaços a cada quadro na CPU (barato: centenas de pedaços) |
| oclusão HZB | só **frustum** por pedaço (esfera × pirâmide da câmera) |
| streaming de páginas | **fila com prioridade** (mais perto primeiro; destino de um voo de câmera antes de chegar) com 3 ms por quadro |
| residência | níveis intermediários sem uso há 20 s são descartados (`geometry.dispose()`); o nativo sai da memória de vídeo depois de 30 s sem uso e volta sozinho |
| (troca sem "pop") | **pontilhado (dither) de Bayer** 4×4 no shader: o nível novo aparece onde o limiar < fração e o antigo some no complementar, em 0,3 s |

Limitações honestas: sem oclusão por profundidade, sem rasterização em software, sem visibility buffer; a simplificação por grade é
mais grosseira que a QEM e pode deixar pequenas frestas entre pedaços em níveis diferentes.

## 3. Colisão contra uma malha única (BVH própria)

- **BVH de triângulos** (divisão pela mediana do maior eixo, ≤ 8 triângulos por folha), montada só para os pedaços perto do personagem e
  reaproveitada (consulta em O(log n)). Mesma ideia do `three-mesh-bvh`, escrita no próprio projeto (o projeto não usa dependências).
- **Chão**: raio vertical de cima (pés + degrau máximo) para baixo; vale o triângulo "andável" (normal com y > 0,35) mais alto
  abaixo do limite — sobe rampas, degraus e arquibancadas e passa por baixo de lajes.
- **Lateral**: cápsula aproximada por esferas empilhadas dos pés + degrau até a cabeça; para cada triângulo dentro do raio, o
  **ponto mais próximo do triângulo** (Ericson, *Real-Time Collision Detection*, §5.1.5) dá a penetração; o empurrão horizontal anula
  só a componente que entra na parede e o resto do movimento vira **deslizamento** (3 iterações).
- **Quando é verificado**: só quando preciso — a cada passo do personagem, os objetos da grade espacial de 4 m em volta dele; a
  renderização não dispara nenhuma verificação. Durante um voo de câmera (tween), o gancho, o carro e sem gravidade, a lateral fica
  desligada (a câmera "viaja" sem ser bloqueada).

## 4. Cobertura retrátil (Wembley e arenas)

- Wembley (2007): cobertura a ~52 m, sustentada pelo arco de 133 m (vão de ~315 m), que segura toda a cobertura norte e boa parte da
  sul. A cobertura é **parcialmente retrátil**: grandes painéis móveis sobre os lados **sul, leste e oeste** correm sobre trilhos para
  deixar o sol chegar ao gramado; fechada, cobre todos os assentos (não o campo). O acionamento usa redutores planetários para mover
  sete painéis enormes.
- Arenas com teto deslizante: duas metades que correm sobre trilhos para as pontas, estacionando sobre a cobertura fixa.
- No app: painéis com pose 0 (estendida) … 1 (recolhida), sobem em arco no meio do curso; modos **automático** (estende com
  chuva/tempestade e recolhe com tempo seco), recolher e estender; controle na **sala de operações** (cabine à beira do campo).
  O modelo do app usa 15 painéis menores (não os 7 reais) para acompanhar a curva da planta.

## Fontes

- Brian Karis, Rune Stubbe, Graham Wihlidal — *A Deep Dive into Nanite Virtualized Geometry*, SIGGRAPH 2021 (Advances in Real-Time Rendering): https://advances.realtimerendering.com/s2021/Karis_Nanite_SIGGRAPH_Advances_2021_final.pdf
- 80.lv — *A Deep Dive into Unreal Engine's 5 Nanite*: https://80.lv/articles/a-deep-dive-into-unreal-engine-s-5-nanite
- Digital Production — *Unreal Engine 5 Nanite Deep Dive*: https://digitalproduction.com/2021/11/29/unreal-engine-5-deep-dive/
- Christer Ericson — *Real-Time Collision Detection* (Morgan Kaufmann, 2005), §5.1.5 "Closest point on triangle to point" e cap. 6 (BVH).
- three-mesh-bvh (referência de API: `computeBoundsTree`, `shapecast`): https://github.com/gkjohnson/three-mesh-bvh
- Wikipedia — *Wembley Stadium*: https://en.wikipedia.org/wiki/Wembley_Stadium
- Foster + Partners — *The making of Wembley Stadium*: https://www.fosterandpartners.com/news/the-making-of-wembley-stadium
- Eureka Magazine — *Planetary gear units help to move seven enormous roof panels*: https://eurekamagazine.co.uk/content/news/planetary-gear-units-help-to-move-seven-enormous-roof-panels
- Populous — *Wembley Stadium*: https://populous.com/project/wembley-stadium
