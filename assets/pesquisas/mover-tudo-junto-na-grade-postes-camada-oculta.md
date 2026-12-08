# "Mover tudo junto" em qualquer ponto da grade (sem editar um elemento só) e destaques dos postes do corrimão com a camada oculta (308ª rodada)

## 1. Por que o arraste na grade ainda não movia tudo

A 307ª fez o arraste de "✥ Mover tudo junto" começar dentro da ferramenta Selecionar, no tratador de `pointerdown` do canvas (`_onObjectsPointerDown`). Medido num mapa com a aba "Sala" (opção ligada), uma camada fora dela e a janela Camadas aberta:

| Situação | 307ª | 308ª |
|---|---|---|
| 🧭 Modo Navegação ligado (padrão ao abrir o app), arraste no vazio | a vista se deslocava (o tratador saía antes, no teste do Modo Navegação) | move tudo da aba |
| camada ativa fora da aba (a aba mostrada é a da opção) | nada (a aba era procurada só pela camada ativa) | move tudo da aba mostrada |
| Piso de contorno livre selecionado, arraste numa alça de vértice | o vértice mudava de lugar (js/piso-custom-edit.js ouve o `pointerdown` na captura do `document`, ANTES do canvas) | move tudo; as alças nem aparecem |
| outra ferramenta (ex.: Parede) | começava a parede | move tudo |
| opção desligada | retângulo de seleção | retângulo de seleção (igual) |

### Como funciona o caminho de um clique (DOM)

O evento sai da **janela** (`window`), desce pelo `document` até o elemento clicado (fase de captura), passa pelo próprio elemento e sobe de volta (fase de borbulha). Quem escuta na captura da `window` é o primeiro a ver o clique; `stopImmediatePropagation()` impede todos os seguintes, inclusive os outros ouvintes do mesmo elemento.

O app tinha vários "donos" do arraste no canvas, cada um num ponto desse caminho: os postes do corrimão (captura da `window`), os vértices do piso (captura do `document`), as pontas de parede, o gizmo e o Modo Navegação (no canvas). Por isso o "mover tudo" dependia de onde se clicava.

**Agora (308ª):** um ouvinte na captura da `window` (js/camadas/camadas-estrutura.js) vê o clique primeiro. Se há uma aba/pasta com "Mover tudo junto" em uso, ele marca tudo dela, começa o arraste de mover e para o evento: nenhum outro editor recebe aquele clique. O botão do meio (deslocar a vista), a roda (zoom), o "vincular foto/item", o "girar arrastando" e o desenho de corrimão/eletrocalha em andamento continuam com quem já cuidava deles.

**Qual aba/pasta está "em uso":** a que estiver em foco na janela Camadas, senão a da camada ativa (se ela não estiver desativada pela aba mostrada), senão a aba/pasta mostrada na janela Camadas (ou uma acima dela).

### Grupo tratado como um objeto só (como nos editores vetoriais)

No Inkscape, um grupo é tratado como um objeto só: clicar ou arrastar qualquer parte dele seleciona e move o grupo inteiro. Para mexer num membro, é preciso Ctrl+clique ou "entrar" no grupo. "Mover tudo junto" segue a mesma ideia: enquanto a opção está ligada, a aba/pasta é um bloco só. Para editar um elemento, desligue a opção (equivale a "entrar no grupo"). Os pisos de lá também não mostram as alças de vértice.

## 2. Destaques dos postes do corrimão com a camada oculta

Os destaques dos postes (306ª) não olhavam a visibilidade:

- círculos e números no 2D, nos modos "excluir"/"adicionar poste" e no campo em foco;
- linhas, discos e rótulos no Ver em 3D.

Por isso continuavam na tela depois de ocultar a camada, e o clique de excluir/adicionar ainda pegava o poste invisível. Agora `RailingPostes.visivel(obj)` exige a camada visível, nenhuma aba/pasta acima dela oculta e o objeto não oculto. No 2D, o corrimão também precisa estar no andar mostrado.

Medido:

| | 2D desenhos | clique no poste | 3D destaques | 3D com a aba oculta |
|---|---|---|---|---|
| antes | 1 → 1 | excluía o poste | 1 → 1 | 1 |
| agora | 1 → 0 | passa adiante | 1 → 0 (volta a 1 ao mostrar) | 0 |

## Fontes

- Carl Rippon — stopPropagation × stopImmediatePropagation (a fase de captura vai da janela até o alvo): https://www.carlrippon.com/stoppropagation-v-stopimmediatepropagation/
- Dominic Farolino — ordem de despacho de eventos do DOM (captura, alvo, borbulha): https://gist.github.com/domfarolino/fdde99c1ad3fa1668a1849c33f87f437
- FLOSS Manuals — Inkscape: Grouping (grupo tratado como um objeto só; Ctrl+clique ou entrar no grupo para editar um membro): https://archive.flossmanuals.net/inkscape/ch037_grouping.html
