# 357ª rodada, lote B — móveis do laboratório de física e estantes configuráveis

Tipos novos (js/objetos/lab-moveis-357.js): `armario-azul-357`, `armario-vitrine-357`, `pia-gabinete-357`, `carrinho-auxiliar-357` (5 modelos), `escada-jaco-357`, `mesa-laboratorio-357`, `estante-avulsa-357`. Categoria nova "Ensino de Física (laboratório)" (`fisica`).

## Medidas usadas (do pedido, em cm)
- **Armário azul**: 50 × 44,7 × 181,7; pezinhos 1; contorno da frente 2 (esq.) / 2 (dir.) / 5,4 (cima) / 8,5 (baixo); travessa entre as folhas 1,5; recorte 82,6 → 1 + 8,5 + 82,6 + 1,5 + 82,6 + 5,4 = 181,6 ≈ 181,7. Folhas 45,5 × 82,2 × 1,5 (chapa com aba dobrada para dentro, sem tampa de trás): vão (46 − 45,5)/2 = 0,25 de cada lado e (82,6 − 82,2)/2 = 0,2 em cima e embaixo. 11 recortes de 4 mm com pontas em semicírculo, passo (12,4 − 0,4)/10 = 1,2 cm, numa caixa de 12,4 × 3,5. Logo (marca fictícia "Fisilab") e haste lateral opcionais; inscrição fictícia "TRAVEX" na fechadura (de baixo para cima).
- **Armário marrom (portas de correr)**: 150,5 × 40,1 × 219,4; 219,4 = 0,5 + 9,5 (caixa de baixo, 149,6 × 39,9) + 3,2 + 202,8 + 3,4. Montantes 4,3. Folhas 73,4 × 202,8 × 2,5; vão entre montantes 150,5 − 2 × 4,3 = 141,9 → as folhas sobrepõem 2 × 73,4 − 141,9 = 4,9 cm no meio. 4 travessas de 3,5 cm com vãos iguais: com travessas de contorno de 5 cm, cada vidro tem (202,8 − 10 − 14)/5 = 35,8 cm. Trilhos de alumínio 6 × 6 mm a 2,3 cm um do outro, na faixa de 7 cm.
- **Pia**: inox 120,5 × 57,2 × 3,2; cuba 40 × 34,2 × 13 a 12,5 cm da esquerda e 11,5 cm da frente; tampo a 77 cm; travessa 10,2; montantes 8,9; folhas 48,9 × 54,7 (montantes 5,9, travessas 4,8, 15 palhetas a 45°); caixa de baixo 114,5; puxadores de 7,2 cm a 8,8 cm do topo da folha; dobradiças contínuas de latão (foto da lateral). Espessuras estimadas: carcaça 2 cm, folhas 2,2 cm, palhetas 6 mm.
- **Carrinho**: 100,1 × 60,2 × 90; cantoneiras "L" 31 × 31 × 3 mm; travessas laterais do meio de 3,8 cm a 28,8 cm do topo; tábuas de 1,2 cm; rodízio de borracha (foto: rodízio fixo de ~10 cm); tomadas numa tábua de 9,8 cm com caixa de aço de 2 cm atrás, disjuntor, cabo e gancho de 6 mm (opcional).
- **Escada de Jacó**: tampo 42,7 × 23,3 × 2,3 (contornos de 4,7 e 1 cm, rentes, vidro no meio); laterais e tábua de baixo de 2,1 cm; 4 pés brancos, 3 cm do chão; pegadores 12,9 × 3,2 a 6,2 cm da frente e 55,5 cm do chão. **Altura total não informada**: estimada em 110 cm pela proporção na foto (o pegador a 55,5 cm fica perto do meio).
- **Mesa marrom**: 383,1 × 71,5 × 88,8; abas de 6 cm (frente, atrás, esquerda, direita — cada uma liga/desliga); tampo branco 2,5; vigas 8 × 3 (2, simétricas ao centro) e 3,5 × 3 (encostada na aba da frente), 6,8 cm entre elas; cavalete: travessa de cima 5,8 × 2,9 × 65, pernas 5,8 × 2,9 × 74 com 49,3 cm de vão, travessa do "H" com o topo a 31,9 cm, mãos-francesas triangulares 10,5 × 9,3 × 2,9, pés 49,4 × 5,9 com as pontas de cima arredondadas (21,8 + 5,8 + 21,8 = 49,4). Espessura das abas estimada em 2,5 cm; número de cavaletes ajustável (padrão 3).

## Como o vidro foi colocado nas folhas do armário marrom (pergunta do pedido)
Em portas de vidro com caixilho de madeira há três montagens comuns:
1. **Rebaixo + baguete (mata-junta)**: um rebaixo (encaixe em "L") é fresado no lado de DENTRO do quadro; o vidro assenta nele e é preso por réguas finas de madeira (baguetes) pregadas ou parafusadas. É a montagem mais comum em móveis antigos de laboratório e escola, porque permite trocar um vidro quebrado.
2. **Rebaixo + massa de vidraceiro e pontas (grampos)**: o mesmo rebaixo, com o vidro preso por pontas metálicas e massa — mais usado em janelas.
3. **Rasgo (canal) no quadro**: o vidro entra num canal fresado nas peças antes de colar o quadro; fica preso para sempre (só desmontando a folha).
Pelas fotos, a madeira das folhas fica **mais saliente que o vidro** dos dois lados das travessas, e cada vão entre as travessas parece ter o seu vidro. Isso indica a montagem 1: **um vidro por vão (5 por folha), assentado em rebaixos do lado de dentro e preso por baguetes de madeira**. Foi assim que o modelo ficou. Para confirmar, olhe a folha por dentro: se houver réguas finas pregadas em volta de cada vidro, são as baguetes; se o vidro sumir dentro da madeira sem réguas, é rasgo.

## Estantes
- `obj.estantes357 = { y: [cm do piso de dentro até a face de cima], mat: 'madeira' | 'mdf' | 'vidro' | 'aco' }`; sem o campo vale o "de fábrica" do modelo.
- Valem nos armários novos (azul: 2 de aço; de correr: 4 de madeira sobre sarrafos; pia: 0) e no Armário de MDF e no de fundo alto do catálogo. Os armários de aço fechados já tinham quantidade e furo de cada prateleira pelas cremalheiras (339ª).
- As estantes também são o objeto avulso "Estante (prateleira) avulsa" do catálogo; objetos postos nos armários pousam nelas (apoios).

## Outros carrinhos (pesquisa)
Carrinho auxiliar de inox de 2 bandejas (cozinhas e hospitais), carrinho utilitário de plástico de 3 bandejas fundas (oficina, limpeza), carrinho de ferramentas com gavetas (oficina) e carrinho de audiovisual escolar de aço (projetor/TV, com régua de tomadas).

## Fontes
- Fine Woodworking — Glazing cabinet doors: https://www.finewoodworking.com/1996/02/01/glazing-cabinet-doors
- WOODWEB — Attractive Ways to Set Glass in Cabinet Doors: https://woodweb.com/knowledge_base/Attractive_Ways_to_Set_Glass_in_Cabinet_Doors.html
- Fine Woodworking — Glass doors made easy: https://finewoodworking.com/2012/02/09/glass-doors-made-easy
