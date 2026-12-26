# Desempenho da renderização: gargalos medidos e como as engines resolvem (367ª rodada, lote 9)

Nota de pesquisa **246**. Medições feitas na v1247/v1248 com o navegador automatizado (Chrome com GPU por software). Nesse ambiente o fps
absoluto não vale nada (a "GPU" é o processador), então o que se compara é: chamadas de desenho, triângulos, tempo de JavaScript por quadro
(sem a cópia final da imagem) e quem roda a cada quadro (cada laço de requestAnimationFrame e cada relógio setInterval medido à parte).

## Cenários montados (testes/cenarios.js)

| Cenário | Objetos | Chamadas de desenho antes → depois | Triângulos/quadro (inclui sombra) |
|---|---|---|---|
| Peças pequenas (talheres, copos, xícaras, pilhas, chaves, peças de PC…) | 750 | 956 → 956 | 1,31 mi |
| Sala de PCs (30 postos: mesa, gabinete, monitor, teclado, mouse, cadeira, tomada, luminária + rack, switch, quadro, 2 ar-condicionado, impressora) | 246 | **5.334 → 2.214** | 604 mil → 503 mil |
| Robôs (14 tipos, 28 robôs agindo) | 28 | 644 → 656 | 152 mil |
| Vida (24 animais, 24 aves, 30 árvores, 40 flores/verduras, 12 plantas) | 130 | 779 → 783 | 441 mil |
| Monumentos maiores (Muralha, Gizé, Eiffel, ponte HZM, estádio, megatorre, Coliseu, arranha-céu, Catedral de Brasília, Teatro Colón) | 10 | 150 → 149 | 53 mil |

Distância de renderização 3.000 m e Far 8.000 m (poucas restrições), modo leve e desempenho automático desligados.

## Problemas encontrados e o que foi feito

1. **Renderizações da Galeria continuavam atrás da Apresentação e do Interagir.** Com a galeria aberta: 76 → 88 renders feitos durante 5 s de
   Apresentação e 96 → 104 durante o Interagir. Cada lote monta e desenha vários objetos (tarefas longas no meio dos quadros = engasgos).
   *Feito:* a fila espera enquanto a Apresentação ou o Interagir estão abertos (opção "pausar na Apresentação" no Mapa de renders, ligada por
   padrão; o contador mostra "⏸ pausado"). Conferido: 96 → 96 nos dois.
2. **Layout forçado a cada quadro ("layout thrashing").** Ler offsetWidth/getClientRects/scrollWidth depois de a página mudar obriga o navegador
   a refazer o layout na hora. Com a galeria de 2.577 cartões aberta: o vigia do cabeçalho (cabecalho-estavel-357) custava 13,8 ms por quadro e o
   letreiro do rodapé (cabecalho-363) 4,4 ms. *Feito:* o vigia passou a usar ResizeObserver (avisado depois do layout normal, sem forçar); o
   letreiro mede no máximo a cada 0,4 s (ou quando o texto muda); a varredura das bordas de rolagem ajusta o intervalo ao próprio custo.
   Cartões da galeria com `content-visibility:auto` (o navegador pula layout e desenho dos que estão fora da tela) e a janela de modelos com
   `content-visibility:hidden` enquanto o Interagir está aberto. Interagir com a galeria atrás: ~52 → ~26 ms de JavaScript por quadro.
3. **Apresentação copiava a imagem duas vezes por quadro** (WebGL → canvas do estúdio → canvas da Apresentação). *Feito:* com os tamanhos iguais
   o estúdio desenha direto no canvas da Apresentação.
4. **Tomada de sobrepor fechada montava o miolo invisível**: bornes, bastidor, conectores e fios dentro da caixa fechada — 65 malhas por tomada
   dupla (30 tomadas = 1.968 malhas, a maior parte da sala de PCs). *Feito:* o miolo só é montado aberto ou sem tampa → 22 malhas.
5. **Peças minúsculas projetando sombra**: 1.752 malhas das tomadas e quase todas as do gabinete (parafusos, LEDs) entravam na passada da sombra,
   onde 1 pixel do mapa de sombra tem 2–5 cm. *Feito:* "Sombra de peças pequenas" (Configurações 3D › Chão e sombras): peças com raio até
   4 cm (padrão) só recebem sombra.
6. **Gabinete (modelo intermediário padrão): 57 chamadas por gabinete**, uma por cor/brilho de peça. *Feito:* as peças sem textura que só diferem
   na cor e no brilho próprio (emissive) vão para a mesma malha, com a cor e o brilho gravados nos vértices → 17 chamadas; visual conferido
   lado a lado em 6 gabinetes (diferença de poucas centenas de pixels).
7. **Um objeto só no Interagir não chega a 60 fps**: o custo é de GPU por pixel (o chão cobre quase a tela toda): tábuas 107, xadrez 82, grama
   131 (tempo relativo); "Resolução baixa" cai para 23. A grade de referência e a neblina quase não pesam; as sombras de 1 objeto também não.
   O JavaScript do quadro fica em ~6 ms sem a galeria atrás. A Apresentação tem um teto de ~30 fps de propósito (329ª: PC sem placa de vídeo).
8. **Peças pequenas com muitos triângulos** (copo americano 7.880, calculadora 8.658, chave de fenda 2.526, talher 1.964): não mexido (formas
   pedidas em rodadas anteriores). Para cenários com centenas delas, use "LOD de objetos pequenos" (Configurações 3D), que deixa de desenhar
   objetos com raio < 25 cm além de N metros.
9. Monumentos, robôs e vida: sem gargalo novo — LOD das grandes obras (366ª) funciona; nenhuma geometria nova criada por quadro
   (conferido 5 s em cada cenário); o cálculo de arestas do rodapé de estatísticas só roda até esvaziar a fila.

## Como as engines resolvem

- **Batching estático / menos materiais** (Unity "static batching", three.js `mergeGeometries`/BatchedMesh): juntar malhas paradas com o mesmo
  material numa só; cores diferentes viram cor por vértice ou atlas, para caber no mesmo material. (itens 4 e 6)
- **Culling de sombra de objetos pequenos** (Unreal: raio mínimo de tela para a sombra em cascata, "MinScreenRadiusForCSMDepth"; Unity: "Cast
  Shadows" desligado em adereços pequenos). (item 5)
- **Não montar o que nunca aparece** (oclusão conhecida em tempo de montagem — o interior fechado). (item 4)
- **Orçamento de tempo / fatiamento** de tarefas de fundo e **pausar trabalho em segundo plano** quando a vista principal precisa do quadro. (itens 1 e 2)
- **No navegador**: separar leituras e escritas de layout, ResizeObserver/IntersectionObserver no lugar de medir a cada quadro, `content-visibility`
  para listas enormes. (item 2)

Fontes: [Unity — Draw call batching](https://docs.unity3d.com/Manual/DrawCallBatching), [Unity — Static batching](https://docs.unity3d.com/6000.2/Documentation/Manual/static-batching.html),
[Unreal — Rendering settings](https://dev.epicgames.com/documentation/en-us/unreal-engine/rendering-settings-in-the-unreal-engine-project-settings),
[Unreal fórum — Screen radius for cascaded shadow maps](https://answers.unrealengine.com/questions/701365/view.html),
[web.dev — Avoid large, complex layouts and layout thrashing](https://web.dev/articles/avoid-large-complex-layouts-and-layout-thrashing),
[Chrome — Forced reflow](https://developer.chrome.com/docs/performance/insights/forced-reflow).
