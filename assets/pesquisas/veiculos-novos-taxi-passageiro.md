# Pesquisa 71 — 258ª rodada (20/10/2026)

Esta rodada cobre:
- a resolução adaptativa que não regulava;
- correções do ônibus (z-fighting, peças soltas, volante e retrovisores);
- caminhões modernos e antigos, kombi, vans, superesportivo, viaturas, táxi e ambulância com sirene;
- nomes fictícios em todos os veículos;
- dirigir todos os veículos, andar de ônibus como passageiro e pegar táxi para um destino.

## 1. Resolução adaptativa (Configurações 3D)
**O que estava errado:** a opção só mexia no `pixelRatio` entre 0,6 e 1 do `devicePixelRatio`.
- Com a resolução personalizada (ex.: 300 × 150), o tamanho do desenho é fixo, então a opção não fazia nada.
- Quando o gargalo é a cena (chamadas de desenho e triângulos), baixar pixels não sobe o FPS.

**Como ficou:** um controlador em dois estágios, a cada 1 s, com alvo = min(FPS alvo, limite de FPS − 2).
1. **Pixels:** a escala cai de 1 para até 0,3, num passo proporcional a √(FPS/alvo), entre 0,6 e 0,93. Isso vale também para a resolução personalizada.
2. **Cena:** com a escala no piso e ainda abaixo do alvo, a distância de desenho, a neblina e o plano distante da câmera encurtam até 35 %.

- **Recuperação:** com FPS acima de alvo + 8, devolve primeiro a distância e depois a resolução.
- **Rodapé:** mostra FPS/alvo, escala, distância e o gargalo.
- **Teste:** com 800 × 500 numa cena pesada, foi a 240 × 150 e 35 % da distância; desligando a opção, tudo volta.

Essa é a mesma ideia da "dynamic resolution scaling" dos motores de jogo: medir o tempo de quadro e ajustar a resolução interna. Quando o gargalo não é o preenchimento de pixels, só cortar geometria ajuda.

## 2. Ônibus: z-fighting, peças soltas, direção e espelhos
- **Z-fighting na frente do lado da porta:** o painel azul da frente e as colunas pretas do para-brisa ocupavam o mesmo plano.
  - O painel, a faixa, o cabeçote e o painel traseiro passaram a ficar 2 mm para dentro (`W − 2·eW − 0,004`).
  - As colunas pretas ficam por dentro da chapa.
- **Peças soltas:**
  - painel até o para-brisa, com console até o piso;
  - monitor e comandos sobre o painel;
  - balcão do cobrador com pé;
  - placa "PARADA" e TV presas no forro;
  - bagageiros e luminárias encostados no teto;
  - balaústres até o forro;
  - extintor e martelos na parede;
  - cortinas com trilho;
  - encosto da cadeira de rodas na parede;
  - longarinas só no piso alto.
- **Direção:**
  - volante com cubo e raios em cruz;
  - coluna inclinada que atravessa o piso até a **caixa de direção** no chassi;
  - braço Pitman e barra de direção até a manga do eixo dianteiro.
- **Retrovisores:** do tipo "orelha de coelho" (o espelho fica pendurado à frente do para-brisa), com base parafusada na lateral, tubo curvo e carcaça com espelho.

## 3. Veículos novos (medidas típicas de mercado)
**Legislação:** as resoluções CONTRAN 12/1998 e 882/2021 fixam largura máxima de 2,60 m e altura de 4,40 m. O comprimento máximo é de 14 m no caminhão simples e 18,6 m no articulado.

| Modelo (nome fictício) | Medidas | Destaques |
|---|---|---|
| Tamanduá T-240 · caminhão baú semipesado 4×2 | 9,5 × 2,55 × 3,6 m; entre-eixos 5,2 m; 275/80 R22.5 | cabine avançada com leito; defletor de ar no teto; baú de alumínio corrugado com portas traseiras e travas |
| Tamanduá T-110 · caminhão leve de carga seca | 7,2 × 2,3 × 2,9 m; entre-eixos 3,8 m; 215/75 R17.5 | grade com fueiros; cabeceira de proteção; paletes com caixas e lona |
| Tamanduá T-260 · caminhão-tanque 6×2 | 9,8 × 2,5 × 3,4 m; 3º eixo | tanque elíptico com calotas; berços; bocas de visita; passarela com guarda-corpo; escada traseira; armário de válvulas; placa laranja de risco (ONU 30/1202) |
| Capivara Bicudo 66 · caminhão antigo | 8,0 × 2,4 × 2,65 m; entre-eixos 4,4 m | capô longo à frente da cabine; para-lamas redondos; faróis sobre os para-lamas; estribos; grade cromada; carroceria de madeira |
| Garça Clássica · perua de motor traseiro (estilo kombi) | 4,505 × 1,72 × 2,04 m; entre-eixos 2,40 m | as medidas são as da ficha da perua brasileira de 1957–2013; frente reta com a cabine sobre o eixo dianteiro; porta acima da roda; saia-e-blusa; para-brisa bipartido; porta corrediça à direita; tampa do motor na traseira; 3 fileiras de bancos |
| Garça Viajante 16 · van de passageiros | 5,93 × 2,02 × 2,68 m; entre-eixos 3,66 m | janelas na lateral toda; faixa de chapa acima das janelas; porta corrediça; fileiras com corredor |
| Sucuri Relâmpago V8 · superesportivo | 4,6 × 2,0 × 1,15 m; 700 cv; 0–100 km/h em 2,9 s | motor central-traseiro; aerofólio em dois pilares; entradas de ar laterais |
| Corvina Alvorada · táxi | sedã de 4,63 m | faixa quadriculada nas portas; luminoso "TÁXI" no teto (aceso = livre, apagado = ocupado) |
| Jaguatirica Trilha · viatura SUV | SUV de 4,40 m | grafismo de polícia; sinalizador; estrobos na grade |

**Chassi dos caminhões:**
- longarinas por dentro das rodas e travessas;
- feixes de molas com grampos sobre os eixos (atrás) e amortecedores na frente;
- rodas traseiras duplas e 3º eixo;
- tanque de combustível com cintas e caixa de baterias, presos na longarina;
- para-lamas planos com suportes e apara-barros;
- para-choque traseiro (barra de proteção) com faixa refletiva vermelha e branca;
- escapamento vertical atrás da cabine;
- espelhos grandes em dois braços (um na lateral e outro na coluna A);
- degraus e contorno da porta.

## 4. Ambulância, viaturas e bombeiros: luzes e sirene
A Resolução CONTRAN nº 268/2008 trata da iluminação intermitente e da sirene dos veículos de urgência:
- luz vermelha intermitente nas ambulâncias e nos veículos de bombeiros e polícia;
- sirene de uso exclusivo em serviço de urgência.

**Luzes no app:**
- sinalizador no teto e estrobos na grade;
- na ambulância e nos bombeiros, também nos 4 cantos do teto e nas laterais;
- padrão de duas piscadas rápidas por lado, alternando vermelho e azul (polícia) ou vermelho e vermelho.

**Sirene:** sintetizada (dois osciladores com LFO; ver Fontes).
- **Polícia:** "yelp" (~3 Hz).
- **Ambulância e bombeiros:** "wail" (~0,3 Hz).
- **Volume:** cai com a distância até ~180 m. Toca na categoria 🚨 Alarmes e sirenes do som unificado.
- **Comando:** dirigindo, H liga e desliga.

## 5. Nomes fictícios
O pedido foi: "Coloque nomes fictícios em todos os veículos. Nenhum deve ter nome de marcas de empresas."
- **Marcas:** inventadas a partir de bichos e coisas brasileiras — Tupã, Corvina, Jaguatirica, Siriema, Garça, Faísca, Sucuri, Tamanduá e Capivara.
- **Ônibus:** carroceria "Sabiá" sobre chassi "Tatu".
- **Máquinas:** Tamanduá, Tatu, Capivara e Trilhama.
- **Onde aparecem:** no rótulo do modelo, no painel e em letras cromadas na traseira (no ônibus, também na lateral esquerda).
- **Nomes descartados:** os que coincidiam com modelos reais (Brisa, Bravo, Cargo, Aurora, Veloce, R8; numerações no padrão "24.280" e "1113").
- **Placas:** a textura da placa era compartilhada por chave fixa, então todos os carros mostravam a placa do primeiro carro montado. Agora a placa é por texto.

## 6. Dirigir todos os veículos
O sistema do carro (dinâmica de pneus, câmeras, HUD, entrar e sair com E) passou a aceitar o ônibus e as máquinas de obra.
- **Fichas de jogo:**

  | Veículo | Massa | 0–100 / velocidade máxima |
  |---|---|---|
  | Ônibus padron | 13,5 t | 32 s / 80 km/h |
  | Micro | 7,8 t | — |
  | Articulado | 17,5 t | — |
  | Rodoviário | — | 110 km/h |
  | Máquinas | — | 8 a 85 km/h, conforme o tipo |

- **No ônibus:**
  - câmera no banco do motorista;
  - F abre e fecha as portas (parado);
  - a linha automática pausa enquanto você dirige e retoma ao sair;
  - você desce pela porta da frente.
- **Veículos largos:** você desce do lado esquerdo, fora da carroceria.

## 7. Ônibus como passageiro
- **Embarque:** no ponto, com as portas abertas, E a menos de 2 m de uma porta.
  - Paga **R$ 5,30**, a tarifa dos ônibus municipais de São Paulo desde 06/01/2026.
  - A catraca gira e você senta no último banco que os passageiros simulados ocupariam, então ninguém senta "em cima".
- **Descida:** andando, E aperta o botão de parada ("PARADA SOLICITADA" acende) e você desce pela porta de trás no próximo ponto. Parado no ponto, E desce na hora.
- **Câmera:** C alterna entre o banco e a câmera de fora.

## 8. Táxi
**Chamar:** T abre "Chamar táxi — para onde?", com busca.
- Aparecem os objetos do mapa com nome ou com mais de 30 m², do mais perto ao mais longe.
- Vem o táxi livre mais próximo que esteja numa faixa. Se não houver, um táxi é colocado num segmento a 40–250 m do jogador e fica no mapa.

**Rota:** Dijkstra sobre estados (segmento, sentido) do grafo de ruas.
- **Custo:** o comprimento do segmento, mais 4 (reto), 8 (direita) ou 30 (retorno).
- **Manobras:** só as que o trânsito sabe fazer — reto, direita e retorno, como na mão de direção brasileira.
- **Lado de chegada:** o táxi chega pelo sentido cuja faixa fica do lado do passageiro e do destino. Se não houver rota assim, aceita o outro lado.
- **Desvio:** se o táxi sair da rota, recalcula.
- **Faixa:** o táxi usa a faixa da direita (a única que converge à direita).

**Corrida:**
- O táxi para ao seu lado. E perto dele embarca no banco de trás e o luminoso apaga (ocupado).
- **Taxímetro** pela tarifa oficial de São Paulo, vigente desde 11/08/2025:
  - bandeirada R$ 6,55;
  - R$ 4,80/km;
  - hora parada R$ 55,50, contada abaixo de 15 km/h;
  - bandeira 2 com +30 %, das 20h às 6h.
- No destino o táxi cobra, você desce do lado da calçada e ele segue rodando, livre.
- Durante a corrida, E é "pode parar aqui" e C troca a câmera.
- **Carteira:** começa com R$ 150 e fica guardada no navegador.

**Testes** (com avanço rápido da simulação):
- O táxi novo veio pela rota direita → direita, parou do lado do passageiro, levou até a "Praça da Matriz" por 197 m e cobrou.
- O ônibus da linha 102 parou no ponto; o passageiro embarcou (−R$ 5,30), pediu parada e desceu no ponto seguinte.

**Trânsito:** o retorno no fim da rua era feito a 40 km/h, porque a curva só contava como curva quando mudavam x e z. Por isso o ônibus passava direto pelo ponto logo depois do retorno.
- Agora o retorno e a rua sem saída também respeitam v = √(3,2·R).
- O plano do cruzamento (40 m antes) vale também para o ônibus.

Mapa de exemplo: `assets/exemplos/mapa-exemplo-258-veiculos-taxi-onibus.json`. Ele tem:
- uma quadra fechada de ruas com 4 cruzamentos;
- dois pontos e a linha 102 em circulação;
- um táxi livre e destinos com nome;
- os veículos novos estacionados.

### Fontes
- [Prefeitura de São Paulo — novo valor da tarifa do táxi a partir de 11 de agosto (2025)](https://prefeitura.sp.gov.br/web/mobilidade/w/prefeitura-fixa-novo-valor-da-tarifa-do-t%C3%A1xi-a-partir-de-11-de-agosto)
- [Diário do Transporte — reajuste da tarifa dos ônibus municipais de São Paulo para R$ 5,30 (06/01/2026)](https://diariodotransporte.com.br/2025/12/29/prefeito-ricardo-nunes-anuncia-reajuste-na-tarifa-dos-onibus-municipais-de-sao-paulo-sp-a-partir-de-06-de-janeiro/)
- [Resolução CONTRAN nº 268/2008 — iluminação intermitente e sirene de veículos de urgência (gov.br)](https://www.gov.br/transportes/pt-br/assuntos/transito/conteudo-contran/resolucoes/resolucao_contran_268.pdf/@@download/file)
- [Resolução CONTRAN nº 882/2021 — dimensões e pesos (LegisWeb)](https://www.legisweb.com.br/legislacao/?id=425133) · [Resolução CONTRAN nº 12/1998](https://www.legisweb.com.br/legislacao/?id=96446)
- [Ficha Completa — fichas técnicas da perua de motor traseiro (1957–2013)](https://www.fichacompleta.com.br/carros/comparativo/kombi-furgao-1-4-2011-vs-kombi-50-anos-1-4-2007-vs-kombi-standard-1-4-2009-vs-kombi-furgao-1-4-2008)
- Web Audio API — `OscillatorNode`, `BiquadFilterNode` (MDN), usados para sintetizar a sirene.
