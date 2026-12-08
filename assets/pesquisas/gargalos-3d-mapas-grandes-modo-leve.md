# 171 — [353ª] Gargalos do Ver em 3D em mapas grandes e o Modo leve (como os jogos resolvem)

## O problema (cenário do IF: ~21 mil objetos, 7,8 mil cadeiras, 3,1 mil paredes)
- **O que o usuário registrou na gravação de passos** (PC sem placa de vídeo):
  - o 3D deu o primeiro sinal ~43 s depois de "Ver em 3D";
  - o clique no cenário só respondeu ~215 s depois;
  - uma gravação no banco de dados ficou presa 60 s;
  - o rodapé mostrava 960 scripts rodando, uma fila de 10 475 objetos a montar até 86 m e 1 fps.
- **Perfil de CPU** (Chromium por software, 20 s depois de entrar):

| Onde | Tempo | Por quê |
|---|---|---|
| `js/assador.js` (assar automático) | 10,6 s | `find()` no mapa inteiro para cada peça (20 mil × 20 mil) |
| montar as cadeiras (`ObjDet` → extrusões, tubos, `toNonIndexed`) | ~11 s | cada uma das 7,8 mil cadeiras montada do zero |
| `od-elementos-cena.js` (lattice) | 0,9 s | `some()` no mapa inteiro para cada objeto montado |
| `od-setores.js` (setores) | ~1 s a cada 8 s | para cada objeto, todas as centenas de zonas automáticas; e as zonas eram refeitas porque o nº de objetos diferia entre as duas cópias do mapa |
| `lod-objetos-351.js` | ~0,3 s a cada 8 s | teste "câmera dentro da caixa" criando vetores e caixas para cada objeto leve, a cada 250 ms |
| `sem-texturas.js` | — | percorria a cena inteira a cada objeto refeito |

## Como os motores de jogo resolvem
- **Unreal, World Partition**: o mundo é uma grade de células com um **raio de carga**. Fora dele a célula nem está na memória. Longe, o que se vê são **HLODs**: malhas fundidas e simplificadas de muitos atores. Repetições viram **Instanced Static Mesh / Hierarchical ISM**, isto é, uma malha com N transformações e uma chamada de desenho.
- **Unity**: **prefabs** (uma malha compartilhada por todas as cópias), *static batching* (fundir o que não se mexe), **GPU instancing** e o SRP Batcher (menos trocas de estado por chamada). Lógica cara só perto: *update managers* e desligar componentes por distância.
- **Indies e Godot**: *rooms & portals* e PVS em interiores (desenha a sala onde a câmera está e o que se vê pelas portas), mais distância de corte curta com neblina.
- **three.js**: `InstancedMesh` / `BatchedMesh`, menos objetos no grafo de cena (o percurso do grafo custa CPU a cada quadro) e montagem fatiada no tempo (orçamento de ms por quadro).

## O que foi aplicado no app (353ª)
1. **Índices em vez de varreduras**:
   - id → entidade no assar automático;
   - conjunto de alvos das lattices em cache;
   - só as zonas manuais testadas por objeto, e as zonas não são refeitas por causa das cópias do mapa;
   - teste da caixa só perto dela;
   - cada nó da cena tratado uma vez pelo "sem texturas" e pelos "materiais simples";
   - cada objeto conferido uma vez pelos PCs.
2. **Protótipos (o "prefab")**:
   - objetos com o mesmo modelo, medidas, cor e opções montam a geometria **uma vez**;
   - os outros criam malhas que apontam para ela; partes móveis e giratórias continuam independentes;
   - no cenário, 41 montagens atenderam 3,3 mil objetos;
   - o assar automático, que já instancia peças iguais, passa a receber geometrias idênticas.
3. **Scripts do cenário**: "do setor" (como antes), "só perto" (raio, padrão 10 m) ou "desligados". O desenho, o clique, a mira, o E e as portas continuam em qualquer opção.
4. **⚡ Modo leve** (Configurações 3D):
   - 10 m de distância, plano de corte a 12 m e folga de montagem de 2 m: o raio de carga;
   - corte por setores e descarga do que fica longe;
   - **todos** os móveis e objetos (menos estruturas) como caixas fora do anel de 3 m (o HLOD/impostor); dentro do anel, o objeto de verdade para interagir;
   - **materiais simples** (Lambert no lugar do PBR, bem mais barato por pixel sem placa de vídeo);
   - sem sombras nem texturas; pixel ratio 0,75; scripts só perto;
   - liga sozinho em mapas com mais de 6 mil objetos, com aviso e "Voltar ao que era";
   - 🎥 Medir: giro de 360° em 8 s com fps, chamadas de desenho e triângulos;
   - o teste de hardware da 1ª execução espera a montagem terminar e não desfaz o Modo leve.

## Medido (Chromium sem placa de vídeo, a mesma sala, 640 × 400)
| Modo | Tempo até o 3D pronto | Quadro (mediana) | Chamadas | Triângulos |
|---|---|---|---|---|
| Padrão de fábrica, antes | — (o perfil travou em segundos de CPU) | 2 033 ms (0,5 fps) | 4 858 | 9,45 milhões |
| ⚡ Modo leve (com materiais simples) | 0,8 s | 50 ms (20 fps) | 185 | 47 mil |
| Modo simples (o visualizador em caixas) | — | 16,7 ms (60 fps) | — | — |

O Modo simples continua mais leve porque desenha tudo em poucas malhas de caixas, sem o objeto de verdade e sem a interação. O Modo leve chega a ~3× dele e mantém a interação, que era a condição do pedido.

## Fontes
- Unreal Engine, World Partition e HLOD: https://dev.epicgames.com/documentation/en-us/unreal-engine/world-partition---hierarchical-level-of-detail-in-unreal-engine
- Unreal Editor for Fortnite, streaming e HLODs: https://dev.epicgames.com/documentation/en-us/uefn/streaming-and-hlods-in-unreal-editor-for-fortnite
- Unity, otimização de chamadas de desenho (batching, instancing, SRP Batcher): https://docs.unity3d.com/2022.3/Documentation/Manual/optimizing-draw-calls.html
- Unity, "Rendering at scale": https://unity.com/blog/rendering-at-scale-efficient-strategies-for-massive-object-counts
- Godot, Rooms and Portals: https://docs.godotengine.org/en/3.5/tutorials/3d/portals/advanced_room_and_portal_usage.html
- Fórum do three.js, muitas malhas e desempenho: https://discourse.threejs.org/t/bad-performance-when-loading-more-than-3500-meshes-into-the-scene/63960/4
