# 201 · [360ª, lote F] Aeronaves (balões, dirigíveis, aviões, jatinhos, helicópteros) — problema, decisão, resultado — e o Diário do Catálogo

## Aeronaves no catálogo (js/objetos/aeronaves-360.js)
Todas em tamanho real (Largura = envergadura ou diâmetro do rotor; Profundidade = comprimento; nariz para o "norte" do 2D), com a ficha no painel.
- **Avião**: Lilienthal 1894 (planador, controle pelo corpo) · Wright Flyer 1903 (túnel de vento, torção das asas, canard, 2 hélices, trilho) ·
  14-bis 1906 (células de Hargrave, canard, Antoinette 50 cv, hélice propulsora; 12/11/1906: 220 m em 21,5 s, homologado) · Blériot XI 1909
  (hélice tratora, Mancha) · DC-3 1936 (monocoque, lucro só com passageiros) · Boeing 707 1958 (asa enflechada, pilones, janelas redondas depois
  do Comet) · Concorde 1969 (delta ogival, Mach 2, nariz basculante) · bimotor moderno (turbofan de alto bypass, sharklets, fly-by-wire).
- **Jatinho**: Learjet 23 (motores na cauda, cauda em T, tanques na ponta; estol profundo → stick shaker/pusher) · VLJ (monopiloto) ·
  motores sobre a asa (HondaJet — OTWEM reduz o arrasto de onda) · executivo de longo alcance.
- **Dirigível**: Montgolfier 1783 (ar quente) · Giffard 1852 (vapor, 27 km, chaminé para baixo) · Santos-Dumont nº 6 1901 (balonete de ar,
  Torre Eiffel) · Zeppelin rígido 1936 (duralumínio, hidrogênio → incêndio de 1937) · blimp (forma pela pressão do hélio) · Zeppelin NT 1997
  (semirrígido, hélices vetoráveis).
- **Helicóptero**: Cornu 1907 (tandem contra-rotativo, sem controle) · VS-300 1939 (rotor único + rotor de cauda, cíclico e coletivo) ·
  Bell 47 1946 (barra estabilizadora, 1º certificado civil) · UH-1 1956 (turboeixo) · CH-47 1962 (tandem: toda a potência sustenta) ·
  moderno com fenestron (pás de espaçamento desigual, rotor sem articulação).
- Hélices, fans e rotores giram com "Motores ligados" (o laço de giro do ObjDet para com ligado = false); E no Ver em 3D liga/desliga;
  escala real ou maquete (1:10 a 1:144) — a geometria é montada em tamanho real e escalada para as medidas do objeto.

## Modo estudo (js/objetos/aeronaves-estudo-360.js — janela no estilo da TV de tubo)
Linha do tempo 1783–2016 · Sustentação (L = ½ ρ v² S C_L, estol acima de ~15°) · Três eixos (torção × ailerons, guinada adversa) ·
Propulsão (pistão + hélice, turbojato, turbofan e razão de bypass) · Rotor (torque, dissimetria de sustentação e pás articuladas, coletivo,
cíclico, autorrotação) · Flutuação (Arquimedes: ar quente ~0,28 kg/m³, hidrogênio ~1,14, hélio ~1,05) · Problemas (fadiga do Comet e
janelas quadradas, barreira do som, cauda em T, ressonância de solo). Roteiro guiado com voz opcional.

## Diário do Catálogo (js/noticias-360.js)
- O que a PESSOA coloca (clique/tecla/colar logo antes) entra na pauta; após ~6 s vira uma matéria: manchete no estilo de jornal
  ("{Local} ganha {objeto}"), linha fina, texto com data, local (nome da camada ou do mapa) e a fala de um morador fictício. Paredes viram
  "Construção avança…"; lotes grandes, "Obra movimenta…". Gravadas no mapa (map.noticias360, até 80).
- Rotina: boletins das emissoras (BroadcastManager), censo do cenário e as notícias fixas (inclusive a da máquina de Wimshurst).
- Onde aparece: jornal (capa/páginas e nº da edição), site www.diariodocatalogo.com.br + ícone na área de trabalho dos PCs, app Notícias do
  celular, rádios/TVs das emissoras e buscador, canal 2 da TV (TV Alvorada Notícias: âncora, telão, tarja, letreiro, narração por perto).

## Fontes
- FAI — 12/11/1906, primeiro voo de Santos-Dumont homologado: https://fai.org/news/12-november-1906-first-flight-santos-dumont
- Britannica — Santos-Dumont No. 14-bis: https://www.britannica.com/topic/Santos-Dumont-No-14-bis
- FAA Lessons Learned — Comet 1 (G-ALYV) e fadiga: https://www.faa.gov/lessons_learned/transport_airplane/accidents/G-ALYV
- ASME — Sikorsky VS-300 (marco histórico): https://www.asme.org/wwwasmeorg/media/ResourceFiles/AboutASME/Who We Are/Engineering History/Landmarks/95-Sikorsky-VS-300-Helicopter.pdf
- Sikorsky Archives — projeto do VS-300: https://sikorskyarchives.com/vs-300-helicopter-design/
- Honda — inovação do HondaJet (OTWEM): https://global.honda/products/HondaJet/innovation.html
- Science Museum Group — o dirigível de Giffard: https://collection.sciencemuseumgroup.org.uk/objects/co29385/the-giffard-airship-airships-aircraft
- U.S. Centennial of Flight — início do dirigível: https://centennialofflight.net/essay/Lighter_than_air/Beginning_of_the_Dirigible/LTA6.htm
- Britannica — Hindenburg: https://www.britannica.com/topic/Hindenburg
