# Pesquisa 272 — ajustes de mesas, lado das mesas em L, vitrine, cúpula e documentação do app

**Rodada:** 272ª (21/10/2026)

**Pedido:** lista de correções sobre as mesas 4, 5, 12, 14, 23 e 27 a 31, a escolha do lado nas mesas em L, as prateleiras da vitrine do museu, o arco da saia da cúpula de fechamento e a caixa de texto da apresentação da documentação.

## 1. Vitrine de exposição

- **Pedido:** "as placas para colocar objetos ficam encaixadas nos vãos entre uma madeira branca e outra no fundo da vitrine".
- **Como funciona no mercado:** o painel canaletado (*slatwall*) tem ripas com frestas. Prateleiras e suportes têm uma aba dobrada que entra na fresta e engata atrás da ripa, sem mãos-francesas aparafusadas.
- **No app:**
  - Saíram as mãos-francesas de alumínio.
  - Cada prateleira de vidro fica na altura de uma fresta de 1 cm entre as ripas brancas de 14 cm. A borda de trás entra na fresta até o fundo escuro, e o gancho fica escondido atrás da ripa de baixo.
  - O número de prateleiras (painel, 0 a 5) continua valendo. Cada uma vai para a fresta mais próxima da altura antiga, sem repetir fresta.

## 2. Cúpula de fechamento (forma "cilindros")

- **Pedido:** ao diminuir o arco da saia, as pernas devem acompanhar.
- **Problema:** com menos de 180°, a saia descia só no arco, mas as "pernas" (tampas das pontas da saia, a aba de contorno que desce e as sapatas) continuavam nas quinas da frente.
- **No app:** as tampas verticais, a aba que desce e as sapatas vão para as duas pontas da saia (a primeira e a última coluna dentro do arco). Nas quinas a aba não desce mais.

## 3. Documentação do app (apresentação)

- **Pedido:** a caixa com as instruções de cada botão não deve ficar em cima dos botões. Exemplo: o rodapé da grade do mapa 2D.
- **No app:** a cada passo, a caixa da narração mede o retângulo do botão destacado e procura uma posição livre, nesta ordem:
  1. embaixo (padrão);
  2. em cima;
  3. à direita;
  4. à esquerda.

  Sem nenhuma posição livre, ela fica no lado com mais espaço, com a narração encolhida (rolagem).
- **Teste:** com um botão de 600 × 40 px no rodapé, a caixa foi para o topo (16 a 146 px) e o botão ficou visível (840 a 880 px).

## 4. Mesas

| Mesa | Ajuste |
|---|---|
| 4 | A tábua branca segue a inclinação das pernas, no vão de 1,5 cm entre as duas barras de cada perna (as pontas entram no vão). A borda de cima encosta no metal frente–trás rente ao tampo. As barras passam 5 cm × tg(ângulo) para dentro do pé e do metal de cima, o que fecha a fresta triangular da emenda. |
| 5 | Haste de 5,8 × 2 cm entre a perna da frente e a de trás de cada lado (forma o "H"), com o topo a 38,5 cm do chão. |
| 12 | A tábua do meio vai de um "H" ao outro (pontas no plano das pernas) e desce até a haste lateral, apoiada no meio dela. Antes ficava solta no ar. |
| 14 | A ponta de fora do pé fica 11 cm além da perna e o trecho maior vai para dentro do "L", nos dois pés. As barras sob o tampo seguem a mesma regra: 11 cm por fora e 16,5 cm por dentro. As tábuas rente ao tampo saem da face de dentro das pernas e vão até o canto. |
| 23 | O lado direito ficou igual ao esquerdo: só as duas pernas por fora. As duas tábuas deitadas ficam por dentro, encostadas nas pernas da direita: uma perto do pé, a outra um pouco acima da borda de baixo do painel lado-lado, passando sob o recorte curvo. Há uma haste fina e achatada por dentro, encostada nas tábuas. Saíram a travessa e os pezinhos. |
| 27 | Saiu o anel do alto da perna central. Os fixadores ficam um de cada lado da barra: chapa em triângulo de pontas bem arredondadas, soldada na barra, com a ponta de cima dobrada em "L". A aba dobrada, um pouco mais comprida, deita sob o tampo, com parafuso. |
| 28 | A tábua de 37,2 cm vai de uma perna à outra, no meio da faixa de 6 cm da perna mais perto da frente (perna de 6 + 8 + 6 cm). |
| 29 | Duas caixas em "U", cada uma perto de uma ponta do mesmo lado. Seção de 6 cm (vão de 3,2 + 2 laterais de 1,4) × 3,4 cm (fundo de 1,5 + vão de 1,9), com 10,2 cm de comprimento. |
| 30 e 31 | A saia (tábua rente ao tampo) encosta no tampo e nas faces de trás das duas pernas, de uma perna à outra. |

**Mesa 28 — medidas conferidas:**

- perna de 20 cm = 6 + 8 + 6 cm;
- tábua no meio da faixa da frente: 3 cm atrás da face da frente da perna.

## 5. Lado das mesas em L

- **Mesas atendidas:** as que têm pontas diferentes.
  - **Mesa 10:** bloco comprido de um lado, quadrado do outro.
  - **Mesa 19:** ponta reta de 60 cm e ponta em meia-circunferência.
  - As Mesas 14 e 32 têm as duas pontas iguais: trocar o lado é o mesmo que girar.
- **Painel:** seção "↔️ Lado do L", com a opção "como na foto" ou espelhado. Fica gravado em `obj.ladoL = 'espelhado'`.
- **Técnica** (`ObjetosDetalhados.js`, `espelharX`):
  - O espelho é feito na geometria, sem escala negativa no grupo: x → −x e a ordem dos vértices de cada triângulo é trocada, para as faces continuarem viradas para fora.
  - As transformações dos filhos viram S·M·S (S = diag(−1, 1, 1)): o x da posição e os giros em y e z trocam de sinal.
  - Nas partes móveis, o curso em x e o ângulo da porta também trocam.
  - O vão da pegada (`vazio`), usado no empilhamento e no clique, é espelhado junto.

## Fontes

- [Slatwall — Wikipedia](https://en.wikipedia.org/wiki/Slatwall)
- [three.js — Object3D.scale e determinante negativo (WebGLRenderer, frontFaceCW)](https://threejs.org/docs/#api/en/core/Object3D.scale)
