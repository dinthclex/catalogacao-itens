# 263 — [374ª, lote F] Bíblia (desfoque suave, folha presa, fita, leitura rasante, impressão), Texto plano × 3D, contorno da parede com forma

## Bíblia — o que o pedido descreve e como foi feito
- **Desfoque suave.** Antes: o versículo em foco era um retângulo nítido e o resto um borrão único (corte seco na borda). Agora o shader do foco
  usa a distância a um retângulo de cantos arredondados (SDF) com pena de 6 % da página e transição smoothstep², e mistura três níveis:
  nítido, meio (a MESMA textura lida com viés de mipmap — `texture2D(map, uv, bias)`, desfoque grátis da GPU) e borrado; o entorno escurece 20 %.
- **Folha presa ao livro.** A folha que vira gira na dobradiça da lombada (calha), 0,8 mm acima do miolo e nunca abaixo do perfil da pilha
  de folhas daquele lado — a borda de dentro não "voa" mais.
- **Fita marcadora.** Como na encadernação de verdade: a fita é colada na cabeceira da lombada, entre o miolo e a capa, e corre pela calha
  (Friesens: "the ribbon is glued in manually and tucked close to the spine"; Lost Art Press: a fita vai entre o miolo e a capa). No 3D ela
  sai da cabeceira, desce pela calha e cai sobre a página; ao folhear, sai da calha (fica fora do caminho da folha) e, depois de 1,4 s sem
  virar página, volta à página aberta (curva de 16 pontos reamostrada, mistura por fitaA).
- **Leitura de perto e rasante.** Filtro anisotrópico no máximo da placa (`renderer.capabilities.getMaxAnisotropy()`, até 16×): com a página
  quase alinhada com a direção da câmera, o texto perto continua legível sem borrar o resto.
- **Impressão/folhear mais leves.** As páginas seguintes e anteriores (2k+1, 2k+2, 2k−3, 2k−2) são desenhadas em `requestIdleCallback`
  depois de cada virada — a próxima virada não espera desenhar texto.

## Texto (ferramenta Texto) — plano × 3D, medido
Bancada: 40 textos no mapa, Chrome headless (desenho por software — vale para comparar).
| modo | triângulos | fps | abrir o 3D |
|---|---|---|---|
| extrudado (3D com chanfro) | 971 mil | 10 | 5,6 s |
| plano (face recortada) | 44 mil | 20 | 2,9 s |
| textura (retângulo com a letra desenhada, recorte por alphaTest) | 80 | 20 | 3,4 s |
Padrão novo: **textura** (o mais leve; mesmo fps que o plano com 550× menos triângulos — o que mais pesa num PC sem placa de vídeo).

## Contorno da parede com forma
O tracejado da mira usava a caixa da parede. Agora, para paredes, projeta os vértices das malhas da parede (até 6.000) na tela e desenha o
fecho convexo — acompanha a inclinação do topo, frontões e recortes externos.

Fontes:
- https://www.friesens.com/books/specialty-options/specialty-accessories/marker-ribbons/
- https://blog.lostartpress.com/2023/10/26/add-a-book-ribbon-to-hardbound-books
- three.js (lib/three.module.js local): WebGLRenderer.capabilities.getMaxAnisotropy
