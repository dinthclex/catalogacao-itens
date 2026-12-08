# Pesquisa da 342ª rodada (12/11/2026)

Nota 156 — conjuntos grandes de prédios em 3D simples, mapa em caixas, inventário de rede no Znuny e extensão de navegador.

Pedido: "Pesquise sobre implementações de grandes conjuntos de prédios e sistemática de representação 3D simples de modo que seja
possível rodar alguma representação (mesmo que com bem menos detalhes) de forma fluida." (…) "Deve ser possível colocar no znunny
(https://www.znuny.org/en/releases/znuny-7-3-8) para poder guardar as informações dos pcs, impresoras, projetores, rede, ip, mac,
máscara, racks, switches. Como eu não tenho acesso ao servidor, deve ser possível fazer uma extensão para o navegador de modo que dê
para adicionar este recurso ao site."

## 1. Como os sistemas grandes desenham muitos prédios

**Níveis de detalhe da cartografia 3D (CityGML).** A norma de modelos de cidade separa cinco níveis: LOD0 é só a projeção no chão
(planta ou contorno do telhado); LOD1 é o "modelo de blocos" — uma caixa com o topo plano; LOD2 acrescenta a forma generalizada do
telhado; LOD3 traz portas, janelas e a fachada detalhada; LOD4 modela o interior, até com móveis. O OSM Buildings usa a mesma
escada: prédio sem altura vira 3 pavimentos de 3 m; com altura, uma caixa; formas de telhado só no nível seguinte.
→ No mapa simples: o nível "longe"/"extremo" fica entre LOD1 e LOD2 (caixas das paredes de fora + lajes + telhado plano) e o nível
"perto" é um LOD4 de caixas (interior com vãos, portas, janelas e móveis como 1 caixa cada).

**HLOD e erro geométrico (3D Tiles, Cesium).** O conjunto é dividido numa árvore espacial (grade, quadtree, octree, k-d); cada nó
tem uma caixa envolvente e um "erro geométrico"; o visualizador só refina o nó quando o erro, projetado na tela, passa de um limite
em pixels. O refinamento pode *substituir* (troca o nó pelos filhos mais detalhados) ou *somar* (os filhos acrescentam peças). Cada
ladrilho é, de preferência, UMA chamada de desenho (prédios pré-fundidos em lote, com um identificador por prédio para o clique).
O exemplo de lançamento tinha 1,1 milhão de prédios de Nova York.
→ No mapa simples: grade de 10 m por prédio; troca por *substituição* entre "longe" e "perto" pelo critério mais simples que
funciona num campus — distância da câmera à caixa da célula (20 m, ajustável), com 15 % de folga para não ficar trocando.

**Fundir a geometria para cortar chamadas de desenho.** O manual do three.js mostra o caso típico: ~19 000 caixas, cada uma uma
malha, rodavam a menos de 20 fps; fundidas numa geometria só (cor por vértice no lugar de um material por caixa) passaram a 60 fps
— 18 999 chamadas a menos. O preço: a peça fundida não se move sozinha. É a mesma ideia do Assador do app (240ª/341ª).
→ No mapa simples: uma malha por célula e por nível; o prédio que não tem célula perto sai inteiro numa chamada. O teste com
20 prédios caiu de 305 para 25 chamadas por quadro.

**O que mais pesa não são os triângulos.** Em GPU integrada, 100 mil triângulos sem textura são triviais; pesam as chamadas de
desenho, as trocas de material, as sombras, a transparência e os pixels cobertos várias vezes. Por isso o visualizador leve:
não tem material nem textura (a luz é calculada na montagem e gravada na cor do vértice), não tem sombra nem transparência,
descarta o que está fora da vista (caixa × 6 planos), limita a resolução a 1,5× e **não desenha nada enquanto a câmera está parada**.

## 2. A redução, passo a passo (prédio da aba "L")

| Passo | O que fica | Caixas | Triângulos |
|---|---|---:|---:|
| 0. Mapa do app | 632 peças (paredes + objetos) + 41 portas + 16 janelas, com todos os detalhes | — | ver a seção 5 |
| 1. Perto (navegável, ≤ 20 m) | paredes com vãos, portas e janelas como placas, lajes, forro, pilares, vigas, móveis; sem emendas de calha e pingadeiras; telhado em lajes | 535 | 6 420 |
| 2. Longe (navegável) | paredes de cada linha fundidas num perfil sem vãos, lajes e telhado fundidos, cortados na grade de 10 m | 141 | 1 692 |
| 3. Extremo | só as paredes de fora (primeira coisa atingida por raios vindos dos 4 lados), lajes e telhado | 28 | 336 |

Conjunto inteiro do IF-mapa (11 abas, 3 992 peças): 3 390 caixas no perto, 1 253 no longe, 541 no extremo.
20 prédios como o L: 2 820 caixas (33 840 triângulos) de longe na versão navegável; 560 caixas (6 720 triângulos) no extremo.

Regras de simplificação (em `extensao-znuny/js/mapa-simples-exportar.js`):
- **telhado**: viga-calha (114 por prédio), abóbadas, cúpulas e coberturas viram lajes — retângulos vizinhos de mesma cota são fundidos;
- **lajes de piso e forro**: retângulos que se encostam e têm a mesma largura viram um só;
- **paredes, perto**: cada parede é recortada pelos vãos das portas e janelas presas a ela (até 4 retângulos por vão) e as coladas na
  mesma linha, com a mesma faixa de altura, viram uma;
- **paredes, longe**: por linha, une as faixas de altura (fecha janelas de até 1,7 m e vãos de porta de até 2,6 m) e junta os trechos
  vizinhos de mesmo perfil — as três faixas "baixo/meio/cima" do IF viram uma parede cheia; recuos entre andares são respeitados;
- **extremo**: raios a cada 0,5 m, vindos de fora nas 4 direções e em cada faixa de 1,5 m de altura, marcam a primeira parede atingida;
- **dispositivos**: 1 caixa (12 triângulos) de longe e no extremo; até 3 caixas de perto;
- **saem**: emendas de calha, pingadeiras, medidas, luminárias, tomadas, interruptores, eletrodutos e tudo com menos de 6 cm.

Correção feita só no mapa simples do IF que vai embutido na extensão: 54 lajes do piso 2 dos prédios 43 121, 43 122 e 43 123 (cópias
do L) estão, no IF-mapa.json, com elevação entre 6,56 e 11,88 m (empilhadas acima do telhado); entram a 3,53 m, como no L. O
IF-mapa.json não foi alterado.


## 3. Znuny 7.3 e onde guardar o inventário

- A 7.3.8 (14/10/2026) é uma versão de correção: 1 correção de segurança (identificadores do formulário de anexos), coluna de tempo
  contabilizado, etiquetas `ZNUNY_TA_*` e correções de e-mail, celular e gerenciador de pacotes. Nada muda no CMDB.
- O CMDB (Configuration Management) do Znuny guarda "itens de configuração" por **classe**. As cinco classes de fábrica vêm do
  OTRS::ITSM: *Computer* (PCs, notebooks e também switches e roteadores), *Hardware* (impressoras, periféricos), *Network* (redes
  lógicas e faixas de IP), *Software* e *Location* (prédios, salas). As definições de classe são YAML: lista de atributos com `Key`,
  `Name`, `Searchable`, `Input` (`Text`, `TextArea`, `GeneralCatalog`, `Integer`, `Date`, `CI`, `Customer`, `TextLink`…),
  `CountMin/CountMax/CountDefault` e `Sub` (subatributos — é assim que a interface de rede carrega `IPoverDHCP` e `IPAddress`).
- Criar classe, mudar definição e importar CSV (Import/Export) são tarefas de **administrador**. Sem acesso ao servidor nem à área
  Admin, o caminho que não depende de ninguém é guardar do lado do navegador e deixar os arquivos prontos para o dia em que houver
  esse acesso: CSV por classe (Computer, Hardware, Network) e uma definição de classe "Dispositivo de rede" com IP, máscara, gateway,
  MAC, VLAN, switch/porta, rack/U e lugar no mapa (`extensao-znuny/znuny-cmdb/classe-dispositivo-de-rede.yml`).
- A aba do print do usuário mostra "Znuny::ITSM": o Znuny do IF tem o ITSM, logo o CMDB existe lá — falta só a permissão.

## 4. Extensão de navegador (Manifest V3)

- **Script de conteúdo**: declarado no manifesto com `matches` (aqui `*://*/*index.pl*`); roda num "mundo isolado" — vê o DOM da
  página, mas não as variáveis dela — e pode usar `storage` e `runtime` direto. Só age quando encontra a estrutura da interface de
  atendente (`#Navigation`, `#ToolBar`, `.MainBox`…), para não aparecer em outro site que também tenha index.pl.
- **Página da extensão dentro do site**: o visualizador é uma página da extensão aberta num iframe; precisa estar em
  `web_accessible_resources`. A conversa entre a página do Znuny e o iframe é só por `postMessage`, conferindo a origem.
- **Regras do MV3**: nada de script embutido no HTML nem `eval` (política `script-src 'self'`), nada de código baixado de fora —
  por isso o visualizador é WebGL puro, sem biblioteca, e todo script está em arquivo.
- **Armazenamento**: `chrome.storage.local` (com `unlimitedStorage`), compartilhado entre o script de conteúdo e a página; fora da
  extensão (file:///) cai para `localStorage`.
- **Sem servidor também significa**: os dados são de cada navegador. Para dividir com colegas, exporta-se e importa-se o .json.

## 5. Medições

Feitas no Chromium do ambiente de testes, que desenha por software (SwiftShader, sem placa de vídeo) — é o pior caso; numa GPU, mesmo
integrada, os números de fps são bem maiores. Janela de 1366 × 820.

| Cena | Triângulos por quadro | Chamadas de desenho |
|---|---:|---:|
| Ver em 3D do app, IF-mapa, câmera dentro do prédio L (assar automático ligado; 2 782 malhas e 283 814 triângulos carregados) | 116 540 | 65 |
| Visualizador leve, IF navegável, mesmo ponto (8 células no nível perto) | 15 416 | 17 |
| Visualizador leve, IF navegável, conjunto inteiro visto de cima | 14 176 | 12 |
| Visualizador leve, IF extremo, mesmo ponto | 4 976 | 9 |
| Visualizador leve, IF extremo, conjunto inteiro | 5 936 | 12 |
| 20 prédios como o L, navegável, todos de longe | 32 230 | 25 (eram 305 antes de juntar o prédio longe numa chamada) |
| 20 prédios como o L, extremo | 6 720 no total | 1 por prédio à vista |

- Volta de 5 s em torno dos 20 prédios, por software: **37 fps** na versão navegável (a resolução adaptativa baixou para 88 %) e
  **46 fps** na extremo; o tempo de JavaScript por quadro ficou entre 0,3 e 4 ms — o que limita é o preenchimento de pixels.
- Com a câmera parada: **0 quadros desenhados** em 2 s.
- Gerar o mapa simples do IF-mapa dentro do app: 35 ms (navegável) e 58 ms (extremo). Arquivos: 214 kB e 29 kB.
- Exemplo 342 (dois blocos, 397 peças, 25 dispositivos): 402 caixas de perto, 64 de longe, 17 no extremo; o mesmo mapa no Ver em 3D do
  app desenha 138 mil a 582 mil triângulos por quadro, conforme o que já foi assado.
- Não medido: fps numa GPU real e no computador do usuário.

## Fontes

- Znuny 7.3.8 — notas da versão: https://www.znuny.org/en/releases/znuny-7-3-8
- Znuny — Configuration Management (CMDB): https://doc.znuny.org/znuny/itsmfeatures/configurationmanagement/index.html
- Znuny — Configuration Item Definitions (YAML): https://doc.znuny.org/znuny/annexes/itsm/configurationitemdefinition/index.html
- OTRS::ITSM 6 — as cinco classes de fábrica: https://doc.znuny.org/legacy/manual/itsm/6.0/en/html/ch11s02.html
- Cesium — Introducing 3D Tiles (HLOD, erro geométrico, lotes): https://cesium.com/blog/2015/08/10/introducing-3d-tiles/
- OGC — 3D Tiles Specification: https://docs.ogc.org/cs/18-053r2/18-053r2.html
- TU Delft — CityGML e os níveis LOD0–LOD4: https://3d.bk.tudelft.nl/projects/geobim-benchmark/citygml.html
- Biljecki, Ledoux, Stoter — An improved LOD specification for 3D building models: https://3d.bk.tudelft.nl/hledoux/pdfs/16_ceus_lod_specs.pdf
- OSM Buildings — Level of Detail: https://osmbuildings.org/blog/2018-02-28_level_of_detail/
- OpenStreetMap — Simple 3D Buildings: https://wiki.openstreetmap.org/wiki/Simple3DBuildingsV1
- three.js — Optimize Lots of Objects (fundir geometrias): https://threejs.org/manual/en/optimize-lots-of-objects.html
- Chrome for Developers — Content scripts: https://developer.chrome.com/docs/extensions/mv3/content_scripts
- Chrome for Developers — Storage and cookies: https://developer.chrome.com/docs/extensions/mv3/storage-and-cookies
- UFRGS — Localize no campus (bloqueia leitura automática; usado só o print enviado pelo usuário): https://www1.ufrgs.br/infraestrutura/geolocation/index.php?verb=pan&codpredio
