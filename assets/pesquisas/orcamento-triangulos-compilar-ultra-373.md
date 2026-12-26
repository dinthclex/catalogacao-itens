# 260 — Orçamento do quadro (objetos, chamadas, triângulos), métrica do dispositivo e o "Compilar" ultraotimizado (373ª rodada)

## O que os arquivos de passos mostraram (IF-mapa, distância e plano de corte em 200 m, no PC do usuário)
- Quadros de 0,7 a 2,6 s ("quadro-lento") com 600–850 chamadas de desenho e ~370 mil triângulos.
- "partesDoQuadro": desenho (Engine3D.render) 16,2 s, dos quais **13,3 s na apresentação** (`_presentFrame`, onde fica o `renderer.render`),
  e só 1,6 s de lógica do quadro (View3D._update). Ou seja: **o gargalo é a placa de vídeo desenhando**, não o JavaScript.
- No F8 do print: "Draw calls: 803" e "Chamadas dos objetos: ~0 de 300 (limite)" → os limites antigos só contavam as peças soltas.
- O arquivo de passos não dizia qual placa o navegador estava usando (agora diz: `diagnostico-placa-de-video` e `placaDeVideo`/`orcamento`
  em cada "fontes da travada").

## Por que os limites de objetos e de chamadas "não eram aplicados"
Os limites (216ª/244ª) cortavam só as peças soltas do mapa. As malhas do 🔥 Assar, o HLOD, as instâncias e o compilado eram "descontados
do quadro anterior" — no IF-mapa quase tudo é assado, então as peças soltas eram ~0 e as 803 chamadas vinham de malhas que nenhum limite
podia esconder. O "Objetos: 2281" do F8 é o que está carregado na cena, não o que foi desenhado.

**Feito:** `js/orcamento-render-373.js` olha, no momento do desenho principal, tudo o que vai ser desenhado e aplica os três limites
("o que chegar primeiro", como no prompt `prompt-IA limite por triângulos.txt`): triângulos primeiro pelo LOD (`lodScale` desce ×0,92 e
sobe ×1,02), chamadas e objetos por importância (tamanho na tela). Medido no IF-mapa (500 × 300, limite de 300 chamadas): 766–832
chamadas → 296.

## Métrica do dispositivo ("cenário vazio")
- Quadro do app com tudo escondido por N segundos (o melhor fps possível naquele aparelho, com tudo o que o app roda).
- Custo de uma chamada de desenho e de mil triângulos medido com cenas de teste num alvo fora da tela, sincronizando com uma leitura de
  1 pixel (o tempo inclui a GPU terminar).
- Sugestão: fps alvo = 75 % do fps vazio (entre 10 e 60); o que sobra do tempo do quadro vai metade para chamadas, metade para triângulos.

**Placa de vídeo:** a extensão `WEBGL_debug_renderer_info` dá `UNMASKED_RENDERER_WEBGL` ("Renderer string of the graphics driver") e pode
ficar indisponível conforme a privacidade do navegador ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/WEBGL_debug_renderer_info)).
O SwiftShader "runs purely on the CPU" ([Chromium — SwiftShader](https://chromium.googlesource.com/chromium/src/+/798e59c5275d4131797e8ea2e96e6c6000256b58/docs/gpu/swiftshader.md));
o Chrome deixou de cair no SwiftShader automaticamente e no Windows o caminho por software passou a ser o WARP
([blink-dev — Intent to Remove: SwiftShader Fallback](https://groups.google.com/a/chromium.org/g/blink-dev/c/yhFguWS_3pM)). O app avisa
quando a placa informada é SwiftShader / WARP / "Microsoft Basic Render" / llvmpipe: nesse caso nenhum limite compensa — é preciso ligar a
aceleração de hardware no navegador.

## O "🏗️ Compilar" ultraotimizado — o que as engines fazem e o que entrou
| Técnica | Fonte | No app |
|---|---|---|
| Fundir malhas estáticas e materiais num "proxy" por região; uma chamada por proxy em vez de uma por peça | Unreal HLOD: "combine pre-existing Static Mesh Actors into a single HLOD Proxy Mesh and Material (with atlased Textures)… reduce draw calls down to one call per Proxy Mesh" ([Epic](https://dev.epicgames.com/documentation/en-us/unreal-engine/hierarchical-level-of-detail-overview-in-unreal-engine)) | já havia (fusão por região de 32 m); agora as malhas fundidas ganham os níveis de ~35 % e ~10 % na hora de compilar (HLOD por região) |
| Assar a oclusão ambiente nos vértices: raios distribuídos no hemisfério da normal; quem bate antes da distância bloqueia | Cesium (glTF-pipeline): "shooting a bunch of rays out in different directions from each point, distributed over a hemisphere"; guardado "on the model's vertices" e misturado à luz no shader; grade uniforme acelera os raios ([Cesium](https://cesium.com/blog/2016/08/08/ambient-occlusion)); vertex AO em 3,43 s para ~800 mil triângulos ([Delt06/vertex-ao](https://github.com/Delt06/vertex-ao)); em three.js: raio de cada vértice e a razão vira a cor do vértice ([three.js forum](https://discourse.threejs.org/t/how-would-i-begin-to-bake-lighting-ao-into-vertex-color-data/48689)) | grade de voxels de 0,5 m das superfícies opacas; 6 raios de AO (2,5 m) + 1 raio para o sol (80 m) por vértice; a cor do vértice escurece |
| Luz/sombra assada no lugar da sombra em tempo real | mesmo tópico do three.js ("bake diffuse… then MeshBasicMaterial") | as malhas compiladas param de projetar/receber sombra; opção de desligar o mapa de sombra enquanto compilado (some a passada extra) |
| Material mais simples onde o pixel custa caro | "o custo extra do shader é proporcional à porcentagem da tela coberta pelo material"; em alguns aparelhos "even MeshStandardMaterial is too expensive to fill the screen" ([three.js forum](https://discourse.threejs.org/t/meshphysicalmaterial-can-i-measure-how-much-more-expensive-it-is/60398)) | MeshStandard → MeshLambert nas malhas compiladas |
| Visibilidade pré-calculada (PVS) | (nota 259 e 354ª) | mantidas as células de 4 m e 1.024 raios × 6 pontos: com 3 m e 2.048 × 8 (920 milhões de raios no IF-mapa) cada célula "via" quase tudo até 250 m e a tabela não coube na memória do navegador de teste; a tabela agora guarda só o que cada célula vê (as 8 vizinhas são juntadas ao entrar na célula) e os resultados dos raios ficam em 16 bits |

## O que estava errado no Compilar (medido no IF-mapa, 500 × 300, do alto)
- **O 3D seguia desenhando durante a compilação**: a cada 0,2 s de trabalho o compilador cedia a vez e o 3D desenhava um quadro de ~1 s —
  só ~17 % do tempo ia para compilar (a etapa de voxels levava minutos). Agora o desenho pausa enquanto compila: voxels em ~12–16 s.
- **O que estava fora da vista ao compilar não era fundido** (o corte por blocos escondia; o compilador achava que estava "escondido por
  outro sistema") e ficava solto; depois, ao aparecer, era desenhado sozinho além da malha compilada.
- **Gravar o mapa desfazia a compilação**: `syncObjectLive` (que só confere se a peça mudou) tirava cada peça conferida da malha compilada —
  7.149 peças "refeitas" logo após compilar; de ~2.200 para ~10.500 chamadas. Agora só sai quem de fato se mexeu.
- **O HLOD dos blocos distantes continuava ligado**: 31 malhas com 412 mil triângulos desenhando de novo, ao longe, o que o compilado já desenha.
- **PCs iguais desenhados um a um**: 48 PCs de laboratório = 912 das ~2.200 chamadas. Agora viram instâncias (945 malhas → 21 chamadas).
- Resultado sem o PVS (para separar o efeito): ~2.430 → ~1.240 chamadas por quadro olhando os blocos do alto.

## Resultado medido (IF-mapa com telhados, 13 h, 500 × 300, distância e corte em 200 m, posição do print do pedido)
| | antes de compilar | compilado (padrões da 373ª) |
|---|---|---|
| chamadas de desenho (parado) | 2.216 | 724 |
| triângulos | 1,58 mi | 0,90 mi |
| fps no navegador de teste (desenho por software) | 2,5 | 4,3 |
- Compilar levou ~13 min no navegador de teste (1 núcleo para os raios: 198 milhões de raios em 6,4 min; luz assada em 2,1 milhões
  de vértices em ~2,5 min). A tabela de visibilidade ocupa 57 MB (antes da 373ª seriam ~200 MB só das listas de cada célula).
- Limites (orçamento unificado): com 300 chamadas → 296–303 chamadas reais (antes 766–832, o limite não agia).

## Limites conhecidos
- A sombra assada vale para a hora do dia em que se compilou; é por vértice (paredes grandes com poucos vértices ficam com sombra "em
  degradê", não com a borda nítida).
- O compilado é refeito a cada abertura (a tabela de visibilidade é guardada; a fusão e a luz assada, não).
