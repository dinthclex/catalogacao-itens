# Pesquisa da 289ª rodada (25/10/2026)

## 1. Nervura como conformação da chapa (cúpula de fechamento)
- Em chapa metálica, nervuras de reforço (beads/ribs) são **estampadas**: a chapa é prensada entre punção e matriz e fica com espessura
  praticamente constante — um sulco côncavo de um lado e o relevo convexo do outro. Aumentam a rigidez pelo momento de inércia da seção, sem
  acrescentar material.
- Guias de projeto pedem raios generosos nos cantos de conformação (perfil em "U" arredondado ou trapézio de cantos arredondados), distância
  mínima da borda e profundidade limitada pela espessura e pelo raio, para não trincar a chapa.
- No app: as duas cascas (de fora e de dentro) são deslocadas JUNTAS pela normal (direção casca de fora → casca de dentro), com um perfil
  cosseno (nervuras em U) ou retangular de cantos arredondados (nervuras em L, com o dobro da largura e da profundidade). A grade recebe
  linhas/colunas extras só onde há nervura. Sentido escolhível: para dentro (prensada de fora) ou para fora.

## 2. Curva Bézier cúbica (janela de pontos de controle)
- B(t) = (1−t)³P0 + 3(1−t)²t·P1 + 3(1−t)t²·P2 + t³P3, t ∈ [0, 1]. A curva passa por P0 e P3 e é tangente aos segmentos P0P1 e P2P3; o
  polígono de controle envolve a curva (propriedade do fecho convexo).
- O arco antigo já era uma Bézier simétrica com P1 = (a·S/2, 4/3·f): no topo (t = ½) a altura é ¾·(4/3)·f = f. A janela libera P1 e P2
  (normalizados: pés em (0,0) e (1,0)) e reescala os y para o ponto mais alto ficar na flecha — a altura do objeto não muda.

## 3. Envelhecimento dos materiais ("ação do tempo")
- **Fibra de vidro (PRFV):** a radiação UV degrada a resina da superfície; com o tempo a chapa amarela/escurece e as fibras afloram
  ("fiber bloom": fios esbranquiçados aparentes, aspecto de pó de giz), além de manchas de sujeira e pontinhos. Nas chapas translúcidas, a
  espessura irregular deixa manchas mais claras (a luz passa mais) e mais escuras — como nas fotos enviadas.
- **Aço galvanizado:** começa brilhante com as "flores de zinco" (spangle, cristais visíveis na superfície); depois fica cinza fosco (pátina de
  carbonato de zinco) e, gasta a camada de zinco, aparece a ferrugem vermelha.
- No app: texturas procedurais com semente fixa e emenda sem costura (cada mancha/traço desenhado também do lado oposto quando cruza a
  borda); coordenadas de textura em METROS (1 repetição por metro) para a textura se repetir, não esticar, em cúpulas grandes.

## 4. Medidas do 3D desenhadas na cena
- `THREE.Sprite` + `SpriteMaterial` (sempre de frente para a câmera); com `depthTest: false` e `renderOrder` alto fica por cima da cena; o
  texto vai num `CanvasTexture` refeito só quando muda. Posto a uma distância fixa na frente da câmera, o tamanho em metros = pixels × (altura
  visível naquela distância ÷ altura do canvas).

## Fontes
- Mate Precision Technologies — Strengthening Ribs (conformação de nervuras em chapa): https://mate.com/use-strengthening-ribs-to-add-structural-rigidity
- SAE 760204 — Stiffening Methods for Sheet Steel: https://saemobilus.sae.org/papers/stiffening-methods-sheet-steel-760204
- Fabcon — DFM Best Practices for Precision Sheet Metal Fabrication: https://blog.fabcon.com/?p=310
- Edinburgh (Computer Graphics) — Bézier Curves: https://www.inf.ed.ac.uk/teaching/courses/cg/d3/bezier.html
- Demofox — Cubic Bézier Curve (demo interativa): https://demofox.org/bezcubic.html
- Mathwords — Bézier curve: https://www.mathwords.com/b/bezier_curve.htm
- Fiber Bloom in FRP Gratings: Causes, Prevention: https://www.mfgrobots.com/Article/material/fiber/8469.html
- ASCE — Effect of Natural Weathering on Durability of Pultruded GFRP Structures: https://ascelibrary.com/doi/10.1061/%28ASCE%29CC.1943-5614.0000589
- CompositesWorld — UV coating for GFRP (amarelamento por UV): https://compositesworld.com/products/bedford-introduces-proprietary-uv-coating-for-gfrp-safety-yellow-products
- AGA — Galvanized Coating Appearance: https://galvanizeit.org/uploads/publications/Galvanized_Coating_Appearance.pdf
- Corrosionpedia — Spangle: https://www.corrosionpedia.com/definition/1419/spangle
- AGA — Weathering vs. Cleaning Wet Storage Stain: https://galvanizeit.org/knowledgebase/article/weathering-vs-cleaning-wet-storage-stain
- three.js — SpriteMaterial: https://threejs.org/docs/pages/SpriteMaterial.html
