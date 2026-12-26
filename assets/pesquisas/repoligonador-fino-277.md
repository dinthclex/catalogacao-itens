# 277. Reduzir polígonos sem abrir buracos: do bloco ao original, um triângulo por vez (377ª rodada)

Usada em `js/repoligonador-fino-377.js` (Repoligonador da Apresentação e das Propriedades; lista do nível de detalhe).

## O que foi lido
- Hoppe, "Progressive Meshes" (1996, https://hhoppe.com/pm.pdf): a malha vira uma lista de junções de aresta (*edge collapse*), da mais barata para a mais cara; guardar a lista dá qualquer quantidade de triângulos entre o mínimo e o original.
- Garland, tese sobre simplificação por quádricas (https://www.cs.cmu.edu/~garland/thesis/thesis-onscreen.pdf): o custo de juntar dois vértices é a soma das distâncias ao quadrado até os planos em volta; planos extras, em pé sobre a beira, seguram as bordas abertas.
- Lindstrom e Turk, "Memoryless simplification" (https://faculty.cc.gatech.edu/~turk/my_papers/memless_vis98.pdf): custo medido na malha atual, sem guardar a história.
- meshoptimizer, README (https://github.com/zeux/meshoptimizer): a quantidade pedida **não é garantida**, porque a topologia impede algumas junções; a opção *Permissive* junta através das costuras de textura e normal; a malha precisa estar soldada.
- Unreal, `MeshReductionSettings` (https://dev.epicgames.com/documentation/en-us/unreal-engine/python-api/class/MeshReductionSettings?application_version=5.1): porcentagem de triângulos **e** de vértices, desvio máximo, solda, ângulo duro, peso da silhueta, do sombreado e da textura, simetria.

## Causa do buraco na esponja de banho
O cálculo antigo aceitava a opção *Permissive* em qualquer passo: dois lados de uma costura de textura eram juntados em pontos diferentes, e a emenda abria. Além disso, para chegar perto da quantidade pedida, juntava peças de dois passos de erro diferentes. Resultado medido: 338 triângulos com 26 arestas abertas que não existiam, e nada abaixo de 199.

## Como ficou
- Cada peça solta tem a sua lista de junções, calculada uma vez (5 a 434 ms no navegador de teste). O controle percorre a lista: a quantidade pedida é a obtida, um triângulo por vez.
- Uma junção só é aceita se: a vizinhança dos dois vértices coincide só nos dois triângulos da aresta (condição de ligação, que impede buraco e dobra); nenhuma face vira do avesso; os dois lados de uma costura andam juntos.
- Bordas que já eram abertas recebem um plano em pé, para não encolher.
- A lista para quando a superfície se afastaria mais de 9 % do tamanho da peça. Nesse ponto, peça parecida com caixa vira uma caixa fechada de 12 triângulos; peça miúda some; peça que abre, gira ou se usa nunca some.
- Aparece na tela o maior desvio em milímetros e o mínimo possível sem perder a forma.

## O que foi conferido
Dezessete objetos (esponja, penca de bananas, cadeira, xícara, motocicleta, carro, piano, torneira, planta, impressora, vaso, livro, tapete, motor, torre, monitor de tubo e trem): nenhuma aresta aberta nova em nenhum nível. Esponja: 728 → 364, 146, 73 e 22 triângulos.

## O que é escolha ou não foi conferido
- Os 9 % de desvio, os 15 % de tamanho para uma peça sumir e os 7 % para virar caixa foram ajustados olhando os 17 objetos.
- O tapete é plano: pula de 1.596 para 12 triângulos, porque nada se perde no meio do caminho.
- Malhas com mais de 36 mil triângulos passam antes por uma redução rápida, sem a opção que abria as emendas.
- O manual do Blender (modificador *Decimate*) e o UnityMeshSimplifier foram só localizados, não lidos.
