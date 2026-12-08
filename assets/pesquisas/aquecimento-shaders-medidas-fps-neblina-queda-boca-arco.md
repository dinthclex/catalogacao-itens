# Pesquisa da 292ª rodada (26/10/2026)

## 1. A travada ao voltar a andar (medição no mapa do IF, configuração 3D do usuário)
- Laço do "Ver em 3D" instrumentado por etapa (tempo de JavaScript sem a espera da GPU no `drawImage`), chamadas WebGL contadas por quadro.
  O quadro que travava ao voltar a andar gastava ~350 ms dentro de `renderer.render()`, quase tudo em `gl.getProgramParameter`: 4 programas
  (shaders) sendo **compilados no 1º desenho** de objetos que tinham sido montados (fila do cenário em segundo plano / setores) enquanto a câmera
  estava parada, fora da tela.
- A pré-carga dos setores (290ª) chamava `renderer.compile(cena INTEIRA)` a cada lote de blocos pré-carregados: só calcular a chave de programa
  dos ~2.000 materiais custava 35–50 ms por chamada, mesmo com tudo já compilado (picos medidos no "corte por chunk/distância").
- Motores de jogo chamam isso de *shader/PSO hitch* e resolvem com **pré-compilação**: Unity `ShaderVariantCollection.WarmUp()`; Unreal
  *PSO precaching* — "a draw will block on the PSO compilation"; por padrão o Unreal **pula o desenho** do objeto até o PSO ficar pronto;
  three.js `renderer.compile()` / `compileAsync()`, com `KHR_parallel_shader_compile` (consulta `COMPLETION_STATUS_KHR` sem bloquear).
- Aplicado: (a) todo objeto novo da cena tem os materiais sem programa compilados **só eles** (`compile(objetos, câmera, cena)` — as luzes e a
  neblina vêm da cena de verdade) e fica fora do desenho (camada 31) até `program.isReady()` (máx. 1,5 s) — o mesmo "pular o desenho" do
  Unreal; (b) com a câmera parada, o resto da fila é aquecido logo após o desenho (até 8 ms por quadro), andando só no tempo ocioso
  (`requestIdleCallback`); a fila é reordenada pela distância à câmera; (c) texturas sobem antes com `renderer.initTexture`; (d) o three.js
  destrói um programa quando o último material que o usa é descartado — rótulos, setores e malhas fundidas recriados recompilavam tudo; os
  programas passam a ser "fixos" (+1 uso) enquanto o 3D está aberto.

## 2. 9 fps com poucos triângulos = gargalo de CPU (chamadas de desenho)
- O custo de um quadro WebGL cresce com o nº de **draw calls** e de materiais distintos (trocas de estado), não só com os triângulos; o
  orçamento típico é de algumas centenas por quadro no desktop. Transparentes são ordenados e misturados a cada quadro. Compartilhar
  material, `InstancedMesh`/`BatchedMesh`, LOD e corte por distância/frustum reduzem chamadas.
- No mapa: das ~1.300 chamadas por quadro, ~1.100 eram as 557 medidas da Trena (8 trechos + 2 pontas por medida, material próprio,
  transparentes, sem teste de profundidade) — desenhadas a qualquer distância. Agora: só até 30 m (e nunca além da distância de renderização) e,
  a partir de 12 m, uma linha só por medida (LOD); o teste de oclusão também pula as distantes. Medido: ~1.300 → ~130–180 chamadas.
- Sobre "desenhar só o que está voltado para a câmera": o three.js já não desenha objetos fora do frustum (teste por esfera envolvente) e a GPU
  descarta as faces de costas (*backface culling*, `side: FrontSide`) depois do vertex shader; o que **não** existe por padrão é o corte por
  oclusão (objeto atrás de uma parede ainda é desenhado) — por isso a distância de renderização, a neblina e os chunks ativos importam.

## 3. Neblina como limite da cena (cartão "🚀 Prioridade FPS")
- Neblina linear (`THREE.Fog(near, far)`): o fator é 0 até `near` e 1 em `far`; com `far` = distância de renderização e o plano de corte logo
  depois, o que some pelo corte já estava 100 % coberto pela neblina — o limite fica "natural". A exponencial (`FogExp2`) nunca chega a 100 %,
  por isso o modo do limite usa a linear (limpa até 40 % da distância). Trocar Fog ↔ FogExp2 muda a chave dos programas (recompila uma vez —
  o aquecedor refaz em segundo plano).

## 4. Piso: queda pelas aberturas
- Os volumes são convexos: a reta vertical por (x, z) corta o volume num segmento; a abertura atravessa a laje se o ponto está dentro da seção
  do volume em y = 0 e em y = espessura (por convexidade, também em todas as alturas entre). Usadas 13 seções guardadas por piso e uma folga de
  0,9 × o raio do personagem até a borda de cada seção (a abertura precisa caber o personagem). Bacia (não atravessa) com folga: o chão vai para
  o fundo dela (maior altura ainda sólida descendo do topo).

## 5. Cúpula: boca da frente em arco
- Duas abóbadas de berço que se cruzam em ângulo reto formam a abóbada de aresta (*groin vault*): os arcos das duas ficam em planos a 90° e se
  encontram nas quinas. Aqui o arco da boca (cilindro horizontal, vertical na frente) é refeito com os pés exatamente nas quinas do fim do arco
  da saia (cilindro vertical, horizontal visto de cima) — os dois arcos ligam as mesmas quinas; as bordas grossas formam em cada lado um esquadro
  em L (horizontal na altura da saia + vertical da saia, mesma seção, no plano x = constante).

## Fontes
- Khronos — KHR_parallel_shader_compile: https://registry.khronos.org/webgl/extensions/KHR_parallel_shader_compile/
- MDN — KHR_parallel_shader_compile: https://developer.mozilla.org/docs/Web/API/KHR_parallel_shader_compile
- three.js — WebGLRenderer (compile, compileAsync, initTexture): https://threejs.org/docs/pages/WebGLRenderer.html
- three.js PR #19752 (compileAsync — getProgramInfoLog de 49 ms para < 2 ms): https://github.com/mrdoob/three.js/pull/19752
- Epic Games — PSO Precaching for Unreal Engine: https://dev.epicgames.com/documentation/en-us/unreal-engine/pso-precaching-for-unreal-engine
- Unity — ShaderVariantCollection.WarmUp: https://docs.unity3d.com/ja/2019.3/ScriptReference/ShaderVariantCollection.WarmUp.html
- 100 Three.js Tips That Actually Improve Performance (draw calls, materiais, transparência, compileAsync): https://www.utsubo.com/blog/threejs-best-practices-100-tips
- Godot — Optimizing 3D performance: https://docs.godotengine.org/pl/stable/tutorials/performance/optimizing_3d_performance.html
- Godot — Visibility ranges (HLOD): https://docs.godotengine.org/en/latest/tutorials/3d/visibility_ranges.html
- three.js forum — InstancedMesh × BatchedMesh: https://discourse.threejs.org/t/how-to-choose-between-instancedmesh-and-batchedmesh/81221
- Wikipedia — Groin vault: https://en.wikipedia.org/wiki/Groin_vault
