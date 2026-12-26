# Esqueleto em animais, aves e árvores; rotinas das aves; colisão (362ª, lote F)

## Esqueleto e pele (skinning)
- Modelos "rigged" low poly (como os pacotes de animais animados da Quaternius — referência da 361ª:
  [LowPoly Animated Animals](https://quaternius.itch.io/lowpoly-animated-animals)): uma malha contínua + ossos; cada vértice segue até
  4 ossos com pesos. No three.js: `THREE.Bone`, `THREE.Skeleton`, `THREE.SkinnedMesh` com os atributos `skinIndex`/`skinWeight`
  ([documentação do SkinnedMesh](https://threejs.org/docs/#api/en/objects/SkinnedMesh)).
- No projeto os modelos continuam procedurais (o app é offline): as peças (corpo, pescoço, cabeça, pernas, cauda) são geradas e juntadas
  numa pele só por material; perto de cada junta o vértice divide o peso entre os dois ossos (transição suave) — a perna nasce dentro do
  corpo e dobra no ombro/quadril e no joelho sem abrir vão.
- Quadrúpedes: corpo → quadril/ombro → joelho (×4), corpo → pescoço → cabeça (→ tromba no elefante), corpo → cauda. O joelho dobra quando a
  perna avança (velocidade angular do quadril): dianteiro para trás, traseiro (jarrete) para a frente.

## Aves
- Cabeça do pombo "vai e volta" ao andar: estabilização do olhar (a cabeça fica parada no espaço enquanto o corpo avança e depois "salta" à
  frente) — Frost, B. J. (1978), *The optokinetic basis of head-bobbing in the pigeon*, Journal of Experimental Biology 74: 187–195.
- Rotinas implementadas: olhar em volta em movimentos curtos (sacadas de cabeça), alisar as penas, bicar, pulinhos, sacudir/abrir as asas,
  abanar a cauda; no voo: decolagem com batidas fortes, rolagem nas curvas, planeio, pouso com o corpo empinado e as asas freando; asas com
  ombro e punho (a ponta acompanha com atraso e dobra junto ao corpo quando pousada).

## Árvores
- Estrutura hierárquica tronco → galhos → galhinhos e folhagem nas pontas, como nos modelos paramétricos de árvores (Weber, J.; Penn, J.
  (1995), *Creation and rendering of realistic trees*, SIGGRAPH '95). Ossos: tronco em 3 segmentos e cada galho principal com base e meio;
  a folhagem é pesada no osso do galho e balança com ele (vento com rajadas).
- Formas por espécie: cônica em verticilos (pinus), andares horizontais (cedro-do-líbano), tronco duplo retorcido (oliveira), umbela
  (jequitibá, angelim), oval (faia, freixo), florida (ipê) e arredondada; palmeira com tronco em anéis e folhas em leque (um osso por folha).

## Colisão
- Paredes do mesmo andar como segmentos com espessura; os vãos das portas ficam livres. Móveis: retângulo girado (largura × profundidade)
  com a folga do raio do animal; peças baixas (< 10 cm) ou altas do chão (> 45 cm) não contam. Robôs: só paredes (os móveis já são desviados
  pelo A* de 30 cm do app dos robôs).
