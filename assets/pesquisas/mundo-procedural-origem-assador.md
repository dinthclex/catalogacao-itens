# Pesquisa 72 — 259ª rodada (20/10/2026)

Esta rodada cobre:
- o veículo que "continuava" ao trocar de mapa;
- o mundo procedural opcional (gerado conforme se anda);
- a verificação de peças assadas mais de uma vez no assador;
- a origem de posição dos objetos (padrão do mapa em Configurações 2D e por objeto).

## 1. Veículo preso entre mapas
**O que estava errado:** o estado de "dentro do carro" vivia no objeto `View3D` (singleton), não no mapa.
- `_carroControlado`, `_posAntesDoCarro`, `_passageiro`, `_sentado`, as teclas e a velocidade sobreviviam ao `unmount`.
- Ao abrir outro mapa, a movimentação continuava sendo a do veículo.

**Como ficou:** `View3D._limparEstadoVeiculo()` roda no início do `mount` e no `unmount`.
- Sai do carro (se ainda há motor 3D), zera passageiro/assento, teclas e velocidade.
- Para o som do motor, `CarroSistema.pararTudo()` (som, sirene, holofotes, animações) e `ODTaxi.limparTudo()` (corrida e espera do táxi).
- Teste: entrar num carro, sair do mapa e abrir outro → `_carroControlado` falso, teclas `{}`.

## 2. Mundo procedural
### O que as fontes recomendam
- **Pedaços (chunks) determinísticos:** o mundo é dividido numa grade de pedaços; cada pedaço é gerado só a partir da semente global + coordenadas do pedaço, então pode ser gerado em qualquer ordem e sempre sai igual ([Atomic Object — Building an Infinite Procedurally-Generated World](https://spin.atomicobject.com/infinite-procedurally-generated-world/)).
- **Ruído para zonas:** ruído de valor/Perlin em várias oitavas (fBm) dá variação suave em escala grande; limiares sobre o ruído viram "biomas" ([Red Blob Games — Making maps with noise functions](https://www.redblobgames.com/maps/terrain-from-noise/)).
- **Infinito sem costuras:** gerar por blocos e fazer cada bloco ser dono das bordas de um lado só evita conflitos entre vizinhos ([Boris the Brave — Infinite Modifying in Blocks](https://www.boristhebrave.com/2021/11/08/infinite-modifying-in-blocks/)).
- **Cidades:** malha viária primeiro, depois quadras, depois lotes, depois prédios por zona; L-systems/campos de tensores dão ruas orgânicas, mas a grade é o caso mais barato e legível ([Parish & Müller — Procedural Modeling of Cities](https://history.siggraph.org/?p=116923); [Watson et al. — Procedural Urban Modeling in Practice](https://peterwonka.net/Publications/pdfs/2008.CGA.Watson.ProceduralModelingTutorial.pdf)).
- **Distribuição de árvores:** amostragem de disco de Poisson evita aglomerados; uma grade com deslocamento aleatório é uma aproximação barata ([Bridson — Fast Poisson Disk Sampling](https://www.cs.ubc.ca/~rbridson/docs/bridson-siggraph07-poissondisk.pdf)).

### Como ficou (`js/objetos/od-mundo-procedural.js`)
- **Opcional:** `map.mundoProcedural = { ativo, avancar, semente, raio, quadra, estilo, densidade, postes, arvores, carros, pedestres, gerados }`.
  - `ativo` liga a geração; `avancar` desligado = fica só o que já existe.
- **Malha viária global:** passo = quadra + 13 m; uma linha em cada 5 é avenida (23 m). Cada pedaço de 2 × 2 quadras é dono das linhas de cima e da esquerda.
- **RNG por pedaço:** mulberry32 com hash (semente, i, j); zonas por fBm de ruído de valor (centro, residencial, bairro, periferia, industrial, praça, especial, morro, bosque, campo).
- **Lotes:** 2 × 2 por quadra, com prédios do catálogo por zona; praças com árvores, bancos e lixeiras; serviços (UBS, posto, escola, igreja).
- **Respeito ao usuário:** grade espacial de 20 m com as caixas dos objetos/paredes do usuário (+3 m); item gerado que invada é pulado.
- **Streaming:** anel de Chebyshev a partir da câmera, um pedaço por vez a cada 250 ms; montagem incremental no 3D (~6 ms por quadro, `SceneStreamer` quando há muitos objetos), sem reconstruir a cena.
- **Camada própria** "🌍 Mundo procedural" e "Remover o que foi gerado" (só `geradoPor: 'mundo-proc'`).
- Teste: 9 pedaços em volta da origem → 107 vias, 186 postes, 113 árvores, 90 prédios residenciais, 9 galpões, 12 semáforos; com `avancar` desligado, 16 → 16.

## 3. Assador: peças assadas mais de uma vez
- **Tipos verificados:**
  - `lista`: a mesma peça (id) duas vezes em grupos assados;
  - `predio`: prédio assado também por andar;
  - `copia`: cópias idênticas (mesma assinatura de `Mapa2DDuplicados`) no mesmo lugar, ambas assadas;
  - `cena`: nós repetidos na cena (mesma pose em mm, mesma malha por `geoHash`) — esses passaram a ser ignorados na fusão.
- **Interface:** linha "🔁 Assadas mais de uma vez" com 🔍 Identificar (seleção no 2D, como nas ferramentas de duplicados) e ♨️ Desassar repetidas (mantém a primeira). Nas propriedades de cada peça: "assada uma vez só ✅" ou "⚠️ Assada N×".

## 4. Origem de posição
Inspirado na origem de objeto do Blender ([Blender Manual — Origin](https://docs.blender.org/manual/en/latest/scene_layout/object/origin.html)): o ponto que vale como posição, pivô de giro e referência de snap.
- **Opções:** X esquerda/centro/direita, Y topo/centro/base (fração da altura), Z fundo/centro/frente; padrão de fábrica centro · base · centro (comportamento antigo).
- **Mapa:** `MapConfig.origemObjetos` (seção em Configurações 2D com cubo de 27 pontos, grade de cima X × Z, coluna de altura e linhas segmentadas).
- **Objeto:** `obj.origem` (janela pelo botão ⌖ nas propriedades, ou "usar a do mapa").
- **Matemática:** deslocamento local (lx, lz) girado pelo ângulo do objeto → (dx, dy) no mapa; os campos X/Z/Y mostram o ponto de origem; mudar dimensões ou ângulo ajusta x/y/elevação para manter a origem parada; snap ao arrastar encaixa a origem; o giro da caixa de grupo usa a origem como pivô.
