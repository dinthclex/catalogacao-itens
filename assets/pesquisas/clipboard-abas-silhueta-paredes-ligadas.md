# Pesquisa da 288ª rodada (25/10/2026)

## 1. Copiar e colar entre abas (área de transferência)
- **Escrever**: `navigator.clipboard.writeText(texto)` (assíncrono, pede contexto seguro e gesto do usuário — o Ctrl+C serve). Plano B
  sem permissão: `<textarea>` temporária selecionada + `document.execCommand('copy')` dentro do mesmo gesto.
- **Ler sem pedir permissão**: o evento nativo `paste` traz `event.clipboardData.getData('text/plain')` (e os arquivos/imagens em
  `clipboardData.items`) — diferente de `navigator.clipboard.read()`, que faz o navegador perguntar "permitir colar?".
- **Entre abas da mesma origem**: `localStorage` é compartilhado e o evento `storage` dispara nas OUTRAS abas quando uma delas grava — o
  app usa para avisar "copiado em outra aba" e como reserva quando a área de transferência do sistema estiver bloqueada.
- No app: o Ctrl+C grava um pacote JSON marcado (`catalogacao-clipboard-288`, com carimbo de tempo e id da aba) nos dois lugares; o
  Ctrl+V espera o `paste` (250 ms) e cola o pacote MAIS NOVO; vindo de outra aba, cola como cópia (ids novos) na camada ativa.

## 2. Por que o personagem "pulava" para outro lugar depois do Ctrl+Shift+R
- Sem a opção de guardar a posição, o estado do último "Ver em 3D" vivia só na memória da página; o 3D nascia no personagem 2D, que no Modo
  Navegação é criado no CENTRO do desenho (caixa envolvente) no primeiro quadro — em mapas desenhados mais para o X negativo, x negativo.
- Também encontrado ao testar: objetos devolvidos pelo cache de ajustes não podem ser alterados no lugar — o `setSetting` compara com o
  cache e, se o próprio objeto do cache foi mexido, acha "valor igual" e não grava. Sempre gravar uma cópia.

## 3. Silhueta pontilhada como o contorno simples
- O contorno simples usa `ctx.setLineDash([5, 4])` (traço 5 px, vão 4 px ao longo do caminho). No pós-processamento não há "caminho": a
  borda é achada por dilatação da máscara. O vetor normal da borda é a soma das direções amostradas ponderada pela máscara; a tangente é
  a perpendicular; a posição projetada na tangente (`dot(gl_FragCoord.xy, tangente)`) cresce 1 px por pixel ao longo de uma borda reta —
  `mod(pos, 9) > 5` descarta os vãos, dando os mesmos traços de 5/4 px.
- Parede e pilar caíam no contorno simples (fino, sem a espessura) porque só a malha exata do alvo da mira entrava na máscara; agora entram
  todas as malhas do mesmo elemento (`userData.pick.ref`).

## 4. Hover da parede em toda a área (inclusive curva)
- Teste de ponto dentro de polígono por **paridade (raio)**: um raio horizontal a partir do ponto cruza as arestas; número ímpar de
  cruzamentos = dentro (regra par-ímpar). O polígono da parede é a linha de centro (reta, ou o arco amostrado para a curvatura) deslocada
  ± meia espessura; com a parede fina demais na tela, vale 3 px de folga até a linha de centro.

## 5. Ligações de paredes (vértice, aresta) e confirmação de união
- Cadeia = grafo: vértices EXATAMENTE coincidentes (4 casas) menos as pontas marcadas como desconectadas, mais as ligações de aresta
  (ponta presa a um parâmetro t da linha de centro de outra parede — uma junção em T; quando a parede-alvo muda, a ponta é reposicionada
  em `p = a + t·(b − a)`).

## Fontes
- MDN — Element: paste event: https://www-igm.univ-mlv.fr/~forax/MDN/developer.mozilla.org/en-US/docs/Web/API/Element/paste_event.html
- W3C — Clipboard API and events: https://lists.w3.org/Archives/Public/public-webapps/2010OctDec/att-1067/cbapispec.html
- WebKit — data transfer getData on paste as plain text (teste): https://webkit.googlesource.com/WebKit/+/master/LayoutTests/editing/pasteboard/data-transfer-get-data-on-paste-as-plain-text.html
- MDN — Window: storage event: https://developer.mozilla.org/en-US/docs/Web/Events/storage
- javascript.info — LocalStorage, sessionStorage (evento storage entre abas): https://git.jeena.net/jeena/en.javascript.info/raw/branch/taskui/6-data-storage/02-localstorage/article.md
- Wikipedia — Point in polygon: https://en.wikipedia.org/wiki/Point_in_polygon
- Wikipedia — Even–odd rule: https://en.wikipedia.org/wiki/Even%E2%80%93odd_rule
- arXiv — A Simple and Correct Even-Odd Algorithm for the Point-in-Polygon Problem: https://arxiv.org/pdf/1207.3502
