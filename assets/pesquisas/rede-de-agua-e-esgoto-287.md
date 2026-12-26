# Rede de água e esgoto que funciona, bombas, boias e cargas elétricas do projeto grande (378ª rodada)

Pedidos: "com sistema de ar central, sistema de água e esgoto, sistema de rede" e "use todos os elementos que envolvem água e esgoto, deste conexões, tubos, vaso
sanitário, caixa de água, todos devem ser funcionais e ter água dentro, esvaziando e enchendo os compartimentos."

## Esgoto (NBR 8160)
| Peça | UHC | Ramal mínimo (DN) |
|---|---|---|
| Vaso sanitário | 6 | 100 |
| Mictório com válvula | 6 | 75 |
| Mictório com caixa | 5 | 50 |
| Pia de cozinha, máquina de lavar roupa | 3 | 50 |
| Tanque | 3 | 40 |
| Lava-louças | 2 | 50 |
| Chuveiro (coletivo) | 2 (4) | 40 |
| Lavatório de casa (de uso geral) | 1 (2) | 40 |
| Bebedouro | 0,5 | 40 |

- Caimento: 2 % até DN 75 e 1 % de DN 100 para cima; no coletor, no máximo 5 %.
- Fecho hídrico de todo sifão, ralo e vaso: pelo menos 5 cm de água.
- Entre dois pontos de inspeção, até 25 m; do último até o coletor público, até 15 m; de vaso ou caixa até a inspeção, até 10 m.
- Caixa de inspeção: lado de 60 cm e até 1,00 m de fundura; mais funda que isso é poço de visita, com 1,10 m de diâmetro.
- Caixa de gordura: 18 litros (Ø 30 cm), 31 litros (Ø 40 cm) e 120 litros (Ø 60 cm).
- Tubo de queda DN 100: até 240 UHC em prédio de até 3 andares e 500 acima disso. Ventilação: a ponta fica 30 cm acima do telhado.

## Água fria (NBR 5626, por um trabalho da UFU)
- Vazão de projeto (L/s): caixa de descarga 0,15 · válvula de descarga 1,70 · lavatório 0,15 · pia e tanque 0,25 · chuveiro 0,20 · máquina de lavar 0,30 · bebedouro 0,10.
- Vazão provável de um trecho: Q = 0,3 · √ΣP. Velocidade: até 3 m/s.
- Reserva do prédio: 40 % em cima e 60 % embaixo.
- Torneira de boia (folha técnica): boia de 127 × 89 mm, 395 mm de ponta a ponta; ½" passa de 6,6 a 19,2 L/min e ¾" de 6,6 a 21,6; até 7,5 kgf/cm². O ladrão tem de ser
  mais largo que a entrada: 40 mm ou mais, ou 1,5 vez a entrada.
- Cisterna enterrada de 5.000 litros: 1,84 m de altura por 2,24 m de diâmetro.
- Bomba centrífuga de ½ cv: bocais de 1", 3.500 rpm, rotor de 104 mm, corpo de ferro fundido; até 5,6 m³/h e 20 m de coluna de água.

## Água de chuva
- Calha: caimento de 3 a 20 mm por metro. Condutor: 1 cm² de tubo por m² de telhado; 75 mm serve 140 m² e 100 mm serve 290 m².

## Como virou simulação
- Cada peça com água é um compartimento com volume, nível e linha (fria, quente, servida, esgoto, chuva, ar, incêndio); cada tubo e conexão também guarda água.
- A cada passo a água anda do compartimento de maior altura (ou da bomba) para o de menor, com a vazão da bitola; a boia fecha no nível dela, o sifão puxa quando enche e o
  ladrão só abre acima da borda. O balanço "entrou − saiu − guardado" aparece na janela 💧 e fica em zero.
- O encanador automático do projeto respeita os caimentos acima, põe ventilação e desvia do que já está na parede: a prumada de água de um andar subia no lugar por onde
  descia o esgoto do andar de cima (60 cruzamentos, hoje nenhum).

## Fios e quadros (NBR 5410, tabela 2, método B1, PVC 70 °C, 2 e 3 condutores)
70 mm² 192/171 A · 95 mm² 232/207 · 120 mm² 269/239 · 150 mm² 309/275 · 185 mm² 353/314 · 240 mm² 415/370. Usada para os quadros da torre, do prédio e dos chillers.

## Desenhar com pouca precisão (achado nos testes)
- A profundidade de um triângulo é calculada na tela. Num triângulo enorme ou muito fino a conta erra perto da câmera: uma chapa de 45,6 m com 1,5 mm de espessura pintava
  pontinhos na frente da parede, e o chão de um mapa de 1,8 × 4,6 km, feito de dois triângulos, tampava a grama. Saída nos dois casos: cortar em trechos menores, sempre nos
  mesmos planos, para as emendas coincidirem.

## Fontes lidas
- NBR 8160 (texto): https://www.masterhousesolucoes.com.br/download/NBR_8160.pdf
- Dimensionamento de instalações hidráulicas (UFU): https://repositorio.ufu.br/bitstream/123456789/24164/1/DimensionamentoInstala%c3%a7%c3%b5esHidr%c3%a1ulicas.pdf
- Apostila de instalações hidráulica, sanitária e pluvial (UFV, 2009): https://www.ambiagro.ufv.br/wp-content/uploads/2017/10/ApostilaInstalacoesHidraulicaSanitariaPluvial_2009.pdf
- Torneira de boia: https://blog.wavin.com/hubfs/FTC000070%20-%20FT%20%20Torneira%20boia%20para%20reservat%C3%B3rios%20PL.pdf
- Cisterna de 5.000 litros: https://www.telhanorte.com.br/cisterna-5000-litros-acqualimp-917400/p
- Bomba de ½ cv: https://product-hub-prd.madeiramadeira.com.br/932474/documents/95887acd-1f4c-4e40-8258-bdb5815b17432237124578317239288380905.pdf
- Tabelas da NBR 5410: https://innovcable.com.br/wp-content/uploads/2025/09/TABELAS-DE-DIMENSIONAMENTO-NBR-5410-INNOVCABLE.pdf
