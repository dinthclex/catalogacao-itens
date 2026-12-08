# Pesquisa 65 — 252ª rodada (17/10/2026)

Render dos objetos na janela Objetos do 2D, elementos de cena do Blender (luzes, vazio, armadura, lattice, alto-falante), corte visto de fora, cobertura translúcida, cúpula com nervuras em paralelos, pilares e vigas (reentrância trapezoidal, chanfro, projeções e abertura na viga), quadro de distribuição, cadeiras e mesas novas.

## 1. Render 3D na janela "Objetos" do mapa 2D

- Mesmo estúdio da Galeria de "Acessar modelos" (`ObjDocs._criarEstudio` + `ObjDocs._foto`, vista 3/4, chão do mapa).
- Ícones pequenos: foto de 128 × 128 px reduzida para células de 96 px numa **folha única** (canvas de 12 colunas). A folha e o índice ficam num IndexedDB próprio (`catalogo-folha-objetos`), então no próximo carregamento os ícones aparecem na hora.
- **Assinatura da forma** de cada tipo (hash do código do construtor + medidas do modelo padrão + versão): só o tipo cuja forma mudou é fotografado de novo.
- Fila só com os ícones visíveis (IntersectionObserver), um por vez, com `requestIdleCallback` entre eles; o estúdio é liberado 8 s depois de a fila esvaziar.
- Prévia ao passar o cursor no objeto selecionado: 360 × 240 (o tamanho da Galeria), feita na hora, com o modelo escolhido em "Modelo"; guarda só a última.

## 2. Elementos de cena (Criar ▸ Lâmpada / Outros), como no Blender

Fonte: manual do Blender, "Light Objects" — <https://docs.blender.org/manual/en/latest/render/lights/light_object.html>.

| Blender | Aqui | Notas |
|---|---|---|
| Point | Lâmpada · Ponto | potência em W (1000 W ≈ intensidade 3 do three.js), raio, alcance |
| Sun | Lâmpada · Sol | força (irradiância), direção pela rotação do objeto |
| Spot | Lâmpada · Holofote | ângulo do cone e mistura (borda suave) |
| Area | Lâmpada · Área | quadrada/retangular (RectAreaLight) |
| Empty | Vazio | só uma coordenada (Object3D sem malha): eixos simples, setas, seta única, círculo, cubo, esfera, cone — o tipo de exibição não muda nada no objeto |
| Armature | Armadura | ossos de verdade (`THREE.Bone`/`Skeleton`), pose por osso, ação com quadros-chave; corpo `SkinnedMesh` de exemplo |
| Lattice | Lattice | gaiola U × V × W que deforma os objetos-alvo (interpolação trilinear) |
| Speaker | Alto-falante | fonte de som posicional (distância de referência, máxima, atenuação, cone interno/externo, volume fora do cone) |

O "Hemi" saiu da lista (o Blender não tem mais esse tipo desde a 2.80).

## 3. Cobertura translúcida (telha de fibra de vidro, domus corrugado, policarbonato alveolar)

- Telha ondulada translúcida (fibra de vidro/poliéster e polipropileno): a geometria segue a da telha ondulada de fibrocimento — **passo de 177 mm e altura de onda de 51 mm** ("onda 17/51"), larguras de 1,10 m, espessura de 0,8 a 1,5 mm. Fontes: catálogo de telha ondulada Brasilit (<https://aecweb.com.br/cls/catalogos/brasilit/ondulada.pdf>) e telhas translúcidas "onda alta 177/51" (<https://www.telhanorte.com.br/telha-polipropileno-1-83x1-10x1-2mm-onda-alta-17751-translucida-atco-743038/p>).
- Telha trapezoidal TP40: passo de 250 mm, altura de 40 mm.
- Policarbonato alveolar: 6, 8, 10 e 16 mm; células a cada ~11 mm (duas peles e paredes internas).
- Vão recomendado entre terças/perfis para telha translúcida: ≈ 1,0–1,2 m.
- Fotos do usuário: fechamento em "L" na lateral da passarela (pano vertical e teto levemente inclinado), cor de âmbar (fibra envelhecida), quadro de perfis escuros a cada ~1,1 m.

## 4. Cúpula de fechamento — nervuras em paralelos

As fotos "por dentro" mostram as emendas das chapas como **anéis horizontais** (paralelos de latitude com o polo no topo) e a saia reta com uma emenda na transição. Ficaram 4 estilos: polo no topo (meridianos), polo no topo (paralelos), polo na lateral (paralelos que continuam na saia) e polo na lateral (meridianos que saem da borda aberta e se encontram no pé da frente).

## 5. Pilares e vigas

- Reentrância trapezoidal (fotos 'viga'): sulco mais largo na face que no fundo. Geometria: polígono da seção com os entalhes em trapézio, extrudado em faixas (cada faixa com os entalhes dos lados não fechados por contorno); com abertura, a faixa do furo é recortada por semiplanos (Sutherland–Hodgman).
- Chanfro: "quina chanfrada" do concreto de fôrma = corte reto a 45° nas quinas verticais (aqui do mesmo tamanho do raio).
- Revestimento de tijolo: plaqueta de tijolo maciço cortado, 23 × 7 cm, 2 cm, junta de 1 cm, amarração com meia peça.
- Viga: projeções (consoles) e furo de passagem (frente–trás pela alma ou cima–baixo); na viga metálica a faixa do furo mantém as mesas e recorta a alma.

## 6. Quadro de distribuição de sobrepor

Disjuntor DIN: trilho de 35 mm (7,5 mm), corpo ≈ 70–75 mm de profundidade, frente que atravessa o espelho; quadros de sobrepor comerciais têm 90–120 mm de fundo. A caixa passou de 8,5 para 11 cm para a alavanca girada (≈ 10,3 cm) ficar dentro com a porta fechada.

## 7. Cadeiras e mesas

- Cadeira empilhável ("ISO"): um tubo por lado (perna da frente, trilho sob o assento, perna de trás), montantes do encosto, alça de empilhar; medidas do usuário (50,5 cm entre os pés, 80,5 cm de altura, pernas de 50 cm ao longo do tubo).
- Cadeira universitária com prancheta: especificações de editais (NBR 14006/13962) trazem assento a ≈ 46 cm e prancheta a ≈ 70 cm; concha de polipropileno com furos, porta-livros em grade sob o assento. Ex.: <https://files.cercomp.ufg.br/weby/up/355/o/Resimoveis_Desk_GO_ATA.pdf>.
- Mesas 20–23: medidas do usuário (ver cabeçalho de `js/objetos/od-mobiliario-real4.js`); estimados: vão da bandeja da mesa de computador (46 cm, teclado de 45 cm), espessuras das travessas e tábuas.

## 8. Limites desta rodada

- O novo modelo de interruptor "como na foto interruptor.jpg" não foi feito: a foto (anexada no chat) não ficou disponível depois do limite de sessão — reenviar a foto.
- Reentrâncias: valem nos pilares de seção retangular (30 × 30, 41 × 41, Personalizado); o redondo e o perfil H não têm faces planas. Na reentrância trapezoidal, os cantos arredondados não se aplicam às quinas do trapézio. Na viga com reentrâncias e abertura, a faixa do furo fica com a seção cheia.
