# 283. Fauna refeita: corpos com pele única, passo que não escorrega e vida própria

Pedido (377ª rodada, verbatim): "Sobre a fauna, exceto os gatos e os cachorros, refaça todos os modelos. […] remova os modelos: Cachorro — adulto; Cachorro — filhote; Gato — adulto e Gato — filhote. Os gatos e cachorros que foram feitos na última rodada é que devem permanecer."

## O que se procurou e o que virou regra no app

| Assunto | Referência | No app |
| --- | --- | --- |
| Troca de andadura | Número de Froude (Fr = v²/g·h, h = altura do quadril). Cães preferem o passo devagar e o trote entre cerca de 0,5 e 3 [1] | Passo até 0,42; trote até 1,9; acima, galope. Elefante e hipopótamo não galopam; girafa e lhama andam com as patas do mesmo lado quase juntas |
| Comprimento do passo | Cresce com a velocidade em relação à altura do quadril (semelhança dinâmica) | λ = 2,4 · h · Fr^0,34; a pata no chão recua exatamente o que o corpo avança |
| Sono do cavalo | Cerca de 5 h por dia, quase todo em pé (tendões e ligamentos travam as pernas); pelo menos 25 min de sono REM, só deitado [2] | Cochilar em pé é comum; deitar de peito é raro; deitar de lado, mais raro ainda e só o adulto |
| Girafa no chão | O pescoço é mais curto que as pernas: abre as dianteiras para o focinho chegar | O app calcula o ângulo do pescoço e das pernas até a boca tocar o chão |

Os limites 0,42 e 1,9 e o expoente 0,34 são ajustes do app dentro da faixa conhecida; não foram copiados de uma tabela.

## Como o corpo é feito

- `js/core/escultor-377.js` soma volumes (cones e elipsoides ligados a ossos) num campo de distância e tira dele UMA pele, sem emenda. Células menores na cabeça e nas patas.
- Cada espécie tem esqueleto em metros. Filhote não é o adulto encolhido: cabeça maior, focinho curto, pernas compridas, sem juba nem presas.
- Listras, manchas e penas são pintadas na pele em repouso, na posição certa do corpo.
- Malha de longe: cerca de 1/3 das faces, com os mesmos ossos. Osso que só existe perto (cada pena) é ligado ao equivalente pelo nome.

## Conferências (sem placa de vídeo, no navegador de teste)

- Escorregamento da pata no chão: 1 % a 6 % da velocidade no passo e no galope da maioria; 13 % a 17 % no trote; até 24 % em rato e hamster.
- Deitar, dormir, sentar e rolar: nenhum osso fica abaixo do chão. O corpo é acertado uma vez por espécie e pose, medindo os pontos mais salientes de cada osso; juba, barriga e cauda se achatam no chão.
- 40 bichos ao mesmo tempo: cerca de 1,1 ms de cálculo por quadro.

## Defeitos achados no caminho

1. **Bicho que sumia.** O corte por setores do 3D guardava os bichos no setor onde foram colocados. Ao andar para longe, sumiam quando aquele setor saía da tela. Agora são tratados como os veículos, pela posição atual.
2. **Medida do modelo padrão.** Em mapas sem medida gravada, todo animal recebia a do cavalo (hamster com 2,6 m). Agora cada um recebe a sua.
3. **Aves de longe tortas.** A malha simples tinha menos ossos de pena e os números não batiam.

## Fontes

1. [Artigo sobre locomoção de quadrúpedes, PMC10360120](https://pmc.ncbi.nlm.nih.gov/articles/PMC10360120)
2. [Live Science: por que os cavalos dormem em pé](https://www.livescience.com/animals/land-mammals/why-do-horses-sleep-standing-up)
