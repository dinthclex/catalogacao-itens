# Pesquisa da 290ª rodada (26/10/2026)

## 1. Gargalo do mapa 2D com zoom acima de 1000 %
- Medido no mapa do IF (perfil de CPU e tempo do `render` com o canvas forçado a desenhar): grade de pontos 1,5–4 ms (limitada ao que cabe
  na tela), objetos ~0,1–1 ms — nada crescia com o zoom NO JAVASCRIPT. O que cresce fica fora dele: o **ícone do catálogo** (imagem SVG) era
  desenhado com 60 % da caixa do objeto — a 1000 % (≈ 37 800 px/m) um piso de 4 m pede um ícone de ~90 000 px. Imagens vetoriais são
  rasterizadas no tamanho em que são desenhadas; a cada passo do zoom o navegador refaz um bitmap gigante (memória e tempo na GPU/raster).
- Recomendação clássica de otimização do canvas: pré-renderizar o que se repete num canvas fora da tela e desenhar esse bitmap (escalar um
  bitmap é barato). No app: cada ícone vira um canvas de 192 px uma vez; na tela ele tem no máximo 160 px (`icone2DMaxPx290`).

## 2. Travadas ao olhar em volta no 3D (setores/chunks)
- O corte por blocos trocava o estado de vários blocos no mesmo quadro ao girar a câmera; no 1º desenho de uma malha o WebGL ainda compila
  o programa (shader) e envia texturas — o que dá o "engasgo". Motores de mundo aberto usam: **faixa de carga maior que a de visão**
  (pré-busca), **histerese** (descarregar só depois de um tempo/distância maior) e **orçamento por quadro** (espalhar o trabalho).
- `KHR_parallel_shader_compile` permite compilar/ligar programas sem bloquear (consulta `COMPLETION_STATUS_KHR`); `renderer.compile()` do
  three.js compila os materiais da cena antes do 1º desenho; `renderer.initTexture()` envia a textura antes de ela aparecer. (O
  `compileAsync` do r160 estoura se um material ainda não tem programa — não foi usado.)
- Também medido: com o cenário chegando em lotes, a grade de blocos era refeita e TODOS os blocos voltavam ao estado "indefinido" e eram
  reaplicados — 7 reconstruções = 252 de 265 trocas ao girar 2 voltas. Agora o bloco com os mesmos itens herda o estado (72 trocas com a
  pré-carga ligada).

## 3. Regiões do piso com outra textura (interseção de polígonos)
- Greiner–Hormann: marca os cruzamentos das duas bordas como entrada/saída e percorre as listas; o mesmo percurso dá união, interseção ou
  diferença conforme o sentido em cada lista. O app já usava a diferença (recortes); a interseção (região ∩ contorno) usa os mesmos passos,
  com o contorno inflado 0,1 mm para bordas coincidentes virarem cruzamentos (os casos degenerados do algoritmo original).

## Fontes
- MDN — Optimizing canvas (pré-renderizar em canvas fora da tela): https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API/Tutorial/Optimizing_canvas
- MeasureThat — cache vs live (canvas): https://measurethat.net/Benchmarks/Show/2746/0/cache-vs-live
- MDN — KHR_parallel_shader_compile: https://developer.mozilla.org/docs/Web/API/KHR_parallel_shader_compile
- Khronos public_webgl — discussão do KHR_parallel_shader_compile: https://www.khronos.org/webgl/public-mailing-list/public_webgl/1904/msg00033.php
- Bugnet — hitches de streaming no World Partition (carga em faixa e orçamento): https://bugnet.io/blog/fix-unreal-world-partition-streaming-hitch-on-load
- Wikipedia — Greiner–Hormann clipping algorithm: https://en.wikipedia.org/wiki/Greiner%E2%80%93Hormann_clipping_algorithm
- Greiner & Hormann — Efficient Clipping of Arbitrary Polygons: https://davis.wpi.edu/~matt/courses/clipping/4th.html
- Foster et al. — Clipping of Arbitrary Polygons with Degeneracies: https://arxiv.org/pdf/1211.3376
