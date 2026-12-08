# Bocel como extensão da escada, texturas em metros, zoom do piso recortado, traços guia na seleção e padrões da versão exportada (305ª rodada)

## 1. Por que o bocel não entra na medida da escada

- **O que é:** o bocel (em inglês *nosing*) é a borda da pisada que avança sobre o espelho do degrau de baixo — no app, uma placa de 2 cm na frente de cada degrau.
- **Como a escada é medida:** o **espelho (e)** é a distância vertical entre as bordas de duas pisadas seguidas; o **piso (p)** é a distância horizontal de um espelho ao outro. Nos códigos americanos (IRC R311.7.5) a profundidade da pisada é medida "entre os planos verticais das projeções mais avançadas" das pisadas vizinhas — de nariz a nariz —, ou seja, o avanço do bocel sobre o degrau de baixo é **descontado**; o bocel é limitado à parte (projeção de 3/4" a 1 1/4", isto é, ~1,9 a 3,2 cm, quando existe).
- **NBR 9050:** espelhos de 16 a 18 cm, pisos de 28 a 32 cm e 63 ≤ p + 2e ≤ 65 cm (fórmula de Blondel), iguais em todo o lance; quando há bocel, a projeção sobre o piso de baixo é pequena (no máximo 1,5 cm).
- **Consequência:** largura, profundidade, altura total, número de degraus e a conferência de Blondel/NBR não mudam com o bocel. Ele é um **acréscimo** (o avanço e a espessura acima da pisada). Se entrasse na medida, ligar/trocar o bocel mudaria a altura dos degraus — o que a norma não permite (espelhos iguais) e o que acontecia no app até a 304ª (o corpo do degrau baixava a cada mm de "Bocel acima da pisada").
- **No app (305ª):** "Bocel acima da pisada (mm)" agora **sobe a placa**; o degrau fica com a altura de projeto. O último bocel passa da altura total pela mesma medida — como na obra, em que o revestimento acompanha o piso acabado do andar de cima. O texto foi para a documentação do objeto Escada (Mapa › Planta baixa › Ferramentas › Objetos › Acessar modelos).
- **Comprimento e deslocamento:** com o comprimento informado, a sobra (largura − comprimento) é repartida entre os lados na proporção das folgas automáticas (15,5 : 14,5); comprimento = largura e deslocamento 0 deixam a placa exatamente nas bordas da escada (antes ficava 5 mm para um lado).
- **Texturas:** o shader do bocel usa o mesmo desenho nas três orientações e declarava os uniforms três vezes — o programa não compilava e a placa sumia. Agora cada uniform é declarado uma vez.

## 2. Texturas "embaçadas" (viga e outros objetos)

- **Causa:** as texturas repetidas dos objetos detalhados (concreto, tijolo, tábuas, telha, chapa perfurada, piso xadrez…) usavam as UVs 0–1 de cada face da caixa com **uma** repetição só (comprimento ÷ tamanho do desenho × altura ÷ tamanho). Nas faces com outra medida (topo/fundo pela profundidade, pontas da viga, lados estreitos do pilar) o desenho ficava espremido várias vezes — o mipmap faz a média dos texels e a face parece borrada — ou esticado (pixels grandes). O arredondamento da repetição (mínimo 1) esticava as faces pequenas. O concreto das vigas/pilares com reentrâncias usava um desenho de 256 px esticado na peça inteira.
- **Solução para todos (ObjDet.texMetro + Pecas.add):** a repetição passa a ser por **metro** (1 ÷ tamanho do desenho) e as UVs de cada peça são refeitas em metros, projetadas pela orientação de cada face (topo/fundo: x, z; lados: x, y ou z, y) — a mesma densidade em todas as faces, em qualquer medida, e o desenho continua de uma peça para a outra (técnica de projeção por eixo dominante, como o *box/triplanar mapping*). Os desenhos são rasterizados com 4× mais pixels (mesmo desenho, mais nítido) e o filtro anisotrópico vai ao máximo da placa de vídeo (até 16×), o que mantém a nitidez em ângulos rasantes.
- **Ficaram como estavam (de propósito):** fachadas por módulo de vão/andar (o desenho é um vão inteiro), dutos e o pilar redondo (cilindro), madeira/tecido de móveis (desenho pensado por face).

## 3. Piso selecionado travando perto de 6400%

- A 298ª recortou na área visível o contorno, o preenchimento e o gizmo; faltavam os **tracejados** do piso ativo (contorno dos recortes, das regiões e dos volumes) e o preenchimento/contorno das regiões. Medido num piso com recorte e regiões: a 6400% a base mandava ao canvas ~6,2 milhões de px de tracejado (cada traço do tracejado é desenhado) e ~18,6 milhões de px de geometria; agora ~30 mil px em qualquer zoom. O pontilhado das regiões passou a ser desenhado só na parte visível.

## 4. Traços guia nas ferramentas de seleção

- Ctrl+A, retângulo/laço/elipse e "Mover selecionados" percorrem `_forEachSelectableEl`, que não listava `tracos2d`; agora lista (respeitando a camada visível/interagível), e mover/escalar/girar/histórico tratam o traço como a medida (pontas x1/y1–x2/y2).

## 5. Padrões do app na versão exportada

- **Aviso amarelo do nome da conferência:** novo habilitador em Configurações › Catálogo › 🗂️ Conferência de patrimônio (`avisoNomeConferencia`, padrão ligado).
- **📌 Definir padrões (exportador › 🔬 Detalhada):** lê da pré-visualização as configurações (banco da prévia) e as preferências de tela (localStorage da prévia), sem o que é passageiro (identificador do aparelho, log, últimos usados, históricos, sessões…), e grava em `js/funcionalidades-ativas.js` como `window.PADROES_APP`. Na versão exportada, `DB.getSetting`/`getAllSettings` devolvem o padrão quando a configuração não está gravada (o que a pessoa muda continua dela; "Configurações de fábrica" volta aos padrões) e as preferências de tela ausentes são preenchidas uma vez. A prévia reabre com os padrões (fragmento `#padroes305=` da URL — em file:/// o Chrome zera o nome do iframe ao navegar).

## Fontes

- ABNT NBR 9050 — Acessibilidade a edificações, mobiliário, espaços e equipamentos urbanos (escadas: dimensionamento de pisos e espelhos, bocel).
- International Residential Code (IRC) R311.7.5 — Treads and risers; nosing projection: https://www.jaspector.com/codes/irc-2018/ch03-building-planning/stairway-tread-riser-handrail-details-irc-2018/
- Viewrail — Tread depth and risers: https://resources.viewrail.com/code-compliance/stair-code/tread-depth-and-risers
- InspectAPedia — Building stair tread nose projection: https://inspectapedia.com/Stairs/Stair_Tread_Nose.php
- PUC Goiás — Escadas (material didático): https://professor.pucgoias.edu.br/sitedocente/admin/arquivosUpload/17452/material/ESCADA.pdf
- three.js — Texture (repeat, wrapS/wrapT, anisotropy) e WebGLRenderer.capabilities.getMaxAnisotropy: https://threejs.org/docs/#api/en/textures/Texture
- MDN — Window.name e fragmento de URL (passagem de dados ao iframe): https://developer.mozilla.org/en-US/docs/Web/API/Window/name
