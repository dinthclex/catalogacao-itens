# 175 — [354ª] Portas e janelas: unir à parede, marco em U, marco da janela, maçaneta cilíndrica, antipânico de barra móvel, portas de grade e símbolos no Texto

## Unir à parede (porta/janela) e o estado "preso"
- **Por que o botão sumia:** a parede embaixo só contava se estivesse numa camada *interagível* (a camada ativa, no método "isolado"). Com a camada das medidas ativa, a parede da porta não entrava e o botão nem aparecia.
  - Agora a busca é geométrica: primeiro na camada da porta, depois nas camadas visíveis.
  - O botão fica sempre na janela: esmaecido e desativado sem parede.
- **O "salto":** a parede achada era guardada quando a janela abria, e a posição ao longo dela também, em metros a partir do 1º ponto.
  - Esticar a parede pelo começo mudava a origem. O Unir usava a medida velha e a porta voltava para a posição de antes.
  - Agora tudo é calculado no clique: a projeção da posição de agora na parede de agora.
- **Outros caminhos, como nos editores (Revit "Pick host", SketchUp "Glue to"):**
  - "🎯 Escolher a parede": cursor em mira, clique na parede, Esc cancela;
  - seleção parede + porta(s): botão "🔗 Unir à parede selecionada".
- **Estado preso:**
  - recortar (e alguns caminhos de excluir, colar ou script) tirava a parede da lista sem passar por `Mapping.removeWall`, e a porta ficava com `parentWallId` apontando para nada;
  - o próprio `removeWall` calculava a posição da porta depois de tirar a parede.
  - **Correção:** a posição é calculada antes, e um vigia de 1 s solta (na última posição conhecida) qualquer porta ou janela cuja parede não existe mais.

## Marco em U (batente) e as medidas do marco
- Num vão de porta, o marco completo, visto de cima, é um **U** em cada lateral:
  - as **guarnições** (alizares) nas duas faces da parede;
  - o **batente** (a "parte de baixo do U") revestindo a espessura da parede no vão. O batente é a peça onde a folha encosta.
- O app tinha só a peça do modelo, rasa, junto de uma das faces. Agora há:
  - batente nas duas laterais e no alto, com 2 cm de espessura e a profundidade do campo "Profundidade do marco" (vazio = a parede);
  - 3 malhas leves, com a cor dominante das peças fixas do modelo.
- Como a planta 2D de cada porta é tirada do próprio 3D (341ª), o 2D mostra o mesmo U e acompanha a profundidade.
- **Largura do marco = 0:** era tratada como "não definida" (4,5 cm). Agora vale 0, sem montante.

## Marco da janela
| Tipo | O que é |
|---|---|
| Do modelo | o marco que vem com a janela |
| Requadro simples | batente nas 4 bordas do vão, na espessura da parede |
| Requadro com guarnição | o requadro mais a moldura (alizar) nas duas faces |
| Cantoneira de alumínio (L) | perfil L de 2,5 × 2,5 cm, 2 mm, nas duas faces (acabamento comum de vão em alvenaria aparente) |
- Medidas em cm: face, profundidade e guarnição.
- O 2D desenha o marco (montantes, guarnição ou cantoneira) também com a janela unida à parede.

## Maçaneta cilíndrica
- **Medidas usadas** (fechaduras cilíndricas e tubulares de botão, linha "bola/cilindro" dos fabricantes nacionais; distância de broca 60–70 mm; ANSI A156.2 série 4000):
  - roseta Ø 64 × 8 mm;
  - pescoço Ø 24 mm;
  - botão cilíndrico Ø 54 × 34 mm com a frente chanfrada;
  - projeção total ≈ 62 mm.
- Por fora, o cilindro da chave (Ø 13 mm); por dentro, o botão de tranca.

## Antipânico com mecanismo móvel (Porta 21)
- **NBR 11785:**
  - a barra de acionamento é empurrada no sentido da fuga, entre 0,90 e 1,10 m do piso;
  - ela recolhe os trincos (em portas de 2 folhas, o fechamento é em 2 pontos: haste vertical para cima e para baixo).
- **No app:** ao abrir, a barra afunda 1,8 cm e as hastes de cima e de baixo recolhem 2 cm. Com a porta aberta (> 60°), a barra volta (mola). Também há:
  - mola aérea (fecha em 4 s, opcional);
  - placa SAÍDA (NBR 13434) embaixo da bandeira, opcional;
  - adesivo "APERTE E EMPURRE" acima da haste do meio, do lado da barra, opcional;
  - bandeiras fixas (padrão) ou maxim-ar.
- **Desempenho:** a animação mexe só 3 peças por folha, e só enquanto a porta se move.

## Portas de grade (23 e 24) e chumbadores
- **Grade de ferro:**
  - quadro de tubo 3 × 3 cm;
  - barras redondas de 12 mm a cada ~11 cm, com folga menor que 12 cm entre barras;
  - 2 travessas chatas;
  - gonzos (dobradiça de pino) soldados no marco e na folha;
  - fechadura de sobrepor.
- **Chumbadores:** barras chatas com a ponta dobrada (rabo de andorinha), soldadas no marco e embutidas na alvenaria com argamassa. Na Porta 24 são horizontais (paralelos ao chão), 3 por lado. Ficam fora da medida do corte da parede (o vão continua o do marco) e aparecem na planta.

## Símbolos no Texto
- A fonte do Texto (DejaVu, Latin-1) não tem ✓ ✔ ✅ nem emojis. Os emojis ainda ocupam 2 posições no texto (pares substitutos), e o gerador lia letra a letra.
- **Agora:**
  - cada símbolo é desenhado com contornos retos, como uma letra (✓ 6 pontos, ✅ 34, macacos ≈ 150, mãos ≈ 70);
  - o texto passa por um filtro que junta o emoji num caractere só e tira o tom de pele e o seletor de variação;
  - extrusão e chanfro iguais às letras, sem textura.
- O corte do Texto em 400 caracteres (a "parte do texto que não aparecia") passou para 6 000.

## Fontes
- ABNT NBR 11785 — Barra antipânico (requisitos), resumo: https://www.abntcatalogo.com.br/
- ABNT NBR 13434-2 — Sinalização de segurança contra incêndio e pânico (placa S12 "SAÍDA"): https://www.abntcatalogo.com.br/
- BHMA ANSI A156.2 — Bored and preassembled locks and latches (série 4000, fechaduras cilíndricas): https://buildershardware.com/
- Fechaduras com roseta redonda (medidas de fabricante nacional): https://www.aecweb.com.br/produto/fechadura-415-roseta-redonda/54881
- Fechadura Vic (distância de broca 55 mm): https://www.aecweb.com.br/produto/fechadura-zamac-vic-55-mm-roseta-redonda/55684
- Revit, hospedar porta/janela numa parede (Pick new host): https://help.autodesk.com/view/RVT/2024/ENU/
- three.js BufferGeometry (malhas fundidas): https://threejs.org/docs/#api/en/core/BufferGeometry
