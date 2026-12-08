# Pesquisa 79 — 266ª rodada (20/10/2026)

Esta rodada parte das fotos de dois auditórios do Instituto.

## Auditório 1 (carpete azul, paredes bege)

### O que as fotos mostram
- **Arquibancada:** forrada de carpete azul — o mesmo carpete do piso, dobrado sobre o espelho de cada degrau.
- **Paredes:** revestimento texturizado bege (tecido ou papel acústico) em cima e uma barra de carpete azul embaixo.
  - A barra é mais grossa que o revestimento bege; a borda dela forma o "detalhe" entre as cores.
  - Perto da arquibancada, a barra sobe em diagonal e continua mais alta, acompanhando os patamares.

### O que foi feito no app
- **Piso em patamares:**
  - `patamares.acabamento = 'carpete'`, com `corCarpete`;
  - cada degrau vira um prisma com textura de carpete;
  - o espelho tem uma faixa mais escura, como o carpete dobrado.
- **Parede** (`js/objetos/od-parede-revestimento.js`, `RevestimentoParede`):
  - **Materiais novos:** "Carpete" e "Tecido / papel de parede texturizado", com textura de canvas e ladrilho de 0,5 m.
  - **Revestimento em faixas** (`w.revestimento`):
    - barra (material, cor, altura);
    - parte de cima (material, cor);
    - filete opcional (cor, altura, saliência);
    - subida em diagonal (início, fim, altura depois);
    - faces (ambas, A ou B).
  - **Espessuras:** carpete 12 mm, tecido 4 mm, pintura 1,2 mm. Por isso a borda da barra aparece como degrau entre as cores.
  - **Construção:** as faixas são placas finas assentadas sobre as caixas que o motor já desenha para cada trecho de parede (entre portas e janelas), cortadas em trapézios onde a diagonal passa.

## Auditório 2 (madeira, patamares com arestas)

### O que as fotos mostram
- **Frente dos patamares:** não é reta. Ela acompanha o leque das fileiras em várias arestas e é arredondada perto da lambris curva.
- **Degraus avulsos:** há degraus em quinas e nas laterais (do lado do púlpito), com quinas chanfradas.

### O que foi feito no app
- **Frente dos patamares** (`patamares.frente`):
  - 'reta';
  - 'arco': arco de círculo pela flecha;
  - 'poligonal': N arestas inscritas no arco.
  - A flecha positiva projeta o meio para a frente; a negativa o deixa côncavo. A Profundidade do objeto acompanha a flecha.
- **Degraus avulsos** (`patamares.degraus[]`):
  - posição X/Z a partir do centro, largura, profundidade, altura, elevação da base (para empilhar) e rotação;
  - forma: reta, quinas chanfradas, frente em arco ou em arestas;
  - botões no painel criam degraus na frente, nas quinas de trás e nas laterais, já virados para fora.
- **Chão andável:** `PisoPatamares.topoEm` devolve o mais alto entre o patamar sob o ponto (considerando a frente curva) e os degraus avulsos que cobrem o ponto.
  - Teste: 0,153 / 0,306 / 0,459 m nos patamares;
  - 0,153 m num degrau avulso lateral.

## Testes (t71)
- Sala com:
  - parede com barra de carpete, filete e subida em diagonal;
  - parede inteira de carpete;
  - parede com barra e porta.
- Arquibancada de carpete com degrau avulso chanfrado na lateral.
- Arquibancada de madeira com frente de 5 arestas e degraus avulsos (lateral em arco e frente em arestas).
- Arquibancada de carpete com frente em arco côncava.
- Nenhum erro no console.
