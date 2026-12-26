# 282. Quasímodo, Le Bossu e o sino: corpo com ossos, passo, peso e física do sino

[377ª rodada, lote 8]

## O que se pediu e o que estava errado
| Queixa | Causa encontrada |
|---|---|
| Corpo duro, sem respirar nem piscar | O personagem era um punhado de sólidos soltos girados por seno. Não havia ossos nem pele. |
| Punhos e mãos | A mão era uma bola com cilindros, sem punho. |
| Parte de baixo da roupa vermelha (atrás) invisível | A saia era uma folha com uma face só. Vista por dentro ou por trás, sumia. |
| Balões longe do corcunda e borrados | O balão era uma textura no 3D: herdava a resolução baixa do quadro e ficava a uma altura fixa do objeto, não da cabeça. |
| História sem contraste | A janela usava uma cor de fundo que não existe no app (`--surface`), caía no branco e o texto do tema escuro também é claro. |
| "Vir junto" não funcionava | Ele andava em linha reta, parava 1,5 s em cada parede, desistia além de 40 m e só saía do lugar se o jogador estivesse a mais de 2,2 m. |

## Corpo
- A pele é uma malha única, esculpida por campos de distância (cones e elipsoides que se fundem) e presa a 57 ossos, com pesos por vértice. Cotovelo, joelho, punho e cada dedo dobram sem abrir fenda.
- As roupas têm espessura: a saia tem lado de fora e forro.
- A malha é calculada uma vez por personagem (cerca de meio segundo) e reaproveitada por todos os outros iguais.
- Respiração: tórax e ombros, mais funda e mais rápida depois de correr ou tocar o sino.
- Piscar: pálpebras de verdade, a intervalos irregulares, às vezes duas seguidas.

## Passo
- O pé de apoio fica parado no chão enquanto o corpo passa por cima dele (cinemática inversa do quadril ao tornozelo). É isso que impede o "patinar".
- Andar e correr são a mesma máquina com apoio diferente: andando, sempre há um pé no chão; correndo, há um instante sem nenhum.
- Acelera e freia com limite, então não existe salto de velocidade.
- **Histerese do "vir junto"**: começa a andar acima de 2,3 m e para abaixo de 1,62 m; começa a correr acima de 4,6 m e só volta a andar abaixo de 2,9 m, com permanência mínima de 0,9 s em cada marcha. No teste em que a distância oscilava em volta do limite, houve zero trocas.
- Ele segue o rastro por onde o jogador passou, por isso acha a porta em vez de bater na parede.

## Sino
O sino e o badalo são dois pêndulos, o segundo pendurado no primeiro.

- Equação do sino: `Ib·θ'' + M·g·a·sen θ = momento da corda`. O comprimento equivalente é `Lb = Ib/(M·a)` e o período pequeno é `2π·√(Lb/g)`. No sino de laboratório medido pelo Smith College, `Lb` = 0,376 m (1,23 s) e o badalo `Lc` = 0,224 m (0,95 s).
- O movimento depende das proporções (Lb/Lc e posição do eixo do badalo), e não do peso. O peso muda **quanto trabalho** é preciso para chegar àquele balanço, isto é, quantas puxadas.
- O choque do badalo é quase sem ricochete (restituição de 0,05 a 0,2).
- **Achado da simulação:** com o badalo curto, ele batia só de um lado do sino. Com 0,62 m, no sino do modelo, bate dos dois.
- O tocador entra na conta: 70 kg presos à corda por mola e amortecedor. Só puxa, nunca empurra. Quando a corda sobe com mais força que o peso dele, ele sai do chão.

| Peso do sino | Tempo até soar | Quanto a corda levanta o corcunda |
|---|---|---|
| 80 kg | 2,1 s | quase nada |
| 220 kg (padrão) | 5,7 s | 14 cm |
| 350 kg | 9,6 s | 21 cm |

Sequência: olha para a corda, pega, embala, toca o número de badaladas escolhido, freia segurando a corda na subida, larga. O sino continua balançando sozinho até parar.

## Como o peso aparece na animação
- Pouco esforço com muito movimento parece leve. Objeto pesado demora a mudar de direção.
- Mais antecipação, base de pés mais larga, tronco inclinado, espaçamento desigual entre as poses.
- Cabeça, tronco e braços não chegam juntos.

## Fontes
- Smith College, *The Dynamics of a Ringing Church Bell*: https://www.smith.edu/sites/default/files/media/Documents/ATS%20Campus/dynamics.pdf
- AnimSchool, sobre peso na animação: https://blog.animschool.edu/?p=1031
- Animation Mentor, sobre levantar e empurrar pesos: https://www.animationmentor.com/?p=89314
- Descrição do personagem: Victor Hugo, *Notre-Dame de Paris* (ver a nota 269).

## Limites
- O tocador é uma massa só na conta do sino: o tronco dele não troca momento com os braços.
- Os tempos da tabela são da simulação do app, não de um sino medido.
