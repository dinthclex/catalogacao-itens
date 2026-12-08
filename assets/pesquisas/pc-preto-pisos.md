# Pesquisa 76 — 263ª rodada (20/10/2026)

Esta rodada cobre:
- o PC de casa preto das fotos (tipo `pc_casa_preto`);
- as texturas novas de piso, procedurais e geradas em tempo de execução.

Os nomes no app são fictícios: **Sino+** (gabinete), **Pontual P-H55B** (placa), **Ícone V5-650** (CPU) e **FONTE PARA PC KP-526**.

## 1. PC de casa preto (`js/pc/pc-gabinete-preto.js`, `PCGabPreto`)

### O que as fotos mostram e como foi modelado

| Parte | Nas fotos | No app |
|---|---|---|
| Frente | Preta brilhante; 2 tampas de 5,25" (a de cima é o DVD); leitor de cartões XD, SD/MMC, CF e MS com LED verde e "Hi-SPEED"; USB; P2 rosa e verde; faixa central com logotipo aceso; POWER com LED azul; frestas verticais nas laterais da moldura | Moldura fosca de 18 mm e painéis `MeshPhong` (brilho 95); leitor em canvas; anéis rosa e verde; logotipo emissivo; POWER em `powerPos [0,062; 0,52]` |
| Traseira | Fonte em cima com ventoinha de 80 mm e grade de arame, tecla I/O, seletor 110/220 V vermelho e C14; I/O da placa; grade de furos redondos no lugar da ventoinha de 120 mm; 4 tampas de slot; chapa galvanizada | Fonte rente à traseira (`z = −P/2 + 0,0715`); grade de 4 anéis e 4 raios; tecla acima da C14 e seletor abaixo; grade de 115 mm com furos de Ø 5 mm a cada 7 mm, anel prensado e 4 furos de fixação; `slotsExp: 4`; `corChassi` galvanizado |
| Lateral | Área perfurada retangular | `grelhaLateral: 'ret'`: furos de Ø 4 mm a cada 6 mm, em quincôncio |
| Fundo | 4 pés de borracha e 2 grupos de 3 × 3 furos | Pés existentes e 18 furos |
| Interior | Gaiola na frente; DVD na 1ª baia de 5,25"; SSD num adaptador de 3,5"; HD de 1 TB; tomada de ar perfurada embaixo; cabos SATA vermelhos | Chapas laterais com rasgos e furos, prateleiras e trilhos; adaptador preto em volta do SSD (slot SATA 0, rótulo 'Baia 3,5" com adaptador 2,5"'); cabos de dados vermelhos (`TubeGeometry`) da placa até as baias |
| Placa | Positivo POS-PIH55BX: 4 DIMM azul/preto, PCIe x16, PCIe x1, 2 PCI brancos (um com Wi-Fi), 4 SATA vermelhos, dissipador do chipset, CR2032 | `mb_pontual_ph55`: DDR3, `pci: 2`, `sataVermelhos`, `corSlotsRam`, bateria e bipe |
| Etiqueta | i5-650, 4 GB DDR3, HD de 1 TB, DVD, leitor de cartões, Wi-Fi | Preset `pc_casa_preto` |

### Processador
O Core i5-650 tem 2 núcleos e 4 threads, 3,20 GHz, socket LGA1156 (32 nm, Clarkdale), TDP de 73 W e GPU integrada. Fontes: [TechPowerUp CPU DB](https://techpowerup.com/cpudb/664/core-i5-650) e [PassMark](https://www.cpubenchmark.net/compare/Intel-Core-i5-750-vs-Intel-Core-i5-650/772vs767).

No app ele virou `cpu_v5_650`, com socket fictício `IC-0`. O cooler box `cl_box_ic` passou a aceitar o `IC-0`, com `tdpMax` de 73 W.

### Validação
O preset `pc_casa_preto` passa no `PCCatalogo.validar` sem erros. Sobra só o aviso de canal simples, porque há um único pente de 4 GB, como nas fotos. O consumo calculado é de ~126 W DC e ~175 W AC, dentro dos 350 W da fonte.

## 2. Pisos novos (`js/objetos/pisos-referencia.js`, `PisosReferencia`)
Os desenhos entram em `PisoCustom.PADROES` (select "Desenho de referência"). São gerados em canvas no navegador: nenhuma imagem foi adicionada ao pacote. A UV do Piso fica em metros, então `repeat = 1 / módulo`.

### Textura 1 — placa "cesteiro" 21 × 21 cm
- **Medidas do pedido:** grupos de 5 filetes com 11,3 cm de comprimento; lateral da placa de 21 cm.
- **Arranjo:** 4 retângulos de 11,3 × 9,7 cm em cata-vento, porque 11,3 + 9,7 = 21. No meio sobra um quadradinho de 11,3 − 9,7 = 1,6 cm, e o módulo fecha sem sobreposição.
- **Filetes:** 5 por retângulo, ao longo dos 11,3 cm, a cada 9,7 / 5 = 1,94 cm, com largura de 58 % do passo.
- **Relevo e rejunte:** `bumpMap` com a mesma geometria; rejunte de 3 mm.
- **Variantes:** cinza e ocre (faixa de aviso).

### Textura 2 — manta vinílica
- Chapa fina azul colada sobre o contrapiso.
- Bobinas de 2 m de largura, com emenda soldada visível; mesclado fino e manchas largas de cera e desgaste.
- **Variante:** faixa azul-marinho de 35 cm em todas as bordas, desenhada numa textura por objeto e misturada no shader por cima da manta repetida.

### Textura 3 — granilite (foto do bebedouro)
- **Medidas do pedido:** placas claras de 125,5 cm, placa escura de 250 cm e laterais de 16,5 cm.
- **Montagem:**
  - faixa lateral de 16,5 cm em toda a volta, com juntas a cada 1 m;
  - no miolo, ao longo do lado comprido, a sequência clara 125,5 → clara 125,5 → escura 250, que se repete;
  - na largura, colunas de cerca de 125,5 cm.
- **Juntas:** plásticas escuras de 4 mm. As juntas de mercado para piso têm cerca de 3 mm de espessura, por exemplo a [junta plástica 17 × 3 mm](https://orcamentor.com/insumo/3671/) da composição [SINAPI 104162](https://orcamentor.com/composicao/104162/).
- **Grãos:** como o desenho depende do contorno, a textura é por objeto, de até 2048 px no lado maior. Os grãos vêm de uma 2ª textura de 40 cm repetida e multiplicada no shader (`onBeforeCompile`), por isso ficam nítidos mesmo num corredor de 30 m.

### Cache
- Texturas marcadas com `userData.compartilhado`, para o motor não descartá-las.
- Até 10 texturas por objeto em LRU. O canvas fica guardado, então uma textura descartada que ainda esteja em uso é reenviada à GPU.
- O caminho antigo do motor (`_getProceduralFloorTexture`, caixa com UV de 0 a 1) também reconhece os novos desenhos.

## 3. Teste (Chromium headless)
- O PC foi criado com `app.ops.object.add('pc_casa_preto')`:
  - validação ok;
  - 16 portas;
  - no 3D, as partes frente, carcaça, traseira, DVD, adaptador e cabos SATA;
  - nenhum erro de shader.
- Os 5 pisos usaram os materiais novos (`material.userData.piso263`). Nas capturas, o cesteiro mostrou os filetes em cata-vento, a manta a faixa marinho e o granilite as placas claras e escuras com a faixa lateral.
