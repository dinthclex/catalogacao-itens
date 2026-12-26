# 259 — Segunda pesquisa: o que ainda pesava depois das otimizações (372ª rodada)

Depois da primeira leva (nota 257), a bancada foi rodada de novo. O que continuou aparecendo, e como as engines tratam cada caso:

## 1. Mundo grande: andar faz a memória crescer
**Medido:** andando 2,8 km pela cidade de teste, as geometrias na placa iam de 429 para 2.015 — o carregamento por distância
(js/scene-streamer.js) descarrega móveis e detalhes longe, mas nunca as "estruturas" (prédios, estradas, peças grandes).

**Como as engines fazem** — Unreal, World Partition ([documentação](https://dev.epicgames.com/documentation/en-us/unreal-engine/world-partition-in-unreal-engine)):
o mundo é uma grade de células (12.800 cm por padrão) e uma "fonte de streaming" (o jogador) carrega as células dentro do *loading range*
(25.600 cm por padrão); cada célula fica "descarregada" (fora da memória), "carregada" (na memória, invisível) ou "ativada" (visível); as
células que saem do alcance são descarregadas, e as HLODs representam de longe o que não está carregado.

**Feito na 372ª (2ª leva):** as estruturas além da distância visível (+20 % e 40 m de folga) também saem da cena e voltam para a fila
(js/scene-streamer.js), e são montadas de novo ao entrar na distância visível. Medindo, apareceram mais dois vazamentos que impediam o
descarregamento de funcionar:
- **objeto detalhado saía pela metade** — o grupo de topo de um objeto detalhado (prédios, carros…) não tem o "pick" no topo; o descarregamento
  tirava só as partes com pick e deixava o grupo e as janelas/fachadas; ao voltar, o objeto era montado de novo ao lado das sobras
  (js/engine3d.js descarregarObjetos: agora o grupo sai inteiro);
- **a sincronização da Planta remontava tudo o que estava descarregado** — ao gravar o mapa, MapView._sync3DLive pedia "refazer" para cada
  objeto sem malha viva; os 312 prédios descarregados voltavam todos para a cena e saíam da fila (nunca mais eram descarregados). Agora o
  objeto que está na fila não é remontado por esse pedido (será montado com os dados atuais quando entrar no raio).

Resultado (andando 2,8 km pela avenida, 300 m): nós na cena 21–25 mil → 1,6–4,7 mil; geometrias na placa no fim do caminho 3.376 → 1.862;
o percurso da bancada pela cidade, que fazia o navegador de teste ficar sem memória, foi até o fim.

## 1b. Olhar em volta refazia o assado (descoberto na 2ª medição)
**Medido** (IF-mapa, do alto, olhando em 8 direções): depois de a cena "assentar" olhando para 0°, virar para 180° mostrava 5.700 malhas
de peças marcadas para assar mas não fundidas (vigas-calha, emendas, vigas, pilares). Causa: o corte por blocos/frustum esconde as peças fora
da vista, e o 🔥 Assar não fundia folha escondida (podia estar escondida por outro sistema: instâncias, andar, LOD) — a célula ficava
incompleta e era refeita quando a peça aparecia, direção a direção. Além disso, com 1 fps o assar só tinha 90 ms por quadro de ~1 s: as
49 células do IF levavam ~75 s para ficar prontas.

**Como as engines fazem:** o *static batching* da Unity combina os objetos marcados como estáticos antes do jogo rodar (na build) ou uma vez na
carga — não conforme o que está na tela naquele momento ([Unity — Draw call batching](https://docs.unity3d.com/Manual/DrawCallBatching.html)).

**Feito:** o motor marca a folha escondida só por estar fora da vista (userData.corte372) e o assar a funde como as visíveis; com muitas células
por fundir, o orçamento do assar acompanha o quadro (até 80 % do último quadro, máx. 600 ms). No IF-mapa: assado completo em ~10 s em vez de
~75 s; olhando para 180°, 7.709 (v1271) → 2.150 chamadas.

## 2. Interior: o custo é por pixel
**Medido:** dentro de uma sala do bloco de teste, 6 fps contra 23 fps olhando do alto, com MENOS chamadas de desenho — o tempo vai
no desenho de cada pixel (paredes texturizadas, material PBR, sombras) e nas camadas de objetos uma atrás da outra (*overdraw*).

**Como resolvem:**
- **Pré-passada de profundidade** (*depth pre-pass*): desenha toda a cena antes só com a profundidade, com um material barato; depois o
  desenho de verdade só calcula o pixel que ficou na frente (comparação de profundidade "igual"). Num cenário do three.js com shader caro,
  o autor mediu ~30 % de ganho, com o custo de passar a geometria duas vezes
  ([Implementing Depth Pre-Pass Optimization for Three.JS](https://cprimozic.net/blog/threejs-depth-pre-pass-optimization/)).
  Vale quando o pixel é caro e há muita sobreposição (interiores); em cena com poucos pixels sobrepostos, só acrescenta trabalho.
- **Corte por oclusão** (paredes escondendo salas inteiras) — o app já tem os setores e o corte por paredes (oclusao-cena.js).

**Para o app:** a pré-passada de profundidade como opção das Configurações 3D, ligada por padrão só nos interiores (próxima rodada).

## 3. Opções que remontam a cena inteira
**Medido:** cada troca de sombras, vidro, low poly etc. remonta a cena; no IF-mapa e no salão denso o navegador de teste (8 GB) chegou a
ficar sem memória na 2ª ou 3ª troca. **Feito na 372ª:** as texturas passaram a trocar ao vivo (só o material de cada malha) e desligar as
sombras não remonta mais. **Próximo:** ligar as sombras, vidro e low poly ao vivo (hoje ainda remontam tudo — no salão denso, religar as
sombras depois de desligadas fez o navegador de teste ficar sem memória).

## 4. Configurações 3D lentas para abrir com o 3D aberto
**Medido:** 3,4 a 10 s no navegador de teste. Parte era o 3D continuar desenhando atrás (por cópia, porque a janela cobre a vista);
parte, dezenas de módulos acrescentando seções depois de a janela abrir; parte, ícones de prévia por toDataURL; parte, os campos de cor
forçando o layout (corrigido). **Próximo:** montar a janela uma vez e guardar (só atualizar os valores ao reabrir).
