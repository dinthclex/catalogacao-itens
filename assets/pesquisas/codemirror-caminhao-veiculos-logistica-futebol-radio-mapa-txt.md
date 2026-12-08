# 315ª rodada — editor de código, caminhão compactador, veículos, logística, futebol, rádio de verdade e mapa em texto

Pesquisa de apoio às mudanças da 315ª rodada (31/10/2026). Medidas em metros; marcas e modelos dos objetos são fictícios.

## 1. Editor de código (CodeMirror 5) — arrastar seleciona o texto

- O CodeMirror 5 trata a seleção com o próprio `mousedown`; o problema era a janela de propriedades (que se arrasta/rola) receber o
  mesmo evento. Solução: o editor para a propagação de `mousedown`/`pointerdown`/`touchstart`/`wheel`, `dragDrop: false` (arrastar
  texto selecionado não vira "mover trecho"), `viewportMargin` pequeno e altura fixa (a rolagem é a do editor, não a da janela).
- Opções documentadas no manual: `dragDrop`, `viewportMargin`, `cursorScrollMargin`.

## 2. Caminhão coletor compactador (6x2, 9,6 m)

- Memoriais descritivos de prefeituras (pregões de caminhão compactador de 15 m³ e 19 m³) descrevem: caixa de carga de aço,
  **basculamento da caixa traseira (tampa/compactador) por 2 cilindros hidráulicos laterais**, tanque de chorume sob a caixa,
  sinalização com giroflex (rotativo âmbar no teto) e **faixas refletivas** vermelho/branco nas laterais e na traseira.
- No modelo: o cilindro de basculamento vai do chassi ao olhal da caixa e a camisa tem o comprimento da posição recolhida — a haste
  sai na mesma proporção do ângulo (braço e caixa sobem e descem juntos); a tampa traseira gira junto com a caixa (rígida); os
  amortecedores traseiros foram afastados da roda; a faixa refletiva virou 16 retângulos (vermelho/branco, nítidos em qualquer
  distância — a textura vermelha antes era ampliada e borrava); as lanternas laterais piscam em fase com o giroflex do teto
  (modos: automático em operação, ligado, desligado; laterais piscam, fixas ou desligadas).

## 3. Veículos — porta-malas, destruição e faróis em todos

- Tipos de abertura: tampa traseira de hatch/perua (dobradiça no teto), tampa de porta-malas de sedã (dobradiça na base do vidro),
  capô dianteiro nos carros de motor traseiro (porta-malas na frente), tampa da caçamba da picape (abre para baixo), portas traseiras
  da van (duas folhas laterais). Motos, tratores e barcos ganharam o mesmo sistema de dano (escurecer/amassar, fogo e fumaça, carcaça
  queimada após 60 s), faróis controláveis (automático/ligado/desligado) e reparo.

## 4. Logística — paletes, paleteiras e empilhadeiras

- **Palete PBR** (Padrão Brasileiro, ABRAS): 1,00 × 1,20 m, ~0,14 m de altura, 4 entradas, blocos; carga dinâmica na ordem de 1,2 t.
- **Europalete EPAL**: 0,80 × 1,20 × 0,144 m, carimbos EPAL e IPPC (ISPM 15 — tratamento fitossanitário de madeira para exportação).
- **Paleteira manual**: 2 500 kg, garfos de 1,15 m, largura 0,54 m (ou 0,685 m), altura abaixada 85 mm e erguida ~200 mm.
  **Elétrica**: 1,5–2,0 t, bateria (lítio 24 V nos modelos atuais), timão com botões de subir/descer.
- **Empilhadeira contrabalançada GLP 2,5 t** (fichas técnicas de fabricantes): comprimento até a face dos garfos ~2,5 m, largura
  ~1,15 m, protetor do operador (teto, FOPS) ~2,15 m, torre dupla de ~3 m, cilindro de GLP de 20 kg atrás.
  **Retrátil**: torre que avança entre as patolas, corredores estreitos (~2,7 m). **Elétrica 1,8 t**: bateria tracionária sob o banco.
- **NR-11**: operador treinado e habilitado, com identificação; equipamentos com sinal sonoro e luminoso de ré, teto de proteção,
  carga máxima indicada.

## 5. Futebol — bola e estádio

- **Regra 2 (IFAB) — a bola**: esférica, circunferência 68–70 cm, massa 410–450 g, pressão 0,6–1,1 atm. A bola "clássica" de 32
  gomos é um icosaedro truncado (12 pentágonos + 20 hexágonos). **Futsal nº 4**: 62–64 cm, 400–440 g, quique menor.
- **Regra 1 (IFAB) — o campo**: 90–120 × 45–90 m (internacional 100–110 × 64–75 m; recomendado 105 × 68 m), linhas de até 12 cm,
  círculo central de 9,15 m, área penal de 16,5 m (40,32 m de largura), área de meta de 5,5 m (18,32 m), marca do pênalti a 11 m,
  gol de 7,32 × 2,44 m, quarto de círculo de escanteio de 1 m.

## 6. Rádio — emissoras de verdade e chiado ao sintonizar

- Um navegador não tem acesso a um receptor de FM (não existe API web para sintonizar o rádio do aparelho). O que dá para fazer é
  tocar **as transmissões pela internet** das emissoras: o diretório aberto **Radio Browser** (vários servidores espelhados,
  `de1/de2/nl1/at1/fi1.api.radio-browser.info`) lista emissoras por país, estado e posição (`/json/stations/search?countrycode=BR&state=…`,
  `has_geo_info`, `geo_lat/geo_long`), com a URL do stream. A frequência FM quase sempre aparece no nome ("… FM 98,5"); quem não
  tem frequência vai para um canal livre do dial (◌).
- O chiado entre emissoras: ruído branco (AudioBuffer aleatório) → filtro passa-faixa (BiquadFilterNode) → realce de agudos; o volume
  da emissora cai com o quadrado da distância à frequência certa e o chiado sobe; um apito de batimento (oscilador) aparece perto da
  sintonia, como num super-heteródino mal sintonizado.
- Limites: precisa de internet; algumas emissoras bloqueiam reprodução de outro site (CORS) ou só têm stream `http://` (bloqueado em
  páginas `https://`); arquivo aberto em `file:///` funciona para tocar o áudio (elemento `<audio>`), mas a lista é guardada por 24 h.

## 7. Mapa em texto (planta ASCII) — importação tolerante e janela de correspondência

- Arquivos sem a linha `grade [C x L] = [Wm x Cm]`: os blocos de desenho (│ ─ ┌ ┐ └ ┘ ├ ┤ ┬ ┴ ┼ ou + - |) viram grades automáticas
  com célula de 0,35 × 0,70 m (a mesma proporção do exemplo — o caractere de fonte monoespaçada é ~2× mais alto que largo).
- Linha só com coordenadas (`4.5, 2.8, 0`) antes de um bloco = origem desse bloco (x, y/altura do andar, z); sem coordenadas, os
  blocos ficam um embaixo do outro, como no texto.
- Sem `legenda:` → legenda padrão (g, c, m, a, r, pr, eee, re, rd, x); caracteres que sobram seguem a escolha do usuário: ignorar,
  ir perguntando ou definir cada um (tabela caractere → modelo, guardada no aparelho).
- A janela de correspondência usa a origem no texto de cada parede/vão/objeto (linha e colunas) para ligar o cursor do texto ao
  destaque no 2D/3D e o clique no 2D/3D à seleção no texto.

## Fontes

- CodeMirror 5 — User Manual (opções dragDrop, viewportMargin): https://codemirror.net/5/doc/manual.html
- CodeMirror — Autoresize demo: https://codemirror.net/demo/resize.html
- Pirassununga/SP — Memorial descritivo: caminhão trucado com caçamba coletora de lixo: https://pirassununga.sp.gov.br/
- Guaçuí/ES — Projeto básico: contratação de caminhão compactador (2024): https://guacui.es.gov.br/arquivos/files/2024/07/arquivo/projeto_basico_contratacao_de_caminhao_compactador_1_669eab8643eb3.pdf
- Hyva / Usimeca — coletor compactador Gama 15: https://hyva.com/en-my/waste-management/usimeca-refuse-collection/gama/gama-15
- ABRAS — Manual de utilização do palete PBR: https://static.abras.com.br/pdf/manual-de-utilizacao-pbr-1.pdf
- ITAL/CETEA — Palete: como e por que padronizar: https://ital.agricultura.sp.gov.br/arquivos/cetea/informativo/v1n2/V1N2-Palete-comoPorquePadronizar.pdf
- EPAL — European Pallet Association: https://www.epal-pallets.org
- NR-11 — texto (Guia Trabalhista): https://www.guiatrabalhista.com.br/legislacao/nr/nr11.htm
- Ministério do Trabalho — Relatório AIR da NR-11: https://www.gov.br/trabalho-e-emprego/pt-br/assuntos/inspecao-do-trabalho/seguranca-e-saude-no-trabalho/relatorios-air/relatorio_air_nr-11_com_despacho_decisorio.pdf
- Yale — ficha técnica GP2.0–3.5N (empilhadeira a combustão): https://dev.yale.com/globalassets/coms/yale/brazil/documents/ice-pneumatic/gp2.0-3.5n_ficha-técnica.pdf
- Crown — especificações C-B 2,5–3,5 t: https://www.crown.com/content/dam/crown/pdfs/pt-br/specifications/portuguese-spec-c-b-25-35.pdf
- Crown — especificações RC 5500 / SC 5200: https://www.crown.com/content/dam/crown/pdfs/pt-br/rc5500-especificações-BR.pdf
- Hyster — ficha técnica paleteira P2.0–3.0S: https://www.hyster.com/globalassets/coms/hyster/brazil/documents/pallet-trucks/ficha-t%C3%A9cnica-p2.0-3.0s---hyster
- IFAB — Laws of the Game, Law 1 (The Field of Play): https://www.theifab.com/laws/latest/the-field-of-play/
- IFAB — Laws of the Game, Law 2 (The Ball): https://www.theifab.com/laws/latest/the-ball/
- Truncated icosahedron (Wikipedia): https://en.wikipedia.org/wiki/Truncated_icosahedron
- Radio Browser API (cliente e documentação): https://github.com/ivandotv/radio-browser-api
- Radio Browser API (resumo): https://publicapi.dev/radio-browser-api
- MDN — BiquadFilterNode: https://developer.mozilla.org/docs/Web/API/BiquadFilterNode
- Superheterodyne receiver (Wikipedia): https://en.wikipedia.org/wiki/Superheterodyne_receiver
- FM broadcasting (Wikipedia): https://en.wikipedia.org/wiki/FM_broadcasting
