# Câmeras do cenário, animação de objetos, trilhos editáveis, despejo da construção e chuva sob cobertura (311ª rodada)

## 1. Os pedidos

- O passeio do personagem no fim do filme da construção passa a ser **opcional**.
- Os botões de **Ferramentas** do "Ver em 3D" ganham nomes: **Outliner**, **Demonstração** e **Construção**.
- A **Construção** ganha um modo de **despejo**: as peças caem uma por uma, de cima para baixo, como de um balde gigante, e vão se empilhando até aquela parte ficar pronta. Depois disso, o despejo segue para a próxima parte, até cobrir todo o mapa.
- **Trajeto da câmera:**
  - fazer e editar o trajeto no **2D** e no **3D**;
  - explicar as cores (antes só havia "azul e verde").
- **Janelas** do Tour, do Diretor e da Construção:
  - devem acompanhar o mouse desde o primeiro pixel do arraste;
  - deve ficar claro qual delas está tocando;
  - a barra de rolagem horizontal do Diretor some quando não é necessária.
- **Câmeras no cenário:**
  - várias câmeras, com takes feitos por elas;
  - carrosséis e trilhos nas câmeras: animação coordenada de movimento e rotação, por keyframes ou por trilhos;
  - a mesma animação vale para qualquer objeto que participe da filmagem.
- **Chuva:** com uma cobertura por cima, como um piso, uma laje ou um telhado, não pode chover embaixo dela.

## 2. Pesquisa

- **Várias câmeras numa cena (Blender):**
  - cada câmera é presa a um *marcador* da linha do tempo (*Bind Camera to Markers*, Ctrl+B);
  - a câmera ativa troca sozinha quando o cursor passa pelo marcador.

  No app, a tomada "📹 Câmera do cenário" faz o mesmo papel do marcador: enquanto a tomada durar, quem filma é aquela câmera.
- **Animação ao longo de um caminho (Blender, *Follow Path*):**
  - o objeto ou a câmera segue uma curva;
  - com *Follow Curve*, ele também gira para a direção do caminho;
  - a posição ao longo da curva é animável, de 0 a 100 %.

  No app, o modo "🛤️ Trilho" faz isso: há a opção "virar para onde vai", e o ritmo (suave, linear, acelera, freia) faz o papel da curva de tempo.
- **Keyframes:**
  - poses guardadas em instantes;
  - entre um instante e outro, a pose é interpolada.

  No app, cada keyframe guarda o deslocamento (x, y, z) e o giro. Valem com qualquer alvo: um objeto do mapa ou uma câmera do cenário.
- **Curvas que passam pelos pontos sem laços:**
  - o Catmull-Rom *centrípeto* (α = 0,5) não faz laços nem cúspides entre pontos muito próximos;
  - reparametrizar pelo comprimento de arco dá velocidade constante ao longo do trilho.
- **Chuva que atravessa telhados:**
  - a técnica usual é uma "máscara de oclusão" vista de cima, com a altura do que cobre cada ponto;
  - a gota morre ao chegar nessa altura.

  No app, o índice é uma grade de 10 m com as peças que cobrem: piso ou laje acima do chão, teto, forro, telhado, cobertura, marquise, toldo, cúpula e prédios inteiros. A busca é feita na CPU, ao nascer a gota, sem shader novo.

## 3. O que o app faz

1. **`js/reproducao-3d.js`:**
   - só um reprodutor dirige a câmera de cada vez (voo do tour, filme do Diretor, filme da construção, despejo, demonstração);
   - começar outro reprodutor para o anterior, com um aviso;
   - um selo "Tocando agora: …  ⏹ Parar" fica no alto do 3D, e a janela de quem toca ganha um contorno pulsante;
   - **JanelaArrastavel:** no primeiro toque, a janela fixa a geometria atual (left, top, largura e altura em px, sem transform) e segue o cursor sem pulo; o título sempre fica alcançável dentro da tela.
2. **`js/animacao-filme.js`** — tomadas "🎞️ Animação" numa trilha **A**, com alvo (objeto ou câmera) e três modos:
   - keyframes;
   - trilho;
   - carrossel (órbita com centro, raio, voltas, altura e "olhar para o centro").

   Opções comuns: repetir (uma vez, em ciclo ou vai e volta) e "fica onde terminou". O mapa não muda: o deslocamento é aplicado só durante o desenho de cada quadro (`Engine3D._olTransf`) e desfeito logo depois.
3. **`js/trilho-editor.js`** — o mesmo editor para os trilhos do tour e das animações:
   - **No 2D:**
     - arrastar os pontos;
     - duplo clique na linha para inserir um ponto;
     - Alt+clique para apagar;
     - Shift+roda para mudar a altura;
     - "Desenhar", que acrescenta pontos no fim;
     - as janelas do Tour e do Diretor saem da frente enquanto se edita.
   - **No 3D:**
     - esferas clicáveis;
     - botões para mover o ponto em x, y e z;
     - "ponto ← câmera" e "ponto novo na câmera".
   - Enter conclui e Esc cancela.
4. **Cores do trajeto:** cada ponto tem um tipo de trecho, que decide a velocidade e a cor:
   - abertura;
   - voo por fora;
   - fachadas;
   - vão;
   - rasante;
   - passarela;
   - porta;
   - cômodos;
   - escada;
   - final.

   A legenda mostra cada tipo com a velocidade e a parte do tempo, no painel do Tour, no 3D e no canto do mapa 2D.
5. **Despejo da construção:**
   - a ordem é por regiões numa grade em zigue-zague (célula de 8 a 40 m) e, dentro de cada região, segue as fases de obra e o grafo de apoio da 310ª;
   - cada peça cai da boca do balde: queda vertical acelerada, caminho horizontal que freia, giro dos objetos pequenos e um quique leve;
   - a câmera orbita a região da vez e, no fim, se afasta para mostrar tudo;
   - há pausa, velocidade de ½ a 4× e ⏹.
6. **Chuva:** cada gota guarda o teto que está embaixo dela e é reciclada ao chegar nele. O índice dos tetos fica pronto antes das primeiras gotas e é refeito quando os objetos mudam.

## Fontes

- Blender Manual — Markers (Bind Camera to Markers): https://docs.blender.org/manual/en/latest/animation/markers.html
- Blender Manual — Follow Path Constraint: https://docs.blender.org/manual/en/latest/animation/constraints/relationship/follow_path.html
- Centripetal Catmull–Rom spline: https://en.wikipedia.org/wiki/Centripetal_Catmull%E2%80%93Rom_spline
- Splines — reparametrização pelo comprimento de arco: https://splines.readthedocs.io/en/0.3.2/euclidean/re-parameterization.html
- Rick Parent — Computer Animation, interpolação e controle de movimento (curvas, comprimento de arco): https://research.cs.wisc.edu/graphics/Courses/cs-838-1999/Papers/Parent/parent4.pdf
- Chuva atravessando telhados (máscara de oclusão vista de cima): https://bugnet.io/blog/how-to-fix-rain-particles-falling-through-roofs-and-overhangs
