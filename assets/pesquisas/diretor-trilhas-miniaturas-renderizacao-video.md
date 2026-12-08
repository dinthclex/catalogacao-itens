# Diretor do "Tour pelo mapa" como um editor de vídeo (trilhas, cenas, miniaturas, cursor só na régua), renderização do filme em alta qualidade e pinça com "Mover tudo junto" (309ª rodada)

## 1. O problema do cursor ("traço do quadro atual")

A linha do tempo antiga era HTML dentro de uma caixa com rolagem nativa (`overflow-x:auto`). O mesmo arraste servia para três coisas:

- mover o cursor;
- selecionar a tomada;
- e, pelo navegador, rolar a caixa (seleção de texto e arrastar perto da borda).

Por isso o cursor às vezes não andava e a rolagem ia junto.

**Como os editores separam os gestos:**

- **Blender (Video Sequencer):** o quadro atual é mudado segurando o botão esquerdo na *área de arrastar o tempo*, a faixa de cima da linha do tempo. Ctrl encaixa o cursor nas bordas das faixas. As setas andam um quadro, e Shift+setas vão ao início ou ao fim.
  - Navegação: botão do meio arrasta a vista; roda dá zoom; Ctrl+roda rola na horizontal; Shift+roda rola na vertical; as barras de rolagem também servem; Home ajusta tudo na tela.
- **Kdenlive:** clicar/arrastar na régua move o cursor (que pode encaixar nos pontos de encaixe). Os clipes são arrastados na mesma trilha ou para outra trilha. Com o encaixe ligado, a borda de um clipe gruda na borda do outro (ou no cursor e nos marcadores), "sem espaço e sem sobreposição".

**No app (309ª):** a linha do tempo é um `<canvas>` com rolagem própria e um lugar para cada gesto.

| Onde | Gesto | Faz |
|---|---|---|
| Régua (faixa de cima) | clicar/arrastar | só o cursor (Ctrl encaixa nas bordas; sem Ctrl, na grade de quadros) |
| Tomada | arrastar | move no tempo e entre trilhas; bordas = aparar; Shift = soma à seleção |
| Vazio das trilhas | arrastar | retângulo de seleção |
| Barra embaixo/à direita | arrastar | rola |
| Roda / Shift+roda / Ctrl+roda | — | rola / rola as trilhas / zoom no ponteiro |
| Botão do meio | arrastar | arrasta a vista |

A vista só anda sozinha quando se arrasta algo PARA FORA da borda, de propósito. A roda segue o costume dos navegadores (rola), e o zoom fica no Ctrl+roda; no Blender a roda dá zoom.

## 2. Trilhas, cenas e reposicionar tomadas

- **Canais/trilhas:** no Blender, cada faixa está num canal, e os canais de número maior ficam por cima. Os canais podem ser silenciados (*mute*) e travados (*lock*).
  - No app: trilhas de câmera V1, V2… (a de cima vence onde houver duas tomadas no mesmo instante; buraco = tela preta) e trilhas de texto T1… para as faixas de **letreiro** (como as faixas de texto do Blender). Cada trilha tem 👁 silenciar, 🔒 travar e renomear (duplo clique).
- **Sobreposição:** o Blender move a faixa que cairia em cima de outra para um canal livre; o Kdenlive tem os modos normal, sobrescrever e inserir.
  - No app: a tomada que cai em cima de outra na mesma trilha sobe para a próxima trilha livre do mesmo tipo (criada, se preciso).
- **Cenas:** as *meta-faixas* do Blender agrupam várias faixas para movê-las juntas.
  - No app: a faixa "🎬 Cenas" tem blocos nomeados e coloridos. Arrastar a cena leva junto as tomadas que começam dentro dela (as de trilhas travadas ficam), e as bordas aparam o intervalo.
  - Botões: "▶ Tocar a cena", "🎞️ Renderizar a cena" e "☑ Selecionar as tomadas".
- **Outros:** encaixe 🧲 (bordas, cursor, cenas, início e grade de quadros; Ctrl inverte), dividir no cursor (K, como a lâmina do Blender), duplicar (Ctrl+D), apagar, silenciar a tomada (M) e Desfazer/Refazer do app em cada edição.
- **Filmes antigos:** viram a trilha V1 com as tomadas em sequência — o mesmo filme.

## 3. Miniaturas dos quadros nas trilhas

O Blender 3.0 passou a mostrar miniaturas dos quadros dentro das faixas de vídeo.

No app, as tomadas de câmera mostram miniaturas lado a lado; cada uma é a pose do meio daquele pedaço. Elas são renderizadas aos poucos (até 4 a cada 70 ms, parando enquanto o filme toca ou renderiza) com uma câmera à parte no renderizador do 3D, então a vista principal não se mexe. Ficam na memória enquanto a tomada não muda, e o tempo é arredondado em potências de 2 para servir em vários zooms. 🖼️ liga/desliga.

## 4. Renderização em alta qualidade ("mesmo que demore")

- **Por que a gravação antiga não servia:** o MediaRecorder grava a tela em tempo real. A resolução é a da janela, e se o 3D cai de qps o vídeo cai junto.
- **Como os renderizadores fazem:** o Blender renderiza quadro a quadro na hora exata de cada quadro. Para trabalhos finais, os guias recomendam uma **sequência de PNG**, porque:
  - não tem perdas;
  - o que já foi feito sobrevive a uma queda;
  - cada quadro pode ser trocado depois.

  Os mesmos guias explicam o desfoque de movimento por obturador (0,5 = 180° é o padrão) com mais "passos" para movimentos rápidos, e a escolha dos qps pelo destino (24 cinema, 25 PAL, 30 web, 60 jogos).
- **WebCodecs:** o `VideoEncoder` recebe cada `VideoFrame` criado de um canvas com o carimbo de tempo em microssegundos (`i·10⁶/qps`).
  - Primeiro quadro como quadro-chave e um a cada 30–60 quadros.
  - Controlar a fila (`encodeQueueSize`) e fechar cada quadro depois de codificar.
  - `flush()` no fim.
  - O empacotamento em arquivo (muxer) fica com a aplicação.

**No app** (🎞️ Renderizar…, js/cinema-render-video.js):

1. o tempo do filme para (`CinemaTour.CT.offline`); cada quadro põe a câmera na pose exata e espera *N* quadros do 3D (mais no início e em cada corte), para os interiores, níveis de detalhe e texturas carregarem;
2. **superamostragem** 1×, 1,5×, 2× ou 3×: o 3D desenha maior (`Engine3D.setCustomRes3D`) e o quadro é reduzido com suavização alta;
3. **desfoque de movimento** com 2–16 amostras dentro do obturador (% do quadro), somadas em ponto flutuante;
4. tarjas, letreiros e transições do instante exato por cima;
5. **formatos**, sem bibliotecas (o empacotamento foi escrito aqui):
   - MP4 (H.264: `ftyp`/`moov` com `stts`/`stss`/`stsz`/`co64`/`avcC`, depois `mdat`);
   - WebM (VP9/VP8: EBML com SeekHead, Info, Tracks, Clusters e Cues);
   - sequência de PNG num .zip sem compressão (CRC-32).
6. As opções adaptativas do 3D e o limite de qps ficam desligados durante a renderização; a distância de renderização e o LOD de objetos pequenos são escolhidos ali. Tudo volta ao fim.
7. A janela de progresso mostra a prévia, quadros por segundo da renderização e o tempo que falta. Esc ou "Cancelar" para.

**Conferido com o ffprobe/ffmpeg** num trecho de 1,5 s a 24 qps:

| Formato | Codec | Quadros | Duração | Decodifica |
|---|---|---|---|---|
| MP4 | h264 | 36 | 1,500 s | sem erros |
| WebM | vp9 (com desfoque de 3 amostras) | 36 | 1,4997 s | sem erros |
| ZIP | PNG | 36 arquivos | — | `unzip -t` sem erros |

## 5. Pinça de dois dedos com "Mover tudo junto"

- Com um dedo, o arraste continua movendo tudo.
- O 1º dedo agora também entra na lista de toques do zoom do mapa (`_toquesPan309`), sem começar a deslocar a vista.
- Quando o 2º dedo chega, o "mover tudo" daquele toque é desfeito (tudo volta para onde estava, sem histórico) e a pinça dá o zoom de sempre.
- Medido: 1 dedo moveu a mesa 1 m; 2 dedos: zoom 60 → 178 e a mesa ficou parada. Antes, a mesa ia para −3 m e o zoom não mudava.

## Fontes

- Blender Manual — Sequencer › Navigating (área de arrastar o tempo, Ctrl encaixa, roda/Ctrl/Shift, Home): https://docs.blender.org/manual/en/2.91/video_editing/sequencer/navigating.html
- Blender Manual — Video Sequencer (faixas, edição, travar/silenciar, encaixe, meta-faixas): https://docs.blender.org/manual/en/3.1/video_editing/sequencer/index.html
- Blender — commit "VSE strip thumbnails" (miniaturas nas faixas): https://developer.blender.org/rB997b5fe45dab8bd0e2976c8b673e56266134fc80
- Kdenlive — Editing (encaixe entre clipes, mover entre trilhas, cursor na régua): https://docs.kdenlive.org/en/cutting_and_assembling/editing.html
- Kdenlive — Snap playhead to snap points when dragging in ruler: https://invent.kde.org/multimedia/kdenlive/-/merge_requests/859
- MDN — Using the WebCodecs API (VideoFrame com timestamp, VideoEncoder, quadros-chave, encodeQueueSize, flush): https://developer.mozilla.org/en-US/docs/Web/API/WebCodecs_API/Using_the_WebCodecs_API
- Super Renders Farm — Blender render animation guide (sequência de PNG, qps, desfoque de movimento por obturador): https://www.superrendersfarm.com/article/blender-render-animation-complete-guide
