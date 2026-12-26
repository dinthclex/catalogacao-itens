# 251 — Como os programas evitam redesenhar o que não mudou no 2D (368ª rodada, lote 7)

Pedido: "Quando houver mapas muito extensos e com muitos objetos, mesmo movendo as janelas ou passando o cursor do mouse sobre o desenho
já impresso no canvas [...] não deve ficar atualizando um desenho que não tem atualização. [...] Pesquise sobre métodos que os
programas usam para tornar essa experiência mais fluida e otimizada."

## Métodos usados por outros programas

1. **Redesenho sob demanda (dirty flag / damage tracking).** Navegadores, Qt e jogos de interface só pintam quando algo foi marcado como
   "sujo". O app já fazia isso desde a 217ª ("Sob demanda"), mas QUALQUER movimento do mouse sobre o mapa ou arraste de janela marcava sujo.
2. **Camadas em canvas separados (layering).** MDN e web.dev recomendam separar o que é estático (fundo, desenho do mapa) do que muda a
   cada movimento (cursor, prévias) em canvas sobrepostos ou num canvas fora da tela: a parte estática é desenhada uma vez e só a camada
   de cima é refeita.
3. **Cache do quadro renderizado (render cache).** O QGIS guarda a imagem de cada camada (QgsMapRendererCache) e, durante pan/zoom,
   mostra a imagem antiga transformada até a nova ficar pronta — é o "Quadro em cache durante o movimento" que o app já tem (260ª).
4. **Pintar só a área afetada (dirty rectangles).** Usado por motores 2D antigos; no app não compensa (objetos grandes, giro, zoom).
5. **Índice espacial e corte pela tela.** Grade/árvore para não testar objetos fora da tela (o app já tem a grade espacial).
6. **Pausar animações invisíveis.** Animação fora da tela, pequena demais para ser vista ou com a aba escondida não pede quadro.
7. **Medir antes de otimizar (profiler).** Ferramentas de perfil mostram onde o tempo vai; aqui revelaram um custo que nenhum dos itens
   acima resolveria.

## O que foi aplicado (v1258)

Medido com 6.000 objetos, nos zooms 4, 15, 60 e 400 (testes/t8.js, t8cpu.js):

| Situação | Antes | Depois |
|---|---|---|
| Quadro completo (zoom 15) | ~180 ms | ~40–60 ms |
| Mouse parado sobre o mesmo objeto/vazio (zoom 60) | 60 quadros completos | 30 completos + 30 pulados |
| Prévia da ferramenta Parede seguindo o cursor | quadro completo a cada movimento | só a camada de cima: 1–3 ms |
| Arrastar uma janela por cima do mapa | 1 quadro por movimento | no máximo 4 por segundo + 1 ao soltar |
| Rolar uma janela por cima do mapa | 1 quadro por giro da roda | nenhum |
| Mapa escondido atrás de outra tela, com relógio | 1 quadro por segundo | nenhum |
| Relógio fora da tela ou com menos de 6 px | 1 quadro por segundo | nenhum |

- **Maior gargalo achado:** o rastro de travamento da v1250 (js/rastro-travamento-1249.js) embrulha todos os métodos do desenho 2D e,
  em cada chamada, perguntava a hora (performance.now) — também fora da janela de 20 s. No 2D com milhares de objetos isso eram centenas
  de milhares de chamadas por quadro, ~70 % do tempo. Agora é um booleano desligado por temporizador, e os ajudantes chamados milhares de
  vezes por quadro (worldToScreen, _layerVisible, _pisoVisible…) ficam fora do rastro.
- **Hover sem mudança:** a "assinatura" do que o laço entrega ao desenho é comparada com a do último quadro; igual → o quadro guardado é
  recolocado e só as réguas (marcador do cursor) são redesenhadas.
- **Base + sobreposição:** o _renderFrame foi dividido no marcador que já existia ("A partir daqui"): a base (grade, paredes, objetos,
  portas, janelas, textos) é guardada; quando só a sobreposição muda, a base é recolocada e só o resto é desenhado.
- **Opções novas** em Configurações 2D › ⚡ Desempenho do 2D: "Objetos animados no 2D (ex.: relógio)" e "Não redesenhar quando o mouse
  se mexe sem mudar nada" (as duas ligadas por padrão).
- **Continua atualizando:** clique, tecla, roda sobre o mapa, mudança de configuração, alteração do mapa por scripts/3D (PSM), troca do
  objeto sob o mouse e prévias de ferramenta. Teste t8b.js: o hover aparece e some, mover um objeto atualiza o desenho, relógio visível
  anda 1×/s, desligado não anda.

## Fontes
- MDN — Optimizing canvas: https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API/Tutorial/Optimizing_canvas
- web.dev — Improving HTML5 Canvas performance: https://web.dev/articles/canvas-performance
- IBM Developer — Optimize HTML5 canvas rendering with layering: https://developer.ibm.com/tutorials/wa-canvashtml5layering/
- QGIS — QgsMapRendererCache: https://qgis.org/pyqgis/3.38/core/QgsMapRendererCache.html
- AG Grid — Optimising HTML5 Canvas rendering: https://www.ag-grid.com/blog/optimising-html5-canvas-rendering-best-practices-and-techniques/
