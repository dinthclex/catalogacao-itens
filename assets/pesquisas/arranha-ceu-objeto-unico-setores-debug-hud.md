# Pesquisa 51 — [238ª rodada, 13/10/2026] Arranha-céu objeto único × peças, setores por andar, debug de setores/chunks e HUD do 3D

Rodada de engenharia (sem pesquisa de tipologias novas): as decisões abaixo vêm de medições feitas no próprio app (testes automatizados com o mapa de exemplo do arranha-céu: 2 prédios, 7.724 objetos, 1.351 paredes) e da documentação do three.js.

## 1. Por que "objeto único" renderiza mais rápido
| | Prédio de peças (24 andares) | Objeto único (qualquer nº de andares) |
|---|---|---|
| Objetos no mapa | ~9.000 (cada parede, móvel, equipamento) | 1 |
| Visto de fora | casca opaca (6 chamadas) + peças externas (platibanda, casas de escada…) | exterior fundido por material: ~18 malhas / ~18 chamadas |
| Interior | construção sob demanda por andar (CullingPredial), fusão por andar (BuildingBakingManager) | andar = setor: montado só com a câmera dentro (andar atual completo, vizinhos só com o núcleo), descartado a mais de 2 andares |
| Edição | peça a peça (apagar uma parede, scripts, grafos elétrico/hidráulico/rede) | só o objeto inteiro (nome, andares, fachada) |
- Chamadas de desenho ("draw calls") custam CPU por malha; malhas com o mesmo material podem ser fundidas numa só (técnica usada pelo `Pecas.finalizar` do ObjDet) e objetos repetidos viram `InstancedMesh` (uma chamada para N cópias — mesas, cadeiras e monitores dos andares).
- Pele de vidro com UMA textura (um vão de 1,5 m × um andar de 3,6 m, com testeira e montantes desenhados) e as UVs das 4 fachadas escaladas para repetir por vãos × andares: as 4 fachadas usam o mesmo material → 1 chamada. A face do vidro aponta para fora (FrontSide): de dentro ela é descartada e se vê a cidade pelo vidro interno translúcido.
- Setorização por andar segue a ideia de "células e portais" / PVS: dentro de um andar, a laje e o forro tampam os outros; só o andar da câmera precisa existir, e dos vizinhos só o que se vê pela escada (o núcleo).

## 2. Medições do arranha-céu de peças (antes → depois)
- Malhas na cena com o prédio visto de fora: **6.382 → ~1.040**. 5.333 delas eram patch cords (tubo, plugues e 8 fios por ponta, cada fio com material próprio) de TODOS os andares, construídos ao abrir o 3D e só escondidos. Agora os cabos cujas pontas estão em andares não montados não são construídos; quando um andar é montado ou desmontado, os cabos são refeitos (0,5 s depois da última mudança).
- A casca opaca demorava a aparecer: o 1º quadro depois de abrir o 3D entregava aos ganchos por quadro um delta de tempo NEGATIVO (−4,4 s medido), e o temporizador da casca ficava ~4–5 s parado (≈45 s a 2 quadros/s). O delta agora é limitado a 0–0,25 s na origem (EnvironmentTimeSystem).

## 3. Debug: setores e chunks como caixas
- Uma única `THREE.LineSegments` com cor por vértice (12 arestas por caixa), refeita a cada 0,4 s, `depthTest` desligado para ver através das paredes; limite de 6.000 caixas.
- Fontes das caixas: blocos de 8 m do ChunkCulling (caixa da geometria × matriz de mundo), setores instanciados da plateia (`InstancedMesh.computeBoundingBox`), zonas do InteriorCulling (caixas em coordenadas de mundo já calculadas), andares dos arranha-céus (montado/vizinho/oculto/pendente), casca dos prédios de peças e caixas 'setor-render' do mapa.
- Teatro Colón em debug (teste): 24 setores de cadeiras, 38 blocos de 8 m, 5 zonas.

## 4. Interface do "Ver em 3D"
- Rodapé numa linha só (`flex` + `space-between`) empurrava itens para fora em telas estreitas/textos longos: virou coluna à direita (uma informação por linha, alinhada à direita, com fundo translúcido); a dica de teclas fica sozinha no canto inferior esquerdo.
- "Janela preta solta" e menu do "+" no meio da tela: o vigia de janelas da 236ª ("janela fora da tela volta ao ganhar foco") tratava painéis que deslizam (fechados com `transform: translateX(100%)`, posicionados só pelo CSS) como perdidos e os centralizava. Agora só janelas com posição guardada/arrastada (left/top inline) e sem transform de deslize são trazidas de volta.

Fontes: three.js — documentação de `InstancedMesh`, `LineSegments`, `BufferGeometry` e `Material.side` (threejs.org/docs); MDN — `Element.getBoundingClientRect()` e `transform` (developer.mozilla.org); medições: testes t238a, t238b e t238c (scratchpad do projeto).
