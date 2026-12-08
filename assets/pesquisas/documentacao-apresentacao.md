# Pesquisa 80 — 267ª rodada (20/10/2026): documentação do app e modo apresentação

## Como a documentação é montada
Escrever à mão o texto de mais de 2 mil botões e opções seria inviável e ficaria desatualizado a cada rodada. Por isso a documentação parte do próprio app: quase todo botão tem um `title` explicativo, e as opções das Configurações têm um texto (`.t`) e uma descrição (`.d`).

- **Inventário gerado** (`js/doc-app-inventario.js`):
  - **Como é gerado:** o script `t/gerar267.js` abre o app no Chromium headless e varre, com `DocApp.colher`:
    - o cabeçalho e as ferramentas do 2D;
    - as Configurações 2D;
    - as janelas de propriedades da parede, da porta, da janela e do objeto;
    - a seção própria (`painelExtra`) de cada tipo do ObjDet;
    - os botões do Ver em 3D;
    - as Configurações 3D.
  - **Resultado:** 1.721 itens, com área, grupo e subgrupo (pelos títulos h4/h5 em ordem de documento), tipo, rótulo, descrição, opções das listas, faixa dos campos numéricos e o render.
  - **Render:** o elemento clonado, sem ids, eventos e `data-*`, e desativado.
- **Varredura ao vivo:** ao abrir, a documentação varre de novo o que está montado (2D, 3D, Configurações abertas) e substitui os itens de mesma chave. Assim botões novos entram sem gerar o inventário de novo, e o "valor atual" é o de agora. Os itens vivos guardam a referência ao elemento, usada no holofote.
- **Objetos:** vêm de `ObjDocsDados` (o que é, uso, medidas) e da lista de modelos de cada tipo.
- **Escrito à mão** (`js/doc-app-dados.js`): o texto de cada área, as 22 dicas de uso e o prompt de IA.
- **Total na tela:** cerca de 2.065 itens (inventário + objetos + ao vivo).

## Dicas de uso
Cada dica tem `onde`, que pode ser:
- o id de um botão;
- `area:<id>`;
- uma palavra-chave, comparada como palavra inteira e sem acento ("ângulo" não casa com "retângulo").

A dica aparece no cartão do botão, no topo da área e na apresentação.

A dica pedida, a do objeto extenso com rotação acidental, explica o raciocínio: se um lado está alinhado com referências que estão alinhadas entre si, e o outro lado não, o objeto está girado. O erro na ponta é L·tan(θ), ou seja, 0,5° em 10 m dá cerca de 8,7 cm. O mapa de exemplo da rodada tem quatro pilares alinhados e uma parede de 12 m com 0,5°: a ponta direita fica cerca de 10,5 cm fora do alinhamento.

## Apresentação e o prompt de IA
- **Prompt:** pede de 2 a 4 frases por item, em pt-BR, no tom de instrutor.
  - Diz o que é e onde fica, para que serve, com um exemplo, e cita no máximo 4 opções.
  - Termina com uma dica e não inventa funções.
  - A saída é JSON `{"k": "narração"}`.
- **Três caminhos:**
  1. **Roteiro local:** um gerador com as mesmas regras, que funciona sem internet.
  2. **"Copiar prompt + itens":** para colar em qualquer IA. A resposta é colada de volta e lida mesmo com texto em volta do JSON.
  3. **Serviço compatível com `/v1/chat/completions`:** OpenAI, LM Studio, Ollama etc., em lotes de 30 itens. A URL, o modelo e a chave ficam só no `localStorage`. Se o navegador bloquear o serviço por CORS, use o caminho 2.
- **Cada passo:**
  - holofote no elemento real, escondendo as outras janelas; ou o render no centro, quando o elemento não está na tela;
  - narração com `speechSynthesis` pt-BR (opcional);
  - avanço automático depois da fala ou do tempo mínimo;
  - controles ⏮ ⏸ ⏭, as setas do teclado, espaço e Esc.

## Teste (t72, t73)
- **Configurações 2D:** a seção nova aparece, e a documentação abre com o índice e a busca ("rotação", "snap").
- **Apresentação das ferramentas e das Configurações 2D:** o holofote cai no campo certo dentro da janela de configurações.
- **Área do 3D fora da tela:** o render aparece no centro.
- **Resposta de IA colada:** é lida corretamente.
