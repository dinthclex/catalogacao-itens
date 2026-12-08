# 197 · [360ª, lotes A e B] Mapa 2D, união das paredes, cotas de compensação, telhado avulso, meia-tesoura, pilar de tijolos

## 1. Ordem de impressão no mapa 2D (a parede vermelha "por baixo")
- **O que acontecia:** o desenho do quadro ia **por tipo** — primeiro todas as paredes (de todas as camadas), depois todos os objetos
  (pisos, vigas, pilares…), depois portas e janelas. A ordem das camadas só valia *dentro* de cada tipo. Uma parede numa camada de cima
  ficava, portanto, embaixo dos pisos/vigas das camadas de baixo — e, como piso e laje cobrem área grande, a parede parecia "fraca".
- **Correção:** as paredes das camadas que estão **acima** da camada mais alta com objetos vão para uma tela à parte (offscreen) e são
  compostas **depois** dos objetos; os objetos que estão em camadas acima das paredes também vão depois. Resultado: vale a ordem da lista
  de Camadas (índice 0 = topo), sem perder o desenho em lote (as paredes continuam numa única composição por camada, sem o escurecimento
  nas quinas).

## 2. Paredes que "se uniam sozinhas"
- **Causa:** a união pelos vértices era **implícita**: duas paredes com o vértice no mesmo ponto e "compatíveis" (mesma altura, mesmo
  piso) eram consideradas unidas, a menos que houvesse `separa326` (o "Não unir"/"✂ Desunir"). Esse registro guarda **ids**: ao colar,
  ao recriar a parede (desfazer/refazer, reedição da cadeia) ou ao trocar a parede por outra igual, o id mudava e a separação se perdia —
  a parede voltava a "se unir".
- **Agora:** cada mapa passa a ter `uniaoExplicita360`. Na primeira abertura, as uniões que valiam são **gravadas** (`uniao326`) e, dali
  em diante, só há união quando ela está gravada: carregar, colar, encostar uma parede nova em outra **não** une. A continuação do traço
  (a parede seguinte começa onde a anterior acabou, no mesmo desenho) une, e o "Unir" da janela/arraste continua unindo.
- O clique simples (Selecionar) seleciona **só a parede clicada** (antes: a cadeia inteira); ⛓ no cabeçalho ou Alt + clique seleciona a
  cadeia. Assim é possível editar uma parede ligada às outras sem levar as outras junto.

## 3. Cotas: compensação de simetria, EQ e TÍP. (Trena)
- Na cotagem (ABNT NBR 10126 — *Cotagem em desenho técnico*; ISO 129-1), cotas **iguais** podem ser indicadas por "EQ" em vez do valor,
  e a cota que se repete em vários pontos iguais pode levar "TÍP." (típica). Elementos **simétricos** são cotados a partir do eixo de
  simetria (traço-ponto) — a metade não cotada é igual à cotada.
- **Medida de compensação (de simetria):** é a cota que "fecha" uma série para que o conjunto fique simétrico em relação a um eixo —
  ex.: num vão de 3,00 m com uma janela de 1,20 m centrada, as compensações são (3,00 − 1,20) / 2 = 0,90 m de cada lado. Ela não é uma
  medida "livre": muda quando o vão ou a peça do meio mudam. Por isso, no app, a subbandeira **"◫ Compensação de simetria"** desenha a
  linha **tracejada** e o selo ◫ antes do valor, sem cor nova (só 3 marcas: ◫ simetria, = EQ, TÍP. típica), para não brigar com as
  cores que já identificam as bandeiras.

## 4. Telhado avulso (ex-"Casa do robô (Telhado)")
- Termos: **água** = cada plano inclinado do telhado; **cumeeira** = a aresta alta onde duas águas se encontram (com a capa de telhas por
  cima); **oitão** = a parede/fechamento triangular da ponta; **terça** = a viga que corre ao longo do telhado, embaixo das telhas;
  **beiral** = a parte que avança além da parede.
- O modelo antigo punha os panos de telha com o centro no plano dos oitões (metade da telha "dentro" da madeira → z-fighting) e os oitões
  passavam da projeção. Agora cada pano apoia **por cima** dos oitões (3 mm acima do plano), a terça fica embaixo, os oitões ficam dentro
  da projeção e o beiral só desce. No 2D: 2 águas = cumeeira tracejada + setas das águas; 1 água = linha alta grossa + setas para a baixa;
  cônico = setas radiais.

## 5. Tesoura de uma água (meia-tesoura)
- Usada quando o telhado de uma água apoia numa parede mais alta de um lado: **linha** (horizontal), **perna** (a peça inclinada, que leva
  a água), **montante** na ponta alta e montantes + diagonais entre eles (como na Howe). A inclinação: i = altura / vão (30 % ≈ 16,7°).

## 6. Pilar de tijolos (tijolo de 6 furos) e revestimento parcial
- Bloco cerâmico de vedação de 6 furos (NBR 15270): 9 × 14 × 19 cm (largura × altura × comprimento), furos paralelos ao comprimento.
  Num pilar em amarração, cada fiada mostra numa face o **lado comprido** e a **ponta com os 6 furos**; na fiada de cima a ordem inverte —
  as pontas furadas aparecem alternadas nas quinas. A textura começa na quina esquerda de cada face; "Deslocar" ajusta.
- Revestimento parcial (faces escolhidas, início/fim em altura): placas finas por cima das faces escolhidas, com a mesma textura; a peça
  de concreto continua igual. Espessura 0 = placa de 1 mm (só a textura, sem engrossar a peça).

## Fontes
- ABNT NBR 10126 — Cotagem em desenho técnico (cópia de estudo): https://pt.slideshare.net/slideshow/nbr-10126-cotagem-em-desenho-tecnico-1987/11828741
- UFRGS — Cotagem: https://www.ufrgs.br/destec/wp-content/uploads/2020/07/5-COTAGEM.pdf
- USP — Cotas (DTMI aula 5): https://edisciplinas.usp.br/pluginfile.php/4310361/mod_resource/content/0/DTMI_aula05_cotas.pdf
- NBR 15270-1 (blocos cerâmicos): https://professor.pucgoias.edu.br/SiteDocente/admin/arquivosUpload/17827/material/NBR_15270_1_2005.PDF
- SINAPI — Estrutura e trama para cobertura: https://www.caixa.gov.br/Downloads/sinapi-cadernos-tecnicos/SINAPI-CT-ESTRUTURA-E-TRAMA-PARA-COBERTURA.pdf
- USP — Coberturas (resumo): https://edisciplinas.usp.br/pluginfile.php/3383982/mod_resource/content/0/2017%20Coberturas%20-%20Resumo.pdf
