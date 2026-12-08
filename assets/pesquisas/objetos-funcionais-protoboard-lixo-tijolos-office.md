# Pesquisa 280 — objetos funcionais (casa, cozinha, alimentos, vestuário, jardinagem, ferramentas, eletrônica, farmácia, banheiro, rural), protoboard, caminhão de lixo, tijolos, PC e escritório

**Rodada:** 280ª (23/10/2026)

Medidas tiradas de normas e de valores típicos de catálogos do varejo brasileiro. Marcas e rótulos são fictícios.

## 1. Base comum (js/objetos/od-utilidades-casa.js)

- **Categorias novas:** Casa · Cozinha · Alimentos · Vestuário · Jardinagem · Ferramentas · Eletrônica · Papelaria · Farmácia e higiene · Rural/madeira/cercas. Ficam antes de "Outros".
- **Objetos que vão para a mão:** todo tipo com `mao: true` é pego com E (js/objetos/mao-itens.js). O item leva todos os campos próprios (líquido, cor, configuração).
- **Ações com o item na mão:**
  - outros módulos acrescentam ações por `MaoItens.registrarAlvos`: encher, despejar, devolver a jarra, rosquear a lâmpada…;
  - a tecla R é registrada por `registrarTeclaR` (derramar, controle do portão).
- **Líquidos (`window.Liquido`):**
  - cada recipiente tem `obj.liquido = { tipo, nivel }`;
  - o volume é desenhado pelo perfil interno do recipiente (torno);
  - a superfície balança como uma mola amortecida pela aceleração e fica sempre na horizontal;
  - fontes de água: pia, bebedouro, lavatório, chuveiro, torneira de jardim, mangueira e filtro;
  - transferência por volume: café + leite = café com leite.
- **Referência ao objeto:** o grupo 3D de cada objeto registrado por `CatalogoCasa.reg` guarda `userData.objRef`. A mão, a cafeteira, o soquete, a protoboard e o caminhão acham o grupo por ela.
- **Correção da cor:** um tipo novo ganhava a cor genérica 0x8a92a3 no perfil. O Mapping gravava essa cor em `obj.cor`, e ela pintava de cinza as peças "corpo". Agora a cor de fábrica é sempre registrada como cor do catálogo (ObjetosDetalhados.js).

## 2. Medidas usadas

| Objeto | Medida |
|---|---|
| Copo americano (190 mL, facetado) | Ø boca 7,5 cm, altura 9 cm |
| Caneca de porcelana | Ø 8 cm × 9,5 cm (≈ 300 mL) |
| Xícara de café / de chá | 80 mL / 200 mL |
| Prato raso / fundo / sobremesa | Ø 26 / 23 / 19 cm |
| Panela de pressão | 4,5 L |
| Caçarolas | Ø 16 a 24 cm |
| Caldeirão | Ø 30 cm |
| Frigideira | Ø 24 cm |
| Colchões ABNT | 88 × 188, 138 × 188, 158 × 198 e 193 × 203 cm |
| Armário aéreo | 80 × 35 × 60 cm, a 1,50 m do piso |
| Geladeira duplex 375 L | 62,1 × 75,5 × 176 cm |
| Inverse 400 L | 70 × 74 × 186 cm |
| Frigobar 120 L | 48 × 52 × 85 cm |
| Side by side | 91 × 73 × 178 cm |
| Despensa | 80 × 45 × 200 cm (5 prateleiras) |
| Cafeteira elétrica | 20 × 26 × 33 cm; reservatório 1,2 L; jarra de vidro 1,2 L |
| Café coado | ≈ 50 g de pó por litro = médio; > 70 g/L = forte; < 45 g/L = fraco |
| Leite UHT 1 L | 7 × 9,5 × 19,5 cm |
| Pacote de arroz 5 kg | 22 × 36 × 10 cm |
| Tijolinho de café 500 g | 9 × 17 × 6 cm |
| Mangueira ½" | Ø externo 18 mm |
| Regador 5 L | ≈ 45 × 18 × 30 cm |
| Aspersor oscilante | 16 bicos, área de 13 × 15 m |
| Pop-up | sobe 10 cm |
| Alicate universal 8" | 200 mm |
| Chave combinada 13 mm | ≈ 170 mm |
| Prego 17 × 27 | 6,2 cm |
| Parafuso de madeira | 4,0 × 25 |
| Plugue/tomada NBR 14136 (10 A) | pinos Ø 4 mm, terra central |
| Lâmpada A60 | Ø 60 × 105 mm, base E27 (rosca Edison) |
| Lâmpada G45 | Ø 45 × 75 mm |
| Lâmpada C35 | Ø 35 × 100 mm |
| Régua | escala em mm; tesoura escolar 13 cm e multiuso 21 cm |
| Contêiner de lixo 1000 L | 1,37 × 1,07 × 1,33 m |
| Compactador 15 m³ | chassi 6×2, ≈ 9,6 × 2,55 × 3,6 m |
| Tijolo maciço | 19 × 9 × 5,7 cm, junta de 1 cm |
| Tijolo baiano | 19 × 9 × 14 cm |
| Bloco de concreto | 39 × 14 × 19 cm |

## 3. Protoboard e circuito (js/eletronica/)

### 3.1 Placas

- 830, 400 e 170 pontos, com passo de 2,54 mm.
- Tiras a–e e f–j: cada coluna é um nó.
- Canal central de 7,62 mm (300 mil), onde entra o CI DIP.
- Trilhos contínuos com furos em grupos de 5.

### 3.2 Colocação dos componentes

- **Footprints:** deslocamentos em furos, com giro 0/90/180/270.
- **Validação:**
  - todo pino tem de cair num furo existente e livre;
  - o CI DIP tem de atravessar o canal (pinos nas linhas e/f).
- **Fantasma:** verde quando cabe; vermelho quando não cabe, com o motivo.
- **Animações:** colocar e retirar.

### 3.3 Simulação

- **Método:** análise nodal modificada (MNA).
  - Newton-Raphson para os não lineares, com limitação de passo da junção (pnjlim do SPICE, com n·Vt próprio).
  - Transitório por Euler implícito: capacitor como G = C/dt com fonte equivalente; indutor como G = dt/L.
- **Modelos:**

| Componente | Modelo |
|---|---|
| Diodo e LED | Shockley |
| LED | Is calibrado para Vf a 20 mA: vermelho 1,9 V, verde 2,1 V, amarelo 2,0 V, azul 3,0 V, branco 3,1 V |
| Transistores | Ebers-Moll (transporte), β = 200 |
| 555 | comparadores a 1/3 e 2/3 de Vcc, flip-flop, descarga (pino 7), saída com resistência de 15 Ω |
| 74HC00 | NAND por limiar Vcc/2 |
| 7805 | Vout = min(5 V, Vin − 2 V) |
| Relé 5 V | bobina de 70 Ω, histerese 45/25 mA |

- **Verificação (tests em node):**

| Circuito | Resultado |
|---|---|
| LED + 330 Ω em 5 V | 9,5 mA (brilho 48 %) |
| 555 astável com R1 1 k, R2 47 k, C 10 µF | 1,44/((R1 + 2·R2)·C) ≈ 1,5 Hz; a simulação dá 11 trocas em 4 s ≈ 1,4 Hz |
| BC548 saturado (base 10 k, coletor 330 Ω + LED) | Ic = 9,25 mA, Vce = 0,08 V |

- **Avisos:**
  - LED sem limitador acima de 1,6 × Imáx queima, e o estado fica gravado;
  - resistor acima de ¼ W;
  - eletrolítico invertido;
  - fonte em limitação de corrente.

### 3.4 Abas do modo protoboard

- **Esquemático:**
  - gerado do mesmo netlist, com símbolos IEC/ANSI simplificados;
  - posições pela placa, com repulsão para não sobrepor;
  - ligações ortogonais por nó.
- **PCB:**
  - grade de 2,54 mm e colisão de componentes;
  - ratsnest por nó (union-find das trilhas);
  - roteamento manual em 45°/90° com folga de 0,3 mm e largura de trilha de 0,6 mm;
  - fenolite usa a camada de baixo; FR-4 dupla face permite trocar de camada.
- **PCB 3D:** three.js com substrato de 1,6 mm, cobre, ilhas estanhadas e corpos dos componentes.

## 4. Caminhão de lixo (js/objetos/od-caminhao-lixo.js)

- **Dados:** `obj.coleta = { pontos, empresaId, ativo, inicio, fim, vel, carga }`.
- **Rota automática:** vizinho mais próximo saindo da garagem (empresa-servicos).
- **Andar:** limita o giro a 0,8 rad/s e reduz a velocidade nas curvas.
- **Paradas:** nas lixeiras/contêineres a ≤ 6 m com ≥ 15 %. O basculador trabalha 6 s; a descarga na empresa leva 12 s.
- **Gravação:** silenciosa, a cada 20 s.
- **Mapa 2D:** a rota aparece tracejada e numerada, com G = garagem e a carga em %.

## 5. Tijolos com junta denteada (js/objetos/od-tijolos-denteada.js)

- **Parede:** aparelho corrido (meia vez) ou empilhado.
- **Extremidades:**
  - **denteada:** as fiadas alternadas saltam meio tijolo (a "espera");
  - **quina amarrada:** as fiadas alternadas avançam a espessura da outra parede. Fases opostas nas duas paredes fazem as fiadas trançarem.
- **Pilar com revestimento "tijolo":**
  - fiada sim, fiada não, um tijolo salta nas arestas verticais, alternando a face;
  - saliência, fase e quinas são configuráveis.

## 6. PC — espelho e conectores (js/pc/)

- **Espelho:**
  - o espelho do I/O pertence ao gabinete (abertura de 159 × 44,5 mm);
  - `PCSim.remover('placaMae')` não o zera mais, e `normalizar` o mantém mesmo sem placa;
  - o encaixe dele existe mesmo sem placa.
- **Conectores** (js/pc/pc-conectores.js):

| Conector | Medidas e detalhes |
|---|---|
| USB-A | 12,5 × 5,12 mm, língua azul (3.x) / preta (2.0) |
| USB-C | 8,34 × 2,56 mm |
| HDMI tipo A | 14 × 4,55 mm, chanfros embaixo |
| DisplayPort | 16,1 × 4,76 mm, 1 chanfro |
| VGA DE-15 | trapézio, 3 × 5 furos, colunas 4-40 a 25 mm |
| DVI-I | 24 + 1 lâmina + 4 analógicos |
| DB-9 / DB-25 | cores PC99 |
| PS/2 mini-DIN | roxo = teclado, verde = mouse |
| P2 | verde-limão, rosa, azul |
| RJ45 | 8 contatos e LEDs |
| IEC C14 | 3 lâminas |

## 7. Escritório e menus

- **Editor de conteúdo** (murais, placas, folhas): "👁 Prévia lateral" vale em todas as abas e fica guardada (localStorage `ec280_prev`).
- **Planilha:**
  - **Bordas novas:**
    - superior, esquerda, direita;
    - internas, horizontais e verticais internas;
    - externa grossa e inferior dupla;
    - cor, espessura e estilo (tracejada, pontilhada, dupla), também na textura gravada.
  - **Fórmulas** (js/os-simulators/app-office-core/office-extras.js):
    - tokenização colorida;
    - contorno das células citadas com a mesma cor;
    - assinatura da função com o argumento atual em negrito;
    - autocompletar com texto fantasma (Tab/Enter aceitam, ↑/↓ escolhem).
- **Documento:** localizar/substituir, Aa, limpar formatação, sobrescrito/subscrito Unicode, símbolos, data/hora e contagem de palavras.
- **Prévias do catálogo** (janela Objetos):
  - cache persistente em memória + IndexedDB `catalogo-previas-objetos`;
  - um estúdio 3D reaproveitado, com as fotos serializadas;
  - a miniatura aparece na hora enquanto a prévia é feita;
  - pré-carga dos 2 itens seguintes quando o computador está livre.
