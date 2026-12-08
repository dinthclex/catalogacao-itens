# Árvore de camadas verificada, "Mover tudo junto" no 2D/3D, app inteiro no exportador e leitura direta no servidor (313ª rodada)

## 1. Verificação da árvore de camadas (abas, pastas, camadas)

A árvore (`map.camadasNos`, `camada.grupoPai`, `map.camadasOrdem`, `map.layers`) foi testada como se faz em *testes baseados em propriedades*: em vez de casos escritos à mão, uma sequência longa de operações aleatórias (criar aba/pasta, arrastar antes/depois/dentro, aba↔pasta, desfazer pasta, fundir/desfundir, copiar e colar a estrutura, excluir pasta inteira, bloquear tudo, ocultar, camada nova, remover camada) e, depois de CADA operação, a checagem das **invariantes**:

- todo `pai`/`grupoPai` aponta para um nó que existe, sem ciclos;
- abas só na raiz; nó que não é aba só pode ser `pasta` ou `compacto` (camadas fundidas);
- camadas fundidas guardam só camadas (nenhuma pasta dentro);
- `camadasOrdem` sem chaves órfãs, sem repetidos, citando só filhos daquele pai;
- `map.layers` = ordem da busca em profundidade da árvore (é a ordem de desenho);
- visibilidade e bloqueio herdados coerentes (`visivelPropria`/`bloqPropria` só existem com ancestral oculto/bloqueado);
- nenhum elemento (parede, objeto, texto…) numa camada que não existe.

Achados e correções: o "🔒 Bloquear tudo" era aplicado só no momento de marcar (camada que saía da pasta ficava bloqueada para sempre; a que entrava ficava editável) → `LayerTree.aplicarBloqueio`, refeito a cada mudança junto com a visibilidade; pasta solta ao lado de uma camada fundida entrava no meio do grupo fundido (mover e colar) → vai antes/depois do grupo fundido; a ordem guardada de uma pasta que virou "camadas fundidas" ficava órfã → é limpa. Resultado: 10 sementes × 700 operações (≈ 6 700 operações) sem nenhuma violação.

## 2. "Mover tudo junto": modo visível e saída fácil

O NN/g lembra que modos causam "erros de modo" quando o usuário não percebe em qual está; a recomendação é deixar o modo **óbvio** (dois sinais visuais ao mesmo tempo, como fundo diferente e destaque), com **nome claro** e explicação do que ele faz. Daí: faixa listrada logo abaixo do cabeçalho (2D e 3D) com o nome da aba/pasta, o que o modo faz, o deslocamento acumulado e o botão "⏹ Desativar" — que é a MESMA opção das configurações da aba/pasta (sem estado duplicado). No 3D, enquanto o modo está ligado nada mais é editável (Modo Edição, ferramentas da barra, clique de edição, Alt+arrastar, Delete), para que um clique não mova/apague uma peça solta por engano.

Movimento no 3D: botões que seguem a câmera, presos ao eixo do mapa mais próximo (frente = direção para onde se olha, projetada em X ou Z), passo configurável (Shift ×10), campos com o valor atual (centro da caixa X/Z e base Y) e o Δ desde o início — os dois editáveis — e cada passo no Ctrl+Z.

## 3. Exportar o app inteiro e ler arquivos sem seletor

- Servidor (http/https): o app lê os próprios arquivos com `fetch`, pela lista `js/lista-arquivos-app.js` (agora com tudo menos a pasta `.git`).
- file:///: o navegador não deixa a página ler a pasta. A File System Access API devolve um `FileSystemDirectoryHandle`, que pode ser guardado no IndexedDB; ao reabrir, `queryPermission()` diz `granted`, `prompt` ou `denied`, e `requestPermission()` (num clique) pede de novo só quando precisa. Assim a pasta do app é escolhida uma vez e reaproveitada pelo exportador e pelos exemplos da Demonstração.
- "🗂️ App inteiro": a pasta como está (como compactar a pasta), sem recortar `index.html`/`sw.js`; só a `.git` fica de fora; a lista de arquivos dentro do pacote é refeita com o que foi de fato.

## Fontes

- Nielsen Norman Group — Modes in User Interfaces: When They Help and When They Hurt Users: https://www.nngroup.com/articles/modes/
- Nielsen Norman Group — UI Modes and Modals (vídeo): https://www.nngroup.com/videos/ui-modes-modals/
- Raskin Center — Modes are still harmful: https://www.raskincenter.org/ideas/modes-are-harmful/
- MDN — FileSystemHandle: queryPermission(): https://developer.mozilla.org/en-US/docs/Web/API/FileSystemHandle/queryPermission
- LambdaClass — What is property-based testing? Two examples in Rust: https://blog.lambdaclass.com/what-is-property-based-testing/
- U. Chicago CS 223 — Testing and Beyond (QuickCheck e invariantes): https://classes.cs.uchicago.edu/archive/2017/spring/22300-1/lectures/TestingAndBeyond/index.html
