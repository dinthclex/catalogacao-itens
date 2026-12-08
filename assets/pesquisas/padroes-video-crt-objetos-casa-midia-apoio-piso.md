# 314ª rodada — padrões de vídeo do tubo, objetos novos (casa, mídia, mercearia, rua), caneta que escreve e alinhamento automático ao piso

Pesquisa de apoio às entregas parciais 1 e 2 da 314ª rodada (31/10/2026). Medidas em metros no app; marcas sempre fictícias.

## 1. TV e monitor de tubo: linhas, varredura e sistemas de cor (entrega parcial 1 — `js/objetos/crt-sistemas-tv.js`)

| Linhas | Campos/s | Onde/quando | Observação |
|---|---|---|---|
| 343 | 60 | EUA, RCA, anos 1930 (experimental) | anterior ao padrão NTSC de 1941 |
| 405 | 50 | Reino Unido (BBC, 1936–1985) | System A, VHF, P&B |
| 441 | 50 | Alemanha (1937) e França (pré-guerra) | experimental |
| 525 | 60 (59,94 com cor) | Américas, Japão — System M | NTSC e PAL-M usam 525/60 |
| 625 | 50 | Europa, Ásia, África, Argentina — B/G, I, D/K, N | PAL, SECAM, PAL-N |
| 819 | 50 | França (1949–1983) — System E | P&B, alta definição analógica |
| 1125 | 60 | Japão — Hi-Vision/MUSE (1989) | HDTV analógica; hoje 1080 linhas ativas |

- **Entrelaçado**: cada quadro tem 2 campos (linhas ímpares, depois pares) — 25 ou 30 quadros/s mostrados como 50/60 campos/s, para reduzir a cintilação sem dobrar a banda. **Progressivo**: todas as linhas em cada varredura.
- **50/60 Hz**: o campo foi amarrado à frequência da rede elétrica para que o "zumbido" (hum) da fonte ficasse parado na tela; com rede e campo diferentes as barras de zumbido sobem/descem.
- **NTSC** (1953, EUA/Japão/América Latina): subportadora de cor 3,579545 MHz, quadratura I/Q; **PAL** (1967, Europa): fase alternada por linha, 4,43361875 MHz; **PAL-M** (Brasil, 1972): 525/60 com codificação PAL e subportadora 3,575611 MHz; **SECAM** (França/URSS): cor sequencial por FM. Um receptor que não reconhece a cor mostra P&B; com campos de outra frequência a imagem rola (sem trava vertical).
- Brasil: canais VHF 2–13, faixas de 6 MHz (System M).

Fontes:
- ITU-R BT.470-6 — Conventional television systems: https://www.itu.int/rec/R-REC-BT.470
- Wikipedia — Broadcast television systems: https://en.wikipedia.org/wiki/Broadcast_television_systems
- Wikipedia — PAL-M: https://en.wikipedia.org/wiki/PAL-M
- Wikipedia — 405-line television system: https://en.wikipedia.org/wiki/405-line_television_system
- Wikipedia — 819-line: https://en.wikipedia.org/wiki/819_line

## 2. Objetos novos (entrega parcial 2 — `js/objetos/od-objetos-casa-midia-urbano.js`)

- **Tomadas e adaptadores** — ABNT NBR 14136: pinos Ø 4,0 mm (10 A) e Ø 4,8 mm (20 A), 19 mm entre fase e neutro, terra no meio, rebaixo de proteção na tomada; padrão antigo com pinos chatos (NEMA 1-15, 6,3 × 1,5 mm) ou redondos sem rebaixo; adaptadores com certificação Inmetro; "T" limitado a 10 A no total. Adaptar 20 A → 10 A é proibido (aquece).
- **Vídeo** — HDMI tipo A 14 × 4,55 mm; DisplayPort 16,1 × 4,8 mm; Mini DP 7,5 × 4,6 mm; USB-C 8,25 × 2,4 mm; VGA (DE-15, RGB analógico + sincronismos), DVI-D/DVI-I (TMDS digital; o DVI-I leva também os pinos analógicos), HDMI = TMDS + áudio + CEC. Passivos: DVI-I ↔ VGA, HDMI ↔ DVI-D, DP++ → HDMI. Ativos (com chip e alimentação USB): HDMI → VGA, VGA → HDMI, HDMI ↔ AV (RCA, NTSC/PAL).
- **Cadeado** — tamanhos pela largura do corpo (20, 25, 30, 40, 50, 60 mm), haste de aço cementado Ø 3,5 a 8 mm; de segredo com 4 anéis (10 000 combinações).
- **Garrafa de água** — PET 500 mL Ø ~6,5 × 21 cm e 1,5 L Ø ~9 × 32 cm, gargalo PCO 1881 (28 mm); squeeze 750 mL; inox de parede dupla com vácuo; vidro 1 L.
- **Filtro de água** — talha de barro com 2 potes (água a filtrar em cima, filtrada embaixo), 2 ou 3 velas cerâmicas (carvão ativado + prata coloidal, ~1 L/h cada), 4 a 10 L; o barro resfria pela evaporação nos poros; versões mistas (reservatório plástico em cima) e todas de plástico; purificador de parede com refil. ABNT NBR 16098.
- **Fitas** — transparente de BOPP 12 mm × 30/33 m (núcleo 25 mm), empacotamento 45/48 mm (núcleo 76 mm); crepe de papel crepado 18, 24 e 48 mm × 50 m.
- **Discos ópticos** — todos Ø 120 × 1,2 mm, furo de 15 mm. CD: 780 nm, trilha 1,6 µm, 700 MB/80 min; DVD: 650 nm, 0,74 µm, 4,7 GB/camada; Blu-ray: 405 nm, 0,32 µm, 25 GB/camada. Caixas: jewel case 142 × 125 × 10,4 mm; DVD 190 × 135 × 14 mm; Blu-ray 171 × 135 × 11 mm.
- **Fitas magnéticas** — cassete compacta (Philips, 1963) 100,4 × 63,8 × 12 mm, fita de 3,81 mm a 4,76 cm/s (C-60 = 30 min por lado); VHS (JVC, 1976) 187 × 103 × 25 mm, fita de 12,65 mm, varredura helicoidal, T-120 = 2 h em SP.
- **Aparelho cassete** — deck de rack de 430 mm (largura padrão de áudio), cabeçotes de gravação/reprodução e apagamento, cabrestante a 4,76 cm/s, Dolby B/C; gravador portátil com alto-falante.
- **Hortifrúti e mercearia** — tamanhos médios de feira (cebola Ø 6–8 cm, batata 80–150 g, cenoura 16–20 cm, raiz de aipim 25–40 cm, maço de couve-manteiga); embalagens de varejo: açúcar e farinha 1 kg, fermento químico em pote de 100 g, fermento biológico seco em sachê de 10 g, latas de 200 g (peso drenado ~170 g), azeitonas em vidro de 200 g, macarrão 500 g.
- **Caixa de cabo de rede** — 305 m (1000 pés) em caixa "Reelex" ~36 × 40 × 20,5 cm, 9–12 kg; Cat5e 100 MHz, Cat6 250 MHz (com cruzeta), 4 pares 24/23 AWG; ANSI/TIA-568 e ISO/IEC 11801.
- **Tampa de bueiro** — tampão de ferro fundido dúctil Ø 60 cm classe D400 (40 t no ensaio) para vias; ABNT NBR 10160; redonda porque não cai pelo próprio furo; grelha de boca de lobo; tampa de concreto de caixa de inspeção.
- **Gradil e defensa** — gradil tubular de calçada ~1,1 m; defensa metálica semimaleável de lâmina em "W" de aço galvanizado, módulos de 4 m, ~75 cm de altura (ABNT NBR 6971).
- **Fruteira, escorredor, cesto de roupa** — modelos de mercado (arame cromado de 1 e 2 andares e plástico; escorredor aramado de 16 pratos ~45 × 33 cm e de plástico com tampa; cesto dobrável de tecido com aro de arame e retangular de 60 L com tampa).
- **Caneta de tubo transparente** — corpo sextavado de poliestireno cristal (~149 mm), carga com tinta à base de óleo, ponta de latão com esfera de tungstênio de 1,0 mm, tampa ventilada (furo de segurança contra asfixia — ISO 11540) e tampão traseiro. No app: E na tampa ou R na mão tira/põe; destampada, mirando uma folha de papel ou um mural, "✍️ Escrever" abre a folha para escrever; o traço vira o conteúdo (textura) do objeto.

Fontes:
- ABNT NBR 14136 (plugues e tomadas); Inmetro: https://www.gov.br/inmetro
- HDMI Licensing — especificação: https://www.hdmi.org/spec ; VESA DisplayPort: https://vesa.org/displayport-developer/
- ECMA-130 (CD-ROM), ECMA-267 (DVD); Blu-ray Disc Association: https://www.blu-raydisc.info
- IEC 60094 (cassete de áudio); Wikipedia — VHS: https://en.wikipedia.org/wiki/VHS
- ABNT NBR 16098 (aparelhos para melhoria da qualidade da água); Wikipedia — Filtro de barro: https://pt.wikipedia.org/wiki/Filtro_de_barro
- ANSI/TIA-568.2-D; ABNT NBR 10160 (tampões e grelhas); ABNT NBR 6971 (defensas metálicas)
- ISO 11540 (tampas de canetas — segurança)

## 3. Alinhamento automático ao piso ("apoio na laje") — `js/apoio-laje-3d.js`, `js/mapping.js`, `js/mapconfig.js`

Do arquivo enviado pelo usuário, *prompt-IA objetos dentro do piso.txt*: switch principal nas Configurações 2D; seletor "Aplicar a todos os objetos" / "Aplicar apenas aos objetos selecionados (lista de IDs ou tags)"; lógica central no gerenciador do mapa (não no objeto piso); base real pelo `THREE.Box3().setFromObject(objeto)`; puxada suave com Tween.js.

Como ficou:
- Desligado (padrão): Y global = andar × altura do andar + Y local, exatamente (ex.: objeto a 2,9 m dentro de um piso a 2,8 m com 12 cm continua a 2,9 m).
- Ligado: com o 3D aberto, um laço de 200 ms detecta o objeto que mudou e ficou parado 350 ms ("soltou"); mede a base real da malha com `Box3`; se a base caiu dentro da espessura de uma laje/piso (ou até 15 cm abaixo) e o objeto passa do topo, sobe até o topo com TWEEN (motor próprio `js/lib/tweenengine.js`, mesma sintaxe da Tween.js, Easing.Quadratic.Out, 450 ms) e a elevação é gravada nos dois mapas (3D e 2D) — o que está apoiado em cima sobe junto. Com o 3D fechado, a regra pelos dados (Mapping) é gravada ao salvar o mapa.
- Modo "apenas da lista": IDs, tipos, nomes, camadas ou #tags separados por vírgula; botão "➕ Adicionar os objetos selecionados no 2D".

Fontes:
- three.js — Box3.setFromObject: https://threejs.org/docs/#api/en/math/Box3.setFromObject
- tween.js — guia do usuário: https://github.com/tweenjs/tween.js/blob/main/docs/user_guide.md
