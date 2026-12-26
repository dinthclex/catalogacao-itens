# 264 — [374ª, lote G] Portões automáticos (deslizante, basculante, pivotante), controles pareados, bebedouros, mesas 25/26, casa de madeira

## Portão deslizante — pinhão × cremalheira
- Os manuais de motores de portão deslizante pedem a cremalheira POR CIMA do pinhão com 1 a 2 mm de folga em todo o comprimento, para o peso
  da folha não descansar no motor: "make sure that there is a gap of 1–2 mm between the rack and pinion for the entire length of the gate"
  (Nice RB600), "the distance between the pinion and the rack is 1÷2 mm" (Nice ROBO600), "The rack MUST BE positioned 1 or 2 mm over the
  pinion of the motor all the gate length" (V2 TORQ-A).
- No modelo: dentes da cremalheira para baixo; pinhão de dentes retos com o eixo perpendicular à folha, dentes de cima a 1,5 mm dos dela.
  O motor fica no trecho que a cremalheira cobre fechada E aberta ([−L/2, L/2] ∩ [−L/2 + curso, L/2 + curso]) — antes ficava na ponta que se
  afasta e, aberto, a cremalheira saía de cima do pinhão. O pinhão gira com o deslocamento (ângulo = deslocamento ÷ raio).
- Velocidade de abertura no painel (padrão 0,18 m/s ≈ 11 m/min, faixa dos motores residenciais); a duração da animação = curso ÷ velocidade.

## Basculante (contrapeso, braços laterais)
- Cinemática usada: pivô lateral a 1/3 da altura sobe pelo trilho da coluna (puxado pela correia dentada) enquanto a folha gira 90°; o topo
  corre no trilho horizontal do teto. Com pivô a "a" do chão e giro φ: subida do pivô (H − a)(1 − cos φ); topo em z = −(H − a)·sen φ.
  Aberta: a folha fica deitada rente ao teto, ~1/3 para fora (marquise) e ~2/3 para dentro.
- Motor de fuso: trilho preso numa chapa na parede acima do vão e pendurado no teto por cantoneiras; o carrinho do fuso corre no trilho.

## Pivotante (braço articulado)
- Duas barras (braço do motor + braço da folha) unidas no cotovelo; o cotovelo é a interseção dos dois círculos (raios = comprimentos das
  barras) entre o eixo do motor e a orelha soldada atrás da folha; escolhe-se o lado longe da folha. Calculado só quando a folha mexe.

## Controles remotos pareados (como as chaves)
- Cada aparelho ganha um código (obj.controleCod); o controle guarda o código do aparelho por botão (A/B no de portão). Portão: 433 MHz,
  30 m, atravessa paredes. TV: infravermelho, 8 m. O controle do projetor (350ª) já era pareado pelo campo "Projetor".

## Bebedouros
- Causa das "faces invertidas" na cuba: o furo do tampo tinha o MESMO sentido do contorno de fora; o ExtrudeGeometry do three.js só corrige
  o sentido dos furos quando o contorno de fora é anti-horário (lido em lib/three.module.js). E o corpo maciço cobria o fundo da cuba.

Fontes:
- https://www.manualslib.com/manual/1267891/Nice-Rb600.html?page=10
- https://www.manualslib.com/manual/1267891/Nice-Rb600.html?page=9
- https://www.manualslib.com/manual/2364752/Nice-Robo600.html?page=9
- https://www.manualslib.com/manual/2340386/V2-Torq-A.html?page=30
