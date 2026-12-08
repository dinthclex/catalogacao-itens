# 169 — [351ª] Nível de detalhe (meshoptimizer / SimplifyModifier), projetor recebendo a imagem por cabo, janelas sempre por cima e o resto da rodada

## Simplificação de malha
- **SimplifyModifier do three.js**:
  - É um módulo ES (`examples/jsm/modifiers/SimplifyModifier.js`). O app é JavaScript global sem build e roda em file:///, então não consegue carregar esse módulo.
  - O algoritmo dele (custo por aresta, de Stan Melax) não pondera cor nem textura. Em peças pequenas e finas (pé do monitor, teclas) tende a rasgar a forma.
- **meshoptimizer** (Arseny Kapoulkine, licença MIT):
  - Tem um simplificador por erro quadrático (*quadric error metrics*, Garland & Heckbert 1997), mais o `simplifySloppy`.
  - O pacote npm traz um `meshopt_simplifier.js` com o WebAssembly embutido em base64. Sem o `export` final e com `window.MeshoptSimplifier`, funciona em file://. Assim foi feito em `lib/meshopt_simplifier.global.js`, com a licença ao lado.
  - Parâmetros usados:
    - `simplify(índices, posições, 3, alvo, erro, ['Prune'])`. *Prune* tira componentes soltos pequenos, e o *erro* é relativo ao tamanho da malha.
    - Com erro 1 + Prune, o pé do monitor sumia. Por isso o erro sobe com o nível: 0,012 + v·0,07.
    - `Permissive` só entra como reserva, quando a malha não reduz (costuras de UV e normais travam as arestas).
    - Antes de simplificar, os vértices são soldados por posição (0,1 mm) e cor. Assim cada peça vira uma malha fechada e o simplificador consegue reduzir.
- **Níveis "pelo formato"**:
  1. Leve.
  2. Médio.
  3. Silhueta.
  4. **Blocos principais**: cada peça conectada vira a sua caixa, as maiores primeiro, e as contidas noutra saem. É o nível antes da caixa: um monitor vira tela + pé + base.
  5. Caixa: impostor com as cores reais assadas. A caixa usa a largura e a profundidade do MAIOR bloco e a altura total, então o monitor fica com a caixa fina, da espessura da tela.
- **Antes da simplificação, menos detalhe na fonte**:
  - Do nível 0,5 em diante, as peças (`ObjDet.Pecas`) são montadas sem cantos arredondados e com menos segmentos.
  - Peças menores que 6 mm (parafusos, LEDs) não entram.
  - É o "monitor que tem centenas de faces por conta de cantos arredondados pode deixar os arredondamentos".
- **Desempenho medido (IF-mapa, aba O, camada gabinetes, 16 pc_laboratorio)**:

  | Medida | Antes | Depois |
  |---|---|---|
  | 3D pronto | 8,8 s | 3,9 s |
  | Gabinetes | apareciam ~1 a cada 1,5 s | 64 objetos leves de uma vez (1 648 triângulos no total) |

  - Um único modelo leve por tipo/modelo/cor/medidas é compartilhado por todos os objetos iguais.
  - O detalhe entra perto (1,5 m), dentro do objeto, com a ficha aberta, no "Acessar o PC" ou ao clicar/apertar E.

## Projetor recebendo a imagem do PC por cabo
- **Projetores de sala**:
  - Entradas: HDMI (1 ou 2) e VGA ("computador"), atrás, com a entrada de força IEC.
  - A entrada é escolhida por FONTE (*source*) no controle. Sem sinal, mostram a tela azul "Sem sinal" com a entrada atual.
- **Cabo até o teto**: cabos HDMI passivos de instalação chegam a 10–15 m. VGA de boa qualidade também passa de 10 m. O limite de 5 m/3 m do simulador é de cabo de mesa, então para o projetor ficou 15 m.
- **Efeito de projeção**:
  - Preto levantado: a lâmpada vaza luz, o contraste nativo de projetores 3LCD/DLP de sala fica entre 2 000:1 e 15 000:1, e a imagem nunca é preta na parede.
  - Centro mais claro (*hot spot*) e queda de brilho nos cantos (uniformidade de 80–90 % nas fichas técnicas).
  - Leve desfoque de lente.
  - Keystone: trapézio quando a imagem não está alinhada (a correção leva a 0).
- **Implementação**:
  - O desenho é o mesmo do monitor (`PCSim3D.pintarTela`): POST, menu de boot, carregando e a área de trabalho viva (`PCSessao.foto`).
  - A imagem vai para a textura da projeção já existente. O feixe aditivo da lente até os cantos da imagem continua.

## Janelas sempre por cima
- **Causa**: o z-index é decidido por camada de empilhamento. Cada janela do app tinha um número fixo, escolhido na rodada em que foi feita:
  - Anotador: 10 070.
  - Fantasma do cartão nas Dicas personalizadas: 100 000.
  - Documentação: 2 147 483 000.
  - Apresentação: 2 147 483 602.
  - O maior valor aceito é 2 147 483 647 (inteiro de 32 bits com sinal).
- **Regra única** (`js/ajustes-351.js`):
  - Um `MutationObserver` no `<body>` vê a janela nova (ou a mesma que reaparece). Se ela nasceria atrás de uma janela visível, sobe para logo acima da mais alta.
  - Clicar traz para a frente, exceto fundos de tela cheia.
  - Perto do limite, renumera mantendo a ordem.
  - Ficam fora: sessões estacionadas fora da tela e `data-sem-topo`.

## Outros itens
- **Desenho**:
  - O formato por TRECHO usa o que o navegador já sabe aplicar numa seleção (`execCommand` bold/italic/underline/foreColor com `styleWithCSS`). Depois guarda o resultado lendo o estilo calculado de cada pedaço (`getComputedStyle`).
  - O `execCommand` é marcado como obsoleto, mas continua nos navegadores. Sem ele, volta ao formato por linha.
- **Mesclar com a de baixo com colunas diferentes**:
  - A área mesclada é alargada até a primeira divisa comum às duas linhas.
  - As sobras à esquerda e à direita viram grades de 2 sub-linhas, cada uma com as próprias colunas, como no "mesclar e centralizar" de planilhas com células já divididas.
- **PC da tela**:
  - Fica salvo no `localStorage` (cerca de 5 MB por origem nos navegadores; limite próprio de 4,5 MB, com aviso).
  - Pode ser "ligado" numa porta de um switch do mapa. Só recebe IP se o switch tiver saída, direta ou por outro equipamento.
- **Pré-carga dos setores**: "carregar" (padrão: monta e não desenha) × "carregar e desenhar" (desenha atrás da câmera, então projeta sombra e aparece em reflexos, ao custo de mais chamadas de desenho).

## Fontes
- meshoptimizer — https://github.com/zeux/meshoptimizer (README: *Simplification*, `simplify`, opções `LockBorder`, `Prune`, `Permissive`) e https://www.npmjs.com/package/meshoptimizer
- three.js — SimplifyModifier: https://threejs.org/docs/#examples/en/modifiers/SimplifyModifier e o arquivo local `C:\Users\PC\Desktop\three.js\SimplifyModifier.js` (r187)
- M. Garland, P. Heckbert, "Surface Simplification Using Quadric Error Metrics", SIGGRAPH 1997 — https://www.cs.cmu.edu/~garland/Papers/quadrics.pdf
- S. Melax, "A Simple, Fast, and Effective Polygon Reduction Algorithm", Game Developer, 1998 (algoritmo do SimplifyModifier)
- MDN — z-index e contexto de empilhamento: https://developer.mozilla.org/pt-BR/docs/Web/CSS/z-index · https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_positioned_layout/Understanding_z-index/Stacking_context
- MDN — MutationObserver: https://developer.mozilla.org/pt-BR/docs/Web/API/MutationObserver
- MDN — document.execCommand (obsoleto, ainda suportado): https://developer.mozilla.org/en-US/docs/Web/API/Document/execCommand
- MDN — CanvasRenderingContext2D.filter: https://developer.mozilla.org/en-US/docs/Web/API/CanvasRenderingContext2D/filter
- MDN — Web Storage (limites por origem): https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API/Using_the_Web_Storage_API
- HDMI Licensing — perguntas frequentes sobre comprimento de cabo: https://www.hdmi.org/spec/hdmi2_1 (cabos passivos de categoria 2 até ~10–15 m conforme a bitola)
- Epson — calculadora de distância de projeção e conceitos (razão de projeção, keystone, uniformidade): https://epson.com/projector-distance-calculator
