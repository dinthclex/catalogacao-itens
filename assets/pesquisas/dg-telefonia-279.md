# 279. Distribuidor geral de telefonia (DG): blocos, pares e jumpers

Base do painel de ligações do DG (`js/objetos/dg-ligacoes-377.js`, 377ª rodada).

## O que foi lido

- **Código de cores do cabo telefônico CI** (catálogo da Prysmian, "CI/CM"): 25 pares por grupo. Veia A muda a cada 5 pares (branco, encarnado, preto, amarelo, violeta); veia B se repete (azul, laranja, verde, marrom, cinza). Par 1 = branco/azul, par 6 = encarnado/azul, e assim por diante.
- **Diâmetro externo do cabo CI de 0,40 mm** (mesmo catálogo): 10 pares 7,6 mm; 20 pares 9,4 mm; 30 pares 10,9 mm; 50 pares 13,5 mm; 100 pares 17,6 mm.
- **DG** (apostila de projeto telefônico do UniCEUB): "caixa na qual são terminados e interligados os cabos da rede externa da concessionária e os cabos internos do edifício". A rede primária vai do DG às caixas de distribuição pela prumada; a secundária vai dessas caixas às tomadas.
- **Bloco M10** (páginas de venda do bloco de engate rápido Bargoa): 10 pares, engate rápido, versões "com corte" e "paralelo".

Fontes: [Prysmian, CI/CM](https://br.prysmian.com/sites/br.prysmian.com/files/media/documents/CM_17_PT_01_CI-CM.pdf) · [UniCEUB, Apostila de Telefone](https://repositorio.uniceub.br/jspui/bitstream/235/8361/1/Apostila%20de%20Telefone.pdf) · [bloco M10 com corte](https://www.kabum.com.br/produto/473545/25-bloco-m10-engate-rapido-d-corte-bargoa-10-pares-telefonia)

## Como virou regra no app

| Regra | De onde veio |
|---|---|
| Cor de cada fio do leque = posição do par no cabo (1 a 25) | código de cores do cabo CI |
| Grossura da capa cresce com o número de pares | tabela de diâmetros |
| Um telefone só dá linha com cabo → par → jumper → par → central | função do DG |
| O número do ramal acompanha a porta do PABX | como os PABX analógicos numeram as placas |
| Telefone no par do tronco fica mudo, e o painel diz por quê | tronco recebe a linha da rua, não alimenta aparelho |

## Escolhas do projeto (não são norma)

- Até 2 jumpers por par e 10 por bloco: é o que cabe, na medida do modelo, na canaleta de 4 mm entre os blocos.
- Capa de 4,2 mm para cabo de 1 ou 2 pares, 5,5 mm até 6 pares.
- O cabo corre pela parede, a 5 cm do topo, com abraçadeira a cada 1 m; quando não há parede ligando as pontas, vai pelo teto.

## O que não foi conferido

- A cor vermelho/branco do fio FDG, usada como padrão do jumper, veio do que já estava no app; não achei catálogo aberto que confirmasse.
- A posição exata das fendas do bloco M10 (não achei desenho cotado).
