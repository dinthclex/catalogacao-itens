# 256 — Rolagem fluida em janelas e listas longas (370ª rodada)

Pedido: otimizar a Galeria de modelos (2.700 imagens), o Mapa de renders e a janela Configurações 3D para a rolagem e o arrastar da barra ficarem fluidos, mesmo com o app trabalhando atrás.

## O que as referências recomendam
- **content-visibility: auto** em blocos que saem da tela: o navegador pula estilo, layout e pintura deles. Usar com **contain-intrinsic-size: auto <altura>**, com a altura parecida com a real, senão a página muda de altura ao rolar e a barra "pula". (web.dev, Chrome Developers "Defer rendering heavy content")
- **Evitar layout forçado**: ler posição (getBoundingClientRect, offsetHeight) logo depois de mudar algo força o navegador a refazer o layout fora de hora. Em páginas grandes isso custa dezenas de ms. Agrupar leituras e escritas e não fazê-las durante a rolagem. (Chrome Developers "Optimizing interactions in complex layouts")
- **Não escrever no DOM o que não mudou**: atribuir o mesmo valor a um atributo também gera mudança e invalida o estilo.
- **Contenção** (contain: layout/paint/strict) isola uma parte que muda sozinha (um contador, um relógio) para o resto da página não ser recalculado.
- **Camada própria para a área que rola** (will-change: scroll-position, fundo opaco): o compositor move a área sem esperar o processador principal.
- **Prioridade para a pessoa**: trabalho de fundo (fila de renderizações, temporizadores de manutenção) espera enquanto ela interage.

## Medido no app (navegador de teste, sem placa de vídeo)
| Situação | Antes | Depois |
|---|---|---|
| Configurações 3D, rolando 4 s | 65 quadros longos, 1,75 s de estilo/layout | 1 quadro longo, 12 ms |
| Galeria parada (renders prontos) | 6 quadros longos em 3 s | 0, 60 fps |
| Galeria, saltos da barra de rolagem | 14 fps, 44 quadros longos | 37 fps, 4 quadros longos |

## Fontes
- https://web.dev/articles/content-visibility
- https://developer.chrome.com/docs/modern-web-guidance/guides/performance/defer-rendering-heavy-content
- https://developer.chrome.com/docs/modern-web-guidance/guides/performance/interactions-in-complex-layouts
- https://www.debugbear.com/blog/content-visibility-api
