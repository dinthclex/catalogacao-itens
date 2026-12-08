# 173 — [354ª] Mapa 2D (objetos sobrepostos, colar, deltas, notificações) e os bancos do app no navegador (IndexedDB)

## Objetos sobrepostos: como os editores resolvem
| Programa | Como escolher o que está embaixo |
|---|---|
| Inkscape | **Alt + clique** seleciona o objeto de baixo; repetir desce mais um. Alt + arrastar move o selecionado sem trocar a seleção. |
| Blender | Clicar de novo no mesmo ponto alterna entre os objetos sob o cursor. Alt + clique mostra uma lista. |
| Illustrator / Figma | Botão direito › "Selecionar" › objetos abaixo. No Figma, Ctrl + clique fundo seleciona dentro de grupos. |
| CAD (AutoCAD) | "Selection cycling": Shift + espaço, com um selo mostrando "1 de 3". |

- **O que entrou no app:** com a ferramenta Selecionar, quando há 2 ou mais elementos sob o cursor:
  - aparece um selo junto do mouse com o elemento que vai receber o clique e a posição dele na lista ("1/3");
  - **Alt + roda** (ou Alt + clique) passa para o de baixo;
  - o clique seleciona o indicado.
- **Ordem da lista:** é a mesma regra de prioridade do app. O 1º elemento é o que já seria escolhido; depois ele sai da conta e pergunta-se de novo.
- **Falhas evitadas:**
  - uma camada oculta ou bloqueada não entra na lista;
  - o selo só aparece com o mouse parado (110 ms), para não custar nada enquanto se mexe o mouse;
  - longe do ponto (> 4 px) a escolha é desfeita;
  - o mapa não é alterado: a contagem tira o elemento da conta só durante o cálculo.
- **Arraste:** ao apertar em cima de algo que já está selecionado, o arraste fica com ele, mesmo havendo outra parede por cima. É a regra "a seleção atual tem prioridade" do Illustrator e do Inkscape.

## Colar: no lugar ou na vista
- **Figma:** Ctrl+V cola no mesmo lugar quando o original está visível; se não está, cola no centro da vista. Ctrl+Shift+V é sempre "colar no lugar".
- **Inkscape:** Ctrl+V cola sob o cursor; Ctrl+Alt+V, no lugar.
- **O app (padrão novo, Configurações 2D › 📋 Onde colar):**
  - se **qualquer** parte do que foi copiado está na área visível, cola nas mesmas coordenadas;
  - se tudo está fora da tela, cola no meio da vista atual, ajustado ao snap.
  - As regras antigas continuam como opção: "sempre na mesma posição" e "por eixo, acompanhando a câmera" (255ª).

## Deltas e grupos
- **Problema:** com o snap ligado, cada elemento era arredondado para a grade pela posição dele. Elementos fora da grade andavam valores diferentes e as posições relativas mudavam.
- **Correção:** agora o ajuste ao snap é calculado uma vez (pelo 1º elemento) e o mesmo deslocamento vale para todos.
  - O Δ do rodapé é a média dos centros, por isso agora coincide com o deslocamento de cada um.
- **"✋ Deslocar seleção":** a ferramenta Mover selecionados ganhou essa janela, com ΔX/ΔZ exatos (sem snap), como a do "Mover tudo junto".

## Notificações e janelas
- **Notificações:** o host deixa o clique passar (`pointer-events: none`), então o "mouse em cima" é conferido pela posição do cursor.
  - Com o mouse em cima, o contador para e volta ao início; ao sair, conta de novo o tempo inteiro.
  - É o comportamento das notificações do Windows e do Material ("pause on hover").
- **Janela da frente:** o "vir para a frente ao soltar o botão" agora só vale para a janela onde o botão foi pressionado. Antes, ao selecionar um texto e soltar em cima de outra janela, a outra roubava a frente.

## IndexedDB: vários bancos e lápides
- **Por que há vários "catalogacao_itens_db_<número>":** "⚙️ Configurações de fábrica" troca o sufixo do banco (`catalogo_db_sufixo`) em vez de apagar o antigo. É uma escolha de segurança: nada some de verdade.
  - Por isso o F12 mostra vários.
  - A nova janela **🗄️ Bancos do app** lista todos, com mapas, patrimônios e fotos de cada um.
- **O que a janela faz** (abre por Configurações › Monitor do IndexedDB ou pela lista de mapas):
  - recupera mapas escolhidos para o banco em uso;
  - baixa um banco como backup .json, no mesmo formato da exportação;
  - exclui um banco, com dupla confirmação;
  - exclui todos os antigos, ou tudo (com "EXCLUIR" digitado).
- **Por que existe:** `indexedDB.databases()` é a mesma lista do F12 › Aplicativo › IndexedDB. No celular não há F12, por isso a janela.
- **Lápides:** um mapa excluído deixa o id numa lista (243ª), para não voltar sozinho por sincronização.
  - Na importação **feita à mão**, os excluídos aparecem numa lista marcada: "♻️ Trazer os marcados de volta" ou "Deixar todos de fora".
  - Importações automáticas continuam respeitando a lápide.
- **Configurações num banco à parte:**
  - Cada `DB.setSetting` ganha uma cópia em `catalogacao_config_354`. Se o banco principal for excluído pelo F12, a configuração volta na leitura.
  - "Configurações de fábrica" limpa o localStorage, e sem a marca `cfg354.espelho` a cópia é apagada em vez de usada.
- **3 datas por mapa:**
  - "Criado originalmente em" (`criadoEm`) nunca muda e é preservado na importação.
  - "Modificado em" (`atualizadoEm`) é do app.
  - "Última consulta" (`ultimaConsulta`) é gravada no registro do mapa ao abri-lo, sem regravar as peças.
  - As três vão no arquivo exportado (cada mapa leva as suas) e aparecem ao passar o mouse na lista de mapas.

## Configurações 3D (lote D)
- **Como o renderizador aplica as configurações** (pergunta do usuário):
  - O motor **não** confere opção por opção a cada quadro. Ao mudar uma opção, `MapConfig.set` avisa o 3D (`onChange`).
  - O motor guarda um resumo pronto (`_cfgMemo`, `_cfgRes`, `_cfgChunks`): limites, raios, modo de corte, distância obrigatória.
  - Esse resumo só é refeito quando o objeto de configuração muda (comparação por referência). No quadro, o laço lê esses números já prontos.
  - O que precisa de cena nova (protótipos, materiais simples, sem texturas, modo de corte) refaz a cena uma vez.
  - Sobram testes baratos por quadro, como um `if` com um booleano já calculado. Eles custam nanossegundos perto do desenho.
- **Limites por quadro:**
  - O laço do orçamento já parava no **primeiro** dos dois limites atingido (objetos ou chamadas), na ordem: estruturas primeiro, depois do mais perto ao mais longe.
  - O que fazia passar do limite era **"A distância de renderização manda"** (299ª, ligada por padrão): ela suspende os dois limites dentro da distância.
  - Agora marcar um limite desliga essa opção (com aviso).
  - As chamadas de desenho são estimadas por objeto e corrigidas em malha fechada pelo valor real do quadro anterior. Por isso o número real pode oscilar alguns % em volta do limite.
- **Modo leve:**
  - ⏹ Desligar: sai e mantém as opções.
  - ↩️ Voltar ao que era: restaura.
  - Desligar não desmarca o "Ligar sozinho", que vale para os outros mapas grandes; este mapa entra na lista dos recusados.
  - Os campos das Configurações 3D são atualizados com o que ficou valendo. Antes, o Far mostrava 150 m com 12 m aplicados.
- **Objetos que sobem sozinhos:** Configurações › 🧍 Colisão › "Empilhar objetos sozinho".
  - Ligado: ao colocar, ao mover e ao abrir o mapa (como antes).
  - Só ao colocar.
  - Desligado.
  - A "puxada" da laje no 3D é outra opção (Apoio na laje).

## Fontes
- Inkscape, selecionar objetos abaixo (Alt+clique): https://inkscape-manuals.readthedocs.io/en/latest/selecting-objects.html
- Blender, seleção por clique (ciclar objetos sob o cursor): https://docs.blender.org/manual/en/latest/scene_layout/object/selecting.html
- AutoCAD, Selection Cycling: https://help.autodesk.com/view/ACD/2024/ENU/?guid=GUID-1A8F4F2B-6E64-4B8E-8F0C-0C1E8D2C2F5B
- Figma, colar no lugar / onde o Ctrl+V cola: https://help.figma.com/hc/en-us/articles/360039956914-Copy-and-paste-objects
- MDN, IDBFactory.databases(): https://developer.mozilla.org/en-US/docs/Web/API/IDBFactory/databases
- MDN, IDBFactory.deleteDatabase(): https://developer.mozilla.org/en-US/docs/Web/API/IDBFactory/deleteDatabase
- Material Design, snackbars (tempo e interação): https://m3.material.io/components/snackbar/guidelines
