# 210 — [361ª, lote H] Robôs: app mais robusto, grafo de pontos com troca de andar (escada, escada vertical, elevador, salto), robô limpador e robô copeiro (humanoide e base com braços) com tarefas animadas

## Pedido (verbatim, trechos)
"Para todos os robôs do cenário, deve ser possível ter um app acessível pelo sistema simulado de pcs, celular para ver o que estão fazendo e
colocar/editar novas instruções [...] torne-a mais robusta." · "O deslocar do robô deve ser simples, um grafo de pontos [...] em recortes 2D.
A transição de um andar para o outro deve ocorrer por uma escada, elevador (ou salto [...]). Ações devem poder ser definidas [...] Os robôs
humanoides devem poder subir e descer escadas com degraus e aquelas escadas de metal verticais." · "O robô limpador [...] vaso sanitário, chão,
vidros [...] humanoide e outro formato." · "O robô copeiro deve estender as roupas no varal [...] recolher [...] cesto [...] máquina de lavar
[...] roupeiro [...] preparar o café, servir, lavar a louça, guardar nos armários, recolher."

## Base existente (260ª)
O app "🤖 Robôs" (PC, celular e janela do E) já tinha programas com tarefas, escopo (sala/andar/prédio/raio/mapa), A* de 30 cm, bateria e
comando em texto. Esta rodada ESTENDE esse app em vez de criar outro: pontos de extensão (`RobosProgramas.ext.planejar[tipo]`,
`RobosProgramas.ext.app`), ação animada genérica (`{ cada(u), dur, anim, fim }`) e caminho pré-calculado nas ações "ir".

## Decisões
- **Grafo por andar** ("recortes 2D"): nós no centro de cada cômodo e em cada porta (ligados aos cômodos dos dois lados); sem cômodos,
  uma grade de 3 m em volta dos objetos. Ligações verticais: escada (pé no andar do objeto, topo no andar de cima, ao longo do comprimento),
  escada vertical/marinheiro (mesmo ponto, só sobe), elevador (um nó por andar no mesmo lugar) e, se um andar ficar sem ligação, um
  salto. Custos: distância + escada 4, marinheiro 6, elevador 8, salto 12 (o robô prefere a escada; salta só sem alternativa). Dijkstra.
- **Animação por "ossos"** (peças aninhadas — tronco, cabeça, ombros, cotovelos, quadris, joelhos) e ferramenta na mão por tarefa; a
  altura durante a escada/salto é aplicada ao pivô que o app já usa para mover o robô no 3D; ao fim, o robô muda de andar de verdade.
- **Ciclo da roupa** com estado nos objetos: o varal guarda o número de peças e se estão molhadas; o cesto, quantas peças tem; o roupeiro
  abre e fecha as portas. Lavagem e secagem em tempo acelerado (a fila mostra "lavando", "esperando secar").
- **Instruções do usuário** (🧩 Sequência): ir até um objeto ou ponto, animação, esperar, abrir/fechar/ligar/desligar; ↑/↓ reordenam o
  programa; exportar/importar JSON.

## Limitações
- O grafo gerado é uma aproximação (centro de cômodos e portas); em plantas sem cômodos ele vira grade e pode atravessar paredes — dá para
  editar à mão no app.
- As máquinas e a cafeteira não executam o próprio ciclo interno a partir do robô (a lavagem é representada por espera acelerada).
- Sem cinemática inversa: as poses são escritas à mão por tarefa.
