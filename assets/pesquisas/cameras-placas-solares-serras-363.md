# 228 — Câmeras fotográficas, placas e aquecedores solares, serras, roda d'água e panetones (363ª rodada, lote H)

Pesquisa feita em 13/12/2026 para o lote H da 363ª rodada (páginas lidas; resumo em português).

## Câmeras fotográficas — história, ideias, problemas e soluções
- **Wikipedia, "Timeline of photography technology"** (https://en.wikipedia.org/wiki/Timeline_of_photography_technology): Wedgwood (c. 1800) com sais de prata, imagens que não se fixavam; Niépce (1826/27) com betume e exposição de pelo menos 8 h; daguerreótipo (1839); calótipo de Talbot (negativo/positivo, 1835/1841); colódio úmido de Archer (1851); Kodak nº 1 com filme em rolo (1888) e Brownie (1900); Leica 35 mm (1925); Kine Exakta, 1ª SLR 35 mm (1936); Polaroid de Land (1948); Contax S com pentaprisma (1949); CCD da Fairchild de 100 × 100 pixels (1973); Canon EOS 650 com foco automático eletrônico (1987); Philippe Kahn (1997) e J-Phone J-SH04 (2000), câmera no celular.
- **Wikipedia, "Digital camera"** (https://en.wikipedia.org/wiki/Digital_camera): Steven Sasson (Kodak, 1975) e a câmera eletrônica com CCD; Fuji DS-1P (1988) e Fujix DS-X (1989), 1ª totalmente digital à venda; mirrorless a partir do fim de 2008; CCD com um amplificador para o sensor todo × CMOS com amplificador em cada pixel; filtro de Bayer 2 × 2 com dois verdes.
- **Wikipedia, "Twin-lens reflex camera"** (https://en.wikipedia.org/wiki/Twin-lens_reflex_camera): objetiva de visar com espelho fixo a 45° e tela de focagem; visor de cintura com imagem invertida lado a lado; paralaxe de perto; obturador central na objetiva de tomar; Rolleiflex (1929, Franke & Heidecke) com filme 120 em 6 × 6 cm.
- **HowStuffWorks, "How Camera Flashes Work"** (https://electronics.howstuffworks.com/camera-flash3.htm): pilhas → oscilador e transformador (o chiado) → diodo → capacitor carregado a algumas centenas de volts → luz de "pronto"; transformador de disparo de 1 a 4 kV ioniza o xenônio e o capacitor descarrega no tubo.

## Placas solares
- **Wikipedia, "History of solar cells"** (https://en.wikipedia.org/wiki/History_of_solar_cells): Becquerel (1839); Willoughby Smith (1873), selênio fotocondutor; Adams e Day (1876); Fritts (1883), células de selênio de ~1 %; Einstein (1905); Russell Ohl e a junção p-n (1940); Bell Labs (1954); Vanguard I (1958); queda de custo após a crise do petróleo (anos 1970).
- **APS News, "Bell Labs demonstrates the first practical silicon solar cell"** (https://aps.org/apsnews/2009/04/bell-labs-silicon-solar-cell): Chapin, Fuller e Pearson; primeiras tentativas abaixo de 1 %; o lítio migrava; com boro/fósforo chegaram a 6 %; demonstração com rádio e roda-gigante de brinquedo.
- **SolarReviews, "Complete guide to solar panel size"** (https://www.solarreviews.com/blog/complete-guide-to-solar-panel-size): residencial de 60 células ~1,65 × 0,99 m; comercial de 72 células ~2,0 × 1,0 m; espessura de ~3,5–4 cm.
- **Wikipedia, "Photovoltaic thermal hybrid solar collector"** (https://en.wikipedia.org/wiki/Photovoltaic_thermal_hybrid_solar_collector): o PVT junta módulo fotovoltaico e trocador de calor; a água leva o calor e as células, mais frias, rendem mais.
- **SOURCE, "How it works"** (https://source.co/pages/how-it-works) e **ARENA, "How do hydropanels work?"** (https://arena.gov.au/blog/how-do-hydropanels-work): ventiladores alimentados pela placa puxam o ar; material higroscópico retém o vapor; o calor do sol o libera; condensação; mineralização com cálcio e magnésio; reservatório de ~30 L; painel de ~2,4 × 1,2 m; alguns litros por dia.
- **eCycle, "Aquecedor solar"** (https://www.ecycle.com.br/aquecedor-solar/): coletor plano (placa absorvedora, tubos de cobre, vidro, isolante), boiler, termossifão e tubos a vácuo.

## Outros objetos do lote
- **Shopee Blog, "Tipos de panetones"** (https://shopee.com.br/blog/tipos-de-panetones/): mini até ~80 g; tradicional de 130 a 500 g; grande até 1 kg.
- **Tufts, "Band saw"** (https://sites.tufts.edu/bray/?p=589): serra de fita horizontal para metais com arco articulado, volantes, guias, morsa, fluido de corte e descida controlada.
- **Wikipedia, "Water wheel"** (https://en.wikipedia.org/wiki/Water_wheel): roda copeira (água por cima, de uma calha) com 80–90 % de rendimento; rotação típica ≈ 21/√D rpm.

## Decisões de modelagem
- **Câmeras**: 12 modelos na ordem da linha do tempo; peças internas visíveis com "Ver por dentro". Flash com recarga de 2 a 4 s (o disparo é bloqueado até a luz de "pronto"), contador de poses por modelo e daguerreótipo/fole com 1 chapa. Tampa das pilhas móvel (E).
- **Placa solar**: medidas comerciais; arranjo de fileiras × colunas, e a pegada (largura/profundidade/altura) é recalculada. A potência estimada usa o ângulo entre a placa e o sol da cena, irradiância de até 1000 W/m² e perda de 0,35 %/°C. O rastreador segue o sol com um atraso suave e volta à horizontal à noite.
- **Aquecedores**: boiler acima do coletor (termossifão), água fria embaixo e quente em cima, resistência de apoio; canos com textura animada só para indicar o sentido (não é simulação de fluido).
