# Padrões em camadas e em arquivos separados, prévia selecionável, favoritos do navegador e colar com terreno simplificado (363ª, lote B)

## Padrões do app em camadas (como editores e navegadores fazem)
- Editores como o VS Code guardam as configurações em **camadas**: padrão de fábrica → configurações do usuário → do espaço de trabalho; cada camada só guarda o que mudou e a mais específica vence. Ao apagar a camada, volta a valer a de baixo.
- No app: fábrica = o que está no código; **padrões do app** = js/padroes/*.js; **do aparelho** = o que a pessoa mudou (IndexedDB e localStorage). Uma opção ausente no aparelho vale o padrão; o que a pessoa mudou continua dela.
- Arquivos separados por parte (Configurações do app, 2D, 3D, Planta baixa inteira, Ver em 3D inteiro) evitam que definir uma parte sobrescreva a outra — o problema relatado com o arquivo único padroes-app.js.
- "Apague tudo a partir daqui para baixo": cada arquivo começa com a definição de fábrica (vazia) e só depois do comentário vem o que foi definido; o JavaScript executa em ordem, então a última atribuição vence. Apagar o final = fábrica, sem precisar dos arquivos originais.
- Personalizações de tela (posições de botões, barras, janelas) ficam no localStorage. Para separar "da Planta baixa" de "do Ver em 3D", o app anota em que tela cada chave foi gravada (envoltório de Storage.prototype.setItem); as chaves antigas são reconhecidas pelo nome. Dados (mapas, itens, cópias, caches) nunca entram.

## Texto selecionável com cadeado
- `user-select: none` no contêiner e `user-select: text` só na prévia: a prévia continua selecionável com o cadeado fechado (padrão), como pedido. Campos de formulário não são afetados por `user-select`.
- Filtro por tipo num menu suspenso com caixas de marcar (padrão de "filtros de faceta"): não polui a janela e o rótulo mostra quantos tipos estão marcados (ex.: "🏷️ Tipos (1/2)").

## Barra de favoritos
- Navegadores mostram a barra de favoritos logo abaixo da barra de endereço, com ícone + nome curto; o primeiro item costuma ser o buscador. Nos 3 sistemas simulados o navegador é o mesmo programa (com o tema de cada sistema), então a barra vale para todos.
- O 🐞 Console abria uma faixa vazia (0 px de altura), parecendo não funcionar: agora registra a navegação e diz quando não há mensagens.

## ↶/↷ "sempre visíveis"
- Elementos com `position: fixed` competem pelo `z-index`; telas cheias do app (visualizador de fotos, 3D) usam valores altos. O app confere o ponto onde os botões estão (`document.elementFromPoint`) e, se algo que não é uma janela de diálogo os cobre, sobe o z-index deles. Na tela cheia do navegador (Fullscreen API) só o elemento em tela cheia e os filhos aparecem: os botões passam a ser filhos dele.

## Configurações do app vazias no 3D
- A tela é montada depois de ler o IndexedDB; transações de escrita grandes (gravação do mapa) atrasam as leituras. Mostrar um estado de "carregando" na hora, com tempo-limite e "tentar de novo", é o padrão recomendado de UX para carregamentos que podem demorar.

## Copiar/colar com terreno
- Simplificado para o modelo de "modificador de colar" (como Ctrl+Shift+V = colar sem formatação nos editores): Ctrl+Alt+V = colar com as escavações e os blocos; ou a opção ⛰️ ligada faz o Ctrl+V comum levar o terreno. Sem âncora, sem painel. O terreno colado acompanha os objetos colados enquanto estão selecionados (escavações em passos de uma célula da grade).

Fontes: VS Code — User and Workspace Settings (code.visualstudio.com/docs/getstarted/settings); MDN — user-select (developer.mozilla.org/docs/Web/CSS/user-select); MDN — Document.elementFromPoint; MDN — Fullscreen API; MDN — Storage.setItem; Nielsen Norman Group — Progress indicators (nngroup.com/articles/progress-indicators).
