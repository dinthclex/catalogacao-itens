# 170 — [352ª] PDF no navegador, energia dos aparelhos, teste de hardware, pilhas, tela elétrica, porta antipânico, móveis medidos e o cenário do IF

## PDF sem servidor (documentação, Escritório e PCs)
- **jsPDF 2.5.2** (MIT):
  - Um arquivo UMD (`lib/jspdf.umd.min.js`, ~360 kB). Carrega sob demanda com `<script>` e funciona em file:///.
  - Texto, quebra de linha (`splitTextToSize`), páginas e imagens (JPEG/PNG em dataURL). Foi o escolhido.
- **pdf-lib** (MIT): ótimo para editar PDFs que já existem, mas a montagem de texto corrido é toda manual.
- **pdfmake** (MIT): descreve o documento em JSON. Com as fontes embutidas passa de 1 MB.
- **`window.print()`**: depende do diálogo do sistema e não gera arquivo em celular.
- **Limitação**: as fontes padrão do PDF (Helvetica/Times) só têm o conjunto WinAnsi. Por isso os emojis saem e os acentos do português ficam.

## Energia (gabinete, monitor, impressora, projetor)
- Equipamento de mesa usa o cabo de força NBR 14136 (2P+T).
- Alguns aparelhos ligam sem cabo visível, por exemplo um projetor de teto ligado direto na instalação. Para isso existe a marcação "liga sem cabo", por objeto ou para o mapa todo.
- Os projetores de mapas antigos foram marcados automaticamente, uma única vez.

## Teste de hardware (1ª execução)
- **O que é medido**:
  - fps em 3,5 s, com a mediana e o pior 10 %;
  - nome da placa (`WEBGL_debug_renderer_info`);
  - núcleos (`hardwareConcurrency`), memória (`deviceMemory`), se é celular e o DPR.
- **Faixas**:
  - básica: render por software (SwiftShader, llvmpipe), Intel HD antigas, Mali/Adreno de entrada;
  - média;
  - potente: RTX, GTX 10xx+, Radeon RX, Apple M, Arc.
- O resultado fica no IndexedDB e só é refeito depois das Configurações de fábrica.

## Pilhas e baterias (IEC 60086-2 / ANSI C18)
| Nome | IEC | Medidas (mm) | Tensão |
|---|---|---|---|
| AAAA | LR61 | Ø 8,3 × 42,5 | 1,5 V |
| AAA (palito) | LR03 | Ø 10,5 × 44,5 | 1,5 V |
| AA (pequena) | LR6 | Ø 14,5 × 50,5 | 1,5 V |
| C (média) | LR14 | Ø 26,2 × 50,0 | 1,5 V |
| D (grande) | LR20 | Ø 34,2 × 61,5 | 1,5 V |
| N | LR1 | Ø 12 × 30,2 | 1,5 V |
| 9 V | 6LR61 | 26,5 × 17,5 × 48,5 (terminais de pressão a 12,7 mm) | 9 V |
| 4,5 V quadrada | 3LR12 | 62 × 22 × 67 (lingüetas de latão) | 4,5 V |
| CR2032 / CR2025 | — | Ø 20 × 3,2 / 2,5 | 3 V (lítio) |
| LR44 (AG13) | — | Ø 11,6 × 5,4 | 1,5 V |
| 18650 | INR18650 | Ø 18,6 × 65,2 | 3,6–3,7 V (íon-lítio) |
| CR123A | CR17345 | Ø 17 × 34,5 | 3 V (lítio) |

- O polo + saliente das cilíndricas tem de Ø 3,8 × 0,8 mm (AAA) a Ø 9,5 × 1,5 mm (D).
- A marca dos rótulos é fictícia ("Voltara").

## Tela de projeção elétrica
- O motor tubular fica dentro do estojo. O controle de parede tem 3 teclas (sobe, para, desce), e há fim de curso nos dois extremos.
- A velocidade foi pedida pelo usuário: **5 cm/s** (regulável no painel). Uma tela de 1,5 m leva 30 s para descer inteira.
- O som é o de um motor de passo, sintetizado com Web Audio:
  - onda quadrada na frequência dos passos, com rampa de aceleração de 110 Hz até ~470 Hz;
  - passa-faixa em ~950 Hz;
  - um "tique" grave dos passos (dente de serra a 1/4 da frequência, passa-baixa).

## Porta antipânico / corta-fogo
- **NBR 11785**: a barra antipânico abre empurrando no sentido da fuga, com acionamento entre 0,90 e 1,10 m do piso.
- **NBR 9077**: a porta da saída de emergência abre no sentido do fluxo, com mola aérea (fechamento automático).
- **NBR 13434-2**: a placa S12 "SAÍDA" tem letras brancas sobre fundo verde e é fotoluminescente.

## Móveis com as medidas do usuário
Mesa 37 (90 × 60, conjuntos de 2 e de 4 com calha em U e divisória em T), Mesa 38 (redonda Ø 179,3), Armários de madeira 5 e 6. As contas (rebaixo do tampo, folgas, posição dos pinos nas tábuas de junção) estão nos comentários de `js/objetos/od-mobiliario-352.js`. Duas medidas foram estimadas, e o comentário diz isso:
- a posição da lateral em relação ao fundo da mesa;
- a posição dos rasgos da divisória.

## Cenário do IF (lote E) — desempenho
- **Mapa**: `IF-mapa — cenário 352`, gerado de uma cópia do IF-mapa.json por `assets/tools/cenario-if-352.py`.
- **Tamanho**: ~19,8 mil objetos, dos quais ~7,8 mil são cadeiras universitárias.
- **Navegador de teste**: sem placa de vídeo (SwiftShader, render por software). O fps absoluto dele não representa um PC com placa. Por isso o que vale são as **chamadas de desenho** e os **triângulos**, mais o fps relativo.

  | Config. | Sala de aula (43 124, piso 2) | Salão do 43 136 |
  |---|---|---|
  | Faixa básica, 25 m | 0,9 fps · 1 646 chamadas · 3,55 M triângulos | 3,0 fps |
  | "Cenário grande", 25 m (móveis no LOD) | 8,6 fps · 393 chamadas · ~7 mil triângulos | 8,6 fps · 650 chamadas |
  | "Cenário grande", 50 m | 4,3 fps · 2 753 chamadas | 7,5 fps |

- **Referência**: esse mesmo navegador dá 6–15 fps num mapa de 13 objetos.
- **Conclusão**: com o perfil "🏫 Cenário grande" a carga por quadro fica na ordem de um mapa pequeno: < 700 chamadas e < 100 mil triângulos. Em PCs com placa de vídeo isso cabe com folga em 20 fps.
- **Distância de renderização**:
  - 25 m é o limite escolhido. Do meio do maior salão (43 136, 17 × 45 m), o ponto mais longe está a ~24 m, então a sala inteira aparece.
  - Com 50 m, as chamadas de desenho triplicam numa sala de aula. Isso acontece porque não há oclusão por paredes: as salas vizinhas também são desenhadas.
