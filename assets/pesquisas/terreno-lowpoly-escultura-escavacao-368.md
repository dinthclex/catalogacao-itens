# 250 — Esculpir e escavar terreno low-poly (368ª rodada, lote 6 — pesquisa)

Pedido: "pesquise sobre esculpir terreno low-poly e escavação."

## Hoje no app
- Terreno por mapa de alturas entre abas (367ª), blocos de natureza com ⛏️ Escavar (365ª/367ª: tira blocos inteiros e deixa o vão).

## Como os jogos e editores fazem
1. **Mapa de alturas (heightmap) com pincel**. É o que usam Unity Terrain, Unreal Landscape e editores low-poly. Pincéis de elevar/abaixar, suavizar, aplainar e rampa, com raio e queda (falloff). Barato e compatível com LOD (malha em blocos/chunks, cada um com 2–3 resoluções). Não faz cavernas nem paredes verticais.
   - **Visual low-poly**: faces planas (flat shading = normais por face ou geometria não indexada) e cor por vértice ou por face (grama, terra, rocha pela inclinação). Desloca-se a grade com um ruído pequeno para quebrar a regularidade.
2. **Furos no heightmap**. Unity e Unreal têm "holes"/máscara de visibilidade: esconde células do terreno para encaixar uma malha de túnel ou caverna feita à parte. Boa para escavações pontuais (poço, porão, vala) sem trocar o sistema.
3. **Voxels + marching cubes / dual contouring**. O terreno é um campo de densidade 3D por chunks. Cavar = subtrair uma esfera/caixa da densidade e refazer só os chunks tocados. Faz túneis, cavernas e saliências. Custa mais memória e CPU. Para o estilo low-poly, usa-se marching cubes sem suavizar normais, ou "surface nets" com flat shading.
4. **Blocos (estilo Minecraft)**. É o que o app já tem com os blocos de natureza. O mais simples para escavar, mas fica "quadrado".

## Recomendação para o app
- Manter o heightmap como base, criar a malha em chunks de 16–32 m e acrescentar:
  - pincéis de esculpir (elevar/abaixar/suavizar/aplainar/rampa) com desfazer, gravando só os deltas por chunk;
  - flat shading e cor pela inclinação;
  - **escavação** como máscara de furos + uma "caixa de escavação" (paredes e fundo gerados da forma desenhada no 2D: vala, poço, fundação), que é o caso comum em obras.
- Voxels (marching cubes) só se aparecer a necessidade de túneis/cavernas livres, e por chunk, refazendo apenas o chunk tocado (em um Worker).

Fontes: [GameDev.net — create holes in plane dynamically](https://gamedev.net/forums/topic/677638-create-holes-in-plane-dynamically/); [Unreal forums — modify terrain without voxels](https://forums.unrealengine.com/t/can-i-modify-terrain-on-a-large-scale-without-using-voxels/297989); [JPBotelho/Voxel-Terrain](https://github.com/JPBotelho/Voxel-Terrain); [Dig Dug 3D voxel system](https://yamz64.itch.io/dig-dug-30/devlog/588102/dig-dug-3ds-voxel-system); [Galyean & Hughes 1991, Sculpting (voxel)](https://cs.brown.edu/people/jhughes/papers/Galyean-SAI-1991/paper.pdf); [Univ. of Tartu thesis on deformable terrain](https://dspace.ut.ee/bitstreams/a2be59fc-f95d-49b6-a8ad-299b34f8009d/download).
