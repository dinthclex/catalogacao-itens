# Painéis de depuração em programas de 3D, mira nos vãos de parede fundida, modo simples dentro do Ver em 3D e exportação do cenário

**344ª rodada — 14/11/2026.** Nota 158.

## Pedidos (verbatim, 343ª — itens que tinham ficado)

- "No raycaster, em uma parede com porta/janela, a porta/janela deve ser acertada antes da parede. Com duplo clique no objeto 'Porta', ele
  acerta a outra porta atrás (aba L, paredes de painel de fibra/naval). A parede só deve ser acertada quando mirar na parte da parede."
- "Verifique se camadas ocultas com '🧍 Colisão' 'Objetos e paredes ocultos' = 'invisíveis e sem colisão' realmente tiram os objetos do
  processamento."
- "Deve ter um jeito para ajustar o nível de detalhe dos mapas. No 'Ver em 3D', deve ter um modo como 'navegável' e 'extremo' com o mesmo
  ajuste de detalhe." · "No 'Ver em 3D', defina níveis até atingir 30 fps, tão simples quanto as versões da extensão." · "No 'Ver em 3D',
  implemente o que o botão 'Planta' faz na extensão." · "Deve ter um jeito de adicionar os dispositivos (aba 'Dispositivos' da extensão) no
  'Ver em 3D'." · "Os campos e rótulos dos dispositivos devem poder ser definidos em algum painel do app."
- "Deve ser possível exportar o cenário 3D com opções (apenas aba selecionada, apenas o visível, etc.)."
- "No modo debug, deve ter painéis controladores (por prédio, movê-los até entre as camadas). Pesquise painéis de depuração em programas/3D;
  implemente objeto 'painel de depuração' (controles, contagens de objetos por tipo, salas; versão 3D e janela)."

## 1. Painéis de depuração: o que os programas mostram

Aviso: nesta rodada a busca devolveu os endereços abaixo, mas as páginas não puderam ser abertas (limite de leitura de páginas); o resumo é
do que essas ferramentas reconhecidamente oferecem, sem números tirados das páginas.

| Programa | Painel | O que traz |
|---|---|---|
| Unity | janela **Statistics** (Rendering Statistics) da Game view | fps e tempo do quadro, lotes (batches) e chamadas de desenho, triângulos e vértices, resolução, quantos objetos projetam sombra |
| Unreal Engine | comandos de console **stat** (fps, unit, scenerendering) | tempos de jogo/desenho/GPU, chamadas de desenho, primitivas; árvore da cena no Outliner |
| Godot | **Debugger › Monitors** | fps, objetos e nós vivos, memória, chamadas de desenho, vértices |
| three.js | `renderer.info` e o painel stats.js | chamadas, triângulos, geometrias e texturas na memória; fps em gráfico |
| Babylon.js | **Inspector** (debug layer): Scene Explorer + Inspector + Statistics | árvore da cena com liga/desliga por nó, propriedades do selecionado, contadores do quadro |
| Blender | sobreposição **Statistics** + Outliner | objetos, vértices, faces e triângulos da cena/seleção; coleções com olho e restrição de seleção |

O padrão comum tem três partes: (1) **estatísticas do quadro**; (2) **árvore da cena** com contagens e liga/desliga; (3) **inspetor** do que
está selecionado ou na mira. O painel do app segue essa divisão: Quadro · Câmera/Na mira · Prédios (abas e grupos de camadas, com ocultar,
deslocar e trocar de aba) · contagens por tipo e salas. A parte nova em relação a essas ferramentas é o **"escondido na linha da mira"**:
lista as peças que existem na direção da mira mas não estão sendo desenhadas, com o motivo (fundida pelo assador ou cortada por
distância/setor/limite) — é o que falta para diagnosticar casos como o da parede que some atrás do vidro.

## 2. Mira: o vão não é parede (paredes fundidas)

Medido no recorte da aba L do mapa do usuário (24 miras em portas .032–.036 e janelas): **15 erradas antes, 1 depois** (a que tem um armário
na frente da porta). Causa: parede fundida pelo assador sai do desenho e a mira usava a caixa da parede inteira — sem os vãos e com a
espessura padrão —, que começa antes da folha da porta e do vidro; e a porta fundida era testada pela caixa do vão fechado, então com a
folha aberta o raio passava e acertava a porta de trás. Correção: o ponto de entrada do raio na caixa da parede é conferido contra os vãos
das portas/janelas dela (posição ao longo da parede ± largura/2, do peitoril até a altura); porta e janela são testadas pelas malhas
próprias (marco, folha onde estiver, vidro). É a mesma ideia do teste em duas fases das engines: caixa envolvente primeiro, geometria depois.

## 3. Camadas ocultas e processamento

Medido (aba L, 3 camadas ocultas = 281 peças): peça de camada oculta **não existe** no motor 3D (0 nós, 0 malhas, 0 itens de mira, 0 itens
de corte, 0 fundidas) nos dois modos da opção. Com "invisíveis e sem colisão" o chão sob um piso oculto cai de 3,66 m para 0. Furos fechados:
parede oculta não empurrava no modo "só invisíveis" com a colisão lateral ligada; peça oculta por script ainda era acertada pela mira no
modo "Caixa de colisão" com "sem colisão".

## 4. Modo simples dentro do Ver em 3D

O visualizador leve da extensão (caixas, níveis 0–5, automático até 30 fps, corte por andar, Planta, aba Dispositivos) passa a abrir por cima
do Ver em 3D, que fica pausado. A página embutida conversa com o app por `postMessage`: pede e grava o inventário (fica em
`map.inventarioRede344`), as preferências e os campos. Campos: a lista de fábrica (`InventarioRede342.CAMPOS`) aceita rótulos trocados,
campos escondidos e campos próprios (`extra.<chave>`), guardados em `camposDispositivo344` e exportáveis para a extensão.

## 5. Exportar o cenário

Dois formatos abertos: **glTF 2.0 binário (.glb)** — cabeçalho de 12 bytes (`glTF`, versão 2, tamanho), bloco JSON (alinhado a 4 bytes com
espaços) e bloco BIN; um nó por peça, uma primitiva por material, `POSITION` com `min`/`max` — e **Wavefront OBJ + MTL** (`v`, `vn`,
`f a//n`, `usemtl`; `Kd`, `d`). Unidades em metros, Y para cima. Cores do material vão como `baseColorFactor` (convertidas de sRGB para
linear). Texturas de imagem não vão.

## Fontes

- Unity — Rendering Statistics window reference: https://docs.unity3d.com/2023.2/Documentation/Manual/RenderingStatistics.html
- Unity Learn — Working with the Stats Window: https://learn.unity.com/tutorial/working-with-the-stats-window-2019-3?version=2019.4
- Babylon.js — Inspector (pacote @babylonjs/inspector): https://www.npmjs.com/package/@babylonjs/inspector
- Fórum do three.js — "Does three.js has some scene debug mode or plugin like babylon.js debugLayer": https://discourse.threejs.org/t/does-three-js-has-some-scene-debug-mode-or-plugin-like-babylon-js-debuglayer/2713
- Fórum do three.js — "Inspector debug layer in threejs": https://discourse.threejs.org/t/inspector-debug-layer-in-threejs/59340
- Needle Inspector (devtools para three.js): https://needle.tools/needle-inspector-devtools-for-threejs
- Medições desta rodada: testes `mira`, `ocultos`, `simples3d`, `exportar` e `depuracao` no recorte da aba L do mapa do usuário e no exemplo 342.
