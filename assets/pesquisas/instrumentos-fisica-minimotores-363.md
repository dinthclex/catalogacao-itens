# 226 — Instrumentos de física por dentro, história e minimotores (363ª rodada, lote F)

Pesquisa feita em 13/12/2026 para o lote F da 363ª rodada (páginas lidas; resumo em português).

## História dos instrumentos (aba 📜 História da janela de controles)
- **Osciloscópio** — Wikipedia, "Oscilloscope history" (https://en.wikipedia.org/wiki/Oscilloscope_history): galvanômetros com pena (1810s); Blondel cunha "oscillograph" (1893), Duddell faz outro; **Braun cria o tubo de raios catódicos (1897)**; Zenneck acrescenta placas e varredura magnética (1899); "oscilloscope" (1907); Zworykin, tubo selado de alto vácuo (1931) e General Radio; Cossor, duplo feixe (fim dos anos 1930, radar); Dumont 248 com base de tempo calibrada (1945); **Tektronix 511 com varredura disparada (1946, Vollum e Murdock)**; tubo de armazenamento biestável (1963); digitais predominam a partir dos anos 1980.
- **Gerador de funções** — Wikipedia, "HP 200A" (https://en.wikipedia.org/wiki/HP_200A): 1º produto da HP (1938/39, garagem em Palo Alto), oscilador em ponte de Wien (tese de Hewlett) com **lâmpada incandescente** como controle automático de ganho; 35 Hz–35 kHz em 3 faixas; a Disney comprou 8 do 200B para *Fantasia*.
- **Multímetro** — Fluke, "The history of the multimeter" (https://www.fluke.com/en-us/learn/blog/digital-multimeters/multimeter-history): galvanômetro (1820); **AVOmeter de Donald Macadie (~1920)**; versões portáteis nos anos 1930; DMM viável nos anos 1970; **Fluke 8020A (1977)**, 1º DMM portátil de sucesso (A/D CMOS próprio); True-RMS 8060A (1982); CAT III/IV (1996).
- **Wimshurst** — IEEE Spectrum, "Wimshurst machine" (https://spectrum.ieee.org/amp/wimshurst-machine-2659984347): design firmado em 1883; discos contrarrotativos com plaquinhas, escovas, pentes coletores, garrafas de Leyden; 50–60 kV numa máquina de mesa; usos em laboratório, salões vitorianos, tubos de Crookes e raios X.
- **Van de Graaff** — APS News, "This Month in Physics History" (https://www.aps.org/apsnews/2011/02/patent-van-graaff-generator): Princeton 1929, fita de seda, 80 kV; 1 MV em 1931; 7 MV no MIT em 1933; patente 1935; 1937 raios X contra tumores em Harvard; aparelhos de demonstração 100–500 kV.

## Minimotores (modelos do tipo 'minimotor-363')
- **FA-130** — Pololu (https://www.pololu.com/product/77/specs): 3 V; 12 300 rpm e 150 mA sem carga; 2,1 A e 0,5 oz·in travado.
- **28BYJ-48** — ProtoSupplies (https://protosupplies.com/product/stepper-motor-with-uln2003a-driver-board/): 5 V, 4 fases unipolar, redução 64:1, carcaça Ø 28 × 20 mm (42 mm com as orelhas), eixo Ø 5 mm com 2 faces planas, driver ULN2003A; exemplo com 2 048 passos/volta a 12 rpm.
- **FS90R (rotação contínua)** — Pimoroni (https://shop.pimoroni.com/products/micro-360-degree-continuous-rotation-servo-fs90r): 4,8–6 V; 110 rpm a 4,8 V e 130 rpm a 6 V; 1,3–1,5 kg·cm; 23,2 × 12,5 × 22 mm; 9 g; pulsos de 900–2 100 µs (1 500 µs = parado).
- **N20** (motorredutor de 12 mm): medidas de catálogo comuns (12 × 10 mm, eixo Ø 3 mm em "D"); a rotação usada (100 rpm a 6 V) é de uma das reduções vendidas — valor típico, não de uma página lida nesta rodada.

## Decisões de modelagem
- Gabinetes de chapa (1,5 mm) com tampa em "U" (tampo + laterais) presa na dobradiça de trás: vê-se o interior sem a peça ficar invisível (cada chapa é uma caixa fechada, com faces dos 2 lados).
- Fonte linear: transformador EI → ponte → 2 eletrolíticos → regulador em dissipador; limite de corrente com LED "CC".
- Cabo de laboratório: pontas como "ossos" rígidos alinhados com a normal do borne (pino 9 mm dentro) e o cabo como Bézier cúbica tangente às pontas.
- Motor trifásico: 6 bornes U1 V1 W1 / W2 U2 V2; estrela = W2–U2–V2 em curto (380 V); triângulo = U1–W2, V1–U2, W1–V2 (220 V).
