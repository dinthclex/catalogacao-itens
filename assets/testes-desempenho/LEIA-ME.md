# Mapas de teste de desempenho (372ª e 378ª rodadas)

Mapas feitos para medir o Ver em 3D (gerados por script, sempre iguais). Importe pelo app como qualquer mapa de exemplo e meça em
**Configurações 3D › 🧪 Bancada de desempenho (372ª)** (olhar em volta, distâncias de 5 km a 20 m, resoluções, qualidade, FrontSide × DoubleSide).
O relatório da 372ª com os resultados e as capturas está em `assets/docs/desempenho-372/index.html`.

| Arquivo | O que tem | Para testar |
|---|---|---|
| `teste-372-predio-unico.json` | 1 bloco de 2 andares (40 × 16 m): paredes de tijolo, pilares, vigas, lajes, 4 salas com 4 bancadas de PC por andar, portas, janelas; cada andar assado | referência para comparar com os repetidos |
| `teste-372-predios-repetidos.json` | o mesmo bloco 12 vezes (≈ 4 mil objetos) | o custo das cópias (como num campus com prédios iguais) |
| `teste-372-cidade-estradas.json` | 3 × 3 km, 22 avenidas de 3 km (≈ 66 km de vias), ~600 prédios, árvores, postes, carros | cenário extenso, distâncias grandes, andar quilômetros |
| `teste-372-sala-densa.json` | salão de 30 × 30 m com ~1.300 objetos (mesas, cadeiras, PCs completos, livros, canecas, armários) | muitos objetos num volume pequeno |
| `teste-372-fauna-flora.json` | ~770 seres em 80 × 80 m: animais, aves, insetos, flores e árvores | objetos animados |
| `teste-372-multi-cenarios.json` | salão, 4 blocos, natureza, muralha, pirâmide, Partenon e estrada de 5 km, longe uns dos outros | carga e descarga de setores ao andar e olhar em volta |
| `teste-372-mundo-blocos-agua.json` | mundo de blocos 64 × 64 (~10 mil blocos), 2 lagos, 3 nascentes, paredão com cachoeira, casinhas e objetos do catálogo | mundo de blocos por chunks e água que flui |
| `teste-378-escritorios.json` | prédio de 3 andares com 36 salas (1.444 objetos, 108 paredes, 36 portas, 72 janelas): mesas com computador, armário, ar-condicionado e luminária em cada sala | muitas salas iguais, corredor comprido, oclusão por paredes |
| `teste-378-um-de-cada.json` | um exemplar de cada tipo de objeto do catálogo que cabe numa vaga de 14 m (573 objetos), em fileiras | variedade: muitos modelos, materiais e texturas diferentes de uma vez só |
| `teste-378-animados.json` | 336 objetos que se mexem sozinhos (relógios, máquinas, motores, pessoas, animais), em fileiras | animações: quanto custa o que não pode ficar parado numa malha única |

Pontos usados pela bancada automática (x, y, z do 3D; y = altura): bloco — alto (−15, 15, −15), sala (3, 1,8, 3); repetidos — alto (−20, 15, −20);
cidade — cruzamento (3, 1,65, 3), alto (0, 80, 0); salão denso — canto (1, 1,65, 1); fauna — meio (40, 1,65, 40); vários cenários — salão (2, 1,65, 2),
prédios (380, 15, −30), obras (−700, 40, −350), estrada (1500, 2,5, 300).

Pontos da 378ª: escritórios — corredor (1,5, 1,65, 6,2), sala (3,2, 1,65, 3,4), alto (18, 14, −14); um de cada e animados — chão (8, 1,65, 6),
meio (30, 1,65, 30), alto (30, 15, −6). Os resultados estão em `assets/docs/rodada-378-b/index.html`.
