# 227 — Sirenes mecânicas, rádios por dentro, dirigíveis e ambulância (363ª rodada, lote G)

Pesquisa feita em 13/12/2026 para o lote G da 363ª rodada (páginas lidas; resumo em português).

## Sirene mecânica (sirene de ambulância antiga e sirene escolar)
- **Wikipedia, "Siren (alarm)"** (https://en.wikipedia.org/wiki/Wang-wang): na sirene mecânica um **rotor com janelas gira dentro de um estator**; o ar pressurizado passa pelas janelas e o rotor abre e fecha o fluxo alternadamente, gerando pulsos de pressão (som). A altura depende da **velocidade do rotor e do número de janelas** (f ≈ janelas × rotações por segundo). O "uivo" vem do rotor acelerando e desacelerando; as de veículo puxam 50–200 A em 12 V na partida e têm freio por solenoide. Uma **corneta** (de preferência exponencial) adapta a alta pressão na saída ao ar livre e aumenta a potência.

## Rádio por dentro (mostrador com cordel)
- **RF Cafe, "Radio Dial Mechanism", Radio-Electronics, nov/1953** (https://www.rfcafe.com/references/radio-electronics/radio-dial-mechanism-radio-electronics-november-1953.htm): o cordel do mostrador é um fio que não estica, enrolado no eixo do botão de sintonia e no **tambor do capacitor variável**, às vezes passando por **polias**; uma **mola** mantém o fio tenso; o **ponteiro** corre preso ao cordel.

## Dirigíveis
- **HowStuffWorks, "How Blimps Work"** (https://science.howstuffworks.com/transport/flight/modern/blimp1.htm): envelope de hélio; balonetes de ar na frente e atrás; **cortinas catenárias** costuradas dentro do envelope, onde os **cabos de suspensão da gôndola** se prendem; dois motores com hélice ao lado da gôndola; **leme e profundores** na cauda, comandados da gôndola.

## Decisões de modelagem
- **Sirene**: onda de pulso (ciclo de 0,4) em vez de seno, um 2º anel de janelas a 1,2×, vibrato leve, ruído de ar filtrado e um pico de corneta em 1,1 kHz; aceleração exponencial (τ = 1 s) e desaceleração mais lenta (τ = 1,6 s), como um rotor real em inércia. O rotor visível (cubo + 8 pás) gira com a mesma inércia.
- **Rádios**: carcaça transparente opcional ("ver por dentro"); placa com trilhas, antena de ferrite, chassi valvulado com 5 válvulas (filamento acende ligado), transformadores, capacitor variável com tambor, polia e cordel até o ponteiro, alto-falante (cone, aranha, ímã). O rádio-relógio usa sintonia PLL e por isso não tem cordel.
- **Dirigíveis**: cabos terminam no tecido do envelope (como nas catenárias); cesto/gôndola sob o envelope; leme articulado atrás da hélice e cabos de comando passando por cima do disco da hélice; o zepelim tem gôndolas de motor afastadas do casco com braços.
- **Ambulância**: compartimento traseiro com paredes revestidas, divisória com janela, banco do socorrista, trilho no piso e luz de teto; semieixos com coifas e diferencial na tração; giroflex com luzes reais alternadas.
- **Cortinas**: tecido como massa-mola por vértice (sem salto entre quadros), estampas desenhadas em canvas.
