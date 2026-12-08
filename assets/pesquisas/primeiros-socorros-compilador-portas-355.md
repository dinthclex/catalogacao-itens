# 355ª rodada: compilador (vista de cima, pontos por célula, montagem), portas e armários saindo da malha, deltas, primeiros socorros, granilite

## 1. Compilar: paredes sumindo vistas de cima
- **Causa:**
  - os pontos de amostra da faixa "alto" (vista panorâmica) ficavam **acima da grade de voxels**, e os raios só partiam de dentro da grade;
  - a célula ficava sem nenhuma região vista e tudo saía do desenho ao olhar os prédios de cima.
  - O mesmo valia para o ponto de cima das faixas mais altas.
- **Correção:**
  - a grade ganhou 12 m de folga em cima, e as faixas usam a altura do conteúdo;
  - célula sem nenhum ponto válido sai da tabela, e ali tudo aparece (modo seguro).
- **Conferido por imagem**, 8 vistas em volta do exemplo `mapa-exemplo-354-compilar-cenario.json`. Antes: 2 vistas de cima vazias. Depois: iguais ao modo edição.
- **Não era a quantidade de raios:** com 8.704 raios a célula seguia vazia, porque nenhum ponto estava dentro da grade.

## 2. "Pontos por célula"
- De cada ponto saem os raios.
- O 1º fica no centro da célula. Os outros se espalham por igual pela célula com a **sequência de Halton** (bases 2 e 3), entre 8 % e 92 % do lado, alternando as 2 alturas de olho da faixa (1,0 m e 2,2 m acima do chão dela).
- **O limite de 6 era só o tamanho de uma tabela fixa** (centro + 4 cantos + centro). Agora vai até 64.
- Mais pontos ajudam quando a célula tem uma parede no meio, ou quando um objeto só é visto de um canto. O custo cresce na mesma proporção.

## 3. "Montando o cenário inteiro: 76 de 151" parado
- **Causa:**
  - o carregamento por distância (SceneStreamer) continuava rodando a cada quadro e **desmontava** o que ficou longe da câmera, devolvendo à fila;
  - o compilador montava, o carregamento desmontava, e a fila nunca esvaziava.
- **Correção:**
  - o carregamento fica segurado durante a montagem e enquanto o modo compilado está ativo (`SceneStreamer.quadro` e `_descarregar`);
  - há um vigia: 5 s sem a fila diminuir → segue com o que já está montado e diz o porquê.
- **Registro "📋 O que o compilador está fazendo":** cada fase com o tempo e os números (peças, voxels, células, raios, malhas, avisos).

## 4. Armários que não abriam (E / 2 cliques)
- **Causa:**
  - o armário assado **inteiro** fica fora do desenho pelo nó de topo (`assadorUiFora`), e a malha fundida desenha o armário fechado;
  - ao abrir, `Assador.soltarNo354` procurava a marca de "folha assada" nas peças da porta. As peças de uma peça assada inteira não têm essa marca (quem tem é o topo), então a função saía sem fazer nada;
  - a porta girava escondida e a cópia fechada continuava desenhada.
- **Correção:**
  - a marca do topo também conta;
  - a peça passa na hora a "parcial": o topo volta ao desenho e só as outras folhas continuam escondidas, uma a uma;
  - a porta sai da malha (triângulos degenerados) e a célula é refeita depois.

## 5. Porta de 2 folhas: "a caixa de clique se move, mas o desenho da porta não"
- **Causa:**
  - a 2ª folha (`folha2_265.mesh`) e o pino da dobradiça (`pino325.mesh`) não eram vigiados, só a 1ª folha;
  - a 2ª folha andava escondida (a caixa de clique acompanhava) e a cópia fechada continuava na malha fundida: porta dupla.
- **Correção:**
  - a 2ª folha sai da malha antes do 1º passo da animação;
  - o vigia do Assador e o do compilador olham a 2ª folha e o pino;
  - a bandeira (maxim-ar) também sai da malha antes de abrir.
- **2 cliques na bandeira:** a interação 'bandeira270' já existia para o E. O duplo clique só aceitava gaveta/porta de armário e bancada, então caía na porta.

## 6. Caixa de primeiros socorros / de medicamentos
- **Formatos:**
  - maleta plástica com alça, tampa basculante e bandeja;
  - armário de parede de aço com 1 porta e prateleiras;
  - bolsa de tecido com zíper;
  - caixa de medicamentos doméstica, organizadora com tampa transparente.
- **Sinalização:** cruz branca em fundo verde (ISO 7010 E003) ou cruz branca no vermelho.
- **Conteúdo:** a NR-7 deixa a lista ao médico do PCMSO. As listas de referência coincidem em:
  - gaze, ataduras, esparadrapo, curativos adesivos e luvas;
  - tesoura e pinça;
  - soro fisiológico, antisséptico e algodão;
  - termômetro, máscara de RCP, manta térmica e bolsa de gelo.
- **No app:**
  - 4 modelos; tampa ou porta abrem com E ou 2 cliques;
  - itens de poucos polígonos: caixas e cilindros de 6–10 lados;
  - "Itens dentro" no painel.

## 7. Texturas do Piso
- **"Vizinho".** "Continuar o desenho" não procura vizinhos: põe o desenho numa grade única do mapa.
  - Todos os pisos com a opção, o mesmo giro (0/90/180/270°), o mesmo desenho e a mesma escala se alinham, encostados ou não.
  - A **altura não muda o desenho**: a grade é em planta. Num desnível, cada piso fica na sua altura e o desenho fica alinhado visto de cima.
  - O painel mostra quantos pisos continuam juntos (e quantos estão encostados a até 2 cm, ou em outra altura) e seleciona esses pisos no 2D.
- **Granilite:**
  - Deslocar X/Z deslocam as placas (ao longo da sequência e das colunas);
  - Inclinar inclina as juntas do miolo, com a borda reta;
  - "Continuar o desenho" alinha as juntas no mapa (canto do piso somado).
  - Tudo é desenhado no próprio canvas da placa, sem custo por quadro.
- **Cor de preenchimento:**
  - num piso com desenho, o campo mostra a **cor média do desenho**, medida na textura de verdade;
  - escolher uma cor marca a cor como escolhida (inclusive as de fábrica) e o desenho passa a ter aquele tom médio. A cor do material é a escolhida ÷ a média.

## Fontes
- MSD Manuals — Itens básicos de primeiros socorros: https://www.msdmanuals.com/pt/casa/lesões-e-envenenamentos/primeiros-socorros/itens-básicos-de-primeiros-socorros
- Ministério do Trabalho — NR-7 (PCMSO): https://www.gov.br/trabalho-e-emprego/pt-br/assuntos/inspecao-do-trabalho/seguranca-e-saude-no-trabalho/nr-07-2018-texto-nao-vigente.pdf
- Kit de primeiros socorros na empresa: https://telemedicinamorsch.com.br/blog/kit-primeiros-socorros
- Halton sequence (sequências de baixa discrepância): https://en.wikipedia.org/wiki/Halton_sequence
