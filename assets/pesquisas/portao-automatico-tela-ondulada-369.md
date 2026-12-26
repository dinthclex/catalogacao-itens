# 254. Portão automático, tela ondulada e cotas no 3D (369ª, lote 7)

## Tipos de portão automático
- **Deslizante (de correr)**: a folha corre sobre um trilho em V (cantoneira) apoiada em roldanas de canal; uma cremalheira (nylon ou aço, módulo 4, passo ≈ 12,6 mm) presa embaixo da folha engrena no pinhão do motor, que fica no chão numa base chumbada. No alto, roletes-guia numa coluna seguram a folha; batentes/fins de curso (mecânicos ou magnéticos) param o motor.
- **Basculante**: a folha sobe girando em braços laterais (pivô a cerca de 2/3 da altura) e fica quase horizontal sob o teto; o motor costuma ser de **fuso** (rosca sem-fim num trilho) preso no teto, puxando um carrinho ligado ao alto da folha. Há também o **articulado** (com contrapeso/molas).
- **Pivotante (de abrir)**: folha de giro com motor de braço articulado (ou pistão) preso na coluna.
- **Redutor**: motor elétrico → sem-fim → coroa (reduz a rotação e trava o portão parado); a central de comando (placa com receptor 433 MHz) fica junto do motor; controle remoto de 2 a 4 botões.
- Fontes: [Garen — tipos de portão](https://garen.com.br/blog/tipos-de-portao), [Garen — portão de correr](https://garen.com.br/blog/portao-de-correr), [Olhar Digital — como funciona o portão automático](https://olhardigital.com.br/curiosidades/?p=7318).
- No app, os dentes, a coroa e o sem-fim são textura com recorte (alphaTest): o motor fica com poucas faces.

## Tela ondulada vista de lado (portão e grade de tubos)
- O desaparecimento em ângulo rasante vinha dos mipmaps automáticos: a média de fio fino + furo deixava o alfa abaixo do limite do recorte. A correção desenha cada nível do mipmap no próprio tamanho, com o fio de pelo menos ~1,6 px, e usa a anisotropia máxima da placa de vídeo.
- Grade de tubos: pela foto, os tubos verticais vão até o chão; as curvas do corrimão ficam só em cima e o tubo de baixo encosta nos verticais.
- Portão: as chapas de ligação de cima e de baixo ficam a 1/4 da largura de cada ponta (mais para o centro).

## Cotas no 3D
- Com "Mostrar largura e profundidade na grade" ligado, o objeto com a janela de Propriedades aberta mostra no 3D a pegada tracejada, as cotas com setas e os textos, por cima de tudo.
