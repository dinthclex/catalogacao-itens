# Postes do corrimão em vários pisos, bocel projetado × degraus encolhidos, intradorso até a quina, janelas no Workspace e Ctrl+clique (306ª rodada)

## 1. O problema: um poste "pula" para o piso de cima

Num mapa 2D, vários níveis ficam empilhados no mesmo plano: a escada e o mezanino/laje que passa por cima dela ocupam o mesmo ponto (x, z). O corrimão automático colocava cada poste na superfície **mais alta** sob ele — ao mover um poste para baixo da laje, só ele subia para a laje, enquanto os vizinhos continuavam nos degraus.

### Como outras ferramentas resolvem

- **Faixa de vista / nível de referência (Revit — View Range):** cada vista de planta é um corte horizontal com plano de corte, topo, base e profundidade de vista; o que está acima do plano de corte não "entra" na planta daquele nível. É o equivalente ao `pisoAteCm` que o app já tinha (240ª): superfícies acima de um limite não contam.
- **Elemento hospedado (Revit — railing "host"):** o guarda-corpo é ligado a um hospedeiro (a escada, a rampa, a laje) e segue a superfície **dele**, com um deslocamento ("offset from host"); "Select New Host" troca o hospedeiro. A altura de cada poste não é procurada em qualquer coisa que esteja embaixo.
- **Contenção espacial (IFC — IfcBuildingStorey):** cada elemento pertence a um pavimento (nível com elevação); consultas de "o que está embaixo" são filtradas pelo pavimento do elemento. No app isso já existia como o campo **piso** (andar) — mas a escada e o mezanino do mesmo andar continuam no mesmo piso.
- **Continuidade (heurística usada em traçado de perfis/rotas):** quando um ponto tem várias superfícies possíveis, escolhe-se a que continua a linha dos vizinhos (a menor variação de altura), tratando os pontos sem ambiguidade como âncoras.

### O que o app faz agora (306ª)

1. **Todas as superfícies sob o poste** (`Mapping.alturasDoPiso`): o topo de cada objeto que cobre o ponto (respeitando piso/andar, `pisoAteCm` e os tipos ignorados).
2. **Âncoras + continuidade** (`RailingModels.resolverContinuidade`): postes com uma superfície só são âncoras; cada poste ambíguo pega a superfície mais perto da altura interpolada (pela distância ao longo do trajeto) entre as âncoras vizinhas. Sem âncora nenhuma, o 1º poste fica na mais alta (como antes) e os outros seguem a linha. Teste: escada de 2 m com uma laje a 2,75 m sobre parte dela — antes: postes a 0,2 / 1,05 / 1,9 / **2,75 / 2,75** / 1,8 / 2,0 m; agora: 0,2 / 0,5 / 0,8 / 1,1 / 1,4 / 1,7 / 2,0 m.
3. **Modo manual** (como o "offset" fixo do hospedeiro): cada poste com a altura do pé em relação ao chão, gravada; nada é procurado embaixo.
4. **⤓ Snap na vertical**: desce o pé do poste para a próxima superfície abaixo dele — no Ver em 3D, por um raio vertical na própria cena (enxerga também terreno escavado abaixo do chão); sem o 3D, pelos topos dos objetos do mapa e o chão. Depois da mais baixa, volta para a mais alta.
5. **Excluir/adicionar postes**: ao excluir, adicionar, ou passar para manual, o trajeto vira "livre" com TODOS os postes como vértices — a lista é exatamente a dos postes e nenhum poste muda de lugar. Poste no meio de um trecho reto sai do trajeto; numa ponta ou canto, o trajeto continua sem o poste.
6. **Destaques no Ver em 3D** (como os do Pilar/Viga e da Escada): linha vertical, base e altura de cada poste; o poste em edição em laranja com as superfícies do snap marcadas na vertical dele.

## 2. Bocel: projetar × encolher

- **Projetar** (padrão, 305ª): a altura dos degraus é a de projeto (espelho = altura ÷ degraus) e o bocel é uma extensão — sobe acima da pisada e avança sobre o espelho.
- **Encolher** (como até a 304ª): o topo da placa fica na altura de projeto da pisada e o corpo de cada degrau baixa a "saliência" para dar lugar a ela — útil para quem modela o revestimento dentro da altura do degrau (piso acabado = altura de projeto).

## 3. Intradorso liso até a quina

Na escada de laje inclinada ("waist slab"), o fundo liso é paralelo à linha dos degraus e encontra o plano do chão um pouco depois do 1º espelho; até a 305ª o app cortava o fundo no plano do chão (um trecho reto apoiado). A opção nova continua a laje até o plano da face da frente do degrau mais baixo, que desce até encontrar o fundo — a escada termina numa quina, como nos detalhes em que a laje da escada entra na laje/fundação do piso de baixo. Abaixo do plano do chão, isso aparece com o terreno escavado ou com a escada elevada.

## 4. Janelas maiores que a tela (Workspace)

Gerenciadores de janelas mantêm a barra de título dentro da área de trabalho quando a tela muda de tamanho, para a janela nunca ficar sem como ser movida. No app, `Utils.caberNoContentor` faz o mesmo com as janelas flutuantes (Camadas, Ferramentas, Cores, Objetos, Propriedades, Depuração): altura/largura no máximo a do bloco que as contém (a divisão do Workspace ou o navegador) — a lista rola por dentro — e a posição volta para dentro, com o título e as bordas alcançáveis. Um vigia confere a cada 0,7 s (e ao soltar o mouse e ao redimensionar), sem mexer durante um arraste.

## 5. Ctrl+clique (2D)

- **5 → 4 ao soltar:** o clique num Piso/Teto/Telha/Texto/Retículo abria o gizmo de reedição de forma, que tira o objeto da lista do mapa enquanto ele é editado (fica num rascunho) — continuava selecionado, mas os botões Fundir/Agrupar contavam só os objetos da lista. O gizmo (de um objeto só) agora abre só com um elemento selecionado.
- **Toggle no Substituir:** Ctrl+clique num elemento que já estava selecionado o tira da seleção (o que acabou de entrar no pointerdown do mesmo clique fica).

## Fontes

- Autodesk — Revit: View Range (plano de corte, topo, base, profundidade de vista): https://help.autodesk.com/cloudhelp/2023/ENU/Revit-DocumentPresent/files/GUID-D5545CBE-822F-4A55-820E-6813AAA63888.htm
- Microsol Resources — Making the Most Out of the Revit View Range: https://microsolresources.com/tech-resources/article/revit-view-range/
- CADdetails — 14 Tips to Understand Revit Railings (hospedeiro, offset, Select New Host): https://caddetailsblog.com/post/14-tips-to-understand-revit-railings
- AUGI — Railings: hospedar no banzo/longarina da escada: https://forums.augi.com/archive/index.php/t-106725.html
- buildingSMART — IFC4 IfcBuildingStorey (pavimento, elevação, contenção espacial): https://standards.buildingsmart.org/IFC/RELEASE/IFC4/FINAL/HTML/schema/ifcproductextension/lexical/ifcbuildingstorey.htm
- ARKANCE (Dennis Collin) — Revit Tip: Modelling Stairs and Slab Intersections: https://emea.support.arkance.world/hc/sk/articles/36471221025682-Revit-Tip-Modelling-Stairs-and-Slab-Intersections
- Eng-Tips — junção lisa entre o piso e a laje inclinada (waist slab) da escada: https://eng-tips.com/threads/a-smooth-joint-between-a-floor-amp-the-waist-slab-of-the-in-place-concrete-stair-in-revit.469261
- CSJM University — Stairs (material didático): https://gyansanchay.csjmu.ac.in/wp-content/uploads/2021/12/Stairs.pdf
- Mozilla Bugzilla 1255645 — janelas/diálogos mantidos dentro da área visível: https://bugzilla.mozilla.org/show_bug.cgi?id=1255645
