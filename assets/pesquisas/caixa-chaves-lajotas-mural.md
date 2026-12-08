# Pesquisa 274 — caixas de chaves, lajota de concreto 51 × 51, concreto com brita e ajustes do mural

**Rodada:** 274ª (22/10/2026)

**Fotos de referência** (pastas no computador do usuário):

- `caixa de chaves`: 18 fotos, maior e menor;
- `textura 4`: chão do pátio e da passarela.

## 1. Caixa de chaves (tipo `caixa-chaves`, modelos "maior" e "menor")

### Medidas do usuário

| | Maior | Menor |
|---|---|---|
| Tampa (por fora) | 24 × 30 × 2,7 cm | 16 × 19,9 × 2,9 cm |
| Tampa (por dentro) | 24,2 × 30,3 cm | 16,1 × 20 cm (chapa de 1 mm, bordas e dobras arredondadas) |
| Fechadura | Ø 2,2 cm, a 13,9 cm de cima e 1,5 cm da lateral | Ø 2,2 cm, a 8,8 cm de cima e 1,5 cm da lateral |
| Chapas das chaves | 19 × 4,5 cm, 1 mm, 4,5 cm entre elas; 8 chaves por chapa | 12 × 4,5 cm, 5,8 cm entre elas; 5 chaves por chapa |
| Caixa | 23,9 × 29,9 cm, profundidade de 5,6 cm (com a saliência de encaixe), chapa de 2 mm | profundidade de 5 cm |
| Dobradiça | bloco de 25 cm, aba de 1,9 cm com o pino; 5 partes na caixa e 4 na tampa (9 no mesmo pino) | mesmo modelo |

- **Gancho:** é um recorte da chapa, entortado para fora. Tem a base mais larga e a ponta arredondada. Depois de entortado, fica com 1,3 cm na vertical e 3 mm para fora.
- **Adesivos:** acima de cada gancho há uma saliência onde vai o adesivo com a identificação.
- **Boca da caixa:** dentro da profundidade há uma saliência de 5 mm, paralela às laterais, e uma transição de 2 mm. A boca fica mais estreita e a tampa encaixa por fora.
- **Lingueta:** na caixa, a chapa onde a lingueta encaixa fica à esquerda, no meio, e mede 1,2 × 2,5 cm.

### Pelas fotos

- Aço com pintura eletrostática bege e cantos arredondados.
- Dobradiça à direita: a tampa abre para a direita.
- Fechadura tipo cam com lingueta, à esquerda.
- Adesivos brancos com números:
  - maior: 1–24 na caixa e 25–48 na tampa;
  - menor: 1–10 na caixa e 11–20 na tampa.
- Chaves com argola. A etiqueta pode ser:
  - plástica bege translúcida, com papel escrito à mão;
  - azul;
  - nenhuma.
- Chaves yale ou tetra.

### No app

- A caixa é montada em chapas de cantos arredondados:
  - fundo e paredes de 2 mm;
  - transição de 2 mm e saliência de 5 mm na boca;
  - chapa da lingueta à esquerda.
- **Tampa:**
  - frente com as bordas boleadas e saia;
  - fechadura com a entrada da chave, porca sextavada e lingueta, que gira ao trancar;
  - dobradiça piano com 9 partes no mesmo pino.
- **Chapas:**
  - saliências com a fita de números;
  - ganchos entortados com o vão do recorte.
- **Chaves:** cada gancho pode ter uma chave, com argola, cabeça e haste com segredo (yale) ou cruzada (tetra).
  - A etiqueta bege traz o papel com o texto (atlas de texturas por caixa).
  - Uma chave longa demais para o espaço até o fundo encosta no fundo e inclina para fora.
- **Interação:**
  - E ou duplo clique na tampa abre e fecha. Trancada, a tampa não abre: a parte móvel ganhou `trava`, em `js/interacao.js`.
  - E na fechadura tranca e destranca.
  - E numa chave tira a chave do gancho (ela fica guardada em `chavesFora`); E num gancho vazio pendura de novo.
- **Painel:**
  - "Tampa aberta" e "Trancada";
  - "Pendurar todas", "Tirar todas" e "Exemplo";
  - por gancho: chave sim/não, texto da etiqueta, cor da etiqueta e tipo de chave.
- **Dados:** `obj.chaves = { 'c1_3': { e, c, t } }`.

## 2. Textura 4: lajota de concreto 51 × 51 e concreto com brita

- **Medidas:** o usuário confirmou 51 × 51 cm, com o arredondamento de 1,5 cm nas 4 bordas.
- **Espessura:** as placas de concreto de calçada do mercado têm de 4 a 6 cm. O app usa 5 cm, ajustável.
- **Piso** (Piso › "Desenho de referência"):
  - **Lajota 51:** uma lajota por módulo de 51 cm, com a junta de cerca de 5 mm. O mapa de relevo tem o boleado de 1,5 cm. A cor tem manchas, poros, borda escurecida e limo junto da junta.
  - **Concreto com brita** (seixo rolado lavado): seixos arredondados de 4 a 16 mm em argamassa escura, num módulo de 30 cm sem costura, com relevo.
- **Objeto "Lajota de concreto"** (`lajota-concreto`):
  - As quinas de cima são boleadas de verdade (ExtrudeGeometry com bisel arredondado). Há 6 variações de manchas, escolhidas pelo id.
  - O painel 🧱 tem o boleado, "Repetir lajotas" (colunas × linhas e junta em mm, no mesmo lote) e "🔥 Assar o lote", que usa o Assador.
  - Lajotas iguais e repetidas viram InstancedMesh. Teste: 20 lajotas criadas e assadas pelo painel.

## 3. Mural

- **Largura do Documento:**
  - **Causa:** o editor de conteúdo forçava a página do Documento de volta para a "Folha" do cabeçalho a cada leitura.
  - **Correção:** se a página for mudada no próprio Documento (largura, altura ou formato), a folha passa a segui-la, com o formato do mercado ou "Personalizada" e o encaixe "Ajustar".
  - **Teste:** com largura de 300 mm, o "Aplicar" gravou a folha personalizada de 300 × 297 mm.
- **Prévia no mural:**
  - **"No mural":** o painel lateral do editor mostra a vista de frente do objeto (moldura, revestimento e vidro) com a folha por cima. Funciona também sem o 3D aberto.
  - **No 3D:** com o 3D aberto, a face do objeto mostra a prévia enquanto se edita, sem gravar. Ao fechar sem aplicar, volta o conteúdo gravado.
  - **"👁 Ver no 3D":** esconde o editor para olhar o objeto; "✏️ Voltar ao editor" reabre.
- **Folhas no mural:**
  - Uma Folha de papel posta (ou arrastada) até 35 cm na frente de um mural, dentro da largura dele, fica presa no mural.
  - Ela fica de pé, rente à face do revestimento (atrás da porta, na vitrine) e virada para a frente.
  - A altura padrão é o meio do mural. O campo "📌 Altura no mural" do painel da folha muda a altura; arrastada para longe, a folha solta.
  - Dados: `obj.noMural = { id, h }`.
- **"Sem moldura" no quadro com porta de vidro:**
  - **Causa:** a vitrine forçava a moldura de alumínio de 2,2 cm.
  - **Correção:** agora fica sem moldura, com o painel revestido e a porta de vidro temperado sem caixilho (6 mm). A porta tem 2 dobradiças de pinça cromadas, espaçadores nos cantos e a fechadura de vidro.

## Fontes

- [Cam lock — Wikipedia](https://en.wikipedia.org/wiki/Cam_lock)
- [Piano hinge — Wikipedia](https://en.wikipedia.org/wiki/Piano_hinge)
- [Concrete slab paving / pavers — Wikipedia](https://en.wikipedia.org/wiki/Paver_(flooring))
