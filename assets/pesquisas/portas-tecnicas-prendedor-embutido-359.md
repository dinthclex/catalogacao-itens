# 192. Portas: ghost do tipo, sem duplicata do assado, trancas, prendedor de piso, abrir/fechar embutido e Portas 26–28 — [359ª, lote B]

Pedidos (verbatim, trechos): "o ghost deve ser o do tipo da porta selecionada" · "Ainda está ficando duplicado, ao trocar o lado de abertura
da porta [...] Implemente algum jeito para que este fenômeno [...] não ocorra." · "na porta 16 [...] o maçaneta ficou para fora da folha [...]
Aquelas duas trancas [...] devem ser funcionais." · "porta 9 [...] 'Sem maçaneta', a porta ficou sem uma parte de baixo. Deve ter um outro
pulador" · "Todas os tipos de porta devem vir com o script de abrir e fechar [...] o que é mais otimizado?" · "posição da parede [...] em todas
as portas" · "prendedor de porta de piso" · Portas novas (fotos 'paredes com tijolos de seis furos' e 'mais dois tipos de porta').

## Duplicata ao trocar um campo (js/assado-vivo-359.js)
Medido: o 🔥 Assar automático funde marcos, paredes e janelas por célula. O 3D refaz só a peça que mudou (tira o nó, põe outro), mas a cópia
antiga seguia dentro da malha fundida até a célula ser refundida — o que só acontecia quando o nº de filhos da cena mudava (tirou 1, pôs 1:
igual). No teste, depois de trocar a dobradiça de 6 portas, 7.739 triângulos "órfãos" (da peça antiga) continuavam desenhados. Agora todo nó
que sai da cena e estava fundido tem os triângulos tirados da malha NA HORA (viram degenerados) e a célula é refundida: 0 órfãos. Vale para
qualquer peça (porta, janela, objeto, parede) e é a "sistemática à parte" pedida.

## Script por porta × embutido (a resposta)
O embutido é o mais otimizado: um código só no motor para todas as portas, contra uma cópia do script (texto) em cada porta salva no mapa, um
contexto de script compilado/rodado na caixa de areia e um Gatilho de evento por porta. O comportamento é o mesmo (velocidade pelo intervalo
do duplo clique, respeita "Abre até"). Implementado: portas novas não recebem o script de fábrica; as que têm EXATAMENTE o par de fábrica
passam ao embutido ao abrir o mapa; scripts mudados pela pessoa (ou um molde de fábrica mudado) continuam valendo. E e duplo clique abrem
qualquer porta sem script (o duplo clique só age se nenhum tratador próprio — folhas, travas, bandeira, Porta 19 — já tiver mexido).

## Maçaneta fora da folha / Porta 9
A borda da folha vinha da caixa de TODAS as peças da folha; peças que passam dela (trancas no batente da 16; perfis que giram junto nas 11,
12 e 15) empurravam a maçaneta para fora. Agora vale o painel principal (conferido nas 25 portas). Porta 9: o contorno refeito da folha com a
furação (sem maçaneta) pulava o canto de baixo do lado do trinco quando o trinco ficava à direita — um triângulo da folha sumia.
Puxadores para porta sem fechadura: CONCHA de embutir (oval ~12 × 4,5 cm, 1 cm de fundo — a de portas de correr/armários) e ALÇA (tubo
Ø 12 mm, 20 cm entre furos, 4 cm de afastamento — "puxa e empurra").

## Trancas da Porta 16
Duas fechaduras de cilindro (1,30 m e 0,59 m): cada uma pode existir ou não; "trancada" põe a lingueta 1,8 cm dentro do batente e a porta
não abre (E, duplo clique, script ou painel: volta fechada, com aviso). E na porta oferece "🔑 trancar / 🔓 destrancar" cada tranca.

## Prendedor de piso (trava-porta com mola)
Pelas fotos: parte do chão = base redonda Ø 5 cm aparafusada, haste e cabeça em "gota"; parte da porta = chapa aparafusada embaixo da folha
com uma mola em U de duas lâminas que abraça a cabeça. A parte do chão vai onde a ponta da folha chega com a porta aberta no máximo ("Abre
até"). Com as duas partes, a porta aberta até o fim fica presa (a mola aérea não fecha); fechar solta. Cada parte pode ficar sozinha.

## Posição entre as faces
O mesmo campo das janelas (desvioFaces334): a porta inteira entra num grupo deslocado; a animação das folhas segue no referencial do grupo.

## Portas 26–28 (áreas técnicas)
26 — vão 100,2 × 208 cm; chapa lisa grafite, chapa de chute de 25 cm, alavanca com espelho. 27 — 181 cm, 2 folhas de veneziana de chapa
(quadro 5 cm, aletas 5 cm a cada 4,5 cm a 45°): ventilação permanente sem vista nem chuva (casas de máquinas, abrigos). 28 — 120 cm, 2 folhas
de chapa frisada (frisos de 1,5 cm a cada 4,5 cm) com grelhas de aletas em cima e embaixo: ventilação alta e baixa, exigida em abrigos de
gás (gás mais pesado ou mais leve que o ar) e subestações (calor). Alturas de 27 e 28 estimadas (210 e 212 cm).
