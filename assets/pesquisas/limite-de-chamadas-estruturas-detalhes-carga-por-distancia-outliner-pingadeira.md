# 57. Limite de chamadas de desenho, estruturas e detalhes do chunk, carga por distância, Outliner, gargalos do 2D e pingadeira (244ª rodada, 14/10/2026)

## 1. Limite de chamadas de desenho

**Pedido:** além do limite de objetos por quadro, poder limitar as chamadas de desenho.

**Onde:** Configurações 3D › Desempenho 3D, logo abaixo do limite de objetos:

- "Limitar chamadas de desenho por quadro" (desligado por padrão);
- "Limite de chamadas de desenho por quadro" (600 por padrão).

**Como funciona:**

- **Peso de cada objeto:** é o número de chamadas que ele gera: malhas × grupos de material, × 2 se a malha projeta sombra com as sombras ligadas.
  - O peso é medido uma vez por nó.
  - Cópias de pool instanciado pesam 0, porque quem desenha é a malha instanciada.
- **O que não é objeto do mapa** (chão, céu, passes de sombra, HLOD, peças assadas): é medido como a diferença entre as chamadas reais do quadro anterior e a soma estimada dos objetos, com média móvel, e descontado do limite.
- **Correção em malha fechada:** o erro entre o limite e as chamadas reais do quadro anterior vai acumulando um ajuste, e assim o total real converge para o limite.
- **Os dois limites valem juntos:** o que chegar primeiro manda.

**Medido** (4 prédios de 2 andares, câmera dentro do primeiro):

| situação | chamadas de desenho |
|---|---|
| sem limite | 1.446 |
| limite de 500 | 473 |

**Limite honesto:** o limite não desce abaixo do que não é objeto do mapa. Nessa cena isso dá ~85 chamadas (chão, céu e HLOD).

## 2. "Fluxo sequencial", estruturas × detalhes e frustum hierárquico

Os prompts "1/2 prompt-IA otimização de fps" pedem, nesta ordem:

1. filtrar os chunks ativos pela posição 3D da câmera;
2. as estruturas primeiro, depois os detalhes ordenados pela distância;
3. parar (`break`) assim que o limite é atingido;
4. frustum hierárquico;
5. dois modos de visibilidade.

O que foi feito para cada passo:

- **Chunks volumétricos:**
  - a chave do bloco ganhou a faixa de altura ("Blocos em 3D", altura de 12 m por padrão);
  - os chunks ativos contam a distância em X, Y e Z;
  - num prédio alto, cada grupo de andares vira um bloco próprio.
- **"Estruturas do chunk":** uma janela nas Configurações 3D lista os tipos do mapa aberto, com a contagem de cada um.
  - O padrão marca pisos, lajes, forros, telhas, pilares, vigas, pingadeiras, abóbadas, cúpulas, escadas, rampas, guarda-corpos, divisórias sanitárias, prédios modulares, terrenos, vias e calçadas.
  - Paredes, portas e janelas são sempre estrutura; objetos com raio ≥ "Raio dos objetos grandes" também.
  - Todo o resto é **detalhe**: só nos chunks ativos.
- **Ordem do limite:** estruturas antes dos detalhes; dentro de cada grupo, do mais perto ao mais longe; `break` no instante em que um dos limites estoura.
  - Teste com limite de 40 objetos, numa cena com mais estruturas que vagas: 0 detalhes desenhados.
- **Frustum hierárquico:**
  - se a caixa do bloco está 100 % dentro do frustum (o vértice mais negativo em relação a cada um dos 6 planos fica do lado de dentro), os objetos dele são aprovados sem teste individual;
  - se o bloco está na borda, cada objeto é testado (esfera da caixa real; entrar em parte basta).
  - Medido: 308 objetos aprovados sem teste e 282 testados.
- **Modo de visibilidade** (Configurações 3D):
  - **Inversão de estado** (padrão, Opção B): como já funcionava. Só muda o `visible` de quem entra ou sai, e os ocultos ficam com a matriz congelada.
  - **Grupo de renderização dinâmico** (Opção A): só durante o `renderer.render()`, a lista de filhos de `_group` é trocada pela lista do quadro: os nós aprovados pelo fluxo, mais os "livres" (chão, luzes, HLOD, assados, lotes agrupados). Fora do desenho a cena continua inteira, então mira, scripts, painéis e reconstruções não percebem nada.
  - Medido: a árvore do quadro tinha 849 de 2.377 nós e desenhou exatamente as mesmas 1.446 chamadas do outro modo.
- **Modularização das estruturas grandes** (fatiar pisos e lajes nos limites dos chunks na geração): **não foi feita nesta rodada.**
  - Hoje um piso grande entra num bloco e alarga a caixa dele.
  - Fica registrado como próximo passo.

## 3. "Fim (far) em 10 m e continuavam 6.471 objetos carregados"

Havia duas causas.

**1. O far escolhido não valia abaixo de 25 m.** Com a neblina ligada, o `EnvironmentTimeSystem` fixava `far = max(25, …)`, então um Fim de 10 m virava 25 m.

- Correção: o mínimo passa a ser o próprio Fim do usuário quando ele é menor que 25 m.

**2. "Carregados" quer dizer montados, e a fila montava tudo.** A fila do `SceneStreamer` montava todos os objetos; só a ordem seguia a distância.

- Agora o **raio de carga** é `min(distância de renderização, far da câmera) + 6 m`. A fila só monta o que está dentro dele.
- Com "Descarregar o que fica longe": a cada 1 s, o que ficou a mais de 1,25 × o raio + 8 m é desmontado e volta para a fila.
  - Malhas, materiais e instâncias são liberados, até 400 por vez.
  - O desmonte é feito por `Engine3D.descarregarObjetos244`.
- Continuam sempre montados:
  - pisos, vias, terrenos, lajes e objetos grandes;
  - prédios de peças (corte por andar);
  - imagens e o que se move;
  - os objetos do **setor** onde a câmera está.

**Medido no campus do Vale** (23.552 objetos, distância de renderização 80 m):

| Fim (far) | objetos montados |
|---|---|
| 10 m | 1.143 |
| 80 m | 3.626 |
| volta para 10 m | caindo: 2.321 após 15 s (até 400 desmontados por segundo) |

Dos 1.143 com far 10 m, a maior parte é do setor onde a câmera está: o chunk atual tinha 1.526 objetos, porque a sala é muito densa.

## 4. Outliner da cena (estilo Blender)

O Outliner abre pelo botão 🌳 no cabeçalho do 3D ou pelas Configurações 3D (`js/outliner.js`).

**Árvore:**

- 🌍 Mundo
  - 🗺️ Setores (ativos / inativos, com os objetos de cada um)
  - 🧊 Chunks (ativo / distante / fora do frustum)
    - 🧱 Estruturas
    - 🪑 Detalhes
      - objetos, paredes, portas, janelas, cabos
  - 🚗 Móveis
  - ✳️ Fora dos chunks

**Como a árvore é montada:**

- os filhos só são montados quando o nó é aberto (300 por vez, com "mostrar mais");
- a cada 0,5 s só as classes e os ícones das linhas existentes são atualizados;
- a árvore é refeita quando a grade de blocos muda (no máximo a cada 2 s), mantendo o que estava aberto.

**👁 Olho** (objeto, chunk, categoria ou setor):

- os nós são escondidos só durante o desenho do quadro (`Engine3D._aplicarOutliner244`), então nenhum corte "desfaz" o olho;
- vale nesta sessão do 3D;
- teste: esconder um chunk derrubou o quadro de 1.446 para 1.022 chamadas.

**↖ Cursor:** o objeto deixa de ser alvo da mira e do clique (`_isPickExcluded`).

**Propriedades (estilo lil-gui):**

- posição X/Y/Z e rotação Y: gravadas no mapa;
- rotação X/Z e escala: só na vista;
- material (cor, opacidade, transparent, roughness, metalness): numa cópia do material, nesta sessão;
- debug ao vivo: passou no frustum (inteiro / em parte / não), distância à câmera, desenhado neste quadro, chamadas estimadas;
- botões "📐 Abrir propriedades" e "🎯 Ir até".

**Limite honesto:** a biblioteca lil-gui não pôde ser baixada (npm, jsDelivr, cdnjs e unpkg recusados pela rede, também no computador do usuário).

- `js/lil-gui-compat.js` implementa do zero o mesmo jeito de usar (`new lil.GUI(...)`, `add`, `addColor`, `addFolder`, `onChange`, `listen`, `disable`…).
- Se a lil-gui oficial for carregada antes dele, ela é usada no lugar.

**Rodapé (F8)** ganhou:

- o chunk atual: objetos (estruturas · detalhes), paredes/portas/cabos, quantos estão desenhados, chamadas estimadas e estado;
- blocos no frustum, testes individuais × aprovados sem teste;
- chamadas dos objetos × limite;
- tamanho da árvore do quadro (modo grupo);
- raio de carga, fila e descarregados.

## 5. Gargalos do zoom no 2D (campus + 473 medidas da Trena)

**Como foi medido:** perfil de CPU (CDP) de 40 passos de zoom.

**Antes:** 71 s ocupados em 5 min, sendo:

- desenho 2D: 37,5 s;
- simulação no relógio do jogo: 21,3 s.

**Achados (em ordem de custo):**

1. **Cabos dos PCs no 2D** (`pc-ui.js`): 668 PCs, e a cada quadro a posição de mundo das duas portas de cada cabo era recalculada (pose do aparelho e lista de portas), além de duas varreduras dos 23 mil objetos. Correções:
   - lista de aparelhos guardada;
   - cabo fora da tela é pulado;
   - posição da porta guardada até o aparelho mudar;
   - abaixo de 6 px/m, linhas retas agrupadas por cor.
2. **Medidas da Trena** (`desenharMedida`): todas desenhadas a cada quadro, com setas, caixa, `measureText` e `fillText`, inclusive fora da tela. Correções:
   - fora da tela não desenha;
   - abaixo de 28 px só o traço;
   - largura do texto guardada.
3. **Chamados de TI** (`TroubleshootingEngine` › "cabo > 100 m"): uma busca na rede inteira a partir de cada um dos 668 PCs. Correção: `NetworkManager.canalRapido`, uma busca que para no primeiro switch, filtra os poucos candidatos antes do estado completo.
4. **No-break** (`PowerContinuity`): "tomada mais próxima" varria os 23 mil objetos por aparelho, a cada passo. Correção: memo de 2 s.
5. **Contador "Itens: N" do rodapé:** montava a lista de navegação inteira a cada quadro, só para mostrar o número. Correção: conta direto, e as cadeias de paredes só são recontadas quando as paredes mudam.

**Depois:**

| | antes | depois |
|---|---|---|
| desenho 2D | 37,5 s | 20,8 s |
| simulação | 21,3 s | 5,8 s |
| `fillText` | 5 s | some do perfil |

O tempo de quadro desse ambiente (rasterização do canvas por software) não vale como FPS real.

## 6. Objetos

**Cúpula, saia com arco:** a aba vertical (continuação do flange de contorno pela saia) agora fica nas duas pontas da saia, girada no ângulo de cada uma. Antes ela ficava parada em ±90°.

**Pingadeira / peitoril** (nova; Estrutura e Acabamento), a partir da foto:

- **Seção** (extrudada ao longo da largura):
  - largura da parede de baixo + projeção para a frente + projeção para trás;
  - topo inclinado para fora;
  - friso (sulco) embaixo de cada aba.
- **Acabamentos:** concreto aparente ou granito.
- **"Assentar sobre a parede mais próxima":** copia o comprimento, o ângulo e o andar da parede, e põe a pingadeira no topo dela, com a parede no meio das abas.
- **"Criar parede em cima":** cria uma parede na mesma linha.
  - Base (Y local) no topo da pingadeira.
  - Altura até o pé-direito.
  - Espessura 3 cm menor, recuada como na foto.
- Teste: parede de 1,1 m + pingadeira de 6 cm + parede de 1,64 m, no mesmo andar.

## 7. Pergunta: as peças assadas usam InstancedMesh?

**Não.** Assar junta as peças paradas de cada bloco numa malha fundida por material (BufferGeometry).

**InstancedMesh já é usado pelo motor** para objetos de perfil simples repetidos do mesmo tipo e andar (4 ou mais; `_rebuildInstancedPools`).

**O que os dois economizam:** chamadas de desenho, ou seja, trabalho da CPU para mandar as coisas à placa.

**O que não economizam:** o corte de pixels. A placa de vídeo rasteriza e recorta cada triângulo do mesmo jeito, instanciado ou não. Por isso "infinitamente mais rápido" no recorte não procede.

**Quando usar cada um:**

- **instância:** milhares de cópias iguais, com uma geometria só em memória;
- **fusão:** peças diferentes (estrutura).

Nos dois casos o teste de frustum do three.js é do conjunto inteiro, não de cada cópia.

Assar com instâncias (cadeiras iguais de um bloco virarem uma InstancedMesh) é um próximo passo possível.

## 8. Testes (automatizados, Chromium por software)

**p244t.js: 20 verificações, todas passando:**

- opções novas e a janela de estruturas;
- blocos 3D e estruturas/detalhes;
- limite de chamadas;
- frustum hierárquico;
- estruturas antes dos detalhes;
- modo grupo;
- rodapé;
- Outliner: árvore, estado, olho, cursor e propriedades;
- pingadeira (assentar e parede em cima);
- carga e descarga por distância;
- contador do 2D;
- sem erros de JavaScript.

**Regressão:**

| teste | verificações | resultado |
|---|---|---|
| p243t | 29 | todas passando |
| p242c | 12 | todas passando |
| p241c | 9 | todas passando |

**Campus:** medido à parte (seção 3).
