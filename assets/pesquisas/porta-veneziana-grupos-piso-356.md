# 356ª rodada: Porta 25 (bandeira de veneziana), grupos de continuidade dos pisos, janela dos deltas, escada/patamar, botões das Fotos

## Porta 25 — folha lisa com bandeira de veneziana de alumínio
- **Foto** ("nova porta", corredor do IF, porta do banheiro):
  - folha azul lisa, de abrir;
  - marco de alumínio;
  - na parte de cima, um painel de aletas horizontais de alumínio, entre 9 e 10.
- **O que é:** bandeira com veneziana fixa (ventilação permanente). As aletas inclinadas deixam o ar passar e barram a visão e a chuva.
  - É comum em banheiros e depósitos, que precisam de renovação de ar com a porta fechada.
  - Esquadrias de alumínio de linha comercial usam aletas de 1 a 2,5 mm, inclinadas entre 30° e 60°, presas em montantes laterais.
- **No app:**
  - medidas: 86,3 cm de vão × 273 cm (a mesma altura da Porta 7); folha de 210 cm; o resto até o topo é a veneziana;
  - 10 aletas a 45°, alternando dois tons de alumínio (dá o "listrado" da foto);
  - folha lisa na Cor da porta, com maçaneta de alavanca dos dois lados, roseta, entrada da chave e 3 dobradiças;
  - painel: altura da folha, número de aletas (4–20) e inclinação (20–70°);
  - no 2D, o desenho vem do 3D (como as Portas 5, 23, 24).

## Grupos de continuidade do desenho dos pisos
- **Pedido:** "não deve ser todos os pisos do mapa. Deve ser possível definir o que será vizinho, definindo um grupo de atuação, uma lista. Não dependendo assim de ter mesmo ângulo nem aplicar a todos os pisos do mapa."
- **Como funciona:** campo "🔗 Grupo de continuidade" (nome livre, com a lista dos grupos já usados).
  - O 1º piso do grupo, na ordem do mapa, é a referência.
  - Cada piso do grupo leva o desenho no sistema dela: `padrão = R(θ)·l + o`, com θ = giro do piso − giro da referência e `o = R(−a0)·(C − O)`, onde l são as coordenadas locais do piso em metros.
  - Tudo vira uma matriz de UV, calculada uma vez ao montar (`Texture.matrix`), sem custo por quadro.
- **Sem grupo,** "Continuar o desenho" continua como antes: todos os pisos com a opção e o mesmo giro.
- **Conferido no teste:** dois pisos do grupo, a 0° e a 90°, dão exatamente a mesma coordenada de textura no mesmo ponto do mapa.
- **Granilite:** o grupo alinha as juntas pela referência (para pisos com o mesmo giro; o desenho das placas não gira).

## Janela "Deslocar seleção"
- **Posição guardada:** fica no navegador ao soltar o arraste. Ao abrir, volta para dentro da tela se ficou fora (tela menor, celular).
- **Setas:**
  - com o foco num campo da janela, as setas movem a seleção (não mexem no número);
  - antes, o campo em foco nunca era atualizado; agora só fica de fora enquanto está sendo digitado (1,5 s);
  - a janela se atualiza logo depois de cada seta.

## Escada e patamar
- **"Degraus até o patamar":** vai de 1 até o número de degraus. O patamar pode ficar no nível de qualquer degrau, inclusive o último.
- **Patamar:**
  - todas as texturas do Piso (o mesmo material, numa placa em cima, em metros);
  - "Como a Escada": a cor lisa padrão dela, ou a Cor do patamar.

## Botões das Fotos
- **"Ir tirando o texto aos poucos"** (padrão): mede a linha com o texto. Enquanto não cabe, esconde o texto do botão de texto mais comprido, um por vez.
- **Outras opções:** "Só o ícone em todos de uma vez" e "Rolar para o lado". Ficam em Configurações 2D.

## Fontes
- ABNT NBR 10821 (esquadrias externas para edificações) — ventilação e estanqueidade.
- three.js — Texture.matrix / matrixAutoUpdate: https://threejs.org/docs/#api/en/textures/Texture
