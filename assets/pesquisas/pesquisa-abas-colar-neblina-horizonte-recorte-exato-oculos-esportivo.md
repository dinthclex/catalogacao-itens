# Pesquisa — abas arrastáveis, colar noutra camada, neblina no horizonte, piso que sumia, recorte exato, vértices e óculos esportivo (294ª rodada, 26/10/2026)

## 1. Abas da janela Camadas: arrastar para reordenar
- O arraste de abas existia desde a 255ª, mas o módulo "clicar e arrastar para rolar" (284ª) também começava na aba: a barra rolava junto
  com o mouse, o ponteiro ficava sempre sobre a própria aba arrastada e o alvo nunca mudava. As abas agora são marcadas como arraste
  próprio (`data-arrasto-proprio`, que o módulo de rolagem ignora); a barra rola pela roda do mouse (deltaY → scrollLeft), pela barra de
  rolagem e arrastando no espaço vazio; perto das pontas, durante o arraste, ela rola sozinha.
- "Todas" é uma aba virtual (não é um nó da árvore): a posição dela fica em `map.camadasPosTodas` (quantas abas vêm antes). A ordem visual
  (com "Todas") é refeita ao soltar, e dela saem a nova posição de "Todas" e a ordem das abas reais (`LayerTree.mover`).

## 2. Ctrl+V depois de clicar noutra camada
- Clicar numa camada da janela dá a ela o "foco de estrutura" (284ª: Ctrl+C/Ctrl+V copiam/colam a CAMADA inteira, com tudo dentro). O
  atalho capturava o Ctrl+V mesmo sem camada copiada → "Nada copiado na janela Camadas". Agora vale a cópia mais recente: se foi de
  objetos (ou não há cópia de estrutura), o Ctrl+V segue para o colar do mapa, que cola na camada ativa — a que acabou de ser clicada.
  Testado: copiar na camada A, clicar na B, Ctrl+V → o objeto aparece na B.

## 3. Neblina no horizonte
- Neblina exponencial ao quadrado (three.js FogExp2): fator 1 − e^{−(ρd)²}; some quase tudo (99,9 %) em d ≈ 2,63/ρ. A neblina só age nos
  objetos; o céu (cúpula com shader próprio, `fog: false`) continuava limpo até o horizonte, e abaixo dele aparecia a cor "chão" do céu
  onde o plano de corte já tinha cortado o terreno — a "linha" do horizonte.
- Modo "Cobrir o horizonte": no shader do céu, abaixo do horizonte a cor é a da neblina e, acima, mistura com fator 1 − smoothstep(0, faixa,
  h), sendo faixa ≈ atan(40 m / V) — uma camada de neblina de ~40 m de altura vista até a distância V em que ela já cobre tudo (entre ~2° e
  ~35°). Só uniforms por quadro (nada é recompilado).

## 4. Piso que sumiu ao trocar a bandeira da medida
- Reproduzido: com o gizmo de reedição do piso aberto, o objeto sai de `map.objects` (vive no rascunho até concluir). Abrir a janela da
  medida não concluía a reedição; trocar a bandeira chama `_saveMap` → o mapa gravado (e o 3D refeito) ficava sem o piso.
- Correções: toda gravação do mapa aberto durante uma reedição leva o objeto junto (geometria de antes do gizmo); abrir a janela de outro
  elemento (medida, parede, porta, janela, texto, pino, outro objeto) conclui a reedição antes.

## 5. Recorte exato vértice a vértice
- O piso subtrai os recortes com Greiner–Hormann; como bordas coincidentes (recorte encostado na borda do piso — o caso de desenhar de
  vértice a vértice) são casos degenerados, cada recorte é inflado 0,1 mm (× até 3 nas quinas, × 3/× 9 nas novas tentativas): era essa a
  "margem de 0,25 mm". Agora o resultado é ajustado de volta à geometria desenhada: vértice perto de um vértice do recorte → ele; sobre uma
  aresta do contorno e perto de uma aresta do recorte → interseção exata das duas retas; perto de duas arestas de recortes → a interseção
  delas; perto de uma só → a projeção. Ex.: piso 2 × 2 m, recorte da metade direita pelos vértices → antes x = −0,0001; agora x = 0 exato.

## 6. Excluir vértices
- Já havia Alt+clique (pouco visível). Agora: botão "− Vértice" na barra do piso, clique direito num vértice, Delete/Backspace com o cursor
  sobre um vértice ou no último vértice clicado (anel ciano), todos com Ctrl+Z; um recorte com 3 vértices sai inteiro; o contorno nunca
  fica com menos de 3.

## 7. Óculos esportivo
- Curva de base (base curve): quanto maior o número, mais a lente envolve o rosto; 6 = média (moda), 8 = alta, a dos óculos esportivos
  ("cria o formato envolvente"), 10 = óculos escudo. Raio aproximado da superfície: R ≈ 0,53 / base (m) → base 8 ≈ 66 mm.
- Construção típica de esporte: lente única tipo escudo ou duas lentes de base 8 presas só por cima (meia armação / semi-rimless), com
  plaquetas e ponteiras de borracha; hastes curvas que "abraçam" a cabeça.
- Modelo novo: lente escudo dobrada num cilindro de 66 mm (grade 72 × 18, silhueta pela transparência de uma textura), recorte do nariz,
  espelhado em degradê; barra superior com friso neon; hastes que afinam com ponteira de borracha. O antigo segue como "Clássico".

## Fontes
- three.js — FogExp2: https://threejs.org/docs/#api/en/scenes/FogExp2
- SportRx — What is the base curve of sunglasses?: https://www.sportrx.com/blog/what-is-the-base-curve-of-sunglasses/
- Smith Optics — What is base curve: https://blog.smithoptics.com/?p=2080
- US20090147214A1 — Sports glasses with lens adapter for semi-rimless construction: https://patents.google.com/patent/US20090147214A1/en
- SportRx — wrap-around frames: https://www.sportrx.com/shopby/shape-wrap_around.html?p=3
- Greiner & Hormann — Efficient clipping of arbitrary polygons (ACM TOG 1998): https://www.inf.usi.ch/hormann/papers/Greiner.1998.ECO.pdf
- MDN — Element: wheel event: https://developer.mozilla.org/docs/Web/API/Element/wheel_event
