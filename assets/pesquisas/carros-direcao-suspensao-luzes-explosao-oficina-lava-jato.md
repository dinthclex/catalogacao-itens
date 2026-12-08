# 64. Sistema do carro: entrar com E, direção com dinâmica, suspensão por roda, luzes, câmeras, danos com explosão, oficina e lava-jato (251ª rodada, 15/10/2026)

**Pedido:**

> "Deve-se poder entrar/sair nos carros com o 'E' também. As curvas devem ser realísticas, não retas. Devem considerar a dinâmica do carro, sem gastar muito processamento. Animação de abrir e fechar da porta, arranque do carro, frenagem, subindo na calçada, deve haver molejo dos amortecedores, piscas alertas, faróis e luzes traseiras, colisão, danificação (dependendo do dano, o carro ficar inutilizado, começar a sair fumaça ou pegar fogo e, depois, explodir). Deve ter uma oficina na cidade para reparar o carro, lava-jato, também. Deve haver mais carros (além dos atuais) com arredondamentos, sem serem quadrados com poucas curvas (como os carros de antigamente). Toda a sistemática do carro. Deve ser possível colocar a vista dentro do carro, fora atrás do carro (próximo), fora atrás do carro (longe) e fora do carro na frente."

Também foram seguidos os arquivos `1a prompt-intermediário carros.txt` e `1b prompt-IA carros.txt`.

**Arquivos:**

- `js/objetos/od-carro-sistema.js`, novo: `window.CarroSistema`;
- `js/objetos/od-oficina.js`, novo: `window.ODOficina`;
- `js/objetos/od-veiculos.js`: portas, setas, luz de ré e 6 modelos arredondados;
- `js/objetos/od-transito.js`: curvas da IA;
- `js/engine3d.js`: carros sumindo longe da câmera.

## 1. Entrar e sair

| ação | o que acontece |
|---|---|
| a pé, a menos de 1,5 m da caixa do carro | aparece o rótulo flutuante **[E] Entrar — nome do carro** sobre o teto, projetado na tela como um CSS2D |
| **E** (ou clique no carro, como antes) | a porta do motorista (lado esquerdo) abre girando na dobradiça dianteira; a câmera desliza da posição a pé até a de pilotagem (0,9 s); a porta fecha com o "tum" da trava; o motor dá a partida |
| **E** dentro do carro (abaixo de 7 km/h) | a porta abre, a pessoa sai 2 m à esquerda e a porta fecha atrás |

Detalhes:

- **Ordem de prioridade:** se a mira estiver em outro objeto com interação (gaveta, cadeira…), o E vai para ele.
- **Perseguição policial:** durante a missão, as teclas continuam com ela.
- **Relógio da animação:** a sequência segue o relógio do quadro, e não temporizadores. Em máquina lenta, a animação acompanha a cena.

## 2. Direção: curvas com dinâmica, sem motor de física pesado

**Modelo de bicicleta:** as duas rodas de cada eixo viram uma só.

- **Forças laterais dos pneus:** `Fy = μ·Fz·tanh(C·α / μ·Fz)`. São lineares no começo e saturam no atrito.
  - α é o ângulo de deriva;
  - a rigidez é de 13 a 14 × a carga do eixo;
  - μ = 0,95 no seco e 0,62 na chuva.
- **Equações:**
  - `v̇x = (Fx − Fyf·sen δ)/m + vy·r`
  - `v̇y = (Fyf·cos δ + Fyr)/m − vx·r`
  - `ṙ = (a·Fyf·cos δ − b·Fyr)/Iz`
  - Integração em sub-passos de 8 ms, cerca de 40 contas por quadro.
- **Círculo de atrito:** a força de tração ou de freio consome parte da aderência lateral do eixo que a transmite.
  - Tração dianteira na maioria dos carros; traseira nos esportivos, picapes, furgões e elétricos.
  - Com tração traseira, acelerar forte na curva faz a traseira sair.
- **Freio de mão (Espaço):** a traseira fica com 32 % da aderência e o carro derrapa.
- **Devagar (< 2,5 m/s) e em ré:** geometria de Ackermann pura, sem deriva, para manobrar com precisão.
- **Esterço gradual:** até 34° parado, menos com a velocidade; volta sozinho ao centro.
- **Câmbio automático:** 6 marchas por faixa de velocidade.
  - Na troca, a força cai a 35 % por 0,22 s: o tranco aparece na arfagem.
  - Rotação de 850 a 6.050 rpm.
- **Colisão:** a caixa do carro é testada contra paredes, objetos, lotes, outros carros e trens (`ObjDetVeiculos.colisao`). A batida:
  - devolve 22 % da velocidade;
  - dá dano proporcional à velocidade acima de 7 km/h;
  - faz a câmera tremer e toca o som da batida.

**Medido no teste (`p251d`, hatch moderno, ficha de 0 a 100 km/h em 9,8 s):**

| manobra | resultado |
|---|---|
| 0 a 100 km/h | 9,2 s (marcha 4) |
| 100 a 0 km/h | 43 m, em 3,2 s (≈ 9 m/s², como com ABS) |
| curva a 60 km/h, esterço todo, seco | aceleração lateral máxima de 8,0 m/s² (< μg); sai de frente; deriva lateral máxima de 1,2 m/s |
| a mesma curva na chuva | 5,1 m/s² |
| freio de mão na curva | deriva de 8,4 m/s (o carro roda e para) |

**Combustível e bateria (0 a 100 %):**

- autonomia de jogo de 120 km (elétrico: 90 km);
- parado dentro do lote de um posto, abastece (ou recarrega) 9 % por segundo;
- sem combustível, o carro não acelera.

**Sujeira:**

- sobe com a distância (0,02 % por metro, 3 × na chuva);
- a tinta escurece para um marrom-terra, fica fosca e perde o verniz.

## 3. Suspensão: subir na calçada e molejo

**Altura sob as rodas:** é lida sob cada uma das 4 rodas, como os 4 raios para baixo do pedido.

- **Na rua, avenida e cruzamento:** pelo perfil da via. Asfalto a 3 cm; calçada e canteiro a 15 cm.
- **Rampas e pisos baixos:** pelo topo do objeto, até 34 cm acima do piso do carro. Acima disso já é obstáculo.

**Inclinação:**

- O plano das 4 rodas inclina o carro inteiro (arfagem e rolagem do terreno).
- A sobra de cada roda sobe ou desce só aquela roda: a roda sobe o meio-fio antes do carro.

**Carroceria:** segue por molas amortecidas (rigidez 95, amortecimento 7,5; cerca de 1,5 Hz) em três graus de liberdade.

| grau | o que move a carroceria |
|---|---|
| altura | o tranco do degrau (a carroceria fica para trás e volta balançando) e as irregularidades do asfalto |
| arfagem | a aceleração: no arranque o nariz sobe (0,0045 rad por m/s²); na frenagem o nariz mergulha |
| rolagem | a força centrípeta (v·ω): a carroceria inclina para fora da curva |

**Custo:**

- o carro dirigido amostra o piso a cada quadro;
- os outros a 10 Hz, até 45 m da câmera, e só quando mudam de lugar.

## 4. Luzes

| luz | quando |
|---|---|
| faróis | **L** alterna automático (à noite e na chuva), ligado e desligado. No carro dirigido, 2 SpotLights (55 m, 24°); nos outros só o emissivo, sem custo. Os carros autônomos acendem à noite. |
| lanternas e freio | lanterna acesa com os faróis; freio forte ao frear |
| ré | branca, engrenando a ré |
| setas | **Z** esquerda, **X** direita, com o tique do relé. Os carros autônomos ligam a seta 30 m antes de virar. |
| pisca-alerta | **G**. Os carros avariados (muito danificados ou inutilizáveis) ficam com o alerta ligado sozinhos. |
| buzina | **B**, duas notas de 415 e 495 Hz |

Os faróis do carro dirigido ficam sempre na cena, só com a intensidade mudando. Ligar ou desligar uma luz faria o three.js recompilar todos os materiais.

## 5. Câmeras (C)

| vista | posição |
|---|---|
| **Dentro do carro** | olho do motorista (banco esquerdo, entre a coluna B e o para-brisa), com painel, volante e colunas; acompanha a arfagem da carroceria |
| **Atrás (perto)** | 1,05 × o comprimento + 1,6 m atrás; segue o rumo com atraso e acompanha a deriva |
| **Atrás (longe)** | 2,1 × o comprimento + 4,5 m atrás, mais alta |
| **Na frente** | 3,4 m à frente do para-choque, olhando o carro |

- A troca é suave (0,55 s) e a vista escolhida fica gravada.
- **Olhar em volta:** com o ponteiro travado, o mouse gira a vista; depois de 1,6 s ela volta sozinha.

## 6. Danos, fumaça, fogo e explosão

| dano | estado | o que acontece |
|---|---|---|
| < 20 % | Intacto | tinta limpa |
| 20 % | Amassado | amassados e riscos |
| 50 % | Muito danificado | fumaça clara saindo do capô (Points); perde potência (até −38 %); o motor falha no som; pisca-alerta |
| 80 % | Inutilizável | fumaça escura; não anda |
| ≥ 90 % (nesta sessão) | — | depois de 12 s parado assim, o motor pega fogo |
| 100 % | Pegando fogo | chamas laranja e luz tremulando; batida acima de 75 km/h que chega a 100 % pega fogo na hora |
| 5 s depois | **Explosão** | ver abaixo |

**A explosão:**

- **Clarão:** PointLight de 900 cd, e a luz ambiente fica 4 × mais forte por 100 ms.
- **Fogo e fumaça:** bola de fogo, fumaça subindo e onda no chão.
- **Detritos:** 46 estilhaços (InstancedMesh) com gravidade e quique, e 140 brasas.
- **Som e tremor:** estrondo grave com queda pela distância; a câmera treme.
- **Carros vizinhos:** os que estão a até 7,5 m levam dano e podem explodir em cadeia.
- **Carcaça:** o carro vira a carcaça carbonizada, com luzes e fiação mortas.
- **Guincho:**
  - abre o chamado **🚛 Guincho — carro carbonizado na via** no help desk (TroubleshootingEngine);
  - a Empresa de Serviços Urbanos manda um robô;
  - ao concluir, a carcaça é levada para um box livre da oficina mecânica mais próxima, que a reconstrói.

A dica "Pare o carro…" e a ejeção de quem está dentro valem também na explosão.

## 7. Oficina mecânica e lava-jato (categoria Objetos da cidade)

### `oficina-mecanica`

- **Tamanho:** 20 × 16 m.
- **Galpão aberto com 2 boxes de 7 m:**
  - piso epóxi e faixas amarelas;
  - enroladeiras recolhidas;
  - elevador de 2 colunas no box 1.
- **Braços robóticos:** 2 por box, de 6 eixos (4 animados), com cabo, motores e faixa de segurança no piso; um de solda/funilaria, outro de polimento.
- **Painel de LED por box:** LIVRE, FUNILARIA ou RECONSTRUÇÃO, com a %.
- **Escritório:** balcão, tela, quadro de horário.
- **Equipamentos:** armário e carrinhos de ferramentas, rack de pneus, compressor e tambores de óleo.

**Funcionamento:**

- Carro parado dentro das faixas de um box: os braços trabalham, com faíscas de solda e luz azulada piscando.
- No box 1 o elevador sobe o carro 1,1 m.
- **Duração:** 4 s + 0,1 s por ponto de dano; carcaça carbonizada, 18 s.
- **Fim:** dano 0, sem fogo, sem carcaça, e o orçamento em R$ na mensagem.
- Se o carro sair do box, o serviço é interrompido.

### `lava-jato`

- **Tamanho:** 14 × 10 m.
- **Estrutura:** cobertura com letreiro, pista com guias das rodas e canaleta, trilhos e reservatórios de reúso.
- **Pórtico móvel:**
  - 2 escovas verticais azuis, que se encostam nas laterais do carro e giram;
  - 1 escova horizontal vermelha, que desce até o teto;
  - barras de espuma e de enxágue com bicos, e secador.
- **Robô de pré-lavagem:** braço com lança de alta pressão.
- **Aspirador.**

**Ciclo de 14 s com o carro parado no centro:**

1. pré-lavagem (o robô jorra água);
2. espuma (o pórtico passa);
3. escovas (vai e volta);
4. enxágue;
5. secagem.

No fim, a sujeira fica em 0 %.

### Na cidade

- No `mapa-exemplo-cidade.json` foram postos:
  - a oficina, de frente para a rua leste (x = 84,3, y = 30);
  - o lava-jato, com a pista ligada à mesma rua (x = 56, y = 60).
- Metade dos carros autônomos passou a usar os modelos arredondados.

## 8. Modelos arredondados (`carroCurvo`)

**Construção:**

- perfil lateral desenhado com curvas de Bézier e extrudado com bisel (cantos boleados);
- estufa de vidro arredondada (hatch, fastback ou monovolume), com colunas A/B/C;
- pintura PBR com verniz (MeshPhysicalMaterial com clearcoat);
- faróis de LED, lanterna em barra, retrovisores, difusor e escapamentos.

| modelo | medidas |
|---|---|
| Hatch moderno 1.0 turbo | 4,07 × 1,74 × 1,47 m |
| Sedã fastback (teto em arco, teto preto) | 4,70 × 1,82 × 1,43 m |
| SUV cupê 1.3 turbo | 4,48 × 1,84 × 1,60 m |
| Elétrico (sem grade, barra de LED, bateria no assoalho) | 4,69 × 1,85 × 1,44 m |
| Monovolume / minivan 7 lugares | 4,78 × 1,83 × 1,72 m |
| Cupê esportivo 2 lugares | 4,38 × 1,88 × 1,28 m |

**Em todos os modelos (antigos e novos):**

- as duas portas dianteiras são peças separadas, com dobradiça;
- setas na frente, atrás e no paralama;
- luz de ré.

## 9. Trânsito autônomo: curvas mais reais

**Antes:** a curva tinha um limite fixo de 6 m/s, e os carros trocavam de direção a cada vértice do caminho.

**Agora:**

- **Velocidade da curva pelo menor raio do caminho:** `v = √(a_lat · R)`, com a_lat = 3,2 m/s² (curva confortável) e limites de 2,5 a 14 m/s.
- **Manobra escolhida 40 m antes:**
  - o carro freia com 2,8 m/s² até a velocidade da curva;
  - liga a seta a 30 m.
- **Direção pela diferença central ao longo do caminho:** gira suave.
- **Carroceria:** passam a ser calculadas a aceleração longitudinal (arfagem) e a centrípeta suavizada (rolagem).

## 10. Correção: carros sumindo a mais de 10 m da câmera (`engine3d.js`)

- **Causa:** no corte por blocos (chunks ativos), o grupo de topo de cada veículo não entrava na lista dos "já cobertos". Por isso era tratado como **cabo** (patch cord), que só aparece a até 10 m da câmera.
- **Falha extra:** o teste dos veículos usava a posição *local* das malhas. Ela fica perto de 0, porque as malhas são filhas do grupo do carro.
- **Agora:**
  - o topo do veículo entra na lista;
  - o teste usa a posição no mundo (matrixWorld);
  - o grupo do carro nunca fica com a matriz congelada perto da câmera ou depois de mudar de lugar (guincho, oficina).

## Teclas

| tecla | função |
|---|---|
| E | entrar ou sair |
| W / S | acelerar; frear e ré |
| A / D | virar |
| Espaço | freio de mão |
| C | câmera |
| L | faróis |
| Z / X | setas |
| G | pisca-alerta |
| B | buzina |
| mouse | olhar em volta |

## Testes (automatizados)

- **`p251d`, dinâmica:** 0 a 100, 100 a 0, curva no seco e na chuva, freio de mão, batida, sair.
- **`p251b`, a pé:**
  - rótulo E, porta abrindo e fechando, suspensão na calçada (4 rodas a 15 cm), HUD;
  - arranque, freio (lanterna 3), 4 câmeras, faróis (2 spots) e alerta.
- **`p251h`, serviços:**
  - oficina com elevador (dano 25 → 0);
  - lava-jato (sujeira 55 → 0);
  - fogo → explosão → carcaça, chamado de guincho e vizinhos danificados;
  - guincho levando a carcaça à oficina.
- **`p251i`, trânsito:** setas e rolagem suave (máximo de 3,6 m/s²).
- **`p251m`, perseguição:** a missão continua com as teclas dela.
- **Regressão:** testes das rodadas 244 a 250 (todos OK).
