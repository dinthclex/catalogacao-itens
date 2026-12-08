# Gargalos do 2D e do 3D, busca geral, esgoto em todos os andares e a placa-mãe detalhada — [340ª]

Notas da 340ª rodada (11/11/2026). Medidas reais, em metros; marcas fictícias. Os tempos foram medidos no navegador de teste (sem placa de vídeo), com o IF-mapa enviado: 3.307 objetos, 590 paredes, 210 camadas, 1.334 medidas.

## 1. Gargalos achados com o IF-mapa

**Planta baixa (ms por redesenho completo):**

| vista | antes | depois |
| --- | --- | --- |
| mapa inteiro na tela | 172 | ~21 |
| zoom 100 % | 11,5 | 6,1 |
| zoom 400 % | 9,7 | 4,9 |

O que pesava:

- **Paredes por camada.** Cada camada de paredes era desenhada num buffer do tamanho da tela e copiada para a tela — 34 cópias de tela inteira por quadro. Agora a camada opaca vai direto para a tela; a translúcida com paredes iguais vira um caminho só, traçado uma vez com a opacidade da camada; e o buffer, quando ainda é preciso, cobre só a área das paredes.
- **Camada de cada elemento.** `layers.find(...)` com 210 camadas era chamado dezenas de milhares de vezes por quadro. Virou um índice por id, conferido a cada consulta.
- **Textos 3D.** O contorno de cada letra era refeito a cada quadro. Agora fica guardado (Path2D em metros) e, pequeno na tela, vira um retângulo.
- **Pontas das paredes.** O cálculo das junções guardava uma lista só; com 34 camadas, todas eram recalculadas (n² por camada) a cada quadro. Agora há um cache por lista.

**Ver em 3D (custo de lógica por quadro, fora o desenho):**

- o registro do painel 🐞 reescrevia 200 linhas e forçava um layout a cada quadro com a câmera girando, mesmo fechado: 0,8 ms → 0;
- os mais de cem ganchos por quadro (sons, portas, relógios, veículos…) custavam 9,8 ms; escalonados no ritmo automático, 5,1 ms;
- a cena inteira era percorrida uma vez por segundo só para achar o Sol; agora a luz fica guardada;
- a mira era refeita a cada quadro com a câmera andando; em cenas grandes passa a 30 vezes por segundo.

**Chamadas de desenho.** No IF-mapa, 1.258 chamadas na vista inicial: 460 de paredes soltas, cerca de 440 de portas e janelas, 150 de mesas. Com "🔥 Assar o que falta" (1.868 peças em 116 grupos): 441.

## 2. Ajustes novos — Configurações 3D › ⚡ Mapas com milhares de objetos

| ajuste | padrão | o que faz |
| --- | --- | --- |
| Ritmo da lógica secundária | automático | os ganchos que não mexem na câmera rodam 1 vez a cada N quadros, cada um num quadro diferente, com o tempo acumulado. Automático: N = 2, 3 ou 4 quando a lógica passa de 4, 8 ou 14 ms, só em mapas com 1.500 objetos ou mais; dirigindo, tudo roda a cada quadro |
| Mira | automático | 33 ms entre um teste e outro em cenas com 1.500 malhas clicáveis ou mais |
| Desenho completo só acima de | 6 px | no 2D, objeto menor do que isso vira um ponto da sua cor |
| …em mapas com mais de | 2.000 objetos | a partir de quantos objetos a regra acima vale |
| 🔥 Assar o que falta | — | junta paredes, portas, janelas e objetos parados ainda soltos (por material e por célula de 40 m) |

Juntar peças paradas numa malha só é a técnica de sempre para baixar as chamadas de desenho (static batching no Unity, Merge Actors no Unreal, `mergeGeometries` no three.js). O que muda aqui é só o botão, com a conta do que falta.

## 3. Busca geral

**O que entra no índice de cada mapa:**

- objetos: nome, tipo, modelo, sinônimos da classe ("pc", "computador", "gabinete", "monitor", "projetor", "impressora"), rede (IP fixo ou do DHCP, MAC, nome na rede), peças do PC pelo nome do catálogo, patrimônios associados e todo texto guardado no objeto, além de onde ele está (aba › pasta › camada e cômodo);
- salas e cômodos, textos e etiquetas;
- prédios, abas, pastas e camadas (o lugar é o centro do que há dentro);
- portas e janelas com nome, câmeras e patrimônios com posição.

**Como compara:** sem acento e sem maiúsculas; vários termos, todos têm de aparecer; termo de até 2 letras só vale como palavra inteira ("pc" não acha "Cabine PCD"); o MAC aceita `AA:BB:…`, `AA-BB-…`, `AABB.CC…` ou tudo junto; o IP por pedaço acha a sub-rede. A linha do resultado diz onde bateu.

**A viagem até o achado:**

- **3D.** Arco baixo em viagens curtas (antes subia 3 m até para ir à mesa do lado), duração pela raiz da distância, curva de velocidade de 5º grau (sem tranco na saída e na chegada). A câmera pousa a 1,5–6 m do alvo, na direção que tem piso no andar dele, e termina olhando para ele; um marcador pisca por 6 s.
- **2D.** A vista afastava até o mapa inteiro caber, mesmo para ir ao objeto do lado. Agora afasta só até a origem e o destino caberem juntos; o zoom varia em progressão geométrica (velocidade percebida constante) e a duração segue a distância na tela. É a ideia do trabalho de van Wijk e Nuij: afastar, deslocar e aproximar numa trajetória só, com a velocidade medida na tela.

## 4. Esgoto ligado em todos os andares

Os prédios do editor ficam todos no nível 0, com cada andar na sua elevação. O sistema 🚽 Esgoto só olhava a planta: a peça do 2º andar e a do térreo, na mesma posição, eram a mesma coisa para ele. Por isso os ramais de cima eram gerados soltos.

O que mudou:

- **Cota do piso da peça.** A saída de esgoto de cada peça informa o piso em que ela está (`base`). O ramal nasce logo abaixo desse piso.
- **Descida sob a laje.** Nos andares de cima o ramal desce na vertical até debaixo da laje e corre até o coletor do andar; ao mover a peça, o começo e a descida vão junto.
- **Peças de parede** (lavatório, bancada, mictório): o ramal de descarga embutido desce do sifão até o começo do ramal, em qualquer andar.
- **Tubo de queda.** Passou a ser um tubo da rede de esgoto, único, do coletor do último andar até a caixa de inspeção. O coletor de cada andar chega nele.
- **Análise da rede.** Entre tubos que passam pelo mesmo ponto da planta, quem recebe é o que está mais perto na altura; um tubo que termina lá em cima não "cai" numa caixa enterrada só por estar por cima dela.
- **Coletor predial.** Terminava a 0,90 m do centro do destino e, com o poço da rede pública (Ø 1,10 m), ficava "solto". Agora termina na borda do destino.

Nomes usados (NBR 8160): ramal de descarga (da peça), ramal de esgoto, tubo de queda (vertical, recebe os ramais dos andares), subcoletor e coletor predial (enterrados, até o destino) e coluna de ventilação.

## 5. Placa-mãe detalhada

**Conectores internos de pinos** (pino quadrado de 0,64 mm, passo de 2,54 mm):

| conector | pinos | chave |
| --- | --- | --- |
| F_PANEL (botões e LEDs da frente) | 2 × 5 | falta o pino 10 |
| USB 2.0 | 2 × 5 | falta o pino 9 |
| HD_AUDIO | 2 × 5 | falta o pino 8 |
| USB 3.x | 2 × 10, com guia | falta o pino 20; corpo azul |
| ventoinha (CPU_FAN, SYS_FAN) | 4 em linha | guia de plástico: terra, 12 V, rotação, PWM |
| RGB 12 V | 4 em linha | 12 V, G, R, B |
| ARGB 5 V | 3 de 4 | 5 V, dados, vazio, terra |

**Outras peças da placa:** EPS 12 V de 8 pinos (2 × 4), portas SATA com a língua em "L", soquete M.2 chave M com os postes de 42, 60 e 80 mm, moldura e alavanca do soquete, indutores e capacitores do VRM, aletas nos dissipadores, bateria CR2032, BIOS (SOIC-8), Super I/O (QFP), codec de áudio com capacitores dourados e a linha de isolação, LEDs de diagnóstico (CPU, DRAM, VGA, BOOT).

**Rede sem fio.** Módulo M.2 2230 (22 × 30 mm), chave E, com a blindagem e dois conectores MHF4 (I-PEX); dois cabos coaxiais levam o sinal aos conectores de antena da traseira.

**Uma malha só.** Todos esses detalhes vão numa única malha com cor por vértice, mais um plano com a serigrafia: 2 chamadas de desenho a mais por placa. As ventoinhas (9 pás curvas, cubo com adesivo, hastes e moldura) passaram de 14 malhas para 3; o PC de mesa padrão caiu de 618 para 548 chamadas, com mais detalhe.

**Z-fighting.** Nenhuma face nova fica no plano de outra: as peças começam 0,5 mm dentro da placa, têm medidas diferentes das peças que as cobrem e só entram onde há lugar livre; a serigrafia fica 0,2 mm acima da placa e usa `polygonOffset`.

**Na mira.** Com o gabinete aberto (ou de vidro), mirar uma peça, um conector da traseira ou um ponto da placa-mãe a até 1,6 m mostra o nome e para que serve.

## Fontes

- [How do I connect the front panel connectors to my motherboard — Corsair](https://www.corsair.com/us/hu/explorer/diy-builder/cases/how-do-i-connect-the-front-panel-connectors-to-my-motherboard/)
- [USB Headers on a Motherboard Explained — Sunbeamtech](https://sunbeamtech.com/hardware-guides/usb-headers-on-a-motherboard-explained/)
- [How to read a motherboard, part 2 — darkFlash](https://www.darkflash.com/article/how-to-read-a-motherboard-part-2)
- [SparkLAN WNFB-266AXI(BT) — M.2 2230, E Key, 2×2 I-PEX MHF4 — Embedded Works](https://embeddedworks.net/product/wlan831/)
- [Smooth and efficient zooming and panning (van Wijk e Nuij)](https://typeset.io/pdf/smooth-and-efficient-zooming-and-panning-339ds7zmn1.pdf)
- [Smooth, Efficient, and Interruptible Zooming and Panning — arXiv](https://arxiv.org/pdf/1801.09358)
- [Static Batching in Three.js with mergeGeometries](https://salivity.github.io/three.js/article/static-batching-in-three-js-with-mergegeometries)
- [Performance tips — Three.js Journey](https://www.threejs-journey.com/lessons/performance-tips)
- [What is the most efficient way to render complex geometry? — three.js forum](https://discourse.threejs.org/t/what-is-the-most-efficient-way-to-render-complex-geometry/25326)
- [Esgoto de edifícios pela NBR 8160 — Engenharia 360](https://engenharia360.com/esgoto-edificios-pela-nbr-8160/)
- [Apostila de instalações hidráulicas, sanitárias e pluviais — UFV](https://www.ambiagro.ufv.br/wp-content/uploads/2017/10/ApostilaInstalacoesHidraulicaSanitariaPluvial_2009.pdf)
