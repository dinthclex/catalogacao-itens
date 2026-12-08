# Pesquisa da 341ª rodada (11/11/2026)

## 1. Memória do 2D: histórico com compartilhamento estrutural
- Medido com o IF-mapa: cada colagem da aba L guardava duas cópias inteiras do mapa no histórico (antes/depois), 12–19 MB por passo, sem limite.
- Estruturas de dados persistentes resolvem isso por **compartilhamento estrutural**: uma versão nova reaproveita as partes que não mudaram da
  versão anterior e só copia o caminho alterado. No app, cada elemento (parede, objeto, porta, camada…) vira uma cópia "internada" que só é
  refeita quando o JSON dele muda (assinatura de 64 bits + tamanho); dois instantâneos se comparam por referência. 6 colagens: +90 MB → +15 MB.
- Ao desfazer, o instantâneo é materializado (cópia profunda) antes de virar mapa vivo — sem isso o mapa e o histórico dividiriam objetos.

## 2. Fechadura de embutir (mortise) — medidas usadas nos furos da folha
- Fechaduras de embutir europeias (DIN) usam **máquina (backset) de 55 mm** e cubo para eixo quadrado de 8 mm; testas de 20–24 mm de largura
  e ~170–235 mm de altura; caixas de ~75 mm de fundo. Foi o que se modelou: furo do eixo Ø 22 mm a 55 mm da borda e 1,00 m do piso, caixa
  escavada de 75 × 170 × 16 mm, rebaixo da testa de 24 × 200 × 3 mm, testa com janela da lingueta e lingueta saindo 12 mm.
- Sem CSG: a faixa da fechadura é refeita em fatias (face / meio / miolo) com retângulos por compressão de coordenadas e um quadrado com furo
  redondo (ExtrudeGeometry com um buraco); o resto da peça vira caixas — os raios de teste atravessam o furo e entram pela borda.

## 3. Resolução de renderização e devicePixelRatio
- `window.devicePixelRatio` é a razão entre pixels físicos e pixels CSS: 1 na maioria dos monitores a 100 % no Windows, 2 em telas "Retina".
  Os níveis "Automática" eram tetos do dpr (min(dpr, 2 | 1,5 | 1)) — com dpr 1 os três davam o mesmo. Agora são frações da resolução da tela
  (100/60/35 %, com a base limitada a 2× em telas densas, prática comum com o `setPixelRatio` do three.js para não estourar a GPU).

## 4. Elétrica do prédio (ideia da NBR 5410)
- Circuitos **separados** de iluminação e de tomadas; seção mínima de cobre **1,5 mm²** para iluminação e **2,5 mm²** para tomadas de uso
  geral; DR de 30 mA protegendo os circuitos de tomadas; disjuntor por circuito coordenado com o cabo (10 A no 1,5 mm², 20 A no 2,5 mm²).
  No gerador: circuitos de até 1 270 VA (127 V) / 2 200 VA (220 V), tomadas de 100 VA, até 10 pontos por circuito de tomadas; geral escolhido
  na série comercial com folga de 25 % sobre a demanda (fator 0,8). É uma aproximação para planta de estudo — projeto real exige profissional.

## 5. Desenho 2D por ordem de altura (algoritmo do pintor visto de cima)
- O 2D desenha do mais baixo para o mais alto (o topo é o que se vê de cima). Portas e janelas vinham num passe depois de todos os objetos;
  agora os objetos mais altos que a porta/janela mais alta são desenhados depois delas (texto 3D a 10 m por cima das portas).

## Fontes
- Arpit Bhayani — How Persistent Data Structures Work: https://arpitbhayani.me/blogs/persistent-data-structures-introduction
- Manning — Data-Oriented Programming, cap. 9 (estruturas persistentes, compartilhamento estrutural): https://livebook.manning.com/book/data-oriented-programming/chapter-9
- Häfele — fechadura de embutir DIN, máquina 55 mm, testa 20 mm: https://www.heimwerkertools.com/en/door-fittings/door-locks-strike-plates/door-locks/5443/haefele-mortise-lock-eco-backset-55-mm-din-72-face-width-20-mm
- Winkhaus — fechadura de ponto único, máquina 55 mm: https://mplocks.com/products/40132-55-winkhaus-single-point-mortise-lock-55mm-backset
- MDN — Window.devicePixelRatio: https://developer.mozilla.org/en-US/docs/Web/API/Window/devicePixelRatio
- Limit Three.js Pixel Ratio for Retina Performance: https://salivity.github.io/three.js/article/limit-three-js-pixel-ratio-for-retina-performance
- O Setor Elétrico — A divisão da instalação em circuitos conforme a ABNT NBR 5410:2004: https://www.osetoreletrico.com.br/?p=509
- Sienge — NBR 5410: https://sienge.com.br/blog/nbr-5410/
- Engehall — Disjuntor para tomadas e quantas tomadas por circuito: https://engehall.com.br/disjuntor-para-tomadas-quantas-por-circuito/
