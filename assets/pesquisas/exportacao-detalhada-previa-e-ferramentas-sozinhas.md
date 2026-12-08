# Exportação detalhada com pré-visualização, ferramentas sozinhas e Configurações por módulo (303ª rodada)

Pedidos (verbatim):
- "Se deixar marcado só o 'VanishCam', após exportar e acessar, fica uma tarja azul com o nome vanishCam na parte de baixo
  da tela. As opções das 'configurações do app' devem ser de acordo com os recursos disponíveis também. [...] as
  'configurações do app' devem ser ajustadas para ter 'configurações do app' de acordo com o que tem disponível de recursos."
- "Especialmente sobre os recursos que podem funcionar de forma independente do app como um todo, há dois que são o
  'vanishCam' e o 'Ruidário', deve ter uma subopção para poder ser só eles ou como sendo parte do app (com o cabeçalho do app)."
- "Ao exportar uma versão do app, deixando marcado apenas 'Fotos do ambiente' e 'VanishCam', a parte de seleção de mapa ficou
  sem o estilo e botões que tem. Não dá acesso a 'Planta baixa', porém dá acesso a 'Fotos', que está ligada a um mapa/ambiente."
- "Sobre poder exportar uma versão do app, deve haver a versão simples (que é a atual) e a versão detalhada (em que se pode
  ativar/desativar todos os botões de todas as telas do app e poder ter uma pré-visualização de como vai ficar o app com o que
  foi marcado, ou seja, como aparecerá na tela ao ser carregado no navegador)."

Continuação de `versoes-por-funcionalidade-e-importacao-tolerante.md` (302ª).

## 1. Pré-visualização: o próprio app num iframe

Desenhar uma "maquete" das telas ficaria diferente do app de verdade a cada rodada. A prévia é o próprio `index.html` num
`<iframe>`, com `?previaExportacao=1&f=<funcionalidades>&ap=<apoio>`:

- `js/previa-exportacao.js` é o 1º script. Só nesse modo, troca `localStorage`/`sessionStorage` por armazenamento em
  memória (começam vazios: a prévia abre como numa instalação nova) e põe o sufixo `__previa` no nome de todo banco
  IndexedDB aberto (`IDBFactory.prototype.open`), apagando o principal a cada abertura. Assim nada do que se faz na prévia
  toca nos dados reais — testado: o `localStorage` do app de fora continua intacto.
- `js/modulos-app.js` usa a seleção da prévia no lugar de `FUNCIONALIDADES_ATIVAS`: a prévia carrega todos os scripts, mas
  se comporta como a versão recortada (rodapé, telas, Configurações e CSS `sem-*` iguais).
- O service worker não é registrado dentro da prévia.

Conversa entre a janela do exportador e a prévia: `postMessage`. Em file:/// cada arquivo tem origem opaca ("null"), então
o `targetOrigin` é `'*'` e quem recebe confere `event.source` (a janela do iframe ou a janela pai) antes de aceitar a
mensagem ([MDN — Window.postMessage()](https://developer.mozilla.org/en-us/docs/dom/window.postmessage)).

## 2. Esconder botões de qualquer tela

`js/personalizar-botoes.js`:
- Cada botão vira um seletor CSS estável: `#id` (a maioria dos botões do app tem id); senão um atributo estável
  (`data-view`, `data-cat`, `data-tab`, `title`…) que seja único na página; senão o caminho com `:nth-of-type` a partir do
  ancestral com id. Ids e valores passam por `CSS.escape()` ([MDN — CSS.escape()](https://developer.mozilla.org/en-US/docs/Web/API/CSS/escape)).
- Esconder = uma folha de estilo `seletor { display: none !important }` — vale também para telas montadas depois (não
  precisa caçar o elemento a cada render).
- A prévia manda a lista dos botões visíveis (cabeçalho, tela atual, janela aberta, rodapé) a cada mudança na tela
  (MutationObserver com espera de 0,7 s, só quando a lista mudou). O exportador junta por tela.
- "🎯 Escolher botões": ouvintes na fase de captura da `window` (antes dos do app) engolem o clique e alternam o botão;
  os escondidos ficam esmaecidos e tracejados para dar para trazê-los de volta.
- Na versão exportada, `js/funcionalidades-ativas.js` leva `BOTOES_OCULTOS` (e `APOIO_ATIVOS`), aplicados no carregamento.

## 3. Ruidário e VanishCam sozinhos

As duas pastas (`ruidario/`, `vanishcam/`) já tinham um `index.html` próprio que funciona sozinho em file:///. "🪟 Só ele"
exporta só essa pasta (o `index.html` dela vira o da versão) — Ruidário 128 KB → 44 KB, VanishCam 496 KB → 159 KB,
abertos sem erros. "🧩 Como parte do app" é a versão de antes (com cabeçalho, Configurações e Ajuda). O "só ele" vale quando
a ferramenta é a única funcionalidade marcada.

## 4. Rodapé e Configurações conforme a versão

- Rodapé com um botão só (ou nenhum): `<html class="rodape-unico">` esconde a barra — não há para onde trocar de tela.
- Classes novas no `<html>`: `sem-dados` (sem Conferência, Planta, Fotos e 3D), `sem-servidor` (servidor não marcado ou
  sem dados), `um-modo` (só um modo de operação), `sem-captura` (sem câmera de cadastro), e as seções das Configurações
  ganharam `so-dados`, `so-servidor`, `so-conferencia`, `so-doismodos`, `so-captura`, `so-mapa2d3d`.

| Seção | Aparece com |
|---|---|
| Catálogo, Ícones para itens sem foto, Exportação automática, Email, Monitor do IndexedDB, Desfazer/Refazer, Identificação do aparelho | patrimônios/mapas/fotos |
| Conferência de patrimônio | Conferência |
| Salvamento automático em arquivo, aba Servidor e rede | servidor marcado + dados |
| Tela de Abertura (no Layout) | os dois modos |
| Permissões do aparelho (GPS, câmera, lente) | Conferência ou Fotos |
| HUD de performance, Velocidade de salvamento do mapa | Planta baixa ou 3D |
| Atualização do app, Layout, Log de eventos, Exportar versão, Gravador de passos, Workspace | sempre |

## 5. Entrada do Mapa compartilhada

A tela de entrada e a janela "🗺️ Mapas" moravam no `mapview.js` (Planta baixa); a versão só com as Fotos tinha uma cópia
simplificada. Foram para `js/mapa-entrada.js` (módulo `configMapa`), usadas pelas duas — mesmo estilo e mesmos botões.

## Fontes

- [Window: postMessage() — MDN](https://developer.mozilla.org/en-us/docs/dom/window.postmessage)
- [CSS: escape() — MDN](https://developer.mozilla.org/en-US/docs/Web/API/CSS/escape)
- [Feature toggle — Wikipedia](https://en.wikipedia.org/wiki/Feature_toggle)
