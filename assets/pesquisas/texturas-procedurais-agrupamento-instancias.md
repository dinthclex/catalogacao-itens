# Pesquisa da 286ª rodada (24/10/2026)

## 1. Texturas procedurais (base do 🎨 Editor de texturas — js/editor-texturas.js)

### 1.1 Ruído de gradiente de Perlin
- Ken Perlin (1985; "Improving Noise", 2002): em cada canto da grade inteira há um **vetor gradiente** pseudoaleatório; o valor no ponto é o
  produto escalar do gradiente de cada canto com o vetor canto→ponto, interpolado com a curva **fade** `6t⁵ − 15t⁴ + 10t³` (a versão de 2002;
  derivadas primeira e segunda nulas nas bordas da célula — sem "dobras" visíveis).
- No app: gradiente = ângulo tirado de um hash inteiro (sem tabela de permutação), resultado escalado para ~[-1, 1].

### 1.2 fBm — "nuvem" (fractal Brownian motion)
- Soma de oitavas de ruído: a cada oitava a frequência dobra (**lacunaridade** 2) e a amplitude é multiplicada pelo **ganho/persistência**
  (0,5 é o clássico). Poucas oitavas = macio; muitas = áspero, com detalhe fino.
- Distorção de domínio (domain warping, Inigo Quilez): `f(p + fbm(p))` — o ruído desloca as próprias coordenadas; dá fumaça, mármore,
  madeira torta. No editor: campo "Distorção (warp)".

### 1.3 Ruído celular (Worley, 1996)
- Pontos de característica espalhados um por célula; F1 = distância ao mais próximo, F2 = ao segundo. F1 → degradê a partir do centro de
  cada célula (escamas); **F2 − F1** → linhas finas nas divisas (pedras, rachaduras, couro). No editor: camada "Células" com "Bordas (F2 − F1)".

### 1.4 Sem emenda (tileable)
- Ruído **periódico**: os índices da grade de gradientes/células são tomados módulo o período `P` (inteiro), e o ladrilho cobre exatamente
  `P` células — a última coluna usa os mesmos gradientes da primeira, então a textura repete sem costura. Nas oitavas, o período dobra junto
  com a frequência. Padrões geométricos usam quantidades inteiras de peças por ladrilho; colmeia com nº par de linhas.
- O gradiente simples (de cima para baixo) não é periódico — avisado no editor.

### 1.5 Padrões, junta e sombra (oclusão)
- Tijolos em amarração (linhas alternadas deslocadas meia peça), ladrilhos/xadrez (grade), listras, pontos e colmeia (Voronoi de uma grade
  deslocada). A distância até a borda da peça dá a **junta** (cor própria) e a **sombra da junta**: escurecimento junto da borda, como a
  oclusão de ambiente que a peça sofre dentro do rejunte.

### 1.6 Relevo (luz rasante) e vidro
- **Relevo**: a imagem é tratada como mapa de altura (luminância); a diferença entre vizinhos (com volta nas bordas — sem emenda) dá a
  inclinação, iluminada por uma luz no ângulo escolhido (emboss): vales escurecem, faces voltadas para a luz clareiam. Fica "assado" na cor,
  então funciona também na projeção triplanar (que não usa as UVs).
- **Vidro**: `opacity` + `transparent` (barato) ou `MeshPhysicalMaterial.transmission` (refração real; custa um passe a mais de renderização),
  com `roughness` (fosco × polido) e `metalness`.

### 1.7 Aplicação no 3D — projeção triplanar
- A textura é amostrada três vezes (planos YZ, XZ e XY) pela posição do mundo × 1/tamanho do ladrilho, e as três são misturadas pelo peso
  da normal (|n|⁴ normalizado). Cobre qualquer malha, sem UVs, no tamanho real (já usada no concreto da 284ª).

## 2. Por que o concreto lavado "às vezes" sumia do pilar
- O desenho triplanar é injetado no shader por `material.onBeforeCompile`. No three.js r160, `Material.copy()` / `clone()` **não copia**
  `onBeforeCompile` nem `customProgramCacheKey` (só as propriedades declaradas). Passes que clonam o material da peça (opacidade e destaque do
  objeto, tinta de cor própria, texturas desligadas, raio-X, óculos espião) devolviam um material liso. Correção: a cópia de qualquer material
  passa a levar a injeção de shader do original.

## 3. THREE.Group × InstancedMesh (pergunta)
- `THREE.Group` é "quase idêntico a um Object3D": serve para organizar a cena e mover/girar/escalar vários objetos juntos (uma transformação
  para todos os filhos). **Não reduz chamadas de desenho**: cada malha filha continua sendo desenhada separadamente.
- `THREE.InstancedMesh`: muitas cópias da **mesma geometria e do mesmo material**, cada uma com a sua matriz (e cor) — **uma** chamada de
  desenho para todas. Limite: o culling é do conjunto inteiro (a esfera envolve todas as instâncias).
- `THREE.BatchedMesh` (r159+): várias geometrias **diferentes** com o **mesmo material** numa chamada (multi-draw).
- Fundir geometrias estáticas (`BufferGeometryUtils.mergeGeometries`) também reduz chamadas, ao custo de não mexer nas peças isoladamente.
- No app: o "objeto agrupado" é um vínculo de dados (`grupoId`); no 3D cada objeto continua com as suas malhas. As otimizações reais que o
  app já usa são os pools de InstancedMesh de objetos de catálogo repetidos (Engine3D._rebuildInstancedPools, por tipo e andar) e a fusão
  dinâmica de geometria dos prédios de peças (BuildingBakingManager).

## 4. Carrossel por curvas Bézier (tela de espera)
- Volta fechada pelos pontos de interesse; cada trecho é uma Bézier cúbica com as alças tiradas dos vizinhos (equivalência Catmull-Rom →
  Bézier: `B1 = P1 + (P2 − P0)/6`, `B2 = P2 − (P3 − P1)/6`), contínua e suave nas emendas; percorrida por comprimento de arco (`getPointAt`)
  em velocidade constante; a mira segue a tangente (frente) e, em um trecho a cada três, gira suavemente para o ponto de interesse (de lado).

## Fontes
- Ken Perlin — Improved Noise (implementação de referência): https://cs.nyu.edu/~perlin/noise/
- NVIDIA GPU Gems, cap. 5 — Implementing Improved Perlin Noise: https://developer.nvidia.com/gpugems/GPUGems/gpugems_ch05.html
- Scratchapixel — Improved Perlin Noise: https://scratchapixel.com/lessons/procedural-generation-virtual-worlds/perlin-noise-part-2/improved-perlin-noise.html
- The Book of Shaders — Fractal Brownian Motion: https://thebookofshaders.com/13/
- The Book of Shaders — Cellular Noise: https://thebookofshaders.com/12/
- Inigo Quilez — Domain warping: https://iquilezles.org/articles/warp
- Worley noise (Wikipedia): https://en.wikipedia.org/wiki/Worley_noise
- S. Worley, "A Cellular Texture Basis Function" (1996): https://cedric.cnam.fr/~cubaud/PROCEDURAL/worley.pdf
- Babylon.js forum — Seamless (tileable) noise texture: https://forum.babylonjs.com/t/seamless-noise-texture-tileable/19209
- three.js — MeshPhysicalMaterial: https://threejs.org/docs/pages/MeshPhysicalMaterial.html
- Codrops — Creating the effect of transparent glass and plastic in three.js: https://tympanus.net/codrops/?p=57089
- three.js — Group: https://threejs.org/docs/pages/Group.html
- three.js — InstancedMesh: https://threejs.org/docs/pages/InstancedMesh.html
- three.js — BatchedMesh: https://threejs.org/docs/pages/BatchedMesh.html
- three.js forum — What are the uses of Group: https://discourse.threejs.org/t/what-are-the-uses-of-group-in-three-js/9680
