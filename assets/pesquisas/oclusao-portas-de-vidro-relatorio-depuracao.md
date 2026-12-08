# Oclusão por paredes e portas de vidro; relatório de depuração; chuva 3D; mascotes nas superfícies

**345ª rodada — 14/11/2026.** Nota 159.

## Pedido (verbatim)

"Sobre a 'Porta.034', printscreen ('parede some.png') com o pitch e yaw à direita na segunda linha de informação. Indo para frente desse
apontamento de câmera, em algum momento a parede após a porta aparece. Nesse ângulo de câmera, fica até piscando a parede após a porta às
vezes." · "No 'Ver em 3D', abri o painel de depuração (botão em baixo à esquerda da tela) e não vi o botão de '📋 Copiar relatório'. Ele deve
trazer a posição da câmera, o que está escondido na mira e outras informações."

## O que foi medido

Na posição do print (x 4,1 · y 5,3 · z −18,8 · yaw −334° · pitch 3°), no mapa do usuário: a linha de visão passa pelo visor da Porta.034
(parede z = −16,45, 2º piso da aba L) e deveria encontrar a face da Parede.016 (x = −1,1) a ~11,7 m. Essa parede está "assada" (fundida numa
malha por célula de 40 m). A malha da célula −1:−1 estava com a **camada 0 do three.js desligada** (`layers.mask = 0`) — quem faz isso é a
oclusão pelas paredes (`js/oclusao-cena.js`, 293ª): uma grade 2D de 0,5 m com as paredes que tapam a visão e raios em 360° a partir do olho;
o que não toca nenhuma célula vista sai do desenho pela camada. Nessa grade, **porta fechada contava como parede**, mesmo com visor. Os raios
de visibilidade que passavam pela fresta ou pelo vão da porta mudavam a cada célula de 0,5 m que a câmera andava — daí o "pisca".

## O que as engines fazem

Nos sistemas de oclusão das engines, só malhas **opacas** servem de oclusor; vidro e outros translúcidos nunca escondem o que está atrás
(Unity: objetos marcados "Occluder Static" devem ser opacos; portas/janelas entram como portais). O corte por setores do app já seguia essa
regra desde a 336ª (`VidrosRenderizacao336.portaVeAtraves`); a oclusão da 293ª não. Agora as duas usam a mesma regra.

## Relatório de depuração

A barra de debug (botão 🐞 de baixo à esquerda) ganhou 📊 (abre o painel) e 📋 Copiar relatório. O relatório traz posição e direção da
câmera, o alvo da mira, o que está escondido na linha da mira com o motivo — fundido pelo assador, cortado por distância/setor/limite ou
**cortado pela oclusão das paredes** (camada desligada, que não aparece em `.visible`) —, números do quadro, camadas ocultas, prédios, salas e
tipos.

## Chuva de temporal em 3D (conclusão da rodada)

As engines desenham a chuva como partículas numa caixa em volta da câmera, animadas na GPU (NVIDIA "GPU Rain"; Tatarchuk, "Toy Shop",
SIGGRAPH 2006). O ponto que separa "3D de verdade" de "efeito de tela" é a gota estar presa ao MUNDO: a caixa acompanha a câmera, mas a
posição de cada gota é uma função periódica da posição no mundo e do tempo (o "mod" na caixa), então andar, subir ou descer não arrasta a
chuva. No app isso já valia no x/z (336ª); faltava a altura — a coluna começava 4 m abaixo do olho. Agora a altura absoluta da gota é
q = fase × H − t × v e o shader mostra a cópia que cai na janela em volta do olho. Os respingos passaram a ser calculados das MESMAS gotas:
a gota toca o chão g quando q ≡ g (mod H); o tempo desde o toque é (H − mod(q − g, H)) / v — o anel aparece onde e quando ela cai (o que o
"Toy Shop" fazia com partículas de impacto ligadas à gota). As cortinas (camadas presas à câmera) saem.

## Mascotes nas superfícies

Personagens de jogos ficam no chão por um teste de "chão debaixo do pé" a cada quadro (o Character Controller do Unity faz isso com o
step offset — a altura máxima de degrau que o personagem sobe sozinho; o resto é obstáculo). O mascote passou a usar o mesmo chão do
jogador (Mapping.alturaDoPiso, com limite = pé + degrau máximo), cai com gravidade e trata o que é mais alto que o degrau como obstáculo.

## Fontes

- Tatarchuk — Artist-Directable Real-Time Rain Rendering in City Environments (SIGGRAPH 2006): https://advances.realtimerendering.com/s2006/Chapter3-Artist-Directable_Real-Time_Rain_Rendering_in_City_Environments.pdf
- NVIDIA — GPU Rain (PDF): https://classes.cs.uchicago.edu/archive/2022/fall/23700-1/papers/gpu-rain.pdf
- Unity — Character Controller (Step Offset): https://docs.unity3d.com/Manual/class-CharacterController.html

- three.js — Layers (máscara de camadas; objeto só é desenhado se a camada dele e a da câmera coincidem): https://threejs.org/docs/#api/en/core/Layers
- Unity — Occlusion culling (oclusores opacos e estáticos; objetos transparentes não ocultam): https://docs.unity3d.com/Manual/OcclusionCulling.html
- Medição desta rodada: teste `p345` no recorte da aba L do mapa do usuário (antes: a malha da célula com a Parede.016 cortada pela oclusão; depois: desenhada).
