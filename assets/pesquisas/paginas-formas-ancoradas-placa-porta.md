# Pesquisa 67 — 254ª rodada (19/10/2026)

Limitações da 253ª resolvidas: editor de texto em páginas reais, formas ancoradas no texto, quebra de linhas na placa e porta 3 afastada da parede.

## 1. Editor de texto em páginas (como o "Layout de impressão" do Word/Writer)
- Cada folha mostra as margens; a linha que passa da margem de baixo continua na folha seguinte enquanto se digita; a quebra de página manual (Ctrl+Enter no Word) força a folha seguinte; a linha de tabela vai inteira para a folha seguinte (como "Permitir quebra de linha entre páginas" desligada) e linhas ligadas por mescla vertical ficam juntas.
- Uma paginação só para editor, "Visualizar", impressão e textura: o motor de textura monta o documento num contêiner oculto com o mesmo CSS e o mesmo paginador e desenha a partir das posições medidas (`Range.getClientRects()`; linha de base = topo + `TextMetrics.fontBoundingBoxAscent`).
- Detalhes de navegador: um único `contenteditable` com espaçadores não editáveis inseridos pelo paginador; quebra no meio do parágrafo com `span{display:block}` (block-in-inline, CSS 2.1 §9.2.1.1); espaço entre parágrafos em `padding` (evita o colapso de margens, CSS 2.1 §8.3.1).
- Limitações: na linha que fecha a folha num parágrafo justificado o texto fica alinhado à esquerda (limite do CSS); uma linha/imagem/grupo de linhas de tabela mais alto que a folha inteira transborda.

## 2. Formas ancoradas (Word: Layout › Posição)
- "Alinhado ao texto" (a forma é um caractere da linha), "Ancorado no parágrafo" (= "Mover com o texto": posição relativa ao parágrafo; desce junto quando o texto acima cresce, inclusive para outra folha) e "Fixo na página" (= "Fixar posição na página"). Formas novas entram ancoradas no parágrafo do cursor; ao arrastar, mudam para o parágrafo onde caíram; documentos antigos abrem com as formas "Fixo na página".
- Quebra de texto "Quadrado / Atrás do texto / Na frente do texto"; o "quadrado" usa `float` com `shape-outside: border-box` (CSS Shapes 1) e contorna por um lado só. Forma "atrás do texto" se seleciona com Alt+clique. Apagar o parágrafo da âncora apaga a forma (como no Word); desfazer traz de volta.

## 3. Placa: ajuste do texto na célula
- "Quebrar linhas" (padrão): por palavra; palavra maior que a célula quebra por letra; a fonte só diminui (todas as linhas juntas) se mesmo quebrado não couber na altura. "Reduzir para caber": uma linha, diminuída até caber. "Uma linha só": sem reduzir, corta o que sobra. Opção por célula e por linha de texto.

## 4. Porta 3 afastada da parede
- Correção do pedido: "os 3,5 cm é a porta afastada da parede. Ela é presa pelos fixadores nas laterais." A porta inteira (molduras 3,5/3 cm + folha) fica 3,5 cm à frente da face da parede; os 3 + 3 fixadores em L (3,8 cm) têm uma aba na parede e a outra atravessa o vão e se funde na lateral da moldura. Campo novo "Afastamento da parede (cm)" (padrão 3,5); o pegador passou a 4 cm da folha (medida usual de puxador; configurável).
- Conferido no Ver em 3D: fundo das molduras a 3,5 cm da face da parede (z 0,110 m contra 0,075 m), aba do fixador encostada na parede (0,076 m).

Mapa de exemplo: `assets/exemplos/mapa-exemplo-254-porta-paginas-formas-placa.json` (parede com as portas 1–3, mural com documento e seta ancorada, placa suspensa, quadro de sinalização e folha com documento de duas páginas).
