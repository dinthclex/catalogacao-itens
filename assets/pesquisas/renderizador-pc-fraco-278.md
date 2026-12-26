# 278. Ver em 3D em computador com 4 GB e sem placa de vídeo (377ª rodada)

Usada em `js/renderizador-377.js` e `js/raio-375.js`. Ponto de partida: o arquivo "otimizar PC com 4GB de RAM.md".

## O que foi lido
- three.js manual, "Shadows" (https://threejs.org/manual/pages/shadows.html): para cada luz com sombra, tudo que projeta sombra é desenhado de novo do ponto de vista dela (20 objetos e 5 luzes: a cena é desenhada 6 vezes; luz pontual conta 6 sozinha). Alternativa: um plano com uma textura em tons de cinza sobre o chão.
- Drei, "BakeShadows" (https://drei.docs.pmnd.rs/performances/bake-shadows): `shadowMap.autoUpdate = false` e um único `needsUpdate = true`. A sombra fica parada e o quadro fica mais barato.
- Fórum do three.js, sobre `raycaster.far` (https://discourse.threejs.org/t/why-does-decreasing-thr-raycaster-far-value-seemingly-not-improve-the-performance/24825): diminuir o `far` sozinho não acelera, porque todos os objetos são testados do mesmo jeito; é preciso montar antes a lista do que está perto.
- Unity, `WebGLPowerPreference` (https://docs.unity3d.com/ScriptReference/WebGLPowerPreference.html): `low-power` e `high-performance` são **pedidos**, só têm efeito onde há mais de uma placa, e o navegador pode ignorar.
- WebGL Fundamentals, "Precision Issues" (https://webglfundamentals.org/webgl/lessons/webgl-precision-issues.html): em computador, `mediump` quase sempre é calculado em 32 bits do mesmo jeito.

## Recomendações do arquivo, uma a uma
| Recomendação | No app |
|---|---|
| `setPixelRatio(1)` ou menos; janela pequena | Já havia (Configurações 3D › resolução) |
| `antialias: false` | Já havia |
| `powerPreference: "low-power"` | **Novo**: automático sem placa de vídeo ou com 4 GB; também à mão |
| Sem sombra em tempo real; sombra pintada; só ambiente e direcional | **Novo**: escolha única entre tempo real, assada, pintada no chão e nenhuma |
| Lambert ou Basic; uma ambiente e uma direcional | Já havia (material do cenário, luminárias só na cor) |
| InstancedMesh, juntar malhas, cor por vértice | Já havia (Assar, Compilar cenário, "Somente cores" numa chamada) |
| `precision: "lowp"` | **Novo** como `mediump`. `lowp` não entrou: faltam bits para a posição e as sombras do cenário |
| `stencil: false` | **Novo**: sempre |
| `alpha: false` | Não se aplica: o 3D é copiado para a tela por cima de outras camadas e precisa da transparência |
| `matrixAutoUpdate = false`, `matrixWorldAutoUpdate = false` | Já havia no que está assado ou compilado |
| Diminuir `camera.far`; dividir em blocos; esconder miúdos de longe | Já havia |
| Texturas sem mipmaps; `dispose()` | Já havia |
| 30 fps; desenhar só quando muda | Já havia (limite de fps; Modo só visualização) |
| Raycaster só no que está perto | A grade espacial já havia. **Novo**: alcance em metros, ou pega tudo |

## Como funciona
- Alcance da mira: a grade só percorre as células até a distância escolhida, e o raio termina ali. O que está além não chega a ser testado.
- Sombra assada: o mapa de sombra cobre 90 × 90 m e só é refeito quando algo muda, quando o Sol anda 2,5° ou quando a câmera anda 20 m.
- Sombra pintada: a silhueta dos objetos do térreo é achatada na direção do Sol numa imagem de 2048², desfocada para 1024², num plano 2 cm acima do chão. Parede e móvel não a recebem.

## O que não foi conferido
- O ganho no computador com 4 GB. No navegador de teste a placa também é simulada, e a medida dele não serve para outro computador.
- `low-power` num notebook com duas placas.
