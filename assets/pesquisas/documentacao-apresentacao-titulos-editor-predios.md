# Documentação do app revista, apresentação passo a passo, títulos por cima e editor de prédios — [338ª]

Notas da 338ª rodada (09/11/2026). Medidas reais, em metros; marcas fictícias.

## 1. Títulos (balões) sempre por cima de tudo

O app troca o balão nativo do `title` por um balão próprio, com a linha 📜 do script.

**O problema.** Esse balão tinha `z-index: 100000`. Várias janelas usam valores maiores e ficavam por cima dele:

- o editor de prédios (100015);
- a lista de otimizações (100020);
- a documentação e a apresentação (2147483000 e acima);
- a tela de espera.

Aumentar o número só empurra o problema: sempre aparece outra janela com um número maior.

**A solução da plataforma é a *camada do topo* (top layer).**

- Um elemento mostrado com a **Popover API** (`popover="manual"` + `showPopover()`) vai para a camada do topo.
- Ela fica acima de qualquer `z-index` e da árvore de empilhamento normal.
- Entre elementos da camada do topo, vale a ordem de entrada. Por isso o balão é aberto de novo a cada vez que aparece e fica sempre por último.

**No app:**

- o balão abre como popover;
- sem suporte à Popover API, ele usa o `z-index` máximo (2147483647) e passa a ser o último filho do `<body>`.

## 2. Documentação do app

**"💡 Dicas de uso" e "🪟 Janela de propriedades" iam para o lugar errado.**

- A documentação é desenhada aos poucos, uma seção por quadro, para a janela abrir na hora.
- O botão de Dicas rolava 60 ms depois de abrir, quando a seção ainda não existia.
- Agora a janela espera a seção existir, rola até o título dela e marca o item no índice. Repete isso no fim da carga, porque o que entrou antes pode ter mudado de altura.

**O ☰ do índice não alternava.** Ele só trocava uma classe usada na tela estreita (celular). Agora esconde e mostra o índice também no computador, e a escolha fica lembrada no aparelho.

**O atalho da seção nas Configurações 2D aparecia depois dos outros.**

- A seção só entrava quando a abertura das Configurações terminava (leituras do banco).
- O botão de atalho esperava a varredura de 0,6 s.
- Agora a seção entra assim que a folha aparece (um observador de mutações) e pede o botão na mesma hora.

**Desempenho da janela.** Os cartões usam `content-visibility: auto`: o navegador pula a renderização do que está fora da tela. Isso ajuda muito com mais de 2000 itens.

**Inventário.** O inventário dos botões (de 21/10) foi varrido de novo nas telas montadas: 2D, Configurações 2D e 3D, Ver em 3D e as janelas de parede, porta, janela e objeto.

- Resultado: 2010 itens, 289 novos e 85 com textos atualizados.
- Itens que não foram varridos continuam, desde que o id ainda exista no código.
- Os textos das áreas foram atualizados com o que mudou. Exemplos:
  - o menu ❓;
  - a linha de contexto com Tipo/Modelo;
  - Camadas com o editor de prédios;
  - 👁️ Só visualizar e ⚡ Otimizações;
  - os cartões de desempenho e as dependências das Configurações 3D.
- Dicas: 4 atualizadas e 6 novas.

## 3. Apresentação: um passo de cada vez e ir direto a um passo

**O que mudou:**

- ⏮ 1 / 1 ⏭ andam exatamente um passo e pausam o avanço automático. A faixa amarela "passo a passo" deixa isso claro, e ▶ volta a avançar sozinho.
- Para não passar por 222 passos até chegar ao 180, há três jeitos de ir direto:
  - a barra de progresso virou um controle deslizante;
  - há um campo para digitar o número do passo;
  - a lista "☰ passos" tem busca sem acento (por nome, área ou número).

**"Roteiro gerado por IA quando houver"** usa as narrações escritas por uma IA e guardadas no aparelho (`docApp.roteiro`). Elas podem vir de dois jeitos:

- "Copiar prompt + itens" → colar a resposta (JSON `{chave: narração}`);
- "Gerar com o serviço", num endpoint compatível com `/v1/chat/completions`, em lotes de 30 itens.

O passo que não tem narração guardada usa a narração local, montada na hora com as mesmas regras do prompt.

## 4. Editor de prédios: o que o bloco L do IF-mapa mostra

**Térreo do bloco L:**

- o corredor fica a 8,72 m da fachada A e tem 2,54 m de largura;
- um salão de 19,77 m junto da entrada (sem corredor nem salas) é fechado por uma parede de lado a lado (y = −21,12).

**Piso 2:** o corredor fica a 5,22 m da fachada A.

**Conclusão:** corredor e salão são escolhidos por andar. O editor guarda isso por andar e ganhou:

- exemplos prontos: IF bloco O, IF bloco L, escola, escritórios, laboratórios e prédio pequeno;
- tipos de sala: sala de aula e laboratório;
- detalhes: janela da fachada, peitoril, porta das salas, telhado, quebra-sóis, forro, mobília;
- a árvore de camadas: ligar/desligar nas prévias (a camada nasce oculta) e renomear.

## 5. Tela de espera

A tela de espera cobre a janela inteira. Enquanto ela está na frente, o laço do Ver em 3D só se reagenda, sem lógica de câmera nem desenho, e a miniatura 3D também para.

## Fontes

- [Popover API — MDN](https://developer.mozilla.org/docs/Web/API/Popover_API)
- [Pop-ups: they're making a resurgence — Chrome for Developers](https://developer.chrome.com/blog/pop-ups-theyre-making-a-resurgence?hl=en)
- [A popover on top of a dialog — Ben Frain](https://benfrain.com/?p=4732)
- [content-visibility: the new CSS property that boosts your rendering performance — web.dev](https://web.dev/articles/content-visibility)
- [content-visibility is Baseline newly available — web.dev](https://web.dev/blog/css-content-visibility-baseline)
