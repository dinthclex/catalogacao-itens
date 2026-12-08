# Pesquisa da 285ª rodada (24/10/2026)

## 1. Destaque por silhueta pontilhada (Raycasting → "Silhueta pontilhada do objeto renderizado")
- **Como o three.js faz** (`OutlinePass` dos exemplos, usado com `EffectComposer` + `RenderPass`): desenha os objetos selecionados numa
  **máscara** (render target à parte), acha a **borda** da máscara por um filtro de arestas, opcionalmente aplica uma **textura de padrão**
  (`usePatternTexture`) para tracejar a linha, e compõe por cima do quadro com `visibleEdgeColor` / `edgeThickness` / `edgeGlow`.
- **No app** (sem dependências novas — o app não carrega os exemplos do three.js): o mesmo algoritmo escrito com o three.js já incluso
  (js/silhueta.js):
  1. RenderPass = o quadro normal do motor;
  2. máscara = as malhas do **grupo inteiro** do objeto mirado (a mira sobe a hierarquia até o grupo com `objRef`/`odObjId`) desenhadas em
     branco — a forma detalhada (parafusos, subdivisões) vira uma silhueta lisa;
  3. "OutlinePass" = um quad de tela cheia que testa 16 direções em dois raios (dilatação) **fora** da máscara → só a borda externa, sem
     linhas internas; tracejado com `gl_FragCoord` (equivalente à textura de padrão), linha nítida sem brilho, espessura em px;
  4. tudo na GPU — o contorno Sobel antigo fazia `readPixels` (GPU → CPU) a cada quadro.
- **Cores por estado** (do prompt): azul `#00aaff` (interativo comum), verde `#00ff66` (cabe na mochila), vermelho `#ff3333` (danificado).
- **composer × renderer**: `composer.render()` = cadeia de passes (permite a silhueta; +1 desenho do objeto mirado e +1 passe de tela cheia
  por quadro, só enquanto algo está mirado); `renderer.render()` = desenho direto, o mais leve. Com renderer, a silhueta fica desativada e o
  estilo escolhido fica guardado (volta ao trocar para composer).

## 2. Tela de espera cinematográfica (CinematicDirector)
- **Órbita**: `x = alvo.x + cos(θ)·raio`, `z = alvo.z + sin(θ)·raio`, `y = alvo.y + altura`, com `θ += velocidade·dt` (tempo delta do
  laço) e `camera.lookAt(alvo)` travado — movimento contínuo independente do FPS.
- **Takes** (pontos de interesse): gerados do mapa — uma vista geral (centro e extensão das paredes/objetos) + os 7 objetos de maior volume
  (alvo no centro do objeto, raio ≈ 1,5× a maior dimensão, altura ≈ 0,45×).
- **Transição entre takes**: interpolação da posição e da mira com *easeInOutCubic* (`t<0,5 ? 4t³ : 1−(−2t+2)³/2`, a mesma curva do
  `TWEEN.Easing.Cubic.InOut`), 2,6 s; **fly-in** final de 1,2 s em direção ao alvo antes do fade da interface.
- **Troca de mapas**: fade para preto (sobreposição HTML/CSS, 0,9 s) → `Engine3D.setScene(novoMapa)` (descarta a cena anterior) → fade-in.
- **Desempenho**: o laço (`requestAnimationFrame`) só existe com a tela aberta; `parar()` cancela o laço e libera o Engine3D (WebGL).
  O protetor de tela não dispara com a aba oculta (`document.hidden`, Page Visibility API) nem com janelas abertas.
- Flags do prompt nas Configurações 3D: `autoSwitchTakes`, `autoSwitchMaps`, `takeDuration` + modo da abertura (atual × cinematográfica),
  ociosidade (minutos) e fonte dos takes (cenário atual / mapas de exemplo / ambos).

## 3. Transparência que "aparece de repente" (cobertura translúcida vista por dentro, mapa de exemplo 252)
- WebGL ordena objetos transparentes **por objeto** (distância do centro à câmera), não por triângulo; com `depthWrite:false`, camadas
  sobrepostas se somam e, quando a ordem de dois objetos troca ao mover a câmera, a cor muda **de uma vez** (o "aparecer abrupto").
- Solução adotada: `depthWrite` ligado para opacidade ≥ 0,5 (a chapa mais próxima tampa as de trás, sem somar camadas) e material **opaco**
  em opacidade 1 (sem passar pelo caminho transparente); controle contínuo 0,95 → 1 (passo 0,01).
- Faces invertidas das nervuras: a orientação de cada triângulo é conferida contra a normal para fora do perfil (produto vetorial) e
  trocada quando necessário.

## 4. Perpendicular com Ctrl e símbolo de ângulo reto (Trena e Traço guia)
- Convenção de desenho técnico/geometria: o ângulo reto é marcado com um **pequeno quadrado** no vértice (um quadrante); a variante com os
  **quatro** quadrantes indica que as duas linhas se cruzam (as quatro esquinas são retas).
- Candidatos de referência: segmentos **e prolongamentos** visíveis, mais próximos primeiro, até o limite (padrão 200; 0 = todos).
  Modo "último cruzado" (segmento > prolongamento; senão o último feito) ou "mais próximo de perpendicular".

## 5. Piso com forma de 318 cm
- Pisos de concreto moldados em faixas usam a largura da forma como módulo das juntas: as juntas ficam a cada largura de faixa contada de
  uma borda (aqui 318 cm), nunca "no meio" da peça. Trocar a direção das chapas só gira o desenho 90°.

## Fontes
- three.js — OutlinePass (documentação): https://threejs.org/docs/pages/OutlinePass.html
- Post-processing outline effect (artigo): https://medium.com/@coderfromnineteen/three-js-post-processing-outline-effect-6dff6a2fe3c0
- three.js forum — "ThreeJS and the transparent problem": https://discourse.threejs.org/t/threejs-and-the-transparent-problem/11553
- three.js forum — "How to render transparent object in correct order": https://discourse.threejs.org/t/how-to-render-transparent-object-in-correct-order-or-looks-like-right/47568
- three.js forum — smooth transition of the orbit camera: https://discourse.threejs.org/t/solved-how-to-add-smooth-transition-to-three-js-orbital-camera/657
- Flutter — Curves.easeInOutCubic: https://api.flutter.dev/flutter/animation/Curves/easeInOutCubic-constant.html
- Phaser — Easing.Cubic: https://phaser.io/docs/2.4.3/Phaser.Easing.Cubic.html
- MDN — Page Visibility API: https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API
- Wikipedia — Right angle (símbolo): https://en.wikipedia.org/wiki/Right_angle
- Wumbo — Right angle with square symbol: https://wumbo.net/symbols/right-angle-with-square/
- ORSE/CEHOP — especificação de juntas em pisos de concreto: https://orse.cehop.se.gov.br/esp/ES00201.pdf
