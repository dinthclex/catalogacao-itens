# Configurações, log de eventos sem limite, vanishCam por foto, apoio na laje, demonstrações, curvas do trilho e o Anotador (312ª rodada)

## 1. Configurações do app

- **Texto do topo:** dizia "v564 · 18/09/2026", porque os dois valores (`Utils.APP_VERSION` e `APP_LAST_UPDATE`, em js/utils.js) eram mantidos à mão e tinham parado de ser atualizados. Agora mostram **v1095 · 31/10/2026 (312ª rodada)**. A atualização deles entra na lista de cada rodada, junto com o `CACHE_VERSION` do sw.js.
- **🔒/🔓 Cadeado da seleção de texto**, no cabeçalho, ao lado de "Redefinir padrões":
  - funciona do mesmo jeito que o das Configurações 3D;
  - fechado (padrão), nada é selecionável, menos os campos de digitar;
  - aberto, tudo fica selecionável;
  - usa a propriedade CSS `user-select` na raiz `.settings-raiz`;
  - a escolha fica guardada no aparelho (`configAppTextoSelecionavel`).
- **⏺ Gravador de passos — mapa embutido:** a nova opção "Incluir o mapa em uso, embutido no JSON" junta ao arquivo o campo `mapaEmbutido`, no formato `{ versao, exportadoEm, origem, maps: [mapa] }` (o mesmo de "Exportar mapa").
  - O mapa é o do 3D aberto; se não houver, o do 2D; se também não houver, o mapa atual.
  - Fotos de ambiente não vão, para o arquivo não ficar enorme.

## 2. Log de eventos sem limite (IndexedDB)

- **Antes:** o log ficava no **localStorage** (`catalogo_eventlog_v1`), com no máximo **500** entradas. As mais antigas saíam.
- **Agora:** o log tem um banco IndexedDB próprio, separado do banco do catálogo: `catalogo-eventlog`, store `eventos`, chave autoincremento, índices `ts` e `tipo`.
  - Não há limite de quantidade.
  - A gravação é feita em lote: uma transação a cada 250 ms e também ao esconder ou fechar a página.
  - As entradas antigas do localStorage são migradas uma vez.
  - O log registra sozinho a abertura do app, os erros de JavaScript não tratados, as promessas rejeitadas e as falhas de carregamento. Para que um laço de erros não encha o disco, são no máximo 200 erros automáticos por sessão.
  - Se o navegador não tiver IndexedDB, o log volta para o localStorage, como antes.
- **Janela do log:**
  - carrega em páginas de 300 registros, do mais novo para o mais antigo, com um cursor `prev`;
  - tem "Carregar mais";
  - filtra por texto e por tipo direto no banco;
  - baixa o log inteiro em .TXT ou .JSON.

## 3. vanishCam guardado em cada foto

- **Antes:** só os parâmetros da câmera (`mapaVanishCam`) iam para a foto. Os pontos de fuga, os eixos e o resto do trabalho ficavam só na memória da última foto aberta. Abrir a foto A, depois a B e depois a A de novo começava a A do zero.
- **Agora:** o "✅ Concluir" guarda também o projeto inteiro do vanishCam (`serializeProject()` da própria pasta vanishcam, sem a imagem) em `mapaVanishCamProjeto`.
  - Numa 📷 Câmera do mapa, o campo é `vanishCamProjeto`.
  - Ao reabrir a foto, o projeto é carregado com `loadProjectData()` e a imagem da própria foto.
  - O .json da foto (⬇️) leva os dois campos.
- **Sem a pasta vanishcam:** o app não trava. Aparece o aviso de sempre, e os dados já guardados na foto continuam intactos.

## 4. Mobília do andar de cima aparecendo no teto (apoio na laje)

- **Causa, no exemplo da 311ª:**
  - o andar N começa em N × `alturaPiso`, que é 2,8 m;
  - a laje do 1º andar é um objeto `piso` do térreo, de 2,88 a 3,0 m, e as paredes têm 3 m;
  - a mobília do 1º andar nascia em 2,8 m, enterrada 20 cm na laje, e os 8 cm de baixo apareciam no teto do térreo;
  - o empilhamento automático só olha o mesmo andar, e a espessura da laje não contava.
- **Correção, `Mapping.apoioLaje`:** uma laje (tipo `piso` ou `laje`, com 3 cm ou mais de espessura) serve de chão para qualquer objeto de qualquer andar que cumpra duas condições:
  - a base dele cai dentro da espessura da laje, ou até 15 cm abaixo;
  - ele passa do topo da laje. Por isso a luminária pendurada embaixo não sobe.

  Esse objeto sobe até o topo da laje, e o que está apoiado nele sobe junto, até 3 níveis (por exemplo, mesa → monitor).
  - Vale no desenho 3D (`Engine3D._liftLaje` nas 5 contas de altura de objeto, no robô e na rede).
  - Vale também no chão do personagem (`alturaDoPiso`).
  - Os dados do mapa (`elevacao`) não mudam.
- **Medido no mapa 311:** mesas, cadeiras e armários do 1º andar passaram de 2,80 m para 3,00 m; a laje vai de 2,88 a 3,00 m.

## 5. Mapa 2D: trajeto do Diretor e legenda

- **Botões no canto do 2D:**
  - **🛤️ Tour** e **〰️ Diretor** ligam e desligam o trilho do tour e o trajeto do filme;
  - o estado fica gravado no mapa;
  - antes, o trajeto do filme só era calculado com o 3D aberto, e agora o 2D calcula sozinho.
- **Legenda das cores:**
  - passou a ser desenhada depois das réguas, por um novo gancho, `Desenho2DTopo`;
  - fica logo à direita delas;
  - inclui as cores dos tipos de tomada do trajeto do filme;
  - **causa do problema:** a régua tem 22 px fixos, e com o zoom do navegador abaixo de 100 % a legenda, medida em px × devicePixelRatio, caía embaixo dela.

## 6. 🎬 Demonstrações

- **Lista de demonstrações:**
  - o prédio de 2 andares passo a passo;
  - **5 mapas novos** em assets/demos (.js carregado por `<script>`, que funciona em file:///):
    - casa térrea com quintal;
    - escritório open space;
    - praça com quiosques;
    - galpão de oficina com mezanino;
    - sobrado de 3 andares;
  - os exemplos de assets/exemplos, lidos com fetch ou XHR; se o navegador bloquear, abre o seletor de arquivo;
  - os mapas salvos;
  - um .json do computador.
- **Como mostrar:** construção em cenas (com ou sem o passeio), despejo rápido ou tour.
- **"Ficar no mapa da demonstração ao terminar"** (desmarcado por padrão):
  - desmarcado, o app espera o fim (o selo "Tocando agora" some, inclusive pelo ⏹), volta ao mapa e à posição de antes, e apaga o mapa temporário;
  - marcado, fica no mapa da demonstração, que entra na lista de mapas;
  - um mapa seu nunca é apagado.

## 7. Diretor: borracha, curva final, modos de curva, Saída e Delete

- **🧽 Borracha:**
  - no 2D, clique ou arraste por cima dos pontos para apagá-los;
  - no 3D, clique na esfera.
- **Curva final e fantasma:** a curva final (linha cheia) é desenhada sobre o traçado reto, que aparece pontilhado como fantasma, no 2D e no 3D (`LineDashedMaterial`).
- **Modos da curva (`CurvaTrilho.densificar`):**
  - **suave:** Catmull-Rom centrípeta, o de sempre; passa pelos pontos;
  - **só nos cantos:** retas com os cantos arredondados por uma Bézier quadrática de raio configurável, como o "fillet" de uma polilinha; trechos longos ficam retos;
  - **bem macia:** B-spline quadrática pelos pontos médios; passa perto dos pontos;
  - **sem curva:** o traçado reto.

  O modo vale no voo do tour e nos trilhos das animações, e fica salvo no trajeto (`suave`, `raio`).
- **Saída:** cada tomada ganhou "Saída" (corte, fade para o preto, fade para o branco) com a sua duração. Ela aparece no filme, na renderização e como um triângulo no fim do clipe.
- **Delete:** se o último clique foi na janela do Diretor e há tomadas selecionadas, Delete ou Backspace apaga as tomadas, em qualquer foco, menos quando se digita num campo.
  - Antes, só funcionava com o foco no canvas da linha do tempo.

## 8. 🗒️ Anotador (simulador de PCs)

- **O que é:** substitui o "Bloco de notas" dos 3 sistemas, com a mesma chave `bloco`, então os .txt continuam abrindo nele.
- **Menus e atalhos, como os do bloco de notas do Windows:**
  - **Arquivo:** Novo (Ctrl+N), Nova janela (Ctrl+Shift+N), Abrir (Ctrl+O), Salvar (Ctrl+S), Salvar como (Ctrl+Shift+S), Configurar página, Imprimir (Ctrl+P), Sair;
  - **Editar:** Desfazer (Ctrl+Z), Recortar, Copiar, Colar, Excluir (Del), Buscar com o Buscador (Ctrl+E — no Windows é "Pesquisar com o Bing"; aqui abre o Navegador do simulador em www.buscador.com), Localizar (Ctrl+F), Localizar próxima e anterior (F3 e Shift+F3), Substituir (Ctrl+H), Ir para (Ctrl+G), Selecionar tudo (Ctrl+A), Hora/data (F5);
  - **Formatar:** Quebra automática de linha, Fonte;
  - **Exibir:** Zoom (Ctrl+Mais, Ctrl+Menos, Ctrl+0), Barra de status;
  - **Ajuda:** Exibir ajuda (F1), Enviar comentários, Sobre o Anotador.
- **Outros comportamentos:**
  - pergunta se quer salvar antes de perder alterações;
  - o título mostra "*" quando há alterações;
  - o fim de linha é CRLF no Vitral e LF nos outros sistemas.

## Fontes

- Pesquisar na web a partir do Bloco de notas (Ctrl+E): https://onmsft.com/how-to/how-to-search-the-web-with-bing-in-notepad/
- Atalhos do Bloco de notas: https://web.tecnico.ulisboa.pt/~rui.duarte/weboasis/text/notepad/keyboard-shortcuts.html
- Menu Editar do Bloco de notas: https://www.webbie.org.uk/thunder/Help/_Microsoft/_Microsoft_Applications/_NotePad/NotePad_MB_Edit.htm
- IndexedDB — IDBObjectStore.openCursor (direção `prev`): https://ligm.univ-eiffel.fr/~forax/MDN/developer.mozilla.org/en-US/docs/Web/API/IDBObjectStore/openCursor.html
- CSS `user-select` (MDN): https://developer.mozilla.org/es/docs/Web/CSS/user-select
- Blender — Fillet Curve Node (cantos arredondados de uma polilinha): https://docs.blender.org/manual/en/4.1/modeling/geometry_nodes/curve/operations/fillet_curve.html
- Sverchok — Fillet Polyline: https://nortikin.github.io/sverchok/docs/_sources/nodes/curve/fillet_polyline.rst.txt
- Curvas B-spline (linear, quadrática, cúbica): https://www-old.cs.utah.edu/gdc/projects/alpha1/help/man/html/shape_edit/curves.html
