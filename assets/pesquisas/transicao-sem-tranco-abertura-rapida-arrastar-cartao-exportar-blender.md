# 162 — [347ª] Remontar a cena sem tranco, abertura rápida, arrastar botão como cartão, exportar o mapa para o Blender, texturas de blocos

Pesquisa usada na 347ª rodada (v1135). Marcas fictícias; medidas reais; nada de dados pessoais dos mapas do IF.

## 1. Remontar a cena 3D sem tranco (configuração que remonta)

- **Onde está o tranco**: no 1º quadro depois de trocar materiais o three.js compila os programas (shaders) na hora — dezenas a centenas de ms na
  thread principal. `WebGLRenderer.compileAsync(scene, camera)` (three.js r158+) compila antes e devolve uma Promise; com a extensão
  **KHR_parallel_shader_compile** o driver compila em paralelo e o navegador só pergunta se terminou (`COMPLETION_STATUS_KHR`), sem bloquear.
- **Transição**: animações de `opacity`/`transform` rodam no **compositor** (fora da thread principal) — continuam fluidas mesmo com o JavaScript
  ocupado. Por isso a remontagem copia o último quadro (o motor apresenta num canvas 2D, que guarda o quadro), põe por cima e esmaece.
- **Juntar pedidos** (coalescing): várias mudanças seguidas → uma remontagem só (padrão de "debounce/coalesce" de trabalho caro).
- **Varredura em fatias** (time slicing): percorrer a cena com pilha própria e orçamento de ~1 ms por quadro, como o agendador cooperativo do
  React/`requestIdleCallback` — nenhum quadro paga a varredura inteira (a Malha Adaptativa varria tudo a cada 15 s num quadro só).
- **Histerese** na distância de esconder/mostrar peças miúdas (some além de L, volta abaixo de 0,92·L): evita piscar na borda.

Fontes: three.js — WebGLRenderer.compileAsync (https://threejs.org/docs/#api/en/renderers/WebGLRenderer.compileAsync); Khronos —
KHR_parallel_shader_compile (https://registry.khronos.org/webgl/extensions/KHR_parallel_shader_compile/); web.dev — Animations guide / propriedades
que só o compositor anima (https://web.dev/articles/animations-guide); MDN — requestIdleCallback (https://developer.mozilla.org/docs/Web/API/Window/requestIdleCallback).

## 2. Vidro e metais sem tranco

Trocar `transmission`, `side`, `anisotropy`, `clearcoat` ou mapas de um material obriga `needsUpdate` (= novo programa). Solução: **variantes
pré-compiladas** — uma cópia do material por nível, compilada antes com `compileAsync`; trocar de nível é só apontar a malha para a variante.

## 3. Abertura do app: estrutura primeiro, o resto em segundo plano

- **App shell**: desenhar a "casca" (cabeçalho, rodapé, área de conteúdo) na hora e preencher depois. Aqui a casca é um retrato da última sessão
  com os estilos já calculados, dentro de um **Shadow DOM** (isolado: `getElementById`/`querySelector` do documento não enxergam as cópias).
- **Carga ociosa** de arquivos só de dados (`requestIdleCallback` depois da 1ª tela) — o inventário da Documentação (1,5 MB) saiu da fila.
- Limite honesto: os ~720 scripts do app continuam clássicos e em ordem (a ordem importa e `type="module"` quebraria o file:///); o ganho é a
  estrutura visível logo e menos 1,5 MB na abertura, não a abertura inteira em segundo plano.

Fontes: Google — The App Shell Model (https://developer.chrome.com/blog/app-shell); MDN — Using shadow DOM
(https://developer.mozilla.org/docs/Web/API/Web_components/Using_shadow_DOM).

## 4. Segurar e arrastar um botão como cartão

- **Toque longo para arrastar** (iOS/Android): o item "levanta" (aumenta, sombra), deixa um espaço do mesmo tamanho, os vizinhos se afastam; soltar
  fora devolve com animação; o item segue o dedo/cursor **mantendo o ponto onde foi pego**.
- **FLIP** (First, Last, Invert, Play — Paul Lewis): mede as posições antes, muda o DOM, aplica o deslocamento inverso e anima para zero (150 ms,
  como no exemplo `barra-lateral (flipagem)/barra-lateral.html`); durante a animação a troca fica travada (não treme).
- **Pointer Events** cobrem mouse e toque; no toque longo bloquear o menu de contexto; limiar de 8 px separa clique/rolagem de arrasto; Esc cancela.

Fontes: Apple HIG — Drag and drop (https://developer.apple.com/design/human-interface-guidelines/drag-and-drop); Material 3 — Gestures
(https://m3.material.io/foundations/interaction/gestures); Aerotwist — FLIP your animations (https://aerotwist.com/blog/flip-your-animations/);
MDN — Pointer events (https://developer.mozilla.org/docs/Web/API/Pointer_events).

## 5. Exportar o mapa inteiro para o Blender e outros programas

| Formato | Lido por | Observação |
|---|---|---|
| glTF/glb | Blender (importador oficial), SketchUp (extensão), 3ds Max, Unity, Unreal | o mais completo (materiais PBR, hierarquia) |
| OBJ (+MTL) | praticamente todos | malhas e cores simples |
| STL (binário) | Blender, fatiadores 3D, CAD | só a forma (sem cor); eixo Z para cima |
| PLY (binário) | Blender, MeshLab, CloudCompare | cor por vértice |
| DXF (3DFACE) | AutoCAD, BricsCAD, LibreCAD, Revit (importar CAD) | uma camada por material; cor "true color" (código 420) |

Escopos: o mapa inteiro, uma ou várias camadas/pastas (árvore de camadas), os selecionados ou tudo; sem limite de distância de renderização
(o mapa é montado inteiro antes de gerar e depois volta ao normal).

Fontes: Blender Manual — glTF 2.0 (https://docs.blender.org/manual/en/latest/addons/import_export/scene_gltf2.html); Paul Bourke — PLY
(https://paulbourke.net/dataformats/ply/); Autodesk — DXF Reference, 3DFACE (https://help.autodesk.com/view/OARX/2024/ENU/?guid=GUID-747865D5-51F0-45F2-BEFE-9572DBC5B151);
Wikipédia — STL (https://en.wikipedia.org/wiki/STL_(file_format)).

## 6. Blocos e minérios com textura "como na vida real"

- O minério aparece na rocha como **veios e pintas** (carvão preto, hematita/ferro em tons de ferrugem, gema brilhante) — não pinta a face inteira.
  Texturas desenhadas no próprio app (canvas, sem arquivos), em tons de cinza multiplicados pela cor do bloco.
- "Sem texturas" (Configurações 3D) → cada face de uma cor só, como o resto do cenário.

Fonte: Minecraft Wiki — Ore (https://minecraft.wiki/w/Ore) (referência visual de jogo de blocos).

## 7. Mapa "como está" na extensão

Cada malha de cada objeto/porta/janela do 3D vira uma caixa orientada (centro e tamanho da caixa envolvente da geometria, giro em torno do eixo
vertical; peça inclinada → caixa alinhada que a envolve). O visualizador leve já tem resolução adaptativa e nível de detalhe automático (30 fps).
