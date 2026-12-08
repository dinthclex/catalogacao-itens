# 55. Mapas com milhares de objetos: chunks ativos, HLOD, matrizes congeladas de verdade, luzes em número fixo, orçamento de lógica e painel do quadro (242ª rodada, 14/10/2026)

## 1. O ponto de partida

O usuário mostrou que o `assets/exemplos/mapa-exemplo-240-if-mapa-assado.json` roda a **60 fps** na máquina dele. Esse mapa é a estrutura assada do IF: 401 peças, cerca de 100 chamadas de desenho. Configurações usadas:

- resolução 800×500;
- limite de 1200 objetos por quadro (o padrão);
- near 0,1 m e far 150 m;
- distância de renderização 150 m;
- chão xadrez sem grade de referência e sem sombras.

O pedido foi: "mesmo tendo milhares de objetos na cena, só os dos chunks ativos e com mais a restrição de quantidade de objetos limite por quadro possa ocorrer", e um painel com o que é desenhado em cada quadro. Isso deveria valer para o campus completo (23.424 objetos) e para os arranha-céus de peças.

### Como foi medido

- **Ambiente:** Chromium por software (Playwright + SwiftShader). A placa de vídeo é emulada na CPU, então o FPS desse ambiente não vale nada. O que se compara é o **tempo de CPU do laço do quadro** (`View3D._loop`) e as **chamadas de desenho**.
- **Isolar a CPU:** para tirar o custo de rasterização, os tempos de CPU foram medidos também com a resolução 160×100.
- **Câmeras:** "fora" = (70; 15; 20) olhando para o campus. "Dentro" = 2º andar do prédio 1, no corredor central.
- **Espera:** cada medida só começa depois que a cena para de mudar (mesmo nº de nós e da lista de corte em 3 conferências seguidas).
- **Referência:** a versão anterior (241ª) foi servida de uma cópia do commit dela, com a mesma configuração.

## 2. O que o perfil mostrou

### 2.1. As matrizes de todos os nós eram recompostas a cada quadro (o achado principal)

Na 241ª, os blocos fora do frustum ficavam com `visible = false` e `matrixWorldAutoUpdate = false`, para o three.js "nem descer neles". O perfil mostrava o contrário: `updateMatrixWorld` gastava ~14 ms por quadro com a câmera fora do campus.

A causa está no código do three.js r160 (`Object3D.updateMatrixWorld`):

1. todo nó com `matrixAutoUpdate = true` chama `updateMatrix()`;
2. `updateMatrix()` sempre marca `matrixWorldNeedsUpdate = true`;
3. com isso o nó passa `force = true` para todos os filhos;
4. e `force` faz descer até nos filhos com `matrixWorldAutoUpdate = false`.

A cena e o grupo dos objetos tinham `matrixAutoUpdate = true`. Então TODOS os ~27 mil nós eram recompostos a cada quadro, e congelar um bloco não tinha efeito nenhum.

O manual do three.js recomenda `matrixAutoUpdate = false` para objetos estáticos ([Matrix transformations](https://threejs.org/manual/en/matrix-transformations.html)). Agora:

- a cena e o `_group` ficam com `matrixAutoUpdate = false`;
- se alguém mover um deles, a mudança é detectada (posição, rotação e escala comparadas a cada quadro) e a matriz é refeita;
- o painel conta os nós visitados com a mesma regra do three.js.

| Nós percorridos por quadro | Antes | Agora |
|---|---|---|
| Campus, câmera fora | ~27 mil (todos) | ~700 |
| Campus, dentro do prédio 1 | ~51 mil (todos) | ~17 mil (os dos chunks ativos) |

### 2.2. Portas, janelas e paredes eram desenhadas uma a uma

Com 150 m de distância, das 1.754 chamadas de desenho com a câmera fora:

- 835 eram trechos de parede (o tipo "padrão");
- 513 eram as janelas de correr;
- cada porta tem ~8 nós e cada janela ~5.

### 2.3. Shaders recompilados ao entrar num prédio

Entrando no prédio, 24% do tempo de CPU estava em `getProgramParameter`: 149 programas compilados. O three.js põe o NÚMERO de luzes dentro do código do shader. Quando esse número muda, todos os materiais visíveis recompilam ([fórum three.js — lag ao criar luz](https://discourse.threejs.org/t/lag-during-create-a-new-light/19424); [luzes pontuais e desempenho](https://discourse.threejs.org/t/point-lights-and-performance-revisited/49316)).

Os blocos de luminárias entrando e saindo do desenho mudavam esse número o tempo todo.

### 2.4. Laços por quadro que ainda varriam o mapa inteiro

| Onde | Problema |
|---|---|
| Simulador de PCs | `obj(id)` refazia um Map dos 23 mil objetos a cada quadro. Cada tomada e cada monitor percorria os ~4 mil cabos. |
| LEDs dos switches | 20×/s, para cada porta de cada switch: `find` nos cabos e nos 23 mil objetos. |
| Rede (NetworkManager) | Grafo da rede do mapa inteiro refeito a cada quadro (até o fim da tarefa) para os LEDs e monitores do CFTV: ~150 ms no campus. |
| Consulta de chão | Grade de 4 m refeita a cada 1 s (pegada dos 23 mil). Lista de candidatos copiada e um `Set` montado a cada consulta. Cabines de elevador filtradas nos 23 mil a cada consulta. |
| Outros | `InfraRede.idx` por tarefa; APs (7 laços por quadro); pontos de ônibus; telecom (ERBs/centrais); no-breaks e fator de potência; tomadas estabilizadas; departamentos; setores; distância da cidade. |
| Chamados | Detecção montava o grafo da rede inteiro a cada 2 s. |
| Mira | Raycast também nas malhas escondidas (o raycaster ignora `visible`). |
| Limite de objetos | Montava e ordenava ~10 mil unidades a cada quadro mesmo com a câmera parada. |

## 3. O que foi feito

### 3.1. Chunks ativos (residência por chunk)

A técnica é a dos mundos abertos. A **World Partition** da Unreal descarrega as células longe da câmera e as troca por **HLOD**: um proxy fundido por camada, com poucas chamadas de desenho. "Content in unloaded cells is replaced with HLODs" ([Epic — World Partition HLOD](https://dev.epicgames.com/documentation/en-us/unreal-engine/world-partition---hierarchical-level-of-detail-in-unreal-engine)).

Aqui, em `Engine3D._corteSetores241` / `_modoBloco242`:

- **Blocos e estados:** os blocos do corte por chunk (16 m) ganham três estados.
  - *Fora* (frustum/distância): tudo escondido e congelado.
  - *Distante* (fora do "Raio dos chunks ativos", 32 m): ficam só os objetos com raio ≥ 2 m (pisos, lajes, telhados, árvores grandes). O resto é escondido e congelado.
  - *Ativo*: tudo, dentro do "Limite de objetos por quadro".
- **HLOD (`js/residencia-chunks.js`):** paredes, portas, janelas e objetos grandes de cada célula distante (48 m) viram UMA malha por material.
  - Usa a mesma fusão do Assador.
  - É montado em segundo plano: ≤ 4 ms por quadro, célula distante mais perto primeiro, sem montar enquanto o cenário ainda chega em lotes.
  - Enquanto a malha de uma célula não fica pronta, os originais continuam (nunca há buraco).
  - Quando entra ou sai peça, a malha atual continua valendo para as peças que já tem; a nova é trocada de uma vez.
- **Cabos:** os patch cords (tubo, plugues e 8 fios por ponta) e os cabos dos PCs só aparecem a até o "Raio dos cabos" (10 m), cabo a cabo. Os fios soltos da traseira do rack, só a 3 m.
  - O x/z da unidade de cabo vinha da geometria local e caía sempre perto da origem. Agora cada malha usa o centro da própria caixa.
- **Limite de objetos com congelamento:** objeto que ficou fora do limite neste quadro, sem nada visível no mesmo nó de topo, tem a matriz congelada até voltar ao orçamento.
  - Com a câmera parada (< 1 m) e a mesma lista de candidatos, a decisão do último cálculo é reaplicada por até 1 s.
- **Grade refeita sem churn:** quando a cena muda (lotes do cenário), a grade nova herda o estado da velha. Antes, tudo era mostrado e escondido de novo a cada lote.
  - Nó que saiu da cena (inclusive o grupo inteiro dos patch cords trocado) força a grade a ser refeita.

### 3.2. Luzes pontuais em número fixo (pool)

A cena passa a ter sempre N luzes pontuais (padrão 6, "Luzes pontuais ao mesmo tempo").

- A cada quadro elas copiam posição, cor, intensidade e alcance das N acesas mais perto da câmera.
- As originais ficam fora do desenho só durante o render.
- Com o número fixo, nenhum shader recompila por causa de luz.
- **Medido no teste de 4 prédios:** trocar de prédio compilou 1 shader novo. No campus, de 149 para ~60–75 programas no total.
- **Limitação:** sombra de luz pontual não é copiada (a pontual custa 6 passadas de sombra).

### 3.3. Lógica só nos chunks ativos e orçamento por quadro

- **Sem setores no mapa:** `Desempenho241.logicaAtiva` usa o "Raio da lógica" (40 m). Scripts, PCs, física, LEDs de switches e câmeras longe da câmera ficam parados no último estado.
  - A resposta de cada entidade é guardada por "época" (a câmera muda de célula de 8 m).
- **Orçamento de lógica por quadro** (6 ms): técnica de "time slicing" ([Allen Chou — Time Slicing](https://allenchou.net/2021/05/time-slicing)).
  - Quando a lógica medida do quadro passa do orçamento, os sistemas caros e adiáveis rodam no quadro seguinte com o delta acumulado: ganchos por quadro que não mexem na câmera, simulador de PCs, elétrica e scripts.
  - Nenhum fica mais de 3 quadros sem rodar.
  - Os scripts a até 10 m da câmera rodam sempre; o resto, em rodízio.

### 3.4. Painel do quadro (`js/painel-quadro.js`)

Aberto por "📊 Painel do quadro" nas Configurações 3D. Mostra:

- **Este quadro (média do último segundo):** FPS; CPU do quadro (pior quadro); lógica medida e quantos sistemas foram adiados; envio ao renderer (sombra à parte); GPU com `EXT_disjoint_timer_query_webgl2` quando o navegador expõe ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/EXT_disjoint_timer_query)).
- **Desenho:** chamadas de desenho (as da sombra à parte), passadas do renderer, triângulos, linhas e pontos, shaders, geometrias e texturas, luzes, pool de luzes.
- **Cena e chunks:** blocos no frustum / ativos / total; células ativas; itens candidatos; objetos desenhados × limite; nós na cena; nós visitados por quadro; HLOD; Assador; scripts.
- **Sistemas:** ms por quadro de cada sistema medido, cada gancho por quadro com o nome do módulo e "outros dentro do render()".
- **Desde o início do "Ver em 3D":** tempo aberto, quadros, FPS médio, chamadas de desenho e triângulos somados, quadros lentos (> 33 ms e > 100 ms), pior quadro, shaders compilados, redesenhos da sombra, sistemas adiados, e nº de chamadas e tempo total de cada sistema.
- **Botões:** copiar em texto e zerar os acumulados.

### 3.5. Atalho "🚀 Mapa grande"

Aplica 800×500, 1200 objetos por quadro, chão xadrez sem grade, sem sombras, corte por chunk, chunks ativos, HLOD, lógica por chunk e orçamento de 6 ms.

## 4. Resultados

Medidos no Chromium por software, com as configurações do usuário (800×500, 150 m), depois da cena estável:

| Campus | 241ª | 242ª |
|---|---|---|
| Dentro do prédio 1 — CPU do laço (160×100, mediana) | 160 ms | 45 ms |
| Dentro — chamadas de desenho (800×500) | 2.236 | 714 |
| Dentro — triângulos | 604 mil | 230 mil |
| Fora — CPU do laço (160×100, mediana) | 72 ms | 44 ms |
| Fora — chamadas de desenho (800×500) | 815 | 560 |
| Fora — triângulos | 574 mil | 1,03 milhão |
| Fora — nós percorridos nas matrizes | ~27 mil | ~700 |
| Shaders compilados ao entrar no prédio | 149 | ~60–75 no total |

Os triângulos com a câmera fora SUBIRAM. Antes, o limite de 1200 objetos cortava os pisos, lajes e telhados mais distantes. Agora eles chegam pela malha fundida (HLOD), que não conta no limite. A cena distante fica mais completa com menos chamadas de desenho, mas com mais vértices para a GPU.

**Mapa assado (referência do usuário):** CPU do laço de 3,2–3,6 ms e 92 chamadas de desenho (antes, 4,5 ms).

**Arranha-céu de peças:** 130 chamadas de fora e 47 de dentro (o prédio já monta só os andares perto). A lógica pesava: monitores e LEDs do CFTV perguntavam a rede inteira a cada quadro. Agora o grafo fica guardado por 2 s, as legendas só são feitas para monitores a menos de 25 m e os LEDs de câmeras fora dos chunks ativos ficam parados. Os ganchos do CFTV caíram de 10–18 ms para menos de 1 ms por quadro; a mediana do laço ficou em 9–13 ms, mas ainda há picos de ~80 ms quando a climatização e a energia rodam o passo do relógio (a cada 0,5 s).

Teste funcional com 4 cópias do prédio de 2 andares a 80 m uma da outra (`scratchpad/t/p242c.js`): 12 verificações ✔. Inclui:

- objetos pequenos dos chunks distantes fora do desenho;
- HLOD pronto com os originais fora;
- raízes estáticas;
- pool de 6 luzes;
- menos chamadas com os chunks ativos;
- originais de volta ao chegar perto;
- 1 shader novo trocando de prédio;
- opções e atalho nas Configurações;
- painel com os acumulados.

Os 9 testes da 241ª continuam passando. Fumaça sem erros em outros mapas de exemplo: cidade, PC, arranha-céu de objeto único, banheiro, vitrine, relevo/túneis, sistema elétrico, mapa assado e arranha-céu de peças.

## 5. Limitações reais

- **Ambiente de medida:** os números são do Chromium por software. Na máquina do usuário a GPU é real e a CPU mais rápida, mas não foi medido lá. O painel do quadro existe para isso.
- **Dentro do laboratório do prédio 1:** ainda há ~600–1.500 chamadas de desenho, conforme quantos cabos estão perto. São móveis e PCs de verdade dentro do raio ativo. O limite de objetos conta objetos, não malhas: uma tomada dupla tem ~36 malhas.
  - Possível próximo passo: um limite de chamadas de desenho, ou fundir também os objetos dos chunks ativos que não se mexem.
- **Ao longe:** o HLOD funde só paredes, portas, janelas e objetos grandes. Objetos pequenos de um chunk distante simplesmente não aparecem. Uma parede ou peça escondida por outro sistema (andar, fachada) no momento da fusão não entra na malha.
- **Clique e mira:** a mira só testa o que está sendo desenhado. Peça de chunk distante (atrás da malha fundida) não é destacada nem clicada.
- **Lógica parada:** sem setores, a lógica fora do "Raio da lógica" fica parada no último estado: um robô ou script longe não anda até a câmera chegar.
- **Orçamento de lógica:** com ele, animações de scripts longe da câmera ficam menos fluidas (rodízio).
- **Sistemas que guardam resultado mais tempo:** o grafo da rede fica guardado por até 2 s (ligar ou desligar um switch aparece em até 2 s; cabo novo ou apagado, na hora). Os chamados, em mapa com mais de 5 mil objetos, são conferidos a cada 30 s.
