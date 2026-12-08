# Bresenham, Bézier/De Casteljau, Calcomp 565, IBM PC 5150 e o 2D com milhares de objetos — 321ª rodada

Pesquisa de apoio aos pedidos da 321ª rodada:
- "Faça uma pesquisa sobre o Jack Elton Bresenham e seu algoritmo para desenhar linhas em matrizes [...] O algoritmo de Bézier (ou de De Casteljau) deve ser pesquisado e implementado no mesmo nível de detalhamento";
- "Plotter gráfica (Plotter Calcomp 565)" e "IBM PC" (prompts anexos), com referências de medidas e documentação;
- "existe algum jeito de otimizar o 2D para que fique fluido mesmo com dezenas de milhares de objetos?";
- mapa em texto exato × simplificado; réguas do 2D; cópia com "Mover tudo junto".

## 1. O artigo de Bresenham (todas as 6 páginas do PDF enviado)

J. E. Bresenham, "Algorithm for computer control of a digital plotter", *IBM Systems Journal* 4(1), 1965, p. 25–30.
- A plotter dá, por pulso, **um dos 8 movimentos M1…M8** (Figura 1) numa malha de 1/100 de polegada. Os dados vêm em coordenadas inteiras da malha; uma curva é aproximada por segmentos entre pontos de dados (Figura 2).
- 1º octante (Figura 3/4): entre D1 e D2 com Δa = x2 − x1 > 0 e Δb = y2 − y1, a cada passo a escolha é **M1** (para Rᵢ) se rᵢ < qᵢ ou **M2** (para Qᵢ) se rᵢ ≥ qᵢ. Por semelhança de triângulos, ∇ᵢ = (r′ᵢ − q′ᵢ)·Δa tem o mesmo sinal e satisfaz:
  - ∇₁ = 2Δb − Δa;
  - ∇ᵢ₊₁ = ∇ᵢ + 2Δb − 2Δa se ∇ᵢ ≥ 0 (e executa m2), ou ∇ᵢ + 2Δb se ∇ᵢ < 0 (e executa m1), para i = 1…Δa.
  A prova usa os operadores piso e teto (notação de Iverson).
- Outros octantes (Figura 5, Tabela 1): os eixos (a, b) são reorientados para cada octante. Variáveis booleanas **X** = (Δx ≥ 0), **Y** = (Δy ≥ 0), **Z** = (|Δx| − |Δy| ≥ 0). A Tabela 1 dá OCT, Δa, Δb, m1 e m2; as funções F(X,Y,Z) = (XZ, YZ̄, X̄Z, ȲZ̄) e G(X,Y) = (XY, X̄Y, X̄Ȳ, XȲ) escolhem m1 e m2.
- "O algoritmo pode ser programado sem instruções de multiplicação ou divisão": **333 posições de memória** num programa de IBM 1401 (controlando uma IBM 1627), **~1,5 ms** entre incrementos. O algoritmo semelhante da literatura (F. G. Stockton, XMOVE PLOTTING, *CACM* 6(4), 1963) precisava de 513 posições e 2,4 ms.
- Baseado em "An incremental algorithm for digital plotting", apresentado na **ACM National Conference, Denver, 30/08/1963**. Agradecimentos: D. Clark e A. Hoffman.
- Implementação no app (`bresenhamPassos`) segue exatamente essa formulação: testada contra 20 000 segmentos aleatórios (chega no ponto final, desvio da reta ≤ √2/2, Δa passos).

## 2. Contexto histórico

- Bresenham trabalhou de 1962 a 1967 no laboratório de computação do Dr. Eugene Lindstrom, na IBM de San Jose; um IBM 1401 (que também fazia a entrada e saída de um IBM 7090) controlava uma Calcomp 565 de 11 polegadas.
- **Calcomp 565** (California Computer Products, 1959): plotter de tambor; passo de 0,01" (0,254 mm) nos dois eixos; papel de 12" (11" úteis), rolo de 120 pés; caneta esferográfica com mola, levantada por um solenoide; barra para rasgar. Revendida pela IBM como **1627 modelo 1** (18 000 passos/min ≈ 300 passos/s; outras fontes citam 250). O modelo 563 tinha tambor de 30".
- **De Casteljau** (Citroën, 1959): polos e o algoritmo de interpolações lineares repetidas, mantidos em segredo pela empresa. **Bézier** (Renault, 1962): sistema UNISURF de CAD/CAM; publicou a partir de 1966 e deu nome às curvas. Forrest (1972) relacionou as curvas aos polinômios de Bernstein.

## 3. IBM PC 5150 (1981)

- Gabinete 20" × 16" × 5,5" (21–28 lb), teclado 20" × 8" × 2" (6 lb, cabo de 6 pés), monitor monocromático 15" × 14" × 11" (17 lb, 80 × 25 caracteres, tela de 11,5"), impressora matricial 16" × 15" × 4" (80 caracteres/s).
- Intel 8088 a 4,77 MHz; 16 a 256 KB; drives de 5¼" de 160 KB (PC DOS 1.0); teclado de 83 teclas; MDA 720 × 350 (caracteres de 9 × 14); sem disquete o PC entrava no BASIC em ROM.
- A MDA só tem texto: para desenhar linhas o app usa uma tela gráfica de 720 × 348, como a placa **Hercules** (1982), que dava gráficos no monitor monocromático.
- Os logotipos de marca não foram reproduzidos (só os números dos modelos nas plaquetas).

## 4. 2D com dezenas de milhares de objetos

- O custo do quadro no Canvas 2D é dominado pelo número de chamadas de desenho e trocas de estado (fillStyle, transformações, caminhos, textos, sombras). Juntar tudo num único `Path2D` e pintar com um só `fill()` reduz milhares de chamadas a uma — é a técnica de "batching". Somada ao que o app já fazia (grade espacial, quadro em cache durante o movimento, orçamento de desenho), isso mantém o 2D fluido com muitos objetos.
- Por isso a opção **⚡ Ultrarrápido** desenha só os retângulos preenchidos (sem ícones, rótulos, bordas nem efeitos). O teste com o mapa enviado mostrou ~20 ms por quadro, contra ~28 ms no modo de ícones.
- **Réguas**: o quadro em cache (refinamento progressivo, 260ª) era capturado com as réguas; o blit transformava tudo junto. As réguas agora são desenhadas por cima, depois do cache.

## 5. Mapa em texto exato × simplificado

- A planta em caracteres é uma grade: posição arredondada para a célula, tamanho e elevação não cabem num caractere. **Simplificado**: cada tipo de item vira uma linha de legenda com `tam LxPxA`, `elev` e `rot`. **Exato**: uma seção `exato:` com `@linha:coluna {campos}` para cada objeto (e `@+ {campos}` para os que não acharam célula livre) — a leitura aplica os campos ao objeto daquela célula. No mapa enviado: 0 cm de diferença de posição e elevação nos pisos, pilares, vigas-calha etc.

## Fontes

- Bresenham, J. E. — Algorithm for computer control of a digital plotter (PDF enviado; também em): https://ibm1401.computerhistory.org/Pics3/bresenham1965.pdf
- IBM 1401 restoration — Bresenham line draw: https://ibm1401.computerhistory.org/BresenhamLineDraw.html
- Wikipedia — Bresenham's line algorithm: https://en.wikipedia.org/wiki/Bresenham%27s_line_algorithm
- Wikipedia — Calcomp plotter: https://en.wikipedia.org/wiki/Calcomp_plotter
- Wikipedia — IBM 1627: https://en.wikipedia.org/wiki/IBM_1627
- Computermuseum UvA — Calcomp 565: https://ub.fnwi.uva.nl/computermuseum/calcomp565.html
- Wikipedia — Pierre Bézier: https://en.wikipedia.org/wiki/Pierre_B%C3%A9zier
- arXiv — A tour d'horizon of de Casteljau's work: https://arxiv.org/pdf/2408.13125
- FontLab — Bézier and de Casteljau: two engineers, one beautiful curve: https://blog.fontlab.com/2025/07/01/bezier-vs-de-casteljau/
- Jim Austin Computer Collection — IBM 5150: https://computermuseum.org.uk/fixed_pages/IBM5150.html
- Lo-tech — IBM Personal Computer 5150: https://lo-tech.co.uk/wiki/IBM_Personal_Computer_5150
- MDN — Path2D: https://developer.mozilla.org/en-US/docs/Web/API/Path2D
- MDN — Optimizing canvas: https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API/Tutorial/Optimizing_canvas
