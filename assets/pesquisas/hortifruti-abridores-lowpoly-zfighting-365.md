# 238. Verduras e legumes, abridores de lata, tipo lowpoly e z-fighting (365ª rodada, lote 7)

## Verduras e legumes — como reconhecer cada um com pouca malha
- **Forma de torno deformada**: o perfil gira em volta do eixo e uma função desloca o raio pelo ângulo: 5 gomos do tomate (cos 5θ), 4 lóbulos do pimentão (|cos 2θ| e o fundo com "pés"), 5 sulcos do chuchu terminando numa "boca" enrugada, 10 gomos fundos da abóbora cabotiá, 5 quinas do quiabo, 6 a 13 ondas na acelga.
- **Folhas como malha curva** (não um plano): contorno pela largura ao longo do comprimento (com pecíolo, lobos da rúcula e do aipo, dentes da chicória), concha (curva lateral), borda ondulada (alface crespa) e curvatura ao longo do comprimento. Toda folha nasce **dentro** do talo ou do miolo — nada fica solto nem só encostado.
- **Filotaxia** (ângulo de ouro, 137,5°) para as brácteas da alcachofra, os floretes da couve-flor e as folhas da alface; brócolis = talo que se ramifica em galhos, cada um com um cacho de botões.
- **Texturas procedurais (canvas)**: nervura central mais clara e nervuras laterais curvas; sardas/pintas claras (tomate, pepino, abobrinha), listras (abobrinha, abóbora), anéis e fibras (inhame), riscos ásperos (cará), lenticelas (batata-doce), filetes do talo (aipo, alho-poró), anéis do corte (palmito).
- **Cores** de referência (fotos de feira): tomate #d22d1e, pimentão verde #2f7a22 / vermelho #c4161c / amarelo #f2b705, berinjela #2b1036 (com brilho), beterraba #5a1530, rabanete #d42a4a com ponta branca, nabo branco com coroa roxa, abóbora #d9781e, chuchu #b6d38a, acelga branca → verde-clara, ruibarbo vermelho → verde.
- Camadas sempre com folga ≥ 1 mm ou interpenetrando (cálice que entra na casca, folhas que entram no miolo) — sem faces coincidentes.

## Abridores de lata (tipos e medidas)
- **De ponta / "bico de papagaio"** (fim do séc. XIX): lâmina de aço carbono com gancho, alavanca na borda; 14–17 cm.
- **De rodinha com borboleta**: dois cabos em alicate, roda de arrasto serrilhada e disco de corte Ø ~22 mm; corte por cima (deixa borda afiada) ou **lateral** (abre pela costura, tampa sem corte); 18–22 cm.
- **"Chave de igreja"** (church key): chapa de 10–12 cm com ponta triangular que fura a lata e, do outro lado, o abridor de garrafa.
- **P-38** militar (EUA, 1942, ração C): 38 × 17 mm, lâmina-gancho dobrável.
- **Elétrico** de bancada: 60–100 W, alavanca com ímã que segura a tampa, mesma roda de arrasto + disco.

## Tipo lowpoly
- Só caixas e cilindros/esferas de poucos lados, sem cantos arredondados; o detalhe (teclas, frente e traseira do gabinete, visor da impressora) vai para a **textura**. Faces: gabinete 128, monitor 48, teclado 24, mouse 106, impressora 84, mesa 72, pia ~400 (+ água invisível com a torneira fechada), porta 72, janela ~200.
- **Vale a pena?** Ver a resposta no resumo da rodada: o custo de um objeto no 3D é sobretudo **chamadas de desenho** (cada material/malha separada = 1 chamada) e **vértices transformados**; o número de faces pesa menos que o número de peças/materiais. O lowpoly ajuda quando há MUITOS objetos iguais (e o assar/instanciar junta tudo numa chamada).

## Z-fighting
- **Boiler termossifão**: a placa absorvedora estava no mesmo plano do topo da caixa de alumínio e o vidro flutuava sem borda → caixa virou bandeja (fundo + 4 bordas), placa 3 mm acima, vidro encaixado com 1 mm de folga. Também a PVT (EVA a 0,5 mm das células, trocador encostado na caixa de junção) e o vidro dos módulos sobre a moldura.
- **Gabinetes/PCs detalhados**: detector de triângulos coplanares sobrepostos (mesma normal, < 0,6 mm) achou de 150 a 7 000 conflitos por modelo (etiquetas e grades coladas a 0,2–0,5 mm, a placa-mãe com o desenho das trilhas no mesmo plano, tampas encostadas na moldura). Correção automática ao montar: a peça mais para fora (ou o decalque, se no mesmo plano) recebe **deslocamento de profundidade** (polygonOffset, o "depth bias") de 1 a 4 níveis. Depois: 0 conflitos nos 13 modelos (tempo da análise: 20–250 ms, só ao montar o detalhado).

## Roda d'água
- A água da canaleta e a queda viraram uma **fita contínua** (a coordenada v da textura é a distância ao longo do fluxo), passando pela borda e caindo em parábola (≈ 1 m/s na saída) até as caçambas do alto; o desenho rola no sentido do fluxo. O canal de saída corre no sentido em que o aro de baixo anda.
