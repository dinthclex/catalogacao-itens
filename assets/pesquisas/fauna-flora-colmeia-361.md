# 209 — [361ª, lote G] Fauna e flora: animais (filhote e adulto) com vida própria, aves, insetos, aranhas e teias, flores, colmeia com o mundo por dentro, formigueiro com túneis, robôs abelha e formiga assumíveis

## Pedido (verbatim, trechos)
"as aves [...] Devem voar, ir próximo de janelas, árvores, ter rotina própria simples. Pombo, águia, rolinha, garça, ganso, coruja, morcego";
"os insetos [...] Devem ter sistemática de rotina própria"; "As abelhas devem ter sua colmeia, junto com a abelha rainha. Deve ter um mundo à
parte dentro da colmeia [...] o 'observar abelhas' deverá ser como um pensamento tido ou com um microrobô abelha espião [...] deve-se poder
assumi-lo"; "a formiga [...] montanha de terra [...] corredores, túneis [...] robô formiga espião [...] ver através de seus olhos";
"aranhas com teias [...] objeto teia [...] formatos de teia e os pontos onde vai se fixar"; "Avestruz, leão, lhama, búfalo, cavalo, zebra,
girafa, ovelha, cabrito, hipopótamo, tigre, jamanta, rato, ramister, cachorro, gato, cobra, escorpião, flores [...] Pesquise sobre
repositórios e como foi implementado com bom aspecto visual dos modelos e com polígonos o suficiente apenas [...] versão filhote e adulto
[...] andar, correr, brincar com borboletas. Tendo vários filhotes, devem brincar entre eles. Entre os adultos, também."

## Fontes consultadas
- Quaternius — pacotes "LowPoly Animated Animals" (CC0): https://quaternius.itch.io/lowpoly-animated-animals · OpenGameArt (farm animals,
  CC0): https://opengameart.org/content/lowpoly-animated-farm-animal-pack — referência de como bichos "low poly" ficam reconhecíveis com poucos
  polígonos: silhueta e proporções corretas, poucas cores chapadas, um ou dois traços marcantes por espécie (juba, listras, pescoço, chifres).
- C. Reynolds, "Flocks, herds and schools" (1987) e "Steering Behaviors For Autonomous Characters" (1999): https://www.cs.princeton.edu/courses/archive/spr01/cs598b/papers/reynolds87.pdf
  — comportamentos de direção (vagar, buscar, fugir) usados na vida própria dos animais e no pega-pega dos filhotes.
- T. C. Hales, "The Honeycomb Conjecture" (1999/2001): https://arxiv.org/abs/math/9906042 — base do texto sobre os favos hexagonais.

## Decisões
- **Sem arquivos de modelo externos** (o app é offline e os pacotes prontos pesariam muito): os modelos são montados por código, seguindo a
  ideia dos pacotes low poly (silhueta + proporção + traço da espécie), ~1–4 mil triângulos por animal; listras/manchas são texturas pequenas
  desenhadas em canvas. Bichos iguais dividem a geometria (protótipos do ObjDet).
- **Filhote**: cabeça ~35 % maior em proporção; herbívoros (potro, filhote de girafa…) com pernas proporcionalmente longas; escala de 20 % a
  55 % do adulto conforme a espécie. Aves filhotes ficam no chão (ganso e galinha amarelinhos); insetos filhotes = lagarta, ninfa ou larva.
- **Vida própria**: estado por animal (parado/pastando, andando, correndo, brincando, borboleta) com troca aleatória ponderada pela espécie e
  idade; filhotes da mesma espécie perto brincam de pega-pega (quem pega vira fugitivo); "brincar com borboletas" cria uma borboleta só no
  3D em volta do animal. Só anima a ≤ 60 m da câmera e mexe pernas/cauda a ≤ 25 m.
- **Aves**: os poleiros são lidos do mapa — peitoril de cada janela (pelo lado de fora ou de dentro) e copa das árvores (qualquer objeto com
  "arvore" no tipo) a ≤ 40 m; voo em arco entre poleiros; coruja e morcego ativos à noite (hora do relógio do app).
- **Mundo da colmeia e visão dos robôs**: a mesma chamada de desenho do 3D é desviada — para o cenário da colmeia (cena própria e pequena) ou
  para a câmera do robô — sem abrir um segundo contexto WebGL (importante com placa de vídeo integrada).
- **Formigueiro**: túneis e câmaras são geometria de verdade abaixo do nível do chão; o robô formiga segue os túneis como trilhos.
- **Fora do assado automático**: motor, redução, eixo, hélice, centrífuga, autoclave, prendedor (lote F) e todos os seres vivos, colmeia e
  formigueiro (eles se mexem; assados ficariam congelados).

## Limitações
- Sem colisão: animais e robôs atravessam paredes e móveis (o habitat é um círculo em volta de onde o bicho foi posto).
- Modelos estilizados (não são fotorrealistas) e sem esqueleto/skinning: as pernas giram nos quadris como peças.
- O mundo da colmeia é uma maquete didática (um par de favos), não uma simulação da colônia inteira.
