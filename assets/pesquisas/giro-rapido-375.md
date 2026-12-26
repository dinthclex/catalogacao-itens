# Giro rápido na tela: por que parece parado e como desenhar o borrão (375ª rodada)

Pedido: na aba 50/60 Hz do estudo da TV de tubo, um botão para aplicar ou não o efeito de giro rápido, no 2D e no 3D, porque o que gira
muito depressa "pode parecer que … está parado, tremendo ou girando em uma velocidade diferente".

## O que acontece
A tela mostra uma sequência de imagens paradas; o cérebro liga cada peça à posição mais próxima no quadro seguinte. Com giro de `d` voltas
por quadro, o que se vê é `d − arredonda(d)` voltas por quadro:

| Voltas por quadro | O que parece |
|---|---|
| perto de 0 | giro certo |
| 0,5 | não dá para saber o sentido |
| 0,9 | gira devagar, para trás |
| 1 (3600 rpm a 60 quadros/s) | parado |
| 1,1 | gira devagar, para a frente |
| oscilando em torno de 1 (quadros de duração desigual) | tremendo |

Peças iguais repetidas (raios de uma roda) fazem o engano aparecer antes: com 4 raios, já em 1/4 de volta por quadro. Sob lâmpada de descarga,
que pisca ao dobro da frequência da rede, o mesmo acontece ao vivo, e é um risco em tornos.

## O que tira o engano
Câmeras e olhos somam a luz durante um tempo de exposição; o resultado é o borrão. Em computação gráfica, a imagem é a integral da cena no
intervalo em que o obturador fica aberto; um jeito direto de calculá-la é desenhar a cena em vários instantes desse intervalo e tirar a média
(buffer de acumulação). Sem borrão, a sequência fica com aspecto estroboscópico.

## Como ficou no app
- Obturador aberto o quadro inteiro: a média vai da posição do quadro anterior até a de agora (`passo = 2π · f · velocidade · tempo do quadro`).
- De 2 a 72 cópias do rotor, conforme o arco percorrido (uma a cada ~4 px na ponta), somadas com peso 1/n.
- Abaixo de ~3° por quadro não há borrão a fazer: o rotor sai nítido.
- 3D: o ímã dá lugar ao volume que ele varre (um tambor) com a mesma média nas duas faces.
- Elétrons e correntes: em vez do ponto numa posição ao acaso, o risco que ele percorreu no quadro; o brilho dos transformadores usa a média.
- Desligado, o app informa o giro real e o aparente (a fórmula de cima, com os quadros por segundo medidos).
- Na aba Por dentro vale a mesma ideia: depressa, o feixe vira o leque que ele varreu no quadro.

## Fontes lidas
- Wikipedia — Wagon-wheel effect: https://en.wikipedia.org/wiki/Wagon-wheel_effect
- Michael Bach — Stroboscopic Artifacts (demonstração com passo de ângulo por quadro): https://michaelbach.de/ot/mot-strob/
- Navarro, Serón e Gutierrez — Motion Blur Rendering: State of the Art (Computer Graphics Forum): https://graphics.unizar.es/papers/Navarro_motionblur.pdf
