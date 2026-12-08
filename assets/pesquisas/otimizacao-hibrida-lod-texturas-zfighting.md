# 166 — [350ª, lote B] Otimização híbrida (impostor/LOD), interior do gabinete, pixel ratio, pré-carga, texturas ao sair do 3D, z-fighting

## Medido no app (Chromium sem placa de vídeo)
- 16 PCs de laboratório na sala: 11.859 chamadas de desenho (≈ 740 por PC; 987 malhas cada).
  - Escondendo o interior com o gabinete fechado: 6.889.
  - Com a otimização híbrida (os detalhados só a até 3 m): 1.192.
  - Mesa com 6 PCs e 6 monitores, todos longe: de 3.468 para 36 chamadas.
- 6 idas e voltas 2D ↔ 3D: a memória JS estabiliza (~75 MB), mas as texturas na GPU iam de 31 a 97 (+13 por visita). Depois da correção: 28 → 30.
- Mapa simples do IF (navegável): 1.654 pares de faces coplanares do mesmo sentido; depois da correção, 0 restantes.

## Impostor de 6 faces e lotes instanciados
- O impostor troca um objeto distante por uma caixa com as 6 vistas dele numa textura (atlas 4×2). As vistas são renderizadas uma vez por modelo, com câmera ortográfica.
- As caixas iguais de uma mesma sala viram um `InstancedMesh`. O `.count` controla quantas instâncias são desenhadas.
- Ao promover um objeto (voltar ao detalhado), a última instância ocupa o lugar dele e o `.count` diminui. Não ficam buracos e não é preciso refazer o buffer.
- O `SimplifyModifier` é um módulo dos exemplos do three.js (ES module), que esta versão sem módulos não carrega. Por isso o modo "malha reduzida" usa agrupamento de vértices: os vértices vão para uma grade e os triângulos degenerados saem.

## Pixel ratio
- `WebGLRenderer.setPixelRatio(n)`: com n = 1, o canvas tem um pixel por pixel CSS. Em telas de alta densidade (125–200 %) isso corta de 1,5× a 4× os pixels sombreados.
- Com 0,75 sobram 56 % dos pixels de n = 1.

## Liberar a GPU
- O three.js não libera texturas ao descartar o material: `material.dispose()` não chama `texture.dispose()`.
- Uma textura liberada e usada de novo é simplesmente reenviada à GPU no próximo desenho.

## Z-fighting
- Duas faces no mesmo plano disputam o depth buffer, que tem precisão finita, e o resultado pisca.
- A solução clássica é não deixar faces coplanares: recuar uma delas alguns milímetros (aqui 2 mm, na caixa menor).

## Fontes
- three.js — InstancedMesh: https://threejs.org/docs/#api/en/objects/InstancedMesh
- three.js — WebGLRenderer.setPixelRatio: https://threejs.org/docs/#api/en/renderers/WebGLRenderer.setPixelRatio
- three.js manual — How to dispose of objects: https://threejs.org/manual/#en/how-to-dispose-of-objects
- three.js — SimplifyModifier: https://threejs.org/docs/#examples/en/modifiers/SimplifyModifier
- NVIDIA GPU Gems 3, cap. 21 — True Impostors: https://developer.nvidia.com/gpugems/gpugems3/part-i-geometry/chapter-21-true-impostors
- Khronos OpenGL Wiki — Depth Buffer Precision: https://www.khronos.org/opengl/wiki/Depth_Buffer_Precision
