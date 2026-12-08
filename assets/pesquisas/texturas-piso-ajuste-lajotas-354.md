# 174 — [354ª] Texturas do Piso: deslocamento, continuidade entre pisos, inverter, lajotas de outros materiais e a sequência do granilite

## Como os programas ajustam a textura de uma superfície
| Programa | Controle | O que o app copiou |
|---|---|---|
| three.js (`Texture`) | `offset`, `repeat`, `rotation`, `center`; com `matrixAutoUpdate = false` a matriz de UV (3 × 3) pode ser montada à mão | deslocar, escala, girar, espelhar (repeat negativo) e inclinar (skew pela matriz) — o shader padrão já multiplica o UV pela matriz: **sem custo por quadro** |
| Blender (Mapping + Texture Coordinate) | Location/Rotation/Scale; coordenada **Object** ou **Generated** × **World** | "Continuar o desenho entre pisos vizinhos" = coordenada de **mundo**: o desenho não começa em cada piso, começa na origem do mapa |
| Unreal (World Aligned Texture) | material alinhado ao mundo para pisos e paredes contínuos | mesma ideia, feita no deslocamento da textura (sem shader novo) |
| Revit / SketchUp | "Alinhar" / "Posição da textura" com alfinetes, girar e espelhar | o desenho de referência com Cima/Baixo/Esq./Dir. e os botões ⇅ ⇆ |

- **Por que a continuidade funciona com qualquer medida:** o UV do Piso está em metros, em volta do próprio piso. Somar a posição do piso no mapa (girada pelo ângulo do piso, em passos de 90°) faz o ponto (x, z) do mapa cair sempre no mesmo lugar do desenho, seja qual for a largura de cada piso. Pisos girados num ângulo diferente dos vizinhos não ficam contínuos (o desenho gira junto).
- **Granilite:** é desenhado placa a placa (não é uma textura que se repete). Nele valem as bordas por lado, a sequência e o Inverter; o deslocamento e o skew não se aplicam.

## Sequência do granilite ('125C 250E 250E 100E 25C')
- **Causa:** os comprimentos da placa clara e da escura (campos próprios) passavam por cima de qualquer número escrito; 100E virava 250 e 25C virava 125.
- **Agora:**
  - o número escrito manda; os números da sequência de fábrica (125 e 250) continuam usando os campos da clara/escura, como antes;
  - aceita "cm", "clara"/"escura" por extenso, vírgula decimal, minúsculas e os separadores espaço , ; + /.

## Granilite piscando (z-fighting)
- **Causa:** ao refazer um piso que estava "assado" (fundido com os vizinhos), a malha nova entrava e a cópia dentro da malha fundida ficava até a célula ser refeita. Eram duas superfícies no mesmo plano.
- **Correção:** a cópia assada some (índices colapsados) antes da malha nova entrar.

## Lajota 30 × 30 cm de outros materiais
- **A foto:** é uma placa vinílica semiflexível (tipo Paviflex), 30 × 30 cm, 2 a 3,2 mm, cinza-azulado quase preto, com mescla clara fina, juntas secas quase invisíveis e um pouco de brilho (cera/acabamento acrílico).
  - No app: base RGB(38, 44, 52), mescla em traços curtos, junta de 1,5 mm um tom mais claro e material Phong com brilho.
- **Outros materiais:** cerâmica esmaltada, porcelanato polido, granito preto (São Gabriel, grãos claros), mármore branco com veios, terracota (rejunte largo claro), placa cimentícia, ou a **Cor de preenchimento** do piso.
  - É uma textura de UMA placa (512 px), repetida pela GPU, guardada uma vez por material.
- **A Cor de preenchimento no 3D:** o material da lajota era sempre branco × textura bege, então a cor era ignorada. Agora uma cor escolhida (diferente das cores de fábrica #b0b0b0/#8a92a3) pinta a lajota no 3D. Com "Material da lajota", vale o material.

## Piso no 2D
- Configurações 2D › 🧱 Piso no 2D:
  - **padrão:** todos os pisos com a cor de representação do catálogo (#b0b0b0), como os outros objetos do mesmo tipo;
  - **opção:** a Cor de preenchimento de cada piso.
- A cor vale também para o contorno, quando não há "Cor do contorno".

## Fontes
- three.js, Texture (offset, repeat, rotation, center, matrixAutoUpdate): https://threejs.org/docs/pages/Texture.html
- three.js fórum, matriz de UV montada à mão: https://discourse.threejs.org/t/opengl-texture-transformation-with-texture-matrixautoupdate-false/23078
- three.js fórum, alinhar texturas entre objetos vizinhos: https://discourse.threejs.org/t/how-to-make-textures-align-across-adjacent-objects/66193
- Blender, Texture Coordinate (Object/World): https://docs.blender.org/manual/sl/latest/render/shader_nodes/input/texture_coordinate.html
- Blender, Mapping node: https://docs.blender.org/manual/ka/4.5/render/shader_nodes/vector/mapping.html
- Unreal, material contínuo entre objetos (world aligned): https://forums.unrealengine.com/t/continuous-material-across-objects/315563
- Placa vinílica semiflexível 30 × 30 cm, 3,2 mm (insumo): https://orcamentor.com/insumo/4792/
- Paviflex (vinílico semiflexível): https://www.aecweb.com.br/produto/piso-vinilico-paviflex-natural/15456
