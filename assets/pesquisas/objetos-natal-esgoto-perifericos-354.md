# 176 — [354ª] Objetos: armários, ventilador, mesas 37 e 39, grade, árvore de natal, pisca-pisca, periféricos ligados sem cabo, Medida com Y global e o sistema de esgoto de ponta a ponta

## Armários
- **2 portas → 1 porta:** a porta única ocupa a largura toda; o lado das dobradiças é escolhido (esquerda/direita). O puxador e a fechadura vão para o lado livre.
- **Aéreo de cozinha:** 1, 2 ou 3 portas, com o lado das dobradiças de todas ou alternadas (de fábrica).
- **Armário de aço com fundo alto:**
  - o piso de dentro sobe para a "Altura do fundo" (padrão 20 cm);
  - embaixo fica uma caixa oca fechada (base + chapa da frente), comum em armários de vestiário e de escritório para não molhar o conteúdo na limpeza do piso.

## Ventilador de parede
- **Causa do giro errado:** a pá era girada com `{rz: ângulo, rx: 90° + passo}` na ordem XYZ do three.js. Nessa ordem o giro em Z entra primeiro e o X depois, em volta do eixo do ventilador. Só a pá alinhada ao eixo X ficava no plano da hélice; as outras tombavam e varriam um cone.
- **Correção:** a pá inclina 20° em volta do próprio eixo radial e só então gira para o seu ângulo (ordem Z·X, convertida para a ordem do kit). Todas ficam no plano da grade, com o mesmo passo.

## Mesa 37 (divisória em T) e montar/desmontar
- **Rasgos:** os 6 rasgos (5,8 × 3 cm, pontas em semicírculo, 1,1 cm entre eles) ficam na **aba** (a parte horizontal, 12 × 2,5 cm), 3 de cada lado da parte vertical, no meio do comprimento. Servem para passar os cabos da calha em U.
  - A parte vertical ficou lisa, e a divisória é preta.
- **Pinos:** os 4 pinos de madeira continuam a 2,8 cm da borda comprida e a 7,8 cm das pontas (centro do pino).
- **Montar/desmontar:**
  - duas Mesas 37 de frente uma para a outra, a 72,2 cm de centro a centro (60 + o vão de 12,2), viram o conjunto de 2 com as tábuas de junção, a calha e a divisória;
  - dois conjuntos lado a lado (90 cm de centro a centro) viram o conjunto de 4;
  - "Desmontar" faz o caminho de volta;
  - a divisória continua removível (E / duplo clique).

## Mesa 39 ("novo mesa 1")
- Medidas do usuário, sem estimativas.
- **Tampo em P:**
  - 90,5 × 90,5 × 1,9 cm, com recorte de 60,5 × 28,5 cm no canto da frente à direita;
  - cantos com r = 1 cm, menos o vértice de dentro;
  - borda de impacto escura 2 mm para dentro em cima e embaixo;
  - topo a 73,4 cm.
- **Suporte de teclado:**
  - 60,5 × 28,5 × 1,9 cm, 4,3 cm abaixo do topo;
  - 2 "L" do suporte (haste + cilindro oco com rasgo) recebem os pinos dos 2 "L" da mesa;
  - os "L" da mesa são unidos por uma haste entre os cm 13 e 15, formando a ferradura em U;
  - parafuso de aperto com o manípulo para trás.
- **Estrutura:**
  - haste de metal de 39 cm sobre cada perna, a 13,5 cm do fundo e a 3 cm da lateral, com as pontas plásticas em "P";
  - perna de 3 × 9 cm;
  - pé de 3 × 5 cm que avança 31 cm para a frente, a 1 cm do chão sobre 2 reguladores;
  - tábua preta de 28 cm entre as pernas, rente embaixo do tampo.

## Grade (objeto)
- Moldura de barra chata, barras redondas de 12 mm a cada 12 cm (ajustável), travessas e chumbadores.
- Modelos: janela 150 × 120, alta 300 × 230 (as fotos) e vão 100 × 210.

## Árvore de natal
- **Tamanhos comuns no mercado:**
  - 1,20 / 1,50 / 1,80 / 2,10 m;
  - a de 1,80 m tem cerca de 600 a 1000 galhos e diâmetro de ~1 a 1,10 m;
  - modelos verde, nevado e "pinheiro canadense";
  - base em tripé de metal.
- **Natural:** pinheiro no vaso, com galhos irregulares e tronco aparente.
- **Montagem otimizada:**
  - cada camada de galhos é um cone com a borda recortada em pontas;
  - as peças se fundem por material, e as bolas são esferas de 8 × 6 em 4 cores (4 malhas);
  - total de ~8 chamadas de desenho por árvore;
  - enfeites (estrela, bolas, presentes) ligam e desligam; bolas sortidas ou de uma cor.

## Pisca-pisca
- **Mercado:**
  - 50, 100 e 200 lâmpadas, com 100 lâmpadas em ~8–10 m de fio verde;
  - controladores de 8 funções (fixo, ondas, sequencial, piscar lento/rápido, fade);
  - versões coloridas e de cor única (branco quente/frio), cascata/cortina e mangueira.
- **No app:**
  - formatos reto, zigue-zague, em arco, espiral e cascata;
  - "🎄 Enrolar na árvore de natal mais próxima";
  - rabicho com plugue até o chão;
  - efeitos fixo, pisca alternado, sequencial, pulsar e aleatório; colorido ou cor única.
- **Desempenho:** as lâmpadas são `InstancedMesh` em 4 grupos de material sem luz (`MeshBasic`). O efeito só troca a cor de 4 materiais, 10 vezes por segundo, sem luz de verdade e sem geometria refeita.

## Periféricos ligados ao PC sem cabo
- **Ligação:** a seção "🔗 Ligado ao computador" cria as ligações do simulador entre o periférico e as portas livres compatíveis do PC, marcadas como "sem cabo visível". O PC reconhece o periférico (teclado, mouse etc.) sem nenhum cabo desenhado.
- **2D:** cada PC recebe uma cor e um número; os periféricos ligados a ele mostram um selo com a mesma cor e número. Com o PC (ou um periférico) selecionado, linhas tracejadas curvas ligam os dois. É a técnica de "código de cores" das plantas de cabeamento estruturado.
- **3D**, em Configurações › "Cabos dos PCs":
  - Tubos roteados (de sempre);
  - Linhas leves: uma Bézier por cabo, todas numa `LineSegments` só, ou seja, 1 chamada de desenho para todos os cabos;
  - Ocultos.

## Medida (Trena): Y global e a altura na Trena 3D
- **"Y global (m)":** põe as duas pontas da medida na mesma altura. É o "chão" da medida, o mesmo que ancorar as duas pontas na mesma altura com o Ctrl na Trena 3D.
- **Altura da âncora:** a altura na reta vertical (o valor laranja) usava o mesmo passo do snap das pontas no chão, que pode ser de 1 m. Agora anda de 10 em 10 cm (ou no passo configurado, se for menor).

## Sistema de esgoto de ponta a ponta
- **Caminho** (NBR 8160 predial; NBR 9649 rede coletora; NBR 12207/12208/12209 interceptores, elevatórias e ETE):
  1. aparelho;
  2. ramal de descarga/esgoto;
  3. caixa de inspeção ou gordura;
  4. ramal predial;
  5. rede coletora (na rua);
  6. coletor-tronco (recebe as coletoras);
  7. interceptor (no fundo de vale, ao longo do corpo d'água);
  8. estação elevatória (quando a gravidade não alcança);
  9. emissário;
  10. ETE;
  11. corpo receptor.
- **No app:** o submodo "🧩 Sistema de esgoto" mostra as etapas com o estado de cada uma e os botões das peças do catálogo. Também tem:
  - "⚙️ Montar o sistema": ramais das peças → caixa de inspeção → rede pública, criando caixa ou PV quando faltam;
  - ghosts (tubos fantasmas tracejados) e marcadores verde/vermelho no 3D e no 2D.
- **Rede urbana:** é a do 200ª (gerada pelas ruas até a ETE).

## Fontes
- Cordão pisca-pisca 100 LEDs, fio verde: https://www.telhanorte.com.br/cordao-de-luz-pisca-pisca-100-leds-colorido-fio-verde-8-m-127v-2648660/p
- Tipos de pisca-pisca (efeitos, controladores): https://qualmelhorcomprar.com.br/qual-melhor-pisca-pisca-led
- Árvore de natal 1,50 m, 200 galhos: https://www.telhanorte.com.br/arvore-de-natal-artificial-verde-classic-150cm-com-200-galhos-2574365/p
- Árvores 1,80 m com 1000 galhos (guia): https://qualmelhorcomprar.com.br/qual-melhor-arvore-de-natal-180-1000-galhos
- Sistema de esgoto (rede coletora, interceptor, ETE) — material didático (eduCAPES): https://educapes.capes.gov.br/bitstream/capes/921420/2/Sistema%20de%20Tratamento%20de%20Esgoto.pdf
- SANEPAR, nota técnica de rede de esgoto: https://site.sanepar.com.br/sites/site.sanepar.com.br/files/informacoes-tecnicas/mps-versao-2023/nota_tecnica_40_rede_esgoto_r01_ass.pdf
- UFES, sistemas de esgotos (redes): https://www.inf.ufes.br/~neyval/Gestao_ambiental/Tecnologias_Ambientais2005/Agua_e_Esgoto/Sistemadeesgotos1(redes).pdf
- three.js InstancedMesh / LineSegments: https://threejs.org/docs/#api/en/objects/InstancedMesh
