# 56. Cartões de otimização, óculos 3D do debug, cúpula, pilar, parede no 3D e "frustum antes do limite" (243ª rodada, 14/10/2026)

Esta rodada juntou pedidos de quatro áreas: o app (cabeçalho, Workspace, mapas excluídos, arrastar arquivos), o "Ver em 3D" (debug, cartões, raycasting, cantos arredondados), os objetos (cúpula, pilar, parede, efeito imediato) e a otimização (documentação e ordem dos cortes). Abaixo, o que foi feito em cada um, por quê, e o que foi medido.

## 1. App

### 1.1. Cabeçalho da Planta baixa com altura fixa

- **Problema:** a caixa da direita (Salvar + indicador do IndexedDB) crescia quando os dois apareciam.
- **Feito:** `#tbm-row0` tem altura fixa de 30 px, e Salvar e o indicador têm 22 px.
- **Botões do cabeçalho:** os outros botões (lista, configurações, ajuda, modo de tela) vão para a mesma caixa, à esquerda do Salvar, como cópias que acionam os originais (`saveindicator.js › garantir()`).
- **Medido:** a linha fica com 30 px e todos os filhos com no máximo 22 px.

### 1.2. Workspace

- **Configurações do app › Mapa, 3D e aparelho:** a seção virou "🧩 Workspace", com dois subtítulos:
  - "Abrir em tela cheia?";
  - "Janelas podem sair da Tela?" (ligado por padrão).
- **Por que as janelas ficavam presas:** cada divisão (`.bsp-leaf-body`) tem `transform: translateZ(0)`. Com isso, o `position: fixed` das janelas passa a valer em relação à divisão, e tudo que sai dela é cortado.
- **Por que não tirar o `transform`:** ele é o que confina os overlays de tela cheia do Foto/Organizar.
- **Solução:** no primeiro arraste pela barra de título, a janela é levada para o `<body>`, na mesma posição de tela (`js/janelas-livres.js`).
  - O elemento continua sendo o mesmo, então os eventos e as referências do código não mudam.
  - Se a tela de origem é escondida, a janela some junto; se a tela é fechada, a janela fecha junto.

### 1.3. Mapa excluído que voltava

- **Causa:** importar outro arquivo regravava todos os mapas do arquivo, inclusive um que tinha acabado de ser excluído. A gravação adiada (PSM) também podia regravá-lo.
- **Correção:** "lápides" (`mapasExcluidos243`, até 500 ids).
  - `saveMap`, o ciclo do PSM e `importMaps` ignoram um id excluído.
  - Exceção: se o arquivo importado tem só aquele mapa, a pessoa quis trazê-lo de volta, e ele volta.
  - Quando há mapas ignorados, um aviso diz quantos ficaram de fora.

### 1.4. Arrastar arquivo para a janela

- **Ao arrastar:** aparece a faixa "Solte para importar".
- **Ao soltar:** cada arquivo é classificado pelo `ArchiveCodec` (backup, mapa .json, mapa .txt, compactado).
- **Painel:** mostra ✅ para o que é do app e ❓ para o que não é.
  - "Importar" usa o mesmo caminho de Configurações › Importar (`SettingsView._importarArquivos243`).
  - Se nada é reconhecido, aparece só a mensagem "Arquivo não reconhecido".
- **Continua como antes:** imagem solta no mapa 2D e arquivo `.obj` na caixa do importador de objetos.

## 2. "Assar" no arranha-céu (o exemplo do painel "Quando assar")

O exemplo do campus foi trocado pela medição no `mapa-exemplo-arranha-ceu.json`. São 9.600 peças de prédio de peças e andares de 3,6 m. Cada linha abaixo é a mesma câmera antes e depois de "Assar tudo", em chamadas de desenho:

| câmera | antes | depois | observação |
|---|---|---|---|
| térreo, com a fusão por andar (BuildingBakingManager) ligada | 211 | 505 | **piorava**: as peças já fundidas por andar eram fundidas de novo, por bloco, e os dois desenhos conviviam (37 mil → 112 mil triângulos) |
| térreo, sem a fusão por andar | 471 | 448 | ganho pequeno |
| 5º andar, sem a fusão por andar | 664 | 664 | nada |
| de fora do prédio | 126 | 114 | ganho pequeno |

- **Peças que o Assador não aceita:** 4.152 das 9.600 (portas, janelas, elevadores e outras partes que mexem).
- **Correção:** com a fusão por andar ativa (`od.bake` ≠ '0'), as peças de prédio de peças (`edificioId`) **não são assáveis**.
- **No painel:** a tabela "não assa" ganhou a linha "Peças de prédio de peças".
- **Conclusão escrita no painel:** assar ajuda em grupos grandes de peças paradas soltas no mapa (estrutura, mobília repetida), não em prédios que já são fundidos por andar.

## 3. "Ver em 3D"

### 3.1. Óculos do debug

- **Antes:** a animação era uma armação SVG que descia sobre a tela e ficava, com lentes, HUD e linha de varredura.
- **Agora, durante a animação:** um modelo 3D é desenhado num canvas WebGL transparente próprio, só durante a animação (~1,1 s).
  - O modelo tem aros extrudados, lentes translúcidas, ponte, dobradiças, hastes e plaquetas.
  - Ele vem do alto, gira de frente para o rosto e encosta até as lentes passarem da borda da vista.
  - No fim, o canvas é descartado (`dispose` + perda de contexto).
- **Depois da animação:** ficam só os destaques (raio-X, neon por ramal, rótulos) e o efeito de tela escolhido em Configurações 3D › 🐞 Debug › "Efeito visual do debug":
  - **Brilho em toda a borda da tela** (padrão): sombra interna + borda fina;
  - **Transparência colorida na tela toda;**
  - **Nenhum.**
- **Ajustes do efeito:** cor (verde, vermelha ou qualquer outra pelo seletor), força e uma legenda das cores no canto. Tudo vale na hora.

### 3.2. Cartões de otimização ("🧩 Customizado")

- **Chaves novas nos cartões:** `anisotropia3D`, `semTexturas3D`, `resolucao2D227`, `espelho3D` e `aluminio3D`. Elas entram no editor do cartão, no resumo, no "Aplicar" e na sincronização da tela. Espelhos e alumínio formam o grupo "🪞 Espelhos, metais e vidros".
- **Cartão "⚡ Desempenho":**
  - resolução personalizada 800×500, ajuste "Caber";
  - distância "Longa (80 m)";
  - luminárias "Leve";
  - near 0,1 m e far 80 m;
  - anisotropia 1x;
  - texturas desligadas;
  - mapa 2D 1x;
  - chão xadrez;
  - espelho "Painel sem reflexo";
  - alumínio "Básico";
  - mantidos de antes: destaque "contorno pontilhado", neblina desligada, grade desligada e sombras desligadas.
- **Cartão "✨ Desempenho com reflexos":** cópia do primeiro, com texturas ligadas, reflexo em tempo real e alumínio realista.
- **Migração única (`_cartoes243`):** o cartão de fábrica recebe esses valores uma vez, e o segundo cartão é acrescentado logo depois dele.
- **Nome do cartão:** fica numa faixa própria, encostada no contorno de cima, só para leitura (muda-se pelo ✏️ Editar).
- **Raycasting:** o padrão do app agora é 'Contorno pontilhado' (`outline2d`). Valores 'hitbox' gravados antes viram `outline2d` uma vez.

### 3.3. Controle mestre "Sem cantos arredondados"

- **Onde:** Configurações 3D › 🧱 Otimização de objetos › "Paredes, vigas e pilares".
- **Efeito quando ligado:**
  - `ObjDet.arredDe` devolve 0 (pilar, viga, viga-parapeito e viga-calha ficam com quinas vivas);
  - a junção "Arredondada" das paredes vira "Bico exato";
  - o valor de cada objeto (`cantosArred`/`cantosRaio`) continua guardado.
- **Propriedades do objeto:** com o mestre ligado, a caixa "Cantos arredondados" fica desmarcada e inativa, com o aviso no title. Ao desligar o mestre, as janelas abertas voltam na hora a mostrar o valor real e ficam editáveis.

## 4. Objetos

### 4.1. Efeito imediato

- **Problema:** muitos campos ouviam só `change`. No controle deslizante ele só dispara ao soltar; no campo numérico, só ao sair dele.
- **Solução:** uma ponte única na janela de propriedades.
  - Cada `input` de controle deslizante ou de cor vira um `change` no máximo a cada 50 ms.
  - O campo numérico aplica 160 ms depois da última mudança.
  - Se a janela for redesenhada no meio, o foco volta ao campo.
- **No 2D:** `_liveSig` ganhou projeções do pilar, cúpula e cantos coplanares, para o 2D refletir essas mudanças.

### 4.2. Cúpula de fechamento

- **Tampas:** as pontas cortadas da casca (voltadas para o horizonte) e as da saia ganham uma face que fecha a fresta entre a chapa de fora e a de dentro.
- **Nervuras:** terminam numa meia esfera em vez do tubo aberto. Há dois estilos:
  - "Polo no topo" (meridianos, como antes);
  - "Polo na lateral": arcos paralelos de um pé ao outro, que continuam descendo pela saia.
- **Pés:** viraram opcionais. A base fica 1 mm abaixo do pé da casca; antes as duas faces de baixo eram coplanares em y = 0 e piscavam (z-fighting).
- **"Arco da saia":** controla só a saia. A cúpula de cima fica sempre inteira (meia volta).

### 4.3. Pilar

- **Material das projeções:** antes pegava o primeiro material sem "tinta", que era o do rodapé. Agora usa o material do corpo, com as UVs na escala do corpo (mesma textura, mesma malha).
- **Projeção numa face com reentrância:** vai até o fundo da reentrância.
- **Liga/desliga geral:** "Projeções ligadas" e "Reentrâncias ligadas"; a abertura já tinha. A configuração de cada uma fica guardada.
- **Botões "Projeção 1/2":** o ativo fica com contorno amarelo, ✎ e `aria-pressed`.
- **Destaque no 3D enquanto a janela está aberta:** a face escolhida em amarelo translúcido e a projeção em edição em laranja. Ele fica como filho do grupo do pilar, é refeito a cada 300 ms e some ao fechar.
- **Cantos › "Arredondar também nas faces coplanares"** (desligado por padrão):
  - cada peça arredonda só as quinas verticais convexas do contorno da seção (`prismaArred`);
  - o encontro de duas peças numa mesma face fica reto;
  - as projeções entram no pilar o raio do arredondamento, para esconder as quinas de trás.
- **Abertura para viga:** a faixa do furo repete a seção do próprio modelo e só tira o furo.
  - Reentrâncias das outras faces: continuam.
  - Pilar redondo: segmentos de círculo, em vez de caixas.
  - Concreto/tijolo: mesmo chanfro do corpo.

### 4.4. Parede

- **Clique no Modo Edição:** `pickFromRay` nunca devolvia parede.
  - No modo 'hitbox', as paredes não estão em `pickables`.
  - No modo 'pixelperfect', o filtro descartava 'wall'.
  - Agora `pickEdicao` compara o alvo de sempre com a parede (caixa com espessura, altura, andar e base reais) e fica com o mais perto. O cartão com "📐 Propriedades" que já existia passa a aparecer.
  - O destaque ao mirar também usa essa caixa (antes: sempre no térreo, com 12 cm).
- **Erro achado no teste:** depois de abrir a janela da parede no 3D, a janela dos objetos não abria mais. O renderer "de mentira" criado para a parede não tinha `_computeItemAssocIndex`. Corrigido no stub e com uma checagem em `ObjectPanelCard`.
- **Janela da parede:**
  - medidas (com a curvatura);
  - "🧱 Tipo da parede";
  - "🎨 Material e cor" (Material inativo numa divisória; Cor com o botão "Padrão" ao lado).
- **Cor:** antes a cor própria só valia no modo de cor "colorido". Agora vale em todos os modos.
- **"✏️ Personalizado":**
  - no Tipo, quando a espessura de uma divisória não é a padrão do tipo;
  - no Material, quando o valor gravado (por Script, por exemplo) não é um dos da lista.

## 5. Otimização: a ordem dos cortes

O pedido foi: "primeiro corta pelo frustum, considerando objetos que estão só parcialmente dentro; depois aplica o limite de objetos, se essa opção estiver ativada".

**1. Caixas conservadoras dos blocos.** O bloco usava, para cada item, o raio em todas as direções (y ± (raio + 0,5)). Um pilar de 2,8 m com raio 0,3 entrava no bloco com só ±0,8 m de altura, e o bloco podia sair do frustum com o topo do objeto ainda na tela. As paredes, portas e janelas tinham y fixo de −2 a 12 m, o que deixava de fora as dos andares altos. Agora:

- itens: caixa orientada (meia-altura real e meia-diagonal);
- extras: faixa de altura real (`_faixaY243`).

**2. Frustum antes do limite.** O orçamento contava também o que está atrás da câmera. Esses objetos o three.js nem desenha, mas gastavam vaga e empurravam para fora coisas que estavam na tela. Agora:

- com o limite ligado, cada candidato passa por um teste de esfera contra o frustum (a esfera envolve a caixa do objeto; entrar um pedaço já basta);
- o cache de 1 s da decisão inclui a direção da câmera (passos de ~10°).

**3. O limite só vale com a caixa marcada.** Isso foi conferido em todo o motor. O painel do quadro e a documentação também mostram "desligado" nesse caso.

- **Medido** (limite 3, mapa de teste com 10 objetos): de costas para eles, 0 desenhados; de frente, 3.

**Documentação:** botão "📘 Como a otimização funciona" no topo do grupo "⚡ Desempenho e renderização" (`js/doc-otimizacao.js`). Ela tem:

- o caminho de cada quadro com os valores da configuração atual;
- a pirâmide truncada em 3D;
- o frustum de lado (ângulo real) e de cima (com o círculo da distância, a grade de blocos e o raio dos chunks ativos);
- a fila do limite;
- o HLOD;
- duas renderizações do próprio motor, vistas do alto, com as caixas dos blocos coloridas pelo estado e o frustum da câmera desenhado (`THREE.CameraHelper`), em `assets/docs/otim-*.jpg`;
- as perguntas frequentes.

## 6. Perguntas respondidas

- **A neblina pesa?** Não de forma significativa. É uma mistura de cor pela profundidade dentro do sombreamento de cada pixel, umas poucas instruções. Ela não corta nada: desligada, só leva near/far da neblina para 10⁶ m.
- **Distância de renderização × "Fim" (far):**
  - a distância de renderização esconde objetos inteiros pela distância no chão (conta barata, na CPU);
  - o far é o fundo do frustum: a GPU descarta cada pixel mais longe que ele, inclusive chão e céu, e ele também entra no teste das caixas;
  - sem far definido, o far vale 2,4 × a distância de renderização (mínimo 60 m).
- **Bloco de 10 m ou 16 m para o mapa inteiro:**
  - **16 m** para o mapa inteiro (menos caixas por quadro e menos trocas de estado ao andar);
  - 10 m só compensa em áreas muito densas vistas de perto;
  - o bloco é uma coluna no chão e não separa andares.
- **"O chão esconde o que está embaixo": Sólido ou Só referência?** **Sólido** é igual ou mais leve. O chão grava profundidade e a GPU descarta logo o que está embaixo (subsolo, tubulações enterradas); em "Só referência" isso continua sendo pintado.

## 7. Testes (automatizados, Chromium por software)

- **p243t.js:** 29 verificações, todas passando:
  - cartões, documentação, Workspace;
  - lápides, arrastar (reconhecido e não reconhecido);
  - parede no Modo Edição, cor, janela da parede;
  - pilar (material único, projeção, faixa com reentrâncias), mestre dos cantos, janela do pilar, destaque, efeito imediato;
  - cúpula, óculos (durante e depois), efeito ao vivo;
  - frustum antes do limite;
  - sem erros de JavaScript.
- **Regressão:** p242c (12) e p241c (9), todos passando.
- **Limite honesto:** a GPU é emulada. O que se mede são chamadas de desenho e estados; o FPS real só vale na máquina do usuário.
