# Cinematógrafo: projeção em superfícies, movimento da fita e dez filmes novos (375ª rodada)

Pedido: a imagem não aparecia no mapa enviado ("mapa - cinematógrafo não funciona.json"); a fita deveria correr nas duas bobinas, passar pelas
engrenagens, ter a imagem de cada quadro e animação de troca; mais filmes; rolos do Editor de vídeo; janela de Propriedades completa.
Complementa a nota 128 (medidas do Cinématographe) e a 254ª (perfurações).

## O que foi medido no mapa enviado
- A parede tinha sido **assada** (junção automática de malhas). A malha original fica invisível, e a busca da superfície descartava malhas
  invisíveis: "não há superfície" → a imagem era escondida e só o facho aparecia. A busca agora usa a geometria original mesmo escondida.
- Sem superfície à frente a imagem era escondida de propósito. Agora há projeção **no ar**, à distância escolhida.
- O Modo leve trocava o aparelho por uma caixa, e "sem texturas" apagava a fita e a tela.
- A bobina girava a 1,4 rad/s fixos. A 16 quadros/s × 19 mm = 0,304 m/s, com raio de 3,2 cm, o certo é **≈ 9,5 rad/s** (v ÷ r), e muda
  conforme o rolo esvazia.

## Mecanismo
| Peça | Lumière (1895) | Projetor de 35 mm |
|---|---|---|
| Avanço | garra de dois dentes movida por excêntrico | cruz de malta de 4 ranhuras: 90° por quadro |
| Perfuração | 1 redonda de cada lado por quadro | 4 retangulares por quadro |
| Obturador | disco com abertura regulável, 1 volta por quadro | 2 pás (duas piscadas por quadro) |
| Passo | 19 mm | 19 mm |
| Velocidade | 16 quadros/s, manivela a 2 voltas/s | 24 quadros/s |

O filme fica parado na janela enquanto a luz passa e só anda com o obturador fechado.

## Projeção numa superfície qualquer
A lente emite uma grade de 16 × 12 raios. Cada raio para na primeira superfície; a imagem é uma malha com esses pontos e as coordenadas de
textura do projetor. Resulta sozinho: trapézio (parede inclinada), dobra (canto), recorte (objeto na frente). Superfície quase rasante
(cosseno ≤ 0,17) não recebe a imagem. A malha só é refeita se algo se mover (1 a 18 ms no navegador de teste).

## Os filmes (todos desenhados por código, sem trechos das obras)
| Filme do app | Referência | Dados |
|---|---|---|
| O almoço do bebê | *Repas de bébé*, Lumière, 1895 | ~17 m; o público notou as folhas mexendo ao fundo |
| O barco sai do porto | *Barque sortant du port*, Lumière, 1895 | homens remando contra a onda |
| O muro cai (e se levanta) | *Démolition d'un mur*, Lumière, 1896 | exibido também de trás para a frente |
| Dança serpentina | filmes de dança serpentina dos anos 1890 | coloridos à mão, quadro a quadro |
| Viagem à Lua | *Le Voyage dans la Lune*, Méliès, 1902 | 16 quadros/s; cópia colorida à mão achada em 1993 e restaurada em 2011 |
| Fantasia de um traço só | *Fantasmagorie*, Émile Cohl, 1908 | ~700 desenhos, cada um fotografado duas vezes |
| O cavalo a galope | série de Muybridge, 1878 | 12 poses |
| A cidade, da manhã à noite | "sinfonias da cidade" dos anos 1920 | 24 quadros/s |
| O gato e a bola | desenho animado clássico | antecipação, esticar/achatar, arcos |
| Filme de teste | carta de ajuste | círculo, grade e contagem |

Custo medido: 0,05 a 0,37 ms por quadro desenhado.

## Rolos do Editor de vídeo
Um rolo guarda os quadros como JPEG dentro do mapa. As opções mudam o tamanho: 192 × 144, 16 quadros/s, 12 s ≈ 800 KB. Resolução, quadros por
segundo e duração multiplicam esse número; por isso a janela mostra a estimativa antes de fazer o rolo.

## Fontes lidas
- Google Arts & Culture / La Cinémathèque française, "The Lumière Cinématographe" (excêntrico, garras, obturador, 35 mm, filmes de até 20 m).
- Wikipedia: "Movement mechanism", "Geneva drive", "Feeding the Baby", "Fantasmagorie (1908 film)", "A Trip to the Moon".

As datas de *Barque sortant du port*, *Démolition d'un mur*, das danças serpentinas e da série de Muybridge vêm de conhecimento geral, não de página lida nesta rodada.
