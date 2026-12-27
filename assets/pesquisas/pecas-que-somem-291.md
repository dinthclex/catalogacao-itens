# Peças que somem ao longe: níveis de detalhe, imagens recortadas e fusão (379ª)

Notas da 379ª rodada, lotes 4 e 5. As medidas são do navegador de teste (sem placa de vídeo, 2 núcleos, 8 GB): servem para comparar uma com a outra, não para prever o número do seu computador.

## 1. O que foi visto

Três testes diferentes esbarraram no mesmo resultado, a peça que existe no mapa e não aparece na tela:

| Teste | O que se viu | Causa |
|---|---|---|
| Quartel, delegacia e hospital do catálogo | A parede de alvenaria da fachada sumia e aparecia a casca escura de dentro | A parede com janelas é montada em até 28 pedaços com o mesmo número de identificação; o registro da fusão guardava só o último |
| Telas, alambrados, grades e folhagens a 6, 15, 35 e 80 m | A 6 m o alambrado já era só a moldura | A redução da imagem mistura os fios com os vãos, a opacidade média fica abaixo do corte e o desenho inteiro é descartado |
| Mapa de exemplo do arranha-céu, com postes na rua | O poste virava dois riscos soltos a 9 m; a 25 m sobrava a luminária | A simplificação dos níveis de detalhe da malha única abria frestas entre as faces |
| Cidade de exemplo, galpão a 30 m | As três portas de enrolar apareciam em tiras no meio da parede, e as docas pintadas no pátio sumiam | A chapa de 6 cm virava um plano só, que podia ser o de trás, o mesmo da parede |
| Sala com 16 computadores fundidos, depois de refazer a cena | Sobrava um computador | O grupo fundido responde pelo primeiro objeto, e a simplificação por objeto deixava só as maiores caixas do conjunto |

## 2. A medida que faltava

A simplificação garante a distância entre a peça original e a simplificada (1 cm, 2,8 cm, 8 cm e 24 cm; com 300 linhas de tela e a abertura do Ver em 3D, valem a partir de 1,7, 4,6, 13 e 40 m). Ela não garante o contorno: uma casca aberta pode encolher, uma chapa pode perder a face da frente e um tubo pode ficar sem um lado sem que nenhum ponto passe do erro.

O teste novo desenha o contorno de cada peça, sem placa de vídeo, antes e depois de simplificar, e conta quanto dele ficou aberto. Rodou nos 3.278 modelos do catálogo, 4 níveis e 4 direções:

| | v1332 | v1334 |
|---|---|---|
| Modelos com alguma peça que perde mais de 10% do contorno em algum nível | 831 | 94 |
| Peças × níveis nessa situação | 2.097 | 112 |
| Triângulos no nível de 1 cm (soma do catálogo) | 5,61 milhões | 4,33 milhões |
| Nível de 2,8 cm | 3,95 milhões | 2,61 milhões |
| Nível de 8 cm | 2,39 milhões | 1,38 milhão |
| Nível de 24 cm | 1,28 milhão | 0,70 milhão |

O que sobrou são bordas de 2 a 3 cm vistas de lado, na distância em que têm um ponto da tela, e cestas e grades em que ficou uma barra de cada duas ou três.

O contorno não vê tudo: a placa colada na parede continua dentro do contorno da parede. Um segundo teste monta o modelo inteiro, com todas as peças no lugar, e pergunta que peça aparece em cada ponto da tela, antes e depois de simplificar. Nos mesmos modelos, eram 48 mil pontos em que uma peça passava a ser coberta por outra quase no mesmo lugar (61 modelos); ficaram 9 mil (33 modelos), quase todos de peças da mesma cor.

## 3. As causas e o que mudou

1. **O canto que andava.** Depois de juntar faces, cada canto passava a usar o vértice vizinho com a melhor direção de luz. Só que trocar de vértice muda também a posição. Na chapa plana isso não aparece; no tubo, cada face levava os cantos para o meio dela mesma. Agora nasce um canto novo, com a posição de um vértice e a direção de luz do outro. Era a causa de 1.331 dos 2.097 casos.
2. **A casca dobrada.** Cúpula, folha, lona e pele de helicóptero são desenhadas dos dois lados, com dois triângulos em cada lugar. Para o simplificador a beirada delas é uma dobra, não uma borda, e ele encolhia a casca sem achar erro. Agora um lado só é simplificado e o outro é refeito a partir dele.
3. **A conferência do contorno.** O pedaço que perdeu área de frente é desenhado num bitmap pequeno antes e depois. Se abriu mais de 8%, é refeito com um terço do erro; se ainda abrir, fica com o nível anterior.
4. **A peça fina.** O que tinha menos de meio erro de espessura saía inteiro: a cesta da autoclave sumia a 3 m, o guarda-corpo a 28 m. Agora, de cada *k* barras iguais fica uma, *k* vezes mais grossa, com 8 triângulos. É a ideia da simplificação de agregados do cinema: tirar elementos e aumentar os que ficam para a área total continuar a mesma. Um risco colado numa chapa alarga, mas não ganha grossura. A barra solta (trilho e degrau de escada, barra chata) fica com quase um ponto de largura: com menos que isso, a placa pinta uns pontos e outros não, e ela sai tracejada.
5. **O nível de longe com mais triângulos.** Quando uma peça pequena saía, as outras voltavam a ser o original inteiro: a cadeira de escritório tinha 212 triângulos a 3 m e 3.052 a 12 m. Agora cada nível parte do anterior.
6. **As cores separadas.** Num modelo pintado por vértice (zebra, mosaico), cada cor era simplificada sozinha e virava um punhado de tiras que saíam. Se o conjunto abre, o nível é refeito com as cores juntas.
7. **A largura mínima em qualquer distância.** Um nível vale de uma distância até quase três vezes ela: a barra saía com um ponto no começo da faixa e um terço de ponto no fim. Agora cada canto da barra leva o raio que já tem e quanto ainda pode crescer (até metade do vão para a vizinha), e o sombreador o empurra para fora até a barra ter um ponto de largura.
8. **A chapa presa numa parede.** Porta de enrolar, placa, quadro e tapete são caixas de poucos centímetros encostadas em outra peça. As duas faces grandes ficam agora cada uma no seu plano, com os mesmos 4 triângulos; só a beirada sai, quando é menor que meio ponto da tela.
9. **Duas cascas quase coladas.** No monitor curvo, a moldura ficava 0,6 mm atrás da tela; na lixeira de pedal, o saco a 5 mm do corpo. Com menos dobras em cada uma, a de trás furava a da frente. O modelo mudou: a moldura virou quatro barras em volta da tela, e o saco pende 2 cm para dentro.
10. **O objeto inteiro que saía.** Poltrona, monitor e cadeira de plástico desapareciam a 40 m com 15 a 60 pontos de tela cada um. No fim, cada nível é conferido inteiro: se o que sobrou cobre menos de 60% do objeto, ele é refeito com poucos triângulos ou vira uma caixa.
11. **Os objetos fundidos.** O grupo de objetos fundidos não entra mais na simplificação por objeto.

A conta de quantas barras tirar usa um fato antigo da geometria: a área à vista de um corpo convexo, na média de todas as direções, é um quarto da superfície dele. Serve igual para barra, bloco e folha.

## 4. Imagem recortada (tela, grade, folha)

- De 3.278 modelos, 149 têm imagem com recorte. Na malha única, 58 sumiam ao longe e 24 viravam uma chapa cheia.
- Folha e letra: em cada nível reduzido, a opacidade é acertada para a fração cheia continuar a mesma da imagem original (é o que Castaño propõe para a cobertura do corte).
- Tela e grade (desenho miúdo e igual em toda parte): o nível reduzido vira uma trama de pontos 4 × 4, com a mesma média de cheio e vazio. É parente do corte que muda de ponto para ponto (Wyman e McGuire).
- A cor é pesada pela opacidade, para o vão transparente não escurecer nem clarear a borda.

## 5. Fachada em 28 pedaços

O registro da fusão guardava uma peça por identificação. Refazer a fusão devolvia à cena só o último pedaço; os outros ficavam escondidos (187 na fachada do quartel). Agora o registro guarda todos, e a malha fundida tem os 189 pedaços da parede.

## 6. Quanto custa

O preparo dos níveis, com as conferências, leva em média 10 ms por peça, em segundo plano, e não pesa no quadro: a tabela fica guardada no navegador, e a segunda abertura do mapa não simplifica nada. Ela mudou de formato, então na primeira abertura de cada mapa é refeita uma vez.

Os quadros por segundo estão na [nota 292](menos-trabalho-por-quadro-292.md).

## 7. O que não mudou

A textura de uma peça muito simplificada pode esticar um pouco (225 dos modelos com textura, na maioria só de 28 m em diante). A 8 m, lado a lado, a diferença ficou na talha da moldura dos quadros.

## Fontes lidas

- Cook, Halstead, Planck e Ryu, *Stochastic Simplification of Aggregate Detail* (Pixar, 2007): https://graphics.pixar.com/library/StochasticSimplification/
- Opções do simplificador meshoptimizer (Permissive, Prune, LockBorder): https://docs.rs/crate/meshopt/0.6.2/source/src/simplify.rs
- Ignacio Castaño, *Computing Alpha Mipmaps*: https://www.ludicon.com/castano/blog/articles/computing-alpha-mipmaps/
- Wyman e McGuire, *Hashed Alpha Testing*: https://research.nvidia.com/publication/hashed-alpha-testing
- lisyarus, *Exploring ways to mipmap alpha-tested textures*: https://lisyarus.github.io/
