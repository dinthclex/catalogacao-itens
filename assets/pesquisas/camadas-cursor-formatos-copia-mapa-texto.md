# Janela Camadas (cursor, hover, formatos de exibição, botões por tipo), cópia de pastas e mapa em texto — 319ª rodada

Pesquisa de apoio aos pedidos da 319ª rodada:
- "deve ter um hover ao passar o cursor pelas abas e nos botões de exibir (olho) e configurações (engrenagem). O cursor deve ser o pointer, não a mão";
- "não está dando para definir o formato de exibição: 'árvore', 'pasta de diretório' [...] em pastas e subpastas em outras abas";
- "em vez de ser o botão 'desfazer pasta', deve ser 'desfundir' [...] não deve ser 'Excluir pasta inteira', pois não é uma pasta";
- "copiei a pasta 'L', a cópia ficou 'L (cópia)', porém os pisos não aparecem";
- "O botão do meio do mouse acaba sendo usado para dar scroll e mover o 3D";
- a janela do mapa em texto nas Ferramentas do 2D, com confirmação antes de substituir.

## 1. Cursor nos botões: seta × mãozinha

- Na web, `cursor: pointer` (a mão) nasceu para LINKS (ir para outro lugar). Os navegadores mostram a seta (`default`) em `<button>`, e os
  sistemas operacionais (Windows, macOS) também usam a seta em botões, abas e ícones de barra de ferramentas.
- Vários guias de design e acessibilidade (Adam Silver, eBay Evo, Marvel, Hidde de Vries) defendem: botão com a seta, e o retorno visual
  de "isto é clicável" vem do próprio desenho do botão e do **destaque ao passar o cursor** (hover), não da mão.
- No app: abas, olho e ⚙️ da janela Camadas passam a usar a seta; o retorno é um destaque ciano no hover (fundo + borda), igual nas abas,
  no olho dentro da aba e nos botões das linhas.

## 2. Árvore × pasta-diretório

- Os gerenciadores de arquivos têm dois jeitos de mostrar pastas: **árvore** (o conteúdo aparece logo abaixo, com recuo, e se recolhe/expande
  — o painel lateral do Explorer/Finder) e **diretório** (a pasta é uma linha; entrar nela troca a lista, com a trilha de "migalhas de pão"
  no topo — a janela principal).
- Os dois são só a forma de MOSTRAR: a pasta continua sendo pasta. No app o tipo continua "pasta" (pedido da 313ª: só Aba e Pasta) e a forma
  de exibição fica num campo à parte (`exibicao`: 'pasta' ou 'arvore'), válido em qualquer aba e em qualquer nível de subpasta.

## 3. Botões coerentes com cada tipo

| Tipo | O que é | Ações na ⚙️ |
|---|---|---|
| Aba | agrupamento de 1º nível (filtro "mostrar só ela") | 📤 Desfazer aba · 🗑️ Excluir aba inteira · 📁 Transformar em pasta |
| Pasta | agrupamento em qualquer nível (árvore ou diretório) | 📤 Desfazer pasta · 🗑️ Excluir pasta inteira · 🗂️ Transformar em aba · formato de exibição |
| Camadas fundidas | várias camadas numa linha só, em grade (🔗 Fundir) — não são pasta | 🔓 Desfundir (inverso de Fundir: voltam a ser linhas separadas no mesmo lugar) · 📁 Transformar em pasta · 🗑️ Excluir camadas fundidas |
| Camada | onde ficam os elementos | propriedades (nome, visível, bloqueada, opacidade, subdivisões) |

## 4. Copiar uma estrutura: cópia profunda e referências

- Copiar uma árvore de dados exige **cópia profunda** (objetos internos novos) e **remapear as referências internas**: o que aponta para um
  elemento que também foi copiado passa a apontar para a cópia; o que aponta para fora fica como está.
- Marcas de PERTENÇA (grupo assado do 🔥 Assar, grupo de objetos do 🔗 Agrupar) não devem ligar a cópia ao original: no 3D, a peça assada
  sai do desenho e só aparece dentro da fusão do grupo dela, então a cópia presa ao grupo do original depende do original para aparecer.
  Agora cada grupo copiado vira um grupo novo ("… (cópia)").
- O mesmo vale para "⧉ Duplicar camada", que antes fazia uma cópia rasa (`{ ...el }`): listas e objetos internos ficavam compartilhados.

## 5. Botão do meio do mouse no navegador

- No Windows/Linux, o botão do meio sobre uma área rolável liga a **rolagem automática** do navegador (o ícone de setas). Isso acontece no
  `mousedown`; para um canvas usar o botão do meio para mover (pan), é preciso `preventDefault()` no `mousedown` com `button === 1` e no
  `auxclick` (o "clique" dos botões que não são o principal).

## Fontes

- Adam Silver — *Buttons shouldn't have a hand cursor*: https://adamsilver.io/blog/buttons-shouldnt-have-a-hand-cursor/
- Adam Silver — *Buttons shouldn't have a hand cursor, part 2*: https://adamsilver.io/blog/buttons-shouldnt-have-a-hand-cursor-part-2/
- eBay Evo — *Hand cursor on buttons* (anti-padrão): https://opensource.ebay.com/evo-web/accessibility/anti-patterns/hand-cursor-on-buttons
- Hidde de Vries — *Some pointers on default cursors*: https://hidde.blog/some-pointers-on-default-cursors/
- Marvel — *Buttons shouldn't have a hand cursor*: https://blog.marvelapp.com/buttons-shouldnt-hand-cursor/
- MDN — *Element: auxclick event*: https://developer.mozilla.org/en-US/docs/Web/Events/auxclick
- WICG — *Should preventDefault override middle click autoscroll?*: https://github.com/WICG/auxclick/issues/17
- MDN — *structuredClone()* (cópia profunda): https://developer.mozilla.org/en-US/docs/Web/API/structuredClone
