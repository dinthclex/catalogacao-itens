# 247 — Marco comemorativo inclinado oco; cascas abertas e pontas de tubo invisíveis (368ª rodada, lote 2)

## Marco inclinado (Campus do Vale, 1985)
- Medidas do pedido: aresta de cima visível 235 cm; seção 60,2 × 60,2 cm; placa em tronco de pirâmide 57,5 → 57,1 cm; inscrição de 14 linhas em 17,3 cm.
- Pelas fotos: prisma girado 45° no próprio eixo (a placa aparece em losango), ponta cortada em esquadro com o eixo, inclinação estimada em ~35° (editável), parte de baixo enterrada.
- Peça oca: marcos e pedestais pré-moldados de concreto costumam ser caixas de paredes finas, armadas com tela, para reduzir o peso (um prisma maciço de 0,6 × 0,6 × 3 m pesaria ~2,6 t). A NBR 9062 (pré-moldados) e a NBR 6118 pedem cobrimento de 2,5–3 cm sobre a armadura em ambiente urbano; com a tela no meio, a parede fica na faixa de 6–10 cm. Usado: 8 cm (editável), pontas fechadas.
- Fontes consultadas: cadernos de pré-moldados (UNESP/FEB, "Estruturas pré-moldadas"), DATec do PBQP-H sobre painéis pré-moldados de parede fina.

## Faces invisíveis (pneus, postes)
- Os materiais dos objetos detalhados desenham só a frente das faces (mais rápido). Uma casca ABERTA — torno cujo perfil não fecha no eixo (pneu, bacia da lanterna, suportes), cilindro sem tampa — mostra o avesso quando vista por dentro, por cima ou por baixo, e o avesso não é desenhado.
- Tubos (TubeGeometry) não têm tampa: as pontas das volutas dos postes vitorianos ficavam ocas e "sumiam" vistas de frente.
- Correção geral (ObjetosDetalhados.js): casca aberta ganha o verso (a mesma superfície com as faces viradas, só onde é aberta; sólidos fechados continuam com um lado só) e todo tubo ganha tampa nas pontas.
