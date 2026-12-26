# 271 — Repoligonador: diminuir polígonos sem perder a cara do objeto (375ª rodada)

## O que foi lido e o que ficou no app
| Recomendação do meshoptimizer | No app |
|---|---|
| Soldar os vértices antes de simplificar; costuras de normal e de UV travam a redução | solda por posição (e por cor e material); com textura, também por UV e normal |
| O erro pode ser relativo ou absoluto (na unidade do modelo) | um erro só, em metros, para o objeto inteiro: o parafuso some antes do tampo |
| Simplificar levando em conta atributos (normal, UV, cor), com pesos | textura: normal e UV contam; pele pintada nos vértices (manchas): a cor conta |
| "Prune" tira as pecinhas soltas menores do que o erro | usado, com travas (abaixo) |
| "Permissive" deixa atravessar costuras, protegendo as que importam | usado só nas malhas com textura; a costura de UV fica protegida |

A ideia de base é a das quádricas de erro (Garland e Heckbert): cada junção de vértices escolhida é a que menos afasta a superfície da original.

## O que a biblioteca sozinha estragava, achado testando 1.040 modelos do catálogo
1. **Chapa fina.** A lateral do gabinete tem 0,8 mm. Com erro maior do que isso, frente e verso se juntam e a chapa de 40 cm some. Agora a peça que perde a superfície volta ao degrau anterior ou vira uma caixa do tamanho dela.
2. **Folha com frente e verso desenhados (pneu do carro).** Os triângulos gêmeos se anulavam e abriam buracos. Agora só a frente é simplificada e o verso é refeito igual.
3. **Ponta que some (faca).** A lâmina é mais fina do que o erro e o cabo não: a área quase não mudava. Agora o comprimento também é conferido.
4. **Muitas peças pequenas que juntas são o objeto (espelhos de uma usina solar).** Cada uma é menor do que o erro. Agora a redução para quando o objeto deixa de ocupar o lugar dele.
5. **Peça que vira caixa (nível "Blocos principais").** Medir só os cantos deixava a lateral do carro tampar as rodas. Agora as arestas também contam: a caixa só entra quando não inventa nada maior do que o erro.
6. **Peça que se mexe** (porta, gaveta, maçaneta, botão) nunca some.

## Os níveis
- A quantidade segue 0,6^(10 × nível): 15 % deixa perto de metade dos triângulos, 35 % perto de um sexto, 60 % perto de um vinte avos.
- Até "Silhueta" (60 %), o erro não passa de 3 % do tamanho do objeto, mesmo que a quantidade pedida não seja alcançada: a forma vale mais.
- "Caixa" (100 %): 6 faces com a imagem do objeto. A tecla E continua achando a porta no lugar dela; aberto, o objeto aparece em "Blocos principais" até fechar.
- Limite: um objeto feito só de caixas (cobogó, estante, piso em grade) não tem o que reduzir antes de virar uma caixa única.

## Medidas (navegador de teste, por software)
| Objeto | Original | 15 % | 35 % | 60 % | 80 % | 100 % |
|---|---|---|---|---|---|---|
| Carro | 31.626 | 13.708 | 4.830 | 1.914 | 1.700 | 12 |
| Gabinete | 4.440 | 1.946 | 712 | 440 | 248 | 12 |
| Geladeira | 3.420 | | 562 | | 442 | 12 |
| Cadeira | 6.996 | 3.046 | 1.122 | 384 | 228 | 12 |

## Fontes lidas
- raw.githubusercontent.com/zeux/meshoptimizer/master/README.md (seção Simplification)
- cs.cmu.edu/~garland/quadrics (página do QSlim; só o resumo do método)
