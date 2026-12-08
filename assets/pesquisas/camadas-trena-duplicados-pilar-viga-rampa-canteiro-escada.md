# Pesquisa 68 — 255ª rodada (19/10/2026)

Camadas por aba, trena, duplicados, seleção ao arrastar, colar na mesma posição, apontamento no ESC e no voo da busca, montagem do cenário em segundo plano, pilar e viga com itens individuais, rampa, canteiro de pedra grês, patamar e parte de baixo da escada.

## 1. Janela Camadas (escopo da aba/pasta)
- A rolagem pulava ao clicar numa camada: o desenho base (lista plana) reaplicava o `scrollTop` numa lista mais curta, e o navegador cortava o valor no máximo dela. Agora a rolagem é lida antes, na lista de verdade.
- Abas reordenáveis arrastando: a ordem das abas é a ordem dos filhos do nó raiz, então "Todas" mostra a mesma ordem.
- Escopo dos botões: todos agem só no que está na aba/pasta mostrada. A camada ativa de outra aba fica desativada (opção `camadasDesativarForaDaAba`, padrão ligada). Só em "Todas" ela continua valendo. Continua havendo uma única camada ativa.
- "Mesclar com a camada de baixo" vale para camada, pasta, grupo e aba: junta com o item logo abaixo, no mesmo nível.
- Pasta → aba entra no formato "Árvore (uma camada por linha)".
- Traço azul de encaixe:
  - o espaço vazio abaixo da última linha = depois do último item;
  - a faixa de cima da 1ª linha = antes do 1º item, mesmo que ele seja uma pasta ou aba.
- Trocar a camada ativa refaz o teste de quais objetos estão dentro da área de seleção (camada ativa observável).

## 2. Mapa 2D
- Botão do meio durante um arraste com o esquerdo: um segundo botão apertado não gera `pointerdown` (Pointer Events nível 2, *chorded buttons*), só um `pointermove` com `buttons` mudando. Por isso o pan "acordeado" é tratado no `pointermove`, com âncoras de mundo congeladas.
- Zoom com a roda no meio de um arraste: o ponto de início é guardado em coordenadas do mundo (`_dragStartBruto`). Antes, ele era reconvertido da tela com o zoom novo, e o objeto "fugia" do cursor.
- Snap de limite do mapa (passo da grade de pontos no zoom máximo, ou o valor fixo das Configurações 2D) vale em qualquer zoom, mesmo com o 🧲 desligado.
- Objeto (qualquer tipo) arrastado sem estar selecionado fica selecionado ao soltar. Opção `selecionarAoArrastar2D`.
- ΔX/ΔY no rodapé desde a seleção, na unidade do seletor do rodapé.
- Duplicados (cabeçalho):
  - Critério "mesmo objeto, posição e forma": assinatura arredondada a 0,1 mm / 0,0001 rad.
  - Critério "sobrepostos": teste de eixos separadores (SAT) entre os retângulos girados, com penetração real (encostar não conta), e também as faixas de altura.
  - Alcance: mapa inteiro ou seleção. Em cada grupo fica o mais antigo.
- Colar na mesma posição (Configurações 2D › 🌐 Geral). Desligado, cada eixo é tratado à parte:
  - se a faixa copiada cabe na faixa visível, a coordenada é preservada;
  - se não cabe, ela acompanha o deslocamento da câmera desde a cópia.

## 3. Trena (medida)
- Fantasma (1º ponto, traço, 2º ponto) em bolinha da cor do modo do cabeçalho: amarela `#ffcc4d` para "Conforme a grade", azul `#00e5ff` para "Manual".
- Destaques da caixa de texto: moldura tracejada branca ao passar o mouse, moldura ciano ao selecionar.
- Shift = 15° no "Reposicionar pontas" (arrastar a ponta ou pegar e soltar).
- Bandeira "Medida estimada": linha, pontas e rótulo vermelhos no 2D e no 3D, com "≈" no valor.
- DEL contava a medida duas vezes, porque ela vinha em `_collectSelectedRefs` e no caminho dedicado `medidaIds`. Agora entra só no caminho dedicado.

## 4. Ver em 3D
- Autofoco: o atributo `autofocus` só vale para elementos presentes no carregamento da página (HTML Living Standard, "autofocus"). Por isso o foco é dado por script.
- Salto do apontamento ao ESC e ao clicar de volta: no Chrome, o 1º `mousemove` depois de `requestPointerLock()` (e o último antes de sair) pode trazer `movementX/Y` enorme (deslocamento acumulado do cursor). O filtro descarta saltos na janela pós-lock (160 ms e 3 primeiros eventos) e grava a pose no keydown do ESC.
- Voo da busca: o rumo é fixado na partida. No pouso, `atan2(0, 0)` virava a câmera para +z. A pose final passa a ser a do último quadro desenhado.
- Montagem do cenário: o raio de carga usava o `far` da câmera, que a neblina do clima/hora move o tempo todo. Por isso o cenário era descarregado e remontado com a câmera parada. Agora o raio usa o Fim escolhido, e a reavaliação só acontece com motivo. Opções: quando, a cada quantos segundos/metros, o que montar e o orçamento por quadro.

## 5. Pilar e viga — itens individuais
- Formato único para pilar e viga ("comp" = medida ao longo da peça):
  - volumes `{nome, esp, anc}` por face;
  - aberturas `{dir, larg, comp, desl, anc, girar, yaw, pitch}`;
  - projeções `{comp, larg, prof, desl, anc}` por face.
- Âncora `anc.ref` = `inicio` | `fim` | `meio` | `abertura:<id>:antes|depois`. Assim, mudar a altura do pilar ou mover a abertura leva os itens presos junto.
- Os dois botões de snap encostam na referência mais próxima de cada lado do item (extremidade da peça ou abertura).
- Sólido único por recorte: corpo − entalhes ∪ projeções − aberturas. Faces que se encontram terminam umas nas outras, sem z-fighting.
- Com "Cantos arredondados", as bordas dos volumes levam o mesmo arco. Desligado, as quinas ficam vivas (antes ficava um chanfro fixo de 1,2 cm).

## 6. Rampa (NBR 9050:2020, item 6.6)
- Inclinação: i = h × 100 / c. Limites por segmento:

  | Desnível do segmento | Inclinação máxima |
  |---|---|
  | até 1,50 m | 5 % |
  | até 1,00 m | 6,25 % |
  | até 0,80 m | 8,33 % (no máximo 15 segmentos) |

- Largura ≥ 1,20 m (recomendado 1,50 m).
- Patamares ≥ 1,20 m no início, no fim e entre segmentos.
- Corrimãos dos dois lados, a 0,92 m e 0,70 m, com Ø 3 a 4,5 cm e prolongamento ≥ 30 cm.
- Guia de balizamento ≥ 5 cm.
- Estrutura (fotos "rampa", "início da rampa", "parte de baixo da rampa"): laje sobre vigas de borda (≈ 15 × 30 cm) e vigas transversais (≈ 20 × 40 cm) apoiadas em pilares de 30 × 30 cm. Os pilares podem ficar em cada lado, ser um central ou formar um pilar-parede de lado a lado. Corrimão amarelo Ø 4,5 cm com montantes a cada 1,5 m.

## 7. Canteiro de pedra grês
- Arenito (grês) em blocos de alicerce, com fiadas de 9 a 17 cm de espessura e acabamento rústico (picotado) ou serrado.
- Assentamento com junta de argamassa clara (≈ 1,2 cm), amarração em meia pedra e quinas alternadas por fiada (foto "quina do canteiro").
- Estimado pelas fotos:
  - canteiro alto: 6 fiadas de 30 × 15 × 15 cm;
  - canteiro baixo: 2 fiadas de 60 × 20 × 18 cm.

## 8. Escada — parte de baixo e patamar
- Parte de baixo:
  - **Maciça:** fechada até o piso.
  - **Intradorso liso:** laje inclinada ou placa de fundo, paralela à linha dos degraus. Espessura usual de 8 a 15 cm na perpendicular da laje.
  - **Plissada:** cascata ou escalonada, com a mesma espessura em pisadas e espelhos.
- Patamar (NBR 9050, 6.8): obrigatório a cada 3,20 m de desnível e em mudança de direção, com comprimento ≥ 1,20 m e ≥ a largura da escada.
- Formatos do patamar: reto, em L ou em U.
- Ao ligar o patamar, a pegada é recalculada para manter a pisada dos degraus (espelho 16–18 cm, piso 28–32 cm, 63 ≤ p + 2e ≤ 65 cm).
- Embaixo do patamar: preenchido até o chão ou vão livre, com pilares (quantidade, 1 ou 2 fileiras, seção).
- Fotos de referência: "patamar entre dois lances de escada", "escada (sem preenchimento embaixo dos degraus)".

Mapa de exemplo: `assets/exemplos/mapa-exemplo-255-pilar-viga-rampa-canteiro-escada.json`. Ele tem:
- pilares 41 × 41 com volume extra, abertura e projeção;
- pilar 30 × 30 com duas aberturas, uma girada;
- pilar metálico e pilar redondo com base;
- viga com abertura e projeção;
- escadas maciça, intradorso e plissada, e com patamar reto, em L e em U;
- duas rampas e três canteiros;
- uma trena normal e uma "medida estimada".

### Fontes
- ABNT NBR 9050:2020 — Acessibilidade a edificações, mobiliário, espaços e equipamentos urbanos (itens 6.6 Rampas, 6.8 Escadas, 6.9 Corrimãos).
- [Sienge — Como projetar e calcular uma rampa](https://sienge.com.br/blog/como-projetar-e-calcular-uma-rampa/)
- [Lista de verificação de acessibilidade — Candiota/RS](https://www.candiota.rs.gov.br/wp-content/uploads/2024/04/12.-Lista-de-Verificação-de-Acessibilidade.pdf)
- [PUC Goiás — Escadas (material didático de concreto armado)](https://professor.pucgoias.edu.br/sitedocente/admin/arquivosUpload/17452/material/ESCADA.pdf)
- [UFRN — Estudo comparativo de escadas autoportantes (Mafaldo, 2019)](https://repositorio.ufrn.br/bitstream/123456789/40477/1/EstudoComparativoEscadasAutoportantes_Mafaldo_2019.pdf)
- [NCM 2516.20.00 — arenito (grês)](https://ncm.fazcomex.com.br/25162000-arenito-gres/)
- W3C Pointer Events Level 2 — "chorded button interactions"; HTML Living Standard — atributo `autofocus`.
