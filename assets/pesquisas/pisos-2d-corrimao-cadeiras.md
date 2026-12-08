# Pesquisa 277 — pisos de referência, desempenho do mapa 2D com zoom alto, chapa no T curvo do corrimão e cadeiras azuis

**Rodada:** 277ª (22/10/2026)

**Fotos de referência** (pastas no computador do usuário):

- `corrimão`: 2 fotos;
- `Cadeira de auditório azul`: 32 fotos;
- `cadeira giratória azul`: 5 fotos.

## 1. Placa cesteiro com faixa de concreto

**Faixa 0 = sem faixa naquele lado.**

- **Causa:** com "Placas inteiras", a sobra (o que não dá uma placa de 21 cm) era dividida meio a meio entre os dois lados do eixo, mesmo quando um deles tinha 0.
- **Correção:**
  - a sobra vai só para os lados que têm faixa: dividida se os dois têm, inteira num lado se só ele tem;
  - sem faixa nos dois lados do eixo, a última placa fica cortada na borda e não aparece concreto.

**Laterais de concreto.** Com a faixa ativa, as faces verticais do piso (a altura da placa) recebem concreto aparente:

- textura de 50 cm, repetida e compartilhada;
- no shader, pela normal do mundo: faces com |n.y| pequeno;
- sem o relevo dos filetes.

## 2. Granilite: 125 × 203 e 250 × 203 cm

- **Medidas do usuário:**
  - placa clara: 125 × 203 cm;
  - placa escura: 250 × 203 cm;
  - as medidas de 203 cm são paralelas entre as placas.
- **Largura das placas:** o novo campo "Largura das placas" vale 203 cm.
  - As colunas na largura do corredor têm 203 cm, a partir do lado de cima/esquerdo; a última é cortada se não couber.
  - "Colunas" (> 0) continua dividindo a largura igualmente.
- **Bordas por lado:** "Borda cima / baixo / esquerda / direita (cm)".
  - Campo vazio = a "Borda" geral; 0 = sem borda naquele lado.
  - As juntas da borda e a junta em volta do miolo só aparecem nos lados com borda.

## 3. Mapa 2D: travadas com zoom acima de ~1000%

### Medição

Teste headless com 1400 objetos: 600 pilares, 400 vigas, 200 pisos e 200 paredes com porta. Cada operação de desenho foi medida com `getImageData` logo depois, para contar o tempo de rasterização.

| Zoom | Antes | Depois |
|---|---|---|
| 4000 % | 64 ms por quadro; só o arco tracejado das portas levou 16,4 ms (200 portas) | ≈ 3 ms por quadro |
| 100 % | 0,5 ms no mesmo arco | — |

No teste de quadros com a câmera andando a 4000 %, o quadro mediano caiu de 29 ms para 16,4 ms.

### Causa

O arco tracejado de abertura da porta tem raio = largura × zoom: 0,8 m a 4000 % ≈ 120 000 px. O Canvas traceja o arco inteiro, inclusive fora da tela, e o custo cresce com o raio.

Além disso, todas as portas, janelas e paredes do mapa eram desenhadas a cada quadro, sem corte pela tela; só os objetos tinham corte (214ª). Com zoom alto, a espessura das paredes vira milhares de px.

### Correção (`js/mapview.js`)

- **Arcos grandes** (raio > 2500 px, `_arcoVisivel2D`): o arco é amostrado a cada ~300 px pela transformação atual do contexto, e só os trechos dentro do canvas (64 px de folga) entram no caminho.
- **Portas e janelas:** fora do retângulo visível, contando a folga do arco, não são desenhadas.
- **Paredes:** fora da tela, com 1 m de folga para as junções nas pontas visíveis, não são desenhadas. A parede selecionada continua sempre.

## 4. Corrimão "Alumínio (conexões roscadas)": chapa no T curvo

**Fotos (vista de cima e de dentro da curva):** a conexão em T curvo das quinas tem, por dentro da curva, uma chapa de ligação plana entre os dois braços.

**No app** (`chapaCurva` em `railing-models.js`):

- chapa de 4 mm, com bisel, no plano dos dois braços (o do corrimão);
- preenche o canto de dentro, do corpo até 5 cm além das bocas, encostada nos tubos;
- a borda livre é côncava (concordância);
- vale para qualquer ângulo de quina.

**Opção:** "Chapa no T curvo" no painel do guarda-corpo, `guardaCorpo.chapaCurva`. O padrão é desligado.

## 5. Cadeiras azuis (fotos novas)

Medidas e escala mantidas; o desenho foi refeito pelas fotos.

### Cadeira giratória

- **Assento:** azul sobre uma placa de compensado aparente, com a borda preta.
- **Encosto:** frente azul, aro preto e capa de tecido preto atrás, com a etiqueta; inclinado cerca de 6°.
- **Ligação do encosto:** barra de aço em L, com a sanfona preta na dobra.
- **Mecanismo:** chapa preta com 4 parafusos, botão de tensão estriado e alavanca de altura.
- **Pistão:** capa preta telescópica, em degraus.
- **Base:** de nylon, com 5 pontas inclinadas, nervura e rodízios duplos com capa.
- **Braços:** laços fechados de tubo redondo preto, presos por 2 chapas sob o assento.

### Cadeira de auditório

- **Pés:**
  - T invertido: barra no chão de tubo retangular;
  - coluna de 2 tubos lado a lado, com a emenda;
  - ponteiras de borracha arredondadas de cerca de 8,7 cm, um pouco maiores que a barra;
  - abas de fixação no chão, com rasgo, perto das pontas.
- **Braços:** laço grande de tubo, de cantos arredondados, com o lado de trás inclinado, e o apoio estofado preto que dobra na frente.
- **Assento:** com a concha preta e o fundo de feltro preto com a etiqueta; travessas retangulares e a travessa entre as colunas.
- **Encosto:** frente azul e capa preta com a etiqueta, preso nos laços dos braços.
- **Cesto sob o assento:** quadro de barra chata, de cantos arredondados, com 7 fios que descem em V nas duas pontas.
- **Prancheta:**
  - bege, com a borda preta e o recorte côncavo junto da dobradiça;
  - chapa preta com 5 parafusos, dobradiça e haste até o suporte no braço;
  - recolhida: de pé, por fora do braço;
  - aberta: sobre o braço e o colo, com a chapa por baixo;
  - E alterna entre "abrir" e "recolher";
  - lado destro ou canhoto.

## Fontes

- [Dashed stroke performance — Skia path effects (SkDashPathEffect)](https://api.skia.org/classSkDashPathEffect.html)
- [CanvasRenderingContext2D.arc() — MDN](https://developer.mozilla.org/en-US/docs/Web/API/CanvasRenderingContext2D/arc)
- [Granilite (terrazzo) — Wikipedia](https://en.wikipedia.org/wiki/Terrazzo)
