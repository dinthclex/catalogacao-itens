
# Impressoras — modelos de mercado no catálogo (160ª rodada, out/2026)

Esses são os modelos que o app oferece no seletor "Modelo" da impressora. Os dados vêm das fichas oficiais da HP, Xerox, Epson, Canon e Brother, consultadas em outubro de 2026.

- Medidas em mm (L×P×A), com as bandejas fechadas.
- Consumo em W: imprimindo / pronta / repouso. "est." = valor estimado, porque o fabricante não publica.
- Os campos `forma` e `tipo` ligam cada modelo à malha 3D e ao tipo de objeto (`js/core/PrinterEngine.js` › MODELOS).

## Escritório — multifuncionais A4 (tipo `impressora_mfp_a4`, forma `mfp`)

| Modelo | Tecnologia | ppm | Entrada | ADF | Painel | Consumo (W) | L×P×A, peso | Consumível |
|---|---|---|---|---|---|---|---|---|
| HP LaserJet Pro MFP 4103fdw | laser mono | 40 | 350 | 50 | toque 2,7" | 510 / 7,5 / 0,9 | 420×390×323, 12,6 kg | HP 151A (3.050 pág.) |
| HP LaserJet Enterprise MFP M430f | laser mono | 38 | 350 | 50 | toque 4,3" | 525 / 10,1 / 1,2 | 420×390×323, 13,0 kg | HP 58A (3.000 pág.) |
| HP Color LaserJet Pro MFP 4303fdw | laser cor | 33/33 | 300 | 50 | toque 4,3" | 585 / 18 / 0,8 | 421×435×384, 20,4 kg | HP 230A (K 2.000 pág.) |
| Xerox VersaLink C415 | laser cor | 40/40 | 250 + 1 | 100, single-pass | toque 7" inclinável | 587 / 29 / 1,3 | 478×475×491, 27,1 kg | 006R04677 (K 2.400 pág.) |

## Corporativo — multifuncionais A3 de piso (tipo `impressora_mfp_a3`, forma `mfp_piso`)

| Modelo | ppm | Entrada | ADF | Painel | Consumo (W) | L×P×A, peso | Consumível |
|---|---|---|---|---|---|---|---|
| Xerox AltaLink C8145 | 45/45 | 2×520 + 100 | 250, single-pass | toque 10,1" | 674 / 71 / 0,67 | 620×724×1.130, 143 kg | Smart Kit (K 59.000 pág.) |
| Xerox AltaLink B8145 (mono) | 45 | 2×520 + 100 | 130 | toque 10,1" | 674 / 71 / 0,71 | 620×723×1.130, 129,5 kg | toner 52.000 pág. |
| Xerox VersaLink C7130, com 1 gaveta + estante | 30/30 | 520 + 100 | 130 | toque 7" | est. 600 / ≤94 / 0,4 | 616×671×988, 77,6 kg | toner (K 31.300 pág.) |
| HP Color LaserJet Managed MFP E78625dn | 25/25 | 1.140 | 200 | toque 10,1" | 580 / 32 / 0,8 | 585×646×908, 82,7 kg | W9150MC (K 29.000 pág.) |

## Casa e home office

| Modelo | Tipo / forma | ppm | Entrada | Painel | Consumo (W) | L×P×A, peso | Consumível |
|---|---|---|---|---|---|---|---|
| HP DeskJet 4220e | `impressora_jato` / `jato`, ADF 35 | 8,5/5,5 | 60 traseira | ícones | est. 20 / 2,8 / 1,53 | 428×332×200, 4,82 kg | HP 305 (≈120 pág.) |
| HP OfficeJet Pro 9125e | `impressora_jato` / `jato`, ADF 35 | 22/18 | 250 em gaveta | toque 2,7" | est. 25 / 5,06 / 1,22 | 439×343×278, 9,29 kg | HP 937 (K ≈1.250 pág.) |
| HP Smart Tank 581 | `impressora_tanque` / `tanque` | 12/5 | 100 | ícones | est. 15 / 3,02 / 1,10 | 435×362×157, 5,03 kg | GT53XL/GT52 (≈6.000 pág.) |
| Epson EcoTank L3250 | `impressora_tanque` / `tanque`, tanques à direita | 10/5 | 100 | botões e LEDs | 12 / – / 0,7 | 375×347×179, 3,9 kg | T544 (≈4.500 pág.) |
| Canon PIXMA G3110 | `impressora_tanque` / `tanque` | 8,8/5 | 100 | LCD 1,2" | ≤11 / ≤1,2 / ≤0,2 | 445×330×163, 6,3 kg | GI-190 (≈6.000 pág.) |
| HP LaserJet MFP M141w | `impressora_laser` / `laser_mfp` | 20 | 150 | botões e LEDs | est. 300 / 2 / 0,6 | 360×264×197, 5,39 kg | HP 150A (975 pág.) |
| Brother HL-L2350DW (só imprime) | `impressora_laser` / `laser_simples` | 30 | 250 + 1 | LCD de 1 linha | 460 / 48 / 6 | 356×360×183, 7,2 kg | TN-2370 (2.600 pág.) |

## Notas de modelagem 3D

- **Multifuncionais laser A4:**
  - Scanner com ADF por cima.
  - A saída fica **embutida** no vão entre o scanner e o motor.
  - Painel de toque inclinável na frente.
  - Gaveta de papel e porta multiuso na frente.
- **A3 de piso:**
  - Gabinete com 2 gavetas e rodízios (a C7130 tem estante).
  - Motor com porta frontal de toners.
  - Vão de saída central, DADF em cima e painel de 10,1" num braço à direita.
  - Bypass na lateral direita e bandeja offset à esquerda.
- **Jato de tinta e tanque:**
  - Corpo baixo com a tampa do scanner (ou ADF) em cima.
  - Bandeja de entrada traseira inclinada (a OfficeJet usa gaveta frontal).
  - Fenda de saída na frente, com extensor.
  - Tanques: no EcoTank, num bloco integrado na frente à direita; na Smart Tank e na G3110, o preto fica à esquerda e as cores à direita.
- **Laser compacta e laser simples:**
  - M141w: scanner escuro em cima e saída embutida.
  - HL-L2350DW: topo com a bandeja de saída rebaixada e visor de 1 linha.
- **Sem confirmação nas fontes:**
  - lado do bypass da C7130/C8145;
  - lado da bandeja 1 da E786;
  - posição exata dos tanques da Smart Tank 581 e da G3110.

## Fontes dos modelos

- **HP:**
  - 4103fdw: https://media.flixcar.com/f360cdn/hp-108499198-c08168770.pdf
  - 4303fdw: https://pcb.inc.hp.com/dc/api/spec-sheet/us-en/38348046/pdf/5HH67A.pdf
  - M430f: https://pcb.inc.hp.com/dc/api/productsheet/us-en/29252398/pdf/3PZ55A.pdf
  - E786: https://www.laservalley.com/pdfs/hpprinters/E786xx.pdf
  - DeskJet 4220e: https://www.hp.com/ie-en/products/printers/product-details/product-specifications/2101377174
  - Smart Tank 581: https://pcb.inc.hp.com/dc/api/spec-sheet/ae-en/2101280821/pdf/4A8D4A.pdf
  - M141w: https://www.hp.com/sa-en/shop/hp-laserjet-mfp-m141w-printer-7md74a.html
  - OfficeJet Pro 9125e: https://www.hp.com/ie-en/products/printers/product-details/product-specifications/2101420734
- **Xerox:**
  - VersaLink C415: https://www.office.xerox.com/latest/V4CSS-01U.pdf
  - AltaLink C8100: https://www.office.xerox.com/latest/AC8SS-03U.PDF e https://www.support.xerox.com/en-us/article/en/2119293
  - VersaLink C7100: https://www.office.xerox.com/latest/VC7SS-02U.PDF e https://www.support.xerox.com/en-us/article/KB0136549
  - AltaLink B8100: https://www.office.xerox.com/latest/AB8SS-03U.PDF
- **Epson:**
  - L3250: https://epson.com.br/Para-casa/Impressoras/Impressoras-jato-de-tinta/Impressora-Multifuncional-3-em-1-Epson-EcoTank%C2%AE-L3250/p/C11CJ67303
- **Canon:**
  - G3110: https://www.cla.canon.com/en/p/pixma-g3110
- **Brother:**
  - HL-L2350DW: https://support.brother.com/g/b/spec.aspx?c=gb&lang=en&prod=hll2350dw_us_eu_as
