# 258 — Mundo de blocos por chunks e água que flui (372ª rodada)

**Pedido:** colocar e retirar blocos de vários materiais; um "bloco" de água que, colocado no mundo, vira fonte e corre perdendo nível até
um certo número de blocos, cai se estiver no alto, é atualizado a cada porção de tempo, funciona de perto e de longe, com a textura animada
só onde vale a pena; teste com várias fontes e lagos; renderizador estruturado "sem remendos, com passos bem definidos", bom para muitas
edições, com e sem objetos do catálogo.

## O que as fontes dizem

### Como a água corre nos jogos de construção (Minecraft)
Fonte: [Minecraft Wiki — Water](https://minecraft.fandom.com/wiki/Water)

- No plano, a água corre **7 blocos** a partir da fonte ("7 blocks horizontally from a source block on a flat surface"), com os níveis
  de 7 a 0 ao longo desse caminho; para baixo, cai **sem limite** até bater num bloco.
- Velocidade: **1 bloco a cada 5 tiques de jogo** — 4 blocos por segundo.
- Água que cai (bit de "queda") só se espalha para baixo enquanto cai.
- Direção: cada uma das 4 direções começa com peso 1000; o jogo procura um **buraco a até 4 blocos** e a água vai pelas direções de menor
  peso (para o buraco mais perto). Sem buraco, vai para todos os lados.
- Fonte infinita: uma célula de água corrente vira **fonte** quando tem **duas ou mais fontes ao lado** e chão sólido (ou outra fonte)
  embaixo.

### Malha "gulosa" (greedy meshing)
Fontes: [binary-greedy-meshing (GitHub)](https://github.com/cgerikj/binary-greedy-meshing) ·
[Roblox DevForum — Greedy meshing voxels](https://devforum.roblox.com/t/greedy-meshing-voxels/1139881)

- Primeiro tiram-se as faces escondidas (face entre dois blocos sólidos); depois as faces visíveis **iguais e vizinhas no mesmo plano
  viram um retângulo só** (o tipo do bloco é conferido para saber se dois podem se juntar).
- Chunk de até 64 × 64 × 64; uma malha por chunk leva de 50 a 200 µs na versão binária (C++). No exemplo do fórum, 3.864 voxels viraram
  103 peças (97 % a menos) em formas de blocos.
- A máscara de ocupação pode ser guardada e atualizada para refazer só o que mudou.

## Decisões no app (js/mundo-blocos-372.js)

| Passo | O quê | Por quê |
|---|---|---|
| 1. Sincronizar | Os blocos continuam sendo os tijolos `bloco346` do mapa (salvar, desfazer, natureza, exportar sem mudança). Quando o motor pede para refazer os tijolos, o módulo compara o mapa com a grade (chunks de 16 × 16 × 16) e marca sujos só os chunks alterados (e o vizinho, se a mudança foi na borda). | Antes, cada clique refazia a malha do mundo inteiro. |
| 2. Simular a água | Tique fixo (padrão 250 ms ≈ os 5 tiques do jogo), fila só com as células vizinhas de uma mudança, regras do Minecraft acima (fonte 8, corre 7 perdendo 1, queda cheia, buraco mais perto a até 4 blocos, fonte infinita, recuo de 1 nível por tique ao tirar a fonte). | Água parada não custa nada; uma fonte nova custa só o caminho que a água faz. |
| 3. Remalhar | Malha gulosa por chunk (uma chamada de desenho por chunk e classe de material — fosco/metal) e malha própria da água (transparente), com orçamento de 4 ms por quadro, chunks perto da câmera primeiro. | O quadro nunca para por causa de uma edição grande; o que está à vista fica pronto primeiro. |
| 4. Visibilidade | Chunk além da distância de renderização sai do desenho; a água a até 40 m usa o material animado (só um deslocamento de textura por quadro); mais longe, a mesma textura parada. | "A textura animada, olhando de longe, não deve ser animada se consumir muito mais." |

Interação: 💧 Água entrou como material do 🟫 Aterrar (põe uma fonte); ⛏️ Escavar mirando a água retira a fonte (ou a fonte que alimenta
aquela água). Um bloco posto no lugar de uma fonte acaba com ela. Os blocos continuam clicáveis/escaváveis (as malhas dos chunks entram no
raio da mira como os tijolos) e convivem com os objetos do catálogo (paredes, árvores, animais) no mesmo mapa.

Teste: `assets/testes-desempenho/teste-372-mundo-blocos-agua.json` — 9.886 blocos, 2 lagos (fontes na bacia), 3 nascentes nos morros,
um paredão de 12 m com cachoeira, duas casinhas de bloco e objetos do catálogo.
