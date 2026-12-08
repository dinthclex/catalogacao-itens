# Compilador de cena: fusão por região, PVS por raios, sombra e matrizes congeladas (354ª, lote I)

**Pedido:** "Busque por métodos de geração de mapas otimizados para um cenário fixo específico. [...] Deve haver uma janela de interface para isso [...] BSP, paredes, portais. [...] Tudo que puder ser preparado [...] deve ser feito antes e não em tempo de execução. [...] 'objetoEstatico.matrixAutoUpdate = false;' [...] Sobre a ideia do que a Unity faz de disparar milhões de raios virtuais de dentro de cada célula para descobrir o que é visível, é uma boa ideia".
Também valem os arquivos 'prompt-IA otimização de cenário.txt' e 'prompt-IA-intermediário otimização de cenário.txt'.

## O que as engines fazem (resumo da pesquisa)

| Engine | Visibilidade pré-calculada | Agrupamento |
|---|---|---|
| **Unity** (Umbra) | Divide o espaço da câmera em *view cells*. No bake, descobre de cada célula o que é visível e grava num arquivo. No jogo, só consulta a célula da câmera. Parâmetros: *Smallest Occluder*, *Smallest Hole*, *Backface Threshold*. | *Static batching*: malhas estáticas do mesmo material viram uma. |
| **Unreal** | *Precomputed Visibility Volumes*: as células são geradas sobre o chão onde o jogador anda e é gravada uma tabela de bits por célula. No jogo, ela substitui a oclusão dinâmica dos objetos estáticos. | HLOD: grupos de malhas próximas fundidas. |
| **CryEngine** | *VisAreas* (volumes fechados, interiores) ligadas por *Portals* (portas e janelas). O que está dentro de uma VisArea só é processado se ela for vista por um portal. | Malhas fundidas em blocos. |

Em comum entre as três:
1. Uma grade de células onde a câmera pode estar.
2. Uma visibilidade calculada antes, por amostragem (raios) ou por portais.
3. Uma tabela consultada pela posição.
4. Geometria estática agrupada por material.

## Escolhas para o app
- **Raios em voxels, em vez de BSP ou portais manuais.**
  - Os mapas do app não têm VisAreas desenhadas, e o IF-mapa quase não tem paredes do mapa: o que tapa a visão são lajes, abóbadas, vigas e pilares.
  - Uma grade de voxels (0,5 m) com os triângulos opacos e grandes funciona para qualquer peça, sem trabalho manual.
  - O portal surge sozinho: o vão da porta não tem voxel, então o raio passa.
- **DDA 3D (Amanatides–Woo).**
  - O raio anda de voxel em voxel (um eixo por passo) e para na primeira superfície.
  - Uma superfície rasterizada com amostras a cada 0,45 voxel nunca deixa o raio passar "pela diagonal".
  - Cada voxel atravessado marca a sua **região** (8 m × 3 m de altura) como vista.
- **Amostragem.**
  - De cada célula (4 m × faixa de 3 m) saem, por padrão, 6 pontos × 1.024 direções da esfera de Fibonacci (girada por ponto).
  - Depois, cada célula também recebe as regiões das 8 vizinhas. É conservador: andar dentro da célula não faz nada "estourar".
- **Onde a câmera pode estar:**
  - perto do cenário (margem de 12 m);
  - com chão embaixo (voxel de piso ou laje entre −1 m e +0,6 m da faixa);
  - a faixa "alto", acima de tudo, para a vista panorâmica.
  - Fora disso, tudo aparece (modo seguro).
- **Variantes:** com/sem telhado e com/sem piso, só as combinações que o mapa tem. Os bits do voxel separam parede/peça (1), piso/laje (2) e telhado (4), e cada variante para os raios só nos bits dela. Trocar de variante liga ou desliga as malhas daquela classe e troca a tabela.
- **Web Workers.** Os raios rodam em vários núcleos (Blob URL, funciona em file:///). Sem Worker, rodam na página em fatias.
- **Tabela guardada.** A tabela fica no IndexedDB `compilador354`, com a assinatura do mapa (peças e posições) e os parâmetros. A 2ª compilação do mesmo cenário não refaz os raios.

## Em tempo de execução (sem alocação)
- **O motor troca a função por instância.** `eng._updateSectorOcclusionCulling` passa a ser a versão compilada. Não existe um "se está compilado" a cada quadro: a função é outra.
- **Por quadro, só aritmética:**
  - a posição da câmera vira o índice da célula, com 3 divisões e uma leitura em `Int32Array`;
  - só quando a célula muda, os itens das regiões são carimbados num `Int32Array` e os que mudaram de estado são ligados ou desligados.
- **A oclusão em tempo real fica desligada enquanto compilado.** Isso vale para a grade 2D refeita a cada 0,5 s e para as consultas de oclusão na GPU: o PVS já decidiu.
- **Sombra.** O mapa de sombra só é redesenhado quando a caixa da sombra muda de lugar (passo de meia caixa), quando o sol muda, ou a cada ~2 s (para coisas que se mexem).
- **Matrizes.**
  - As malhas compiladas ficam com `matrixAutoUpdate = false`.
  - O grupo delas fica com `matrixWorldAutoUpdate = false`: o three.js nem entra nele na atualização de matrizes.
  - As peças fundidas saem do desenho com a matriz congelada.
- **Shaders.** `renderer.compileAsync` roda antes.

## Convivência com o que já existia
- **🔥 Assar.**
  - Fica em pausa enquanto compilado e a malha dele (células de 40 m) sai do desenho.
  - O compilado desenha o mesmo conteúdo em regiões de 32 m × 6 m (opção), com as classes separadas.
  - Ao voltar ao modo edição, o Assar refaz as células dele.
- **Portas e janelas que abrem.** O marco é fundido. A folha, a maçaneta e os pivôs ficam vivos, então o E e as animações funcionam, e o PVS liga ou desliga as malhas deles.
- **Peça refeita** (painel, LOD, script). As faixas dela na malha fundida viram triângulos degenerados (ou a instância vai para escala 0) e a peça nova é desenhada sozinha. O modo compilado continua.
- **Cena remontada inteira** (`setScene`): volta sozinho ao modo edição, com aviso.

## Medido (exemplo 342, Chromium por software)
- Triângulos desenhados: 655 mil → 275 mil.
- O PVS corta o que está atrás das paredes e das lajes.
- Chamadas de desenho:
  - neste mapa pequeno, o 🔥 Assar já fundia tudo em poucas células de 40 m;
  - o compilado troca isso por regiões menores, para o PVS ter o que cortar;
  - a vantagem aparece nos mapas grandes.
  - Use "Região da fusão" maior (48–64 m) quando o gargalo for a CPU, e menor quando forem os triângulos ou a GPU.

## Limites
- **Prédios de peças:** já são fundidos por andar pelo próprio prédio (BuildingBaking) e ficam como estão (sempre visíveis).
- **Cena montada aos poucos:** o compilado vale para o que está montado no momento da compilação. Peça que chega depois (setor carregado) é desenhada normalmente.
- **"Programa à parte":** não foi feito. No próprio app o ganho é o mesmo, e as interações (E, gancho, painel) continuam.

## Fontes
- Unity — Occlusion Culling window: https://docs.unity.com/en-us/engine/6000.0/manual/cameras/occlusion-culling/window
- Unity — Occlusion culling in Unity 4.3: The basics (Umbra): https://unity.com/blog/engine-platform/occlusion-culling-basics-unity-4-3
- Unreal — Precomputed Visibility Volumes: https://dev.epicgames.com/documentation/en-us/unreal-engine/precomputed-visibility-volumes-in-unreal-engine
- Unreal — Visibility and Occlusion Culling reference: https://dev.epicgames.com/documentation/unreal-engine/visibility-and-occlusion-culling-reference-in-unreal-engine
- CryEngine — Vis Area and Portals: https://cryengine.com/docs/static/engines/cryengine-5/categories/23756816/pages/26215443
- Amanatides & Woo, "A Fast Voxel Traversal Algorithm for Ray Tracing" (Eurographics 1987)
- three.js — Object3D.matrixAutoUpdate / matrixWorldAutoUpdate, WebGLRenderer.compileAsync: https://threejs.org/docs/#api/en/core/Object3D
