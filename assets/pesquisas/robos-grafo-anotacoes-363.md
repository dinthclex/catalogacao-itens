# 229 — Programa de robôs em grafo e registro de entrada/saída de dispositivos (363ª rodada, lote I)

Pesquisa feita em 13/12/2026 para o lote I da 363ª rodada (páginas lidas; resumo em português).

## Programar robôs desenhando pontos
- **McGill, "Graphical State Space Programming (GSSP) — Waypoints"** (https://cim.mcgill.ca/~mrl/gssp/tutorials/2.4.Waypoints.html): o programa é desenhado como **pontos (waypoints)** num plano; pontos do mesmo conjunto são **ligados por linhas e numerados** (ordem de execução), e cada ponto pode ter **código/ação** que roda quando o robô chega a ele. Foi a base do modelo deste lote: pontos de passagem, pontos com ações e ligações orientadas.
- Decisões não aparecem nessa página: o ponto de **decisão** (losango com saídas SIM e NÃO) segue a convenção de fluxograma.

## Folha de entrada e saída de equipamentos
- **GoCodes, "Tracking Assets With Equipment Sign-Out Sheets"** (https://gocodes.com/asset-tracking/equipment-sign-out-sheets/): a folha registra quem retira (nome/identificação), o equipamento (descrição que o distingue de outros iguais, estado, acessórios), datas de retirada e devolução, e a confirmação. A folha em papel "se perde na prancheta", precisa ser atualizada à mão e pode ser alterada; o registro digital atualiza sozinho. Por isso a planilha do robô é digital (editável no PC) e a folha impressa da prancheta é refeita a partir dela.

## Decisões de modelagem
- **Grafo**: ○ passagem, ● ação (várias ações na ordem), ◆ decisão (bateria, hora, objeto ligado/aberto, algo por perto, voltas, sorteio). As ligações podem levar uma ação no caminho (limpando, vigiando, devagar, falar). Várias saídas comuns são seguidas em rodízio; um ponto sem saída termina o programa (ou volta ao início com "Repetir sempre").
- **Movimento fluido**: o passo dos robôs passou de 10 Hz para cada quadro de tela; a rota do A* é suavizada (Chaikin) e o giro tem velocidade limitada, com desaceleração nas curvas.
- **Planilha**: as colunas são exatamente as pedidas (Entrada: data, patrimônio, entregue por; Saída: data, patrimônio, retirado por; Observações). Quem entregou/retirou fica "a informar" até alguém dizer ao robô. A movimentação de qualquer dispositivo entre salas é registrada com o prédio, o andar e a sala (o nome da sala vem do texto escrito dentro do cômodo quando o cômodo tem o nome automático).
