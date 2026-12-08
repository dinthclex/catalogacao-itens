# Opções de corte que atuam juntas, simulador do corte, conectores D-sub e case de HD montável

Pesquisa da 300ª rodada (29/10/2026). Medidas em metros (mm quando indicado); marcas fictícias.

## 1. Quais opções atuam junto com a distância de renderização e o Fim (far)

O corte da cena é o **menor** entre a Distância de renderização e o Fim (far) da câmera. As opções abaixo trabalham a partir dele:

| Opção | Como atua com a distância/Fim | Com "A distância manda" ligada (padrão) |
|---|---|---|
| Neblina / Neblina marca o limite | Engrossa até o corte (limpa até 40 % dele no modo "limite") | Igual |
| Corte por objeto ou por setor/chunk | Testa cada objeto ou cada bloco contra o corte | Igual |
| Chunks ativos (raio, objetos grandes) | Além do raio, só estrutura e objetos grandes | ⏸ O raio passa a ser ≥ o corte: não tira nada |
| Raio dos cabos | Cabos só a até o raio | ⏸ Não tira nada |
| HLOD | Funde as células além do raio | ⏸ Sem células distantes dentro do corte |
| Limite de objetos / de chamadas por quadro | Tira o que passar do número | ⏸ Desligados |
| Objetos pequenos só de perto (e o adaptativo) | Só no corte "Por objeto" | ⏸ Desligados |
| Distância adaptativa | Encolhe o corte até 35 % | ⏸ Não encolhe |
| Detalhes pequenos só a até (montagem) | Não monta detalhes além dele | ⏸ Monta todos (mudança desta rodada) |
| Carregar só até a distância de corte | Monta até o corte + 6 m | Igual |
| Pré-carga dos setores | Só dentro do corte | Igual |
| Oclusão (paredes / GPU) | Tira o que está escondido | Igual (não apareceria na tela) |

Respondendo à pergunta: **sim, por padrão** — com "A distância de renderização manda" ligada (o padrão desde a 299ª), os cortes de desempenho não tiram nada de dentro da distância. Desligando a opção, eles voltam a valer.

**No app (Configurações 3D):**
- 🔗 **distância/Fim** (borda azul): a opção atua junto com a distância e o Fim.
- **↳ depende de …** (borda lilás): a opção só faz efeito com outra ligada ou escolhida; clicar no selo leva até ela.
- **Linha de estado ao vivo:**
  - ✂️ corta dentro da distância;
  - ⏸ sem efeito agora (a distância manda);
  - ⛔ inativa (falta a opção da qual depende);
  - ✅ não corta.
- **Quadro-resumo** junto da distância: lista as opções 🔗 com o estado de cada uma e tem o botão do simulador.
- O title de cada opção repete tudo isso, e **todas as opções dos seletores** (3D e 2D, inclusive as do editor dos cartões ⚡/🚀) ganharam title explicativo.

## 2. Simulador do corte (janela à parte)

É uma janela flutuante: dá para mexer nas Configurações 3D com ela aberta.
- **Cena de exemplo**, renderizada pelo three.js, de cima ou em 3D: ~330 objetos em posições fixas, distribuídos em escala logarítmica de 1,5 a 420 m. Inclui pequenos, médios, árvores e lajes, paredes com portas e janelas, e cabos.
- **No desenho:**
  - o jogador e o frustum (leque até o Fim);
  - os anéis da distância, do Fim, do corte, dos chunks ativos, dos cabos, dos pequenos, da carga, da pré-carga, da adaptativa e da lógica;
  - a grade de blocos: ativo, além do raio ou pré-carregado.
- **Painel ao lado:**
  - contagem por motivo: distância/Fim, frustum, chunks, cabos, pequenos, oclusão, limites, não montados;
  - "Última mudança": qual opção mudou e quanto o desenho mudou.
- Passar o mouse numa opção (ou num motivo) pinta de vermelho o que ela corta.
- As regras são uma réplica simplificada das do motor (engine3d.js e scene-streamer.js).

## 3. Conectores D-sub (VGA, RS-232, DB-25)

| Casca | Flange | Furos (entre centros) | "D" do macho por fora | "D" da fêmea por fora |
|---|---|---|---|---|
| E (DE-9, DE-15) | 30,81 × 12,55 mm | 24,99 mm | 16,92 × 8,36 mm | ≈ 15,85 × 7,55 mm |
| B (DB-25) | 53,04 × 12,55 mm | 47,04 mm | 38,96 × 8,36 mm | ≈ 37,90 × 7,55 mm |

- **Formato:** lados do "D" a 10° (só encaixa de um jeito) e cantos arredondados (≈ R 1 mm no macho, ≈ 0,7 mm na fêmea). A casca da fêmea entra na do macho.
- **Contatos:**
  - Ø 1,0 mm, passo de 2,77 mm, fileiras a 2,84 mm (DE-9, DB-25);
  - VGA de alta densidade: Ø 0,76 mm, passo de 2,29 mm, fileiras a 1,98 mm, a do meio deslocada meio passo.
- **Colunas** sextavadas 4-40 UNC.
- **No app:**
  - portas e plugues com o "D", a flange e a capa de cantos arredondados;
  - macho com o isolante recuado, pinos de ponta redonda e covinhas;
  - fêmea com o isolante quase rente e os soquetes com a boca chanfrada;
  - ressalto prensado da flange e colunas com o furo rosqueado.
- **Gêneros:** VGA e paralela são fêmea na placa e macho no cabo; a serial é macho na placa e fêmea no cabo.
- **Espelho do I/O:** o recorte das D-sub é o "D" arredondado mais os 2 furos das colunas. Antes, o VGA e o DVI eram juntados num retângulo só.

## 4. Case de HD montável

- **Peças:**
  - tubo;
  - painel de trás (placa-ponte);
  - tampa da frente (nova, com o lábio e a janela do LED);
  - 4 parafusos M3 × 4 mm de cabeça chata (novos);
  - disco;
  - suporte;
  - fonte 12 V com plugue P4 (5,5 × 2,1 mm).
- **Desmontar:** E em qualquer peça tira para a mão. O painel leva o disco, os parafusos e a fonte ligada.
- **Montar (alvo verde):**
  - painel → boca de trás;
  - tampa → frente aberta;
  - parafuso → furo vazio;
  - fonte → pino P4 (o cabo desce e corre até a fonte deitada atrás);
  - HD/SSD → conector SATA;
  - suporte → case deitado.
- **Com o case na mão:** encaixa num suporte, num painel solto ou numa tampa solta.
- O disco ficava 1,7 mm alto demais (a etiqueta aparecia por cima do tubo); agora fica apoiado no fundo.

## Fontes

- [ITT Cannon — D-subminiature, dimensões das cascas (Mouser)](https://www.mouser.com/datasheet/2/578/ittcd00029_66-2287579.pdf)
- [D-sub — tabela de dimensões (Farnell)](https://www.farnell.com/datasheets/2722993.pdf)
- [MIL-DTL-24308 — cascas 1 a 5 (Digi-Key)](https://mm.digikey.com/Volume0/opasdata/d220001/medias/docus/2587/m24308%2024.pdf)
- [Spectrum Control — recortes de painel D-sub](https://spectrumcontrol.com/asset/d-sub-board-panel-cutouts.pdf)
- [D-subminiature — Wikipedia](https://en.wikipedia.org/wiki/D-subminiature)
- [Frustum culling com InstancedMesh — fórum three.js](https://discourse.threejs.org/t/how-to-do-frustum-culling-with-instancedmesh/22633)
