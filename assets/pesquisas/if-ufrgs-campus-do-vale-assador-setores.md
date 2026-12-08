# 53. Instituto de Física da UFRGS — Campus do Vale, assador/desassador (bake/unbake) e setores de renderização (240ª rodada, 13/10/2026)

## 1. O Instituto de Física da UFRGS e o Campus do Vale

Fontes: [Wikipedia — Instituto de Física da UFRGS](https://pt.wikipedia.org/wiki/Instituto_de_F%C3%ADsica_da_Universidade_Federal_do_Rio_Grande_do_Sul), [PPGEnFis — Localização (prédios 43.124 e 43.135)](https://ppgenfis.if.ufrgs.br/7eeefis/VII_EEEFis-RS/Localizacao.html), [UFRGS 80 anos — 1974–1984](https://www.ufrgs.br/80anos/1974-1984/), [ATENS — "Campus do Vale: história, memórias e arquitetura"](https://atensufrgs.org.br/campus-do-vale-historia-evento-22-jun-2023/), [UFRGS — geolocalização do prédio 43124](https://www1.ufrgs.br/infraestrutura/geolocation/index.php?verb=pan&codpredio=43124).

### Instituto de Física (IF-UFRGS)

- **Origem:** nasceu do Centro de Pesquisas Físicas (1953) e virou Instituto de Física em 1959.
- **Cursos:** bacharelado e licenciatura em Física, além da Engenharia Física.
- **Astronomia:** tem Departamento de Astronomia (1971) e o Observatório.
- **Áreas de pesquisa:** física de materiais, implantação iônica, superfícies e interfaces, magnetismo, microeletrônica, lasers e óptica, supercondutividade, física de plasmas e astronomia. Daí os nomes dos laboratórios usados no 2º andar: Óptica, Eletromagnetismo, Mecânica, Física Moderna, Termodinâmica, Eletrônica, Física Nuclear, Materiais, Astronomia e Instrumentação.
- **Endereço:** Campus do Vale, Av. Bento Gonçalves 9500, Agronomia, Porto Alegre. A numeração dos prédios é da série 43.xxx (43.124, 43.135 etc.).

### Campus do Vale

- **Construção:**
  - Os recursos vieram de um programa de 1973 (convênio com o FNDE).
  - Foi inaugurado em 1977.
  - Usou um "modelo construtivo não convencional, baseado em peças de concreto, pré-moldadas no próprio canteiro de obras".
  - Isso combina com o molde enviado: pilares, vigas, vigas-calha da cobertura e abóbadas de berço repetidas em módulos de 7,5 m.
- **Projeto:**
  - Arquitetos Ciryllo Crestani, Edison Alice e Itabira Miranda Carrasco.
  - Engenheiros Luiz Carlos Bortolini, Reginaldo Irigaray, Paulo Zanin, Rubem Schwingel e Hiram Oliva (segundo a ATENS).
- **Limitação da pesquisa:**
  - Os sites do IF e da UFRGS bloqueiam leitura automática, então não foi possível conferir em planta a posição exata de cada prédio.
  - A implantação seguiu o mapa enviado e as indicações da pessoa: 6 prédios a leste com 5 pilares no meio, 7 prédios a oeste mais compridos com 7 pilares no meio, e passarelas.

## 2. Como o campus foi montado (CampusIF.gerar)

### Molde (o prédio do mapa)

- **Prédio:**
  - Pilares de periferia em x = −9,02 e 8,88.
  - Pilares do meio em x = −1,33 e 1,21, que formam o corredor central.
  - Linhas de pilares a cada 7,5 m, de y = −1,47 a −46,47 (6 vãos, 5 linhas de pilares no meio).
  - Laje do 2º andar a 3,53 m (espessura de 13 cm).
  - Cobertura em vigas-calha a 8,05 m.
- **Torre de escada:** entre x = 1,21 e 4,6, do pilar a −42,7 até os fundos.
- **Passarela coberta:**
  - Corre na frente dos prédios, no nível do 2º andar.
  - Tem 3 m de largura, abóbadas de berço e pilares a cada 7,5 m.
  - Segue para oeste por 67,5 m.

### Implantação (vista de satélite do Google Maps enviada)

Fonte: [Google Maps — vista de satélite do Instituto de Física, Campus do Vale](https://www.google.com/maps/search/https:%2F%2Fmaps.app.goo.gl%2FG2M3ZMHshiREEwjB9/@-30.0729739,-51.1203642,381m/data=!3m1!1e3).

- **Orientação no mapa:** +x = norte e +y = oeste. O mapa 2D enviado está girado 90° em relação ao norte, e a passarela do molde é o eixo norte–sul.
- **Medidas na imagem:**
  - Os prédios têm cerca de 45 m de comprimento leste–oeste.
  - Vizinhos ficam a cerca de 22 m uns dos outros, ou seja, 3 vãos de 7,5 m da passarela. Passo usado: 22,5 m.
- **Leste da passarela:** 6 prédios do modelo do mapa (6 vãos, 5 linhas de pilares no meio). O mais ao norte é o prédio em construção.
- **Oeste da passarela:**
  - 7 prédios mais compridos (8 vãos, 7 linhas de pilares no meio), girados 180°, com a frente para a passarela.
  - Começam um passo mais ao norte: na imagem, o primeiro da fileira oeste fica acima do primeiro da leste.
- **Extremo oeste:** 3 prédios do modelo em fila norte–sul, girados 90°.
- **Não feitos:** os "outros no entorno" (fileira de prédios menores ao sul, prédio grande a nordeste) e os blocos de ligação entre os 3 prédios do extremo oeste.
- **Passarela:** estendida copiando um vão do molde até cobrir as duas fileiras (cerca de 143 m, norte–sul).
- **Sala de TI:** a pessoa disse "no lado leste". No 2D enviado isso é a lateral direita do prédio (x positivo), e foi assim que foi feito. Na geografia, essa lateral fica ao norte.

### Prédios compridos (oeste)

- A estrutura é esticada repetindo o vão do meio: a linha de pilares de −38,97 e o vão −31,47…−38,97 são copiados mais duas vezes.
- O resto do fundo desloca 15 m.
- Resultado: 8 vãos, 7 linhas de pilares no meio, 60 m de comprimento.

### Acabamento de cada prédio (térreo e 2º andar)

- **Fachadas e piso:**
  - Fachadas de alvenaria com janelas de correr (uma por vão).
  - Entrada de vidro no térreo; no 2º andar, a porta amarela do molde para a passarela.
  - Piso de granilite no térreo.
- **Salas:**
  - Corredor central com divisórias a cada vão.
  - Salas de aula: quadro-branco de 2 m, projetor no teto, mesa e PC do professor, 4 fileiras de mesas com cadeiras.
  - Salas de professores e secretaria.
  - Laboratórios no 2º andar dos prédios 2, 3 e 4: bancadas, PCs, banquetas, pia, armário e split.
  - Sala de TI no prédio original: 2º andar, vão do meio, lado leste.
- **Escada em U:**
  - 2 lances de 10 degraus (espelho de 18,3 cm, piso de 22,5 cm) e patamar a 1,83 m.
  - Furo na laje: a laje do molde é dividida em peças em volta do furo.
  - Corrimão amarelo de alumínio com conexões roscadas (o mesmo da passarela) e guarda-corpo no furo.
  - Limitação: o piso do degrau ficou abaixo dos 28 cm da NBR 9077, porque a torre de escada do molde só tem 3,45 m livres para 2 lances + patamar.

### Elétrica

- Um quadro de distribuição por andar, na sala técnica.
- Circuitos:
  - iluminação das salas;
  - iluminação do corredor, escada e sanitários;
  - tomadas de uso geral;
  - tomadas dos PCs;
  - ar-condicionado.
- Interruptor de cada sala ligado às luminárias de calha 2×32 W (fio virtual do sistema elétrico).

### Rede

- Cabo Cat6 do espelho subindo à eletrocalha perfurada do corredor (300 × 100 mm) e seguindo por ela até o patch panel.
- Patch cord do patch panel ao switch.
- O rack de cada prédio fica na sala técnica do 2º andar. O rack principal (42U, 2 switches core, 2 patch panels, servidores, nobreak) fica na Sala de TI.
- Fibra óptica de cada prédio pela eletrocalha da passarela até o switch core.

### Água e esgoto

- **Água:** reservatório de 5.000 L na cobertura sobre os sanitários, prumada DN 50 e ramais DN 32.
- **Esgoto:**
  - Cada vaso, mictório, bancada e ralo tem o seu ramal.
  - No 2º andar o ramal corre sob a laje e desce pela queda.
  - Todos vão até a caixa de inspeção fora da fachada oeste, depois coletor DN 150 até o poço de visita da rede pública.
  - O grafo do esgoto do app fica sem pontas soltas: no mapa gerado, as 384 peças sanitárias dos 16 prédios estão "ok".

## 3. Assador / desassador (bake / unbake)

Fontes: [three.js forum — otimizar draw calls](https://discourse.threejs.org/t/how-to-optimize-draw-calls-in-three-js-when-updating-polyline-in-real-time/69203), [three.js forum — mesclar geometrias com grupos de material](https://discourse.threejs.org/t/merge-buffer-geometries-with-multiple-materials-and-groups/5264), [three.js forum — geometria complexa](https://discourse.threejs.org/t/what-is-the-most-efficient-way-to-render-complex-geometry/25326).

- **Dados:**
  - Grupo = { id, nome } em map.assados.
  - Peça (objeto, parede, porta, janela) com `assado: id`.
  - Assar e desassar só marcam e desmarcam a peça; nada é recriado.
- **Fusão no 3D:**
  - As peças são juntadas por célula de 40 m e por material.
  - Materiais lisos de cores diferentes caem no mesmo balde: a cor vai para um atributo de vértice.
  - Materiais com o mesmo "remendo" de shader (onBeforeCompile) também são agrupados.
  - A peça original fica com um material "fantasma" (não desenha, mas o raio do clique acerta). Assim clicar, selecionar, editar e apagar continuam funcionando.
  - Quando algo muda numa célula, só aquela célula é refeita.
- **Portas:**
  - A folha fechada também é fundida.
  - Quando a folha se mexe (abrir/fechar), ela sai da fusão sozinha e a célula é refeita.
- **Não são assados:**
  - peças que se mexem ou acendem (robôs, carros, luminárias, PCs, projetores, câmeras, equipamentos de rede, interruptores e tomadas);
  - tubos (o óculos espião precisa deles);
  - prédios e teatros com interior próprio;
  - peças com script.
- **Setores:** peça assada fica sempre montada, porque é estrutura.
- **Medido** (campus de 3 prédios, câmera fora):
  - 2.924 chamadas de desenho antes (com cabos e sem setores);
  - cerca de 190 com a estrutura, paredes, portas e janelas assadas, os interiores fora da cena por setor e os cabos dos setores fora da cena;
  - 5.823 malhas fundidas em 151.
- **Medido** (campus completo de 16 prédios, câmera fora, tudo assado): 137 chamadas de desenho; 23.063 malhas fundidas em 296.
- **Dentro de um prédio** (interior montado pelo setor, mobília não assada, limite padrão de 1.200 objetos por quadro): no Chromium por software, cerca de 4.600 chamadas de desenho olhando o corredor inteiro, 1.300–1.700 no sanitário e na Sala de TI, 250 na escada e 32 na passarela. Assar a mobília de um prédio pelo painel reduz isso, mas peça assada fica sempre montada (não sai por setor); baixar o "Limite de objetos por quadro" também reduz.

## 4. Setores de renderização: basta definir?

- **Sim, para objetos.** Assim que existe pelo menos uma caixa 'setor-render' e a exclusão está ligada (padrão), o objeto cujo CENTRO 3D cai dentro das caixas de um setor só é montado com a câmera dentro de uma caixa daquele setor. O teste é feito no momento de criar a malha (Engine3D._buildOneObjectMesh).
- **Cuidados:**
  - Paredes, portas e janelas não entram nos setores (só a oclusão de fachada dos prédios de peças).
  - Objeto grande cujo centro fica fora da caixa continua sempre montado.
  - A caixa precisa incluir o lugar onde fica a câmera (altura dos olhos).
  - Tipos de "cidade" (vias, terreno, usinas, megatorre, edifício modular) nunca saem por setor.
- **Corrigido nesta rodada:**
  - Os cabos de rede e os do simulador de PC com as pontas em objetos de setor não montados também não são construídos. Antes ficavam na cena, por exemplo, 6.664 malhas de cabos de PC e 5.805 de cabos de rede no campus de 3 prédios.
  - Os cabos são refeitos ao entrar ou sair do setor.
  - Peças assadas não saem por setor.

## 5. Correções achadas ao conferir o campus por imagens

- **Piso do térreo sumindo:** o "Limite de objetos por quadro" (padrão 1.200) ordenava pela distância até o CENTRO do objeto. O piso do prédio (17 × 45 m) tem o centro a ~21 m de quem está na entrada e perdia a vaga para mesas e cadeiras. Agora vale a distância até a BORDA (o raio do objeto, como no corte por distância), e peça assada não gasta vaga (quem desenha é a malha fundida).
- **Avisos de vaso a 4 cm da divisória:** a conferência da NBR (eixo ≥ 40 cm da parede/divisória, 60 cm livres na frente) comparava o vaso do 2º andar com as peças do térreo, porque os dois andares do campus têm o mesmo `piso` e diferem pela elevação. Agora só contam peças e paredes na faixa do andar da peça. Os vasos ficaram a 95 cm entre eixos, e a prumada de água foi encostada na parede.
- **Corrimão amarelo com postes em V:** cada poste procura o "piso sob ele" e achava a laje do 2º andar, as vigas ou as abóbadas sobre o trajeto. O guarda-corpo ganhou o campo opcional `pisoAteCm`: o piso só vale até essa altura acima da base (mais o desnível). Sem o campo, nada muda nos mapas existentes.

