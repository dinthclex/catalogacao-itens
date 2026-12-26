# 233 — Escadas de madeira, marco comemorativo e metais envelhecidos (364ª rodada, lote H)

Pesquisa feita em 13/12/2026 para o lote H da 364ª rodada (páginas lidas; resumo em português).

## Escadas de madeira: tipos construtivos
- **Banzos (longarinas) laterais e tábuas**: duas peças laterais inclinadas, normalmente de 4 a 5 cm de espessura e de 25 a 30 cm de altura. As tábuas dos degraus (3,2 a 4 cm) entram em rasgos ou apoiam em cantoneiras. Sem espelho, a escada fica "vazada". É o tipo pedido ("duas laterais de madeira e tábuas para os degraus"). → `banzos_tabuas`
- **Fechada**: o mesmo esquema, com espelhos de tábua fina (1,5 a 2 cm) entre os degraus. → `banzos_fechada`
- **Cremalheira (cavalete)**: banzos recortados em dente de serra, geralmente três peças em escadas largas. A tábua apoia por cima, com balanço (bocel) de 2 a 3 cm. → `cremalheira`
- **Viga central (espinha)**: uma única viga sob o eixo, com cada degrau em balanço sobre um apoio. → `viga_central`
- **Passo alternado ("japonesa")**: meio degrau de cada lado, para sótão e mezanino. A OSHA 1910.25(f) admite inclinação de 50° a 70°, pisada mínima de 22 cm, largura de cada pisada de 18 cm no bocel, corrimãos a 51–61 cm e degraus vazados quando a pisada tiver menos de 24 cm. → `passo_alternado`
- **Degraus maciços / blocos**: dormentes ou blocos empilhados, para jardim e pequenas alturas. → `blocos`

**Espécies usuais no Brasil**: pinus tratado (barato, claro), eucalipto tratado, cumaru, ipê, jatobá e peroba (duras e duráveis), e carvalho (importado).

**Medidas de conforto** (adotadas nos presets):
- espelho de 16 a 18 cm e pisada de 27,5 a 30 cm;
- 63 ≤ 2e + p ≤ 64 cm (Blondel);
- escada comum de 30° a 50° e largura mínima de 56 cm (OSHA 1910.25(c));
- corrimão de 85 a 90 cm.

**No app**: a escada de madeira é uma Escada (mesmos campos, curva, patamar e caminhar). Ela recebe `escadaMadeira364`, a espécie, a espessura da tábua, a altura do banzo e o balanço do degrau.

## Marco comemorativo
**Pedra**: seção quadrada e topo cortado a 20°–60° (padrão 40°), com a placa na face inclinada, ao alcance da leitura. Chanfro de 5 a 15 mm nas arestas e rodapé opcional, 4 cm mais largo de cada lado e 8 cm de altura.

**Placas fundidas**: são feitas em bronze ou alumínio (cast bronze / cast aluminum, Gemini). O fundo pode ser texturizado (areia) e escurecido, com letras e moldura polidas em relevo. A fixação é oculta (pinos rosqueados) ou com parafusos e calotas. A placa fica num rebaixo de 2 a 3 mm.

## Metais ao tempo
- **Bronze**: os produtos de corrosão do cobre vão do verde e do azul ao vermelho e ao preto (cloretos, carbonatos, óxidos, sulfatos) (Getty, Guidelines for Conservation of Outdoor Bronze). Ao ar livre, o bronze fica verde ou marrom. Onde a chuva não lava, formam-se crostas pretas, e onde a água acumula, a cor muda. No app:
  - o fundo escurece;
  - a pátina verde-azulada cresce nos fundos;
  - o escorrimento sobre a pedra é verde.
- **Latão**: perde o dourado e fica marrom-oliva, com pontos esverdeados. Tem o mesmo mecanismo do cobre, porém com menos pátina verde.
- **Inox 304 × 316**: o "tea staining" é uma descoloração marrom superficial, só estética (ASSDA). Perto do mar, a 5 km da arrebentação ou a 1 km de água salgada parada (e até 20 km com vento ou poluição), o 304 tende a manchar. Por isso o 316 é o mínimo recomendado: o molibdênio melhora a resistência a cloretos. Acabamento liso (Ra < 0,5 µm) mancha menos; o escovado nº 4 retém sal. No app, o 304 envelhecido ganha manchas cor de chá, e o 316 envelhece cerca de 1/3 disso.
- **Alumínio fundido**: forma óxido/hidróxido branco, fica opaco e com pites. No app, o fundo fica opaco, com pó branco e pites no bump, e o escorrimento é esbranquiçado.

**Na biblioteca de materiais**: 10 metais novos com `envInt` (envMapIntensity) e `bump` (bumpScale) próprios:
- bronze e bronze envelhecido;
- latão e latão envelhecido;
- inox 304 e inox 304 com manchas;
- inox 316 e inox 316 envelhecido;
- alumínio fundido e alumínio fundido oxidado.

Também entram o granito preto polido e a pedra rústica.

## Fontes lidas
- https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.25
- https://diariodonordeste.verdesmares.com.br/projetos/imoveis/a-escada-ideal-1.2123668
- https://www.assda.asn.au/blog/141-preventing-coastal-corrosion-tea-staining
- https://www.getty.edu/publications/bronze-guidelines/vol-1/8/
- https://geminimade.com/signage/plaques-plates/cast-plaques
- Anexo do pedido: "prompt-IA marco comemorativo.txt" (área de trabalho)
