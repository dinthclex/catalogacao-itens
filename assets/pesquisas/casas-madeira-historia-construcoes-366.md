# 244 — Casas de madeira (chalé), estrutura de telhado e história das construções (366ª rodada, lote 8)

Base para `js/objetos/casas-madeira-366.js` (peças), `js/objetos/casas-madeira-366-modelos.js` (chalé e casa térrea)
e `js/objetos/estudo-construcoes-366.js` (modo estudo das construções).

## Chalé de madeira da serra (o modelo do catálogo)
- **Origem:** chalés alpinos e as casas da imigração alemã/italiana na serra gaúcha e catarinense. Telhado íngreme (45°–60°) para
  a chuva e a neve escoarem, beirais largos para proteger as tábuas, porão de pedra para afastar a madeira da umidade do chão.
- **Medidas usadas:** corpo de 7,2 × 9,0 m; porão de pedra com pé-direito de 2,25 m; térreo de 2,85 m (piso a 2,25 m, frechal a 6,0 m);
  telhado de 45° com cumeeira a ~9,74 m; meia-tacaniça (espigões) no alto dos oitões; beiral de 60 cm; varanda frontal com guarda-corpo
  e escada externa de 13 degraus.
- **Escada interna:** de madeira, 16 espelhos de ~18 cm e pisos de ~25 cm, encostada na parede logo após a porta de entrada
  (fórmula de Blondel: 2e + p ≈ 63 cm → 2 × 18,4 + 25 = 61,8 cm), com corrimão e guarda-corpo no vão do sótão.
- **Paredes:** tábuas horizontais macho-e-fêmea (~15 cm de largura aparente), cantoneiras nas quinas; na casa térrea, tábuas verticais com
  mata-junta (ripa sobre a junta).
- **Cômodos:** sala/estar com lareira de pedra, cozinha (pia, armários aéreos e de utensílios, fogão, geladeira, paneleiro), banheiro
  (vaso, pia, box, toalheiro), área de serviço (máquina de lavar, tanque, varal de teto, cesto de roupa), sótão-quarto (cama, criados,
  roupeiro, tapete, vasos de plantas).

## Estrutura do telhado (nomes usados no app e no estudo)
| Peça | O que é | No chalé |
|---|---|---|
| Frechal | viga sobre o alto das paredes, recebe as tesouras e os caibros | 15 × 15 cm a 6,0 m |
| Tesoura | treliça triangular: empenas (comprimidas), linha (tracionada), pendural, escoras | 4 tesouras "de linha alta" a cada 1,8 m, linha a 7,6 m, chapas de aço nas ligações |
| Terça | viga ao longo da casa, apoiada nas tesouras | 4 terças (x = ±1,2 e ±2,5 m) |
| Cumeeira | a terça do topo | a 9,6 m |
| Espigão | aresta inclinada onde duas águas se encontram para fora | nas meias-tacaniças dos oitões e nos 4 cantos da casa térrea |
| Rincão | aresta para dentro (encontro de águas que forma calha) | — |
| Caibro | peça inclinada do topo ao beiral, a cada ~50 cm | 5 × 7 cm |
| Ripa | sarrafo horizontal sobre os caibros, na galga da telha | ~33 cm (telha francesa) |
| Testeira | tábua que arremata a ponta dos caibros no beiral e no oitão | 2,5 × 20 cm |
| Telha francesa (Marselha) | cerâmica de encaixe, ~16 peças/m², capote na cumeeira e nos espigões | textura própria com o desenho das peças |

- **Esforços na tesoura simétrica com carga P no topo:** empenas C = P / (2 sen θ); linha T = P / (2 tg θ); apoios P/2. Telhado mais baixo
  → mais tração na linha (a 15°, T ≈ 1,87 P). A tesoura transforma o empuxo em carga vertical nas paredes.
- **Linha alta:** com a linha subida (no chalé a 2,5 m do piso do sótão), o sótão fica livre para andar em pé; as empenas trabalham também
  à flexão abaixo da linha, por isso são mais robustas e as ligações levam chapas.

## Instalação elétrica de casa de madeira (simplificada)
- Fiação em eletrodutos aparentes ou embutidos em canaletas; caixas 4×2 para interruptores (a ~1,10 m do piso) e tomadas
  (padrão NBR 14136, 3 pinos; baixas a ~0,30 m, médias a ~1,10 m na bancada da cozinha e área, altas ~2,0 m para ar-condicionado).
- **Interruptor paralelo (three-way):** dois interruptores comandam a mesma lâmpada — usado no sótão (pé da escada e topo).
- **Lâmpada incandescente:** filamento de tungstênio a ~2.700 K, luz amarelada (no app: cor 0xffc98a e bulbo emissivo); hoje trocada
  por LED de mesma temperatura de cor.
- **Portão de garagem basculante:** gira sobre um eixo horizontal no alto, com contrapeso/molas; o motor recebe o sinal do controle
  remoto (433 MHz, código variável) — no app: "🔘 Controle do portão" no painel ou E no controle sobre o aparador.

## História das construções (resumo do modo estudo; 26 obras na linha do tempo)
| Obra | Problema | Solução | Tecnologia da época |
|---|---|---|---|
| Pirâmide de Gizé (c. 2560 a.C., 146,6 m) | peso sobre o teto da Câmara do Rei; nivelar/orientar a base | câmaras de alívio e telhado em "V"; orientação astronômica (< 1/15°) | cobre, dolerito, trenós sobre areia molhada, rampas, barcos (papiros de Merer) |
| Partenon (447–432 a.C.) | linhas retas parecem afundar | estilóbato curvo, êntase, colunas inclinadas | grampos de ferro chumbados, pinos de madeira |
| Coliseu (70–80 d.C.) | 50 mil pessoas; terreno de lago | anéis de arcos e abóbadas radiais; fundação em anel de 12 m | concreto romano, travertino, guindastes de roda |
| Panteão (c. 125, 43,3 m) | cúpula de concreto sem armadura | concreto mais leve no alto (pomes), casca afinando, caixotões | pozolana, cimbre de madeira |
| Grande Muralha (~21.196 km) | extensão e material local | taipa, pedra, tijolo com argamassa de cal e arroz glutinoso | tijolos padronizados com selo |
| Santa Sofia (537) | cúpula sobre quadrado; sismos (queda em 558) | pendentes, semicúpulas, cúpula mais alta em 562 | tijolo fino com juntas grossas |
| Notre-Dame (1163–1345; reaberta 2024) | paredes altas e finas com vitrais | arco ogival, nervuras, arcobotantes | vitral, gabaritos, guindastes de roda |
| Cúpula de Florença (1420–1436, 45,5 m) | sem madeira para cimbre | espinha de peixe, casca dupla, anéis | guindaste reversível de bois |
| Túmulo de Humayun (1565–1572) | silhueta e espaço interno | cúpula dupla persa; jardim charbagh | arenito vermelho e mármore |
| Itimad-ud-Daulah (1622–1628) | cor durável no mármore | pietra dura | marchetaria de pedra, jali |
| Mesquita do Xá (1611–1629) | eixo da praça × qibla; prazo | vestíbulo em ângulo; azulejo haft-rangi | cúpula dupla, muqarnas |
| Registan (1417–1660) | minaretes inclinados por sismos | endireitamento por Shukhov (1932) | mosaico de faiança |
| Taj Mahal (1632–1653, 73 m) | peso junto ao rio; minaretes altos | poços de fundação; minaretes inclinados para fora | mármore de Makrana, pietra dura |
| Mesquita Azul (1609–1616) | salão sem pilares em zona sísmica | 4 pilares "pés de elefante" e semicúpulas | azulejos de Iznik |
| Torre Eiffel (1887–1889) | vento; prazo | forma segue o momento do vento; pré-fabricação | ferro pudlado, 2,5 mi de rebites |
| Empire State (1930–1931) | prazo de 410 dias | linha de montagem vertical | aço, elevador com freio |
| Golden Gate (1933–1937, 1.280 m) | vão, correntes, vento | ponte pênsil; rede de segurança; contraventamento após Tacoma | fiação dos cabos no local |
| Catedral de Brasília (1959–1970) | pilares curvos abrem/esmagam | anel de compressão no alto e de tração na base | concreto armado |
| Ópera de Sydney (1959–1973) | conchas sem geometria construível | "solução esférica" (raio 75,2 m) | computador, pré-moldado protendido |
| Torre de Pisa (1173–1372) | argila mole, recalque | pausa de ~100 anos; subescavação 1990–2001 (~38 m³) | monitoramento, contrapesos de chumbo |
| Viaduto de Millau (2001–2004, 343 m) | vale fundo, vento | estaiada multivãos; lançamento incremental | fôrmas deslizantes, GPS |
| Burj Khalifa (2004–2010, 828 m) | vórtices do vento | núcleo com contrafortes (planta em Y) e recuos em espiral | bombeamento de concreto a ~600 m |
| Ponte HK–Zhuhai–Macau (2009–2018, 55 km) | rota de navios e de aviões; tufões | túnel imerso de 6,7 km entre ilhas artificiais | elementos de 80.000 t, cilindros de aço |
| Sphere (2018–2023) | imagem e som numa casca curva | ~1,2 mi de discos de LED; som por beamforming | LED, computação em tempo real |

## Tecnologias ao longo do tempo
Adobe e taipa (~8000 a.C.) → tijolo cozido e cal → arco verdadeiro (Mesopotâmia) → concreto romano (pozolana) → pendentes (séc. VI) →
gótico (ogiva, nervuras, arcobotante, séc. XII) → cúpula sem cimbre (1420) → ferro fundido (Iron Bridge, 1779) → cimento Portland (1824) →
elevador com freio (Otis, 1853/57) → aço Bessemer (1855) → concreto armado (Monier 1867; Hennebique 1892) → esqueleto de aço (Chicago, 1885) →
protendido (Freyssinet, 1928) → estaiadas e pré-moldados → elementos finitos/computador → CAD, isoladores sísmicos, amortecedores de massa →
concreto de alto desempenho e BIM → impressão 3D de construções.

## Fontes consultadas (resumo)
Enciclopédias e museus (Britannica; UNESCO World Heritage; Smithsonian), páginas oficiais (Toureiffel.paris, Golden Gate Bridge District,
Empire State Realty, Burj Khalifa, Sydney Opera House, Viaduc de Millau, HZMB Authority, Sphere Entertainment), estudos de engenharia
(estabilização da Torre de Pisa — Burland; cúpula de Brunelleschi — Ricci/King), manuais de carpintaria de telhados (NBR 7190 madeiras;
apostilas de estruturas de madeira), NBR 5410/14136 (instalações e tomadas) e NBR 9050/9077 (escadas).
