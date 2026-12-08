# 193. Parede: topo inclinado, aberturas, tijolo de 6 furos, cobogós, face A/B no 3D e materiais das outras faces — [359ª, lote C]

Pedidos (verbatim, trechos): "parede de cobogó (com os vários tipos que tem) [...] em um único objeto parede" · "a superfície de cima [...]
inclinada [...] um retângulo embaixo e um triângulo retângulo em cima [...] Ou, também, apenas uma triângulo retângulo" · "Assim como no objeto
Pilar, deve ser possível colocar aberturas na parede [...] Paredes que não tem aberturas [...] são mais leve de processar." · "Esses valores
devem ser os exatos que aparecem nas propriedades" · "nova parede, com o tijolo de 6 furos [...] tanto lateralmente quanto com os furos
voltados para fora" · "'Mostrar face A e face B na grade' [...] correspondente visual intuitivo no cenário 3D" · "mais opções como a
'concreto lavado'".

## Cobogó (o que já havia e o que entrou)
A parede de cobogó num único objeto já existia (253ª): Material › "Cobogó (blocos vazados)" — a caixa da parede fica invisível e cada trecho
vira UMA InstancedMesh (1 chamada de desenho para todos os blocos) + uma malha das juntas. Entraram desenhos comuns no mercado (concreto e
cerâmica): veneziana (rasgos horizontais), colmeia (sextavado), cruz, ampulheta/"X" (4 triângulos) e folhas/flor (4 pétalas).

## Tijolo de 6 furos
Tijolo cerâmico de vedação de 6 furos: 9 × 14 × 19 cm (o mais comum; NBR 15270). Deitado: aparece a face de 19 × 9 e a parede tem 14 cm. Com
os furos para fora (como na foto, logo abaixo do beiral): aparece a face de 14 × 9 com os 6 furos (2 × 3) atravessando a parede de 19 cm —
ventilação permanente (casas de bomba, abrigos). Usa a mesma máquina do cobogó (instâncias + juntas), cor de barro e argamassa clara.

## Topo inclinado
w.alturaFim359 = altura na ponta 2 (a "Altura" é a da ponta 1). Depois de montada a parede, os vértices do topo (y = Altura) de cada trecho —
inclusive os trechos acima de portas e janelas — vão para a reta entre as duas alturas (nunca abaixo do pé do trecho). Paredes sem a opção não
passam por esse código. Limitação: a caixa de clique/colisão continua a da Altura da ponta 1.

## Aberturas
w.aberturas359 = [{ t, y, l, h }] (centro ao longo da parede a partir da ponta 1, base, largura, altura). Entram no mesmo caminho dos vãos de
portas/janelas (VaosSobrepostos341.extras): a parede é dividida em trechos só onde há abertura. Para andar, contam como "porta fechada"
(sólida); para o clique, o raio passa pelo buraco. Retangulares (furo redondo de eletroduto: uma abertura quadrada do diâmetro).

## Dimensões exatas
A janelinha da parede no Modo Edição arredondava a 1 cm; agora usa Utils.fmtExato, o mesmo dos campos Comprimento e Altura.

## Face A/B no 3D
⚙️3D › "🅰️🅱️ Face A e face B das paredes" (MapConfig.facesAB3D359): faixa colorida no pé de cada face e a letra no meio (A azul-ciano,
B laranja — as cores e a regra do 2D: A à esquerda de quem vai da ponta 1 à 2). Só nas paredes até 25 m da câmera, refeito a cada 1 s.

## Materiais das outras faces / face B
Concreto lavado (agregado aparente: seixos de 3–10 mm), reboco rústico/chapisco, cimento queimado (concreto liso polido), granito polido,
mármore claro, madeira (lambri), pastilha 2,5 × 2,5 cm e pedra ferro (mineira) — texturas desenhadas em canvas (sem arquivos de imagem).
