# Pesquisa da 287ª rodada (25/10/2026)

## 1. Bandeja lateral: rolagem sem barra, com degradê no lado que ainda tem itens
- O padrão "scroll shadows": em vez de uma barra de rolagem, a borda em que ainda há conteúdo escondido ganha um degradê translúcido,
  que some quando se chega à ponta. Pode ser feito só com CSS (gradientes com `background-attachment: local`/`scroll`, ou animações
  ligadas à rolagem) ou com dois elementos sobrepostos cuja opacidade segue `scrollTop`, `clientHeight` e `scrollHeight`.
- No app: a barra some (`scrollbar-width: none` e `::-webkit-scrollbar { display: none }`), e dois degradês esbranquiçados (em cima e embaixo)
  acendem conforme `scrollTop > 0` e `scrollTop + clientHeight < scrollHeight`. A cada redimensionamento (janela, `ResizeObserver` do
  mapa, giro do celular), a bandeja é recentrada na parte VISÍVEL do mapa e a altura máxima fica 24 px menor que ela, para as duas pontas
  ficarem à vista.

## 2. Corrimão "transparente": ordem dos vértices (winding)
- No three.js (como no WebGL), a face da FRENTE é a que tem os vértices em ordem **anti-horária** vista de fora; com `side: FrontSide`
  (o padrão), a de trás é descartada. As normais servem à luz, não decidem o lado: um tubo montado com a ordem invertida mostra a parte
  de DENTRO (parece transparente, vê-se o outro lado do tubo) e a sombra é calculada do lado errado — por isso ela parecia "andar" com a
  câmera.
- Correção no `tuboDobradoGeo` (corrimão da rampa e todos os tubos dobrados): triângulos (a, a+1, b) e (b, a+1, b+1) em vez de
  (a, b, a+1) e (b, b+1, a+1). As tampas já estavam certas.

## 3. Pilar que sumia e pilar redondo com corte inclinado
- O pilar com "Topo encosta na estrutura" era descartado inteiro quando qualquer ponto do seu topo ficava a menos de 5 cm do chão (a laje
  da rampa encosta no chão no começo). Agora o perfil do topo é RECORTADO na altura mínima (com o ponto de cruzamento interpolado): fica
  a parte do pilar em que há vão.
- Pilar redondo: o anel de cima do cilindro é deslocado vértice a vértice até o fundo da laje/viga naquele ponto (corte inclinado que segue
  a rampa), com as normais recalculadas.

## 4. Roda subindo um degrau (meio-fio, piso elevado)
- Uma roda de raio r encosta na quina de um degrau antes de o centro chegar a ela: a altura do centro sobre um piso de altura h(s), a uma
  distância horizontal s do ponto de contato, é `h(s) − (r − √(r² − s²))`; o máximo sobre −r…r dá a altura de apoio da roda — ela sobe em
  rampa (arco), não em salto. Rodas maiores vencem degraus maiores (limite prático ≈ 0,9 r sem tração especial).
- No app: o carro dirigido lê 5 pontos por roda (±0,7 r); a sobra de cada roda sobe/desce só aquela roda (curso proporcional ao pneu), o
  plano das quatro inclina o carro e as molas amortecidas da carroceria levam o tranco.
- Câmera: só volta para trás do veículo sozinha acima de 20 km/h e com o mouse parado há 2,5 s.

## 5. Parede: 2D × 3D vértice a vértice
- Causa do "salto" e das pontas mais compridas no 3D: o 3D fechava cantos sozinho (pontas soltas a até 0,5 m de outra parede eram
  esticadas até a interseção das linhas). Agora o padrão é 0 (desligado; opção "Unir pontas próximas no 3D") e as pontas ligadas seguem a
  opção de junção das Configurações 2D, com a mesma tolerância nos dois lados. "Completar a caixa nas pontas soltas" é opcional por parede.

## 6. Grupos no 3D com muitos membros
- `THREE.Group` não reduz chamadas de desenho; o destaque de um grupo grande fica barato desenhando as caixas de TODOS os membros numa
  única `LineSegments` (uma chamada), montada pelos dados (posição, medidas, giro, andar) e refeita só quando a assinatura do grupo muda.
  Acima de 4000 membros: as 4000 primeiras caixas + a caixa do grupo inteiro.

## 7. Editor de texturas: arquivo, pasta e onde fica salvo
- Salvar = IndexedDB, que é **por origem e por navegador** (cada navegador e cada aparelho têm o seu banco; os dados podem ser apagados se o
  navegador precisar de espaço, salvo armazenamento persistente). Por isso: exportar/importar **arquivo .json**.
- Em `file:///` não há como ler uma pasta por `fetch`; baixar funciona com `Blob` + `URL.createObjectURL` + `<a download>`, e ler com
  `<input type="file">` + `File.text()`. Servido por http(s), o editor lê `assets/texturas/indice.json` e os arquivos listados.
- Sistema de placas (como o Granilite): sequência de letras com comprimento opcional, colunas, juntas, meia junta, bordas alinhadas e
  "contar da borda"; aplicação repetida (ladrilho) ou na medida do objeto (projeção de cima, nas coordenadas do objeto).

## Fontes
- CSS-Tricks — Scroll Shadows: https://css-tricks.com/books/greatest-css-tricks/scroll-shadows/embed/
- Scroll-driven animations — scroll shadows: https://scroll-driven-animations.style/demos/scroll-shadows/css
- 30 seconds of code — Overflow scroll gradient: https://www.30secondsofcode.org/css/s/overflow-scroll-gradient/
- three.js forum — Indexed BufferGeometry front/back side (normals or order of indices?): https://discourse.threejs.org/t/indexed-buffergeometry-front-and-back-side-assignment-normals-or-order-of-indices/36380
- three.js forum — Which side of a custom face gets rendered: https://discourse.threejs.org/t/controlling-which-side-of-a-custom-face-geometry-gets-rendered-normals/63784
- three.js forum — How to invert BufferGeometry: https://discourse.threejs.org/t/how-to-invert-buffergeometry-and-lets-add-it-to-buffergeometryutils/37171
- Penn State — Step Climbing by a Tracked Vehicle: https://www.me.psu.edu/sommer/workarea/Step_Climbing.doc
- MDPI Applied Mechanics — Transformable Wheel with Pivoting-Head Mechanism (subida de degraus × raio da roda): https://www.mdpi.com/2673-3161/4/1/5/htm
- MDN — Storage quotas and eviction criteria: https://developer.mozilla.org/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria
- MDN — IndexedDB API: https://developer.mozilla.org/docs/IndexedDB
- Ben Nadel — Downloading text using Blobs, URL.createObjectURL() and the anchor download attribute: https://www.bennadel.com/blog/3472-downloading-text-using-blobs-url-createobjecturl-and-the-anchor-download-attribute-in-javascript.htm
- three.js — Group: https://threejs.org/docs/pages/Group.html
