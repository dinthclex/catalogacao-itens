# 275. Impressão: da xilografia às impressoras 3D (376ª rodada)

Usada em `js/impressora3d/*.js` e `js/objetos/estudo-impressao-376.js`.

## O que foi lido
- Impressão antiga e prensas: Wikipédia em inglês, "Printing" (https://en.wikipedia.org/wiki/Printing) e "Printing press" (https://en.wikipedia.org/wiki/Printing_press): xilografia no séc. VII, até 2.000 folhas duplas por dia, Bi Sheng c. 1040, Wang Zhen 1298, bronze na Coreia c. 1230, Jikji 1377, Gutenberg (liga, molde, tinta a óleo, cerca de 290 sinais na caixa), cerca de 240 impressões por hora em 1600, Stanhope c. 1800 (480/h), Koenig e o Times de 29/11/1814 (1.100/h), Hoe 1843 (8.000/h), litografia 1796, offset 1875.
- Xerografia: The Henry Ford, sobre Chester Carlson e a Xerox 914: 22/10/1938 "10.-22.-38 Astoria", Model A de 1949 com mais de 40 operações, 914 de 1959 (cerca de 650 libras, extintor).
- Laser: Wikipédia em inglês, "Laser printing": Starkweather, IBM 3800 (1976, 215 páginas/min), HP LaserJet (1984, US$ 3.500), as sete etapas.
- Matricial: Wikipédia em inglês, "Dot matrix printing" e "DECwriter": OKI Wiredot 1968 (7 × 5), Centronics 101 de 1970 (165 cps), Epson MX-80 1980, 24 agulhas, passada dupla.
- Jato térmico de mesa: TechRadar, HP ThinkJet (1984, US$ 495).
- História da impressão 3D: ASME e Snapmaker (linha do tempo): Kodama 1981, Hull 1984 a 1988, Deckard, Crump 1989, RepRap 2005, patente até 2009, metal impresso na Estação Espacial em 2024.
- Sete famílias: Loughborough University, sobre a classificação ISO/ASTM.
- Motor de passo híbrido: Oriental Motor: 50 dentes, duas coroas, ímã axial, 8 polos, 1,8° por passo.
- Formatos binários .s3g e .x3g: documentação do protocolo S3G (github.com/makerbot/s3g) e fonte do GPX (github.com/markwal/GPX): tamanho de cada comando e passos por milímetro.

## O que é cálculo
- Correia de passo 2 mm com polia de 20 dentes: 40 mm por volta, 0,2 mm por passo. Fuso de 8 mm por volta: 0,04 mm por passo.
- Fio de 1,75 mm em furo de 0,4 mm: a área cai (1,75/0,4)² = 19,1 vezes.
- 1 kg de PLA (1,24 g/cm³) em fio de 1,75 mm: cerca de 335 m.

## O que é escolha ou não foi conferido numa página
- As máquinas não copiam nenhum modelo à venda: volumes e formatos são os comuns de cada tipo.
- Temperaturas por material, limites de velocidade por temperatura e tempos por camada de resina, pó e metal são valores típicos de conhecimento geral. O limite de velocidade do estudo é uma aproximação linear.
- Tamanho da gota (1 a 5 picolitros), ângulos da retícula (15, 75, 0 e 45 graus) e temperatura do fusor também vêm de conhecimento geral.
- Os .step são lidos por faces planas, cilíndricas, cônicas, esféricas e toroidais; superfícies livres complexas são aproximadas ou recusadas com aviso.
