# O que parava o app e o Ver em 3D: causas, medidas e como cada defeito foi provocado (380ª)

Notas da 380ª rodada, lote 1 (v1335). As medidas são do navegador de teste, sem placa de vídeo. Servem para comparar uma versão com a outra, não para prever o número do seu computador.

## 1. Da Galeria para outro mapa: mais de um minuto parado

O arquivo de passos mostrou a página sem responder por 87 segundos ao trocar de mapa com a Galeria aberta.

- **Causa.** Ao sair do mapa 2D, o app guarda a posição de rolagem da tela para devolvê-la na volta. Ele perguntava a rolagem de *todos* os elementos da página. A Galeria tem 3.340 cartões com `content-visibility: auto`, que o navegador só monta quando aparecem. Perguntar a rolagem de um cartão obriga o navegador a montá-lo ali, na hora. O guia do web.dev avisa disso: a economia só existe se ninguém chamar uma função que force a montagem [1].
- **Correção.** Só entra na conta o elemento que pode rolar de verdade, e o que está dentro de um cartão ainda não montado fica de fora.
- **Medida.** Trocar de mapa com a Galeria aberta: 18.839 ms na v1334 e 403 ms agora.
- **O aviso "A transação passou de 60 s"** era consequência. O prazo de 60 segundos corria no relógio, inclusive com a página parada. Agora ele soma só o tempo em que a página responde.

## 2. O arquivo de passos perdia justamente o fim

A gravação esperava uma pausa de 0,4 segundo sem passos novos. Num mapa movimentado há um passo a cada 0,19 segundo, em média: a pausa não chegava, e o navegador matava a página com tudo na memória.

- Agora a gravação acontece a cada intervalo fixo, com ou sem pausa.
- Cada passo vai também para uma **caixa-preta** (`js/caixa-preta-380.js`), que funciona numa tarefa separada da página e continua gravando com a página parada. No teste em que a página é morta no meio de um travamento, os 17 passos estavam lá na abertura seguinte, com o nome da tarefa que travou.

## 3. "Sair da câmera" e o cenário congelado

O 3D é um laço: cada quadro pede o quadro seguinte na última linha. Se qualquer coisa der erro antes dela, ninguém pede o próximo, e a tela fica parada sem aviso.

- **Causa do caso relatado.** Com a foto da câmera em "Trás" e opacidade abaixo de 100 %, a cópia do quadro chamava três funções de desenho que um contexto simplificado do app não tinha (`beginPath`, `rect` e `clip`).
- **Correção do caso.** O contexto simplificado responde a todas as funções, e a foto em "Trás" não precisa mais dessa cópia (item 5).
- **Correção do tipo de defeito.** O quadro que falha é anotado, com o nome do erro, e o laço segue.

## 4. Defeitos provocados de propósito

Para saber se o 3D volta sozinho, cada linha foi provocada com o Ver em 3D aberto. "Voltou" quer dizer que a imagem obedece de novo à câmera, conferido por fotografia.

| Defeito provocado | O que o app faz | Voltou em |
|---|---|---|
| Peça que dá erro ao ser desenhada | procura qual é, dividindo a cena ao meio até sobrar uma (cerca de 20 desenhos de 16 × 16 pontos), esconde só ela e diz o nome | 2,6 a 3,2 s |
| Duas peças com erro ao mesmo tempo | esconde as duas | 2,6 s |
| Peça com a geometria vazia | esconde a peça | 2,6 s |
| Passo de atualização com erro (três lugares diferentes) | o passo fica de fora por 5, 10, 20... até 120 s e o resto do quadro acontece | 2,6 s |
| Laço do 3D morto | religa | 4,6 s |
| Desenho rápido que falha uma vez | usa o caminho lento e volta ao rápido em 4 s. Antes, a imagem velha ficava por cima da nova e o 3D parecia congelado | 2,8 s |
| Câmera com posição que não é um número | volta ao último lugar bom. Antes, a posição inválida passava da câmera para a origem do mapa, voltava para a câmera e o cenário nunca mais aparecia | 2,5 s |
| Altura infinita | a mesma coisa | 2,6 s |
| Marca do compilador esquecida | solta sozinha depois de 3 s | 4,8 s |
| Fundo da Apresentação esquecido | solta sozinho | 3,5 s |
| Placa de vídeo descarta o 3D e devolve | espera a devolução e refaz a cena | 5,1 s |
| Placa de vídeo descarta o 3D e não devolve | monta um desenhista novo e reabre no mesmo ponto | 8,9 s |
| Teclas presas | o botão solta | na hora |

A especificação não garante a devolução do 3D descartado. O guia do Khronos [2] diz que o navegador devolve "quando pode", e só se a página pedir para continuar com ele. Por isso existe a segunda saída, depois de 6 segundos. Um detalhe: com o contexto perdido, o navegador não entrega mais a extensão que serve para pedi-lo de volta. Ela tem de ser guardada antes.

## 5. Foto da câmera em "Trás"

A foto é uma imagem da página, e o 3D é outra. Em "Trás", a foto fica por baixo, e o 3D precisa de um furo no lugar exato dela, menos onde há objetos na frente.

- **Como era.** O furo era pintado de magenta, e depois cada quadro era lido de volta da placa de vídeo e varrido ponto a ponto para trocar o magenta por transparente. O furo era o retângulo *em volta* da foto, sempre centrado: foto girada ficava com os cantos pretos, e foto deslocada saía cortada. Com a resolução "Caber", a foto sumia, porque o fundo preto das barras ficava na frente dela.
- **Como é.** Uma chapa no fundo da cena, com o contorno exato da foto (girada, deslocada e recortada no quadro), multiplica o que já foi pintado pelo que falta da opacidade. Não há cor-marcadora nem leitura de volta.
- **Medida.** Vista de 1600 × 623 pontos, sem placa de vídeo, foto a 100 %: de 10,5 para 12,0 quadros por segundo em "Trás" (em "Frente", 16 nas duas versões). Com 60 % de opacidade, a v1334 parava de desenhar (era o congelamento do item 3); agora são 12,0. Com a vista em 500 × 300, 60 nas duas.
- **Conferência.** 120 pares "Frente" e "Trás" (três ajustes, cinco transformações, duas opacidades, quatro formas de resolução) e mais oito casos com zoom, arraste, giro, câmera alta e personagem andando. As duas imagens só diferem num anel de 1 a 3 pontos na borda da foto, deixado de propósito para nunca aparecer um fio preto.
- **Limites.** As nuvens passam na frente da foto. Uma foto PNG com partes transparentes mostra o fundo escuro nessas partes.

## 6. A câmera que saltava depois do Esc

Com o mouse preso, `clientX` e `clientY` ficam parados e só o movimento relativo é informado; ao soltar, o cursor volta para onde estava quando foi preso [3]. O Esc é o gesto recomendado para soltar, e quem o trata é o navegador: a página não recebe a tecla.

- A volta do cursor chega à página como um movimento de mouse, *antes* do aviso de que o mouse foi solto. O app girava a câmera com ele.
- Para compensar, uma rodada antiga desfazia o último instante de movimento na hora de soltar, e com isso a vista voltava para trás.
- Os três primeiros movimentos grandes depois de prender o mouse eram descartados, sem necessidade.

Agora o movimento de volta é reconhecido e deixado de fora, e nada é desfeito. Num Chrome com janela e mouse de verdade: a v1334 acertava 1 de 7 casos; a atual, 7 de 7.

## 7. Gancho e Estação das águas

- **Gancho, quatro causas.** Peças fundidas do cenário não contavam para a mira; com o cursor livre, o primeiro clique só prendia o mouse, e o segundo mirava no meio da tela; um número escondia a função que calcula o raio do corpo; e as barras pretas do "Caber" deslocavam a mira. No mapa de trabalho, de 9 para 16 acertos em 16.
- **Estação das águas.** Tampão no fim de seis canos, dois registros em série e duas torneiras com mangueira de gatilho. Foram testados 47 registros: os da limpeza soltam 0,87 L/s no cano de 32 mm e 2,19 L/s no de 50 mm, e todo registro aberto sem água mostra o motivo.

## 8. Como conferir no seu computador

1. ⚡ Desempenho › 🔓 Destravar o 3D mostra o estado ao vivo e o que estiver segurando o cenário.
2. Abra Configurações 3D (sem placa de vídeo, o cenário espera atrás dela) e aperte Ctrl+Shift+L: a janela fecha e o cenário volta.
3. Ver através desta câmera › "+" › Propriedades: cada botão diz se está ligado.
4. Um erro no 3D aparece no arquivo de passos com o tipo `destravar-3d-380`.

## Fontes lidas

1. web.dev, "content-visibility: the new CSS property that boosts your rendering performance", <https://web.dev/articles/content-visibility>.
2. Khronos, "Handling Context Lost", <https://wikis.khronos.org/webgl/HandlingContextLost>.
3. W3C, "Pointer Lock 2.0", <https://www.w3.org/TR/pointerlock-2/>.
