# Pesquisa da 291ª rodada (26/10/2026)

## 1. Volumes de recorte do piso (sem CSG genérica)
- Todas as formas pedidas (cilindro, esfera/elipsoide, cone/tronco, pirâmide/tronco, caixa) são **convexas**. A seção de um poliedro convexo
  por um plano é um polígono convexo cujos vértices são as interseções do plano com as ARESTAS do poliedro; a envoltória convexa desses
  pontos (cadeia monótona de Andrew, O(n log n)) dá a seção sem precisar ordenar faces.
- O piso (laje de espessura e) menos um volume convexo V: face de cima = contorno − seção de V em y = e; face de baixo = contorno − seção em
  y = 0; parede do furo = superfície de V entre as duas — aproximada ligando seções em várias alturas (12 níveis + os extremos de V dentro da
  laje); se V termina dentro da espessura, a última seção fecha a "bacia". As laterais da laje viram retângulos (ao longo da aresta × espessura)
  menos a seção de V pelo plano vertical da aresta — o entalhe aparece também na borda. As diferenças 2D usam o Greiner–Hormann que o app já tem.
- Orientação: "perpendicular ao chão" usa a vertical do mundo levada ao referencial do piso pela inversa da rotação do objeto
  (q_mundo = extra(rotX, rotZ) · Ry(−ângulo); u_local = q_mundo⁻¹ · (0, 1, 0)) e a rotação mínima que leva (0,1,0) até u.

## 2. Recorte da rampa com pilar oblíquo
- A rampa é extrudada na largura (x) a partir do perfil (u, y). Para um pilar de eixo a e seção (e1, e2) qualquer, na fatia x = constante o
  vazio é {(u, y): |(p − c)·e1| ≤ b/2 e |(p − c)·e2| ≤ d/2} — interseção de faixas (semiplanos) → polígono convexo, obtido recortando uma caixa
  grande pelos semiplanos (Sutherland–Hodgman). A seção redonda/elíptica vira 20 semiplanos tangentes. O sólido de cada faixa é o perfil menos
  o vazio (pode virar furo no meio da seção → extrusão com furos).

## 3. Cúpula: lados da abertura retos
- Na planta, além do fim do arco da saia, a curva é trocada pela reta x = x(fim do arco) até a frente; as colunas da casca nesse trecho ficam
  no plano x = constante (a lateral de cima vira uma parede plana "conformada") e a borda do contorno (linha de cima + vertical da saia)
  recebe a projeção grossa (seção retangular de cantos arredondados).

## Fontes
- Andrew's Monotone Chain Convex Hull Algorithm (AFP): https://isa-afp.org/entries/Andrew_Monotone_Chain.html
- Monotone chain algorithm (explicação): https://blog.ocaml.xyz/algorithm/2022/04/28/monotone-chain-algorithm.html
- BME — Polyhedron–plane intersection: https://math.bme.hu/~geom/Oktatas_2020-21-1/AbrazoloEn/polyhedron_plane_intersection.pdf
- MathWorks — intersection between plane and polyhedron: https://www.mathworks.com/matlabcentral/answers/2071761-determine-intersection-between-plane-and-polyhedron
- matGeom — polyhedronSlice: https://octave.sourceforge.io/matgeom/function/polyhedronSlice.html
- Wikipedia — Sutherland–Hodgman algorithm: https://en.wikipedia.org/wiki/Sutherland%E2%80%93Hodgman_algorithm
- Greiner & Hormann — Efficient Clipping of Arbitrary Polygons: https://davis.wpi.edu/~matt/courses/clipping/4th.html
