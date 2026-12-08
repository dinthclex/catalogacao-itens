# 58. Snap da Trena, colar no mesmo lugar, caminho das pastas, aba ↔ pasta, um balão só nos titles, viga-parapeito e chapa em U entre viga-calhas (245ª rodada, 14/10/2026)

## 1. Snap da Trena nos dois modos

**Pedido:** com a Trena selecionada, o snap deve valer para "Conforme a grade" e para "Manual":

- 🧲 do cabeçalho ligado → segue o valor dele;
- 🧲 desligado → fica só no limite da grade, ou seja, a distância entre dois pontos da grade com o zoom no máximo.

**Defeito:** com o snap desligado e "Conforme a grade" ativo, ainda agia como ligado.

**Causa:** `MapView._worldPointForMedida` forçava `gridSnap = true` no renderer e só **depois** lia o passo (`_passoMedida2D`). O passo, então, sempre via o 🧲 "ligado" e devolvia o valor do campo (10 cm por padrão).

**Correção:**

- O passo é lido antes de forçar o snap.
- 🧲 desligado → `_passoGradeMinimo245()`. É o mesmo passo do snap padrão do 2D no zoom máximo (`passoZoomMax235`: o valor fixo das Configurações 2D, se houver). Se não houver, é a distância entre os pontos da grade no zoom máximo (`_gridDotStepAtMaxZoomMeters`).
- O comprimento final da medida também fecha nesse passo (`_ajustarComprimentoMedida`).
- Os títulos dos botões "Conforme a grade" / "Manual" explicam a regra.

**Teste:** com o 🧲 em 0,5 m, o ponto cai em múltiplos de 0,5 m. Desligado, o mesmo ponto fica livre até 0,1 mm (−8,6498; −0,5047).

## 2. Copiar e colar

**Uma medida colava duas.** Desde a 235ª, a medida da Trena já vem em `_collectSelectedRefs`, e o bloco "extras" de `_clipboardCutOrCopy` a acrescentava de novo. Agora fica uma entrada por elemento (deduplicação por `tipo:id`).

**Mesma posição exata.** `_clipboardPaste` deslocava a cópia (`_deslocamentoColar`) para não cair em cima do original. Agora o deslocamento é zero, para um ou vários objetos.

**Teste:** 3 objetos copiados (escada, mesa, cadeira) foram colados nas coordenadas idênticas às dos originais.

## 3. Camadas

**Caminho com nomes.** Ao entrar numa pasta, cada 📁 do caminho mostra o nome ao lado, cortado com "…" se for longo.

- Opcional em Configurações 2D › 🗂️ Janela Camadas › "Nome de cada pasta no caminho" (`camadasTrilhaNomes245`, ligado por padrão).
- Desligado: só os ícones, como antes, com o nome da pasta atual no fim.

**Aba ↔ pasta.** Na ⚙️ da aba aparecem dois botões:

- "📁 Transformar em pasta": vira grupo no formato pasta, no mesmo lugar;
- "🔁 Transformar em grupo".

Na ⚙️ da pasta/grupo, "🗂️ Transformar em aba" sobe ela para o 1º nível. `LayerTree.converter(map, id, formato)` ganhou o formato opcional.

## 4. Titles: um balão só

O app já trocava o balão nativo pelo próprio (`js/titulo-script.js`, com a linha 📜 de script), mas só tirava o `title` do elemento sob o cursor. Por isso ainda apareciam dois balões em três casos:

- **Ancestral com `title`:** o navegador mostrava o balão nativo do ancestral mais próximo que também tinha `title` (ex.: botão dentro de uma barra com title).
- **`<title>` de ícones SVG:** abria o balão nativo junto com o do app.
- **Title regravado durante o hover:** código que muda `el.title` com o cursor em cima (painéis que atualizam ao vivo) reabria o nativo.

**Agora, enquanto o cursor está em cima:**

- os ancestrais também ficam sem `title`;
- o `<title>` do SVG sai do DOM, e o texto dele vira o balão do app;
- um `MutationObserver` manda o title regravado para o balão do app.

Ao sair, tudo volta como estava.

## 5. Viga-parapeito: Forma = placa

**Antes:** Largura × Altura × Profundidade eram a caixa do conjunto (placa + perna do T). A placa tinha espessura própria e ficava encostada na frente da caixa, então mudar a Profundidade não mudava nada no 3D.

**Agora:**

- A Forma é a placa: a Profundidade é a espessura dela, e o campo "Espessura da placa" é o mesmo valor.
- A perna do T sai atrás da placa com medidas próprias: projeção, espessura, posição e a nova **largura**, centrada (padrão: a largura toda).

**Objetos antigos:** sem a marca `v245`, com caixa = placa + perna, continuam com o mesmo desenho. Quando o painel abre, viram o formato novo, e a posição é corrigida para a placa não sair do lugar.

**Medido (caixa 3D):**

| situação | profundidade |
|---|---|
| placa de 8 cm + perna de 40 cm | 0,48 m |
| Profundidade 25 cm | 0,65 m |
| sem perna | 0,25 m |
| objeto antigo | 0,48 m (igual) |

## 6. Emenda entre viga-calhas (chapa dobrada em U)

**Pedido:** a peça da foto é "como uma chapa dobrada nas pontas, ficando um U, e fica entre uma e outra viga-calha na dimensão mais comprida".

Na foto (vista de baixo), é a faixa escura entre duas viga-calhas lado a lado: a chapa em U corre ao longo do comprimento, no vão entre as abas das duas vigas.

**Peça padrão ('entre'):** chapa de aço dobrada em U.

- O fundo fecha o vão entre as abas.
- As duas dobras encostam nas bordas das abas de concreto, com o topo no nível do topo das vigas.

**Medidas estimadas** pela viga-calha padrão:

| medida | valor |
|---|---|
| comprimento | 6 m (o da viga) |
| vão interno | 10 cm |
| abas do U | 8 cm (a espessura da aba de concreto) |
| chapa | 4,75 mm (3/16") |

**No objeto:** Largura = comprimento, Profundidade = largura externa do U, Altura = altura das abas.

**Painel:**

- vão interno, altura das abas, espessura;
- abertura: U para cima, ou invertido como tampa;
- acabamento.

**"🔗 Encaixar entre as duas viga-calhas mais próximas"** acha as duas vigas paralelas (±3,4°, mesmo andar, vão de até 1 m) e ajusta:

- ângulo;
- comprimento do trecho em que elas correm juntas;
- vão: a distância real entre as abas;
- topo no topo das vigas.

**Teste:** vigas a 1,01 m de eixo a eixo. O vão achado é de 10 cm, com 6 m de comprimento e a peça no meio.

**Alternativas** para a junta ponta com ponta:

- luva interna: forra o canal no perfil do V, com parafusos M12;
- cinta externa.

Nesse caso, "Encaixar" põe a peça no meio da junta das duas vigas.

## 7. InstancedMesh: só para peças idênticas — e o "assar com instâncias"

**Regra:** uma peça só vira instância (`THREE.InstancedMesh`) quando as cópias são **idênticas** nas três coisas:

- **mesmo modelo**, com os mesmos parâmetros;
- **mesmas medidas**: uma viga de 6 m e outra de 5,9 m são geometrias diferentes;
- **mesmo material**: materiais lisos de cores diferentes podem dividir a instância, com a cor por cópia.

A instância guarda uma geometria só e muda apenas a matriz (posição, giro, escala) de cada cópia. Peças com script, que se mexem ou acendem, ficam de fora.

**Antes da 245ª:**

- `_rebuildInstancedPools` só instanciava objetos genéricos de catálogo (≥ 4 do mesmo tipo).
- O Assador só fundia (`BufferGeometry` por material e célula).

**Assar com instâncias (novo no motor de Assar, `js/assador.js`):**

- **Onde:** caixinha 🧬 no painel 🔥 Assar (padrão ligada, `assarInstancias245` / `Assador.instancias`).
- **O que faz:** em cada célula de 40 m, as partes idênticas que aparecem 3 ou mais vezes viram um InstancedMesh. Elas são comparadas pelo conteúdo da geometria (`geoHash`: contagens + amostras dos vértices a 0,1 mm, porque o ObjDet cria uma geometria nova por objeto) + a chave do material.
- **O resto:** continua na fusão.
- **Painel:** mostra "N cópias iguais em M instâncias".
- **Comparação:** as duas dão 1 chamada de desenho por material e célula. A instância guarda os vértices de uma cópia só (a fusão copia os de todas) e assa mais rápido.

**Teste:** 8 viga-calhas idênticas + 1 diferente, assadas.

| modo | resultado |
|---|---|
| com instâncias | 8 cópias em 1 instância + 1 malha fundida (a diferente) |
| desligado | 1 malha fundida |

Documentado na ajuda do Assador ("🧬 Assar com instâncias") e na documentação da otimização (FAQ "Quando uma peça pode virar instância?").

## 8. Como foi feito o arranha-céu de objeto único — e o passo a passo para um mapa grande

O arranha-céu do exemplo (`mapa-exemplo-238-arranha-ceu-objeto-unico.json`, tipo `arranha-ceu-compacto`, `js/objetos/od-arranha-ceu-compacto.js`) **não é um mapa convertido**: é um objeto escrito em código que monta o prédio sozinho.

- **Fora:** fundido por material, ~15 chamadas de desenho.
- **Dentro, por andar:** de longe, nada do interior existe. No térreo, só o lobby; dentro do prédio, só o andar da câmera e os vizinhos (±1); um andar é montado por quadro e os distantes são descartados.
- **Mesas, cadeiras e monitores:** em InstancedMesh, 3 chamadas de desenho por andar.
- **Cada andar:** ainda passa pelo InteriorCulling e pelo ChunkCulling.

**Passo a passo** para um mapa de peças (também na ajuda do Assador, "🏙️ Passo a passo"):

1. **Padronize as peças repetidas:** mesmo modelo, medidas e material. Copiar e colar garante isso.
2. **Organize por andar e camada:** um piso por pavimento; camadas/pastas por assunto (estrutura, mobília, instalações). "Assar o mapa todo" cria um grupo por camada.
3. **Crie setores de renderização** (Setores / Setor automático), um por andar ou bloco. Fora do setor da câmera, a lógica para.
4. **Ligue o corte por chunks** (Configurações 3D › Desempenho 3D): chunks ativos, blocos 3D com a altura de um andar, estruturas do chunk, limite de objetos/chamadas de desenho.
5. **🔥 Assar** a estrutura e a mobília parada com 🧬 Assar com instâncias ligado.
6. **Deixe de fora o que se mexe ou acende:** o Assador já faz isso sozinho.
7. **Ajuste o Fim/distância de renderização**, com "Carregar por distância" ligado.
8. **Confira com o F8 e o 🌳 Outliner.** Meta: poucas centenas de chamadas de desenho por quadro.
9. **Partes:** asse só um prédio ou um andar num grupo próprio. Para editar depois, desasse (♨️), mexa e asse de novo.

**Diferença que fica:** num mapa de peças, a peça assada fica sempre montada (é estrutura). O que não carrega de longe é o que está além do Fim. Prédios de peças do próprio app já têm a fusão por andar e o botão "🏢 Compactar em objeto único".

**Observação do teste:** com os chunks ativos e o HLOD ligados, objetos grandes distantes são desenhados pelo HLOD e ficam fora do Assador naquele momento (a peça escondida por outro sistema não é fundida, para não sumir quando aquele sistema a mostrar de novo).

## 9. Andar atual + os dois adjacentes, setores no debug e editor de faces

**Objetivo:** um mapa tão rápido quanto o arranha-céu de objeto único. Fica montado o setor/andar atual e os dois adjacentes; olhando de fora, nada de dentro entra na árvore do three.js.

**Setores vizinhos** (`map.setores3D.vizinhos`, padrão ligado; Configurações 3D › 🧊 Setorização):

- Além do setor desenhado onde a câmera está, ficam ativos os setores desenhados cujas caixas encostam nele (≤ 0,6 m; caixa envolvente de cada caixa orientada, cache por versão das caixas).
- Com um setor por andar, isso é o andar de cima e o de baixo.
- Objeto de setor inativo não é montado (`_buildOneObjectMesh` recebe "não"): não entra na cena, nem no frustum, nem no clique. Ao sair do setor, as malhas dele são liberadas.
- **Teste:** 4 caixas empilhadas, câmera no Andar 1 → ativos Andar 0, 1 e 2.

**Setores no debug** (Configurações 3D › Debug › "Mostrar os setores", `debugSetores245`; `js/setores-debug.js`):

- Grupo à parte na cena, fora do clique, do orçamento e do corte.
- Setores desenhados: arestas na cor do setor + nome.
- Setores automáticos: cinza tracejado, os 400 mais perto.
- Setor ativo: verde.

**Editor de faces** ("Editar os setores puxando as faces", `debugSetoresEditar245`):

- Como no Modelador: a face apontada acende; clicar e arrastar puxa/empurra só aquela face, com passo de 5 cm e mínimo de 30 cm.
- O lado oposto fica parado: o centro anda metade do arraste.
- Ao soltar, grava largura/profundidade/altura/x/y/elevação no objeto `setor-render`.
- Arrastar uma caixa automática cria um setor desenhado.
- Face de frente para a câmera: arrastar para cima = para fora (60 px por metro).

**Passo a passo:** na ajuda do 🔥 Assar ("🏙️ Passo a passo").

**Limites honestos:**

- Paredes, portas e janelas desenhadas à mão não seguem setores. Asse-as para ficarem baratas; só os prédios de peças do app trocam paredes por casca de fachada.
- Peça assada fica sempre montada, então a mobília de cada andar deve ficar sem assar para seguir o setor.

**Documentação do arranha-céu (objeto único):** o "como foi feito" agora tem título próprio, "🏗️ Como foi feito" (campo `f` em `objdocs.js`), ao lado de "O que é" e "Como usar".
