# 245 — Grandes obras da história em 3D com níveis de detalhe (366ª rodada, lote 9)

Base para `js/objetos/obras-366-base.js` (texturas, arcos, cúpulas, minaretes, LOD), `obras-366-antigas.js`, `obras-366-medievais.js`,
`obras-366-modernas.js` e `obras-366-orientais.js`. Categoria **Construções** do catálogo; o Coliseu e a Torre de Pisa já existiam.
As medidas abaixo são as usadas nos modelos (≈ = arredondado ou estimado a partir de plantas e fotos; o modelo é uma aproximação).

## Como cada obra é montada (otimização para várias distâncias)
- **3 níveis de detalhe (LOD)** com troca suave (dithering): nível 0 (perto) tem as câmaras internas, os móveis, as treliças de verdade, os
  nichos, muqarnas e as faixas de caligrafia; nível 1 (média distância) tem os volumes e as aberturas, com menos segmentos; nível 2 (longe)
  é só a silhueta. Cortes: raio × 1,6 + 60 m e raio × 4 + 180 m.
- **Só os polígonos necessários:** peças iguais com o mesmo material são fundidas (uma chamada de desenho por material); os detalhes finos
  (tijolos, azulejos, mosaicos, vitrais, pietra dura, janelas do Empire State, treliça da Torre Eiffel) estão nas **texturas em metros**, não
  na malha. A treliça da Torre Eiffel no nível 1 é uma textura recortada (alphaTest): 918 triângulos no lugar de 20 mil.
- **Recursos do renderizador:** mármore e travertino com relevo (normal map/POM do Monumentos316) no nível 0; emissivo nos LEDs da Sphere,
  nas lâmpadas e no túnel da HZMB; água translúcida; vidro de dupla face. As texturas recortadas (treliça, jali) continuam ligadas mesmo com
  "Texturas dos objetos: desligadas", porque a forma está nelas.
- **Colisão** só no nível 0; nenhuma malha das obras entra no "assar automático" (que juntaria os níveis escondidos ao desenho).
- **Distância de renderização:** o padrão do app é 42 m (e 10 m no Modo leve). Para ver as obras de longe, aumente-a nas Configurações 3D.

## Antigas
| Obra | Medidas e partes usadas |
|---|---|
| Pirâmide de Quéops, Gizé (~2560 a.C.) | base de 230,3 m, 146,6 m original (138,5 m hoje), inclinação 51,8°; entrada norte a 17 m; corredor descendente até a câmara subterrânea; ascendente com os tampões de granito; câmara da rainha; Grande Galeria (8,6 m de altura, falsa abóbada); antecâmara; câmara do rei (10,5 × 5,2 × 5,8 m) com o sarcófago e as 5 câmaras de alívio; túnel de Al-Mamun |
| Partenon (447–432 a.C.) | estilóbata de 69,5 × 30,9 m; 8 × 17 colunas dóricas de 10,4 m com caneluras; tríglifos e métopas; frontões; cella com a Atena Partenos (~12 m) e o espelho d'água; versão de hoje em ruína |
| Panteão (113–125 d.C.) | rotunda de 43,3 m de diâmetro e 43,3 m de altura (cabe uma esfera); óculo de 8,2 m; 5 anéis de 28 caixotões; pórtico de 16 colunas de granito; inscrição M·AGRIPPA |
| Grande Muralha (Ming, séc. XVI) | trecho sobre a crista: muro de ~7,8 m com ameias, passadiço de ~5 m, torres de vigia de 2 andares com arcos, escada de acesso |

## Medievais
| Obra | Medidas e partes usadas |
|---|---|
| Santa Sofia (532–537; cúpula de 562) | cúpula de ~31 m a 55,6 m sobre pendentes; 40 janelas na base; 2 semicúpulas e exedras; galerias; nártex; versão mesquita com 4 minaretes, medalhões, mihrab, minbar e o lustre |
| Notre-Dame de Paris (1163–1345) | 128 m de comprimento, abóbada a 33 m, torres de 69 m, flecha de 96 m; arcobotantes; rosáceas; galeria dos reis; versão "incêndio de 2019" com o andaime |
| Cúpula de Florença (Brunelleschi, 1420–1436) | octógono de 45,5 m, cúpula dupla de arco agudo (quinto acuto), lanterna a 114,5 m; afresco do Juízo Final; tambor com óculos; campanário de Giotto e batistério |

## Modernas
| Obra | Medidas e partes usadas |
|---|---|
| Torre Eiffel (1887–1889) | 300 m (330 m com antenas); base de 124,9 m; andares a 57,6 m, 115,7 m e 276 m; 18.038 peças e ~2,5 milhões de rebites; curva dos pilares segundo o momento do vento; piso de vidro do 1º andar |
| Golden Gate (1933–1937) | 2.737 m; vão de 1.280 m; vãos laterais de 343 m; torres de 227 m; tabuleiro a 67 m, 27,4 m de largura; cabos de 0,92 m a 27,4 m um do outro; pendurais a cada 15,2 m; treliça de 7,6 m |
| Empire State (1930–1931) | 381 m (443,2 m com a antena), 102 andares; lote de 129 × 60 m; recuos; mirante aberto do 86º (320 m) e fechado do 102º (373 m); saguão art déco |
| Ópera de Sydney (1959–1973) | conchas que são gomos de uma esfera de 75,2 m de raio (solução esférica de Utzon); pódio de ~183 × 120 m; Sala de Concertos e Teatro; ~1 milhão de azulejos |
| Catedral de Brasília (1958–1970) | 16 pilares em hiperboloide (~90 t cada) sobre um círculo de 60 m; vitrais de Marianne Peretti (1990); nave 3 m abaixo da esplanada; anjos de Ceschiatti; campanário e batistério |
| Viaduto de Millau (2001–2004) | 2.460 m; 7 pilares (P2 com 245 m); mastros de 87 m; tabuleiro de aço de 32 m a ~270 m sobre o Tarn; vãos de 204 + 6 × 342 + 204 m |
| Burj Khalifa (2004–2010) | 828 m; planta em Y (núcleo hexagonal com 3 asas) e recuos em espiral; terraço do 124º andar a 452 m |
| Ponte HK–Zhuhai–Macau (2009–2018) | 55 km; estaiada no canal de Qingzhou (mastros em H com o "nó chinês"); ilhas artificiais; túnel imerso de 6,7 km (elementos de 180 × 38 × 11,4 m) |
| Sphere, Las Vegas (2018–2023) | 157 m de diâmetro, 112 m de altura; exosfera de LEDs (~54.000 m²); tela interna 16K (~15.000 m²); ~17.500 lugares |

## Persas, mogóis, timúridas e otomanas
| Obra | Medidas e partes usadas |
|---|---|
| Taj Mahal (1632–1653) | plinto de mármore de 95 m e 6,7 m; mausoléu de ~56,6 m de lado com cantos chanfrados; pishtaqs de ~33 m; câmara octogonal com a tela de jali e os cenotáfios; cúpula interna a 24,35 m; cúpula "cebola" sobre tambor; 73 m até o remate; 4 chhatris; 4 minaretes de ~40 m; mesquita e jawab de arenito com 3 cúpulas; jardim charbagh com o espelho d'água e o tanque central; portão sul |
| Túmulo de Humayun (1565–1572) | Mirak Mirza Ghiyas e o filho; terraço abobadado de 8 m de altura e 91 m de largura com 56 celas; mausoléu de 47 m; cúpula dupla de 42,5 m de mármore; remate de latão de 6 m; arenito vermelho com faixas de mármore; portões de 16 m; charbagh |
| Itimad-ud-Daulah (1622–1628) | mausoléu de ~23 m de lado em plinto de arenito de ~50 m e ~1 m; 4 torres octogonais de ~13 m; pavilhão (baradari) de teto curvo no telhado com jalis; 3 arcos por face; primeira grande pietra dura mogol |
| Mesquita do Xá/do Imã, Isfahan (1611–1630) | portal de ~27,5 m na praça com minaretes de 33,5 m; o vestíbulo gira ~45° para alinhar a mesquita com Meca; bloco de ~100 × 130 m; pátio com 4 iwans; cúpula dupla de 52 m (~25 m de diâmetro, 14 m entre as cascas); ~475.000 azulejos haft rangi |
| Registan, Samarcanda | Ulugh Beg (1417–1420): 56 × 81 m, portal de ~35 m, 4 minaretes de 33 m, pátio de 30 × 40 m, 50 celas, 4 salas com cúpula; Sher-Dor (1619–1636): tigres e sóis no tímpano, 2 cúpulas caneladas turquesa; Tilya-Kori (1646–1660): mesquita com o interior dourado |
| Mesquita Azul, Istambul (1609–1616) | Sedefkâr Mehmed Ağa; cúpula central de 23,5 m a 43 m; 4 pilares "pés de elefante" de ~5 m; 4 semicúpulas e exedras; ~260 janelas; >20.000 azulejos de Iznik; 6 minaretes (4 com 3 varandas, 2 com 2); pátio com pórtico de cúpulas e a fonte de abluções |

## Fontes consultadas (resumo)
- Wikipédia (en/pt): Great Pyramid of Giza, Parthenon, Pantheon, Great Wall, Hagia Sophia, Notre-Dame, Florence Cathedral, Eiffel Tower,
  Golden Gate Bridge, Empire State Building, Sydney Opera House, Cathedral of Brasília, Millau Viaduct, Burj Khalifa, Hong Kong–Zhuhai–Macau
  Bridge, Sphere (Las Vegas), Taj Mahal, Humayun's Tomb, Tomb of I'timād-ud-Daulah, Shah Mosque (Isfahan), Ulugh Beg Madrasa, Registan,
  Sultan Ahmed Mosque.
- UNESCO (fichas do Patrimônio Mundial de Humayun, Isfahan e Samarcanda); ASI (Archaeological Survey of India); Structurae; Archnet.
- Os dados históricos e o "porquê" de cada solução (arco, cúpula, fundação, vento, ponte, altura, sismo) estão no modo estudo das
  construções (nota 244, `js/objetos/estudo-construcoes-366.js`).
