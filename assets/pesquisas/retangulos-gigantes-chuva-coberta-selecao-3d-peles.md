# Retângulos gigantes no canvas, chuva sob coberturas, medidas com resolução própria, seleção no 3D e peles de animatrônicos — [329ª]

Notas de pesquisa da 329ª rodada (05/11/2026). Medidas reais em metros; marcas fictícias.

## 1. Por que o mapa 2D travava a 6400 %

- No Chrome, o canvas 2D é desenhado pelo **Skia**. Um contorno tracejado (`setLineDash`) vira, antes de rasterizar, um caminho com **um segmento por traço** ao longo de TODO o contorno, inclusive a parte fora da tela (`SkDashPath`).
- Na perna em T da viga-parapeito a 6400 % (~240 000 px/m), um retângulo de 7,5 m mede ~1,8 milhão de px de lado: são centenas de milhares de traços por objeto e por quadro.
- O Skia tem um teto (em torno de 1 milhão de traços): acima dele desiste de tracejar. Por isso a lentidão aparecia "chegando perto" do limite e melhorava um pouco depois.
- **Solução:** recortar o retângulo na área visível antes de entregá-lo ao canvas, com o algoritmo de **Sutherland–Hodgman** (polígono contra a janela convexa, uma aresta por vez).
  - O recorte é feito em px de tela, com a matriz atual (`getTransform`), e convertido de volta com a inversa.
  - Deixa-se 64 px de folga fora da tela, para o contorno recortado não aparecer.
  - Só retângulos maiores que 4 telas passam por isso; os demais seguem o caminho nativo.

## 2. Chuva sob objetos elevados

- Nos jogos, a partícula de chuva some sob telhados e marquises com um **teste de oclusão**: um mapa de alturas visto de cima (*rain occlusion / height map*) ou um raio para cima.
- Um objeto extenso acima do personagem precisa entrar nesse teste como cobertura, senão "chove através dele".
- No app, entram como cobertura os objetos com:
  - base ≥ 1,2 m;
  - os dois lados ≥ 0,25 m;
  - área ≥ 0,35 m².
- A perna em T da viga entra pela sua extensão 2D.

## 3. Medidas com "Resolução de renderização" própria

- Com o canvas renderizado em 550×350 e exibido com `object-fit: contain`, a imagem fica numa caixa menor que o elemento, com faixas (*letterbox*).
- A conversão de NDC (−1…1) para px de tela deve usar essa caixa, não o retângulo inteiro do canvas. Senão os textos escorregam conforme o ângulo da câmera.
- O mesmo vale para `devicePixelRatio` e `setTransform`.

## 4. Seleção, copiar e colar no Ver em 3D

- A seleção por clique em editores three.js usa o **Raycaster**: um raio da câmera pela mira; o primeiro objeto atingido é o selecionado, e Shift/Ctrl soma à seleção.
- Copiar e colar guardam o JSON do objeto e recriam com ids novos.
- O ponto de colagem é onde o raio da mira toca (objeto ou chão).

## 5. Peles de animatrônicos sem frestas

- Nos animatrônicos reais, a pele de silicone/espuma cobre as juntas com **costuras flexíveis e "mangas" sobrepostas**, para que nenhuma parte do mecanismo apareça em qualquer pose (patentes da Disney sobre *flexible seam joint* e peles com durezas diferentes).
- No app, o teste foi automático:
  - para cada vértice do mecanismo, raios em 14 direções contra as peles, nas poses extremas;
  - um vértice com mais de 4 direções livres conta como "visível".
- As correções seguiram a mesma ideia:
  - **Cascas centradas nos pinos** (cotovelo, nuca, base e alto do pescoço, joelho e tornozelo): cobrem o garfo em qualquer ângulo, porque giram em volta do próprio pino.
  - **Ossos alinhados ao eixo da pele** (braço e ponta da cauda do dinossauro).
  - **A última costela, menor.**

## Fontes

- [Skia — SkDashPath.cpp](https://skia.googlesource.com/skia/+/74015ed/src/utils/SkDashPath.cpp)
- [Skia — SkDashPathEffect.cpp](https://skia.googlesource.com/skia/+/e32eeec/src/effects/SkDashPathEffect.cpp)
- [Sutherland–Hodgman algorithm (Wikipedia)](https://www.wikipedia.org/wiki/Sutherland%E2%80%93Hodgman)
- [Sutherland-Hodgman polygon clipping (Rosetta Code)](https://rosettacode.org/wiki/Sutherland-Hodgman_polygon_clipping)
- [How to fix rain particles falling through roofs and overhangs (Bugnet)](https://bugnet.io/blog/how-to-fix-rain-particles-falling-through-roofs-and-overhangs)
- [The most efficient way to create rain particles? (fórum Unreal)](https://forums.unrealengine.com/t/the-most-efficient-way-to-create-rain-particles/459742)
- [MDN — CanvasRenderingContext2D.setTransform](https://developer.mozilla.org/fr/docs/Web/API/CanvasRenderingContext2D/setTransform)
- [MDN — Window.devicePixelRatio](https://developer.mozilla.org/en-US/docs/Web/API/Window/devicePixelRatio)
- [three.js forum — Select object on click](https://discourse.threejs.org/t/select-object-on-click/23855)
- [US8927081B2 — Flexible seam joint for use in robotic skin](https://patents.google.com/patent/US8927081)
- [US7740953B2 — Skin system with elastic components having differing hardnesses](https://patents.google.com/patent/US7740953)
- [Stan Winston School — Making Skin for Joints](https://forums.stanwinstonschool.com/discussion/comment/20991/)
