# Forro suspenso com tirantes, tracejado gigante recortado, chapa estampada em pirâmide e comando de maxim-ar por haste — [330ª]

Notas de pesquisa da 330ª rodada (07/11/2026). Medidas reais em metros; marcas fictícias.

## 1. Forro modular removível: módulo, placa e suspensão

- **Módulo × placa.** As medidas nominais de um forro modular (625 × 625, 1250 × 625 mm; no app, 120 × 49 cm medido na obra) são a distância **entre eixos** dos perfis.
  - A placa é menor: o vão livre entre as abas é o módulo menos a aba (24 mm).
  - A placa apoia alguns milímetros em cada aba. Por isso fica em torno de 1 cm menor que o módulo (ex.: 603 a 615 mm para o módulo de 625).
  - O app agora guarda o **módulo entre eixos** e calcula a placa como o módulo menos a folga (1 cm por padrão, editável).
- **Medidas de obra.** Numa sala de 343,5 cm com 7 placas, o módulo real é 49,07 cm.
  - Com o módulo nominal de 49 cm, o vão daria 7,01 módulos. Antes, o app criava uma 8ª fileira de meio centímetro.
  - Com "Dividir o vão por igual", o módulo se ajusta quando a diferença é pequena (até 12 % de um módulo).
- **Perfis principais × secundários.** Os perfis principais ficam pendurados e correm contínuos; os secundários (travessas) encaixam entre eles. Nos manuais, os pendurais ficam a cada ~1,2 m (4 pés) ao longo dos principais.
  - Os pendurais são arames galvanizados (ex.: 12 ga ≈ 2,1 mm) ou tirantes com regulador.
  - Ficam presos em furos da alma do perfil e sobem na vertical até a laje.
  - No app (pedido do usuário):
    - o alumínio corre paralelo ao lado menor do módulo e leva os arames;
    - o PVC corre paralelo ao lado maior;
    - a aba do alumínio tem um sulco central (perfil "estriado", com linha de sombra).
- **Altura dos arames.** Os arames vão até o teto ou laje acima do forro.
  - O app procura o objeto de teto/laje/piso mais baixo acima do forro que cobre o centro dele.
  - Sem nenhum, usa a altura do andar das Configurações 2D (2,8 m por padrão).

## 2. Tracejado gigante (mapa 2D a 6400 %)

- No canvas 2D, um contorno tracejado é convertido em um segmento por traço ao longo do caminho inteiro, inclusive fora da tela. A 6400 %, um arco de porta de 1,2 m tem ~1,8 milhão de px.
- Solução genérica:
  - gravar o caminho montado (`moveTo`/`lineTo`/`arc`/`ellipse`/curvas);
  - no `stroke()` com tracejado de um caminho maior que 4 telas, achatá-lo em px de tela;
  - cortar cada segmento na área visível (Liang–Barsky);
  - traçar só os trechos visíveis com `lineDashOffset` igual à distância percorrida, para o tracejado não "nadar" ao arrastar.
- **Arcos enormes.** São subdivididos recursivamente. Um pedaço cuja caixa (corda + flecha) não cruza a tela vira um salto reto, com a diferença de comprimento anotada. Só o trecho visível é achatado no passo fino (erro < 0,25 px).

## 3. Porta 5: chapa estampada em pirâmide

- Pelas fotos da porta (pasta "porta 5"), cada painel é uma chapa estampada em pirâmide rasa, com 4 faces triangulares do contorno até um vértice no centro.
- O "X" é o conjunto das 4 arestas que sobem dos cantos. Não há nervuras nem base: o verso é a mesma chapa, côncava.
- Com luz lateral, cada face fica num tom.

## 4. Maxim-ar com comando por haste

- Bandeiras altas (acima de ~2,2 m) costumam ter um comando na altura da mão: uma alavanca (ou manivela) liga-se a uma haste vertical que sobe até o caixilho móvel.
- No alto, um braço articulado (biela) transforma o curso da haste na abertura da folha.
- No app, o braço tem comprimento fixo: a posição da haste é calculada pela posição da bandeira, como numa biela-manivela.

## Fontes

- [Armstrong — Instalação dos forros suspensos (PDF)](https://direct-www.armstrongceilings.com/content/dam/armstrongceilings/commercial/latin-america/pt-br/instalacao/instalacao-dos-forros-suspensos.pdf)
- [Armstrong — Suspended ceilings installation instructions (PDF)](https://direct-www.armstrongceilings.com/content/dam/armstrongceilings/commercial/north-america/installation-and-maintenance/suspended-ceilings-installation-instructions.pdf)
- [Rockfon — Grid installation](https://www.rockfon.com/documents-and-resources/ceiling-installation/grid-installation/)
- [Rockfon — Standard exposed grid system installation guide (PDF)](https://www.rockfon.com/syssiteassets/rockfon-na/installation/install-guide/rockfon_standard_exposed_grid_system_installation_guide.pdf)
- [Perfil travessa T clicado 24 × 625 mm (Orçamentor)](https://orcamentor.com/insumo/39569/)
- [Perfil travessa T clicado 24 × 1250 mm (Orçamentor)](https://orcamentor.com/insumo/39570/)
- [Liang–Barsky algorithm (Wikipedia)](https://en.wikipedia.org/wiki/Liang%E2%80%93Barsky_algorithm)
- [Liang-Barsky Line Clipping (SIGGRAPH HyperGraph)](https://education.siggraph.org/static/HyperGraph/scanline/clipping/lbalg.htm)
- [Skia — SkDashPath.cpp](https://skia.googlesource.com/skia/+/74015ed/src/utils/SkDashPath.cpp)
