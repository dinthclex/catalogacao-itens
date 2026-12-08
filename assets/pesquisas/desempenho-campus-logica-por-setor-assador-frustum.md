# 54. Desempenho do campus completo: lógica só no setor carregado, assador que tira as peças do desenho, corte por setor no frustum, luzes/sombras no rodapé e setorização automática (241ª rodada, 14/10/2026)

## 1. O problema: o campus travava mesmo com 100 peças desenhadas

O mapa `assets/exemplos/mapa-exemplo-240-if-ufrgs-campus-do-vale.json` tem 23.424 objetos, 680 paredes, 520 portas e 456 janelas. Com o limite de 100 objetos por quadro o app desenhava pouco (60 chamadas de desenho), mas continuava travando. Isso já indicava que o gargalo era a CPU, não a placa de vídeo.

### Como foi medido

- **Sonda de perfil** (`scratchpad/t/p241a.js`): roda o Chromium por software (Playwright, SwiftShader).
- **Tempo por fase:** cada etapa do quadro foi embrulhada para medir o próprio tempo. Isso cobre cortes, render e cada gancho `EnvironmentTimeSystem.porQuadro`.
- **Perfil de CPU (CDP Profiler):** dá o tempo próprio e o tempo total por função.
- **Câmera:** fora do campus, a leste, olhando para oeste.

### Medido antes desta rodada

Com o perfilador ligado, o quadro levava **16 s**. Quase todo esse tempo era LÓGICA que percorria o mapa inteiro:

| Onde | Tempo por quadro | Causa |
|---|---|---|
| Física dos objetos soltos (`od-fisica.js`) | 11,2 s | Para cada uma das 4.090 cadeiras do mapa, inclusive as de prédios cujo setor não estava carregado, procurava as malhas varrendo a cena inteira (`traverse` de ~19 mil nós). A cadeira de setor fora da cena nunca era achada, então a busca se repetia em todo quadro. |
| Telecom (`od-telecom.js`) | 3,8 s | Para cada nó de topo com `odTipo` (quase todo objeto detalhado), fazia `find` nos 23 mil objetos. O resultado nem era usado (`void o`). |
| Scripts | — | 5.000 scripts com `Update()` a cada quadro: tomadas, espelhos, PCs, monitores, interruptores, vasos e as 520 portas. |
| Simulador de PC | ~0,5 s | 668 PCs e 668 monitores a cada 120 ms, com busca do sinal de vídeo pelos cabos. |
| Chamados (TroubleshootingEngine) | ~0,2 s | Busca em largura da rede para cada um dos 668 PCs, a cada 2 s. |
| Insetos | — | `pickables.find` para cada uma das 2.856 luminárias, 2× por segundo. |

## 2. Lógica só no setor carregado

O pedido foi: "scripts, robôs, elétrica e esgoto rodam sobre todos os objetos do mapa, e não só sobre o setor carregado. Deve ser sobre o setor."

Foi criado `js/desempenho-setores.js` (`window.Desempenho241`). Ele faz duas coisas: decide se a entidade está num setor ativo e mantém índices que evitam varrer o mapa.

### Pertinência ao setor

- **Regra:** uma entidade cujo ponto cai num setor de renderização onde a câmera NÃO está fica parada.
- **Entidades cobertas:** objetos, portas, janelas, paredes e textos.
- **Ponto de cada tipo:** objeto = centro 3D; parede = meio da parede; porta/janela = x, y e elevação.
- **Diferença em relação à montagem:** para a montagem, peça assada fica sempre montada (é estrutura). Para a LÓGICA ela também conta, porque os scripts das portas assadas também param fora do setor.
- **Sem setor nenhum (e sem setorização automática):** tudo roda como antes.

### Scripts e gatilhos

- **Lista de scripts:** só entra quem tem Script ativo e lógica ativa.
- **Quando a lista é refeita:** quando muda algum destes:
  - os setores ativos;
  - o tamanho das listas do mapa;
  - um script editado (gancho em `Components.invalidateInstance`/`addComponent`).
  - Além disso, ela é refeita a cada 2 s.
- **Gatilhos de proximidade e `onStart`:** mesma lógica. Só entram entidades com Gatilho de Evento.

### Física

- **Candidatos:** só objetos soltos perto do jogador (30 m) ou de um veículo andando (20 m) entram no laço.
- **Condição extra:** o objeto precisa estar montado na cena e com a lógica ativa.
- **Malhas:** vêm de um índice objeto → nós de topo, refeito só quando a cena muda.
- **Resultado:** 11,2 s → 1,5 ms por quadro.

### Simulador de PC

- **Congelamento:** PCs e monitores de setor inativo ficam no último estado, com a mesma carga na tomada.
- **Listas:** PCs, monitores e impressoras são separados uma vez, e não a cada 120 ms.

### Elétrica

- **O que continua igual:** a cascata elétrica segue valendo para o mapa inteiro.
- **O que mudou:**
  - A assinatura que decide se a cascata é recalculada (a cada 700 ms) usa, para dispositivos fora do setor, o último pedaço calculado. Antes eram ~5.000 `JSON.stringify` a cada vez.
  - A assinatura das cargas das tomadas também ficou congelada fora do setor.
  - Com isso, entrar e sair de setor não força recálculo.

### Chamados, telecom e outros laços por quadro

- **Chamados:** a detecção "cabo acima de 100 m" só testa PCs do setor ativo.
- **Telecom:** só os nós dos tipos de telecom, numa lista refeita quando a cena muda. O `find` inútil saiu.
- **Índice por tipo** (`Desempenho241.porTipo`): substitui `filter`/`some` nos 23 mil objetos, a cada quadro, em estradas, trânsito, esgoto urbano (ETE), megatorre e traçado.
- **Chão (`Mapping.alturaDoPiso`):** usado várias vezes por quadro pela gravidade e pela colisão. Agora usa uma grade de 4 m pela pegada dos objetos e uma grade de 8 m pelo raio das estruturas.
- **Transformações de objetos com script:** antes um `Map` novo com os 23 mil objetos a cada quadro; agora em cache.
- **Oclusão das medidas da Trena 3D:** usa só malhas visíveis (ou assadas), com pré-filtro esfera × segmento antes do raycast.
- **No-break (tomadas estabilizadas):** 1×/s em vez de todo quadro.
- **Assinatura dos 4.000 cabos de PC:** a cada 300 ms em vez de todo quadro.

## 3. Assador: as peças originais saem do desenho

Na 240ª, a peça assada ficava na cena com um material "fantasma" (`visible = false` no MATERIAL). O three.js ainda visitava o nó a cada quadro:

- **Matriz:** `updateMatrixWorld` recalcula a matriz de todo filho com `matrixWorldAutoUpdate`.
- **Frustum:** `projectObject` só confere a visibilidade do material depois do teste de frustum.
- **Clique:** o raycaster testava a peça.

### O que mudou (`js/assador.js`)

- **Peça inteira fundida:** o NÓ DE TOPO fica com `visible = false` e `matrixWorldAutoUpdate = false`. O `projectObject` para no `visible` do nó, e `updateMatrixWorld` pula filho com `matrixWorldAutoUpdate = false` (sem `force`).
  - A documentação do three.js recomenda desligar a atualização automática da matriz de objetos estáticos e atualizá-la à mão só quando precisar: [three.js — Object3D](https://threejs.org/docs/api/en/core/Object3D.html), [Matrix Transformations](https://threejs.org/manual/en/matrix-transformations.html), [fórum — Preventing matrix updates for static objects](https://discourse.threejs.org/t/preventing-matrix-updates-for-static-objects/74262).
- **Peça com parte que não pode ser fundida:** shader próprio, linhas, luz ou porta com folha que abre. O topo continua, e só as folhas fundidas ficam com `visible = false`.
- **Célula pela posição do dado:** objeto/porta/janela = x, y; parede = meio. Todas as folhas de uma peça caem na mesma célula de 40 m.
- **Sincronização:** sem varredura a cada 1,5 s. Só roda quando:
  - algo foi assado ou desassado;
  - uma peça foi refeita;
  - o número de filhos da cena mudou.
  - Antes era coleta + `updateMatrixWorld(true)` do grupo inteiro.
- **Durante a montagem em lotes** (SceneStreamer/setores): a fusão é refeita no máximo a cada 2 s, para não fundir a mesma célula a cada lote.
- **Clique e mira** continuam pela caixa orientada (`pickables`):
  - teste analítico, só entre os itens das células que o raio atravessa (grade de 8 m, DDA);
  - não há raycaster por malha de peça;
  - no modo "pixel perfect", as malhas das peças assadas são excluídas do raycast e a caixa orientada responde por elas.
  - O pedido aceitava ficar "sem teste de raycaster por objeto individual". Aqui o clique individual foi mantido porque sai barato (teste de caixa, não de triângulos) e deixa editar e desassar uma peça.
- **Documentação:** botão "📖 Como funciona" no painel 🔥 Assar e no bloco do painel de propriedades da peça. A janela cobre quando assa, quando não assa (com a lista), quando é melhor não assar, como usar e como editar.

## 4. Corte por setor/chunk dentro do frustum

Pedido: "Em vez do corte por distância percorrer todos os objetos carregados, deve fazer o corte por setores que estão dentro da frustum."

`Engine3D._corteSetores241` funciona assim:

- **Grade:** objetos da lista de corte e nós de paredes, portas e janelas são distribuídos UMA vez numa grade de blocos. O tamanho padrão é 16 m (Configurações 3D). A caixa 3D do bloco é a união das caixas dos itens.
- **Teste por quadro:** só os blocos são testados — distância (até a borda) ≤ distância de renderização e `THREE.Frustum.intersectsBox`.
- **Bloco que sai:** os itens ficam escondidos e congelados (`visible = false`, `matrixWorldAutoUpdate = false`), só na troca de estado.
- **Bloco que fica:** só os itens dele são revisitados. O "Limite de objetos por quadro" passa a ordenar só esses (`_vis241`), e não a lista inteira.
- **Paredes, portas e janelas:** só são escondidas quando o bloco sai. Ao voltar, recuperam o estado anterior; corte por andar, fachada e subsolo continuam mandando nelas.
- **Onde fica a opção:** junto do "Plano de corte da câmera (near/far)" — "Por objeto" ou "Por setor/chunk".
- **Padrão novo:** por setor/chunk, com migração única `_corteSetor241`, porque o valor antigo ficava congelado no objeto salvo.

Medido no campus, com a câmera fora: 97 blocos, 9 dentro do frustum, 445 itens revisitados.

## 5. Luzes e sombras no rodapé

Num renderizador *forward* como o do three.js, cada luz acesa entra no cálculo de cada pixel dos materiais iluminados. Cada luz que projeta sombra precisa desenhar a cena de novo no mapa de sombra:

- **Direcional e holofote:** 1 passada.
- **Pontual:** 6 passadas (mapa cúbico).

Fontes: [fórum three.js — Point lights and performance, revisited](https://discourse.threejs.org/t/point-lights-and-performance-revisited/49316), [Tweede golf — Point light shadows in Three.js](https://tweedegolf.nl/en/blog/15/point-light-shadows-in-threejs).

O rodapé do 3D mostra, logo abaixo das draw calls:

- `Luzes: N acesas · M com sombra (K passadas extras, D draw calls)`. As chamadas da sombra são medidas em volta de `renderer.shadowMap.render`.
- `Setores no frustum: dentro de total` (modo por setor/chunk).
- `Scripts: rodando de total`.

## 6. Setorização automática

Pedido: "mesmo que não se tenha colocado setor algum no mapa, setorizar automaticamente […] podendo configurar o tamanho da caixa volumétrica padrão."

- **Onde configurar:** Configurações › "🧊 Setorização automática (este mapa)" e o painel "🧊 Setores".
- **Onde fica gravado:** `map.setores3D.auto`, com as medidas `autoW`/`autoD`/`autoH` (largura × profundidade × altura) e `autoRaio` (raio de carga).
- **Pertinência:** cada objeto fora dos setores desenhados à mão, das peças assadas e de vias/terreno/usinas cai na caixa da grade que contém o seu centro 3D.
- **Caixa ativa:** objetos montados e lógica rodando enquanto a câmera estiver a até o raio de carga dela.
- **Inspiração:** a grade de células do World Partition do Unreal, com tamanho de célula e distância de carga ([Epic — World Partition](https://dev.epicgames.com/documentation/en-us/unreal-engine/world-partition-in-unreal-engine)).
- **2D:** com o modo Setores aberto, as caixas automáticas aparecem tracejadas (verde = carregada).

## 7. Resultados (Chromium por software — os números servem para comparar, não são o FPS de uma máquina real)

| Medida | 240ª (antes) | 241ª (depois) |
|---|---|---|
| Laço do quadro, câmera fora do campus | ~16 s (com o perfilador) | mediana 177–205 ms (sem perfilador) |
| Física dos objetos soltos | 11,2 s por quadro | 1,5–4 ms |
| Telecom | 3,8 s por quadro | < 0,2 ms |
| Corte por distância (por objeto → por setor/chunk) | 16,5 ms | 0,6 ms |
| Abrir o mapa até a cena montada | ~324 s | ~60–80 s |
| Dentro do prédio 1 (corredor do 2º andar), quadros em 20 s | 2 | 4–8 |
| Scripts rodando | 5.000 por quadro | 0 fora do campus · 252 dentro do prédio 1 |
| Peças assadas fora do desenho (câmera fora) | 0 (material fantasma) | 5.807 (6.391 fundidas em 141 malhas) |

- **Dentro do prédio:** continuam ~1.100–1.200 chamadas de desenho, por causa da mobília não assada (limite de 1.200 objetos por quadro). O passo seguinte é assar a mobília por setor.
- **Achado ao conferir as imagens:**
  - Na 240ª, pilares, vigas e vigas-calha repetidos, que um outro sistema já desenha em instâncias (folhas escondidas), também eram fundidos. Ficavam desenhados duas vezes.
  - A primeira versão desta rodada escondia essas peças, e o telhado do corredor sumia quando se entrava no prédio vindo de fora.
  - Agora, folha escondida por outro sistema não é fundida, a peça não sai do desenho e a célula é refeita se ela voltar a aparecer.
- **Sondas:** `scratchpad/t/p241a.js` (perfil de CPU) e `p241b.js` (fora/dentro, capturas).
- **Testes funcionais:** `p241c.js` (assador, corte por setor, setorização automática, rodapé, configurações) e `p241d.js` (fumaça em outros mapas).

## 8. Limitações

- **Raio de carga das caixas automáticas:** é medido até a CAIXA. Com caixas altas, a câmera no térreo pode carregar também o andar de cima.
- **Objetos da grade do chão:** um objeto que se move muito rápido (> 1 m/s) pode demorar até 1 s para ser achado como chão na célula nova.
- **Assinatura elétrica de dispositivo fora do setor:** fica congelada. Uma mudança feita nele sem a câmera no setor (por exemplo, por outra janela ou sincronização) só entra no cálculo quando o setor dele carregar. O mesmo vale para o estado dos PCs e para a carga deles nas tomadas.
- **Objetos que andam** (carros, robôs, pessoas): no corte por setor/chunk não ficam presos ao bloco de origem — são testados um a um, pela posição atual da malha (esfera × frustum).
- **Chromium por software:** grande parte do tempo que sobra é o próprio rasterizador (SwiftShader) e as funções de três dezenas de sistemas por quadro, cada uma na casa de poucos milissegundos.
