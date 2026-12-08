# Pesquisa 273 — unidade de CD/DVD funcional, antena Wi-Fi articulada, páginas HTML funcionais nos PCs, prateleiras de apoio na vitrine e pisos

**Rodada:** 273ª (21/10/2026)

**Pedido:**

- **Granilite:** a borda de 16,5 cm alinhada com as placas de 125 e 250 cm.
- **Placa cesteiro:** faixa de concreto de verdade, com os filetes começando depois dela, sem cortes.
- **Minitorre de casa preta:**
  - uma só antena, detalhada e articulada;
  - a abertura da fonte quando ela é retirada;
  - drive de CD/DVD que sai e entra, funcional e que abre, com os detalhes de dentro.
- **PCs simulados:** arquivos .htm/.html funcionais.
- **Vitrine:** objetos nas prateleiras.

## 1. Pisos

### Granilite

As peças da borda de 16,5 cm agora têm o comprimento da placa do miolo ao lado (125 ou 250 cm):

- as juntas da borda ficam na continuação das juntas do miolo;
- nas pontas, ficam na continuação das juntas entre as colunas;
- nos cantos ficam quadrados de 16,5 × 16,5 cm.

Desmarcando a opção "Borda alinhada com as placas" no painel, volta o comprimento fixo ("Peça da borda").

### Placa cesteiro

- **Concreto de verdade:** a faixa é desenhada como concreto desempenado, sem a placa cinza por baixo. Ela tem cimento claro mesclado, agregado miúdo, poros, marcas da desempenadeira e manchas.
- **Sem relevo dos filetes:** na faixa, o relevo dos filetes (bumpMap) é anulado no shader, e a normal volta à do piso.
- **Placas inteiras** (opção padrão):
  - a placa de 21 cm começa logo depois da faixa;
  - a sobra que não forma uma placa inteira vai para as faixas, metade de cada lado, e nenhuma placa fica cortada;
  - sem faixa, o módulo começa no canto do piso.

## 2. Minitorre de casa preta

### Abertura da fonte

O recorte ATX de 150 × 86 mm (270ª) não era feito nesse gabinete:

- **Causa:** com a fonte em cima, rente ao teto, o vão passava 0,4 mm do limite da chapa.
- **Correção:** o vão agora é limitado a 2 mm da borda (a chapa do teto fica por cima).
- **Teste:** a traseira passou a ser uma ExtrudeGeometry com furo; antes era uma BoxGeometry inteira.

### Antena Wi-Fi

As antenas de placas PCIe do mercado são dipolos com conector RP-SMA e articulação de 0° a 90°. A placa das fotos tem uma só (`antenas: 1` no catálogo).

**Peças da antena:**

- conector com porca sextavada e corpo rosqueado dourados, por fora da traseira do gabinete;
- base recartilhada (16 nervuras);
- dobradiça com 2 orelhas, o nó e o pino;
- colar giratório;
- corpo de borracha que afina, com a emenda do molde e a ponta arredondada, com cerca de 16 cm.

**Articulação:** o clique ou E na antena alterna entre em pé, 45° e deitada para trás. A pose fica gravada em `obj.pc.antenas[slot]`.

### Unidade de CD/DVD como peça (família `optico`)

**Medidas** (padrão de drive de 5,25" com gaveta):

- corpo de 146 × 41,5 × 170 mm;
- bezel de 148,5 × 42 mm;
- conectores SATA de dados (7 pinos) e de energia (15 pinos).

**Por dentro:**

- **Gaveta:** rebaixos de 120 mm e de 80 mm, rasgo do mecanismo, furo do prato, cremalheira por baixo, guias e porta frontal.
- **Mecanismo:**
  - chassi;
  - motor do eixo (spindle) com o prato de 3 esferas de centragem;
  - cabeça óptica (sled) com a lente e as bobinas do atuador, sobre dois trilhos de aço;
  - motor de passo com o fuso;
  - engrenagens de carga, placa de circuito e cabo flat laranja.
- **Tampa de cima:** galvanizada, com rótulo (classe 1 laser) e respiros.

**Catálogo:**

- gravador DVD±RW (o das fotos);
- DVD-ROM;
- BD-RE;
- DVD±RW prata.

Dados antigos de gabinetes com gaveta de DVD recebem o gravador na 1ª baia.

**Como peça:**

- tem um encaixe por baia de 5,25";
- sai e entra como as outras peças (tampa lateral aberta);
- também existe como peça avulsa "Unidade de CD/DVD", com as opções "Gaveta aberta", "Sem a tampa de cima" e disco;
- sem o drive, a baia recebe a tampa plástica;
- usa um conector SATA de energia da fonte (validação).

**Funcionamento:**

- O botão ⏏ ou a porta da gaveta (clique ou E) abre e fecha a gaveta. É motorizada: só abre com o PC energizado. A gaveta desliza em cerca de 1 s.
- Com a gaveta aberta, o clique troca o disco: nenhum, CD-R "Trabalho de Ciências", DVD de instalação. O disco gira com a gaveta fechada e o PC ligado.
- No sistema do PC:
  - a unidade aparece depois dos discos (ex.: E:) com o nome do disco;
  - é somente leitura ("Disco óptico: somente leitura");
  - tem o botão ⏏ no programa Arquivos.

Estado gravado em `obj.pc.opticos = [{ aberta, disco }]`.

## 3. Páginas HTML funcionais nos PCs simulados

O Navegador do PC passa a abrir os arquivos .htm/.html do disco simulado com o JavaScript e o DOM do próprio navegador. A página roda num iframe `sandbox="allow-scripts allow-forms"`, sem `allow-same-origin`.

**Origem opaca:** o script da página não alcança o app nem os dados do mapa. No teste, `parent.MapView` dá SecurityError.

**Antes de montar a página:**

- os `<link rel="stylesheet" href>` e `<script src>` da mesma unidade (caminhos relativos, com `..`) são embutidos;
- os `<img src>` que apontam para um arquivo com texto `data:` também.

**Script de apoio** (posto antes de tudo):

- envia ao navegador os cliques em links (outras páginas do disco, ou http:// da internet/intranet simulada) e o envio de formulários;
- manda console.log e os erros para o painel 🐞 do navegador;
- repassa o Esc (para sair da tela).

**Diálogos:** alert, confirm e prompt viram avisos dentro da página, porque os modais nativos travariam o app. confirm responde OK e prompt devolve o valor padrão.

**Armazenamento:** localStorage e sessionStorage ficam em memória (a origem opaca não tem armazenamento).

**Botões novos:**

- `</>` abre o código no Bloco de notas;
- "＋ Novo arquivo › Página (.html)" já vem com um exemplo com script.

**Teste** (CD-R "Trabalho de Ciências"):

- o CSS embutido aplicou a cor do título;
- o script montou os 6 planetas e o clique mostrou "Terra: 150 milhões de km do Sol";
- o quiz usou prompt e alert;
- o link "galeria.html" abriu a 2ª página, com uma animação em canvas.

## 4. Vitrine: objetos nas prateleiras

**Apoios internos genéricos no ObjDet:** um modelo informa `apoios(obj)`, uma lista de superfícies de dentro em coordenadas locais. Na vitrine:

- o fundo da exposição (forro azul, 34,6 cm);
- o vidro de cada prateleira (ex.: 94,5 cm).

**Como o objeto pousa:**

- Um objeto posto sobre a vitrine pousa no apoio escolhido em `obj.apoioNivel`. O padrão é o fundo, em vez do topo de 2,73 m; "topo" volta ao comportamento antigo.
- Funciona no empilhamento automático do 2D e ao mudar o objeto de lugar.

**Painel do objeto apoiado:** campo "Apoiado em", com o fundo e as prateleiras que ficam sob o centro dele, além de "Topo".

**Teste:**

- planta posta no 2D: 0,346 m (fundo);
- com `apoioNivel = 'prat1_1'`: 0,945 m (prateleira 1).

## Fontes

- [Optical disc drive — Wikipedia](https://en.wikipedia.org/wiki/Optical_disc_drive)
- [5¼-inch drive bay (dimensões 146 × 41,3 mm) — Wikipedia](https://en.wikipedia.org/wiki/Drive_bay)
- [RP-SMA — Wikipedia](https://en.wikipedia.org/wiki/SMA_connector#Reverse_polarity_SMA)
- [The iframe element, sandbox attribute — HTML Living Standard (WHATWG)](https://html.spec.whatwg.org/multipage/iframe-embed-object.html#attr-iframe-sandbox)
- [Window.postMessage — MDN](https://developer.mozilla.org/en-US/docs/Web/API/Window/postMessage)
