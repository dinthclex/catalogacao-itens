# 241. Programação dos robôs, renders em lote da Galeria e travadas cíclicas do 3D (365ª rodada, lote 10)

## Programar robôs sem se perder (UX)
- Ferramentas de programação de robôs para quem não é programador (Blockly/Scratch, LEGO SPIKE, os apps de aspiradores robô, o "Teach pendant" de robôs industriais) seguem três ideias: **mostrar o mapa e o robô ao vivo** ao lado do programa, **deixar a pessoa apontar no mapa** ("vá até aqui", "limpe esta área") em vez de digitar coordenadas, e **trechos nomeados reaproveitáveis** (rotas/zonas com nome e cor).
- Janelas longas se organizam em **seções recolhíveis** (padrão "accordion"/<details>), com "recolher tudo/abrir tudo" e o estado lembrado entre aberturas — o que não está em uso não ocupa a tela.
- Trajetos nomeados ("Ronda", "Corredor") são listas de pontos desenhadas com cliques; a tarefa só aponta para o trajeto (id), então editar o trajeto atualiza todas as tarefas que o usam. Voltas e "ida e volta" (inverso) são parâmetros da tarefa.
- Sequências passo a passo (ir, falar, girar, esperar, percorrer trajeto, outra tarefa, base, **repetir N vezes**) com ↑/↓ para reordenar, como nos blocos do Scratch.
- "O que o robô vê": renderização da cena a partir da cabeça do robô num alvo fora da tela (render target) a poucos quadros por segundo, lida para um canvas 2D. Os pixels lidos estão em espaço linear e precisam da conversão para sRGB.
- Programas de exemplo prontos (ronda, limpeza de sala, andar inteiro, patrulha com paradas, recepção, rede de caminhos) ensinam mais do que um manual.

## Galeria: miniaturas em lote
- Motores de jogo e programas 3D geram miniaturas em fila e em lote: o Unity (AssetPreview) e o Godot (EditorResourcePreview) geram as previews numa fila de fundo, poucas por quadro, priorizando o que está visível; o Blender gera as miniaturas da Asset Browser em segundo plano.
- O custo de uma miniatura isolada é dominado pelo que se repete: montar a cena, compilar os shaders, ajustar a câmera e ler o quadro. Montando **uma cena com vários objetos** (aqui 4), compilando uma vez (compileAsync) e só trocando qual objeto está visível, o custo por objeto caiu de ~210 ms para ~67 ms (≈3×, medido no renderizador por software).
- Prioridade: primeiro as linhas visíveis (do centro para fora), depois as vizinhas alternando abaixo/acima, depois os cartões escondidos pela busca, por último os pesados e os "sob demanda" — esses só quando a pessoa para de rolar.
- Linhas de altura variável: para saber quais linhas a câmera vê, busca binária nos topos das linhas (não dá para dividir a rolagem por uma altura fixa).
- Grade responsiva: número de colunas = largura útil ÷ (largura mínima do cartão + espaço), limitado a 1–4; observado com ResizeObserver.

## Travadas cíclicas ("fluido por alguns quadros, depois trava")
- Padrão típico de **coleta de lixo** (GC) do JavaScript: objetos e arrays criados a cada quadro enchem a "geração nova" do V8, e a coleta periódica para tudo por alguns milissegundos (o Scavenge é rápido, mas a coleta maior, Mark-Compact, pode levar dezenas de ms). A recomendação dos guias de desempenho de jogos em JS é **não alocar no laço do quadro**: reaproveitar vetores, pilhas e arrays de saída.
- Medido com a câmera andando: 4,83 MB/s de memória nova (uma coleta a cada 2–3 s). Os maiores alocadores: a busca do ponto mais próximo da colisão (vetores novos por triângulo), a pilha da árvore de colisão, a captura de pilha do "segundo plano" e o recálculo do orçamento de objetos. Depois das correções: ~2,7 MB/s (≈45 % menos) e menos coletas.
- **Transparentes de dupla face**: o three.js desenha transparente + DoubleSide em duas passadas (verso e frente) e marca o material como alterado duas vezes por desenho, o que recalcula os parâmetros do programa (getParameters/getProgramCacheKey) todo quadro. Com `material.forceSinglePass = true` o material é desenhado numa passada só, sem esse custo; a diferença visual é pequena em vidros finos e folhas.
- Outras fontes periódicas: decisão das sombras oscilando (agora só muda depois de 1,5 s pedindo a mesma coisa — histerese), recálculo do orçamento de objetos a cada segundo (agora reaproveitado enquanto a cena não muda) e compilação de shaders quando um material novo entra em vista (aparece como "shaders novos" no medidor).
- Medidor de fluidez: tempo de quadro típico (mediana), percentil 95 e pior, "picos" (quadro > 2× o típico), memória nova por segundo e número de coletas (pela queda do usedJSHeapSize) — o mesmo que os perfis de desempenho mostram, sem abrir as ferramentas do navegador.
