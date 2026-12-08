# Versões do app por funcionalidade e importação tolerante (302ª rodada)

Pedidos (verbatim): "Dentro de 'Mapa' (botão no rodapé do app), tem 'Planta baixa' e 'Fotos'. Ao desativar a 'Planta
baixa', não deveria impossibilitar o acesso ao 'Fotos' ('Mapa'->'Fotos'). Deve ser possível apenas exportar o 3D ('Ver
em 3D'), apenas a 'Planta baixa' (2D), apenas o 'Ruidário', apenas o 'vanishCam', sem ter um que 'sempre vai junto'. Ao
importar .json, o app deverá implementar o que conseguir ler naquela versão reduzida em que se encontra." e "Deve ser
possível habilitar/desabilitar o Organizar ('Mapa'->'Organizar'), todas as dependência ativadas para que funcione devem
ser marcadas."

Continuação de `app-modular-exportar-versao.md` (301ª).

## 1. Funcionalidade × infraestrutura

Na 301ª a "Conferência de patrimônios" era obrigatória porque o núcleo (banco, Configurações, Workspace, Tabela…) estava
junto dela. Agora o manifesto (`js/modulos-app.js`) separa:

| Tipo | O que é | Na janela de exportação |
|---|---|---|
| Funcionalidade | Conferência, Planta baixa (2D), Fotos do ambiente, Organizar, Ver em 3D, PCs montáveis, Editor de texto e planilha, Metrô, Render realista, Ruidário, VanishCam | caixa de marcar |
| Interno | `base` (banco IndexedDB, Configurações, Workspace, Console), `configMapa` (dados e configurações do mapa), `motor` (objetos, three.js, modelos) | não aparece; entra sozinho quando alguma funcionalidade marcada precisa dele |
| Apoio | servidor local, mapas de exemplo, pesquisas, ferramentas | caixa de marcar (não muda o que o app faz) |

É o mesmo princípio dos "feature toggles" de longa duração usados para montar edições de um produto: a flag decide o
que existe na edição, e a infraestrutura compartilhada não é uma flag ([Feature toggle — Wikipedia](https://en.wikipedia.org/wiki/Feature_toggle)).

## 2. Dependências: "depende" (todas) e "dependeUm" (qualquer uma)

- `organizar.depende = ['planta', 'fotos']` — marcar o Organizar marca as duas; desmarcar a Planta ou as Fotos tira o
  Organizar (`ModulosApp.resolver` / `semDependentes`).
- `pcs/office/metro.dependeUm = ['ver3d', 'planta']` — os objetos existem tanto na Planta quanto no 3D; basta um.
- `renderRealista.depende = ['ver3d']`.
- Internos: `configMapa` entra com qualquer funcionalidade de mapa; `motor` com Planta, Organizar, 3D e os objetos (as
  Fotos sozinhas não precisam do three.js).

Medido (zip DEFLATE, lendo a pasta em file:///): só Ruidário 3,0 MB → 1,1 MB; só VanishCam 3,4 MB → 1,2 MB; só 3D
27 MB → 8,7 MB; só Planta baixa 27 MB → 8,8 MB; Organizar (+ Planta + Fotos) 28 MB → 9,1 MB.

## 3. Telas e rodapé montados pelo que existe

`js/telas-modulos.js`: cada botão do rodapé declara o módulo de que precisa; `rodape(modo)` filtra, e Ruidário/VanishCam
ganham botão próprio quando a porta de entrada normal deles (o som do 3D / as Fotos) não está na versão. O modo de
operação também é escolhido pelo que existe (`modoValido`): sem a Conferência abre em Mapeamento; sem nenhum dos dois,
em "ferramentas". O botão 🗺️ Mapa sem a Planta baixa abre uma entrada só com mapa atual, 📦 Caixa e 🖼️ Fotos.

CSS: `<html class="sem-<id>">` + `.so-<id> { display:none }` — o HTML é o mesmo em todas as versões; o que é de um
módulo ausente some sem precisar de `if` em cada tela.

## 4. Importar numa versão reduzida: leitor tolerante

Princípio da robustez (Postel): "seja liberal no que aceita". O "Tolerant Reader" aplica isso a dados: o leitor pega só os
campos que entende e ignora o resto, em vez de recusar o documento inteiro
([Tolerant Reader — java-design-patterns](https://java-design-patterns.com/patterns/tolerant-reader/),
[Postel's Law — DEV](https://dev.to/notmattlucas/bulletproof-communication-with-postels-law-iof)).

`js/importar-modulos.js`:

- `filtrar(backup)`: patrimônios ficam se a versão tem Conferência ou algum mapa; mapas se tem Planta, Fotos ou 3D; fotos
  do ambiente se tem algum mapa (só com a Conferência, só as fotos anexadas aos patrimônios); scripts de objetos se tem o
  motor. O que sai vira um aviso ("Ficou de fora: 4 patrimônio(s), 1 mapa(s)") — nada é descartado em silêncio.
- `detectar`: além do backup, reconhece o banco de sons do Ruidário (array `{ nome, p }`) e o projeto do VanishCam
  (`type: 'vanishcam-project'`), que antes caíam como "outro JSON". O banco é mesclado no `localStorage` do Ruidário
  (sem duplicar sons iguais); o projeto abre na tela do VanishCam.
- A janela "Conteúdo identificado" (compactados) usa o mesmo `detectar`.

## 5. Detalhe encontrado nos testes

Abrir uma foto no VanishCam numa versão sem a Planta baixa quebrava: o código estava dentro do `mapview.js`. Saiu para
`js/vanishcam-foto.js`, e o Blob da foto passou a ir como `File` (o leitor de projeto do VanishCam usa `file.name`).

## Fontes

- [Feature toggle — Wikipedia](https://en.wikipedia.org/wiki/Feature_toggle)
- [Tolerant Reader Pattern — java-design-patterns.com](https://java-design-patterns.com/patterns/tolerant-reader/)
- [Bulletproof communication with Postel's law — DEV Community](https://dev.to/notmattlucas/bulletproof-communication-with-postels-law-iof)
- [Postel's Law — Think Insights](https://thinkinsights.net/data-ai/postels-law)
- [Window: showDirectoryPicker() — MDN](https://developer.mozilla.org/en-US/docs/Web/API/Window/showDirectoryPicker)
- [JSZip — generateAsync](https://stuk.github.io/jszip/documentation/api_jszip/generate_async.html)
