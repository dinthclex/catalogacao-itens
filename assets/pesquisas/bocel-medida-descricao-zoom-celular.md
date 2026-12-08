# Bocel com medidas e posição, descrição da Medida, zoom máximo do 2D e versão para celular

Pesquisa da 298ª rodada (28/10/2026).

## 1. Bocel dos degraus

- **O que é.** O bocel é a borda saliente da pisada (o "nariz" do degrau) que avança sobre o espelho.
- **Normas.** Em escadas de uso comum e de acessibilidade, a NBR 9050 limita a projeção do bocel sobre o espelho a 1,5 cm. Na escada de referência do app (placa clara de 2 cm, 4 cm de avanço), esse avanço é decorativo e pode ser reduzido.
- **No app.** Agora cada parte é controlável. Campo vazio = automático, como antes.

| Campo | O que controla | Automático |
|---|---|---|
| Comprimento | Ao longo do degrau | Largura menos as folgas de 15,5 + 14,5 cm, escalando com a largura |
| Profundidade | Do nariz para dentro | A pisada inteira mais o avanço |
| Espessura | Altura da placa | 2 cm |
| Deslocamento lateral | Posição ao longo do degrau (+ esquerda, − direita de quem sobe) | 0 |
| Avanço sobre o espelho | Quanto o nariz passa da linha do espelho (negativo = recuado) | 4 cm |

- A altura em relação à pisada continua em "Bocel acima da pisada".
- Vale para a escada reta, com patamar (L e U) e para os degraus retos da curva. No leque, a placa em cunha usa a espessura e o avanço.

## 2. Descrição da Medida (Trena) no mapa 2D

- **Afastamento.** Passou a ser medido na tela: 1 cm = 96/2,54 ≈ 37,8 px, o mesmo espaço do texto, que não muda com o zoom. Assim a distância entre a descrição e o valor da medida fica igual em qualquer zoom.
  - O 0 deixa a caixa encostada no texto da medida.
  - O sinal segue o eixo Y do mapa, que acompanha a rotação da vista: negativo sobe, positivo desce.
- **Estilo da bandeira (opção).** O texto e o contorno ficam na cor da bandeira:
  - em loco: #ffcc4d;
  - estimada: #ff4d4d;
  - referência: #c084fc;
  - manual: #00e5ff.
- A cor vem da mesma caixa do valor desenhada no quadro, e o tracejado de ligação acompanha. No modo "Só o texto", o texto ganha um contorno escuro para continuar legível.

## 3. Zoom máximo (6400%) com um Piso selecionado

- **Escala.** A 6400%, 1 m vale 64 × 3779,5 ≈ 241 900 px. Um piso de 2,405 × 3,8525 m vira um retângulo de ~580 000 × 930 000 px.
- **O que acontecia.** O contorno tracejado da seleção, o contorno do piso, o gizmo e o preenchimento com recorte (evenodd + clip do ícone) eram mandados ao canvas com essas coordenadas.
- **Correção.** Todo polígono maior que 4 telas é recortado contra o retângulo visível (mais 64 px de folga fora da tela) com o algoritmo de Sutherland–Hodgman, que serve para recorte por polígono convexo.
  - O par/ímpar dos anéis com furos se mantém dentro do retângulo.
  - As bordas criadas pelo recorte ficam fora da vista.
- **Teste aqui.** No navegador sem tela (Chromium headless, rasterização por software e com canvas acelerado), os quadros ficaram em ~17 ms de 400% a 6400%, antes e depois da mudança. A travada não se reproduziu neste ambiente.

## 4. Versão para celular

- **O problema.** Com o celular em pé (390 px), os botões do cabeçalho somavam ~430 px numa linha sem quebra. O navegador alargava a página (layout viewport de 429 px) e encolhia tudo:
  - o rodapé e as telas ficavam mais largos que a tela;
  - a tela de abertura, presa embaixo (bottom sheet), saía pela direita e pedia rolagem.
- **A correção:**
  - `overflow-x: clip` no html/body;
  - a linha do cabeçalho rola sozinha, sem barra;
  - botões do cabeçalho mais compactos abaixo de 480 e de 370 px;
  - a tela de abertura sempre centralizada, com as bordas seguras (`env(safe-area-inset-*)`). Deitado (altura ≤ 520 px), as duas escolhas ficam lado a lado; com ≤ 340 px as descrições somem, para caber sem rolagem.
- **Conferido em:** 390 × 844, 844 × 390, 360 × 640 e 640 × 360. As telas e o rodapé ficaram com exatamente a largura da tela.

## Fontes

- [NBR 9050 — questões sobre escadas e bocel (Gran Cursos)](https://questoes.grancursosonline.com.br/questoes-de-concursos/arquitetura-nbr-9050-acessibilidade-a-edificacoes-mobiliario-espacos-e-equipamentos-urbanos-432596)
- [Qual a altura máxima de um degrau? (Auditório Ibirapuera)](https://www.auditorioibirapuera.com.br/qual-a-altura-maxima-de-um-degrau/)
- [Sutherland–Hodgman algorithm — Wikipedia](https://en.wikipedia.org/wiki/Sutherland%E2%80%93Hodgman_algorithm)
- [Sutherland-Hodgman polygon clipping — Rosetta Code](https://rosettacode.org/wiki/Sutherland-Hodgman_polygon_clipping)
- [overflow — MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/overflow)
- [env() — MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/env)
- [WebKit Bugzilla 171503 — safe-area-inset / viewport-fit](https://bugs.webkit.org/show_bug.cgi?id=171503)
