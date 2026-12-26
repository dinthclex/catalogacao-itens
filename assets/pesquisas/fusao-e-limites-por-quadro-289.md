# Fusão de duas versões e limites por quadro sem peça sumindo (379ª)

Notas da 379ª rodada: como duas versões paralelas do app viraram uma, o que foi medido depois e o que ficou decidido. As medidas são do navegador de teste (sem placa de vídeo, 2 núcleos): servem para comparar uma com a outra, não para prever o número do seu computador.

## 1. Como a fusão foi feita

| Passo | O que se fez | Por quê |
|---|---|---|
| Achar a base comum | A última versão igual nas duas contas era a v1320 | Sem a base não dá para saber quem mudou o quê |
| Separar os arquivos | 137 só existiam na outra versão, 133 só ela tinha mudado, 89 as duas mudaram | Só os 89 precisam de leitura trecho a trecho |
| Juntar trecho a trecho | Três textos lado a lado: base, a versão daqui e a de lá | Um arquivo central nunca foi trocado inteiro |
| Regra de desempate | Arquitetura, renderizador, interface e correções: a versão daqui. Objetos remodelados e animações: a de lá, adaptados | Pedido da rodada |
| Dois sistemas para a mesma coisa | Água (simulação daqui × jatos de lá), sentar em cadeira, cabos, repouso | Um só manda; o outro acompanha |
| Conferir | Sintaxe, nomes repetidos, catálogo inteiro montado, mapas reais, comparação de imagem entre a versão daqui, a de lá e a junta | Defeito de fusão costuma ser silencioso |

O que mais deu trabalho não foi texto em conflito, e sim **comportamento repetido**: a tecla E oferecia "abrir o hidrante" duas vezes, porque cada versão tinha o seu hidrante. A saída foi dar o comando a um sistema só (a simulação de água) e deixar o outro mexer o volante e tocar o som.

## 2. Limite por quadro: por que as peças sumiam

O limite de triângulos ou de chamadas é um teto: o primeiro que bater encerra o quadro. Numa sala com 216 mesas iguais, sem a célula única:

| | Antes | Depois |
|---|---|---|
| Triângulos das cópias, pedidos | 2.121.336 | 202 a 321 mil |
| Dos quais à vista | 1.283.644 | todos |
| Itens fora do quadro | 443 de 468 | 0 |
| Diferença de imagem para a célula única | 3 a 50 % | 0 a 0,07 % |

Três causas, uma em cima da outra:

1. **Cópias iguais iam inteiras.** A malha de 216 mesas saía completa quando uma só aparecia. Agora se escolhe cópia por cópia: fora da tela não sai; longe, sai com menos triângulos (`js/instancias-379.js`).
2. **A ordem de quem fica.** O corte tirava paredes e pisos junto com enfeites. Parede, piso, porta, janela, telhado e escada passam na frente.
3. **O que ainda não cabe.** Em vez de não aparecer, os mais distantes viram caixas da cor deles, a partir da distância que couber (nunca a menos de 8 m). A opção fica em Configurações 3D › 🚀 Renderização do cenário › Elementos longe da câmera.
4. **O que o corte tira mesmo assim** (perto, ou grande demais para virar caixa pela distância) aparece como caixa enquanto não couber. Uma caixa só para um objeto de 8 m com um duto no alto tapava a cena inteira; por isso, a partir de 3 m, é uma caixa por fatia ao longo do lado mais comprido, com a cor média de cada fatia. Num teste extremo, de 120 chamadas por quadro, as torres sumiam; agora a cena continua reconhecível. Fatiar os 54 objetos grandes do mapa de teste levou 60 ms, divididos em quadros.

Outra causa, de tempo: o limiar do corte subia de uma vez e descia devagar, e as peças levavam até 17 s para voltar depois de um aperto. Agora ele nunca passa do maior valor que existe na cena e desce 20 % por medida.

## 3. Chegar na peça (Buscar e 🧭 Itens do projeto)

| Defeito | Causa | Agora |
|---|---|---|
| A câmera chegava virada para o chão ou de lado | Com poucos quadros por segundo, valia a direção do último quadro desenhado, que podia ser o do meio do voo | Vale a direção da peça |
| Forro e luminária: a câmera caía e ficava olhando para o piso | Ela pousava em cima do forro vizinho | Peça de teto é vista do chão do andar |
| Porta e janela apareciam de quina | A parede não dizia onde é a frente | De frente, do lado que estiver livre |
| Torre, grua e obra grande sumiam na névoa | O recuo passava da distância de renderização | Recuo de até 55 % do alcance, contado da beirada |

## 4. Paredes, encaixes e vãos

- **Peça na mão × parede.** A placa-mãe entrava 38 cm na parede e a cadeira, 1,4 m. A distância até a parede é medida no plano da mira, com a meia largura da peça naquele giro.
- **Fresta entre o lance e o patamar da escada (2,5 cm).** Quem parava em cima dela caía para o andar de baixo, porque o chão era procurado num ponto só. Quando o chão some de repente, valem também quatro pontos a 14 cm, a largura dos pés.
- **Teclado do elevador.** Estava 2,5 cm dentro da parede: não se via nem recebia o clique.
- **Exposição da torre.** 182 itens de parede estavam de 5 a 9 cm soltos. A folga foi medida nos vértices de cada modelo, não na profundidade declarada; 35 itens atrás de pilares andaram ao longo da parede.

## 5. Ligado, mas parado

Um monitor aceso ou um letreiro apagado pedia um quadro novo 60 vezes por segundo, e a cena nunca descansava. Quem não se mexe agora só pede quadro quando muda (0 pedidos em 6 s; antes, 1 por quadro).
