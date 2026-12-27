# Menos trabalho por quadro: chamadas, pontos pintados duas vezes, índices, reflexos e o que ficava da visita anterior (379ª)

Notas da 379ª rodada, lote 5 (v1334). As medidas são do navegador de teste (sem placa de vídeo, 2 núcleos, 8 GB, vista de 500 × 300 numa janela de 1366 × 700): servem para comparar uma com a outra, não para prever o número do seu computador.

## 1. O resultado

Quadros por segundo no laço do próprio app, câmera parada e girando, na média de vários lugares de cada mapa:

| Mapa | v1333, parada / girando | v1334, parada / girando | Chamadas de desenho |
|---|---|---|---|
| Mapa de trabalho grande, 7 lugares | 28,2 / 25,5 | 38,5 / 34,0 | 134 → 13 |
| Mapa de trabalho médio, 5 lugares | 42,2 / 34,4 | 49,5 / 41,0 | 33 → 27 |
| Cidade de exemplo, 4 lugares | 19,6 / 19,3 | 35,2 / 29,1 | 200 → 80 |
| Cidade com metrô, 3 lugares | 5,5 / 4,5 | 14,0 / 13,2 | 1.296 → 88 |
| Arranha-céu de peças, 16 lugares | 20,4 / 17,5 | 30,8 / 25,7 | 72 → 20 |
| Projeto do catálogo, 8 abas, 5 lugares em cada | 32,0 / 29,6 | 43,9 / 40,8 | 40 → 29 |

Na entrada da cidade com metrô: de 8,4 para 20,9 quadros por segundo com a câmera parada e de 5,1 para 17,9 girando, e de 3,5 GB para 2,2 GB de memória. A v1333 passava minutos refazendo partes da malha sem terminar; agora ela assenta em 40 segundos.

## 2. Onde ia o tempo

O registro do navegador (trace) separa três partes: a conta em JavaScript, o desenho e a composição da página, que junta a vista com os painéis por cima. Sem placa de vídeo, as três saem do processador.

- **Composição.** Quatro camadas vazias do tamanho da tela (o contorno da mira sem alvo, o ofuscamento do farol com opacidade zero, a cópia da vista por baixo do desenho direto e o painel lateral fechado) custavam de 5 a 6 ms por quadro. Uma camada vazia só não custa quando sai da página (`display: none` ou `visibility: hidden`).
- **Fundo.** O céu era pintado primeiro, na tela inteira, e o chão em seguida, na metade de baixo: de 5 a 7 ms, também dentro de uma sala fechada.
- **Chamadas.** Cada célula de 12 m é uma malha por material, e cada malha é uma chamada: 134 por quadro, em média, no mapa grande.
- **Procura.** Sistemas que cuidam de um tipo de objeto (semáforo, robô, câmera, campainha) percorriam a lista inteira do mapa a cada quadro: 14.500 objetos vistos por quadro no mapa grande, 37 mil na cidade com metrô.

## 3. O que mudou

1. **Células do mesmo material num desenho só** (`js/celulas-juntas-379.js`). Os vértices das células ficam num vetor da placa por material, e uma chamada só (`WEBGL_multi_draw`) desenha as faixas visíveis de todas, em ordem de distância. As que uma lâmpada alcança vão numa segunda chamada, com a conta de luz.
2. **Céu e chão por último** (`js/fundo-379.js`). A cena é desenhada primeiro, e o fundo só preenche o que ficou vazio. Subsolo, metrô e rampa de garagem têm um recorte invisível no chão; ali o chão é pintado por uma chapa com os mesmos triângulos do recorte.
3. **O que se mexe numa malha só.** Robôs, bichos, vidros, portas e objetos compridos entram numa malha em que cada peça tem a própria matriz, guardada numa textura. Vale também nos mapas sem células: o das bibliotecas foi de 142 para 7 chamadas e de 14 para 30 quadros por segundo.
4. **Um índice por tipo** (`js/desempenho-setores.js`). `Desempenho.doTipo` e `Desempenho.daClasse` devolvem a lista pronta, refeita só quando o mapa muda. As listas de peças da cena leem um diário do que entrou e saiu, em vez de percorrer a cena.
5. **Cidade com metrô.** Medida a causa de cada parte: 189 prédios com 8 cabines de elevador montadas (38 mil dos 53 mil nós), carros na garagem de cada um (1.100 das 1.400 chamadas), o metrô inteiro desenhado debaixo do chão e as matrizes de todos os prédios refeitas a cada quadro. Cabine, carro e trecho enterrado só existem quando podem ser vistos, e os visitantes são cópias de 8 modelos.
6. **Etiquetas de medida e rótulos** só escrevem na página o que mudou.

## 4. O reflexo

O espelho e a fachada de vidro desenhavam a cena outra vez no meio do desenho da vista. Três coisas estavam erradas:

- As células que a câmera não vê já tinham saído do desenho. O espelho do banheiro refletia o cômodo sem a parede de trás e sem o armário, e a fachada refletia prédios vazados.
- A imagem do reflexo tinha a abertura da tela inteira. A fachada de um prédio a 70 m, que ocupa um sexto da tela, custava de 60 a 80 ms por quadro, metade do tempo, e saía borrada.
- Duas passadas encaixadas fazem o three.js religar as luzes em cada material. As células liam as lâmpadas da outra passada, e a calçada debaixo do poste saía mais escura.

Agora a passada vem antes da vista, com a sua própria escolha de células, e a projeção é recortada no retângulo que o espelho ocupa. Ela custa de 18 a 30 ms, e o ritmo é medido: com placa de vídeo, a cada quadro; quando pesa, até 30% do tempo com a câmera andando e 12% com ela parada. Configurações 3D › Espelhos, metais e vidros › "Atualização do reflexo" permite manter a cada quadro.

Câmera de segurança, robô e drone também ganharam corte pelo campo de visão de cada um: a imagem de uma câmera do arranha-céu foi de 26 a 47 ms para 11 a 21 ms.

## 5. O que só apareceu comparando imagens

Cada mudança de desenho foi conferida com a mesma vista nos dois jeitos, ponto a ponto, no mesmo instante:

- **Chão em listras azuis** na cidade com metrô. O recorte do metrô tem dois triângulos de 12 km, e a chapa do chão tinha sido cortada em 900 m: a mesma altura dava profundidades diferentes na conta da placa. Os dois passaram a ter os mesmos triângulos.
- **Luz do poste fraca**, a causa do item anterior sobre o reflexo. Só aparecia com um prédio de vidro por perto.
- **Mancha cinza no espelho.** O vidro de reserva fica 8 mm atrás do reflexo. O afastamento dos decalques usava o ângulo até o olho; na beirada da tela, isso puxava o vidro 7 mm para a frente. A conta passou a ser a da placa: a variação da profundidade de um ponto da tela para o vizinho, que é zero numa parede de frente para a câmera.
- **Níveis sem simplificar, sem aviso nenhum.** A simplificação roda num trabalhador (Worker) montado com o texto das funções. Três funções novas ficaram fora da lista dele; ele falhava, o app seguia com a malha completa, e a conta de um mapa de exemplo subiu de 53 mil para 205 mil triângulos. A falha agora fica anotada em `CelulaUnica378.est.erroSimpl`, que os testes conferem.
- **Luz do semáforo** apagada e acesa ao mesmo tempo: o corte por distância reescreve a visibilidade de cada peça. A luz acesa e a apagada ficaram em grupos separados.

## 6. Prédios de peças na célula única

O arranha-céu e a torre do catálogo são montados peça por peça, e tinham uma fusão própria, por andar (`js/building-baking.js`). Com a célula única ligada ela continuava funcionando: material completo do three.js, sem níveis de detalhe e sem saber o que está atrás de parede. No saguão do arranha-céu eram 185 chamadas e 179 mil triângulos na v1333.

As peças do prédio agora vão para as células. A chave da célula leva o prédio, o andar (a estrutura vista de fora, de quatro em quatro andares) e a classe que decide o corte por andar, para a célula aparecer ou sumir inteira. Cabine, câmera, máquina, catraca e robô ficam fora, como já ficavam. No mesmo saguão: 25 chamadas e 8 mil triângulos. As imagens dos 16 lugares foram comparadas com as de antes e, onde havia diferença, com as da cena sem fusão nenhuma.

Achados no caminho:

- **A garagem que montava e desmontava.** Três segundos depois de um monitor de segurança sair da vista, o andar da câmera dele era desmontado: 17 a 25 carros, 55 ms cada um. Virando a cabeça perto do monitor, 150 ms por quadro. O que foi montado para a câmera agora fica 45 s, e entra com folga entre as peças pesadas.
- **A peça que saía da mão e ficava no lugar.** A vigia das células confere 700 peças por quadro; num andar com 2.700, a peça arrastada aparecia nos dois lugares por 0,4 a 1,2 s. Quem move agora avisa.
- **A luminária apagada que continuava iluminando.** A placa acesa e a lâmpada ficavam no teto.
- **"Somente cores" ficou para trás.** Era a opção mais rápida sem placa de vídeo, usada pelo projeto do catálogo e pelo perfil Compatibilidade. No mapa de trabalho grande, em cinco lugares: 20 quadros por segundo com ela, 34 com a célula única. O projeto e o perfil passaram para a célula.

## 7. A segunda visita

Todos os testes de desempenho abriam uma página nova. Dois defeitos moravam justamente na segunda entrada no Ver em 3D:

- **Células sem dono.** Cada entrada cria um motor novo, mas o desenhista (o contexto WebGL) é um só para o app. O estado das células perguntava só "é o mesmo desenhista?" e continuava com o motor fechado: sem escolha de nível, sem oclusão, sem vigia, com a neblina do primeiro mapa aberto. No mapa grande, 17 mil triângulos na primeira entrada e 107 mil na segunda. Vinha da v1330.
- **A cena que ficava.** Um retrato da memória (heap snapshot) mostrou 15 mil objetos do three.js por visita ainda vivos. O caminho mais curto até eles passava por um conjunto com todos os motores (o cinema), pelos embrulhos do `render` refeitos a cada motor, pela lista do último quadro que o three.js guarda por cena, por um diário de entradas e saídas, pelos recortes do chão e pelos limpadores de para-brisa de todos os carros que já existiram. Ao fechar, o motor avisa (`od:motor-fechado`), quem tem lista própria a esvazia, e as malhas largam os vetores.

| Mapa de trabalho grande, memória com o 3D fechado | 1ª visita | 2ª | 3ª | 4ª |
|---|---|---|---|---|
| v1333 | 321 MB | 451 MB | 606 MB | |
| v1334 | 162 MB | 167 MB | 174 MB | 179 MB |

Os testes agora abrem, fecham e abrem de novo, e comparam as imagens da primeira e da segunda visita ponto a ponto.

## 8. O que não deu certo

- Tela do 3D transparente, para o navegador pintar o céu: sem ganho.
- Enviar os comandos à placa em partes, para adiantar o desenho: sem ganho.
- Juntar as chapas do chão numa malha por prédio: 150 chamadas no lugar das 150 que saíram. Ficou uma malha por tipo de recorte.
- Parar de refazer as matrizes dos prédios sem olhar quem estava congelado: carros da garagem apareceram na origem do mapa. Agora são refeitas só quando algo mudou.
