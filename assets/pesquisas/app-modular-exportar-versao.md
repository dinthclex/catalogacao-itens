# App modular e "📦 Exportar versão do app" (301ª rodada)

Pedido (verbatim): "O que ainda não é modular no app torne modular primeiro, de modo que continue a funcionar em
'file:///'. Implemente, no app, a capacidade de poder exportar uma versão do app, usando os próprios arquivos, de forma
comprimida. Deve ser possível selecionar funcionalidades do app, por exemplo, todo o app, exceto o acesso a 'Planta
baixa', deste modo todos os arquivos que seriam usados para isso não precisam ser carregados. Se a 'Planta baixa' não
for selecionada, então, o app fica só com o modo de operação 'Conferência de patrimônios', pois o modo de operação
'Mapeamento de ambientes' usa o mapa para isso, o 2D e 3D também ficariam de fora. Só os arquivos necessários devem ser
exportados para que aquelas funcionalidades selecionadas funcionem." Referência: "prompt-IA exportar app.txt".

## O que o prompt de referência propõe e o que foi adaptado

| Prompt de referência | Aqui |
|---|---|
| `AppConfig` com flags booleanas | `js/modulos-app.js` (`ModulosApp.tem(id)`) + `js/funcionalidades-ativas.js` |
| `import()` dinâmico dos módulos ativos | Não funciona em file:/// (módulos ES exigem CORS). A versão exportada simplesmente não tem as tags `<script>` nem os arquivos das funcionalidades desmarcadas — nada delas é carregado. |
| JSZip + `saveAs` (file-saver) | JSZip que já estava em `lib/jszip.min.js`; o download usa `Utils.downloadBlob` (sem dependência nova). |
| GLTFExporter (.glb da cena) | Não incluído: o GLTFExporter não faz parte do three.js global do projeto (seria dependência nova) e o 3D é regenerado a partir do mapa, que já vai no backup .json opcional. |

## Ler os próprios arquivos

- **file:///** — o navegador bloqueia `fetch`/XHR de arquivos locais, então a página não consegue ler o próprio
  código. Saída: pedir a pasta do app uma vez. `window.showDirectoryPicker()` (File System Access API; Chrome/Edge)
  devolve um `FileSystemDirectoryHandle` percorrido com `entries()`/`getFile()`. Sem ela (Firefox/Safari), um
  `<input type="file" webkitdirectory>` entrega todos os `File` com `webkitRelativePath`.
- O app acha a raiz como a pasta (a escolhida ou uma dentro dela) que tem `index.html` junto com `js/modulos-app.js`.
- **http(s)** — `fetch` funciona; a lista dos arquivos vem de `js/lista-arquivos-app.js` (gerada a cada versão),
  já que um servidor estático não lista pastas.

## Compressão

- `generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level }, streamFiles: true }, onUpdate)`:
  nível 6 (normal) ou 9 (máxima), progresso pelo `onUpdate(meta.percent)`.
- Arquivos que já são comprimidos (jpg, png, mp3, glb…) vão com `STORE` (comprimir de novo só gasta tempo).
- Medido: app inteiro 32 MB → 11 MB; só Conferência de patrimônios 3,0 MB → 1,1 MB.

## Módulos (o que se testou separável)

| Funcionalidade | Arquivos | Teste "tudo menos ela" |
|---|---|---|
| Conferência de patrimônios (núcleo) | ~70 scripts (db, tabela, cartões, foto, busca, configurações, Workspace…) | sempre vai |
| Planta baixa | todo o resto do index.html + three.js, modelos, texturas | só núcleo: 0 erros, todas as telas, Workspace, importação |
| PCs montáveis | js/pc/, sistemas simulados, bancada | PC e case viram caixas simples, 0 erros |
| Editor de texto e planilha | js/os-simulators/app-* | folha de papel sem editor, 0 erros |
| Metrô | js/metro/ | 0 erros |
| Render realista | js/render-realista.js (o botão se injeta sozinho) | botão some |
| Ruidário | ruidario/ | botões 🎛️ somem; efeitos de script ficam mudos |
| VanishCam | vanishcam/ | botão de linhas de referência some |

Ficaram dentro da Planta baixa: o modelador 3D (Modeler3D é usado pelo Texto 3D, piso personalizado e malhas
próprias) e a documentação embutida (ObjDocs também é o "estúdio" que desenha as miniaturas no 2D e na galeria).

## Fontes

- MDN — Window: showDirectoryPicker() — https://developer.mozilla.org/en-US/docs/Web/API/Window/showdirectorypicker
- web.dev — How to open a directory — https://web.dev/articles/files/open-a-directory
- Chrome — The File System Access API — https://3-72-0-dot-chrome-apps-doc.appspot.com/file-system-access
- MDN — HTMLInputElement: webkitdirectory — https://developer.mozilla.org/en-US/docs/Web/API/HTMLInputElement/webkitDirectory
- MDN — File: webkitRelativePath — https://developer.mozilla.org/zh-CN/docs/Web/API/File/webkitRelativePath
- JSZip — generateAsync(options[, onUpdate]) — https://cdn.jsdelivr.net/npm/excel-builder@2.0.3/bower_components/jszip/documentation/api_jszip/generate_async.md
- JSZip — tipos (compression, compressionOptions, streamFiles) — https://cdn.jsdelivr.net/npm/jszip@3.10.1/index.d.ts
