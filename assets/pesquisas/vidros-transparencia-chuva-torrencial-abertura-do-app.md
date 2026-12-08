# Vidros e transparência, chuva torrencial, abertura do app com muitos mapas e portas duplicadas — [336ª]

Notas de pesquisa da 336ª rodada (08/11/2026). As medidas são reais, em metros, e as marcas são fictícias.

## 1. Objetos que somem e reaparecem atrás de um vidro

### Duas causas no nosso motor

**Oclusão por setores.** O mapa vira uma grade de cômodos, e o que está noutro cômodo não é desenhado.

- Antes, só as janelas presas a uma parede abriam a grade.
- Continuavam como parede:
  - portas de vidro ou com visor, quando fechadas;
  - divisórias de vidro (no app, elas são paredes);
  - janelas e portas soltas em cima de uma parede.
- A grade só era montada ao abrir a cena.
- Perto do vidro, a câmera às vezes cai numa célula "de parede" (sem setor), e o corte desliga e liga. É o pisca.

**Ordem dos transparentes.** O three.js desenha os transparentes de trás para a frente, pela distância do **centro** de cada objeto.

- Um vidro grande tem o centro longe da câmera.
- Por isso ele é desenhado antes de um transparente que está atrás dele.
- Como o vidro gravava profundidade (`depthWrite`), o objeto de trás falhava no teste de profundidade.

### O que as engines fazem

- **Unity:**
  - os objetos são desenhados em filas (*render queues*): Background, Geometry, AlphaTest, Transparent e Overlay;
  - os transparentes vêm por último, de trás para a frente;
  - os shaders transparentes usam `ZWrite Off`;
  - os casos difíceis são resolvidos ajustando a fila (render queue) ou a prioridade de ordenação.
- **Unreal:**
  - os materiais translúcidos não gravam profundidade;
  - a ordem é dada pelo **limite (bounds)** do objeto;
  - *Translucency Sort Priority* força a ordem em casos específicos;
  - *Separate Translucency* e o *dithering* com TAA tratam os casos difíceis.
- **Transparência que não depende da ordem (OIT):**
  - *weighted blended OIT* (McGuire e Bavoil, 2013);
  - *depth peeling*;
  - as duas dispensam a ordenação, mas custam mais.
- **Oclusão (portais/PVS):** só malhas **opacas** servem de oclusoras; portas e janelas funcionam como portais.

### O que o app faz agora

- Vidro não é oclusor:
  - porta de vidro ou visor (ou com postigo) não fecha o vão;
  - divisória com vidro não conta como parede;
  - janela ou porta solta em cima de uma parede abre o vão.
- Abrir ou fechar uma porta remonta a grade.
- Os transparentes são ordenados pela distância até a esfera que envolve cada um.
- Vidros não gravam profundidade.
- Configurações 3D › 🪟 Vidros e transparência.
- Modo estudo: "🎞️ Renderização de cenários".

## 2. Chuva torrencial otimizada

O que se usa em engines e na literatura:

- **Caixa de partículas presa à câmera, animada na GPU:**
  - o vertex shader calcula a posição de cada gota pelo tempo;
  - a CPU não escreve nada por quadro;
  - referências: NVIDIA "Rain", ATI "Toy Shop" (Tatarchuk, 2006), Niagara e VFX Graph.
- **Cortinas de chuva:** camadas de riscos rolando em volta da câmera, para dar volume sem milhões de gotas.
- **Respingos:** partículas curtas no chão.
- **Mapa de oclusão visto de cima** (o *rain occlusion*): a altura do telhado em cada ponto.
  - A gota abaixo do telhado some.
  - Assim não chove dentro de casa.
- **Ambiente:**
  - a visibilidade cai (neblina);
  - o vento inclina as gotas;
  - os relâmpagos ficam mais frequentes.

### No app

- O botão "🌊 Temporal" põe a intensidade em 300 %.
- Até 60 mil gotas na GPU.
- Abrigo por um mapa de alturas de 64 × 64 (40 m em volta da câmera).
- Cortinas e respingos.
- Neblina e vento mais fortes, e relâmpagos a cada 6–14 s.

## 3. Abertura do app com muitos mapas (o passos.json)

O gravador só registrava o passo "pagina-carregada", sem tempos. Agora a abertura vira o passo "abertura-do-app", com:

- os tempos da navegação;
- as tarefas longas;
- os scripts mais lentos;
- as leituras do IndexedDB por função;
- a memória;
- quantos mapas estão inteiros e quantos estão só na lista.

Gargalos achados ao abrir com 8 mapas, 6 deles grandes:

1. O **envio à pasta do servidor** (só por http) lia todos os mapas inteiros só para conferir a data de cada um.
2. O **monitor do IndexedDB** media cada leitura percorrendo o resultado inteiro, na hora.
3. Os **pontos de restauração** liam os 8 pontos inteiros só para apagar os mais velhos.

Correções:

1. O envio confere pelos resumos e carrega só o mapa que mudou.
2. O monitor mede a leitura quando a página fica ociosa (`requestIdleCallback`).
3. Os pontos apagam pelas chaves (`getAllKeys`), e o JSON espera a página ficar ociosa.

## 4. Portas duplicadas no IF-mapa.json

- A aba "O" foi copiada da aba "L" em 07/11.
- Na cópia, 17 portas da camada "paredes (piso 2, baixo)" da aba O (e 1 do térreo) ficaram soltas, sem parede. Elas ficaram no lugar das portas da aba L.
- Uma porta presa à parede guarda o ângulo 0; o ângulo de verdade vem da parede.
- Ao ficar solta, ela passa a usar esse 0. Numa parede vertical, isso é a porta girada 90°.

Correções:

- Agora a pose de verdade fica copiada na porta enquanto ela está presa à parede.
- Ao abrir o mapa, o app aponta as cópias soltas e oferece removê-las (com Desfazer).

## Fontes

- [Render queues and sorting behaviours — Unity Manual](https://docs.unity.com/en-us/engine/6000.3/manual/cameras/built-in-rendering-order)
- [How to fix transparent rendering problem — Unity Discussions](https://discussions.unity.com/t/how-to-fix-transparent-rendering-problem/91628)
- [How to avoid "depth-fighting" for large transparent objects — Unity Discussions](https://discussions.unity.com/t/how-to-avoid-depth-fighting-for-large-transparent-objects/873185)
- [Using transparency in Unreal Engine materials — Epic](https://dev.epicgames.com/documentation/en-us/unreal-engine/using-transparency-in-unreal-engine-materials)
- [TranslucencySortPriority — Unreal API](https://docs.unrealengine.com/4.26/en-US/API/Runtime/Foliage/UFoliageType/TranslucencySortPriority/index.html)
- [Glass (objects rendering in front of glass) — Unreal Forums](https://forums.unrealengine.com/t/glass-objects-rendering-in-front-of-glass/226974)
- [Translucency sorting issues on complex objects — Unreal Forums](https://forums.unrealengine.com/t/translucency-sorting-issues-on-complex-objects/748534)
- [Why does a transparent object not appear behind another — three.js forum](https://discourse.threejs.org/t/why-does-a-transparent-object-not-appear-behind-another/47425)
- [ThreeJS and the transparent problem — three.js forum](https://discourse.threejs.org/t/threejs-and-the-transparent-problem/11553)
- [Weighted Blended Order-Independent Transparency — McGuire e Bavoil (JCGT)](https://www.jcgt.org/published/0002/02/09/paper.pdf)
- [Weighted Blended OIT — LearnOpenGL](https://learnopengl.com/Guest-Articles/2020/OIT/Weighted-Blended)
- [Artist-Directable Real-Time Rain Rendering in City Environments — Tatarchuk (SIGGRAPH 2006)](https://advances.realtimerendering.com/s2006/Chapter3-Artist-Directable_Real-Time_Rain_Rendering_in_City_Environments.pdf)
- [GPU Rain — NVIDIA (PDF)](https://classes.cs.uchicago.edu/archive/2022/fall/23700-1/papers/gpu-rain.pdf)
- [Real-time rendering of realistic rain — Microsoft Research](https://www.microsoft.com/en-us/research/wp-content/uploads/2016/02/RealTimeRain_MSTR.pdf)
- [Realtime Rain VFX Breakdown](https://sahmed19.github.io/realtime-rain-vfx-breakdown/)
- [Let it rain! (But not indoors!) — Unreal Forums](https://forums.unrealengine.com/t/updated-for-4-20-1-let-it-rain-but-not-indoors/31124/19)
- [Rain effect in Unreal — Real Time VFX](https://realtimevfx.com/t/rain-effect-in-unreal/24111)
- [Best practices for persisting application state with IndexedDB (web.dev)](https://web.dev/indexeddb-best-practices)
