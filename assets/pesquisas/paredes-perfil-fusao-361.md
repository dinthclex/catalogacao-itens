# 205 — [361ª, lote C] Paredes: perfil pelos vértices, aberturas como na viga, linhas guia opcionais, inverter preservando a forma, fusão/desfusão

## Perfil (vista de lado) editado pelos vértices
- Referências: editores de perfil/elevação (Revit "Edit Profile", SketchUp com Shift para travar o eixo, Inkscape/Figma com Shift = ângulos de
  15°). Decisão: os 4 vértices da parede (base e topo de cada ponta) se arrastam na vertical, com encaixe de 1 cm; Shift trava a aresta (topo ou
  base) em múltiplos de 15° a partir da horizontal — um transferidor tracejado aparece no outro vértice com o ângulo atual.
- Face voltada para a tela: vendo a face A, a ponta 1 fica à direita (a face A fica à esquerda de quem anda da ponta 1 para a ponta 2: quem a
  olha de frente vê a ponta 1 à sua direita). "👁 Ver a face B" espelha o desenho.
- Janela à parte (⧉ Destacar ou tecla K): arrastável e redimensionável; o desenho acompanha o tamanho.
- 3D (Modo Edição): 4 orbs brancos nos vértices; mira + botão esquerdo + mover a mira = mesma edição (o raio da mira cruza o plano vertical da
  parede); o contorno novo aparece em amarelo; aplica ao soltar.

## Aberturas como na viga
- Campos com vírgula; a lista usada ao gravar é a ATUAL (antes, a da hora em que a seção foi montada — o 2º campo desfazia o 1º).
- Linhas guia (cotas): centro (da ponta 1), base, largura e altura; a do campo em foco fica amarela e mais grossa — no desenho e no 3D.
- A seção não se refazia enquanto o botão clicado (➕/✕) tinha o foco (corrigido no lote B).

## Linhas guia opcionais
- Pilar, Viga, Viga-parapeito, Abóbada, Rampa, Pingadeira/Peitoril e Parede: caixa "📐 Linhas guia" na janela, só para o objeto (padrão ligada).

## Inverter preservando a forma
- Tudo o que é gravado "por ponta" (altura no fim, base de cada ponta, centro das aberturas, ligações de cada vértice) e "por face" (materiais A/B,
  ajustes de textura, tinta, cabeceiras, outras faces) troca junto: a parede fica igual; só os nomes A/B e ponta 1/ponta 2 mudam de lado.

## Faces uma a uma × Outras faces
- A seção "Faces uma a uma" só vale (e só fica ativa) com "Outras faces" em "Material próprio"; paredes que já a usavam passam, uma vez, para
  "Material próprio" com o mesmo material (nada muda na tela).

## Fusão e desfusão (a sistemática)
- Coplanares = mesma direção (≤ 0,5°) e mesmo eixo (≤ 1 cm). O resultado é o retângulo envolvente MENOS o que nenhuma parede cobre, calculado numa
  grade com todas as bordas; as células vazias viram retângulos (runs horizontais e depois verticais) = aberturas 🕳️.
- Vão vertical inteiro: ↔ estender (cobre o vão) ou ＋ nova parede (partes unidas pelos vértices). Direções diferentes: unir pelos vértices;
  afastadas (≤ 3 m): estender até o cruzamento dos eixos ou ponte (parede nova).
- Desfusão: decomposição em colunas (verticais, colunas vizinhas iguais se juntam) ou em faixas (horizontais).
- Interface: descrição "N → M", opções já marcadas, animação (vista de lado ou de cima) e ghost (2D tracejado com cotas; 3D caixas translúcidas).

## Parede.016 (mapa NI)
- Comprimento 6,890 m, mas girada 0,150° em torno da ponta 1: a ponta 2 está 1,8 cm fora do eixo x = 0,141 m das outras paredes do térreo, e a
  ponta 1 está 0,6 mm à esquerda e 0,1 mm abaixo das pontas vizinhas; espessura 15,5 cm (as vizinhas: 19 cm). "⊾ Alinhar" encosta as pontas nas
  das paredes vizinhas (a até 2 cm) e endireita no eixo quando a inclinação é menor que 1°.
