# 276. Do ábaco ao chip: primeiros computadores, máquina diferencial, Turing, ribossomo e sons mecânicos (376ª rodada)

Usada em `js/oficina/*.js` e `js/objetos/estudo-computadores-376.js`.

## O que foi lido
- Máquina diferencial: Wikipédia em inglês, "Difference engine" (https://en.wikipedia.org/wiki/Difference_engine), e Computer History Museum, "How it works" (https://www.computerhistory.org/babbage/howitworks/): anúncio em 14/6/1822, trecho de 1832 com 6 algarismos, parada em 1833, abandono em 1842 depois de mais de £17.000, nº 2 projetada de 1846 a 1849 (31 algarismos, 7ª ordem), montagem no Science Museum de 1985 a 1991 e impressora em 2002; somas em pares e ímpares com vai-um depois de cada uma, quatro voltas de manivela por valor, complemento de dez.
- Computadores em geral: Stanford Encyclopedia of Philosophy, "The Modern History of Computing" (https://plato.stanford.edu/entries/computing-history/): máquina analítica, Ada Lovelace, Turing 1936, Flowers e o Colossus, ACE, Baby (21/6/1948), EDSAC, memórias.
- Wikipédia em inglês, "History of computing hardware": Pascal 1642 (50 protótipos), Leibniz c. 1672, Jacquard 1804, Stibitz (novembro de 1937), Shannon, Z3, Colossus (1.500 válvulas no Mark 1), CADET 1955, Kilby (12/9/1958), Noyce, Intel 4004.
- "ENIAC": 18.000 válvulas, 5.000 somas/s, fora do ar metade do tempo no início e depois perto de uma falha a cada dois dias, as seis programadoras. "Vacuum tube computer": as soluções contra a queima. "First Draft of a Report on the EDVAC": 30/6/1945, cinco partes, crédito contestado.
- "Z3 (computer)": 2.600 relés, 1.400 deles na memória (64 × 22 bits), soma em 0,8 s, sem desvio condicional, destruída em 21/12/1943. "Harvard Mark I": 765 mil peças, 16 m, três somas/s, divisão em 15,3 s.
- "Tabulating machine": pinos com mola e mercúrio, cartão de 24 colunas por 12 linhas, censo de 1880 em oito anos.
- "Delay-line memory": 1.450 m/s, 40 °C, EDSAC com 560 bits por tubo. "Magnetic-core memory": meia corrente, leitura que apaga, Whirlwind em 1953 (9 µs), de US$ 1 a US$ 0,01 por bit. "Transistor count": as contagens do gráfico.
- Ábaco: Luis Fernandes, Toronto Metropolitan University (https://www.ee.torontomu.ca/~elf/abacus/history.html): Salamina c. 300 a.C., ábaco romano de mão, suanpan 2/5, soroban 1/4, schoty.
- Ribossomo e máquina de Turing: Shapiro e Benenson, "Bringing DNA Computers to Life" (2006): as duas processam cadeias de símbolos de um alfabeto fixo, passo a passo, por regras. O texto **não** diz que o ribossomo é uma máquina de Turing. Velocidade, erro, sítios E, P e A e códons de início e parada: Wikipédia em inglês, "Translation (biology)".
- Áudio: Wikibooks, "Designing Sound in SuperCollider/Creaking door" (porta que range: prende e solta de 1 a 333 vezes por segundo, formantes de 62,5 a 790 Hz); Heinrichs e McPherson, 2014; CCRMA, síntese modal (barra livre: 1 : 2,765 : 5,404 : 8,933).

## Como os sons são feitos
- Batida (dente, trava, relé, conta): dois a quatro modos que decaem em milésimos de segundo e um estalo curto de ruído filtrado. O desvio sorteado a cada batida evita o efeito de metralhadora.
- Madeira e metal rangendo: pulsos irregulares de prende e solta passando por filtros ressonantes; quanto mais rápido o eixo, mais juntos os pulsos.
- Escova, papel e trilho: ruído em faixa, com volume que segue a velocidade da peça.
- O relé tem dois estalos diferentes: o de fechar (mais agudo) e o de soltar.

## O que é cálculo
- Máquina diferencial, ábaco, Turing, ULA e a máquina de 16 palavras fazem a conta de verdade; foram conferidas contra a aritmética comum (80 mil contas no ábaco, todas as combinações da ULA de 4 bits, 60 passos seguidos de cada polinômio).
- Vida média da válvula no simulador (99 anos): 18.000 válvulas × 48 h entre falhas.

## O que é escolha ou não foi conferido numa página
- A máquina de Turing é uma ideia matemática: a maquete, com carretéis e disco de estados, é do app. O ribossomo é um modelo recortado, sem escala entre as partes.
- Medidas da máquina diferencial "de sala", formato das alavancas do vai-um e o carimbo são simplificações. Tensões da válvula, correntes do transistor e o tempo entre ondas de relés são ilustrativos.
- Boole em 1854, Eccles e Jordan em 1918, o teste de 1950, a participação de Turing na Enigma, a mesa da cozinha de Stibitz e a origem da memória no radar vêm de conhecimento geral.
