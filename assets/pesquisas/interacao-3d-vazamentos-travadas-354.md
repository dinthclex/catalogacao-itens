# 172 — [354ª] Interação no 3D, ouvintes somados (lentidão com o tempo), 1º clique lento, gancho preso e o gravador de passos

## Tecla E e duplo clique nas portas
O teste foi feito com o IF-mapa que o usuário enviou: 207 portas, todas assadas e com o Script padrão de abrir e fechar.

- **E não fazia nada:**
  - A tecla E só tinha ação para porta **sem** script.
  - Com o Gatilho "Ao Clicar Duas Vezes", a lista de ações vinha vazia, mesmo com a mira acertando a porta certa.
  - Agora o E dispara o mesmo Gatilho (handler `abertura-script-354`).
- **O clique abria outra porta:**
  - A mira e a dica do E usam o ponto do **cursor** quando o ponteiro está solto.
  - O duplo clique usava sempre o **centro da tela**.
  - Por isso, com o mouse na porta da direita e o centro da tela na da esquerda (ou na de cima, olhando um pouco para cima), quem abria era a do centro.
  - Agora o duplo clique e o botão direito usam o mesmo raio e o primeiro triângulo de verdade que a mira atinge.
- **Porta dupla (aberta e fechada desenhadas juntas):**
  - A folha fechada fazia parte da malha fundida da célula (o assar).
  - Quando a porta abria, a folha de verdade voltava a aparecer, mas a malha fundida só era refeita segundos depois.
  - Agora a faixa de índices da folha vira triângulos degenerados na hora (custo de microssegundos).
  - Se a folha estiver numa instância, a matriz dela vira escala zero.
  - A célula é refeita depois, sem pressa.
  - O mesmo vale para as gavetas e as portas de armário dos objetos assados.
- **Referência:** é a técnica de "esconder um sub-objeto de um lote estático sem refazer o lote". Na Unity, por exemplo, os *static batches* são desfeitos sob demanda: o objeto é tirado do lote e desenhado à parte.

## "Fica muito lento depois de algum tempo"
- **Como foi medido:** retrato da memória (heap snapshot do Chrome DevTools) depois de 40 toques nas setas com um piso selecionado.
- **O que apareceu:** 41 cópias inteiras do painel de propriedades presas na memória.
- **Por quê:**
  - O painel do objeto é **persistente**: o mesmo elemento é reaproveitado e o conteúdo é refeito a cada mudança.
  - Três funções somavam ouvintes nesse mesmo elemento a cada refação:
    - o "vir para a frente";
    - a ponte "input → change" dos campos;
    - as cotas do desenho.
- **O efeito:**
  - Cada mudança num campo disparava N vezes o `change`. Depois de uma hora de uso, cada seta refazia o painel dezenas de vezes.
  - Os ouvintes da página foram de 745 para 6.490 e os nós para 33.845.
- **Correção:** cada ouvinte anterior sai antes de o novo entrar.
  - Os ouvintes da página ficam estáveis em 1.102.
  - Os painéis de porta, janela e parede foram conferidos e não acumulavam.

## 1º clique lento depois de recarregar (~12 s no PC do usuário)
- **No navegador de teste** (Chromium por software, mesmo mapa, mais 40 mapas no banco), o 1º clique levou 0,2–0,4 s.
- **O que o perfil mostrou nesse clique:** a liberação do som (`destravar`).
  - O navegador só deixa criar ou retomar áudio depois de um gesto.
  - O app tem 21 lugares que fazem `new AudioContext()` (motor, TV CRT, rádios, piano, trens…).
  - No Windows, cada contexto novo abre o dispositivo de som. Com alguns drivers isso leva de centenas de milissegundos a segundos **por contexto**.
  - O Chrome desaconselha mais de 6 contextos.
- **Correção:** um contexto só para o app inteiro (`js/audio-compartilhado-354.js`). `new AudioContext()` devolve o compartilhado, e `close()` nele não faz nada.
- **Não reproduzido aqui:** o tempo exato no PC do usuário. O gravador de passos agora registra:
  - `respostaMs` de cada clique;
  - as tarefas ≥ 200 ms (`travada`);
  - as leituras pesadas do banco, com quem chamou.

## "Mover tudo junto" e o gancho
- **Mover tudo junto:**
  - O perfil mostrou `_computeSelectionWorldBoundsForRuler` (a régua, a cada quadro) e `_moverJuntoRefs` procurando cada elemento com `find()` na lista inteira (n × n).
  - Com o índice id → elemento, 25 setas com o prédio H (1.051 elementos) caíram de 5,7 s para 2,5 s (zoom 100 %) e de 4,1 s para 1,4 s (zoom 400 %).
  - O quadro mediano caiu de 100 ms para 50 ms e de 83 ms para 33 ms.
- **Gancho:**
  - Uma viagem interrompida (3D fechado ou aba escondida no meio dela) deixava `viagem` preenchida para sempre, e todo gancho seguinte era recusado em silêncio.
  - O ponteiro travado em outro elemento do 3D também fazia o gancho ser ignorado.
  - No 2D, o desenho podia rodar antes do 1º passo e dava "Cannot read properties of undefined (reading 'x')" (aparece no arquivo de passos).

## Gravador de passos — o que faltava nos arquivos
Os 6 arquivos enviados só tinham o que foi clicado ou teclado. Agora vão junto:

| Campo | Para quê |
|---|---|
| `estado` em cada clique e tecla | tela, modo, ferramenta, seleção, modo especial que segura os cliques do 2D, ponteiro travado, o que está na mira (tipo, id, distância) e as ações do E, viagem do gancho, chamadas/triângulos/programas do 3D |
| `respostaMs` | tempo até o quadro seguinte ao clique ou à tecla |
| `travada` | tarefas ≥ 200 ms, com o passo em que aconteceram |
| `quadro-lento` | quadros ≥ 700 ms no 3D, com a fila de montagem |
| `memoria` | a cada 60 s, quando muda: memória do JS e nós da página |
| `diagnostico-db` | `DB.getAllMaps`/`DB.getMap` > 300 ms, com quem chamou |
| `diagnostico-gancho`, `-tecla-e`, `-duplo-clique-3d`, `-selecao-2d-bloqueada` | por que o gancho não saiu, o que o E e o duplo clique fizeram, qual modo segurou a seleção |

## Fontes
- Chrome, política de autoplay do áudio: https://developer.chrome.com/blog/autoplay
- MDN, AudioContext (um contexto por aplicação é o recomendado): https://developer.mozilla.org/en-US/docs/Web/API/AudioContext
- Chrome DevTools, como achar nós separados (detached) e vazamentos com o heap snapshot: https://developer.chrome.com/docs/devtools/memory-problems/heap-snapshots
- MDN, Long Tasks API: https://developer.mozilla.org/en-US/docs/Web/API/PerformanceLongTaskTiming
- Unity, static batching: https://docs.unity3d.com/Manual/static-batching.html
