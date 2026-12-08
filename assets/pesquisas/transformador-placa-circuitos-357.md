# 357ª rodada, lote C2 — transformador desmontável e placa didática de circuitos

Arquivo: `js/objetos/lab-eletro-357.js` (tipos `bobina-357`, `nucleo-ferro-357`, `placa-circuitos-357`; modo estudo `transformador-357` e `placa-circuitos-357`). Marca fictícia: DIDAKTRON.

## Transformador desmontável (pesquisa)
- Conjunto didático clássico (Leybold): **núcleo em U com culatra (562 11)**, seção **4 × 4 cm**, ferro laminado, µr inicial ≈ 2200; instrução: altura do U 13 cm, largura do U e comprimento da culatra 15 cm; parafuso de fixação e grampo (562 12) para prender a culatra. Bobinas que encaixam: 562 13 (250 esp.), 562 14 (500), **562 15 (1000)**, **562 16 (10 000)**, 562 17 (23 000), 562 18 (50), 562 21/22 (rede).
- Bobina de 250 espiras (562 13): até 5 A, ≈ 0,6 Ω, 2,2 mH sem núcleo, fio de 1,5 mm, tomadas de segurança, abertura quadrada para o U. As fotos do usuário mostram a de 1000 espiras ("1000 Wdg., 1,25 A, ca. 9,5 Ω") e a de 10 000 ("n = 10 000, ca. 1350 Ω, 0,1 A") — dados usados aqui; as de 500 espiras foram estimadas (2,5 A, 2,5 Ω).
- Medidas do pedido: placas de 8,8 × 11,1 cm com 4 mm; barra "I" 15 × 4 × 3,8 cm com as lâminas empilhadas nos 3,8 cm e 4 furos.
- Modelo usado: V2 = V1 · N2/N1 · k, com k = 0,95 (núcleo fechado) ou 0,30 (aberto, dispersão); CC não induz. Tomada M = metade das espiras.

## Placa didática
- Medidas: placa 40 × 25,8 × 1,8 cm; blocos em trapézio (base 5,7, topo 3,8, lateral reta 1,9, espessura 1,25 cm).
- Nós pelos adesivos da foto (1 a 6): blocos de mesmo número ligados por trilhas; 5 encaixes de 2 blocos (3–2, 2–1, 6–1, 3–4, 4–5) para peças de 2 pinos; fios avulsos entre quaisquer nós; energia por pilhas ou por uma fonte de alimentação.
- Solução: análise nodal modificada (Kirchhoff + Ohm); lâmpada de 6 V/1,8 W = 20 Ω; LED por partes (1,8 V + 15 Ω); capacitor aberto em CC; chave 0,01 Ω/aberta.

## Fontes
- Leybold — U-core with yoke 562 11 (loja): https://www.leybold-shop.com/en/56211
- Leybold — instrução de uso 562 11 (PDF): https://www.famaf.unc.edu.ar/~pury/famaf.gui/modern1/leybold/56211e.pdf
- Leybold — Coil, 250 turns 562 13: https://www.leybold-shop.com/en/56213
- Wikipedia — Modified nodal analysis: https://en.wikipedia.org/wiki/Modified_nodal_analysis
