# 357ª rodada, lote C1 — instrumentos de física funcionais e o modo estudo

Arquivos: `js/objetos/lab-fisica-357.js` (objetos, sinais, bornes, telas ao vivo), `js/objetos/estudo-lab-357.js` (janela do modo estudo, no estilo do monitor de tubo), `js/objetos/estudos-lab-c1-357.js` (os estudos). Todas as marcas são fictícias.

## Sinais e ligações
- Fonte de sinal = objeto com saídas (`LabFisica357.SAIDAS[tipo](obj)` → `{ forma, f, A (pico), off, duty }` ou `{ dc }`).
- Medidor = objeto com entradas: `obj.liga1_357` / `obj.liga2_357 = { obj: id, saida }` (painel › "CH1 ligado em", "Pontas ligadas em").
- Bornes (`BORNES[tipo]`) dão a posição de cada conector; o **cabo de laboratório** ligado em 2 bornes vai de um ao outro (catenária).
- Desligar (E ou 2 cliques no interruptor) corta a saída; a tela apaga.

## Gerador de funções (pesquisa)
- Arquitetura clássica (ex.: geradores analógicos de 2 a 5 MHz): oscilador de relaxação — fonte de corrente carregando um capacitor (triangular) + comparador Schmitt (quadrada) que inverte a corrente; conformador de diodos para a senoidal; faixas por década trocando o capacitor; frequência pela corrente (VCO); ciclo de trabalho com correntes diferentes na subida e na descida; amplificador com offset e atenuador; saída TTL. Modernos: DDS.
- Medidas do pedido: 26,1 × 8,6 × 29,1 cm, chapa de 2 mm (tampa em "U" e base).

## Osciloscópio
- Grade 10 × 8 div; V/div 2 mV–10 V; tempo/div 5 ns–1 s; disparo por borda de subida no nível (CH1 ou CH2); acoplamento CC/CA/GND; modo XY; AUTOSET (≈2 períodos, amplitude em ~3 div); medidas automáticas (frequência, Vpp, RMS).
- Digital: amostragem (Nyquist, aliasing), banda de −3 dB. Analógico: tubo com deflexão eletrostática (placas X com dente de serra, placas Y com o sinal), fósforo verde.

## Medidores
- Galvanômetro de bobina móvel (d'Arsonval): torque B·I·N·A contra mola espiral → ângulo ∝ corrente. "60 mV / 300 µA" → bobina de 200 Ω. Voltímetro = multiplicador em série (R = V/I − Rg); amperímetro = shunt em paralelo. RMS de senoide = pico/√2.

## Fonte de alimentação
- Transformador → ponte de diodos (onda completa, 120 Hz) → capacitor de filtro (ondulação) → regulador; saída CA direto do secundário.

## Cabos
- Banana 4 mm (lâminas de mola), jacaré, BNC coaxial 50 Ω (blindagem e impedância constante).

## Escada de Jacó
- Rigidez dielétrica do ar ~3 kV/mm; transformador de neon ~10 kV; o arco sobe pela convecção do ar aquecido e pela força magnética da própria corrente, alonga e rompe.

## Fontes
- Tektronix — XYZs of Oscilloscopes (primer, PDF): https://xdevs.com/doc/Tektronix/XYZ_of_Oscilloscopes_12-09.pdf
- B&K Precision — manual dos geradores de funções 4010A/4011A: https://cdn.pasco.com/product_document/4010A_4011A_manual.pdf
- Wikipedia — Function generator: https://en.wikipedia.org/wiki/Function_generator
- Wikipedia — Galvanometer (d'Arsonval): https://en.wikipedia.org/wiki/Galvanometer
- Wikipedia — Jacob's ladder: https://en.wikipedia.org/wiki/Jacob%27s_ladder_(electricity)
