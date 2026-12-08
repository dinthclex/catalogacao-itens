# 59. Filme da construção, cauda do piano, torres do relógio, trens, interruptor, retirada do óculos e gráfico do FPS (246ª rodada, 15/10/2026)

## 1. Filme da construção (`js/filme-construcao.js`, `window.FilmeConstrucao246`)

**Pedido:** apresentação passo a passo de montar um prédio de 2 andares, colocando objetos e depois setores. Depois, o personagem anda pelos dois andares, em todas as partes.

- É um filme com takes, contado em capítulos.
- Dá para avançar, retroceder, parar, recomeçar e sair.
- A câmera alterna entre fixa (a cena inteira) e a perspectiva do personagem.
- O mesmo vale para o parser (opcional), e a construção é real no mapa.

### Como funciona

- **Roteiro = capítulos → takes.**
  - Cada take de construção tem `aplicar(map)`, que cria entidades de verdade com `Mapping.addWall`/`addDoor`/`addWindow`/`addObject`.
  - O player guarda o que cada take criou.
  - **Avançar:** aplica o take. Da 2ª vez, devolve as mesmas entidades, com os mesmos ids, e as portas continuam presas às suas paredes.
  - **Retroceder:** tira do mapa o que os takes desfeitos criaram.
  - A cena é refeita (`View3D._rebuildScene`) a cada mudança.
  - **Sair no meio:** completa a construção e grava o mapa.
- **Planos de câmera:** cada take tem o seu (aéreo em órbita, plano baixo, aproximação no que acabou de entrar).
  - Um anel amarelo pulsante marca as peças novas.
  - O capítulo abre com cartão de título; há legenda e tarjas de cinema.
  - O filme é rodado de dia: se for noite, a hora do cenário vai para 10h30 e volta ao sair. O destaque da mira fica desligado durante o filme.
- **Personagem:** boneco 3D de cápsulas, que fica só na cena (não entra no mapa) e anda balançando braços e pernas.
  - **🎥 Câmera fixa:** plano geral alto. No passeio, os andares acima do personagem somem só do desenho (corte "casa de bonecas", pelo olho do Outliner), para dar para vê-lo andar.
  - **👁️ Câmera do personagem:** primeira pessoa, com os olhos a 1,65 m. Na construção, o personagem fica de pé olhando a obra. No passeio, anda, passa pelas portas e sobe a escada.
- **Controles:**

| botão | tecla | ação |
|---|---|---|
| ⏮ | PageUp | capítulo anterior |
| ◀ | ← | take anterior |
| ⏯ | Espaço | parar / continuar |
| ▶ | → | próximo take |
| ⏭ | PageDown | próximo capítulo |
| ⟲ | Home | recomeçar |
| 🎥/👁️ | C | alternar a câmera |
| ✕ | Esc | sair |

  A barra de progresso tem um segmento clicável por capítulo.

### Demo (botão 🎬 no cabeçalho do "Ver em 3D")

Cria um mapa novo, "Filme — prédio de 2 andares", com 7 capítulos e 27 takes:

1. **O terreno e as paredes do térreo:** 4 externas + 1 interna, 12 × 8 m.
2. **Portas e janelas:** entrada, porta sala–escritório, 4 janelas.
3. **A escada e a laje:** escada de 17 degraus até 3 m; laje do andar 1 com o vão da escada (`pisoPoligono.furos`).
4. **O andar de cima:** paredes, parede do quarto, porta, janelas.
5. **A mobília:** sala, escritório, quarto, hall.
6. **Os setores:** caixas "Térreo" e "Andar 1", com "setores vizinhos".
7. **O passeio:** entra pela frente, dá a volta na sala, entra no escritório, sobe a escada, percorre o hall e o quarto e olha pela janela.

### Parser

No totem **📝 Montar por descrição**, a caixinha "🎬 Ver a construção como filme":

- monta normalmente;
- tira as peças novas;
- toca o filme montado por `deEntidades`: estrutura → paredes → portas/janelas → prédios → objetos por tipo → setores.

Se o 3D não estiver aberto, ele é aberto.

**Teste:** a descrição "Uma cidade com 4 quarteirões, uma praça e uma ferrovia" gerou 124 peças em 2 capítulos. O filme começa com 6 e, ao sair, as 124 estão no mapa.

### Testes do filme

- Take 1 cria 1 parede.
- Avançar 3 capítulos chega a 9 paredes.
- Voltar 2 capítulos volta a 5 paredes e 0 objetos.
- No passeio, olhos a 1,65 m no térreo e a 4,65 m no andar de cima.
- A pausa congela o take.
- Sair grava o mapa com 10 paredes, 21 objetos e 2 setores.

## 2. Piano de cauda: cauda arredondada (`od-piano.js`, `bordaFundo`/`contorno`/`zFundo`)

**Antes:** uma curva de potência que fechava em ponta.

**Agora, como nos pianos reais:**

- Lateral esquerda (graves) reta.
- A cauda é um arco de raio ≈ 0,17 × largura.
- O aro curvo (bentside) volta em "S" (Bézier cúbica): convexo perto da cauda, côncavo perto da bochecha dos agudos.
- A lateral direita reta tem ≈ 27 % do comprimento.

`zFundo` (comprimento das cordas) segue a mesma borda.

## 3. Torres do relógio (`od-torres-relogio.js`)

**Planos cortando o interior:**

- Cornijas, frisos e faixas eram caixas ou cilindros maciços do tamanho da torre; de dentro, cortavam a escada como lajes.
- Agora são anéis: `anelQ` (quadrado) e `anelO` (octogonal, `LatheGeometry` de 8 lados), só com a faixa que sai da parede.
- Os recuos art déco da torre da praça viraram fustes ocos.
- As escadas aparecem por dentro.

**Mecanismo:**

- Os trens de engrenagens giravam pelo tempo de tela.
- Agora giram pela hora do relógio, a mesma dos ponteiros: `R.angTrem = horaDoRelógio × 3600`, e cada roda tem a sua razão (`r.base`).
- Roda de escape, trens, haste de transmissão e ponteiros andam juntos e aceleram juntos com o cenário.

**Teste:** de 10h12 para 11h15, o ponteiro de minutos e as rodas giram coerentes.

## 4. Trens (`od-ferrovia.js`)

**a. Portas:**

- Bancos e balaústres saíram da frente das portas (`interiorCarro`, 25 cm livres de cada lado).
- As folhas abrem 0,68 m e o vão fica livre.
- O muro de colisão das cabines voltou para a testa do salão.

**b. Rodas:** raio de 0,42 m furava o piso (topo a 1,39 m, piso a 1,15 m). Agora o `truque()` usa rodas de 0,26 m apoiadas no trilho, com topo a 1,12 m.

**c. Z-fighting:**

- teto e fundo contra as laterais e testas;
- casca da cabine inox contra as laterais;
- para-choque contra a frente;
- folhas contra os batentes.

**d. Vidro:** janelas laterais com vãos e vidro de verdade (`K.vidro`); portas com visor de vidro. A textura só pinta a faixa escura.

## 5. Interruptor (`eletrica/el-dispositivos.js`)

- **"Tecla vertical (gira na horizontal)":** `obj.placa.teclaVertical`, padrão ligado.
  - Cada módulo fica em pé (22,5 × 45 mm), lado a lado na placa.
  - A tecla basculante gira no eixo vertical: aperta à esquerda ou à direita.
- **Desligado:** módulos deitados, tecla que sobe e desce, como antes.

## 6. Retirada do óculos no debug (`core/SpyGlassesDebug.js`)

- Ao desligar o debug, o mesmo óculos 3D aparece encostado no rosto e sai para a frente e para baixo, girando, em ~1 s, com um leve aceno da cabeça.
- Religar no meio cancela a retirada.

## 7. Gráfico do FPS

Configurações 3D, ao lado de "📊 Painel do quadro": botão **📈 Gráfico do FPS**. Abre o cartão do otimizador com o gráfico ao vivo (linhas de 12 e 20 fps) e o botão ⚡ Aplicar otimização.

## 8. Respostas

**"Paredes, portas e janelas desenhadas à mão não seguem os setores":**

- Quem segue os setores são os objetos (`map.objects`): o motor pergunta ao setor antes de montar cada um.
- As paredes (`map.walls`), portas e janelas são montadas todas no `setScene`, por outro caminho, e ficam sempre na cena, mesmo com a câmera fora do setor.
- Os prédios de peças do app trocam as paredes por uma casca de fachada quando a câmera está fora.
- Num mapa desenhado à mão, o que barateia as paredes é assá-las.

**Portas do elevador do arranha-céu (objeto único):**

- As portas de pavimento (duas folhas inox por elevador, no hall) são malhas separadas, fora da fusão; elas abrem e fecham quando a cabine chega.
- O batente, o indicador e o fundo do poço são fundidos.
- A cabine é um grupo fundido que sobe e desce inteiro, com a frente aberta e sem porta própria.
- As portas automáticas do lobby também são peças separadas e animadas.

**Peças idênticas para assar:**

- Contam só o mesmo modelo, as mesmas medidas e o mesmo material.
- Girado, fora de alinhamento ou não paralelo não importa: a matriz de cada cópia leva posição, giro e escala.
- Nome, classe, camada e id também não contam.
- Documentado na ajuda do Assador e no FAQ da otimização.

**Trilhos e estradas com curvas e greide:** já existem (`od-tracado.js`, `obj.tracado.pts = [[x, z, y, arco]]`).

- **Onde:** "Estrada (traçado livre)" (`estrada`: rua, avenida, rodovia) ou Ferrovia no modelo "Traçado livre".
- **No painel**, "〰️ Traçado (curvas e greide)":
  - ✏️ Desenhar: clique adiciona ponto; Shift = arco tangente; PageUp/PageDown (ou `]`/`[`) muda a altura do próximo ponto em ±0,5 m (Shift: ±5 m); Enter termina.
  - ✋ Editar pontos: arrastar; Alt+clique apaga; PageUp/PageDown muda a altura.
  - Tabela x/z/y por ponto.
  - "Passar por cima automaticamente": greide máximo de 6 % na estrada e 3,5 % na ferrovia.
  - "Pilares automáticos".
- **Em altura:** a estrada ganha viaduto acima de 0,5 m e túnel abaixo de −1,5 m.

**Empresa que constrói:**

- Para trilhos existe a "Operadora e construtora ferroviária" (`empresa-ferroviaria`): desenhe a malha em ASCII no painel e clique 🏗️ Iniciar obra.
- Uma equipe (caminhão, guindaste, operários) assenta a via, constrói as estações e estica a catenária, com progresso salvo.
- Hoje a obra sai plana (y = 0), e não existe construtora de estradas.
