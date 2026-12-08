# 164 — [349ª] Arrastar sem vai-e-vem, planta por andar com raio vertical, sistemas em segundo plano, página interativa independente, construtor de extensões

Pesquisa usada na 349ª rodada (v1137). Marcas fictícias; medidas reais; normas brasileiras quando existem.

## 1. Reordenar arrastando sem os itens "dançarem"

- Bibliotecas de arrastar-e-ordenar tratam o vai-e-vem com **limiar de troca** e **direção**: a troca só acontece quando o ponteiro passa de uma
  fração do item-alvo, e não volta enquanto ele não sair dessa faixa (histerese).
- A técnica FLIP anima com `transform`; por isso, **medir os itens durante a animação** devolve posições "no meio do caminho". A medida para
  decidir o lugar tem de ser a de layout: `getBoundingClientRect()` menos a translação da matriz de `getComputedStyle(el).transform`.
- No app: lugar pelos centros dos vizinhos medidos sem a transformação; nada muda com o ponteiro sobre a própria vaga de destino; depois de uma
  troca, só outra se o ponteiro andar 4 px; a trava dura até a animação terminar de verdade (conta a partir do 1º quadro dela, não do pedido).
- Um lugar logo antes/depois da vaga de origem é o próprio lugar de origem (a ordem não muda): não se mostra destino.

Fontes: SortableJS — Swap Thresholds and Direction (https://github.com/SortableJS/sortablejs/wiki/Swap-Thresholds-and-Direction);
MDN — DOMMatrixReadOnly (https://developer.mozilla.org/docs/Web/API/DOMMatrixReadOnly); MDN — Element.getBoundingClientRect
(https://developer.mozilla.org/docs/Web/API/Element/getBoundingClientRect).

## 2. Planta por andar: altura do corte e de onde vêm os andares

- A ABNT NBR 6492 (representação de projetos de arquitetura) define a planta como a vista superior do plano secante horizontal a
  **aproximadamente 1,50 m do piso** de referência. No app o corte padrão ficou a **2,20 m do piso do andar**, de propósito mais alto: assim as
  portas (2,10 m) e a mobília alta aparecem inteiras e somem a laje, o forro e as vigas; o campo "Corte a … m do piso" aceita 1,50 m.
- Andares "pelas Configurações 2D" = n × altura do andar (igual para todos). Em prédio real o pé-direito muda de andar para andar (no IF-mapa o
  piso do 2º andar fica a 3,66 m, e a altura configurada era 2,80 m), por isso o **raio vertical**: um raio de cima para baixo num ponto
  escolhido; cada face virada para cima de piso/laje/chão que ele atravessa é o piso de um andar (three.js `Raycaster.intersectObjects`, com
  a normal da face levada ao mundo). Camadas do mesmo piso a menos de 0,60 m contam uma vez.
- Último andar (sem piso acima): média dos demais arredondada a centímetros (padrão) ou a altura das Configurações 2D.
- Plano de corte global do three.js (`renderer.clippingPlanes`): corta tudo o que está acima da cota sem mexer nas malhas.

Fontes: ABNT NBR 6492 (cópia de estudo: https://arquivos.ufrrj.br/arquivos/2021103028882828758439fd707c0a63a/NBR_6492_2021.pdf);
IFSC — aula de planta baixa (https://wiki.ifsc.edu.br/images/6/6f/ARU_PB_aula_06_planta_baixa.pdf); three.js — Raycaster
(https://threejs.org/docs/#api/en/core/Raycaster); three.js — WebGLRenderer.clippingPlanes
(https://threejs.org/docs/#api/en/renderers/WebGLRenderer.clippingPlanes).

## 3. Sistemas em segundo plano: o que roda sozinho e como parar

- Medido no app (mapa pequeno, parado): **150 arquivos ligam 198 temporizadores** (`setInterval`) e 6 laços de quadro
  (`requestAnimationFrame`); cerca de 250 chamadas por segundo que não são desenho.
- Um único ponto de controle: embrulhar `setInterval` e `requestAnimationFrame` antes de qualquer outro script, anotar o arquivo de origem pela
  pilha (`new Error().stack`, com `Error.stackTraceLimit` curto para custar pouco) e agrupar os arquivos em sistemas. Desligado: o temporizador
  não chama a função; o laço de quadros fica estacionado e volta ao religar. O desenho (2D e 3D) fica fora da lista.
- Os sistemas até agora: ⚡ elétrica; 🖥️ PCs, impressoras e rede simulada; 🕐 relógio do mundo, clima e som ambiente; 🎬 scripts, automações e
  robôs; 🌿 natureza, bichos e personagens; 📺 objetos com funcionamento próprio; 📈 medidores e ajustes automáticos de desempenho; 💾 vigias
  de dados; 🧩 montadores da interface.

Fontes: MDN — setInterval (https://developer.mozilla.org/docs/Web/API/Window/setInterval); MDN — requestAnimationFrame
(https://developer.mozilla.org/docs/Web/API/Window/requestAnimationFrame); V8 — Stack trace API (https://v8.dev/docs/stack-trace-api).

## 4. Página interativa independente (modo estudo exportado)

- Para ser "igual ao app", a página leva o próprio programa: o index.html do app com os mesmos scripts, mais um lançador que roda primeiro,
  abre só o estudo e isola os dados (armazenamento em memória; bancos IndexedDB com sufixo próprio; sem service worker).
- Arquivo único: os scripts entram no HTML. Dentro de `<script>`, `</script` fecha a tag e `<!--` seguido de `<script` muda o modo de leitura
  do HTML (o `</script>` seguinte deixa de fechar); por isso o texto embutido troca `</script` por `<\/script` e `<!--` por `<\!--`.
  Arquivos pedidos em tempo de execução (scripts carregados depois, imagens) são servidos por endereços `blob:` criados do que veio embutido.
- Em file:/// a página não pode ler os próprios arquivos; o app pede a pasta dele uma vez (seletor de pasta) e copia de lá.

Fontes: WHATWG HTML — Restrictions for contents of script elements / tokenização (https://html.spec.whatwg.org/parsing.html);
MDN — URL.createObjectURL (https://developer.mozilla.org/docs/Web/API/URL/createObjectURL_static); MDN — showDirectoryPicker
(https://developer.mozilla.org/docs/Web/API/Window/showDirectoryPicker).

## 5. Extensões: configuração em arquivo, mapa por instituto, Google Maps opcional, detalhe × fluidez

- Extensão Manifest V3 não aceita script embutido nem `eval`; a configuração vai num arquivo .js da própria extensão (config-assistente.js)
  e os mapas de outros institutos são carregados por `<script src>` criado na hora (mesma origem da extensão).
- Google Maps sem chave de API: endereço universal `https://www.google.com/maps/search/?api=1&query=<lat>,<lng>` (ou o endereço por extenso).
  É opcional e precisa de internet; o padrão do assistente é só local.
- Transição "no mesmo cenário": em vez de trocar o estado do corte de uma vez, a cota do corte é interpolada junto com a câmera.
- Detalhe × fluidez: uma barra única escolhe o par (nível de detalhe, raio do detalhe); "detalhar ao parar" refaz o quadro com o máximo
  0,35 s depois de a câmera parar (refino progressivo).

Fontes: Chrome para desenvolvedores — Manifest V3, política de segurança de conteúdo
(https://developer.chrome.com/docs/extensions/reference/manifest/content-security-policy); Google — Maps URLs
(https://developers.google.com/maps/documentation/urls/get-started).
