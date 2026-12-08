# Janelas que abrem por folha, grade de proteção, moldura que cobre a parede e lista de opções com render — [333ª]

Notas de pesquisa da 333ª rodada (08/11/2026). Medidas reais em metros; marcas fictícias.

## 1. Como cada tipo de janela abre

- **De correr:** as folhas deslizam em trilhos paralelos. Com 2 trilhos e 2 folhas, cada uma corre no seu e passa por trás da outra. Com 3 folhas em 2 trilhos, duas dividem o mesmo trilho e não se cruzam: a de trás só anda até onde a da frente deixou.
- **Basculante:** a folha gira num eixo horizontal no meio da altura. A parte de cima vai para dentro e a de baixo para fora.
- **Maxim-ar:** o eixo fica em cima. A borda de baixo vai para fora, sustentada por braços articulados (é o que o app usa nas bandeiras).
- **De abrir:** as folhas têm dobradiças nas laterais e giram como portas pequenas.

O que o app guarda:

- `el.folhas333`: o alvo de cada folha (0 = fechada, 1 = aberta).
- `Aberta`: abre todas as folhas.
- Cada folha é um grupo do three.js com o eixo no lugar real (`Object3D.attach` mantém a posição no mundo ao mudar de pai). A animação anda até o alvo.

## 2. Grade de proteção

As grades comuns têm:

- quadro de barra chata (cerca de 1¼" × ¼");
- barras redondas ou quadradas de ½", a cada 10 a 15 cm;
- travessas;
- grapas ou chumbadores, chumbados na alvenaria em volta do vão.

Quando as folhas abrem para o lado da grade (maxim-ar, de abrir para fora), a grade precisa ficar afastada da parede ("caixote") para as folhas não baterem nela.

## 3. Moldura (guarnição) que cobre a parede

- A moldura fica sobre a face da parede, em volta do vão.
- A borda de dentro cobre a junta entre o batente e a alvenaria. O resto da largura fica por cima da parede.
- No app, "Cobre a parede" é essa parte. Perfis: reto, arredondado (meia-cana na borda de fora) ou chanfrado a 45°.
- Na janela dupla da foto, o meio são duas peças, uma de cada janela, com um sulco entre elas.

## 4. Lista de opções com render ao passar o cursor

- A lista nativa do `<select>` é desenhada pelo sistema e não avisa a página sobre o cursor em cima de uma opção.
- A prática recomendada para um seletor próprio é o padrão *listbox* / *select-only combobox* do WAI-ARIA APG: setas, Enter e Esc, com a opção escolhida marcada.
- No app, só o clique do mouse abre a lista própria. O teclado e o toque continuam com a lista nativa.

## Fontes

- [W3C WAI-ARIA APG — Listbox Pattern](https://w3.org/WAI/ARIA/apg/patterns/listbox)
- [W3C WAI-ARIA APG — Select-Only Combobox](https://w3.org/WAI/ARIA/apg/patterns/combobox/examples/combobox-select-only)
- [three.js — Object3D (attach)](https://threejs.org/docs/#api/en/core/Object3D.attach)
- [Sienge — Tipos de esquadrias](https://www.sienge.com.br/blog/tipos-de-esquadrias/)
- [Sienge — Janela basculante: o que é](https://sienge.com.br/blog/janela-basculante-o-que-e/)
- [Leroy Merlin — grade de janela anti-roubo (fixação e medidas)](https://www.leroymerlin.pt/produtos/grade-para-janelas-antirroubo-ajustavel-largura-e-altura-de-55x55-cm-a-100x100-cm-branca-89153238.html)
