# 240. Árvore de escolhas, links do pedido, materiais de bloco (PBR) e mira/raycaster (365ª rodada, lote 9)

## Árvore de escolhas do assistente (Construtor de extensões)
- Sistemas de chamados organizam o "O quê" como árvore de categorias: no GLPI são as "Categorias ITIL" em árvore (pai › filho); no Znuny/OTRS, Serviços com hierarquia ("Pai::Filho") e SLAs; o ServiceNow usa "Catálogo › Categoria › Item". Nos três o editor de árvore é o padrão: recolher/expandir, renomear no lugar, acrescentar filho, arrastar para reordenar ou mudar de pai.
- Boas práticas de editores de árvore (padrões de acessibilidade de "treeview" e editores de esboço como Workflowy): uma linha por nó com recuo; seta ▸/▾ só em quem tem filhos; Enter cria o irmão de baixo; Backspace num nome vazio apaga; setas ↑/↓ andam entre linhas; Ctrl+↑/↓ move; desfazer (Ctrl+Z).
- Arrastar: indicador de onde cai (linha em cima/embaixo = antes/depois, realce = dentro). Para não deixar a árvore torta, só se solta no MESMO nível (um serviço só vai para dentro de outra categoria, uma categoria para outra área).
- O caminho do item em foco ("📍 Unidade › Prédio › Ambiente › Posto › TI › Hardware › Computador não liga › Serviço › Descrição") mostra como a pessoa vai ver no assistente — resolve o "problema de ordem e de opções".
- Modelo clássico: o "O quê" são as listas da Especificação, uma por tipo de equipamento (a lista que aparece depois do Posto de trabalho); modelo dois eixos: o catálogo Área › Categoria › Serviço. Os dois são editados na mesma árvore; "Passos a mais" (Passo › Opção) também.

## Link do botão "Solicitar serviço"
- O link pode ser **direto** (https://…) ou **relativo**, resolvido como o navegador faz (URL relativa à página onde o assistente está aberto: "/caminho" vai à raiz do site, "../x" sobe uma pasta, "?id=3" troca só a consulta). {titulo} vira o nome do serviço codificado para URL.
- Esquemas perigosos (javascript:, data:, vbscript:) são recusados e o botão volta ao link da página.

## Materiais de bloco (fluxo PBR metal/roughness)
- No sombreamento físico (o MeshStandardMaterial do three.js segue o modelo metal/roughness do glTF), cada material é cor de base + **metalness** (0 = dielétrico: pedra, concreto, borracha; 1 = metal puro) + **roughness** (0 = espelho, 1 = totalmente fosco). Metal tem reflexo da cor do próprio metal; dielétrico, reflexo branco fraco (~4%).
- Valores usados (faixas comuns em bibliotecas de materiais PBR): aço inox polido 0,05–0,1; aço escovado 0,3–0,4 com riscos numa direção (anisotropia imitada pela textura de listras); **alumínio anodizado**: a cor fica numa camada de óxido poroso tingida e selada, por isso é acetinado (0,3–0,4) e um pouco menos "metal" (0,8–0,9); cobre e latão polidos 0,15–0,2; ferro fundido áspero 0,8–0,9 com granulado; aço corten (ferrugem estável, quase dielétrico) 0,9; concreto aparente 0,95 com poros e marcas de fôrma; granito polido 0,1–0,2 salpicado (quartzo, feldspato, mica); mármore 0,2 com veios; borracha 0,95; vidro jateado translúcido 0,5.
- Os blocos de um mesmo material continuam numa malha fundida (as faces encostadas somem), agora com o material do acabamento — um desenho por material.

## Mira / raycaster
- A mira deve testar as **malhas visuais** (o que se vê) e não a caixa de colisão, que é da física: caixas e "hitboxes" invisíveis ficam fora do raycaster (fica só a peça invisível "só de clique" dos objetos feitos de linhas).
- Câmera **dentro** da caixa de um objeto grande (debaixo de uma árvore, dentro de uma igreja assada): o teste raio × caixa devolvia a SAÍDA da caixa, que quase sempre fica antes do objeto mirado — o objeto em volta "roubava" o clique. Dentro da caixa, ela não conta; só um impacto numa malha de verdade do objeto vale.
- Tufos de grama: não nascem dentro da planta das construções (caixa de chão ≥ 2,5 m² e ≥ 1,8 m de altura) nem nas salas com piso.

## Rodapé: reordenar com FLIP
- FLIP (First, Last, Invert, Play — Paul Lewis): mede as posições antes, muda a ordem no DOM, aplica a diferença como transform e anima até zero — os vizinhos deslizam para o lugar novo em vez de pular.
