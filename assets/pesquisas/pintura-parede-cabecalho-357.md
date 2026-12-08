# 357ª rodada, lote A — tinta sobre textura, cabeçalho estável, Fotos e deltas

## Pedido (verbatim)
- "Sobre as texturas da parede, ao colocar uma cor de preenchimento, deve ser possível ficar como se fosse uma pintura por cima do concreto, por exemplo. Ou apenas a cor sem considerar textura."
- "Sobre a posição dos botões no cabeçalho do mapa 2D, logo que se acessa, por exemplo, o botão de modo ('Modo Navegação'/'Modo Desenho'), vai pulando da direita para a esquerda até assumir a sua posição final. Os botões de cabeçalho devem já estar nas suas posições finais, logo de início." (o mesmo para o 'Ver em 3D')
- "Os botões de 'Ocultar'/'Exibir' devem ser o que fica mais a direita."
- "ao usar as teclas de seta para mover os objetos selecionados na grade do mapa, acaba por não atualizar os deltas da janela dos deltas."

## Tinta sobre textura
- Tinta acrílica/látex sobre concreto aparente ou tijolo forma uma película fina e opaca: a cor passa a ser a da tinta, mas o relevo (poros, juntas, ranhuras) continua visível porque a película acompanha a superfície. Por isso o efeito certo não é "multiplicar a cor pelo desenho" (tingir, que mantém as manchas de cor do material), e sim: cor uniforme da tinta + sombreamento do relevo.
- No three.js (r160): `map` com o desenho convertido para tons de cinza normalizados (média ≈ 1, contraste reduzido) + `bumpMap` com a mesma imagem (MeshLambertMaterial e MeshPhongMaterial aceitam `bumpMap`). Tinta é fosca: brilho especular baixo.
- "Só a cor" = sem `map`/`bumpMap`.
- Arquivo: `js/parede-pintura-357.js`; dado `w.pintura357` ('pintura' | 'lisa'; ausente = tingir).

## Cabeçalho que não "anda"
- Causa: a fileira nasce com a ordem do modelo HTML e, nos primeiros ~0,7 s, módulos diferentes acrescentam botões e outros dois reordenam a cada 0,5 s. Cada passo era desenhado (layout shift).
- Solução usada em interfaces web contra "layout shift" visível: só mostrar o bloco quando ele estiver estável (CSS `visibility:hidden` mantém o espaço, sem empurrar a página) — liberado quando a fileira fica 0,65 s sem mudar (máx. 3 s). `MutationObserver` aplica a ordem final do 2D na hora de cada mudança (microtarefa, antes da pintura).
- Arquivo: `js/cabecalho-estavel-357.js`.

## Deltas
- O Δ era medido só pelo 1º elemento da seleção. Agora guarda a partida de todos (até 400) e mede pelo 1º que de fato andou.

## Fontes
- three.js — MeshLambertMaterial (bumpMap): https://threejs.org/docs/#api/en/materials/MeshLambertMaterial
- MDN — MutationObserver: https://developer.mozilla.org/docs/Web/API/MutationObserver
- web.dev — Cumulative Layout Shift: https://web.dev/articles/cls
