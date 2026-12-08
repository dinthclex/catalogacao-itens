# 196 · [359ª, lote F] Ghost da porta/janela no Modo Edição, escavar (torrões, tampa da areia) e o que fica abaixo do chão

## Ghost de verdade — `js/ghost-abertura-3d-359.js`
- Mirando uma parede com a ferramenta Porta ou Janela do rodapé, a peça que o clique vai inserir é montada pelo construtor do motor, com os
  mesmos dados do clique (parede, posição, giro, camada). O ghost fica translúcido, sem clique, e aparece por cima da parede (a peça fica
  entre as faces dela, sem o vão aberto). Ele segue a altura da parede: andar, base da parede, peitoril e espessura.
- Custo: a peça só é montada de novo quando muda a parede, o tipo, o giro ou as medidas. Andando ao longo da mesma parede, o grupo só é
  deslocado. O que a montagem registra no motor (clique, animação das folhas) é desfeito na hora.
- Achado no caminho: com as **paredes assadas**, a malha de clique delas fica invisível e a mira passava direto (o Porta/Janela não achava a
  parede). Agora a mira também testa as paredes pela geometria (faces de cada lado, da base ao topo).

## Escavar — `js/subsolo-359.js`
- **Animação**: cada célula escavada (ou bloco retirado) solta ~16 torrões na cor do material, mais a poeira:
  - terra → argila → rocha conforme a profundidade;
  - areia, pedra, madeira, alumínio, tijolo e grama;
  - minério com brilho.
  Os torrões são uma InstancedMesh só por motor. A trajetória é calculada pelo relógio, então eles somem na hora certa mesmo com quadros espaçados.
- **A face de cima da areia que ficava**:
  - O que acontece: ao aterrar a 1ª célula abaixo do chão, o app põe uma tampa temporária com a textura do material ("Tempo da textura do
    bloco no chão", 60 s).
  - O defeito: escavando de novo, a célula voltava a ser buraco, mas a tampa ficava. O índice dos blocos ignora as tampas temporárias,
    então nada a retirava, e ela ficava flutuando até expirar.
  - A correção: escavar uma célula agora retira também a tampa dela.

## Abaixo do chão
- **Colisão/chão**:
  - O defeito: a altura do chão começava em 0 e só subia, então o topo de um piso a −16,5 cm nunca ganhava do 0. Dentro do buraco, valia o
    fundo da célula (−1 m).
  - A correção: dentro de uma escavação, os topos abaixo de zero contam. O mais alto até um degrau acima dos pés vira o chão.
- **Renderização**:
  - O defeito: com escavações, o chão vira uma tampa com furos e um oclusor esconde o que está abaixo dele fora dos buracos. Mas o que
    estava enterrado continuava sendo desenhado (e descartado pela profundidade): custo sem nada na tela.
  - A correção: a cada 1 s, o bloco da cena de um objeto todo abaixo do chão que não encosta em nenhuma célula escavada entra no conjunto
    "escondido à força" do motor. O corte por distância respeita esse conjunto.
  - O objeto volta assim que uma escavação chegar nele ou a câmera descer abaixo do chão. Blocos compartilhados com objetos visíveis (ou
    instanciados) ficam como estão.

## Limitações
- O ghost aparece por cima de tudo enquanto se mira a parede (é um ghost, sem teste de profundidade).
- Os assados (Assador) não saem do desenho individualmente: ficam na malha fundida do grupo.
- A busca do chão abaixo de zero vale dentro das colunas escavadas a partir do chão; num túnel fechado (sem coluna aberta), continua o fundo
  da célula.

## Fontes
- Minecraft Wiki, partículas ao quebrar blocos: https://minecraft.wiki/w/Particles
