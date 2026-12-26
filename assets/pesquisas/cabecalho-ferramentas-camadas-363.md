# Cabeçalho do mapa 2D, janela Ferramentas e Camadas — 363ª rodada, lote A

- **Ordem fixa na estrutura**: a 1ª linha (Voltar, Modo, ⚙️2D, 2D⇄3D, Ver em 3D, nome) está no próprio modelo HTML do cabeçalho
  (js/cards/map-dynamic-cards.js); o botão 2D⇄3D nasce no modelo (antes era posto por um módulo 0,6 s depois e "pulava"). Um módulo antigo
  (celular-348) reordenava para a ordem da 351ª — atualizado. A "foto" do cabeçalho imediato (359ª) mudou de chave (cab363) para não
  desenhar moldes na ordem antiga.
- **Descrição da ferramenta**: linha própria, fina (18 px), com deslocamento ida-e-volta (marquee) só quando o texto não cabe: pausa no
  início, desloca a velocidade constante, pausa no fim, volta. Um único laço requestAnimationFrame para todos os textos; parado quando nada
  excede a largura.
- **Barra do Piso e A|B sempre visíveis**: o id do piso "grudava" no renderizador (selectedObjectId) depois de trocar de ferramenta; a
  barra agora exige a ferramenta Piso, o piso na seleção ou uma edição em andamento. O A|B fixo da 1ª linha (354ª) foi retirado: o da
  ferramenta Parede e o da seleção de paredes já cobrem os dois casos pedidos.
- **Camadas fixa**: a janela inteira era refeita (innerHTML) a cada clique — o botão ao lado do ✕ e a faixa das escavações sumiam e
  voltavam, e a linha com altura própria voltava à altura padrão por 30 ms. Agora o esqueleto é feito uma vez e só a lista/barra mudam; o
  estilo é aplicado antes da pintura. Altura < 38 px: o estilo só mexia no min-height; agora a altura é exata.
- **Galeria demora**: cada miniatura é desenhada por um "estúdio 3D" fora da tela (360 × 240): o objeto é montado (geometria e texturas
  desenhadas em canvas), renderizado e copiado como imagem — um por vez, só os visíveis, em tempo ocioso (requestIdleCallback). Depois da 1ª
  vez fica no IndexedDB (catalogo-previas-objetos); a cada versão nova do app ou mudança do modelo, refaz. Arrastar na janela do item
  arrastava a <img> (o navegador entende como arquivo solto no app): agora draggable="false".
- **Espelhos (limite do lote J)**: o original vai, só durante o clique, para o lugar do espelho (invisível) — menus ancorados abrem junto
  do espelho; um molde segura o lugar do original.
