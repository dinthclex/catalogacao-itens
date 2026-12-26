# 261 — [374ª, lote A] 3D desenhado por software, janelas leves e memória

## Pedidos (literais)
- "IF-mapa.json [...] Fica apenas 2 a 3 fps, mesmo com 200m e 500x300 de resolução. Meu PC não tem placa de vídeo. Acredito ser renderização por software."
- "Placa de vídeo usada pelo navegador: ANGLE (Microsoft, Microsoft Basic Render Driver (0x0000008C) Direct3D11 vs_5_0 ps_5_0, D3D11)" — "já está marcada a opção 'Usar aceleração gráfica quando disponível'."
- "Sobre as janelas e telas do app, verifique se ao abri-las coisas desnecessárias ficam rodando de modo a travar a rolagem e o mover."
- "Código de erro: STATUS_BREAKPOINT [...] Certifique-se de que há a chamada do método .dispose() [...] desenhe no mesmo <canvas> existente e apenas marque texture.needsUpdate = true [...] Use isso, apenas se isso é feito desse jeito."
- "Logo que entra no 3D e nada está assado ainda, fica uma tela preta [...] uma barra enchendo [...] uma porcentagem e alguma outra informação textual."
- "Verifique se o fps que aparece na janela [...] 'Sugerir otimização quando o FPS ficar baixo' está coerente com o fps de info (F8) e o HUD."
- Compilar: "botão de controle para parar a renderização do cenário 3D (do cenário 3D atrás, ficando uma tela preta sem interação). Esta opção deve vir marcada, por padrão."

## O que as fontes dizem
- **WARP / "Microsoft Basic Render Driver".** No anúncio da remoção do SwiftShader (blink-dev, "Intent to Remove: SwiftShader Fallback"), a equipe do Chrome diz que a criação de contexto WebGL "will fail instead of falling back to SwiftShader". No Windows o substituto planejado é o WARP (desenhista por software do próprio Windows), previsto para o Chrome 139. Também restringem o retorno por software depois de travamentos da placa ("disabling software fallback due to a crashes in the GPU driver").
  - Conclusão para o PC do usuário (Chrome 157): o 3D está no WARP porque o Windows não oferece uma placa utilizável. A opção de aceleração ligada não muda isso.
  - Causas prováveis: driver de vídeo ausente ("Adaptador de Vídeo Básico da Microsoft"), placa bloqueada ou travamentos da placa.
  - Conferir em `chrome://gpu` as linhas WebGL/WebGL2 ("Hardware accelerated" × "Software only") e GL_RENDERER.
- **:has() no `<body>`.** O guia do Chrome ("child state based styling") recomenda "scope the selector to the most specific container possible" e evitar "anchoring it to very high-level elements like `body:has(...)`". O artigo da Igalia sobre o Blink explica que, com :has(), uma mudança num descendente obriga o navegador a subir pelos ancestrais para saber quem é afetado.
- **dispose() no three.js** (manual "How to dispose of objects"):
  - geometria, material, textura e render target só são liberados com `dispose()`; tirar a malha da cena não libera nada.
  - `Material.dispose()` não libera as texturas.
  - liberar e recriar a cada quadro tem custo (o shader pode ter de ser compilado de novo). Melhor liberar ao trocar de cenário.

## O que a bancada mediu (Chrome headless, desenho por software llvmpipe; CPU desacelerada 4× para imitar um PC mais lento)
| Situação | Antes | Depois |
|---|---|---|
| Mapa vazio, 3D + Configurações 3D abertas (CPU 4×) | 15 fps, 151 quadros longos em 15 s, 2,9 s de estilo/layout | 55 fps, 5 quadros longos, 14 ms de estilo/layout |
| Temporizadores da interface (mesma situação) | ~570 ms a cada 2 s | ~390 ms (orçamento) |
| IF-mapa com telhados, 500×300, 200 m (CPU 4×) | 2,3 fps | 2,8 fps (o desenho por software manda) |
| IF-mapa, posição do print do usuário, ⚡ perfil para desenho por software | 2,5 fps, 2.310 chamadas, 1,94 mi triângulos | 8,6 fps parado / 12 fps girando, 38 chamadas, 159 mil triângulos |
| IF-mapa: desenhar de frente para trás | 2,7 fps | 2,9 fps (quase nada: o gargalo não é o pixel) |

**Causas encontradas.**

*Estilo da página.* ~47 % do tempo da página ia em recalcular estilos. As causas:
- quatro regras com `:has()` (três ancoradas no `<body>`);
- três textos reescritos iguais a cada quadro: o ofuscamento dos faróis (`data-v`), o título da contagem de objetos e o relógio do mundo. Cada escrita acordava ~10 vigias de mudanças.

*Temporizadores.* ~60 temporizadores de manutenção medem posições na tela (getBoundingClientRect, offsetParent, getComputedStyle) a cada 0,25–0,5 s. Cada medida força o layout da janela aberta (5.600 elementos).

*Outros laços e varreduras.*
- O globo da hora nas Configurações era redesenhado a cada quadro, mesmo parado.
- O relevo das estruturas percorria a cena inteira a cada objeto refeito (até ~1,1 s por vez no arquivo do usuário).

*STATUS_BREAKPOINT.*
- No arquivo de passos a memória do JavaScript ficou parada em 33 MB, com mapa vazio, 19 geometrias e 2 texturas. Na bancada, 4 ciclos de entrar e sair do 3D trocando resolução, sombras e texturas não fizeram geometrias, texturas nem programas crescerem.
- Com o 3D parado por 20 s, nenhuma CanvasTexture foi criada ou descartada: o padrão "dispose + new CanvasTexture" não acontece em laço.
- Conclusão: não há vazamento do app. A quebra é compatível com o processo da placa (WARP) caindo sob carga contínua. Por isso entraram mais informações no arquivo de passos.

*Fps incoerente.*
- O F8 mostrava o intervalo entre os dois últimos quadros.
- O HUD contava quadros a cada 0,5 s.
- O cartão do otimizador contava voltas do requestAnimationFrame e mostrava como "agora" a média de 8 s. Na captura da bancada: "agora ~14 fps" com a barra em 2 fps.

## O que foi feito
- **Classes no lugar de `:has()`.** `js/app-374.js` (vigia só dos filhos diretos do `<body>`) mantém as classes `modal374`, `galeria374` e `apres374`. A barra do 3D nasce com `cab3d374`. As escritas por quadro agora só acontecem quando o valor muda.
- **Orçamento dos temporizadores de manutenção** (`js/segundo-plano.js`).
  - O custo médio de cada um define o intervalo mínimo: no máximo ~0,5 % do tempo por temporizador, com teto de 4 s.
  - Depois de um clique, tecla ou mudança de campo, todos rodam na vez normal.
  - Desenho, gravador e vigias nunca esperam. A opção fica em ⏸️ Sistemas em segundo plano; a lista detalhada mostra ms e período de cada um.
- **Desenho por software** (`App374.perfilSoftware`).
  - Aviso uma vez por placa e a janela "Por quê e como resolver" (WARP, Gerenciador de Dispositivos, chrome://gpu, reiniciar o Chrome).
  - ⚡ Perfil para desenho por software: limites de triângulos/chamadas/objetos e sem mapa de sombra, com desfazer.
  - A 📏 Métrica mede também "sem desenhar o 3D", separando o custo da página do custo do desenho.
- **Preparando o 3D.** Cartão com barra, % e etapa ("🧱 Montando o cenário: x de y peças", "🔥 Assando: célula a de b"). Não bloqueia o mouse e pode ser dispensado.
- **Um só fps.** `App374.fps3D()` conta os quadros desenhados no último segundo; F8, HUD e otimizador leem dele. O otimizador não conta o fps enquanto o 3D está sendo preparado.
- **🏗️ Compilar.**
  - "⏸ Parar o desenho do 3D atrás enquanto esta janela estiver aberta" vem marcado: cortina preta sem interação.
  - As etapas com porcentagem atualizam a mesma linha do registro (antes eram ~600 linhas por compilação).
- **Arquivo de passos e batimento do vigia.**
  - Novos passos: trocas de tamanho do desenho (com quantas no último minuto), contexto WebGL perdido/devolvido e memória estimada da cena na placa a cada 30 s.
  - O batimento leva memória, fps, trocas de tamanho, contexto perdido, os 5 últimos cliques e a janela por cima.

## Fontes
- [blink-dev — Intent to Remove: SwiftShader Fallback](https://groups.google.com/a/chromium.org/g/blink-dev/c/yhFguWS_3pM)
- [WebGL Dev List — WebGL2 and Windows Remote Desktop](https://groups.google.com/g/webgl-dev-list/c/dlxGuPbM9E4)
- [Chromium-discuss — WebGL software fallback not being used](https://groups.google.com/a/chromium.org/g/chromium-discuss/c/1X4u-i1-8M8/m/driIdQT5BwAJ)
- [three.js manual — How to dispose of objects](https://threejs.org/manual/en/how-to-dispose-of-objects.html)
- [Igalia — How Blink invalidates styles when :has() in use?](https://blogs.igalia.com/blee/posts/2023/05/31/how-blink-invalidates-styles-when-has-in-use.html)
- [Chrome for Developers — child state based styling](https://developer.chrome.com/docs/modern-web-guidance/guides/css/child-state-based-styling.md.txt)
