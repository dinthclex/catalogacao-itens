# 60. Estradas e ferrovias pelo cabeçalho, construtoras com máquinas, tuneladora, marginais e passagens de nível, asfalto realista, estacionamento, residencial e lavanderia (247ª rodada, 15/10/2026)

Arquivos de prompt: "1a/1b construção de estradas e trilhos", "1a/1b estacionamento, residencial e lavanderia", "1a/1b asfalto realista", "1a/1b sistemas da cidade".

## 🛣️ Estradas e ferrovias pelo cabeçalho do mapa 2D (247ª rodada)

Agora a construção de estradas e ferrovias é desenhada no **cabeçalho da grade do mapa 2D**, ponto a ponto, com retas, curvas de Bézier, snap de 15°, pontes e trechos no subsolo. A via pode sair **já construída** ou ficar como **planta de planejamento**: nesse caso uma empresa a constrói passo a passo com as máquinas de verdade, e uma **tuneladora** abre os túneis.

### Como usar

1. No mapa 2D (Planta baixa), escolha **Objetos › Estrada** (ou **Ferrovia**). O cabeçalho ganha a seção **🛣️ Traçado**.
2. Escolha o modo:
   - **▦ Bloco inteiro**: funciona como antes. Um clique carimba o objeto inteiro.
   - **✎ Livre**: você clica ponto a ponto na grade.
3. No modo Livre, escolha o tipo dos **próximos** trechos:
   - **╱ Reto**: segmento de reta do ponto anterior até o clique.
   - **∿ Curvo**: Bézier cúbica que sai tangente ao trecho anterior. Clique e **arraste** para dar a direção da curva no ponto, como a caneta dos editores vetoriais.
   - **◇ Alças**: mostra os pontos de controle (losangos rosa). Arraste-os para ajustar a curva.
4. **∠ 15°** (ligado por padrão): a direção a partir do ponto anterior trava em 0°, 15°, 30°, 45°… O 0° é o eixo +X (leste). Segure **Shift** para inverter o snap enquanto desenha. O comprimento arredonda de 0,5 em 0,5 m. Ao lado do cursor aparecem o ângulo e o comprimento do trecho.
5. Altura do terreno para os próximos trechos:
   - **▬ Nível**: no nível do chão.
   - **🌉 Ponte**: trecho elevado (7 m na rodovia, 8 m na ferrovia), com pilares automáticos que descem até o chão ou o relevo.
   - **⛏️ Subsolo**: trecho a −9 m, uma galeria/túnel fechado.
   - Para mudar um trecho já desenhado, clique no **selo** no meio dele (— / P / S).
6. Escolha **📐 Planta** (planta de planejamento) ou **✅ Já construída**. A escolha vale também para o modo Bloco.
7. Para concluir: **Enter**, **duplo clique** ou **✔ Concluir**. Clicar no 1º ponto fecha um circuito.
   - **Backspace** desfaz o último ponto e **Esc** cancela.
   - **PageUp/PageDown** muda a altura do próximo ponto (±0,5 m; com Shift, ±5 m).
   - As pontas encaixam nas pontas de outras estradas e ferrovias, que assim ficam ligadas para o trânsito.
8. Para a obra andar, coloque no mapa a empresa responsável e abra o **Ver em 3D**:
   - estradas: **Construtora viária** (Objetos da cidade);
   - trilhos: **Operadora e construtora ferroviária**.

O pan com o botão do meio ou o direito e o zoom da roda continuam funcionando durante o desenho.

### O que se vê

- **2D**:
  - a parte pronta tem a cor da via;
  - a base fica cinza e a terraplenagem fica marrom;
  - o resto aparece como guia tracejada azul-clara com o eixo amarelo;
  - os túneis são tracejados: marrom = já revestido, claro = falta escavar;
  - um rótulo mostra "📐 planta de planejamento" ou "🏗️ obra NN %", e o marcador **TBM** indica onde a tuneladora está.
- **3D**:
  - a via só existe até a frente de obra;
  - depois dela vêm uma faixa azul translúcida, traços amarelos e piquetes laranja de topografia a cada 20 m;
  - as pontes ganham laje e pilares à medida que a obra passa;
  - os túneis são revestidos anel a anel (aduelas), com luminárias e pórticos nas bocas.
- **Painel do objeto** (〰️ Traçado):
  - andamento da obra, túneis e pontes encontrados;
  - botões "✅ Marcar como já construída" e "📐 Voltar à planta de planejamento";
  - altura das pontes e profundidade do subsolo;
  - uma coluna "trecho" (—/🌉/⛏️) na lista de pontos.

### As empresas e as máquinas

**Construtora viária** (sede com escritório, garagem, usina de asfalto e pilhas de agregado). Ela pega a estrada em planta mais próxima e trabalha numa esteira de trechos de 20 m:

| Etapa | Máquinas |
|---|---|
| Terraplenagem | motoniveladora + escavadeira + caminhão basculante |
| Ponte/viaduto | caminhão-guindaste ergue os pilares e a laje |
| Base de brita | rolo compactador |
| Asfalto | vibroacabadora + rolo + basculante alimentando o silo |
| Túnel | **tuneladora** (8 m por avanço), antes da terraplenagem chegar nele |
| Fim | sinalização |

Detalhes do funcionamento:

- As máquinas saem do pátio da sede, andam pelo traçado até a frente de obra e avançam com ela. Os operários (robôs humanoides) trabalham ao lado da máquina líder.
- O painel da sede tem a **velocidade da obra** (0,5× a 10×) e a lista das estradas planejadas.

**Operadora ferroviária**: além das obras pelo projeto ASCII, ela pega as ferrovias de traçado livre em planta.

- A ordem é: túneis (tuneladora) → trilho em trechos de 20 m → catenária em vãos de 50 m (só nos trens que usam catenária).
- O **auto de linha** fica na ponta da via assentada, com um pórtico que leva os dormentes.
- O **veículo de catenária** tem plataforma elevatória e bobina de fio.
- Caminhão, guindaste e operários continuam como antes.
- Concluída a obra, os trens entram em operação.

**Tuneladora (tatuzão)** — também é um objeto novo no catálogo, nos modelos metrô Ø 7,4 m e rodoviária Ø 15 m.

- Peças: escudo de aço em 3 seções, cabeça de corte giratória (raios, cortadores de disco e cone central), aduelas saindo da cauda e gantry com correia transportadora, duto de ventilação, tanques e transformador.
- Na obra, ela é montada na boca do túnel e a face da cabeça fica um escudo à frente do último anel. Os anéis aparecem atrás dela a cada avanço.
- No fim do túnel ela é desmontada.

As **máquinas de obra** também estão no catálogo como objeto "Máquina de obra", com os 8 modelos acima.

### Como funciona por dentro

- **Dados** (gravados com o mapa, sem quebrar mapas antigos): `obj.tracado.pts = [[x, z, y, arco, ext], …]`.
  - `ext = { s: 'reto'|'curvo', c1: [x,z], c2: [x,z], v: 'ponte'|'subsolo' }` descreve o trecho que **chega** naquele ponto. As alças da Bézier ficam em coordenadas locais do objeto.
  - Pontos sem `ext` usam a curva automática antiga.
- **Bézier**: B(u) = (1−u)³A + 3(1−u)²u·C1 + 3(1−u)u²·C2 + u³B.
  - As alças automáticas aproximam um arco de círculo tangente ao trecho anterior: h = (4/3)·tan(φ/2)·|AB| / (2·sen φ), onde φ é o ângulo entre a tangente e a corda.
  - A tangente de chegada é a tangente de saída refletida na corda.
- **Snap**: θs = round(θ/15°)·15°. O comprimento usado é a projeção do cursor nessa direção, |AM|·cos(θ − θs).
- **Greide**: pontos ao lado de um trecho "ponte" sobem até a altura da ponte; ao lado de "subsolo", descem. O trecho vizinho vira a rampa (Hermite monotônico).
- **Relevo**: onde um objeto *Terreno* passa mais de 1,5 m acima do greide, o trecho vira **túnel de montanha**.
- **Obra**: `obj.obra = { plano, terra, base, progresso, tunel, fila, i, empresa, concluida }`.
  - A fila de tarefas fica na própria via, e a empresa continua de onde parou ao reabrir o mapa.
  - A cada tarefa a malha é refeita ("assada", mesclada por material).
- **Cabeçalho**: em `js/tracado-cabecalho.js`, que embrulha os métodos do MapView em tempo de execução. No modo Livre, os cliques do botão esquerdo no canvas são capturados antes do mapa.

### Limitações conhecidas

- A obra só avança com o **Ver em 3D** aberto, como as outras empresas.
- A malha do terreno não é recortada nas bocas dos túneis de estrada/ferrovia livre. O pórtico e o revestimento aparecem, mas o relevo continua inteiro por cima.
- Estradas muito largas (rodovia duplicada) pedem uma tuneladora maior que as reais (limitada a Ø 20 m).
- No 2D, o modo Livre cria um objeto novo a cada traçado. Para editar um traçado existente, use "✋ Editar pontos" no painel. As alças e as marcações de ponte/subsolo são preservadas.


## [247ª] Asfalto realista e marginais viárias (sinalização, postes, defensas, ligações e passagens de nível)

Pedido: *"O asfalto deve ser mais realista ainda sim barato para a cpu."* + *"Depois de colocado as estradas/trilhos deve fazer a instalação de sinalização (placas e luzes), postes, guard-rails, ligação aos sistemas elétricos e de rede de internet placas. Deve-se observar para o cruzamento de uma estrada com uma linha férrea. Colocar a sinalização, placas e avisos também sonoros e luzes."*

### 1. Asfalto realista — `js/objetos/asfalto-hifi.js` (`window.AsfaltoHiFi`)
- **Ganchos:** `od-estradas.js` (pista das estradas) e `od-vias.js` (asfalto da `via-urbana`) chamam `AsfaltoHiFi.aplicar(material, ctx, { chave })`. Volta **um material por chave e por motor 3D**: quilômetros de estrada usam poucos materiais e poucos programas de shader.
- **PBR nativo** (`MeshStandardMaterial`, sem shader próprio): mantém o `map` da sinalização e acrescenta:
  - `normalMap`: ladrilho 256 × 256 gerado uma vez num canvas, com grãos de brita de 1 a 3 cm, micro-rugosidade do ligante e micro-rachaduras. A borda é periódica, então não aparece emenda. `normalScale` é 0,8.
  - `roughnessMap` (canal G): ligante 0,74, brita 0,9 a 1,0 e rachadura 0,62. Esses valores multiplicam `roughness` = 0,52, com `metalness` 0.
  - Cada mapa tem sua própria repetição de UV (r160): a brita repete a cada **1,25 m** e a sinalização segue o próprio `map`. Os clones usam a mesma `Source`, então há uma única textura na GPU.
- **Molhado:** `setUmidade(k)` (apelido `setWetness`) faz roughness 0,52 → 0,12, envMapIntensity 1,0 → 1,6 e normalScale 0,8 → 0,18 (a lâmina d'água enche os poros).
  - A cor escurece e é dividida pela intensidade do ambiente: só o reflexo cresce, a parte difusa não.
  - Mudam só uniforms, então nenhum shader recompila.
  - O envMap (céu gerado pelo `MaterialLibrary`) entra só com a pista molhada (> 5 %). Seco, o reflexo rasante clareava o asfalto em cerca de 50 % (medido).
  - À noite o reflexo cai a 35 %.
  - O prompt pede 2,2 para envMapIntensity. Nas capturas, 2,2 lavava a sinalização, por isso o teto é 1,6, ajustável em `AsfaltoHiFi.MOLHADO.env`.
- **Clima:** `WeatherEnvironmentSystem.estado` RAIN → 0,70 e STORM → 1,0. A pista molha em cerca de 4 s e seca em cerca de 25 s (interpolação exponencial no relógio de parede, sem depender do FPS).
- Respeita o modo arame (`K.wf`). Para desligar: `MapConfig._cache.asfaltoRealista247 = false`.

### 2. Marginais viárias — `js/objetos/od-marginais-viarias.js` (`window.MarginaisViarias247`, apelido `LinearInfrastructureFurnitureEngine`)
- **Quando instala:** em estrada ou ferrovia **concluída**. O estado da obra é lido de forma defensiva: `Tracado.obraDe`, `obra.concluida`/`fracao`, `tracado.planejamento`, `status`, `R.emObra`.
  - Na varredura (a cada 2 s, no laço do 3D) a via recebe `obj.marginais = { ativo, auto, … }`.
  - Painel do objeto, seção **🚦 Marginais**: botões **🚦 Instalar marginais** e **🗑️ Remover**, e escolha do que entra. A seção é acrescentada por gancho em `ObjDet.REG.estrada/ferrovia.painelExtra/wireExtra`, sem editar aqueles arquivos.
- **Traçado no mundo:** estradas por `Tracado.amostrar(obj, 2)`; ferrovias pela curva dos trens (`ODFerrovia.vias → R.C`), de modo que o *s* do cruzamento é o mesmo dos trens.
  - Para cada ponto: tangente t, normal n = (−t.z, t.x) (lado direito no sentido +s) e raio R = Δs/Δθ.
- **Estrada** (InstancedMesh: uma malha por tipo de peça por via):
  - **Postes de iluminação** LED de 9 m a cada 25 m, em lados alternados: na calçada, no acostamento ou junto à barreira do viaduto.
    - Pulam túneis, a área das passagens de nível e os pontos onde a rede elétrica (`GlobalPowerGridEngine`) já pôs poste.
    - À noite, com energia, acendem: lente emissiva e "poça" de luz aditiva no chão, sem luz real (o shader não recompila).
  - **Placas:** R-19 (velocidade da seção) no início de cada sentido e depois das curvas; A-2 (curva à direita/esquerda) 50 m antes de cada curva fechada; A-39 (passagem de nível com barreira) 100 m antes.
  - **Defensas** perfil W (postes a cada 2 m): no lado de fora das curvas fechadas das rodovias e nos 30 m de aproximação dos viadutos.
  - **Balizadores** refletivos a cada 16 m nos acostamentos.
  - **Painel de mensagens variáveis (PMV)** em rodovias e avenidas ≥ 200 m, um por sentido: "PASSAGEM DE NIVEL A 300 m", "TREM PASSANDO / PARE NA CANCELA", "PISTA MOLHADA", "VEL. MAXIMA 80 km/h".
- **Ferrovia:** sinais de bloco a cada 400 m, um por sentido (lente vermelha com trem nos 400 m à frente, verde livre, apagada sem energia); marcos quilométricos; placas **APITE** 250 m antes de cada passagem de nível.
- **Energia e rede:** postes, sinais e PMV só funcionam **ligados**.
  - Fonte de energia: a mais próxima do traçado, entre subestação energizada, poste da rede com continuidade, poste avulso, quadro elétrico ligado ou usina.
  - Fonte de dados: rack, switch, armário de telecom, central, ERB ou patch panel.
  - Cabo subterrâneo: linha tracejada rente ao chão (âmbar = energia, ciano = fibra), com caixa de passagem no ponto da via.
  - Sem fonte no alcance, o painel mostra **"⚠️ sem energia"** e as luzes ficam apagadas.
- **Passagem de nível** (`detectRailRoadCrossings()`): interseção XZ das polilinhas, no mesmo nível (|Δy| < 2 m, sem túnel) e com ângulo ≥ 15°.
  - Uma estrada com "Passar por cima automaticamente" vira viaduto e não gera passagem.
  - Equipamento:
    - tabuleiro de borracha na altura do boleto, com rampas de 6 m;
    - 2 cancelas (à direita de quem chega, braço listrado de meia pista);
    - cruz de Santo André e placa PARE OLHE ESCUTE;
    - 2 lanternas vermelhas que piscam alternadas;
    - linha de retenção;
    - sineta eletrônica (Web Audio: 3 parciais de sino a cada 0,55 s, volume pela distância e pan estéreo, barramento `transporte` do `UnifiedAudioManager`, respeitando mudo e volume).
  - **Trens:** a passagem fecha com trem a ≤ 150 m vindo (até 400 m nos rápidos) ou ocupando o cruzamento.
    - Lanternas e sineta começam na hora; as cancelas descem 1,5 s depois, em 2 s.
    - Quando a cauda passa: a sineta para, as cancelas sobem em 2 s e as lanternas apagam.
    - Há histerese de 1,2 s.
  - **Trânsito:** `MarginaisViarias247.bloqueado(idEstrada, s, dir)` devolve `{ sParada, gap }` ou `false`.
    - Os carros autônomos das estradas (`Estradas.ia`) freiam e param na linha de retenção.
    - Sobem a rampa do tabuleiro, e quem anda a pé também (`Mapping.alturaDoPiso`).
  - Animação e som congelam com a câmera a mais de 400 m ou com a aba escondida.
- **Persistência:** `obj.marginais` guarda as opções e `estado` (contagens, ligação de energia e rede com distância do cabo, cruzamentos). É gravado com o mapa, em gravação silenciosa, só quando muda.
- **Desempenho:** uma rodovia de 400 m com curva e passagem de nível acrescentou cerca de 15 chamadas de desenho. Os grupos somem a mais de 900 m. Para desligar: `MapConfig._cache.marginais247 = false`.

### Teste
`scratchpad/t/p247c.js`: 22 ✔ — detecção, instâncias, energia/rede, luzes à noite, trem fecha/abre, `bloqueado()`, sineta, chuva → roughness/env, sem erros. Capturas em `/tmp/claude-0/cap247c/`.


## 247ª (b) — Prédio de estacionamento, prédio residencial e lavanderia comercial

Três objetos do catálogo (**Cidade**), cada um um **objeto único** como o arranha-céu compacto (238ª): o exterior é fundido por material (poucas chamadas de desenho) e o interior é montado **por andar (setor)** só quando a câmera chega perto ou entra. Arquivos: `js/objetos/od-estacionamento.js` (com o **Kit 247**, compartilhado), `js/objetos/od-residencial.js`, `js/objetos/od-lavanderia.js`.

### Como o desempenho é garantido
- **De fora:** só as superfícies externas (estacionamento ≈ 45 chamadas de desenho; residencial ≈ 30; lavanderia ≈ 35 com a vitrine).
- **Perto/dentro:** andar da câmera completo; vizinhos (±1) só a "base" (lajes, paredes, carros); **um andar por quadro**; andares a mais de 2 da câmera são descartados (`dispose`); fora do prédio por mais de 1 s, tudo é descartado. Cada andar ainda passa pelo `InteriorCulling` (distância de renderização) e pelo `ChunkCulling` (blocos de 8 m).
- Móveis repetidos em `InstancedMesh` (carros com cor por instância, luminárias LED, cadeiras). Displays de 7 segmentos são `CanvasTexture` redesenhadas só quando o texto muda.
- A **lógica** (vagas, lavagem, ciclos da lavanderia) roda em tempo real mesmo com o interior descartado (FPS baixo não atrasa os ciclos).

### 🅿️ Prédio de estacionamento (`estacionamento-predio`)
- Painel: nome, pisos cobertos (2–10) + terraço, rampas **retas** (15 %, alternadas em duas faixas com parede divisória — `THREE.ExtrudeGeometry`) ou **helicoidal** (~7 %, uma volta por piso), ocupação de cenário (%), preço/hora.
- Malha de pilares de 8 m (3 vagas de 2,5 × 5 m), corredores com setas de mão única, vagas PNE com símbolo, batentes de roda, pilares com faixa zebrada e a **cor/número do piso**, luminárias LED, sprinklers, câmeras (domos), extintores, placas (SAÍDA, SUBIDA/DESCIDA, ESCADA • ELEVADOR, WC), hidrante.
- Núcleo: escada em U andável, **elevador** (E no hall: térreo, pisos e terraço), sanitários masculino/feminino (vasos com caixa acoplada, mictórios, bancada com cubas, ralos sifonados, tubo de queda), sala técnica com QGBT 380 V.
- **Terraço** com vagas, postes de luz e **parapeito metálico** (montantes, 3 tubos, tela); pisos com parapeito de concreto + 2 tubos.
- Entrada: marquise, **cancelas** que abrem com você ou um carro perto, totem de ticket (E), validador de saída (E), guarita, caixa de pagamento no térreo (E), painel **VAGAS LIVRES** em 7 segmentos (e um por piso) que conta os carros de cenário **e os carros do mapa** estacionados dentro.
- O carro dirigível sobe/desce rampas e helicoide (gancho em `ODPredio.pisoCarro`).
- Esgoto: aparelhos → tubo de queda DN 100 na fachada → caixa de inspeção → ramal até o PV da rua. API: `Estacionamento247.vagas(id)`, `.chamar(id, piso)`, `.abrirCancela(id, 0|1)`, `.esgoto(obj)`.

### 🏢 Prédio residencial (`residencial-predio`)
- Painel: nome, número, andares (4–30), cor da fachada, botão de lavagem.
- **Térreo:** portaria com portas de vidro automáticas, balcão com **porteiro-robô** (E: fala), caixas de correio, sofás; **central de monitoramento** de vidro com **mosaico de 4 câmeras ao vivo** (`WebGLRenderTarget`, 2×/s só com você a menos de 10 m) e console para **liberar o portão** da garagem (E); **garagem** com pilares, vagas, carros e o **serviço de lavagem** com braço robótico (E no painel azul ou `Residencial247.lavar(id)`).
- **Andar-tipo:** hall central com forro modular, 2 **elevadores** funcionais, escada de emergência com **porta corta-fogo**, câmera PTZ que gira, domo; 4 apartamentos espelhados (≈ 150 m²) com hall de entrada, **banheiro** (vaso, pia, box com chuveiro e ralo), **quarto** (cama de casal, criados, guarda-roupa com etiqueta), **cozinha americana** (bancada, cuba, fogão, geladeira, micro-ondas, armários), **mesa de jantar**, **sala de estar** (sofá, mesa de centro, tapete, **TV com o noticiário ao vivo**), **janelas com vista para fora** e **interruptor** que apaga os spots (E).
- **Robôs copeiros** (`GuiaRobo` com bandeja) aparecem no apartamento onde você está e circulam entre cozinha, sala, quarto e banheiro (no máximo 2 ao mesmo tempo).
- Cobertura: deck, pergolado, bancos, floreiras, casa de máquinas/escada, caixas-d'água e **parapeito** (mureta + guarda-corpo).
- Esgoto: tubos de queda por prumada → coletor no teto da garagem → **caixa de gordura** e caixa de inspeção → PV da rua (`Residencial247.esgoto(obj)`).

### 🧺 Lavanderia comercial (`lavanderia`) e lavadora avulsa (`lavadora-industrial`)
- 6 lavadoras e 6 secadoras com **tambor que gira** (lento e alternando na lavagem, rápido na centrifugação) e **display de 7 segmentos** (tempo, fase, alertas).
- Fases: ENCHER → LAVAR (dosa sabão) → ENXÁGUE (dosa amaciante, descarrega) → CENTRIFUGAR → **End**. Programas Rápido 60 s, Normal 120 s, Pesado 180 s, Secagem 90 s (tempos de demonstração).
- **Trava** com: **E-01** sem sabão, **E-02** sem amaciante, **E-03** ralo entupido (a água empoça — poça reflexiva), **E-04** sem energia (disjuntor geral desligado ou objeto desligado). Cada alerta abre um **chamado técnico** (`TroubleshootingEngine`, tipo `lavanderia247`) que os robôs dos serviços urbanos atendem.
- Tanques de sabão e amaciante com nível visível, bomba dosadora, quadro trifásico R/S/T 380 V (lavadora 9 kW, secadora 6 kW), hidrômetro → tubo azul → barrilete; canaleta com grelha → caixa de retenção de fiapos → PV da rua.
- Uso: E diante da máquina (iniciar/pausar/retomar), E no totem (painel completo), E no quadro (disjuntor). API: `Lavanderia247.iniciar(id, maquina, programa)`, `.parar`, `.estado`, `.abastecer(id, 'sabao'|'amaciante', %)`, `.disjuntor(id, bool)`, `.entupir`, `.desentupir`, `.corrigir`. O estado fica gravado em `obj.lavanderia`.

### Testes
`p247b.js` (33 verificações ✔): tipos registrados, interior por andar montado/descartado, rampa e helicoide andáveis, contagem de vagas reagindo a um carro, elevadores, robô copeiro, mosaico do CFTV, lavagem, ciclos e travas da lavanderia (E-01…E-04), chamado técnico, gravação e ausência de erros no console.


## Testes desta rodada

- Estradas/ferrovias (p247a): 28 de 28 — cabeçalho, traçado reto/curvo com snap de 15°, ponte e subsolo, estrada planejada construída pela construtora viária, ferrovia planejada construída pela operadora, tuneladora nos túneis, sem erros no console.
- Marginais e asfalto (p247c): 22 de 22 — passagem de nível detectada, postes e defensas instalados, energia/rede ligadas, cancelas descem com o trem e sobem depois, sino, asfalto molhado com a chuva (rugosidade 0,52 → 0,30).
- Prédios (p247b): 33 de 33 — tipos no catálogo, interior montado perto e descartado longe, elevador, ciclo da lavanderia parando sem insumo.
- Regressão das rodadas 245 e 246 (filme, parser, snap/camadas, setores, Assador): tudo OK.
